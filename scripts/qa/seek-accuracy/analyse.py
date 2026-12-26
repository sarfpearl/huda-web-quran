#!/usr/bin/env python3
"""
Seek-accuracy analyser (numpy + stdlib only, ffmpeg with -nostdin).

Usage:
  python3 scripts/qa/seek-accuracy/analyse.py --in .qa-cache/seek/chrome [options]

Options:
  --in DIR      Directory produced by run.mjs (contains points/*.bin)
  --mp3 DIR     Directory containing <reciter>_<surah>.mp3 (default: .qa-cache/mp3)
  --out FILE    Output JSON path (default: <in>/results.json)
  --procs N     Multiprocessing worker count (default: 6)

For each key, decodes the MP3 once at 16 kHz mono and computes the FFT of each [T-20, T+25] s
search window once, reusing it across 0.5 s chunks cut at 0.25 s steps from the first sounding
sample (float64 energy with a floor against digital silence).
Per chunk, diff = currentTime interpolated at the chunk's first sample - true position.
Chunks with corr >= 0.8 are kept; a point needs at least 2 kept chunks (else "unclear").
The point's diff and corr are medians over the kept chunks; chunksKept, chunksTotal, and
spread (max - min of kept chunk diffs) are also stored.
diffAdj = diff - median(diff of all "0" baseline points with corr >= 0.6).
Any point with corr < 0.6, fewer than 2 kept chunks, or silent/error is marked "unclear", never "ok".
"""

import argparse
import json
import multiprocessing as mp
import os
import struct
import subprocess
import sys
from collections import defaultdict
from pathlib import Path

import numpy as np

CORR_MIN = 0.6
BAD_DIFF = 0.1
SOUND_THR = 0.003
WIN_BEFORE = 20.0
WIN_AFTER = 25.0
CHUNK_SEC = 0.5
CHUNK_STEP_SEC = 0.25
CHUNK_CORR_MIN = 0.8
MIN_CHUNKS = 2
ENERGY_FLOOR = 1e-2


def split_key(key: str) -> tuple[str, str]:
    idx = key.rfind("_")
    return (key, "") if idx < 0 else (key[:idx], key[idx + 1 :])


def read_point_bin(path: Path) -> tuple[dict, np.ndarray]:
    raw = path.read_bytes()
    header_len = struct.unpack_from("<I", raw, 0)[0]
    header = json.loads(raw[4 : 4 + header_len].decode("utf-8"))
    pcm = np.frombuffer(raw, dtype="<i2", offset=4 + header_len)
    return header, pcm


def decode_mp3_mono(mp3_path: Path, sr: int) -> np.ndarray:
    proc = subprocess.run(
        [
            "ffmpeg",
            "-nostdin",
            "-v",
            "error",
            "-i",
            str(mp3_path),
            "-ac",
            "1",
            "-ar",
            str(sr),
            "-f",
            "f32le",
            "-",
        ],
        capture_output=True,
    )
    if proc.returncode != 0:
        raise RuntimeError(proc.stderr.decode("utf-8", "replace").strip() or "ffmpeg failed")
    return np.frombuffer(proc.stdout, dtype="<f4").astype(np.float64)


