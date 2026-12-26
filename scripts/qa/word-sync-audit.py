#!/usr/bin/env python3
"""
Audit shipped word timings against CTC forced alignment on cached emissions,
ayah by ayah and word by word, without writing any timing files.

For every reciter x Surah this script loads the cached wav2vec2 log-probability
emissions and per-frame loudness envelope (never downloads, never runs torch),
reuses scripts/generation/align-reciter-timings.py for text folding, muqatta'at
names and Viterbi forced alignment (same prelude check and K=6 / KEEP=4 loop as
scripts/qa/word-lead.py), and compares the measured word segments with
public/data/quran-timings/<reciter>/<surah>.json.

Inputs (already on disk):
  - $QA_CACHE/emissions/<reciter>_<surah>.npy   float16/float32 [frames, vocab], 20 ms/frame
  - $QA_ENV/<reciter>_<surah>.i8                int8 dB per 20 ms frame
  - $HF_HOME/hub/models--jonatasgrosman--wav2vec2-large-xlsr-53-arabic/snapshots/*/vocab.json
  QA_CACHE defaults to <repo>/.qa-cache; QA_ENV defaults to $QA_CACHE/env.

Output:
  One JSON line per reciter x Surah in <out>/<reciter>.jsonl
  (default <out>: scripts/qa/results/word-sync). Resumable: Surahs already in
  the output file are skipped; rows are appended and flushed after each Surah.

Usage:
  python3 scripts/qa/word-sync-audit.py alafasy 1 2 3
  python3 scripts/qa/word-sync-audit.py alafasy,sudais all --jobs=4
  python3 scripts/qa/word-sync-audit.py all --out=scripts/qa/results/word-sync
  python3 scripts/qa/word-sync-audit.py --summary
  python3 scripts/qa/word-sync-audit.py --summary --out=scripts/qa/results/word-sync
"""
import importlib.util
import json
import multiprocessing as mp
import os
import sys
import time
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
_spec = importlib.util.spec_from_file_location("align", ROOT / "scripts/generation/align-reciter-timings.py")
A = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(A)

FR = A.FR
LEAD = A.LEAD
MIN_WORD = A.MIN_WORD

QA_CACHE = Path(os.environ.get("QA_CACHE", ROOT / ".qa-cache"))
QA_ENV = Path(os.environ.get("QA_ENV", QA_CACHE / "env"))
VOCAB_GLOB = "hub/models--jonatasgrosman--wav2vec2-large-xlsr-53-arabic/snapshots/*/vocab.json"


def load_vocab():
    """Load wav2vec2 tokenizer vocab.json from $HF_HOME without importing transformers."""
    hf_home = Path(os.environ.get("HF_HOME", QA_CACHE / "hf"))
    matches = sorted(hf_home.glob(VOCAB_GLOB))
    if not matches:
        raise FileNotFoundError(f"vocab.json not found under {hf_home / VOCAB_GLOB}")
    return json.loads(matches[-1].read_text())


def quiet_from(quiet, sec):
    """Seconds of continuous quiet starting at sec (0 when starting on voice)."""
    T = len(quiet)
    f = max(0, min(T, int(round(sec / FR))))
    c = 0
    while f + c < T and quiet[f + c]:
        c += 1
    return round(c * FR, 3)


def quiet_before(quiet, frame):
    """Seconds of continuous quiet immediately before frame."""
    f = max(0, min(len(quiet), frame))
    c = 0
    while f - 1 - c >= 0 and quiet[f - 1 - c]:
        c += 1
    return round(c * FR, 3)


def find_onset(quiet, first_frame, lo_bound):
    """Pull first_frame back onto voice onset by at most 15 frames, not before lo_bound."""
    f = first_frame
    lo = max(0, f - 15, lo_bound)
    while f > lo and not quiet[f - 1]:
        f -= 1
    return f


def find_end(quiet, last_frame, nxt):
    """First pause of >= 8 quiet frames after last_frame, not past nxt."""
    f, e = last_frame, nxt
    while f + 8 <= nxt:
        if quiet[f : f + 8].all():
            e = f
            break
        f += 1
    return max(e, last_frame + 1)


