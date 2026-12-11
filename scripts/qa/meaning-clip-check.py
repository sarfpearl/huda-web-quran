#!/usr/bin/env python3
"""Machine check of meaning clips (hi, id, ur, bn): Whisper large-v3 hears each clip
and it is compared word for word with the text the clip was made to read.

Run it through scripts/qa/meaning-clip-check.mjs (it builds the list of clips and
their spoken text with spokenText() and starts this with the .venv-mlx Python).
Input: a JSON list on stdin of
  {key, lang, file, text, charsPerSecond}
Output: --out=<file>.json (every clip, in full) and <file>.csv (one row per clip).

Per clip:
  words     Whisper large-v3 (mlx-whisper, Mac GPU — the same model VoiceStudio's
            checker uses) transcribes in the clip's language; both texts are
            normalised (normalise() below — nothing else is loosened) and aligned
            word for word (difflib on the word lists).
              missing  a text word Whisper did not hear
              extra    a heard word that is not in the text
              spelling a 1:1 swap that is the same word written differently
                       (spelling_only: same letters, other SOFT_MARKS — a nukta,
                       chandrabindu, harakat — or one letter off in a long word): listed,
                       verdict "review", not "flagged"
            Words only split or joined differently ("बे नाम" / "बेनाम") — the same
            letters in the same order — count as equal; split or joined and a soft
            mark apart ("न ही" / "नहीं") is spelling.
  Bengali: Whisper large-v3 writes Bengali by sound (য → জ, ও-endings), so most of
            its "missing"/"extra" there are spelling it could not tell apart —
            read the pairs before calling a clip wrong.
  silence   pauses (ffmpeg silencedetect, -40 dB, >= 0.2 s) between the first and
            last sound. Flag one > SILENCE_FLAG_S (see below).
  duration  clip seconds / (spoken chars / the language's measured chars per
            second, from build-meaning-audio.mjs). Flag outside DURATION_BAND.
Verdict: ok · review (spelling only) · flagged (missing / extra / silence / duration).
"""
import argparse, csv, difflib, json, re, subprocess, sys, time, unicodedata
from pathlib import Path

# A pause between sentences in the Cruz pilot is 0.5-0.7 s (silencedetect at -40 dB);
# 1.2 s is about twice the longest natural pause, so a flag means a dropped phrase or a
# stall, not the voice taking breath. (--split joins pieces with 0.35 s, well below.)
SILENCE_DB = -40
SILENCE_MIN_S = 0.2
SILENCE_FLAG_S = 1.2
# Clip length / expected length. The pilot's charsPerSecond were measured on these
# clips: the ordinary ones sit within 0.75-1.27 (short clips vary most). 0.7-1.4
# leaves that spread alone and still catches a skipped (short) or repeated or
# stalled (long) reading. build-meaning-audio.mjs's own ledger flag is 0.5-2.
DURATION_BAND = (0.7, 1.4)
SPELLING_MIN_LETTERS = 5

# ── normalisation ──────────────────────────────────────────────────────────
# Only differences of writing, not of words:
#   Unicode NFC; invisible joiners (ZWNJ/ZWJ/ZWSP/BOM, Arabic tatweel) removed;
#   Arabic-script letter variants Whisper and the texts mix: ي ى → ی, ك → ک,
#   ه → ہ (Urdu only); every decimal digit (Devanagari, Bengali, Arabic-Indic …) →
#   0-9; apostrophes removed ("'alaihi" = "alaihi"); all other punctuation
#   (danda । ॥, Urdu ۔ ، ؟, brackets, hyphens, quotes) → a word break; Latin
#   lower-cased (Indonesian). Nothing else (no nukta, chandrabindu, vowel-sign or
#   diacritic folding): those show up as "spelling".
INVISIBLE = dict.fromkeys(map(ord, "​‌‍⁠﻿ـ"), None)
UR_LETTERS = str.maketrans({"ي": "ی", "ى": "ی", "ك": "ک", "ه": "ہ"})
APOSTROPHES = "'’‘ʼʻ`´"


def normalise(text, lang):
    t = unicodedata.normalize("NFC", text).translate(INVISIBLE)
    if lang == "ur":
        t = unicodedata.normalize("NFC", t.translate(UR_LETTERS))
    out = []
    for ch in t:
        cat = unicodedata.category(ch)
        if ch in APOSTROPHES:
            continue
        if cat == "Nd":
            out.append(str(unicodedata.digit(ch)))
        elif cat[0] in "PSZ":
            out.append(" ")
        else:
            out.append(ch)
    return "".join(out).casefold().split()


def edits(a, b):
    """Levenshtein distance."""
    prev = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        cur = [i]
        for j, y in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x != y)))
        prev = cur
    return prev[-1]


