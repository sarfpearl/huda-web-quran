#!/usr/bin/env python3
"""
Correct wrong word timings of single ayahs in
public/data/quran-timings/<reciter>/<surah>.json using measurements produced by
scripts/qa/word-sync-audit.py (numpy only, no torch).

Only words that are actually wrong are moved; untouched words keep their
shipped starts (plus ayah shift when |median dev| > 0.2 s) so held first
letters (ghunnah / idgham) are not pushed late by CTC spikes.

Reuses helpers from scripts/qa/word-sync-audit.py and
scripts/generation/align-reciter-timings.py (letters, spoken, fold, transcript,
FR, LEAD, MIN_WORD, load_vocab, quiet_from, and the same loudness threshold).

Usage:
  python3 scripts/qa/fix-word-sync.py <reciter[,..]|all> [surah ...]
      [--in=DIR_OR_FILE] [--dry] [--force] [--jobs=N]
      [--report=FILE] [--selftest]

Defaults:
  --in     scripts/qa/results/word-sync
  --jobs   4
  --report scripts/qa/results/word-sync/fix-report.json

In --dry mode no timing files are written; the report is written only when
--report=FILE is explicitly provided. Only the parent process writes files, and
the report is merged by stream (<reciter>_<surah>) on re-runs.
"""
import importlib.util
import json
import multiprocessing as mp
import os
import sys
from collections import Counter
from difflib import SequenceMatcher
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]