def compute_bounds(found, quiet, T):
    """Unit onset/end bounds — same logic as align-reciter-timings.py main()."""
    onsets = []
    for k, (vis, _) in enumerate(found):
        prev_lo = found[k - 1][1] + 1 if k else 0
        onsets.append(find_onset(quiet, vis[0][1], prev_lo))
    ends = []
    for k, (_, last) in enumerate(found):
        nxt = onsets[k + 1] if k + 1 < len(found) else T
        ends.append(find_end(quiet, last, nxt))
    return onsets, ends


def ayah_match(em, onset, end, vocab, exp_fold):
    """Transcript similarity ratio against the folded expected ayah text."""
    heard_ay = A.transcript(em[onset:end], vocab)
    return round(A.SequenceMatcher(None, heard_ay, exp_fold, autojunk=False).ratio(), 2)


def anchor_align(em, T, unit_words, num, old):
    """Align one ayah inside its shipped [from-2s, to+2s] neighbour-clamped window."""
    old_v = old.get(num) or {}
    t_from = old_v.get("timestampFromSec")
    t_to = old_v.get("timestampToSec")
    if t_from is None or t_to is None:
        return None
    lo_sec = t_from - 2.0
    hi_sec = t_to + 2.0
    prev_segs = (old.get(num - 1) or {}).get("segments") or []
    if prev_segs:
        lo_sec = max(lo_sec, prev_segs[-1]["startSec"])
    next_segs = (old.get(num + 1) or {}).get("segments") or []
    if next_segs:
        hi_sec = min(hi_sec, next_segs[0]["endSec"])
    lo = max(0, min(T, int(round(lo_sec / FR))))
    hi = max(0, min(T, int(round(hi_sec / FR))))
    if hi <= lo:
        return None
    res = A.align_units(em[:hi], lo, [unit_words])
    vis, last = res[0]
    if last is None or not vis:
        return None
    return (vis, last)


