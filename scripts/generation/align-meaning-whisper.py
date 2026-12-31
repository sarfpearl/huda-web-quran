"""Whisper word timings for meaning clips (the --engine=whisper of build-meaning-timings.mjs).

Same worker protocol as docs/meaning-word-sync-spike/aligner.py: one JSON request
per stdin line {"id", "mp3", "lang", "text"} → one JSON line
{"id", "words": [[word, begin, end], ...], "dur", "match"} with exactly one entry
per space-separated word of `text` (the text the clip reads — spokenText for
hi/id/ur/bn). Whisper large-v3 (mlx-whisper, Apple GPU) hears the clip in its
language with word timestamps; scripts/lib/word_map.py map_by_letters puts the
given words onto what it heard ("match" = share of letters matched; < 0.5 falls
back to spreading by letters along Whisper's timeline).

Whisper puts a word that follows a pause at the START of the pause (the word
lights ~0.3-0.5 s before it is said). So each pause in the clip (ffmpeg
silencedetect, -30 dB, >= 0.15 s) is snapped onto the word boundary after a
word ending in punctuation (, ; . । ۔ ، …) within 0.6 s of it: that word ends
where the pause starts and the next begins where it ends. Then any pause
that sits inside one word, within 0.3 s of its start (Whisper's usual slip,
and the only rule where the text has no punctuation — Urdu), moves that word's
start to the end of the pause and the previous word's end to its start (a
word that starts inside a pause starts at its end). The
first word starts when the voice does; the last ends when it stops (Whisper
often ends it ~0.15 s early).

Needs mlx-whisper — the VoiceStudio venv has it:
  ../pilot-voicestudio/.venv-mlx/bin/python -I scripts/generation/align-meaning-whisper.py --worker
  ... align-meaning-whisper.py <mp3> <lang> "<text>"     # one clip, printed
"""
import json, os, re, subprocess, sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import word_map  # noqa: E402

import mlx_whisper  # noqa: E402

MODEL = os.environ.get("WHISPER_MODEL", "mlx-community/whisper-large-v3-mlx")


def dur(mp3):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp3],
                         capture_output=True, text=True).stdout.strip()
    return float(out) if out else 0.0


PUNCT = re.compile(r"[,;:.!?—।॥۔،؛؟][\"'\)\]}”’]*$")


def silences(mp3, d):
    err = subprocess.run(["ffmpeg", "-hide_banner", "-i", mp3, "-af", "silencedetect=noise=-30dB:d=0.15", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r"silence_start: (-?[\d.]+)", err)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", err)]
    return [(max(0.0, a), b) for a, b in zip(starts, ends)] + ([(starts[-1], d)] if len(starts) > len(ends) else [])


def snap_pauses(ws, sil, d):
    """See the module note. ws: [[word, begin, end], ...] (monotonic)."""
    ws = [list(w) for w in ws]
    if not ws:
        return ws
    lead = next((b for a, b in sil if a <= 0.02), None)
    if lead is not None and ws[0][1] < lead < ws[0][2] - 0.08:
        ws[0][1] = round(lead, 3)
    for ps, pe in sil:
        if ps <= 0.2 or pe >= d - 0.2:
            continue
        best, best_dist = None, 0.6
        for i in range(len(ws) - 1):
            if not PUNCT.search(ws[i][0]):
                continue
            bnd = (ws[i][2] + ws[i + 1][1]) / 2
            dist = max(0.0, ps - bnd, bnd - pe)
            if dist <= best_dist:
                best, best_dist = i, dist
        if best is None:
            continue
        a, b = ws[best], ws[best + 1]
        if ps > a[1] + 0.08 and pe < b[2] - 0.08:
            a[2], b[1] = round(ps, 3), round(pe, 3)
    tail = next((a for a, b in sil if b >= d - 0.02 and a > d * 0.5), d)
    if ws[-1][2] < tail <= ws[-1][2] + 0.5:
        ws[-1][2] = round(tail, 3)
    for ps, pe in sil:
        if ps <= 0.2 or pe >= d - 0.2:
            continue
        for k in range(1, len(ws)):
            w = ws[k]
            if w[1] < ps and pe < w[2] - 0.05 and ps - w[1] <= 0.3 and ps > ws[k - 1][1] + 0.08:
                ws[k - 1][2], w[1] = round(ps, 3), round(pe, 3)
                break
            if ps <= w[1] < pe < w[2] - 0.05:  # starts inside the pause
                w[1] = round(pe, 3)
                break
    return ws


def cap_gpu_cache():
    # MLX keeps every freed buffer: one long run grew to 27 GB and pushed the Mac into swap.
    import mlx.core as mx
    mx.set_cache_limit(1 << 30)


def heard(mp3, lang, prompt=None):
    cap_gpu_cache()
    # temperature 0 only: deterministic, ~2.5x faster than the fallback ladder
    # (whose sampled retries were not better on long clips; WHISPER_FALLBACK=1 restores it).
    kw = {} if os.environ.get("WHISPER_FALLBACK") else {"temperature": 0.0}
    r = mlx_whisper.transcribe(mp3, path_or_hf_repo=MODEL, language=lang, word_timestamps=True,
                               condition_on_previous_text=False, initial_prompt=prompt, verbose=None, **kw)
    return [(w["word"].strip(), float(w["start"]), float(w["end"]))
            for s in r["segments"] for w in s.get("words", []) if w["word"].strip()]


def align(mp3, lang, text):
    words = text.split()
    d = dur(mp3)
    if not words or d <= 0:
        return {"words": [], "dur": round(d, 3), "match": 0.0}
    h = heard(mp3, lang)
    ws, ratio = word_map.map_by_letters(words, h, lang)
    if ratio < 0.8:
        # Prime Whisper with the text it should hear; keep the better match.
        h2 = heard(mp3, lang, prompt=text)
        ws2, ratio2 = word_map.map_by_letters(words, h2, lang)
        if ratio2 > ratio:
            ws, ratio = ws2, ratio2
    ws = [[w, min(b, d), min(e, d)] for w, b, e in ws]
    sil = silences(mp3, d)
    # Long clips: Whisper can skip a stretch or stop early, piling the words it
    # missed onto one instant — spread those over the time they take.
    lead = next((b for a, b in sil if a <= 0.02), 0.0)
    tail = next((a for a, b in sil if b >= d - 0.02 and a > lead), d)
    ws = word_map.respread_collapsed(ws, lang, lead, tail)
    if not os.environ.get("WHISPER_NO_SNAP"):
        ws = snap_pauses(word_map.monotonic(ws), sil, d)
    return {"words": word_map.widen_short(word_map.monotonic(ws)), "dur": round(d, 3), "match": round(ratio, 3)}


if __name__ == "__main__":
    if "--worker" in sys.argv[1:]:
        for line in sys.stdin:
            line = line.strip()
            if not line:
                continue
            req = None
            try:
                req = json.loads(line)
                res = align(req["mp3"], req["lang"], req["text"])
                res["id"] = req.get("id")
                sys.stdout.write(json.dumps(res, ensure_ascii=False) + "\n")
            except Exception as e:  # noqa: BLE001
                sys.stdout.write(json.dumps({"error": str(e), "id": req.get("id") if req else None}) + "\n")
            sys.stdout.flush()
        sys.exit(0)
    mp3, lang, text = sys.argv[1:4]
    r = align(mp3, lang, text)
    print(f"dur {r['dur']} match {r['match']}")
    for w, b, e in r["words"]:
        print(f"  [{b:6.3f}->{e:6.3f}] ({e - b:5.3f}) {w}")
