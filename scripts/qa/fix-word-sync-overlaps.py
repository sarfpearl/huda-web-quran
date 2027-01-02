#!/usr/bin/env python3
"""After fix-word-sync.py: settle neighbours that disagree.

A repaired ayah can end after the start of the next ayah when that ayah was left
alone (its own repair was not clearly better). Such a next ayah gets the measured
start for just the words that would light before the previous ayah has ended.

Usage: python3 scripts/qa/fix-word-sync-overlaps.py [--dry] [--base=REF]
                [--revert=reciter/surah/ayah,...]   put those ayahs back to base REF (default 62b29ec7)
"""
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TIMINGS = ROOT / "public/data/quran-timings"
AUDIT = ROOT / "scripts/qa/results/word-sync"
KIND, GAP = "word-sync-ayah", 0.06
DEFAULT_BASE = "62b29ec7"  # last main commit before the word sync repairs


def save(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))


def window(v, nxt):
    """Keep the ayah boundary between the two voices."""
    end, start = v["segments"][-1]["endSec"], nxt["segments"][0]["startSec"]
    cut = round(min(max(nxt["timestampFromSec"], end), start), 3)
    v["timestampToSec"] = nxt["timestampFromSec"] = cut
    for x in (v, nxt):
        x["durationSec"] = round(x["timestampToSec"] - x["timestampFromSec"], 2)


def read_base(base, path):
    try:
        rel = path.relative_to(ROOT)
    except ValueError:
        rel = Path("public/data/quran-timings") / path.relative_to(TIMINGS)
    return json.loads(subprocess.check_output(["git", "show", f"{base}:{rel.as_posix()}"], cwd=ROOT))


def main():
    dry = "--dry" in sys.argv
    base = next((a[7:] for a in sys.argv if a.startswith("--base=")), DEFAULT_BASE)
    revert = next((a[9:].split(",") for a in sys.argv if a.startswith("--revert=")), [])
    for item in revert:
        r, s, a = item.split("/")
        ayah_num = int(a)
        path = TIMINGS / r / f"{s}.json"
        data = json.loads(path.read_text())
        try:
            base_data = read_base(base, path)
        except (subprocess.CalledProcessError, OSError, json.JSONDecodeError) as exc:
            print(f"NOT REVERTED {item}: cannot read {base} ({exc})")
            continue
        old = next((v for v in base_data.get("verseTimings") or [] if v["ayahNumber"] == ayah_num), None)
        if old is None:
            print(f"NOT REVERTED {item}: ayah not found in {base}")
            continue
        current = next((v for v in data.get("verseTimings") or [] if v["ayahNumber"] == ayah_num), None)
        if current is None:
            print(f"NOT REVERTED {item}: ayah not found in file")
            continue
        if current == old:
            print(f"NOT REVERTED {item}: already matches {base}")
            continue
        data["verseTimings"] = [old if v["ayahNumber"] == ayah_num else v for v in data["verseTimings"]]
        data["repairs"] = [x for x in data.get("repairs") or [] if not (x.get("kind") == KIND and x.get("ayah") == ayah_num)]
        print("reverted", item)
        if not dry:
            save(path, data)

    for audit in sorted(AUDIT.glob("*.jsonl")):
        r = audit.stem
        for line in audit.read_text().splitlines():
            row = json.loads(line)
            path = TIMINGS / r / f"{row['s']}.json"
            data = json.loads(path.read_text())
            verses, seen = data["verseTimings"], {x["a"]: x for x in row["ayahs"]}
            touched = False
            for v, nxt in zip(verses, verses[1:]):
                if not v.get("segments") or not nxt.get("segments"):
                    continue
                last, segs = v["segments"][-1], nxt["segments"]
                if last["startSec"] < segs[0]["startSec"] - GAP:
                    continue
                m = seen.get(nxt["ayahNumber"]) or {}
                meas = m.get("seg") or []
                name = f"{r}/{row['s']}/{nxt['ayahNumber']}"
                if m.get("match", 0) < 0.5 or [x[0] for x in meas] != [x["wordIndex"] for x in segs]:
                    print("UNRESOLVED", name, m.get("match"))
                    continue
                prev_end = seen[v["ayahNumber"]]["seg"][-1][2]
                k = 0
                while k < len(segs) and (segs[k]["startSec"] < prev_end or (k and segs[k]["startSec"] - segs[k - 1]["startSec"] < GAP)):
                    segs[k]["startSec"] = meas[k][1]
                    k += 1
                for i in range(k):
                    segs[i]["endSec"] = segs[i + 1]["startSec"] if i + 1 < len(segs) else max(segs[i]["endSec"], meas[i][2])
                last["endSec"] = round(min(prev_end, segs[0]["startSec"]), 3)
                window(v, nxt)
                data.setdefault("repairs", []).append({"kind": KIND, "ayah": nxt["ayahNumber"], "detail": f"First {k} words moved after the end of the previous ayah"})
                touched = True
                print("fixed", name, f"{k}/{len(segs)} words, starts {segs[0]['startSec']}")
            if touched and not dry:
                save(path, data)


if __name__ == "__main__":
    main()