def audit_one(reciter, surah, vocab, timings_dir, qa_cache, qa_env):
    """Audit a single (reciter, surah). Returns (status, payload, stats)."""
    key = f"{reciter}_{surah}"
    t_start = time.monotonic()

    em_path = qa_cache / "emissions" / f"{key}.npy"
    if not em_path.exists():
        return ("skip", f"skip {key}: no emissions", None)

    env_path = qa_env / f"{key}.i8"
    if not env_path.exists():
        return ("skip", f"skip {key}: no env", None)

    timing_path = timings_dir / reciter / f"{surah}.json"
    if not timing_path.exists():
        return ("skip", f"skip {key}: no timings", None)

    data = json.loads(timing_path.read_text())
    glyphs = json.loads((ROOT / "public/data/quran-glyphs" / f"{surah}.json").read_text())

    em = np.asarray(np.load(em_path), dtype=np.float32)
    T = len(em)

    db = np.frombuffer(env_path.read_bytes(), dtype=np.int8)
    if len(db) == 0:
        raise ValueError(f"empty loudness file: {env_path}")
    p10, p60 = np.percentile(db, 10), np.percentile(db, 60)
    quiet = db < max(p10 + 0.35 * (p60 - p10), -60)

    drift_frames = len(db) - T
    env_drift = round(drift_frames * FR, 3) if abs(drift_frames) > 25 else 0
    if len(quiet) > T:
        quiet = quiet[:T]
    elif len(quiet) < T:
        quiet = np.pad(quiet, (0, T - len(quiet)), constant_values=True)

    old = {v["ayahNumber"]: v for v in data["verseTimings"]}

    # Prelude detection — same as scripts/qa/word-lead.py.
    heard = A.transcript(em[: int(40 / FR)], vocab)
    a1 = A.fold("".join(A.spoken(w[2], ay["a"] == 1) for ay in glyphs[:3] for w in ay["w"]))[:20]
    variants = {"": [], "b": [A.BISMILLAH], "ib": [A.ISTIADHAH, A.BISMILLAH], "i": [A.ISTIADHAH]}
    if surah in (1, 9):
        variants = {"": [], "i": [A.ISTIADHAH]}
    ratio = {
        k: A.SequenceMatcher(None, heard[: len(A.fold("".join(p)) + a1)], A.fold("".join(p)) + a1).ratio()
        for k, p in variants.items()
    }
    pick = max(ratio, key=ratio.get)

    # Units in recitation order: preludes, then every ayah.
    units = []
    if "i" in pick:
        units.append(("pre", 0, [A.letters(w, vocab) for w in A.ISTIADHAH.split()], 6, ""))
    if "b" in pick:
        units.append(("pre", 0, [A.letters(w, vocab) for w in A.BISMILLAH.split()], 7, ""))
    for ay in glyphs:
        opening = ay["a"] == 1 or (surah == 42 and ay["a"] == 2)
        exp_fold = A.fold("".join(A.spoken(w[2], opening) for w in ay["w"]))
        units.append((
            "ayah",
            ay["a"],
            [A.letters(w[2], vocab, opening, i > 0) for i, w in enumerate(ay["w"])],
            A.ayah_estimate(old, ay["a"]),
            exp_fold,
        ))

    # Joint alignment loop — same K=6 / KEEP=4 window as word-lead.py.
    K, KEEP = 6, 4
    found, cursor, i = [], 0, 0
    joint_ok = True
    while i < len(units):
        chunk = units[i : i + K]
        keep = len(chunk) if i + K >= len(units) else KEEP
        hi = min(T, cursor + int((sum(u[3] for u in chunk) * 1.5 + 15) / FR))
        if hi <= cursor:
            joint_ok = False
            break
        res = A.align_units(em[:hi], cursor, [u[2] for u in chunk])
        if any(last is None or not vis for vis, last in res[:keep]):
            joint_ok = False
            break
        found += res[:keep]
        cursor = res[keep - 1][1] + 1
        i += keep

    if not joint_ok:
        # Joint alignment failed: anchor every ayah individually and drop non-ayah units.
        units = [u for u in units if u[0] == "ayah"]
        found = []
        for _, num, words, _, _ in units:
            cand = anchor_align(em, T, words, num, old)
            if cand is None:
                raise RuntimeError(f"anchored alignment failed for ayah {num}")
            found.append(cand)
        onsets, ends = compute_bounds(found, quiet, T)
        anchored = [True] * len(units)
        matches = [ayah_match(em, onsets[k], ends[k], vocab, units[k][4]) for k in range(len(units))]
    else:
        onsets, ends = compute_bounds(found, quiet, T)
        anchored = [False] * len(units)
        matches = [
            ayah_match(em, onsets[k], ends[k], vocab, u[4]) if u[0] == "ayah" else None
            for k, u in enumerate(units)
        ]
        # Three or more weak ayahs: the joint path may have lost its place for a
        # whole stretch (Dosari 77 ran 24 s late), where neighbours cannot bound a
        # single repair. Take the all-anchored result when it reads clearly better.
        if sum(m is not None and m < 0.6 for m in matches) >= 3:
            a_units = [u for u in units if u[0] == "ayah"]
            a_found = [anchor_align(em, T, u[2], u[1], old) for u in a_units]
            if all(a_found):
                a_on, a_end = compute_bounds(a_found, quiet, T)
                a_match = [ayah_match(em, a_on[k], a_end[k], vocab, u[4]) for k, u in enumerate(a_units)]
                joint = [m for m in matches if m is not None]
                if np.mean(a_match) >= np.mean(joint) + 0.02:
                    units, found, onsets, ends, matches = a_units, a_found, a_on, a_end, a_match
                    anchored = [True] * len(units)
        # Re-check weak ayahs (match < 0.6) with anchored alignment; keep only if
        # match improves by >= 0.05 and it does not overlap neighbours' chosen bounds.
        for k, (kind, num, words, _, exp_fold) in enumerate(units):
            if kind != "ayah" or matches[k] >= 0.6:
                continue
            cand = anchor_align(em, T, words, num, old)
            if cand is None:
                continue
            c_vis, c_last = cand
            prev_bound = ends[k - 1] if k > 0 else 0
            next_bound = onsets[k + 1] if k + 1 < len(units) else T
            if c_vis[0][1] < prev_bound or c_last >= next_bound:
                continue
            c_onset = find_onset(quiet, c_vis[0][1], prev_bound)
            c_end = find_end(quiet, c_last, next_bound)
            c_match = ayah_match(em, c_onset, c_end, vocab, exp_fold)
            if round(c_match * 100) - round(matches[k] * 100) >= 5:
                found[k] = (c_vis, c_last)
                onsets[k] = c_onset
                ends[k] = c_end
                matches[k] = c_match
                anchored[k] = True

    ayahs = []
    total_words = 0
    dev_total = 0
    dev_ok = 0
    sil_gt_03 = 0
    missing_total = 0

    for k, (kind, num, words, _, exp_fold) in enumerate(units):
        if kind != "ayah":
            continue
        vis, _ = found[k]
        n_words = len(words)
        total_words += n_words

        # Measured segments — exact formula from align-reciter-timings.py.
        starts = [onsets[k]]
        for _, f in vis[1:]:
            starts.append(max(f - LEAD, starts[-1] + MIN_WORD))
        seg = []
        for v, s in enumerate(starts):
            e = starts[v + 1] if v + 1 < len(starts) else ends[k]
            seg.append([vis[v][0] + 1, round(s * FR, 3), round(e * FR, 3)])

        old_v = old.get(num) or {}
        old_segs = old_v.get("segments") or []
        old_list = [[s["wordIndex"], s["startSec"], s["endSec"]] for s in old_segs]

        meas_first = {}
        for w_idx, s_sec, _ in seg:
            meas_first.setdefault(w_idx, s_sec)
        old_first = {}
        for s in old_segs:
            old_first.setdefault(s["wordIndex"], s["startSec"])

        dev = []
        for w in range(1, n_words + 1):
            if w in old_first and w in meas_first:
                d = round(meas_first[w] - old_first[w], 3)
                dev.append(d)
                dev_total += 1
                if abs(d) <= 0.2:
                    dev_ok += 1
            else:
                dev.append(None)

        missing = [w for w in range(1, n_words + 1) if w not in old_first]
        missing_total += len(missing)

        sil = quiet_from(quiet, old_segs[0]["startSec"]) if old_segs else None
        if sil is not None and sil > 0.3:
            sil_gt_03 += 1

        gap_before = quiet_before(quiet, onsets[k])
        back = any(old_segs[j]["startSec"] < old_segs[j - 1]["startSec"] for j in range(1, len(old_segs)))

        match = matches[k]

        item = {
            "a": num,
            "n": n_words,
            "match": match,
            "seg": seg,
            "old": old_list,
            "from": old_v.get("timestampFromSec"),
            "to": old_v.get("timestampToSec"),
            "mis": bool(old_v.get("misaligned")),
            "dev": dev,
            "sil": sil,
            "gapBefore": gap_before,
            "missing": missing,
            "back": back,
        }
        if anchored[k]:
            item["anchored"] = True

        seq_old = [s["wordIndex"] for s in old_segs]
        seq_new = [s[0] for s in seg]
        if seq_old != seq_new:
            item["seqOld"] = seq_old
            item["seqNew"] = seq_new

        ayahs.append(item)

    row = {
        "r": reciter,
        "s": surah,
        "prelude": pick or "none",
        "envDrift": env_drift,
        "ayahs": ayahs,
    }
    elapsed = time.monotonic() - t_start
    share = (100.0 * dev_ok / dev_total) if dev_total else 0.0
    stats = (key, elapsed, total_words, share, sil_gt_03, missing_total)
    return ("ok", row, stats)