# Marks that change how a word is written but not which word it is. Vowel signs
# (matras) are NOT here: "की"/"का" are different words.
#   Devanagari / Bengali: chandrabindu, anusvara, nukta, virama (hasant)
#   Arabic script: harakat, tanwin, shadda, sukun, superscript alef, hamza above/below
SOFT_MARKS = set("\u0901\u0902\u093c\u094d\u0981\u0982\u09bc\u09cd\u0670") | {chr(c) for c in range(0x064B, 0x0660)}


def letters(w):
    """The word without its SOFT_MARKS."""
    return unicodedata.normalize("NFC", "".join(c for c in unicodedata.normalize("NFD", w) if c not in SOFT_MARKS))


def spelling_only(a, b):
    """Same word, written differently: the same letters with other marks, or one letter
    off in a word of >= SPELLING_MIN_LETTERS letters. A short word one letter off
    ("तेरी"/"मेरी", "kami"/"kamu") is a different word, so it is not spelling."""
    la, lb = letters(a), letters(b)
    return la == lb or (min(len(la), len(lb)) >= SPELLING_MIN_LETTERS and edits(la, lb) <= 1)


def align_block(e, g):
    """A differing stretch, word by word (edit distance): a pair counts as "spelling"
    only 1:1 and when spelling_only(); everything else is a
    missing text word or an extra heard word. [(kind, text word, heard word)]."""
    INF = float("inf")
    n, m = len(e), len(g)
    cost = [[INF] * (m + 1) for _ in range(n + 1)]
    back = [[None] * (m + 1) for _ in range(n + 1)]
    cost[0][0] = 0
    for i in range(n + 1):
        for j in range(m + 1):
            c = cost[i][j]
            if c == INF:
                continue
            steps = [(i + 1, j, 1, "missing"), (i, j + 1, 1, "extra")]
            if i < n and j < m:
                if e[i] == g[j]:
                    steps.append((i + 1, j + 1, 0, "equal"))
                elif spelling_only(e[i], g[j]):
                    steps.append((i + 1, j + 1, 0.5, "spelling"))
            for ni, nj, d, kind in steps:
                if ni <= n and nj <= m and c + d < cost[ni][nj]:
                    cost[ni][nj], back[ni][nj] = c + d, (i, j, kind)
    out, i, j = [], n, m
    while (i, j) != (0, 0):
        pi, pj, kind = back[i][j]
        out.append((kind, e[pi] if pi < i else None, g[pj] if pj < j else None))
        i, j = pi, pj
    return [x for x in reversed(out) if x[0] != "equal"]


def compare(expected, heard, lang):
    exp, got = normalise(expected, lang), normalise(heard, lang)
    missing, extra, spelling, joined = [], [], [], []
    ops = difflib.SequenceMatcher(None, exp, got, autojunk=False).get_opcodes()
    for op, i1, i2, j1, j2 in ops:
        if op == "equal":
            continue
        e, g = exp[i1:i2], got[j1:j2]
        if e and g and "".join(e) == "".join(g):
            joined.append([" ".join(e), " ".join(g)])
            continue
        if len(e) != len(g) and e and g and letters("".join(e)) == letters("".join(g)):
            # Joined or split AND a soft mark apart ("न ही" / "नहीं"): spelling, not a lost word.
            spelling.append([" ".join(e), " ".join(g)])
            continue
        for kind, a, b in align_block(e, g):
            if kind == "spelling":
                spelling.append([a, b])
            elif kind == "missing":
                missing.append(a)
            elif kind == "extra":
                extra.append(b)
    return dict(expected_words=len(exp), heard_words=len(got), missing=missing, extra=extra,
                spelling=spelling, joined=joined,
                wer=round((len(missing) + len(extra) + len(spelling)) / max(1, len(exp)), 3))


