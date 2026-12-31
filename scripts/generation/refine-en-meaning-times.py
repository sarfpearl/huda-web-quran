"""Refine English meaning-clip Whisper word timings using audio pauses and a Mac speech listener.

For every inner pause in an ayah clip, cut a short window starting just before
the end of the pause and ask the mac-listen program which words come first after
the pause. Anchor those words to the pause boundary when Whisper placed them too
early or too late.

Python 3 standard library only (plus ffmpeg/ffprobe and mac-listen via
subprocess, and scripts/lib/word_map.py).
"""
import argparse
import concurrent.futures
import json
import math
import os
import re
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import word_map  # noqa: E402

MIN_PER_LETTER = 0.035
LEAD = 0.08
LISTENER_BATCH = 40


def dur(mp3):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp3],
                         capture_output=True, text=True).stdout.strip()
    return float(out) if out else 0.0


def silences(mp3, d):
    err = subprocess.run(["ffmpeg", "-hide_banner", "-i", mp3, "-af", "silencedetect=noise=-30dB:d=0.15", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r"silence_start: (-?[\d.]+)", err)]
    ends = [float(x) for x in re.findall(r"silence_end: (-?[\d.]+)", err)]
    return [(max(0.0, a), b) for a, b in zip(starts, ends)] + ([(starts[-1], d)] if len(starts) > len(ends) else [])


def inner_pauses(pauses, dur):
    return sorted(
        (float(ps), float(pe))
        for ps, pe in pauses
        if (pe - ps) >= 0.15 and ps > 0.2 and pe < dur - 0.2
    )


def _is_spoken(token):
    return bool(word_map.norm_letters(token))


_NUM_WORDS = {
    "1": "one",
    "2": "two",
    "3": "three",
    "4": "four",
    "5": "five",
    "6": "six",
    "7": "seven",
    "8": "eight",
    "9": "nine",
    "10": "ten",
    "11": "eleven",
    "12": "twelve",
    "13": "thirteen",
    "14": "fourteen",
    "15": "fifteen",
    "16": "sixteen",
    "17": "seventeen",
    "18": "eighteen",
    "19": "nineteen",
    "20": "twenty",
    "30": "thirty",
    "40": "forty",
    "50": "fifty",
    "60": "sixty",
    "70": "seventy",
    "80": "eighty",
    "90": "ninety",
    "100": "hundred",
    "1000": "thousand",
    "50000": "fifty thousand",
    "100000": "hundred thousand",
    "1st": "first",
    "2nd": "second",
    "3rd": "third",
    "4th": "fourth",
    "5th": "fifth",
    "6th": "sixth",
    "7th": "seventh",
    "8th": "eighth",
    "9th": "ninth",
    "10th": "tenth",
    "1/2": "half",
    "1/3": "one third",
    "2/3": "two thirds",
    "1/4": "one fourth",
    "1/5": "one fifth",
    "1/6": "one sixth",
    "1/8": "one eighth",
    "1/10": "one tenth",
}

for _tens in (20, 30, 40, 50, 60, 70, 80, 90):
    for _ones in range(1, 10):
        _NUM_WORDS[str(_tens + _ones)] = f"{_NUM_WORDS[str(_tens)]} {_NUM_WORDS[str(_ones)]}"

_STOP_PUNCT = set(",;:.!?")


def _expand_heard_token(tok):
    cleaned = tok.strip().strip(".,;:!?\"'()[]—-")
    key = cleaned.replace(",", "").casefold()
    return _NUM_WORDS.get(key, tok)


def _bracket_flags(words):
    flags = []
    depth = 0
    for w in words:
        opens = w.count("[")
        closes = w.count("]")
        flags.append(depth > 0 or opens > 0 or closes > 0)
        depth = max(0, depth + opens - closes)
    return flags


def _prefix_levenshtein(h, t):
    prev = list(range(len(t) + 1))
    for ch_h in h:
        # Deleting a heard letter before any text letter is used costs 2.
        curr = [prev[0] + 2]
        for j, ch_t in enumerate(t, 1):
            curr.append(min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + (0 if ch_h == ch_t else 1)))
        prev = curr
    return min(prev)


