#!/usr/bin/env python3
"""Repair meaning-clip word timings (ta, hi, ur, id, bn) using pause-split Whisper.

Two targeted per-ayah steps, only when needed:
  A. Stuck: one word lasts > 3.0 s from its start to the next word's start
     (ayahs of 1-3 words ignored), or 7 successive starts fall within 0.6 s.
     Cut the clip at pauses (>= 0.2 s, midpoint, pieces >= 6 s, last merged
     if < 2 s), hear each piece with Whisper, add piece offsets, join, run
     map_by_letters onto the existing timing words, and apply the worker's
     cleanup (respread_collapsed -> snap_pauses -> widen_short). Accept only
     if match >= 0.7 AND the result is no longer stuck; else keep old times.
  B. Pauses: for each inner pause (>= 0.25 s) where no spoken word starts
     within 0.15 s of the pause end, hear the 3 s after the pause, find the
     first word with first_word_after, and anchor it with apply_anchor.
     Unheard pauses are left unchanged and reported. delay_unanchored is never
     called. With --check-all-pauses, also check pauses that already look
     aligned and report how many disagree.

Imports word_map.py and refine-en-meaning-times.py immediately; loads
align-meaning-whisper.py / mlx_whisper lazily so tests and --dry-run run on
plain python3 without mlx_whisper installed.
"""
import argparse
import concurrent.futures
import copy
import importlib.util
import json
import os
import subprocess
import sys
import tempfile

_GEN_DIR = os.path.dirname(os.path.abspath(__file__))
_LIB_DIR = os.path.join(_GEN_DIR, "..", "lib")
_ALIGN_PATH = os.path.join(_GEN_DIR, "align-meaning-whisper.py")
_REFINE_PATH = os.path.join(_GEN_DIR, "refine-en-meaning-times.py")
_DEFAULT_TRANSLATIONS_DIR = os.path.join(_GEN_DIR, "..", "..", "public", "data", "quran-translations")
_DEFAULT_VERSES_DIR = os.path.join(_GEN_DIR, "..", "..", "public", "data", "quran-verses")

if _LIB_DIR not in sys.path:
    sys.path.insert(0, _LIB_DIR)
import word_map  # noqa: E402


