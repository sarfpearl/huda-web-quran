# Step: make 480p phone copies of all background video clips (local Mac only)

Everything stays on this Mac. Do NOT upload to R2, do NOT change app code (`src/`), do NOT commit, push or deploy,
do NOT delete or modify any source file. Only create new files under `media-staging/`.

## Input
`/Users/pearl-9744/Claude/Projects/HuDa-Web/huda-media/3-working/videos-480-src/manifest.tsv`
— 902 lines, tab-separated: `<absolute source mp4>` `<absolute output mp4>` `<source bytes>`.
Outputs are under `media-staging/videos-480/…` in this repo (5 Al-Fatihah outputs already exist: skip them, do not re-encode).

## What to write
One Node script `media-staging/make-480.mjs` (Node 22, no packages) that, for each manifest line, sequentially (ONE ffmpeg at a time):
1. Skips the line if the output exists and ffprobe says it is a valid video whose duration is within 0.1 s of the source (resumable).
2. Creates the output folder, encodes to `<output>.part.mp4`, then renames to the output on success. Exact command (same as Al-Fatihah):
   `nice -n 15 ffmpeg -nostdin -v error -y -i <src> -an -vf scale=854:480 -c:v libx264 -crf 30 -preset medium -pix_fmt yuv420p -movflags +faststart <out>`
   Exception: when the source is not 16:9 (width/height differs from 16/9 by more than 1%), use `-vf scale=854:-2` so the picture is not stretched.
3. After each encode checks with ffprobe: h264, width 854, yuv420p, same frame rate as source, |duration − source duration| ≤ 0.1 s, no audio stream. A failed check = FAIL for that clip (keep going with the next).
4. Writes `media-staging/videos-480-report.json` (per clip: src, out, srcBytes, outBytes, srcDur, outDur, w, h, fps, status, error) and
   `media-staging/videos-480-report.md` whose FIRST line is `RESULT: PASS|FAIL n/902 …` with total source GB, total 480p GB and % saved, then a per-folder table and the list of any failures or exceptions (e.g. the non-16:9 clip).
Use `child_process.spawnSync` with argument arrays (no shell strings).

## Run it
`node media-staging/make-480.mjs` (about 126 minutes of video in total; expected run time roughly 10–25 minutes). If it stops, run it again: it resumes.

## Done means
902/902 outputs exist and pass the checks, the two report files are written, no file outside `media-staging/` was created or changed.
In your final answer state: counts, total sizes, anything that failed or was skipped, and anything you did not check.