def first_word_after(words, heard, c):
    """Find the spoken token index matching the first words heard after a pause.

    Compares joined norm_letters of the first 5 heard words (max 24 chars) to
    prefixes of spoken text starting from each candidate j in [c-4, c+4].
    Returns the best token index only when its plain prefix cost <= 0.5, else None.
    """
    spoken = [i for i, w in enumerate(words) if _is_spoken(w)]
    if not spoken or not heard:
        return None
    h_norm = [word_map.norm_letters(_expand_heard_token(w)) for w in heard]
    h_norm = [s for s in h_norm if s][:5]
    if not h_norm:
        return None
    H = "".join(h_norm)[:24]
    H_rest = H[len(h_norm[0]):] if len(h_norm) >= 2 else ""
    t_limit = len(H) + 6
    in_bracket = _bracket_flags(words)

    if c in spoken:
        c_pos = spoken.index(c)
    else:
        c_pos = next((pos for pos, idx in enumerate(spoken) if idx >= c), len(spoken) - 1)

    lo_pos = max(0, c_pos - 4)
    hi_pos = min(len(spoken) - 1, c_pos + 4)

    best_key = None
    best_cost = None
    best_j = None
    for j_pos in range(lo_pos, hi_pos + 1):
        j = spoken[j_pos]

        def _build_t(start_pos, skip_brackets):
            t_parts = []
            t_len = 0
            for k in range(start_pos, len(spoken)):
                idx = spoken[k]
                if skip_brackets and in_bracket[idx]:
                    continue
                s = word_map.norm_letters(words[idx])
                if not s:
                    continue
                t_parts.append(s)
                t_len += len(s)
                if t_len >= t_limit:
                    break
            return "".join(t_parts)[:t_limit]

        T = _build_t(j_pos, False)
        cost = _prefix_levenshtein(H, T) / len(H)
        if not in_bracket[j]:
            T_nob = _build_t(j_pos, True)
            if T_nob != T:
                cost_nob = _prefix_levenshtein(H, T_nob) / len(H) + 0.02
                if cost_nob < cost:
                    cost = cost_nob

        if (
            H_rest
            and len(word_map.norm_letters(words[j])) <= 4
            and not any(ch in _STOP_PUNCT for ch in words[j])
        ):
            T_rest = _build_t(j_pos + 1, False)
            rest_cost = (2 + _prefix_levenshtein(H_rest, T_rest)) / len(H)
            if not in_bracket[j]:
                T_rest_nob = _build_t(j_pos + 1, True)
                if T_rest_nob != T_rest:
                    rest_cost_nob = (2 + _prefix_levenshtein(H_rest, T_rest_nob)) / len(H) + 0.02
                    if rest_cost_nob < rest_cost:
                        rest_cost = rest_cost_nob
            if rest_cost < cost:
                cost = rest_cost

        rank = cost + 0.01 * abs(j_pos - c_pos)
        key = (rank, j)
        if best_key is None or key < best_key:
            best_key = key
            best_cost = cost
            best_j = j

    if best_cost is not None and best_cost <= 0.5:
        return best_j
    return None


def _spread_spoken(out, spoken, start_pos, end_pos, t0, t1):
    idxs = spoken[start_pos:end_pos + 1]
    if not idxs:
        return
    t1 = max(t0, t1)
    lens = [word_map.wlen(out[i][0], "en") for i in idxs]
    tot = sum(lens)
    t = t0
    for i, ln in zip(idxs, lens):
        d = (t1 - t0) * ln / tot if tot > 0 else 0.0
        out[i][1] = t
        out[i][2] = t + d
        t += d
    out[idxs[-1]][2] = t1


def _keep_dashes_in_order(out, spoken):
    if not spoken:
        return
    first = spoken[0]
    for i in range(first):
        t = out[first][1]
        if out[i][2] > t:
            out[i][2] = t
        if out[i][1] > out[i][2]:
            out[i][1] = out[i][2]
    for p in range(len(spoken) - 1):
        a, b = spoken[p], spoken[p + 1]
        lo_t = out[a][2]
        hi_t = max(lo_t, out[b][1])
        for i in range(a + 1, b):
            if out[i][1] < lo_t:
                out[i][1] = lo_t
            if out[i][1] > hi_t:
                out[i][1] = hi_t
            if out[i][2] < out[i][1]:
                out[i][2] = out[i][1]
            if out[i][2] > hi_t:
                out[i][2] = hi_t
    last = spoken[-1]
    for i in range(last + 1, len(out)):
        t = out[last][2]
        if out[i][1] < t:
            out[i][1] = t
        if out[i][2] < out[i][1]:
            out[i][2] = out[i][1]