def _load_module_from_path(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


refine_mod = _load_module_from_path("refine_en_meaning_times", _REFINE_PATH)

SUPPORTED_LANGS = ("ta", "hi", "ur", "id", "bn")
STUCK_LONG_WORD = 3.0
STUCK_BUNCH_COUNT = 7
STUCK_BUNCH_SPAN = 0.6
STEP_A_MIN_PAUSE = 0.2
STEP_A_MIN_PIECE = 6.0
STEP_A_MIN_LAST = 2.0
STEP_A_MIN_MATCH = 0.7
STEP_B_MIN_PAUSE = 0.25
STEP_B_NEAR_TOL = 0.15
STEP_B_WINDOW = 3.0
STEP_B_PAD_BEFORE_PE = 0.06
STEP_B_ADELAY = 0.30
STEP_B_MAX_LATE = 0.35
STEP_B_MIN_GAP = 0.05
# Three words in a row said in under this share of the ayah's own usual time.
STEP_B_RUSH_SHARE = 0.4

_ALIGN_MOD = None
_ALIGN_HAS_MLX = None


def _load_align_module(require_mlx=False):
    """Lazily load align-meaning-whisper.py.

    If require_mlx is False and mlx_whisper is not installed, temporarily
    provide a placeholder module only while executing top-level imports so
    pure helpers (snap_pauses, dur, silences) can be reused on plain python3.
    """
    global _ALIGN_MOD, _ALIGN_HAS_MLX
    if _ALIGN_MOD is not None:
        if require_mlx and not _ALIGN_HAS_MLX:
            raise RuntimeError(
                "mlx_whisper is required for Whisper transcription; run with MLX Python."
            )
        return _ALIGN_MOD

    has_mlx = importlib.util.find_spec("mlx_whisper") is not None
    if require_mlx and not has_mlx:
        raise RuntimeError(
            "mlx_whisper is required for Whisper transcription; run with MLX Python."
        )

    if has_mlx:
        mod = _load_module_from_path("align_meaning_whisper", _ALIGN_PATH)
        _ALIGN_MOD = mod
        _ALIGN_HAS_MLX = True
        return mod

    prev = sys.modules.get("mlx_whisper")
    stub = type(sys)("mlx_whisper")
    sys.modules["mlx_whisper"] = stub
    try:
        mod = _load_module_from_path("align_meaning_whisper", _ALIGN_PATH)
    finally:
        if prev is None:
            sys.modules.pop("mlx_whisper", None)
        else:
            sys.modules["mlx_whisper"] = prev
    _ALIGN_MOD = mod
    _ALIGN_HAS_MLX = False
    return mod


def dur(mp3):
    if _ALIGN_MOD is not None:
        return _ALIGN_MOD.dur(mp3)
    return refine_mod.dur(mp3)


def silences(mp3, d):
    if _ALIGN_MOD is not None:
        return _ALIGN_MOD.silences(mp3, d)
    return refine_mod.silences(mp3, d)


def snap_pauses(ws, sil, d):
    return _load_align_module(require_mlx=False).snap_pauses(ws, sil, d)


def _whisper_hear(wav_path, lang):
    return _load_align_module(require_mlx=True).heard(wav_path, lang)


def _probe_audio(mp3):
    d = dur(mp3)
    sil = silences(mp3, d) if d > 0 else []
    return d, sil


def _cut_piece_clip(mp3, start, end, out_wav):
    length = max(0.0, float(end) - float(start))
    res = subprocess.run(
        [
            "ffmpeg", "-v", "error", "-y",
            "-ss", f"{float(start):.3f}", "-t", f"{length:.3f}",
            "-i", mp3,
            "-ar", "16000", "-ac", "1",
            out_wav,
        ],
        capture_output=True, text=True,
    )
    if res.returncode != 0:
        raise RuntimeError(
            f"ffmpeg piece cut failed for {mp3} [{start:.3f}-{end:.3f}]: {res.stderr.strip()}"
        )
    return out_wav


def _cut_pause_clip(mp3, pe, out_wav):
    return refine_mod._cut_pause_clip(mp3, pe, out_wav)


def clip_stat_sig(mp3):
    st = os.stat(mp3)
    return f"{st.st_size}:{st.st_mtime_ns}"


def make_cache_key(lang, surah, ayah, start, end, clip_sig):
    return f"{lang}:{surah}:{ayah}:{float(start):.3f}-{float(end):.3f}:{clip_sig}"


def _voice_span(t0, t1, sil):
    """Duration between t0 and t1 excluding any silence intervals in sil."""
    if t1 <= t0:
        return 0.0
    if not sil:
        return t1 - t0
    return max(0.0, (t1 - t0) - refine_mod._pause_overlap(sil, t0, t1))


def stuck_reasons(ws, sil=None, d=None):
    """Return list of stuck defects for an ayah timing list, or [] if healthy.

    Subtracts silence intervals in `sil` from each word's voice span before
    comparing against STUCK_LONG_WORD. Also checks the last word from its start
    to clip end `d` when `d` is provided.
    """
    if len(ws) <= 3:
        return []
    sil = sil or ()
    reasons = []
    for i in range(len(ws) - 1):
        t0 = float(ws[i][1])
        t1 = float(ws[i + 1][1])
        gap = _voice_span(t0, t1, sil)
        if gap > STUCK_LONG_WORD:
            reasons.append({
                "type": "long_word",
                "index": i,
                "word": ws[i][0],
                "gap": round(gap, 3),
            })
    if d is not None:
        t0 = float(ws[-1][1])
        t1 = float(d)
        gap = _voice_span(t0, t1, sil)
        if gap > STUCK_LONG_WORD:
            reasons.append({
                "type": "long_word",
                "index": len(ws) - 1,
                "word": ws[-1][0],
                "gap": round(gap, 3),
            })
    for i in range(len(ws) - (STUCK_BUNCH_COUNT - 1)):
        span = float(ws[i + STUCK_BUNCH_COUNT - 1][1]) - float(ws[i][1])
        if span <= STUCK_BUNCH_SPAN:
            reasons.append({
                "type": "bunch",
                "index": i,
                "span": round(span, 3),
            })
    return reasons


def is_stuck(ws, sil=None, d=None):
    return bool(stuck_reasons(ws, sil, d))


def plan_pieces(sil, d, min_pause=STEP_A_MIN_PAUSE, min_piece=STEP_A_MIN_PIECE, min_last=STEP_A_MIN_LAST):
    """Cut [0, d] at midpoints of inner pauses >= min_pause.

    Each piece before the last is at least min_piece seconds long. The last
    piece is merged into the previous piece if shorter than min_last seconds.
    """
    d = float(d)
    if d <= 0:
        return []
    mids = sorted(
        (float(ps) + float(pe)) / 2.0
        for ps, pe in sil
        if (float(pe) - float(ps)) >= min_pause and float(ps) > 0.2 and float(pe) < d - 0.2
    )
    pieces = []
    cur = 0.0
    for mid in mids:
        if mid - cur >= min_piece:
            pieces.append((round(cur, 3), round(mid, 3)))
            cur = mid
    pieces.append((round(cur, 3), round(d, 3)))
    if len(pieces) >= 2 and (pieces[-1][1] - pieces[-1][0]) < min_last:
        pieces[-2] = (pieces[-2][0], pieces[-1][1])
        pieces.pop()
    return pieces


def join_piece_words(pieces_and_heard):
    """Offset and join [(start, end, heard_words), ...] into one heard word list."""
    joined = []
    for start, end, heard_words in pieces_and_heard:
        s = float(start)
        e_lim = float(end)
        for item in heard_words:
            word = str(item[0]).strip()
            if not word:
                continue
            b_abs = max(s, min(e_lim, s + float(item[1])))
            e_abs = max(b_abs, min(e_lim, s + float(item[2])))
            joined.append((word, round(b_abs, 3), round(e_abs, 3)))
    return joined


def apply_worker_cleanup(ws, sil, d, lang):
    """Run the exact cleanup order from align-meaning-whisper.py align()."""
    cleaned = [[w, min(float(b), float(d)), min(float(e), float(d))] for w, b, e in ws]
    lead = next((float(b) for a, b in sil if float(a) <= 0.02), 0.0)
    tail = next((float(a) for a, b in sil if float(b) >= float(d) - 0.02 and float(a) > lead), float(d))
    cleaned = word_map.respread_collapsed(cleaned, lang, lead, tail)
    if not os.environ.get("WHISPER_NO_SNAP"):
        cleaned = snap_pauses(word_map.monotonic(cleaned), sil, float(d))
    cleaned = word_map.widen_short(word_map.monotonic(cleaned))
    return refine_mod._clamp_monotonic(cleaned, float(d))


def evaluate_reheard_ayah(old_ws, joined_heard, sil, d, lang):
    """Map joined heard words onto old_ws's exact word list and decide acceptance.

    Returns (chosen_ws, accepted_bool, info_dict).
    """
    words = [w[0] for w in old_ws]
    mapped, ratio = word_map.map_by_letters(words, joined_heard, lang)
    cleaned = apply_worker_cleanup(mapped, sil, d, lang)
    if [w[0] for w in cleaned] != words:
        raise ValueError("Word list changed during Step A cleanup")
    still_stuck = stuck_reasons(cleaned, sil, d)
    accepted = (ratio >= STEP_A_MIN_MATCH) and not still_stuck
    info = {
        "match": round(ratio, 3),
        "heard_words": len(joined_heard),
        "accepted": accepted,
    }
    if not accepted:
        if ratio < STEP_A_MIN_MATCH:
            info["reason"] = "low_match"
        elif still_stuck:
            info["reason"] = "still_stuck"
            info["still_stuck"] = still_stuck
        return copy.deepcopy(old_ws), False, info
    return cleaned, True, info


def find_pause_targets(ws, sil, d, min_pause=STEP_B_MIN_PAUSE, near_tol=STEP_B_NEAR_TOL, check_all=False):
    """Return list of dicts describing inner pauses >= min_pause for Step B."""
    ipauses = [
        (ps, pe)
        for ps, pe in refine_mod.inner_pauses(sil, d)
        if (pe - ps) >= min_pause
    ]
    spoken = [i for i, w in enumerate(ws) if word_map.norm_letters(w[0])]
    targets = []
    for pi, (ps, pe) in enumerate(ipauses):
        lo = ipauses[pi - 1][1] if pi > 0 else 0.0
        hi = ipauses[pi + 1][0] if pi + 1 < len(ipauses) else float(d)
        aligned = any(abs(float(ws[i][1]) - pe) <= near_tol for i in spoken)
        if aligned and not check_all:
            continue
        start = max(0.0, round(pe - 0.06, 3))
        end = round(min(float(d), start + STEP_B_WINDOW), 3)
        targets.append({
            "pi": pi,
            "ps": ps,
            "pe": pe,
            "lo": lo,
            "hi": hi,
            "aligned": aligned,
            "start": start,
            "end": end,
        })
    return targets


def _apply_pause_anchor_safe(ws, j, c, ps, pe, lo, hi, spoken):
    new_ws = refine_mod.apply_anchor(ws, j, c, ps, pe, lo, hi)
    # When j == c and apply_anchor pulls word j backward to pe, pull back the
    # preceding spoken word's end if it would push j forward again when clamped.
    if j == c and abs(float(ws[j][1]) - pe) > 0.1 and pe < float(ws[j][1]):
        j_pos = spoken.index(j)
        if j_pos > 0:
            prev = new_ws[spoken[j_pos - 1]]
            if prev[2] > pe and prev[1] <= pe:
                prev[2] = max(prev[1], min(pe, ps))
                refine_mod._keep_dashes_in_order(new_ws, spoken)
    return new_ws


def _stuck_keys(ws, sil, d):
    return {(r["type"], r["index"]) for r in stuck_reasons(ws, sil, d)}


def _tiny_gaps(ws):
    spoken = [i for i, w in enumerate(ws) if word_map.norm_letters(w[0])]
    return {
        i for i, k in zip(spoken, spoken[1:])
        if float(ws[k][1]) - float(ws[i][1]) < STEP_B_MIN_GAP - 1e-9
    }


def _rushed_runs(ws, sil, d, share=STEP_B_RUSH_SHARE):
    """Starts of three-word runs said far faster than the ayah's own pace."""
    letters = [len(word_map.norm_letters(w[0])) for w in ws]
    if not sum(letters):
        return set()
    pace = _voice_span(float(ws[0][1]), float(d), sil or ()) / sum(letters)
    begins = [float(w[1]) for w in ws] + [float(d)]  # the last run ends with the clip
    return {
        i for i in range(len(ws) - 2)
        if _voice_span(begins[i], begins[i + 3], sil or ())
        < share * pace * sum(letters[i:i + 3])
    }


def _voice_start_in_pause_clip(t):
    pe = float(t["pe"])
    start = float(t["start"])
    return STEP_B_ADELAY + max(0.0, pe - start)


def apply_pause_fixes(ws, targets, heard_by_pi, d, sil=None):
    """Apply Step B pause anchors (never calls delay_unanchored).

    Guards against partial/wrong hearings:
      a. Refuse an anchor whose first heard word starts > 0.35 s after the
         voice begins in the clip cut at the pause end (reported as "late").
      b. Undo an anchor if it creates any new stuck reason or any word
         start-to-start gap newly under 0.05 s, or makes any three words newly
         far faster than the ayah's own pace (reported as "undone").

    Returns (new_ws, info_dict). If no word actually moved, returns a copy of ws.
    """
    d_f = float(d)
    out = [[w[0], float(w[1]), float(w[2])] for w in ws]
    orig_begins = [float(w[1]) for w in ws]
    words = [w[0] for w in out]
    spoken = [i for i, w in enumerate(out) if word_map.norm_letters(w[0])]
    changed = False
    moved = []
    unheard = []
    late = []
    undone = []
    disagreed = []
    checked = 0

    for t in targets:
        pi = t["pi"]
        ps, pe, lo, hi = t["ps"], t["pe"], t["lo"], t["hi"]
        aligned = t["aligned"]
        heard_raw = heard_by_pi.get(pi, [])
        heard_items = [item for item in heard_raw if item and str(item[0]).strip()]
        heard_tokens = [str(item[0]).strip() for item in heard_items]
        checked += 1
        c = next((i for i in spoken if out[i][1] >= pe - 0.1), None)
        if c is None:
            continue
        if heard_items and len(heard_items[0]) >= 2:
            first_start = float(heard_items[0][1])
            voice_start = _voice_start_in_pause_clip(t)
            delay = first_start - voice_start
            if delay > STEP_B_MAX_LATE + 1e-9:
                late.append({
                    "pause": [round(ps, 3), round(pe, 3)],
                    "first_word": heard_tokens[0],
                    "first_start": round(first_start, 3),
                    "delay": round(delay, 3),
                    "heard": " ".join(heard_tokens[:5]),
                    "aligned": aligned,
                })
                continue
        j = refine_mod.first_word_after(words, heard_tokens, c)
        if j is None:
            unheard.append({
                "pause": [round(ps, 3), round(pe, 3)],
                "heard": " ".join(heard_tokens[:5]),
                "aligned": aligned,
            })
            continue
        if aligned:
            if abs(float(out[j][1]) - pe) <= STEP_B_NEAR_TOL:
                continue
            c_near = min(spoken, key=lambda i: abs(float(out[i][1]) - pe))
            if j != c_near:
                disagreed.append({
                    "pause": [round(ps, 3), round(pe, 3)],
                    "expected_idx": c_near,
                    "expected_word": out[c_near][0],
                    "heard_idx": j,
                    "heard_word": out[j][0],
                    "heard": " ".join(heard_tokens[:5]),
                })
            else:
                continue

        before_ws = copy.deepcopy(out)
        before_stuck = _stuck_keys(before_ws, sil, d_f)
        before_tiny = _tiny_gaps(before_ws)
        before_rushed = _rushed_runs(before_ws, sil, d_f)
        cand = _apply_pause_anchor_safe(before_ws, j, c, ps, pe, lo, hi, spoken)
        cand = refine_mod._clamp_monotonic(cand, d_f)
        new_stuck = _stuck_keys(cand, sil, d_f) - before_stuck
        new_tiny = _tiny_gaps(cand) - before_tiny
        new_rushed = _rushed_runs(cand, sil, d_f) - before_rushed
        if new_stuck or new_tiny or new_rushed:
            undone.append({
                "pause": [round(ps, 3), round(pe, 3)],
                "word_idx": j,
                "word": words[j],
                "heard": " ".join(heard_tokens[:5]),
                "new_stuck": sorted(new_stuck),
                "new_tiny_gaps": sorted(new_tiny),
                "new_rushed": sorted(new_rushed),
                "aligned": aligned,
            })
            continue
        out = cand
        changed = True

    if changed:
        if [w[0] for w in out] != words:
            raise ValueError("Word list changed during Step B pause repair")
        for i in spoken:
            if abs(out[i][1] - orig_begins[i]) > 0.03:
                moved.append([i, out[i][0], round(orig_begins[i], 3), round(out[i][1], 3)])
    else:
        out = copy.deepcopy(ws)

    info = {
        "checked": checked,
        "moved": moved,
        "unheard": unheard,
        "late": late,
        "undone": undone,
        "disagreed": disagreed,
    }
    return out, info


def load_shown_texts(lang, surah, translations_dir=_DEFAULT_TRANSLATIONS_DIR, verses_dir=_DEFAULT_VERSES_DIR):
    """Load shown translation texts keyed by str(ayahNumber). Missing files return {}."""
    if lang == "ta":
        path = os.path.join(verses_dir, f"{surah}.json")
        if not os.path.isfile(path):
            return {}
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
        out = {}
        for item in data:
            ayah = item.get("ayahNumber")
            if ayah is None:
                ayah = item.get("verseNumber")
            if ayah is not None and "textTamil" in item:
                out[str(int(ayah))] = item["textTamil"]
        return out
    path = os.path.join(translations_dir, lang, f"{surah}.json")
    if not os.path.isfile(path):
        return {}
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    return {str(i): text for i, text in enumerate(data, start=1)}


def parse_ayahs(spec):
    """Parse 's:a,s2:a2' into {surah: set(ayahs)}."""
    by_surah = {}
    for part in spec.split(","):
        part = part.strip()
        if not part:
            continue
        if ":" not in part:
            raise ValueError(f"Invalid --ayahs entry (expected s:a): {part}")
        s_s, a_s = part.split(":", 1)
        s, a = int(s_s.strip()), int(a_s.strip())
        by_surah.setdefault(s, set()).add(a)
    return by_surah


def _list_surahs(in_dir):
    nums = []
    for name in os.listdir(in_dir):
        if name.endswith(".json") and name[:-5].isdigit():
            nums.append(int(name[:-5]))
    return sorted(nums)


def _normalize_cached_heard(entries):
    out = []
    for item in entries:
        out.append([str(item[0]), float(item[1]), float(item[2])])
    return out


def _build_arg_parser():
    p = argparse.ArgumentParser(description="Repair meaning-clip word timings (ta, hi, ur, id, bn).")
    p.add_argument("--lang", required=True, choices=SUPPORTED_LANGS, help="One language: ta, hi, ur, id, bn")
    p.add_argument("--in", dest="in_dir", required=True, help="Input timing directory (.../<lang>/<s>.json)")
    p.add_argument("--out", required=True, help="Output timing directory")
    p.add_argument("--audio", required=True, help="Audio directory containing <sss><aaa>.mp3")
    p.add_argument("--report", required=True, help="JSON report output file")
    p.add_argument("--cache", required=True, help="JSON cache file for heard Whisper words")
    p.add_argument("--surah", default=None, help="Surah selection, e.g. 1,3-5")
    p.add_argument("--ayahs", default=None, help="Specific ayahs s:a,s:a (limits work to these)")
    p.add_argument("--dry-run", action="store_true", help="Only list what needs work; never run Whisper")
    p.add_argument("--force", action="store_true", help="Overwrite surahs already present in --out")
    p.add_argument("--check-all-pauses", action="store_true", help="Also check pauses that already look aligned")
    p.add_argument("--translations-dir", default=_DEFAULT_TRANSLATIONS_DIR, help="Path to quran-translations dir")
    p.add_argument("--verses-dir", default=_DEFAULT_VERSES_DIR, help="Path to quran-verses dir")
    return p


def main(argv=None):
    args = _build_arg_parser().parse_args(argv)
    only_ayahs = parse_ayahs(args.ayahs) if args.ayahs else None
    if args.surah:
        surahs = refine_mod.parse_surahs(args.surah)
    elif only_ayahs:
        surahs = sorted(only_ayahs.keys())
    else:
        surahs = _list_surahs(args.in_dir)

    if not args.dry_run:
        os.makedirs(args.out, exist_ok=True)

    report = {}
    if os.path.isfile(args.report):
        with open(args.report, encoding="utf-8") as f:
            report = json.load(f)

    cache = {}
    if os.path.isfile(args.cache):
        with open(args.cache, encoding="utf-8") as f:
            cache = json.load(f)

    processed_surahs = 0
    skipped_surahs = 0
    total_stuck = 0
    total_repaired_a = 0
    total_kept_old_a = 0
    total_pauses_checked = 0
    total_pauses_moved = 0
    total_pauses_unheard = 0
    total_pauses_late = 0
    total_pauses_undone = 0
    total_pauses_disagreed = 0

    for surah in surahs:
        out_path = os.path.join(args.out, f"{surah}.json")
        if os.path.isfile(out_path) and not args.force and not args.dry_run:
            skipped_surahs += 1
            print(f"surah {surah}: skipped (exists)")
            continue

        in_path = os.path.join(args.in_dir, f"{surah}.json")
        if not os.path.isfile(in_path):
            print(f"surah {surah}: skipped (missing input {in_path})")
            continue

        source_path = out_path if (only_ayahs is not None and os.path.isfile(out_path)) else in_path
        with open(source_path, encoding="utf-8") as f:
            in_data = json.load(f)

        shown_texts = load_shown_texts(args.lang, surah, args.translations_dir, args.verses_dir)
        allowed = only_ayahs.get(surah) if only_ayahs is not None else None

        target_keys = [
            key for key in in_data.keys()
            if key != "0" and key.isdigit() and (allowed is None or int(key) in allowed)
        ]

        audio_paths = {}
        clip_sigs = {}
        missing_audio = {}
        for key in target_keys:
            ayah = int(key)
            mp3 = os.path.join(args.audio, f"{surah:03d}{ayah:03d}.mp3")
            if os.path.isfile(mp3):
                audio_paths[key] = mp3
                clip_sigs[key] = clip_stat_sig(mp3)
            else:
                missing_audio[key] = mp3

        probed = {}
        if audio_paths:
            with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
                futs = {key: pool.submit(_probe_audio, mp3) for key, mp3 in audio_paths.items()}
                probed = {key: fut.result() for key, fut in futs.items()}

        surah_report = {}
        working_ws = {key: in_data[key] for key in in_data.keys()}
        ayah_modified = {key: False for key in in_data.keys()}

        for key in target_keys:
            if key in missing_audio:
                surah_report[f"{surah}:{key}"] = {"error": "missing_audio", "path": missing_audio[key]}

        # Step A: stuck ayahs
        step_a_plans = {}
        for key in target_keys:
            if key not in probed:
                continue
            d, sil = probed[key]
            reasons = stuck_reasons(working_ws[key], sil, d)
            if not reasons:
                continue
            pieces = plan_pieces(sil, d)
            step_a_plans[key] = {"reasons": reasons, "pieces": pieces}
            total_stuck += 1

        if args.dry_run:
            for key, plan in step_a_plans.items():
                entry = surah_report.setdefault(f"{surah}:{key}", {})
                entry["step_a"] = {
                    "status": "needs_work",
                    "reasons": plan["reasons"],
                    "pieces": len(plan["pieces"]),
                    "shown_words": len(shown_texts[key].split()) if key in shown_texts else None,
                }
        elif step_a_plans:
            with tempfile.TemporaryDirectory() as tmpdir:
                cut_jobs = []
                heard_pieces = {}
                for key, plan in step_a_plans.items():
                    ayah = int(key)
                    sig = clip_sigs[key]
                    heard_pieces[key] = {}
                    for pi, (start, end) in enumerate(plan["pieces"]):
                        ckey = make_cache_key(args.lang, surah, ayah, start, end, sig)
                        if ckey in cache:
                            heard_pieces[key][pi] = _normalize_cached_heard(cache[ckey])
                            continue
                        wav_path = os.path.join(tmpdir, f"a_{surah:03d}{ayah:03d}_{pi:03d}.wav")
                        cut_jobs.append((key, pi, ckey, audio_paths[key], start, end, wav_path))

                if cut_jobs:
                    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
                        futs = [
                            pool.submit(_cut_piece_clip, mp3, start, end, wav_path)
                            for _, _, _, mp3, start, end, wav_path in cut_jobs
                        ]
                        for fut in futs:
                            fut.result()

                    # Whisper runs strictly one at a time.
                    for key, pi, ckey, _, _, _, wav_path in cut_jobs:
                        res = _whisper_hear(wav_path, args.lang)
                        norm = [[str(w), round(float(b), 3), round(float(e), 3)] for w, b, e in res]
                        cache[ckey] = norm
                        heard_pieces[key][pi] = norm

            for key, plan in step_a_plans.items():
                d, sil = probed[key]
                pieces_and_heard = [
                    (start, end, heard_pieces[key][pi])
                    for pi, (start, end) in enumerate(plan["pieces"])
                ]
                joined = join_piece_words(pieces_and_heard)
                chosen, accepted, info = evaluate_reheard_ayah(working_ws[key], joined, sil, d, args.lang)
                info["pieces"] = len(plan["pieces"])
                info["reasons"] = plan["reasons"]
                info["status"] = "repaired" if accepted else "kept_old"
                entry = surah_report.setdefault(f"{surah}:{key}", {})
                entry["step_a"] = info
                if accepted:
                    working_ws[key] = chosen
                    ayah_modified[key] = True
                    total_repaired_a += 1
                else:
                    total_kept_old_a += 1

        # Step B: inner pauses >= 0.25 s
        step_b_plans = {}
        for key in target_keys:
            if key not in probed:
                continue
            d, sil = probed[key]
            targets = find_pause_targets(working_ws[key], sil, d, check_all=args.check_all_pauses)
            if targets:
                step_b_plans[key] = targets

        if args.dry_run:
            for key, targets in step_b_plans.items():
                entry = surah_report.setdefault(f"{surah}:{key}", {})
                unaligned = sum(1 for t in targets if not t["aligned"])
                entry["step_b"] = {
                    "status": "needs_work",
                    "pauses_to_check": len(targets),
                    "unaligned": unaligned,
                }
                total_pauses_checked += len(targets)
        elif step_b_plans:
            with tempfile.TemporaryDirectory() as tmpdir:
                cut_jobs = []
                heard_pauses = {}
                for key, targets in step_b_plans.items():
                    ayah = int(key)
                    sig = clip_sigs[key]
                    heard_pauses[key] = {}
                    for t in targets:
                        pi = t["pi"]
                        ckey = make_cache_key(args.lang, surah, ayah, t["start"], t["end"], sig)
                        if ckey in cache:
                            heard_pauses[key][pi] = _normalize_cached_heard(cache[ckey])
                            continue
                        wav_path = os.path.join(tmpdir, f"b_{surah:03d}{ayah:03d}_{pi:03d}.wav")
                        cut_jobs.append((key, pi, ckey, audio_paths[key], t["pe"], wav_path))

                if cut_jobs:
                    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
                        futs = [
                            pool.submit(_cut_pause_clip, mp3, pe, wav_path)
                            for _, _, _, mp3, pe, wav_path in cut_jobs
                        ]
                        for fut in futs:
                            fut.result()

                    # Whisper runs strictly one at a time.
                    for key, pi, ckey, _, _, wav_path in cut_jobs:
                        res = _whisper_hear(wav_path, args.lang)
                        norm = [[str(w), round(float(b), 3), round(float(e), 3)] for w, b, e in res]
                        cache[ckey] = norm
                        heard_pauses[key][pi] = norm

            for key, targets in step_b_plans.items():
                d, sil = probed[key]
                new_ws, info = apply_pause_fixes(working_ws[key], targets, heard_pauses[key], d, sil)
                entry = surah_report.setdefault(f"{surah}:{key}", {})
                entry["step_b"] = info
                total_pauses_checked += info["checked"]
                total_pauses_moved += len(info["moved"])
                total_pauses_unheard += len(info["unheard"])
                total_pauses_late += len(info["late"])
                total_pauses_undone += len(info["undone"])
                total_pauses_disagreed += len(info["disagreed"])
                if info["moved"] or new_ws != working_ws[key]:
                    working_ws[key] = new_ws
                    ayah_modified[key] = True

        out_data = {}
        for key in in_data.keys():
            out_data[key] = working_ws[key] if ayah_modified[key] else in_data[key]

        if not args.dry_run:
            refine_mod._atomic_write_json(out_path, out_data)
            refine_mod._atomic_write_json(args.cache, cache)

        report.update(surah_report)
        refine_mod._atomic_write_json(args.report, report)

        processed_surahs += 1
        print(
            f"surah {surah}: stuck={len(step_a_plans)} pause_ayahs={len(step_b_plans)}"
            + (" (dry-run)" if args.dry_run else "")
        )

    print(
        f"total: surahs={processed_surahs} skipped={skipped_surahs} "
        f"stuck={total_stuck} repaired_a={total_repaired_a} kept_old_a={total_kept_old_a} "
        f"pauses_checked={total_pauses_checked} pauses_moved={total_pauses_moved} "
        f"pauses_unheard={total_pauses_unheard} pauses_late={total_pauses_late} "
        f"pauses_undone={total_pauses_undone} pauses_disagreed={total_pauses_disagreed}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