# ── audio ──────────────────────────────────────────────────────────────────
def audio_facts(path):
    """(seconds, [[start, end, length] of pauses inside the speech])."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af",
                        f"silencedetect=noise={SILENCE_DB}dB:d={SILENCE_MIN_S}", "-f", "null", "-"],
                       capture_output=True, text=True)
    log = r.stderr
    m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", log)
    seconds = int(m[1]) * 3600 + int(m[2]) * 60 + float(m[3]) if m else 0.0
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", log)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", log)]
    pauses = []
    for i, s in enumerate(starts):
        e = ends[i] if i < len(ends) else seconds
        if s <= 0.1 or e >= seconds - 0.05:  # lead-in / tail, not inside speech
            continue
        pauses.append([round(s, 2), round(e, 2), round(e - s, 2)])
    return round(seconds, 2), pauses


# ── main ───────────────────────────────────────────────────────────────────
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True, help="report path without extension")
    a = ap.parse_args()
    items = json.load(sys.stdin)

    import mlx.core as mx
    import mlx_whisper
    mx.set_cache_limit(1 << 30)  # see pilot-voicestudio/asr_mlx.py: unbounded cache ran the Mac out of memory
    MODEL = "mlx-community/whisper-large-v3-mlx"

    def transcribe(path, lang):
        r = mlx_whisper.transcribe(str(path), path_or_hf_repo=MODEL, language=lang, task="transcribe",
                                   word_timestamps=True, condition_on_previous_text=False, verbose=None)
        words = [[w["word"].strip(), round(w["start"], 2), round(w["end"], 2)]
                 for seg in r.get("segments", []) for w in seg.get("words", [])]
        mx.clear_cache()
        return r.get("text", "").strip(), words

    t0 = time.time()
    if items:
        transcribe(items[0]["file"], items[0]["lang"])  # load the model before timing
    load_s = round(time.time() - t0, 1)

    rows = []
    for it in items:
        t1 = time.time()
        heard, words = transcribe(it["file"], it["lang"])
        asr_s = time.time() - t1
        seconds, pauses = audio_facts(it["file"])
        cmp = compare(it["text"], heard, it["lang"])
        expected_s = len(it["text"]) / it["charsPerSecond"]
        ratio = round(seconds / expected_s, 2) if expected_s else None
        long_pauses = [p for p in pauses if p[2] > SILENCE_FLAG_S]
        reasons = []
        if cmp["missing"]:
            reasons.append(f"missing {len(cmp['missing'])}")
        if cmp["extra"]:
            reasons.append(f"extra {len(cmp['extra'])}")
        if long_pauses:
            reasons.append(f"silence {max(p[2] for p in long_pauses)}s")
        if ratio is not None and not DURATION_BAND[0] <= ratio <= DURATION_BAND[1]:
            reasons.append(f"duration x{ratio}")
        verdict = "flagged" if reasons else "review" if cmp["spelling"] else "ok"
        if verdict == "review":
            reasons.append(f"spelling {len(cmp['spelling'])}")
        row = dict(key=it["key"], lang=it["lang"], file=it["file"], verdict=verdict, reasons=reasons,
                   text=it["text"], heard=heard, **cmp, seconds=seconds,
                   expected_seconds=round(expected_s, 2), duration_ratio=ratio,
                   max_pause=max((p[2] for p in pauses), default=0.0), pauses=pauses,
                   asr_seconds=round(asr_s, 2), words=words)
        rows.append(row)
        print(f"{it['key']:<16} {verdict:<8} {seconds:5.2f}s x{ratio} pause {row['max_pause']:.2f}s "
              f"asr {asr_s:4.1f}s  {'; '.join(reasons)}"
              + (f"\n    missing={cmp['missing']} extra={cmp['extra']}" if cmp["missing"] or cmp["extra"] else "")
              + (f"\n    spelling={cmp['spelling']}" if cmp["spelling"] else ""), flush=True)

    out = Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    summary = {}
    for r in rows:
        s = summary.setdefault(r["lang"], {"ok": 0, "review": 0, "flagged": 0})
        s[r["verdict"]] += 1
    asr = [r["asr_seconds"] for r in rows]
    meta = dict(model=MODEL, model_load_seconds=load_s, clips=len(rows),
                asr_seconds_per_clip=round(sum(asr) / len(asr), 2) if asr else None,
                audio_seconds=round(sum(r["seconds"] for r in rows), 1),
                thresholds=dict(silence_db=SILENCE_DB, silence_min_s=SILENCE_MIN_S, silence_flag_s=SILENCE_FLAG_S,
                                duration_band=DURATION_BAND, spelling_min_letters=SPELLING_MIN_LETTERS),
                summary=summary, at=time.strftime("%Y-%m-%dT%H:%M:%S"))
    out.with_suffix(".json").write_text(json.dumps(dict(meta=meta, clips=rows), ensure_ascii=False, indent=1) + "\n")
    cols = ["key", "lang", "verdict", "reasons", "seconds", "expected_seconds", "duration_ratio", "max_pause",
            "expected_words", "heard_words", "wer", "missing", "extra", "spelling", "text", "heard", "asr_seconds"]
    with out.with_suffix(".csv").open("w", newline="") as f:
        w = csv.writer(f)
        w.writerow(cols)
        for r in rows:
            w.writerow([json.dumps(r[c], ensure_ascii=False) if isinstance(r[c], list) else r[c] for c in cols])
    print(f"\n{json.dumps(summary)} · {meta['asr_seconds_per_clip']} s ASR per clip (+{load_s} s model load)"
          f"\n→ {out.with_suffix('.json')}\n→ {out.with_suffix('.csv')}")
    sys.exit(1 if any(r["verdict"] == "flagged" for r in rows) else 0)


if __name__ == "__main__":
    main()