def apply_anchor(ws, j, c, ps, pe, lo, hi):
    """Apply a pause anchor (ps, pe) moving word j to pe within [lo, hi].

    Pure function: returns a new list without mutating ws.
    """
    out = [[w[0], float(w[1]), float(w[2])] for w in ws]
    spoken = [i for i, w in enumerate(out) if _is_spoken(w[0])]
    if j not in spoken or c not in spoken:
        return out

    j_pos = spoken.index(j)
    c_pos = spoken.index(c)
    ps, pe, lo, hi = float(ps), float(pe), float(lo), float(hi)

    if j == c:
        if abs(out[j][1] - pe) > 0.1:
            out[j][1] = pe
            if out[j][2] < pe:
                out[j][2] = pe
    elif j < c:
        k_pos = c_pos
        while True:
            t = max(pe, min(out[spoken[k_pos]][2], hi))
            total_letters = sum(word_map.wlen(out[i][0], "en") for i in spoken[j_pos:k_pos + 1])
            if t - pe >= MIN_PER_LETTER * total_letters:
                break
            if k_pos + 1 < len(spoken) and out[spoken[k_pos + 1]][1] < hi:
                k_pos += 1
            else:
                break
        t = max(pe, min(out[spoken[k_pos]][2], hi))
        _spread_spoken(out, spoken, j_pos, k_pos, pe, t)

        if j_pos > 0:
            prev = out[spoken[j_pos - 1]]
            if prev[2] < ps:
                prev[2] = min(pe, ps)
            else:
                prev[2] = min(pe, max(prev[1] + 0.06, min(prev[2], ps)))
            prev[2] = max(prev[1], prev[2])
    else:
        if c_pos > 0 and out[spoken[c_pos - 1]][1] >= lo:
            k_pos = c_pos - 1
        else:
            k_pos = c_pos
        while True:
            t0 = min(max(out[spoken[k_pos]][1], lo), ps)
            total_letters = sum(word_map.wlen(out[i][0], "en") for i in spoken[k_pos:j_pos])
            if ps - t0 >= MIN_PER_LETTER * total_letters:
                break
            if k_pos > 0 and out[spoken[k_pos - 1]][1] >= lo:
                k_pos -= 1
            else:
                break
        t0 = min(max(out[spoken[k_pos]][1], lo), ps)
        _spread_spoken(out, spoken, k_pos, j_pos - 1, t0, ps)

        out[j][1] = pe
        if out[j][2] < pe:
            out[j][2] = pe

    _keep_dashes_in_order(out, spoken)
    return out


def _pause_overlap(pauses, lo, hi):
    segs = sorted((max(ps, lo), min(pe, hi)) for ps, pe in pauses if pe > lo and ps < hi)
    if not segs:
        return 0.0
    total = 0.0
    cur_s, cur_e = segs[0]
    for s, e in segs[1:]:
        if s <= cur_e:
            if e > cur_e:
                cur_e = e
        else:
            total += cur_e - cur_s
            cur_s, cur_e = s, e
    total += cur_e - cur_s
    return total


def delay_unanchored(ws, pauses, dur, lead=LEAD):
    """Shift non-first spoken words not starting at a pause end later by `lead`.

    Whisper tends to start unanchored (mid-phrase) words slightly early. Works
    from last spoken word to first so each word sees the next word's final begin.
    Pure function: returns a new list without mutating ws.
    """
    out = [[w[0], float(w[1]), float(w[2])] for w in ws]
    spoken = [i for i, w in enumerate(out) if _is_spoken(w[0])]
    if len(spoken) <= 1 or lead <= 0:
        return out

    pause_ends = [float(pe) for _, pe in pauses]
    for pos in range(len(spoken) - 1, 0, -1):
        i = spoken[pos]
        old_b, old_e = out[i][1], out[i][2]
        if any(abs(old_b - pe) <= 0.05 for pe in pause_ends):
            continue

        next_b = out[spoken[pos + 1]][1] if pos + 1 < len(spoken) else float(dur)
        new_b = min(old_b + lead, next_b - 0.06)
        new_b = max(old_b, new_b)
        if new_b <= old_b:
            continue

        out[i][1] = new_b
        if out[i][2] < new_b + 0.06:
            out[i][2] = min(next_b, new_b + 0.06)

        if i > 0 and old_b - 0.05 <= out[i - 1][2] <= old_b:
            out[i - 1][2] = new_b

    _keep_dashes_in_order(out, spoken)
    return out


