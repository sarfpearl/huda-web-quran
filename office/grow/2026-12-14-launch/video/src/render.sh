#!/usr/bin/env bash
# usage: bash render.sh   Renders reel with the engine's capture, then encodes with the mixed audio.
set -euo pipefail
S=${HUDA_WORK:-/private/tmp/claude-502/s/386726186016/scratchpad/vid}
ENG=/Users/pearl-9744/Claude/Projects/HuDa-Web/huda-reels
. $ENG/.engine/env.sh
D=$S/reel; rm -rf $D/frames-out; mkdir -p $D/frames-out
nice -n 10 node $ENG/.engine/scripts/capture.mjs $D frames $D/frames-out
ffmpeg -loglevel error -y -framerate 30 -i $D/frames-out/%05d.jpg -i $D/audio.wav -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart $D/intro-9x16.mp4
echo done $D/intro-9x16.mp4