def analyse_key(args: tuple[str, list[str], str]) -> tuple[str, str, dict]:
    key, bin_paths, mp3_dir = args
    mp3_path = Path(mp3_dir) / f"{key}.mp3"
    decoded: dict[int, np.ndarray] = {}
    engine = ""
    points_out: dict[str, dict] = {}

    if not mp3_path.exists():
        for bp in bin_paths:
            h, _ = read_point_bin(Path(bp))
            engine = engine or h.get("engine", "")
            label = str(h.get("label", ""))
            points_out[label] = {
                "T": float(h.get("T", 0.0)),
                "currentTime": None,
                "true": None,
                "diff": None,
                "diffAdj": None,
                "corr": None,
                "chunksKept": 0,
                "chunksTotal": 0,
                "spread": None,
                "status": "unclear",
                "reason": "missing_mp3",
            }
        return key, engine, points_out

    for bp in sorted(bin_paths):
        h, pcm = read_point_bin(Path(bp))
        engine = engine or h.get("engine", "")
        label = str(h.get("label", ""))
        T = float(h.get("T", 0.0))
        sr = int(h.get("sampleRate", 16000))
        err = h.get("err")

        if err and err != "silent":
            points_out[label] = {
                "T": T,
                "currentTime": None,
                "true": None,
                "diff": None,
                "diffAdj": None,
                "corr": None,
                "chunksKept": 0,
                "chunksTotal": 0,
                "spread": None,
                "status": "unclear",
                "reason": str(err),
            }
            continue

        if sr not in decoded:
            try:
                decoded[sr] = decode_mp3_mono(mp3_path, sr)
            except Exception as exc:
                points_out[label] = {
                    "T": T,
                    "currentTime": None,
                    "true": None,
                    "diff": None,
                    "diffAdj": None,
                    "corr": None,
                    "chunksKept": 0,
                    "chunksTotal": 0,
                    "spread": None,
                    "status": "unclear",
                    "reason": f"decode_error: {exc}",
                }
                continue

        ref_full = decoded[sr]
        x = pcm.astype(np.float64) / 32768.0
        nz = np.flatnonzero(np.abs(x) > SOUND_THR)
        if len(nz) == 0:
            points_out[label] = {
                "T": T,
                "currentTime": None,
                "true": None,
                "diff": None,
                "diffAdj": None,
                "corr": 0.0,
                "chunksKept": 0,
                "chunksTotal": 0,
                "spread": None,
                "status": "unclear",
                "reason": "silent",
            }
            continue

        tm = np.asarray(h.get("tm", []), dtype=np.float64)
        if tm.ndim != 2 or len(tm) == 0:
            points_out[label] = {
                "T": T,
                "currentTime": None,
                "true": None,
                "diff": None,
                "diffAdj": None,
                "corr": None,
                "chunksKept": 0,
                "chunksTotal": 0,
                "spread": None,
                "status": "unclear",
                "reason": "missing_timemap",
            }
            continue

        i0 = int(nz[0])
        chunk_len = int(round(CHUNK_SEC * sr))
        step_len = int(round(CHUNK_STEP_SEC * sr))
        starts = range(i0, len(x) - chunk_len + 1, step_len)
        total_chunks = len(starts)

        lo = max(0, int(round((T - WIN_BEFORE) * sr)))
        hi = min(len(ref_full), int(round((T + WIN_AFTER) * sr)))
        ref = ref_full[lo:hi]

        if total_chunks == 0 or len(ref) <= chunk_len:
            points_out[label] = {
                "T": T,
                "currentTime": None,
                "true": None,
                "diff": None,
                "diffAdj": None,
                "corr": 0.0,
                "chunksKept": 0,
                "chunksTotal": total_chunks,
                "spread": None,
                "status": "unclear",
                "reason": "too_short",
            }
            continue

        # Compute search-window FFT and sliding energy once, reuse across all chunks.
        n_fft = 1 << (len(ref) + chunk_len - 1).bit_length()
        ref_fft = np.fft.rfft(ref, n_fft)
        n_valid = len(ref) - chunk_len + 1
        e_ref = np.cumsum(np.concatenate(([0.0], ref * ref)))
        win_e = np.maximum(e_ref[chunk_len:] - e_ref[:-chunk_len], 0.0)

        kept: list[tuple[float, float, float, float]] = []
        best_corr = -np.inf
        for start in starts:
            y = x[start : start + chunk_len]
            c = np.fft.irfft(ref_fft * np.conj(np.fft.rfft(y, n_fft)), n_fft)[:n_valid]
            y_e = float(np.dot(y, y))
            q = c / np.sqrt(win_e * y_e + ENERGY_FLOOR)
            j = int(np.argmax(q))
            c_corr = float(q[j])
            if c_corr > best_corr:
                best_corr = c_corr
            if c_corr >= CHUNK_CORR_MIN:
                c_true = (lo + j) / sr
                c_ct = float(np.interp(start, tm[:, 0], tm[:, 1]))
                kept.append((c_ct, c_true, c_ct - c_true, c_corr))

        kept_count = len(kept)
        if kept_count < MIN_CHUNKS:
            corr_out = (
                float(np.median([k[3] for k in kept]))
                if kept_count
                else (best_corr if best_corr > -np.inf else 0.0)
            )
            points_out[label] = {
                "T": T,
                "currentTime": None,
                "true": None,
                "diff": None,
                "diffAdj": None,
                "corr": round(corr_out, 4),
                "chunksKept": kept_count,
                "chunksTotal": total_chunks,
                "spread": 0.0 if kept_count == 1 else None,
                "status": "unclear",
                "reason": f"too_few_chunks ({kept_count}/{total_chunks})",
            }
            continue

        kept_cts = [k[0] for k in kept]
        kept_trues = [k[1] for k in kept]
        kept_diffs = [k[2] for k in kept]
        kept_corrs = [k[3] for k in kept]
        diff = float(np.median(kept_diffs))
        corr = float(np.median(kept_corrs))
        ct = float(np.median(kept_cts))
        true_pos = float(np.median(kept_trues))
        spread = float(max(kept_diffs) - min(kept_diffs))

        points_out[label] = {
            "T": T,
            "currentTime": round(ct, 4),
            "true": round(true_pos, 4),
            "diff": round(diff, 4),
            "diffAdj": None,
            "corr": round(corr, 4),
            "chunksKept": kept_count,
            "chunksTotal": total_chunks,
            "spread": round(spread, 4),
            "status": "unclear" if corr < CORR_MIN else "ok",
        }

    return key, engine, points_out