def _clamp_monotonic(ws, dur):
    d_cap = math.floor(dur * 1000.0) / 1000.0 if dur >= 0 else None
    prev_t = 0.0
    for tok in ws:
        b = round(max(tok[1], prev_t), 3)
        e = round(max(tok[2], b), 3)
        if d_cap is not None:
            b = min(b, d_cap)
            e = min(e, d_cap)
        b = max(b, prev_t)
        e = max(e, b)
        tok[1], tok[2] = b, e
        prev_t = e
    return ws


def refine(ws, mac, ratio, pauses, dur, firsts=None):
    """Anchor words around inner pauses using heard post-pause words.

    firsts: {pause index in inner_pauses order: heard word list}.
    Returns (new_ws, moved, unsure, unheard). Pure function: does not mutate inputs.
    """
    if len(mac) != len(ws):
        raise ValueError(f"mac length ({len(mac)}) does not match ws length ({len(ws)})")

    out = [[w[0], float(w[1]), float(w[2])] for w in ws]
    orig_begins = [w[1] for w in out]
    words = [w[0] for w in out]
    spoken = [i for i, w in enumerate(out) if _is_spoken(w[0])]
    ipauses = inner_pauses(pauses, dur)
    firsts = firsts or {}
    unheard = []

    for pi, (ps, pe) in enumerate(ipauses):
        lo = ipauses[pi - 1][1] if pi > 0 else 0.0
        hi = ipauses[pi + 1][0] if pi + 1 < len(ipauses) else float(dur)
        c = next((i for i in spoken if out[i][1] >= pe - 0.1), None)
        if c is None:
            continue
        heard = list(firsts.get(pi, []))
        j = first_word_after(words, heard, c)
        if j is None:
            unheard.append(["pause", round(pe, 3), " ".join(heard[:4])])
            continue
        out = apply_anchor(out, j, c, ps, pe, lo, hi)

    after_anchors = [round(w[1], 3) for w in out]
    moved = [
        [i, out[i][0], round(orig_begins[i], 3), after_anchors[i]]
        for i in spoken
        if abs(after_anchors[i] - orig_begins[i]) > 0.03
    ]

    out = delay_unanchored(out, pauses, dur)
    out = _clamp_monotonic(out, dur)

    if ratio < 0.9:
        unsure = [["match", ratio]]
    else:
        unsure = []
        for i in spoken:
            b = out[i][1]
            m = float(mac[i][1])
            if abs(b - m) <= 0.5:
                continue
            lo_t, hi_t = (m, b) if m <= b else (b, m)
            span = hi_t - lo_t
            overlap = _pause_overlap(pauses, lo_t, hi_t)
            ends_near = any(abs(float(pe) - b) <= 0.15 for _, pe in pauses)
            if not (overlap >= 0.6 * span and ends_near):
                unsure.append([i, out[i][0], round(b, 3), round(m, 3)])

    return out, moved, unsure, unheard


def parse_surahs(spec):
    nums = set()
    for part in spec.split(","):
        part = part.strip()
        if not part:
            continue
        if "-" in part:
            a_s, b_s = part.split("-", 1)
            a, b = int(a_s.strip()), int(b_s.strip())
            if a > b:
                raise ValueError(f"Invalid surah range: {part}")
            nums.update(range(a, b + 1))
        else:
            nums.add(int(part))
    return sorted(nums)


def _list_whisper_surahs(whisper_dir):
    nums = []
    for name in os.listdir(whisper_dir):
        if name.endswith(".json") and name[:-5].isdigit():
            nums.append(int(name[:-5]))
    return sorted(nums)


def _load_verses(path):
    with open(path, encoding="utf-8") as f:
        data = json.load(f)
    verses = []
    for item in data:
        if "ayahNumber" in item and item["ayahNumber"] is not None:
            ayah = int(item["ayahNumber"])
        elif "verseNumber" in item and item["verseNumber"] is not None:
            ayah = int(item["verseNumber"])
        else:
            raise ValueError(f"Verse entry in {path} missing ayahNumber/verseNumber")
        verses.append((ayah, item["textEnglish"]))
    return sorted(verses, key=lambda x: x[0])


def _load_mac_jsonl(path):
    by_file = {}
    with open(path, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            obj = json.loads(line)
            by_file[obj["f"]] = [(t, float(b), float(e)) for t, b, e in obj["w"]]
    return by_file


def _atomic_write_json(path, obj):
    parent = os.path.dirname(os.path.abspath(path))
    os.makedirs(parent, exist_ok=True)
    text = json.dumps(obj, separators=(",", ":"), ensure_ascii=False)
    fd, tmp_path = tempfile.mkstemp(dir=parent, prefix=".tmp_", suffix=".json")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            f.write(text)
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp_path, path)
    except Exception:
        if os.path.exists(tmp_path):
            os.unlink(tmp_path)
        raise