def _load_module(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


WSA = _load_module("word_sync_audit", ROOT / "scripts/qa/word-sync-audit.py")
A = WSA.A

FR = WSA.FR
LEAD = WSA.LEAD
MIN_WORD = WSA.MIN_WORD

QA_CACHE = Path(os.environ.get("QA_CACHE", ROOT / ".qa-cache"))
QA_ENV = Path(os.environ.get("QA_ENV", QA_CACHE / "env"))

DEFAULT_IN = ROOT / "scripts/qa/results/word-sync"
DEFAULT_REPORT = ROOT / "scripts/qa/results/word-sync/fix-report.json"
TIMINGS_DIR = ROOT / "public/data/quran-timings"
GLYPHS_DIR = ROOT / "public/data/quran-glyphs"

REPAIR_KIND = "word-sync-ayah"
REASON_ORDER = ("shift", "repeat", "missing", "backward", "silence", "word")
MOVE_REASON_ORDER = ("inserted", "silence", "word")
OLD_PREF_MARGIN = 10.0
MIN_GAP = 0.06
NEG = -1e30

_IDGHAM_LETTERS = {"ي", "و", "م", "ن", "ل", "ر"}
_TANWIN = {"\u064b", "\u064c", "\u064d", "\u0656", "\u0657", "\u065e", "\u08f0", "\u08f1", "\u08f2"}
_NUN_VOWELS = _TANWIN | {"\u064e", "\u064f", "\u0650", "\u0651", "\u0670"}


def quiet_mask(db, T):
    """Per-frame quiet mask matching scripts/qa/word-sync-audit.py."""
    if len(db) == 0:
        raise ValueError("empty loudness envelope")
    p10, p60 = np.percentile(db, 10), np.percentile(db, 60)
    quiet = db < max(p10 + 0.35 * (p60 - p10), -60)
    return fit_quiet(quiet, T)


def fit_quiet(quiet, T):
    if len(quiet) > T:
        return quiet[:T]
    if len(quiet) < T:
        return np.pad(quiet, (0, T - len(quiet)), constant_values=True)
    return quiet


def longest_quiet_run(quiet, start_sec, end_sec):
    """Longest continuous quiet run within [start_sec, end_sec].

    Returns (duration_sec, run_end_sec), or (0.0, None) when no quiet frame lies
    in the span. Ties prefer the later run (closest to end_sec).
    """
    T = len(quiet)
    f0 = max(0, min(T, int(round(start_sec / FR))))
    f1 = max(0, min(T, int(round(end_sec / FR))))
    best_len = 0
    best_end = None
    cur_start = None
    for f in range(f0, f1):
        if quiet[f]:
            if cur_start is None:
                cur_start = f
        elif cur_start is not None:
            run_len = f - cur_start
            if run_len >= best_len:
                best_len = run_len
                best_end = f
            cur_start = None
    if cur_start is not None:
        run_len = f1 - cur_start
        if run_len >= best_len:
            best_len = run_len
            best_end = f1
    if best_len == 0:
        return 0.0, None
    return round(best_len * FR, 3), round(best_end * FR, 3)


def _split_letters(word):
    """Split an Arabic word into [[base_char, combining_marks], ...]."""
    out = []
    for ch in word:
        if A.DROP.match(ch):
            if out:
                out[-1][1] += ch
        else:
            out.append([ch, ""])
    return out


def is_held_first_letter(cur_word, prev_word):
    """True when cur_word's first letter has shadda (U+0651), or begins with
    one of ي و م ن ل ر after a word ending in tanwin or a bare nun."""
    cur = _split_letters(cur_word)
    if not cur:
        return False
    first_ch, first_marks = cur[0]
    if "\u0651" in first_marks:
        return True
    if first_ch in _IDGHAM_LETTERS and prev_word:
        prev = _split_letters(prev_word)
        if not prev:
            return False
        last_ch, last_marks = prev[-1]
        if any(t in last_marks for t in _TANWIN):
            return True
        if len(prev) >= 2 and last_ch in ("ا", "ى") and not last_marks:
            if any(t in prev[-2][1] for t in _TANWIN):
                return True
        if last_ch == "ن" and not any(v in last_marks for v in _NUN_VOWELS):
            return True
    return False


def is_nasal_junction(cur_word, prev_word):
    """True when tanwin/nun sakinah of the previous word is held through the
    nose into this word (ikhfa / iqlab): the join has no sharp start."""
    prev, cur = _split_letters(prev_word), _split_letters(cur_word)
    if not prev or not cur:
        return False
    base, marks = prev[-1]
    tanwin = any(m in _TANWIN for _, ms in prev[-2:] for m in ms)
    nun = base == "ن" and not any(m in _NUN_VOWELS for m in marks)
    return (tanwin or nun) and cur[0][0] in "تثجدذزسشصضطظفقكب"


def linear_viterbi(em, tokens, blank=0):
    """Linear CTC Viterbi (no back-jumps, leading/trailing blank allowed).

    Vectorised per frame over states S = 2 * len(tokens) + 1.
    Returns (path[T] of state indices, total path log-probability).
    """
    em = np.asarray(em, dtype=np.float32)
    T = em.shape[0]
    tokens = np.asarray(tokens, dtype=np.int32)
    L = len(tokens)
    if T == 0:
        return np.empty(0, dtype=np.int32), NEG
    if L == 0:
        path = np.zeros(T, dtype=np.int32)
        return path, float(np.sum(em[:, blank], dtype=np.float64))

    S = 2 * L + 1
    lab = np.full(S, blank, dtype=np.int32)
    lab[1::2] = tokens
    skip = np.zeros(S, dtype=bool)
    if S > 3:
        skip[3::2] = lab[3::2] != lab[1:-2:2]

    idx = np.arange(S, dtype=np.int32)
    dp = np.full(S, NEG, dtype=np.float64)
    dp[0] = float(em[0, blank])
    dp[1] = float(em[0, lab[1]])
    bp = np.zeros((T, S), dtype=np.int32)

    for t in range(1, T):
        prev = dp
        best = prev.copy()
        src = idx.copy()

        cand1 = np.empty(S, dtype=np.float64)
        cand1[0] = NEG
        cand1[1:] = prev[:-1]
        m1 = cand1 > best
        best = np.where(m1, cand1, best)
        src = np.where(m1, idx - 1, src)

        if S > 2:
            cand2 = np.full(S, NEG, dtype=np.float64)
            cand2[2:] = np.where(skip[2:], prev[:-2], NEG)
            m2 = cand2 > best
            best = np.where(m2, cand2, best)
            src = np.where(m2, idx - 2, src)

        bp[t] = src
        dp = best + em[t, lab].astype(np.float64)

    end_s = S - 1 if dp[S - 1] >= dp[S - 2] else S - 2
    score = float(dp[end_s])
    path = np.empty(T, dtype=np.int32)
    s = end_s
    for t in range(T - 1, -1, -1):
        path[t] = s
        s = int(bp[t, s]) if t > 0 else s
    return path, score


def align_sequence(em_win, w0, seq, word_tokens):
    """Run linear CTC Viterbi on a candidate word sequence (1-indexed word nums).

    Returns (vis, visit_last, last_frame, score) or None if infeasible.
    vis        = [(word_num, abs_first_frame), ...] in sequence order.
    visit_last = [abs_last_letter_frame, ...] per visit in sequence order.
    """
    if not seq:
        return None
    toks = []
    owner = []
    for v, w_num in enumerate(seq):
        wt = word_tokens[w_num - 1]
        if not wt:
            return None
        toks.extend(wt)
        owner.extend([v] * len(wt))
    if not toks:
        return None

    path, score = linear_viterbi(em_win, toks)
    if score <= NEG / 2:
        return None

    visit_first = [None] * len(seq)
    visit_last = [None] * len(seq)
    last_frame = None
    for t, s in enumerate(path):
        if s % 2 == 0:
            continue
        v = owner[int(s // 2)]
        abs_f = w0 + t
        if visit_first[v] is None:
            visit_first[v] = abs_f
        visit_last[v] = abs_f
        last_frame = abs_f

    if last_frame is None or any(f is None for f in visit_first):
        return None

    vis = [(int(seq[v]), int(visit_first[v])) for v in range(len(seq))]
    v_last = [int(f) for f in visit_last]
    return vis, v_last, int(last_frame), score


def valid_word_seq(seq, n, require_all=False):
    if not seq:
        return False
    for w in seq:
        if not isinstance(w, int) or isinstance(w, bool) or w < 1 or w > n:
            return False
    if require_all and set(seq) != set(range(1, n + 1)):
        return False
    return True


def word_match(em, vocab, segs, expected_words):
    """Mean SequenceMatcher ratio across segments over [start+LEAD, end+LEAD) frames."""
    if not segs:
        return 0.0
    T = em.shape[0]
    n = len(expected_words)
    scores = []
    for s in segs:
        if isinstance(s, dict):
            w_idx, st, en = s["wordIndex"], s["startSec"], s["endSec"]
        else:
            w_idx, st, en = s[0], s[1], s[2]
        if not (1 <= w_idx <= n):
            scores.append(0.0)
            continue
        f0 = max(0, min(T, int(round(st / FR)) + LEAD))
        f1 = max(0, min(T, int(round(en / FR)) + LEAD))
        if f1 > f0:
            em_slice = np.asarray(em[f0:f1], dtype=np.float32)
            heard = A.transcript(em_slice, vocab)
        else:
            heard = ""
        scores.append(
            SequenceMatcher(None, heard, expected_words[w_idx - 1], autojunk=False).ratio()
        )
    return float(np.mean(scores))


def measured_bounds(vis, last_frame, quiet, w0, w1, T):
    """Compute measured starts and last end from Viterbi visits, matching the audit."""
    f = vis[0][1]
    lo = max(w0, f - 15)
    while f > lo and not quiet[f - 1]:
        f -= 1
    onset = f

    f_end = last_frame
    end_f = w1
    while f_end + 8 <= w1:
        if quiet[f_end : f_end + 8].all():
            end_f = f_end
            break
        f_end += 1
    end_f = min(T, max(end_f, last_frame + 1))

    starts = [onset]
    for _, ff in vis[1:]:
        starts.append(max(ff - LEAD, starts[-1] + MIN_WORD))
    return [round(s * FR, 3) for s in starts], round(end_f * FR, 3)


def evaluate_items(
    chosen_seq,
    shipped_ordered,
    meas_starts,
    visit_last,
    glyph_words,
    quiet,
    shift,
    silence_only=False,
):
    """Pair chosen_seq with shipped_ordered and decide start + why per item.

    Returns (items, word_reasons, uncertain_count).
    Each item is a dict:
      word, old_start, old_end, base_start, meas_start, start, use_meas, why
    """
    shipped_seq = [int(s["wordIndex"]) for s in shipped_ordered]
    sm = SequenceMatcher(None, chosen_seq, shipped_seq, autojunk=False)
    pair = {}
    for i1, j1, size in sm.get_matching_blocks():
        for k in range(size):
            pair[i1 + k] = j1 + k

    items = []
    word_reasons = set()
    uncertain = 0

    for i, w_num in enumerate(chosen_seq):
        meas = float(meas_starts[i])
        if i not in pair:
            start = meas
            why = "inserted"
            if silence_only:
                items.append(
                    {
                        "word": w_num,
                        "old_start": None,
                        "old_end": None,
                        "base_start": None,
                        "meas_start": meas,
                        "start": start,
                        "use_meas": True,
                        "why": why,
                    }
                )
                continue
            if i > 0 and visit_last is not None:
                prev_word_txt = glyph_words[chosen_seq[i - 1] - 1][2]
                cur_word_txt = glyph_words[w_num - 1][2]
                if is_held_first_letter(cur_word_txt, prev_word_txt):
                    prev_last = visit_last[i - 1]
                    meas_f = int(round(meas / FR))
                    if meas_f > prev_last and not quiet[prev_last:meas_f].any():
                        start = min(meas, round((prev_last + 3) * FR, 3))
            items.append(
                {
                    "word": w_num,
                    "old_start": None,
                    "old_end": None,
                    "base_start": None,
                    "meas_start": meas,
                    "start": round(start, 3),
                    "use_meas": True,
                    "why": why,
                }
            )
            continue

        j = pair[i]
        ship_start = float(shipped_ordered[j]["startSec"])
        ship_end = float(shipped_ordered[j]["endSec"])
        base = round(max(0.0, ship_start + shift), 3)
        delta = meas - base
        qrun = WSA.quiet_from(quiet, base)
        qrun_f0 = max(0, min(len(quiet), int(round(base / FR))))
        qrun_end_sec = round((qrun_f0 + int(round(qrun / FR))) * FR, 3)
        p_len, p_end = longest_quiet_run(quiet, base, meas) if delta > 0 else (0.0, None)

        is_silence = False
        if i == 0 and qrun >= 0.15 and delta > 0.15 and meas - qrun_end_sec <= 0.35 + 1e-9:
            is_silence = True
        elif i > 0 and qrun >= 0.25 and delta > 0.2 and meas - qrun_end_sec <= 0.35 + 1e-9:
            is_silence = True
        elif delta > 0.25 and p_len >= 0.2 and p_end is not None and meas - p_end <= 0.35 + 1e-9:
            is_silence = True

        use_meas = False
        why = None
        if is_silence:
            use_meas = True
            why = "silence"
            word_reasons.add("silence")
        elif (
            not silence_only
            and i > 0
            and 0 < delta <= 1.3 + 1e-9
            and p_len < 0.2
            and is_held_first_letter(glyph_words[w_num - 1][2], glyph_words[chosen_seq[i - 1] - 1][2])
        ):
            if delta > 0.4:
                uncertain += 1
                why = "uncertain"
        elif not silence_only and (
            delta < -0.4
            or delta > (0.8 if i > 0 and is_nasal_junction(glyph_words[w_num - 1][2], glyph_words[chosen_seq[i - 1] - 1][2]) else 0.4)
        ):
            use_meas = True
            why = "word"
            word_reasons.add("word")
        elif not silence_only and (0.4 < delta <= 0.8 and p_len < 0.2):
            uncertain += 1
            why = "uncertain"

        start = meas if use_meas else base
        if why == "word" and i > 0 and visit_last is not None:
            prev_word_txt = glyph_words[chosen_seq[i - 1] - 1][2]
            cur_word_txt = glyph_words[w_num - 1][2]
            if is_held_first_letter(cur_word_txt, prev_word_txt):
                prev_last = visit_last[i - 1]
                meas_f = int(round(meas / FR))
                if meas_f > prev_last and not quiet[prev_last:meas_f].any():
                    start = min(meas, round((prev_last + 3) * FR, 3))

        items.append(
            {
                "word": w_num,
                "old_start": ship_start,
                "old_end": ship_end,
                "base_start": base,
                "meas_start": meas,
                "start": round(start, 3),
                "use_meas": use_meas,
                "why": why,
            }
        )

    return items, word_reasons, uncertain


def build_final_segments(items, meas_last_end, last_frame, shift):
    """Resolve neighbour collisions (>= 0.06 s), build segments and moved list.

    Returns (segments, moved_list, order_ok).
    """
    k = len(items)
    if k == 0:
        return [], [], False

    # Promote kept bases that collide with a measured neighbour.
    changed = True
    while changed:
        changed = False
        for i in range(1, k):
            if items[i]["start"] - items[i - 1]["start"] < MIN_GAP - 1e-9:
                cur_m = items[i]["use_meas"]
                prev_m = items[i - 1]["use_meas"]
                if not cur_m and prev_m:
                    items[i]["start"] = round(items[i]["meas_start"], 3)
                    items[i]["use_meas"] = True
                    items[i]["why"] = "word"
                    changed = True
                elif not cur_m and not prev_m:
                    # Two shipped starts (almost) on top of each other: measure both.
                    for it in (items[i - 1], items[i]):
                        it["start"], it["use_meas"], it["why"] = round(it["meas_start"], 3), True, "word"
                    changed = True
                elif cur_m and not prev_m:
                    items[i - 1]["start"] = round(items[i - 1]["meas_start"], 3)
                    items[i - 1]["use_meas"] = True
                    items[i - 1]["why"] = "word"
                    changed = True

    order_ok = all(
        items[i]["start"] - items[i - 1]["start"] >= MIN_GAP - 1e-9 for i in range(1, k)
    )

    segs = []
    moved = []
    for i, it in enumerate(items):
        st = round(it["start"], 3)
        if not it["use_meas"]:
            base_end = round(it["old_end"] + shift, 3)
            en = min(base_end, round(items[i + 1]["start"], 3)) if i < k - 1 else base_end
            if en <= st:  # shipped end lies before its own start: close the word at its neighbour
                en = round(items[i + 1]["start"], 3) if i < k - 1 else round(meas_last_end, 3)
        else:
            en = round(items[i + 1]["start"], 3) if i < k - 1 else round(meas_last_end, 3)
            old_s = None if it["old_start"] is None else round(it["old_start"], 3)
            moved.append([i, int(it["word"]), old_s, st, it["why"]])
        segs.append({"wordIndex": int(it["word"]), "startSec": st, "endSec": en})

    if last_frame is not None:
        segs[-1]["endSec"] = max(segs[-1]["endSec"], round(last_frame * FR, 3))

    if any(s["endSec"] <= s["startSec"] for s in segs):
        order_ok = False

    return segs, moved, order_ok


def has_repair(data, ayah_num):
    for rep in data.get("repairs") or []:
        if rep.get("kind") == REPAIR_KIND and rep.get("ayah") == ayah_num:
            return True
    return False


def detail_text(ayah_num, reasons, m, seq_name, moved_count):
    parts = ", ".join(reasons)
    if m is not None:
        return (
            f"Fixed ayah {ayah_num} ({parts}; median shift {m:+.3f}s; "
            f"seq={seq_name}; moved={moved_count}w)"
        )
    return f"Fixed ayah {ayah_num} ({parts}; seq={seq_name}; moved={moved_count}w)"


def ordered_reasons(reasons_set):
    return [r for r in REASON_ORDER if r in reasons_set]


def check_accept(
    reasons,
    audit_match,
    n,
    new_segs,
    moved,
    order_ok,
    quiet,
    get_em,
    vocab,
    old_segs,
    expected_words,
):
    """Evaluate acceptance rules. Returns (why_or_None, wm_old_or_None, wm_new_or_None)."""
    rset = set(reasons)
    min_match = 0.4 if rset == {"silence"} else 0.6
    if audit_match is None or audit_match < min_match:
        return "match", None, None
    if set(s["wordIndex"] for s in new_segs) != set(range(1, n + 1)):
        return "missing", None, None
    if not order_ok:
        return "order", None, None

    if rset == {"silence"}:
        for mv in moved:
            if WSA.quiet_from(quiet, mv[3]) > 0.12:
                return "onset", None, None
        return None, None, None

    em = get_em()
    wm_new = word_match(em, vocab, new_segs, expected_words)
    wm_old = word_match(em, vocab, old_segs, expected_words)

    if "missing" in rset or "backward" in rset:
        if wm_new < 0.5:
            return "wm-min", wm_old, wm_new
        return None, wm_old, wm_new

    # shift, word, or repeat
    if not (wm_new > wm_old):
        return "wm", wm_old, wm_new
    return None, wm_old, wm_new


def process_surah(reciter, surah, audit_row, vocab, force, qa_cache, qa_env):
    """Compute patches and report entries for one (reciter, surah). Never writes files."""
    key = f"{reciter}_{surah}"
    em_path = qa_cache / "emissions" / f"{key}.npy"
    env_path = qa_env / f"{key}.i8"
    timing_path = TIMINGS_DIR / reciter / f"{surah}.json"
    glyph_path = GLYPHS_DIR / f"{surah}.json"

    if not em_path.exists():
        return ("skip", f"skip {key}: no emissions", None)
    if not env_path.exists():
        return ("skip", f"skip {key}: no env", None)
    if not timing_path.exists():
        return ("skip", f"skip {key}: no timings", None)
    if not glyph_path.exists():
        return ("skip", f"skip {key}: no glyphs", None)

    data = json.loads(timing_path.read_text())
    glyphs = json.loads(glyph_path.read_text())
    glyph_by_a = {g["a"]: g for g in glyphs}
    verses_by_a = {v["ayahNumber"]: v for v in data.get("verseTimings") or []}

    db = np.frombuffer(env_path.read_bytes(), dtype=np.int8)
    quiet = quiet_mask(db, len(db))

    em_box = [None]
    T_box = [len(db)]

    def get_em():
        if em_box[0] is None:
            arr = np.load(em_path, mmap_mode="r")
            em_box[0] = arr
            T_box[0] = int(arr.shape[0])
        return em_box[0]

    audit_ayahs = audit_row.get("ayahs") or []
    seg_by_a = {ay["a"]: ay["seg"] for ay in audit_ayahs if ay.get("seg")}
    last_a = max((ay["a"] for ay in audit_ayahs), default=0)

    entries = []
    patches = []
    uncertain_total = 0

    for ay in audit_ayahs:
        a = ay["a"]
        if not force and has_repair(data, a):
            continue

        old_v = verses_by_a.get(a)
        glyph_ay = glyph_by_a.get(a)
        own_seg = ay.get("seg") or []

        dev = ay.get("dev") or []
        devs = [float(d) for d in dev if d is not None]
        m = float(np.median(devs)) if devs else None
        shift = m if (m is not None and abs(m) > 0.2) else 0.0

        rset = set()
        if m is not None and abs(m) > 0.2:
            rset.add("shift")

        # Out-of-order starts, or a word whose end is not after its own start.
        is_back = bool(ay.get("back")) or any(
            x["endSec"] <= x["startSec"] for x in ((old_v or {}).get("segments") or [])
        )
        has_missing = bool(ay.get("missing"))
        seq_diff = ay.get("seqOld") is not None
        need_viterbi = seq_diff or has_missing or is_back

        if old_v is None or glyph_ay is None or not own_seg:
            if has_missing:
                rset.add("missing")
            if is_back:
                rset.add("backward")
            if rset:
                entries.append(
                    {
                        "r": reciter,
                        "s": surah,
                        "a": a,
                        "reasons": ordered_reasons(rset),
                        "accepted": False,
                        "why": "no-window",
                        "m": round(m, 3) if m is not None else None,
                        "wmOld": None,
                        "wmNew": None,
                        "sequence": None,
                        "oldFirst": (
                            old_v["segments"][0]["startSec"]
                            if old_v and old_v.get("segments")
                            else None
                        ),
                        "newFirst": None,
                        "moved": [],
                        "uncertain": 0,
                    }
                )
            continue

        n = int(ay.get("n") or len(glyph_ay["w"]))
        old_segs = old_v.get("segments") or []
        old_first = old_segs[0]["startSec"] if old_segs else None
        shipped_ordered = sorted(old_segs, key=lambda s: s["startSec"]) if is_back else list(old_segs)
        opening = a == 1 or (surah == 42 and a == 2)
        glyph_words = glyph_ay["w"]
        expected_words = [A.fold(A.spoken(w[2], opening)) for w in glyph_words]

        if need_viterbi:
            em = get_em()
            T_em = T_box[0]
            q_use = fit_quiet(quiet, T_em)

            own_start_sec = min(s[1] for s in own_seg)
            own_end_sec = max(s[2] for s in own_seg)
            if a == 1 or (a - 1) not in seg_by_a:
                win_start_sec = own_start_sec - 1.0
            else:
                win_start_sec = seg_by_a[a - 1][-1][2]
            if a == last_a or (a + 1) not in seg_by_a:
                win_end_sec = own_end_sec + 1.0
            else:
                win_end_sec = seg_by_a[a + 1][0][1]

            win_start_sec = min(win_start_sec, own_start_sec)
            win_end_sec = max(win_end_sec, own_end_sec)
            w0 = max(0, min(T_em, int(round(win_start_sec / FR))))
            w1 = max(0, min(T_em, int(round(win_end_sec / FR))))

            if w1 <= w0:
                if has_missing:
                    rset.add("missing")
                if is_back:
                    rset.add("backward")
                entries.append(
                    {
                        "r": reciter,
                        "s": surah,
                        "a": a,
                        "reasons": ordered_reasons(rset) or (["missing"] if has_missing else ["repeat"]),
                        "accepted": False,
                        "why": "no-window",
                        "m": round(m, 3) if m is not None else None,
                        "wmOld": None,
                        "wmNew": None,
                        "sequence": None,
                        "oldFirst": old_first,
                        "newFirst": None,
                        "moved": [],
                        "uncertain": 0,
                    }
                )
                continue

            word_tokens = [
                A.letters(w[2], vocab, opening, i > 0) for i, w in enumerate(glyph_words)
            ]
            old_seq = [int(s["wordIndex"]) for s in shipped_ordered]
            new_seq = [int(s[0]) for s in own_seg]
            plain_seq = list(range(1, n + 1))

            candidates = []
            seen_seqs = []
            if valid_word_seq(old_seq, n, require_all=True):
                candidates.append(("old", old_seq))
                seen_seqs.append(old_seq)
            if valid_word_seq(new_seq, n, require_all=False) and new_seq not in seen_seqs:
                candidates.append(("new", new_seq))
                seen_seqs.append(new_seq)
            if plain_seq not in seen_seqs:
                candidates.append(("plain", plain_seq))

            em_win = np.asarray(em[w0:w1], dtype=np.float32)
            scored = []
            for cname, cseq in candidates:
                res = align_sequence(em_win, w0, cseq, word_tokens)
                if res is not None:
                    scored.append((cname, res[0], res[1], res[2], res[3]))

            if not scored:
                if has_missing:
                    rset.add("missing")
                if is_back:
                    rset.add("backward")
                entries.append(
                    {
                        "r": reciter,
                        "s": surah,
                        "a": a,
                        "reasons": ordered_reasons(rset) or (["missing"] if has_missing else ["repeat"]),
                        "accepted": False,
                        "why": "no-candidate",
                        "m": round(m, 3) if m is not None else None,
                        "wmOld": None,
                        "wmNew": None,
                        "sequence": None,
                        "oldFirst": old_first,
                        "newFirst": None,
                        "moved": [],
                        "uncertain": 0,
                    }
                )
                continue

            best_score = max(x[4] for x in scored)
            old_cand = next((x for x in scored if x[0] == "old"), None)
            if old_cand is not None:
                if (best_score - old_cand[4]) <= OLD_PREF_MARGIN:
                    chosen = old_cand
                else:
                    prio = {"old": 0, "new": 1, "plain": 2}
                    chosen = max(scored, key=lambda x: (x[4], -prio.get(x[0], 9)))
                    rset.add("repeat")
                if has_missing:
                    rset.add("missing")
                if is_back:
                    rset.add("backward")
            else:
                prio = {"old": 0, "new": 1, "plain": 2}
                chosen = max(scored, key=lambda x: (x[4], -prio.get(x[0], 9)))
                if has_missing:
                    rset.add("missing")
                if is_back:
                    rset.add("backward")

            seq_name, vis, visit_last, last_frame, _ = chosen
            chosen_seq = [w for w, _ in vis]
            meas_starts, meas_last_end = measured_bounds(vis, last_frame, q_use, w0, w1, T_em)
        else:
            q_use = quiet
            seq_name = "old"
            chosen_seq = [int(s["wordIndex"]) for s in shipped_ordered]
            meas_starts = [float(s[1]) for s in own_seg]
            meas_last_end = float(own_seg[-1][2])
            visit_last = None
            last_frame = None
            if len(chosen_seq) != len(meas_starts):
                continue

        items, word_reasons, uncertain = evaluate_items(
            chosen_seq,
            shipped_ordered,
            meas_starts,
            visit_last,
            glyph_words,
            q_use,
            shift,
            silence_only=False,
        )
        uncertain_total += uncertain
        rset.update(word_reasons)

        reasons = ordered_reasons(rset)
        if not reasons:
            continue

        new_segs, moved, order_ok = build_final_segments(items, meas_last_end, last_frame, shift)
        new_first = new_segs[0]["startSec"] if new_segs else None
        audit_match = ay.get("match")

        why, wm_old, wm_new = check_accept(
            reasons,
            audit_match,
            n,
            new_segs,
            moved,
            order_ok,
            q_use,
            get_em,
            vocab,
            old_segs,
            expected_words,
        )

        # Retry with only "silence" moves and shift 0 when multi-reason ayah fails "wm".
        shipped_seq = [int(s["wordIndex"]) for s in shipped_ordered]
        if (
            why == "wm"
            and len(reasons) > 1
            and "silence" in rset
            and chosen_seq == shipped_seq
        ):
            r_items, r_word_reasons, r_unc = evaluate_items(
                chosen_seq,
                shipped_ordered,
                meas_starts,
                visit_last,
                glyph_words,
                q_use,
                0.0,
                silence_only=True,
            )
            if "silence" in r_word_reasons:
                r_segs, r_moved, r_order_ok = build_final_segments(
                    r_items, meas_last_end, last_frame, 0.0
                )
                r_why, _, _ = check_accept(
                    ["silence"],
                    audit_match,
                    n,
                    r_segs,
                    r_moved,
                    r_order_ok,
                    q_use,
                    get_em,
                    vocab,
                    old_segs,
                    expected_words,
                )
                if r_why is None:
                    reasons = ["silence"]
                    new_segs = r_segs
                    moved = r_moved
                    new_first = new_segs[0]["startSec"] if new_segs else None
                    why = None
                    uncertain = r_unc
                    em = get_em()
                    wm_new = word_match(em, vocab, new_segs, expected_words)

        accepted = why is None
        entry = {
            "r": reciter,
            "s": surah,
            "a": a,
            "reasons": reasons,
            "accepted": accepted,
            "why": why,
            "m": round(m, 3) if m is not None else None,
            "wmOld": round(wm_old, 4) if wm_old is not None else None,
            "wmNew": round(wm_new, 4) if wm_new is not None else None,
            "sequence": seq_name,
            "oldFirst": old_first,
            "newFirst": new_first,
            "moved": moved,
            "uncertain": uncertain,
        }
        entries.append(entry)

        if accepted:
            repair = {
                "kind": REPAIR_KIND,
                "ayah": a,
                "detail": detail_text(a, reasons, m, seq_name, len(moved)),
                "evidence": {
                    "reasons": reasons,
                    "medianShiftSec": round(m, 3) if m is not None else None,
                    "match": audit_match,
                    "wordMatchOld": round(wm_old, 4) if wm_old is not None else None,
                    "wordMatchNew": round(wm_new, 4) if wm_new is not None else None,
                    "sequence": seq_name,
                    "movedWords": len(moved),
                },
            }
            patches.append({"a": a, "segments": new_segs, "repair": repair})

    return (
        "ok",
        {
            "r": reciter,
            "s": surah,
            "ayahsTotal": len(audit_ayahs),
            "uncertainTotal": uncertain_total,
            "entries": entries,
            "patches": patches,
            "timingPath": str(timing_path),
        },
        None,
    )


def _worker(task):
    reciter, surah, audit_row, vocab, force, qa_cache, qa_env = task
    try:
        return process_surah(reciter, surah, audit_row, vocab, force, Path(qa_cache), Path(qa_env))
    except Exception as exc:
        return ("error", f"error {reciter}_{surah}: {type(exc).__name__}: {exc}", None)


def apply_and_write(payload, dry):
    """Apply accepted patches, adjust affected window boundaries, write JSON (parent only)."""
    patches = payload["patches"]
    if not patches:
        return 0

    timing_path = Path(payload["timingPath"])
    data = json.loads(timing_path.read_text())
    verses_by_a = {v["ayahNumber"]: v for v in data.get("verseTimings") or []}
    rewritten = set()

    repairs = [r for r in (data.get("repairs") or [])]
    for p in patches:
        a = p["a"]
        v = verses_by_a.get(a)
        if v is None:
            continue
        v["segments"] = p["segments"]
        v.pop("misaligned", None)
        rewritten.add(a)
        repairs = [r for r in repairs if not (r.get("kind") == REPAIR_KIND and r.get("ayah") == a)]
        repairs.append(p["repair"])
    data["repairs"] = repairs

    changed_windows = set()

    # Ayah 1: expand window start backward only when first segment starts > 0.15 s earlier.
    if 1 in rewritten and 1 in verses_by_a and verses_by_a[1].get("segments"):
        v1 = verses_by_a[1]
        first_start = v1["segments"][0]["startSec"]
        old_from = v1["timestampFromSec"]
        if old_from - first_start > 0.15 + 1e-9:
            new_from = round(min(old_from, first_start), 3)
            if new_from != old_from:
                v1["timestampFromSec"] = new_from
                changed_windows.add(1)

    # Every boundary (a, a+1) where either ayah was rewritten.
    boundaries = sorted({b for a in rewritten for b in (a - 1, a) if b >= 1})
    for a in boundaries:
        if a not in verses_by_a or (a + 1) not in verses_by_a:
            continue
        va = verses_by_a[a]
        vb = verses_by_a[a + 1]
        if not va.get("segments") or not vb.get("segments"):
            continue
        E = va["segments"][-1]["endSec"]
        S = vb["segments"][0]["startSec"]
        if E > S:
            last_seg = va["segments"][-1]
            last_seg["endSec"] = round(max(S, last_seg["startSec"] + 0.1), 3)
            E = last_seg["endSec"]
        if E <= S:
            old_to = va["timestampToSec"]
            if old_to < E - 0.15 - 1e-9 or old_to > S + 0.15 + 1e-9:
                new_to = round(min(max(old_to, E), S), 3)
                if new_to != old_to:
                    va["timestampToSec"] = new_to
                    changed_windows.add(a)
            old_fr = vb["timestampFromSec"]
            if old_fr < E - 0.15 - 1e-9 or old_fr > S + 0.15 + 1e-9:
                new_fr = round(min(max(old_fr, E), S), 3)
                if new_fr != old_fr:
                    vb["timestampFromSec"] = new_fr
                    changed_windows.add(a + 1)

    for a_num in changed_windows:
        v = verses_by_a[a_num]
        v["durationSec"] = round(v["timestampToSec"] - v["timestampFromSec"], 2)

    if not dry:
        timing_path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))

    return len(changed_windows)


def load_audit_rows(in_path, reciter_arg, surah_args):
    """Load deduplicated audit rows per (reciter, surah)."""
    by_reciter = {}
    if in_path.is_file():
        with in_path.open() as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                row = json.loads(line)
                by_reciter.setdefault(row["r"], {})[row["s"]] = row
        reciters = sorted(by_reciter) if reciter_arg == "all" else [
            r.strip() for r in reciter_arg.split(",") if r.strip()
        ]
    else:
        if reciter_arg == "all":
            reciters = sorted(p.stem for p in in_path.glob("*.jsonl")) if in_path.exists() else []
        else:
            reciters = [r.strip() for r in reciter_arg.split(",") if r.strip()]
        for rec in reciters:
            fp = in_path / f"{rec}.jsonl"
            if not fp.exists():
                print(f"skip {rec}: no audit file {fp}", flush=True)
                continue
            rows = {}
            with fp.open() as f:
                for line in f:
                    line = line.strip()
                    if not line:
                        continue
                    row = json.loads(line)
                    rows[row["s"]] = row
            by_reciter[rec] = rows

    wanted_surahs = None if (not surah_args or surah_args == ["all"]) else {int(x) for x in surah_args}
    tasks = []
    for rec in reciters:
        rows = by_reciter.get(rec, {})
        for surah in sorted(rows):
            if wanted_surahs is not None and surah not in wanted_surahs:
                continue
            tasks.append((rec, surah, rows[surah]))
    return tasks


def merge_report(report_path, stream_results, force):
    """Merge new stream results into report JSON by stream key '<reciter>_<surah>'."""
    if report_path.exists():
        data = json.loads(report_path.read_text())
        streams = data.get("streams") or {}
    else:
        streams = {}

    for res in stream_results:
        r, s = res["r"], res["s"]
        skey = f"{r}_{s}"
        if not force and skey in streams:
            prev_by_a = {e["a"]: e for e in (streams[skey].get("entries") or [])}
            for e in res["entries"]:
                prev_by_a[e["a"]] = e
            merged_entries = [prev_by_a[a] for a in sorted(prev_by_a)]
            prev_win = int(streams[skey].get("windowsMoved") or 0)
            win_moved = max(prev_win, res["windowsMoved"])
            unc_total = max(int(streams[skey].get("uncertainTotal") or 0), res["uncertainTotal"])
        else:
            merged_entries = res["entries"]
            win_moved = res["windowsMoved"]
            unc_total = res["uncertainTotal"]
        streams[skey] = {
            "r": r,
            "s": s,
            "ayahsTotal": res["ayahsTotal"],
            "uncertainTotal": unc_total,
            "windowsMoved": win_moved,
            "entries": merged_entries,
        }

    report_path.parent.mkdir(parents=True, exist_ok=True)
    report_path.write_text(json.dumps({"streams": streams}, ensure_ascii=False, indent=2) + "\n")


def print_table(stream_results):
    by_rec = {}
    for res in stream_results:
        st = by_rec.setdefault(
            res["r"],
            {
                "ayahs": 0,
                "fixed": 0,
                "fixed_reasons": Counter(),
                "moved_reasons": Counter(),
                "uncertain": 0,
                "rejected": Counter(),
                "windows": 0,
            },
        )
        st["ayahs"] += res["ayahsTotal"]
        st["windows"] += res["windowsMoved"]
        st["uncertain"] += res["uncertainTotal"]
        for e in res["entries"]:
            if e["accepted"]:
                st["fixed"] += 1
                for rr in e["reasons"]:
                    st["fixed_reasons"][rr] += 1
                for mv in e.get("moved") or []:
                    st["moved_reasons"][mv[4]] += 1
            else:
                st["rejected"][e["why"] or "unknown"] += 1

    header = (
        f"{'reciter':<20} {'ayahs':>6} {'fixed':>6} {'unc':>5} {'win':>5}  "
        f"{'fixed(reason)':<36}  {'moved(reason)':<28}  {'rejected(rule)'}"
    )
    print(header)
    for rec in sorted(by_rec):
        st = by_rec[rec]
        fr_str = " ".join(f"{k}:{st['fixed_reasons'][k]}" for k in REASON_ORDER if st["fixed_reasons"][k])
        mv_str = " ".join(f"{k}:{st['moved_reasons'][k]}" for k in MOVE_REASON_ORDER if st["moved_reasons"][k])
        rj_str = " ".join(f"{k}:{v}" for k, v in sorted(st["rejected"].items()))
        print(
            f"{rec:<20} {st['ayahs']:>6} {st['fixed']:>6} {st['uncertain']:>5} {st['windows']:>5}  "
            f"{fr_str:<36}  {mv_str:<28}  {rj_str}"
        )


def selftest():
    """Synthetic linear CTC Viterbi, held-letter, and word-move assertions."""
    # Case 1: tokens [1, 1, 2] over 7 frames (blank=0). Repeated token 1 requires a blank between.
    T, V = 7, 4
    em = np.full((T, V), -5.0, dtype=np.float32)
    targets = [0, 1, 0, 1, 2, 2, 0]
    for t, tok in enumerate(targets):
        em[t, tok] = -0.1
    path, score = linear_viterbi(em, [1, 1, 2], blank=0)
    # State 5 (token 2) must end in trailing blank state 6, never back to state 0.
    expected_path = np.array([0, 1, 2, 3, 5, 5, 6], dtype=np.int32)
    assert np.array_equal(path, expected_path), f"path mismatch: {path} != {expected_path}"
    lab = np.array([0, 1, 0, 1, 0, 2, 0], dtype=np.int32)
    expected_score = float(sum(em[t, lab[expected_path[t]]] for t in range(T)))
    assert abs(score - expected_score) < 1e-5, f"score mismatch: {score} != {expected_score}"
    assert np.all(np.diff(path) >= 0), "path jumped backward"

    # Case 2: direct skip over blank between distinct tokens [2, 3]
    em2 = np.full((2, 5), -10.0, dtype=np.float32)
    em2[0, 2] = -0.2
    em2[1, 3] = -0.2
    path2, score2 = linear_viterbi(em2, [2, 3], blank=0)
    assert np.array_equal(path2, np.array([1, 3], dtype=np.int32)), f"skip failed: {path2}"
    assert abs(score2 - (-0.4)) < 1e-5, f"score2 mismatch: {score2}"

    # Case 3: impossible window for repeated identical tokens [1, 1] in 2 frames
    em3 = np.zeros((2, 3), dtype=np.float32)
    _, score3 = linear_viterbi(em3, [1, 1], blank=0)
    assert score3 <= NEG / 2, f"expected infeasible score, got {score3}"

    # Case 4: align_sequence visit extraction including per-visit last-letter frame
    res = align_sequence(em, 10, [1, 2], [[1, 1], [2]])
    assert res is not None
    vis, v_last, last_f, _ = res
    assert vis == [(1, 11), (2, 14)], f"unexpected vis: {vis}"
    assert v_last == [13, 15], f"unexpected visit_last: {v_last}"
    assert last_f == 15, f"unexpected last_frame: {last_f}"

    # Case 5: held-letter checks
    assert is_held_first_letter("رَّحِيمٌ", "قُلۡ") is True
    assert is_held_first_letter("يَعۡمَلُ", "مِن") is True
    assert is_held_first_letter("لَّدُنۡهُ", "مِنۡ") is True
    assert is_held_first_letter("رَّحِيمٌ", "غَفُورٌ") is True
    assert is_held_first_letter("مِن", "هُدًى") is True
    assert is_held_first_letter("يَوۡمَ", "مِنَ") is False
    assert is_held_first_letter("بَيۡتِ", "مِن") is False
    assert is_nasal_junction("قَبۡلِكَ", "مِّن") is True
    assert is_nasal_junction("جَبَّارٖ", "مُتَكَبِّرٖ") is True
    assert is_nasal_junction("قَالُواْ", "ءَامَنَ") is False
    assert is_nasal_junction("كُنتُ", "مَا") is False
    assert is_held_first_letter("وَهُدٗى", "وَرَحۡمَةٗ") is True

    # Case 6: kept word holds its end through a pause when next start moves later
    items = [
        {"word": 1, "old_start": 0.0, "old_end": 0.5, "base_start": 0.0, "meas_start": 0.0, "start": 0.0, "use_meas": False, "why": None},
        {"word": 2, "old_start": 0.6, "old_end": 1.0, "base_start": 0.6, "meas_start": 1.2, "start": 1.2, "use_meas": True, "why": "silence"},
    ]
    segs, moved, ok = build_final_segments(items, 1.8, None, 0.0)
    assert ok and segs[0]["endSec"] == 0.5 and segs[1]["startSec"] == 1.2 and segs[1]["endSec"] == 1.8, (segs, moved, ok)
    assert moved == [[1, 2, 0.6, 1.2, "silence"]], moved

    # Case 7: pause inside [base, measured] triggers "silence" when it ends <= 0.35 s before measured
    q7 = np.zeros(120, dtype=bool)
    q7[55:70] = True  # quiet 1.10s..1.40s (0.30s) inside [base=1.00s, meas=1.44s]
    ship7 = [{"wordIndex": 1, "startSec": 0.0, "endSec": 0.9}, {"wordIndex": 2, "startSec": 1.0, "endSec": 1.8}]
    it7, wr7, unc7 = evaluate_items([1, 2], ship7, [0.0, 1.44], None, [["", "", ""], ["", "", ""]], q7, 0.0)
    assert it7[1]["why"] == "silence" and wr7 == {"silence"} and unc7 == 0, (it7, wr7, unc7)

    # Case 8: quiet run ending > 0.35 s before measured falls back to "word" (not "silence" / "uncertain")
    q8 = np.zeros(120, dtype=bool)
    q8[50:65] = True  # quiet 1.00s..1.30s (0.30s), ends 0.60s before meas=1.90s
    ship8 = [{"wordIndex": 1, "startSec": 0.0, "endSec": 0.9}, {"wordIndex": 2, "startSec": 1.0, "endSec": 2.0}]
    it8, wr8, unc8 = evaluate_items([1, 2], ship8, [0.0, 1.90], None, [["", "", ""], ["", "", ""]], q8, 0.0)
    assert it8[1]["why"] == "word" and wr8 == {"word"} and unc8 == 0, (it8, wr8, unc8)

    # Case 9: held first letter with 0 < delta <= 1.3 and P < 0.2 keeps base ("uncertain" if delta > 0.4)
    q9 = np.zeros(150, dtype=bool)
    ship9 = [{"wordIndex": 1, "startSec": 0.0, "endSec": 0.9}, {"wordIndex": 2, "startSec": 1.0, "endSec": 2.2}]
    gw9 = [["", "", "مِن"], ["", "", "يَعۡمَلُ"]]
    it9, wr9, unc9 = evaluate_items([1, 2], ship9, [0.0, 2.0], None, gw9, q9, 0.0)
    assert not it9[1]["use_meas"] and it9[1]["start"] == 1.0 and it9[1]["why"] == "uncertain", it9
    assert wr9 == set() and unc9 == 1, (wr9, unc9)

    # Case 10: apply_and_write ignores <= 0.15 s window drift and clamps > 0.15 s drift
    import tempfile
    with tempfile.TemporaryDirectory() as td:
        tp = Path(td) / "1.json"
        doc = {
            "verseTimings": [
                {
                    "ayahNumber": 1,
                    "timestampFromSec": 0.5,
                    "timestampToSec": 1.9,
                    "durationSec": 1.4,
                    "segments": [{"wordIndex": 1, "startSec": 0.4, "endSec": 2.0}],
                },
                {
                    "ayahNumber": 2,
                    "timestampFromSec": 2.7,
                    "timestampToSec": 4.0,
                    "durationSec": 1.3,
                    "segments": [{"wordIndex": 1, "startSec": 2.5, "endSec": 3.8}],
                },
            ],
            "repairs": [],
        }
        tp.write_text(json.dumps(doc))
        patch = {
            "timingPath": str(tp),
            "patches": [
                {
                    "a": 1,
                    "segments": [{"wordIndex": 1, "startSec": 0.4, "endSec": 2.0}],
                    "repair": {"kind": REPAIR_KIND, "ayah": 1, "detail": "test", "evidence": {}},
                }
            ],
        }
        moved_win = apply_and_write(patch, dry=False)
        out10 = json.loads(tp.read_text())
        v1_10, v2_10 = out10["verseTimings"]
        assert moved_win == 1, moved_win
        assert v1_10["timestampFromSec"] == 0.5 and v1_10["timestampToSec"] == 1.9, v1_10
        assert v2_10["timestampFromSec"] == 2.5 and v2_10["durationSec"] == 1.5, v2_10

    print("selftest ok")


def main():
    args = sys.argv[1:]
    if "--selftest" in args:
        selftest()
        return

    dry = "--dry" in args
    force = "--force" in args
    in_path = Path(next((a.split("=", 1)[1] for a in args if a.startswith("--in=")), DEFAULT_IN))
    report_arg = next((a.split("=", 1)[1] for a in args if a.startswith("--report=")), None)
    report_path = Path(report_arg) if report_arg is not None else DEFAULT_REPORT
    jobs = max(1, int(next((a.split("=", 1)[1] for a in args if a.startswith("--jobs=")), "4")))
    pos = [a for a in args if not a.startswith("--")]

    if not pos:
        print(
            "Usage: python3 scripts/qa/fix-word-sync.py <reciter[,..]|all> [surah ...] "
            "[--in=PATH] [--dry] [--force] [--jobs=N] [--report=FILE] [--selftest]",
            file=sys.stderr,
        )
        sys.exit(2)

    raw_tasks = load_audit_rows(in_path, pos[0], pos[1:])
    if not raw_tasks:
        print("no audit rows matched")
        return

    vocab = WSA.load_vocab()
    tasks = [
        (rec, surah, row, vocab, force, str(QA_CACHE), str(QA_ENV))
        for rec, surah, row in raw_tasks
    ]

    stream_results = []

    def handle(result):
        status, payload, _ = result
        if status != "ok":
            print(payload, flush=True)
            return
        win_moved = apply_and_write(payload, dry)
        stream_results.append(
            {
                "r": payload["r"],
                "s": payload["s"],
                "ayahsTotal": payload["ayahsTotal"],
                "uncertainTotal": payload["uncertainTotal"],
                "windowsMoved": win_moved,
                "entries": payload["entries"],
            }
        )

    if jobs == 1 or len(tasks) == 1:
        for task in tasks:
            handle(_worker(task))
    else:
        with mp.Pool(processes=jobs) as pool:
            for result in pool.imap_unordered(_worker, tasks):
                handle(result)

    print_table(stream_results)
    if (not dry) or (report_arg is not None):
        merge_report(report_path, stream_results, force)


if __name__ == "__main__":
    main()