def _worker(task):
    reciter, surah, vocab, timings_dir, qa_cache, qa_env = task
    try:
        return audit_one(reciter, surah, vocab, Path(timings_dir), Path(qa_cache), Path(qa_env))
    except Exception as exc:
        return ("error", f"error {reciter}_{surah}: {type(exc).__name__}: {exc}", None)


def print_summary(out_dir, reciter_filter):
    if reciter_filter:
        wanted = set()
        for arg in reciter_filter:
            wanted.update(r.strip() for r in arg.split(",") if r.strip())
        files = [out_dir / f"{r}.jsonl" for r in sorted(wanted) if (out_dir / f"{r}.jsonl").exists()]
    else:
        files = sorted(out_dir.glob("*.jsonl")) if out_dir.exists() else []

    header = (
        f"{'reciter':<22} {'ayahs':>6} {'sil>0.3':>8} {'sil>0.6':>8} {'sil>1':>6} "
        f"{'dev>0.3':>8} {'dev>0.6':>8} {'missing':>8} {'back':>6} {'match<0.6':>10}"
    )
    print(header)
    for fp in files:
        by_surah = {}
        with fp.open() as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                row = json.loads(line)
                by_surah[row["s"]] = row
        ayahs = 0
        s03 = s06 = s1 = d03 = d06 = miss = back = m06 = 0
        for row in by_surah.values():
            for a in row.get("ayahs", []):
                ayahs += 1
                sil = a.get("sil")
                if sil is not None:
                    if sil > 0.3:
                        s03 += 1
                    if sil > 0.6:
                        s06 += 1
                    if sil > 1.0:
                        s1 += 1
                devs = [abs(d) for d in a.get("dev", []) if d is not None]
                if any(d > 0.3 for d in devs):
                    d03 += 1
                if any(d > 0.6 for d in devs):
                    d06 += 1
                if a.get("missing"):
                    miss += 1
                if a.get("back"):
                    back += 1
                match = a.get("match")
                if match is not None and match < 0.6:
                    m06 += 1
        rec = fp.stem
        print(
            f"{rec:<22} {ayahs:>6} {s03:>8} {s06:>8} {s1:>6} "
            f"{d03:>8} {d06:>8} {miss:>8} {back:>6} {m06:>10}"
        )