def _probe_audio(mp3):
    d = dur(mp3)
    pauses = silences(mp3, d) if d > 0 else []
    return d, pauses


def _cut_pause_clip(mp3, pe, out_wav):
    start = max(0.0, pe - 0.06)
    res = subprocess.run(
        [
            "ffmpeg", "-v", "error", "-y",
            "-ss", f"{start:.3f}", "-t", "3",
            "-i", mp3,
            "-af", "adelay=300:all=1,apad=pad_dur=0.4",
            "-ar", "16000", "-ac", "1",
            out_wav,
        ],
        capture_output=True, text=True,
    )
    if res.returncode != 0:
        raise RuntimeError(f"ffmpeg cut failed for {mp3} at {start:.3f}: {res.stderr.strip()}")
    return out_wav


def _run_listener(listener_path, wav_paths):
    heard_by_file = {}
    for start in range(0, len(wav_paths), LISTENER_BATCH):
        batch = wav_paths[start:start + LISTENER_BATCH]
        res = subprocess.run([listener_path, *batch], capture_output=True, text=True)
        if res.returncode != 0:
            raise RuntimeError(f"listener failed ({res.returncode}): {res.stderr.strip()}")
        for line in res.stdout.splitlines():
            line = line.strip()
            if not line:
                continue
            if line == "NO_EN_MODEL":
                raise RuntimeError("listener reports NO_EN_MODEL")
            obj = json.loads(line)
            fname = obj["f"]
            words = [str(item[0]).strip() for item in obj.get("w", []) if item and str(item[0]).strip()]
            heard_by_file[fname] = words
    return heard_by_file


def _build_arg_parser():
    p = argparse.ArgumentParser(description="Refine English meaning-clip Whisper word timings.")
    p.add_argument("--whisper", required=True, help="Directory with {surah}.json Whisper timings")
    p.add_argument("--mac", required=True, help="Directory with {surah:03}.jsonl Mac timings")
    p.add_argument("--audio", required=True, help="Directory with {surah:03}{ayah:03}.mp3 clips")
    p.add_argument("--verses", required=True, help="Directory with {surah}.json verse lists")
    p.add_argument("--old", required=True, help="Directory with current {surah}.json timings")
    p.add_argument("--out", required=True, help="Output directory for refined {surah}.json files")
    p.add_argument("--report", required=True, help="Output JSON report file")
    p.add_argument("--listener", required=True, help="Path to compiled mac-listen program")
    p.add_argument("--heard", default=None, help="Optional JSON cache file for heard post-pause words")
    p.add_argument("--surah", default=None, help="Optional surah selection, e.g. 1,3-5")
    p.add_argument("--force", action="store_true", help="Overwrite surahs already present in --out")
    return p