def main() -> None:
    ap = argparse.ArgumentParser(description="Analyse seek-accuracy captures.")
    ap.add_argument("--in", dest="in_dir", required=True, help="Capture folder from run.mjs")
    ap.add_argument("--mp3", default=".qa-cache/mp3", help="Directory containing <key>.mp3")
    ap.add_argument("--out", default="", help="Output results.json path")
    ap.add_argument("--procs", type=int, default=6, help="Multiprocessing workers (default: 6)")
    args = ap.parse_args()

    in_dir = Path(args.in_dir)
    points_dir = in_dir / "points"
    if not points_dir.exists():
        print(f"points directory not found: {points_dir}", file=sys.stderr)
        sys.exit(1)

    grouped: dict[str, list[str]] = defaultdict(list)
    for p in sorted(points_dir.glob("*.bin")):
        name = p.name[:-4]
        if "__" not in name:
            continue
        key, _ = name.rsplit("__", 1)
        grouped[key].append(str(p))

    if not grouped:
        print(f"no .bin captures found in {points_dir}", file=sys.stderr)
        sys.exit(1)

    tasks = [(key, paths, args.mp3) for key, paths in sorted(grouped.items())]
    procs = max(1, min(args.procs, len(tasks)))
    with mp.Pool(processes=procs) as pool:
        rows = pool.map(analyse_key, tasks)

    results: dict[str, dict[str, dict]] = {}
    engine = ""
    baseline_diffs: list[float] = []

    for key, eng, pts in rows:
        engine = engine or eng
        results[key] = pts
        base_pt = pts.get("0")
        if base_pt and base_pt["diff"] is not None and (base_pt["corr"] or 0.0) >= CORR_MIN:
            baseline_diffs.append(base_pt["diff"])

    baseline = float(np.median(baseline_diffs)) if baseline_diffs else 0.0

    reciter_counts: dict[str, dict[str, int]] = defaultdict(
        lambda: {"total": 0, "ok": 0, "bad": 0, "unclear": 0}
    )
    bad_keys: list[tuple[float, str, list[tuple[str, dict]]]] = []
    unclear_points: list[tuple[str, str, dict]] = []

    for key, pts in sorted(results.items()):
        reciter, _ = split_key(key)
        rc = reciter_counts[reciter]
        rc["total"] += 1
        key_bad: list[tuple[str, dict]] = []
        key_unclear = False

        for label, pt in pts.items():
            if pt["diff"] is not None:
                pt["diffAdj"] = round(pt["diff"] - baseline, 4)
            corr = pt["corr"]
            if corr is None or corr < CORR_MIN or pt["diffAdj"] is None:
                pt["status"] = "unclear"
                key_unclear = True
                unclear_points.append((key, label, pt))
            elif abs(pt["diffAdj"]) > BAD_DIFF:
                pt["status"] = "bad"
                key_bad.append((label, pt))
            else:
                pt["status"] = "ok"

        if key_bad:
            rc["bad"] += 1
            worst = max(abs(pt["diffAdj"]) for _, pt in key_bad)
            bad_keys.append((worst, key, key_bad))
        elif key_unclear:
            rc["unclear"] += 1
        else:
            rc["ok"] += 1

    bad_keys.sort(key=lambda item: (-item[0], item[1]))

    out_path = Path(args.out) if args.out else (in_dir / "results.json")
    out_data = {
        "engine": engine,
        "baseline": round(baseline, 4),
        "baselineCount": len(baseline_diffs),
        "totalKeys": len(results),
        "countsPerReciter": dict(sorted(reciter_counts.items())),
        "badKeyCount": len(bad_keys),
        "unclearPointCount": len(unclear_points),
        "results": results,
    }
    out_path.write_text(json.dumps(out_data, indent=2), encoding="utf-8")

    print(f"engine={engine} keys={len(results)} baseline={baseline:+.4f}s (n={len(baseline_diffs)})")
    print(f"wrote {out_path}")
    print("\nCounts per reciter:")
    for reciter, rc in sorted(reciter_counts.items()):
        print(f"  {reciter}: total={rc['total']} ok={rc['ok']} bad={rc['bad']} unclear={rc['unclear']}")

    print(f"\nKeys with |diffAdj| > {BAD_DIFF} ({len(bad_keys)}):")
    for worst, key, pts in bad_keys:
        details = ", ".join(
            f"{lbl}(T={pt['T']}, ct={pt['currentTime']}, true={pt['true']}, diff={pt['diff']:+.3f}, adj={pt['diffAdj']:+.3f}, corr={pt['corr']:.3f}, chunks={pt['chunksKept']}/{pt['chunksTotal']}, spread={pt['spread']})"
            for lbl, pt in pts
        )
        print(f"  {key} worst={worst:.3f}s: {details}")

    print(f"\nUnclear points ({len(unclear_points)}):")
    for key, label, pt in unclear_points:
        reason = pt.get("reason", f"corr<{CORR_MIN}")
        print(f"  {key}[{label}] T={pt['T']} corr={pt['corr']} chunks={pt['chunksKept']}/{pt['chunksTotal']} spread={pt['spread']} reason={reason}")


if __name__ == "__main__":
    main()