def main():
    args = sys.argv[1:]
    summary_mode = "--summary" in args
    out_dir = Path(next((a.split("=", 1)[1] for a in args if a.startswith("--out=")),
                        ROOT / "scripts/qa/results/word-sync"))
    timings_dir = Path(next((a.split("=", 1)[1] for a in args if a.startswith("--timings=")),
                            ROOT / "public/data/quran-timings"))
    jobs = max(1, int(next((a.split("=", 1)[1] for a in args if a.startswith("--jobs=")), "4")))
    pos = [a for a in args if not a.startswith("--")]

    if summary_mode:
        print_summary(out_dir, pos)
        return

    if not pos:
        print(
            "Usage: python3 scripts/qa/word-sync-audit.py <reciter[,reciter]|all> [surah ...] "
            "[--out=DIR] [--timings=DIR] [--jobs=N] | --summary",
            file=sys.stderr,
        )
        sys.exit(2)

    if pos[0] == "all":
        reciters = sorted(p.name for p in timings_dir.iterdir() if p.is_dir() and any(p.glob("*.json")))
    else:
        reciters = [r.strip() for r in pos[0].split(",") if r.strip()]

    surahs = list(range(1, 115)) if (len(pos) == 1 or pos[1:] == ["all"]) else [int(x) for x in pos[1:]]

    vocab = load_vocab()
    out_dir.mkdir(parents=True, exist_ok=True)

    tasks = []
    for reciter in reciters:
        out_file = out_dir / f"{reciter}.jsonl"
        done = set()
        if out_file.exists():
            with out_file.open() as f:
                for line in f:
                    line = line.strip()
                    if line:
                        done.add(json.loads(line)["s"])
        for surah in surahs:
            if surah in done:
                continue
            tasks.append((reciter, surah, vocab, str(timings_dir), str(QA_CACHE), str(QA_ENV)))

    if not tasks:
        return

    def handle_result(result):
        status, payload, stats = result
        if status != "ok":
            print(payload, flush=True)
            return
        out_file = out_dir / f"{payload['r']}.jsonl"
        with out_file.open("a") as f:
            f.write(json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n")
            f.flush()
        key, elapsed, words, share, sil_gt_03, missing_total = stats
        print(
            f"{key}  {elapsed:.2f}s  {words}w  {share:.1f}%<=0.2  sil>0.3={sil_gt_03}  miss={missing_total}",
            flush=True,
        )

    if jobs == 1 or len(tasks) == 1:
        for task in tasks:
            handle_result(_worker(task))
    else:
        with mp.Pool(processes=jobs) as pool:
            for result in pool.imap_unordered(_worker, tasks):
                handle_result(result)


if __name__ == "__main__":
    main()
