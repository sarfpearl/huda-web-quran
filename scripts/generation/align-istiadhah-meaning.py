"""Word timings for Al-Fatihah's Isti'adhah meaning clip ("ayah 0" of Surah 1).

The clip is not an ayah, so build-meaning-timings.mjs skips it and the
app lit the whole line at once while it played. These clips are short, and
aeneas runs late on them (the last words land after the voice has stopped),
so this uses Whisper large-v3's word timestamps instead, mapped onto the exact
text shown: en/ta CANONICAL_ISTIADHAH in src/lib/data/quranVerses.ts (TEXT
below); hi/id/ur/bn src/lib/data/istiadhahMeanings.json (the line the screen
shows and the generator reads). Mapping: scripts/lib/word_map.py —
map_proportional for en/ta (unchanged), map_by_letters for the new languages.

Writes key "0" into public/data/meaning-timings/<voice>/<lang>/1.json (the
other keys are left as they are; build-meaning-timings.mjs keeps "0"), for
every voice/language the manifest lists the Isti'adhah for, plus --lang=…
(new languages before they are listed: the clip must be on disk).

Needs mlx-whisper (Apple GPU) — the VoiceStudio venv has it:
  ../pilot-voicestudio/.venv-mlx/bin/python -I scripts/generation/align-istiadhah-meaning.py [--lang=hi,id,ur,bn] [--only] [--out=DIR]
    --lang=…   also these languages (Cruz) even if not in the manifest yet
    --only     only the --lang languages (leave en/ta alone)
    --out=DIR  timings folder (default public/data/meaning-timings)
"""

import json, os, re, sys, tempfile, urllib.request

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "lib"))
import word_map  # noqa: E402

import mlx_whisper  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
MODEL = "mlx-community/whisper-large-v3-mlx"
R2 = "https://media.hudaguidance.com/audio/meaning/v1"
TEXT = {
    "en": "I seek refuge in Allah from the accursed Satan.",
    "ta": "விரட்டப்பட்ட ஷைத்தானை விட்டும் அல்லாஹ்விடம் நான் பாதுகாப்புத் தேடுகிறேன்.",
}
NEW_LANGS = ("hi", "id", "ur", "bn")
with open(os.path.join(ROOT, "src/lib/data/istiadhahMeanings.json"), encoding="utf8") as _f:
    TEXT.update({l: t for l, t in json.load(_f).items() if l in NEW_LANGS})
MEDIA = os.environ.get("HUDA_MEDIA") or os.path.join(ROOT, "..", "huda-media")


def clip(voice, lang):
    for local in (os.path.join(MEDIA, "1-live-copy/audio/meaning/v1", voice, lang, "001000.mp3"),
                  os.path.join(ROOT, "node_modules/.cache/huda-meaning-audio", voice, lang, "001000.mp3")):
        if os.path.exists(local):
            return local
    path = os.path.join(tempfile.gettempdir(), f"istiadhah-{voice}-{lang}.mp3")
    urllib.request.urlretrieve(f"{R2}/{voice}/{lang}/001000.mp3", path)
    return path


def heard(mp3, lang):
    r = mlx_whisper.transcribe(mp3, path_or_hf_repo=MODEL, language=lang, word_timestamps=True,
                               condition_on_previous_text=False, verbose=None)
    return [(w["word"].strip(), w["start"], w["end"]) for s in r["segments"] for w in s["words"] if w["word"].strip()]


def map_words(words, heard_words, lang):
    if lang in NEW_LANGS:
        return word_map.widen_short(word_map.map_by_letters(words, heard_words, lang)[0])
    return word_map.map_proportional(words, heard_words)


def main():
    opts = dict(a[2:].split("=", 1) if "=" in a else (a[2:], True) for a in sys.argv[1:] if a.startswith("--"))
    extra = [l for l in str(opts.get("lang", "")).split(",") if l] if opts.get("lang") not in (None, True) else []
    for l in extra:
        if l not in TEXT:
            sys.exit(f"Unknown language {l} ({', '.join(TEXT)})")
    out_dir = os.path.abspath(str(opts["out"])) if opts.get("out") not in (None, True) else os.path.join(ROOT, "public/data/meaning-timings")
    manifest = json.load(open(os.path.join(ROOT, "src/lib/data/meaningAudioManifest.json")))
    todo = [] if opts.get("only") else [(v, l) for v, langs in manifest.get("istiadhah", {}).items() for l in langs]
    todo += [("cruz", l) for l in extra if ("cruz", l) not in todo]
    for voice, lang in todo:
        if lang not in TEXT:
            continue
        words = map_words(TEXT[lang].split(), heard(clip(voice, lang), lang), lang)
        out = os.path.join(out_dir, voice, lang, "1.json")
        data = json.load(open(out, encoding="utf8"))
        data = {"0": words, **{k: v for k, v in data.items() if k != "0"}}
        with open(out, "w", encoding="utf8") as f:
            json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        print(voice, lang, words)


if __name__ == "__main__":
    sys.exit(main())