def main(argv=None):
    args = _build_arg_parser().parse_args(argv)
    surahs = parse_surahs(args.surah) if args.surah else _list_whisper_surahs(args.whisper)

    os.makedirs(args.out, exist_ok=True)
    report = {}
    if os.path.isfile(args.report):
        with open(args.report, encoding="utf-8") as f:
            report = json.load(f)

    heard_cache = {}
    if args.heard and os.path.isfile(args.heard):
        with open(args.heard, encoding="utf-8") as f:
            heard_cache = json.load(f)

    processed_surahs = 0
    skipped_surahs = 0
    total_ayahs = 0
    total_pauses = 0
    total_moved = 0
    total_unsure = 0
    total_unheard = 0

    for surah in surahs:
        out_path = os.path.join(args.out, f"{surah}.json")
        if os.path.isfile(out_path) and not args.force:
            skipped_surahs += 1
            print(f"surah {surah}: skipped (exists)")
            continue

        whisper_path = os.path.join(args.whisper, f"{surah}.json")
        verses_path = os.path.join(args.verses, f"{surah}.json")
        mac_path = os.path.join(args.mac, f"{surah:03d}.jsonl")
        old_path = os.path.join(args.old, f"{surah}.json")

        with open(whisper_path, encoding="utf-8") as f:
            whisper_data = json.load(f)
        verses = _load_verses(verses_path)
        mac_by_file = _load_mac_jsonl(mac_path)
        old_data = {}
        if os.path.isfile(old_path):
            with open(old_path, encoding="utf-8") as f:
                old_data = json.load(f)

        # Validate every ayah before running ffmpeg or writing anything for this surah.
        for ayah, text in verses:
            key = str(ayah)
            if key not in whisper_data:
                raise ValueError(f"Surah {surah} ayah {ayah} missing from whisper timings")
            expected = text.split()
            actual = [w[0] for w in whisper_data[key]]
            if actual != expected:
                raise ValueError(
                    f"Surah {surah} ayah {ayah} words do not match textEnglish "
                    f"(expected {len(expected)}, got {len(actual)})"
                )

        audio_paths = {
            ayah: os.path.join(args.audio, f"{surah:03d}{ayah:03d}.mp3")
            for ayah, _ in verses
        }
        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
            futs = {ayah: pool.submit(_probe_audio, path) for ayah, path in audio_paths.items()}
            probed = {ayah: fut.result() for ayah, fut in futs.items()}

        ayah_ipauses = {ayah: inner_pauses(probed[ayah][1], probed[ayah][0]) for ayah, _ in verses}

        firsts_by_ayah = {ayah: {} for ayah, _ in verses}
        with tempfile.TemporaryDirectory() as tmpdir:
            jobs = []
            for ayah, _ in verses:
                for pi, (_, pe) in enumerate(ayah_ipauses[ayah]):
                    cache_key = f"{surah}:{ayah}:{pi}"
                    if args.heard and cache_key in heard_cache:
                        firsts_by_ayah[ayah][pi] = list(heard_cache[cache_key])
                        continue
                    clip_name = f"{surah:03d}{ayah:03d}_{pi:03d}.wav"
                    clip_path = os.path.join(tmpdir, clip_name)
                    jobs.append((ayah, pi, cache_key, clip_name, clip_path, audio_paths[ayah], pe))

            if jobs:
                with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
                    cut_futs = [
                        pool.submit(_cut_pause_clip, mp3, pe, clip_path)
                        for _, _, _, _, clip_path, mp3, pe in jobs
                    ]
                    for fut in cut_futs:
                        fut.result()

                wav_paths = [clip_path for _, _, _, _, clip_path, _, _ in jobs]
                heard_by_file = _run_listener(args.listener, wav_paths)
                for ayah, pi, cache_key, clip_name, _, _, _ in jobs:
                    words_heard = heard_by_file.get(clip_name, [])
                    firsts_by_ayah[ayah][pi] = words_heard
                    if args.heard:
                        heard_cache[cache_key] = words_heard

        out_data = {}
        if "0" in old_data:
            out_data["0"] = old_data["0"]

        surah_pauses = 0
        surah_moved = 0
        surah_unsure = 0
        surah_unheard = 0
        surah_report = {}

        for ayah, _ in verses:
            key = str(ayah)
            ws = whisper_data[key]
            words = [w[0] for w in ws]
            heard_mac = mac_by_file.get(f"{surah:03d}{ayah:03d}.mp3", [])
            mac_ws, ratio = word_map.map_by_letters(words, heard_mac, "en")
            d, pauses = probed[ayah]
            new_ws, moved, unsure, unheard = refine(ws, mac_ws, ratio, pauses, d, firsts_by_ayah[ayah])
            out_data[key] = new_ws
            pcount = len(ayah_ipauses[ayah])
            surah_pauses += pcount
            surah_moved += len(moved)
            surah_unsure += len(unsure)
            surah_unheard += len(unheard)
            surah_report[f"{surah}:{ayah}"] = {
                "moved": moved,
                "unsure": unsure,
                "unheard": unheard,
                "pauses": pcount,
                "ratio": round(ratio, 3),
                "dur": round(d, 3),
            }

        _atomic_write_json(out_path, out_data)
        report.update(surah_report)
        _atomic_write_json(args.report, report)
        if args.heard:
            _atomic_write_json(args.heard, heard_cache)

        processed_surahs += 1
        total_ayahs += len(verses)
        total_pauses += surah_pauses
        total_moved += surah_moved
        total_unsure += surah_unsure
        total_unheard += surah_unheard
        print(
            f"surah {surah}: {len(verses)} ayahs, {surah_pauses} pauses, "
            f"{surah_moved} moved, {surah_unsure} unsure, {surah_unheard} unheard"
        )

    print(
        f"total: {processed_surahs} surahs processed, {skipped_surahs} skipped, "
        f"{total_ayahs} ayahs, {total_pauses} pauses, {total_moved} moved, "
        f"{total_unsure} unsure, {total_unheard} unheard"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
