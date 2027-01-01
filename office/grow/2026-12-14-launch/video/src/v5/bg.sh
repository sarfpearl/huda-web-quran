#!/bin/bash
# nature background for v5: the app's own Al-Fatihah scene clips, 9:16 crop, crossfaded, 55 s, jpg frames at 30 fps
set -e
D=/Users/pearl-9744/Claude/Projects/HuDa-Web/huda-media/1-live-copy/media-work/encoded/videos/surah/001-al-fatihah
OUT="$(cd "$(dirname "$0")/../../work-v5/comp" && pwd)/bg"; mkdir -p "$OUT"
F=(01-bismillah-and-praise 02-the-most-merciful 03-master-of-the-day-of-judgment 04-you-alone-we-worship 05-the-straight-path 07-devotion-in-the-valley 08-the-straight-path-trail 06-praise-and-mercy)
IN=(); FC=""; i=0
for f in "${F[@]}"; do IN+=(-i "$D/$f.mp4"); FC+="[$i:v]fps=30,scale=-2:1280,crop=720:1280,setsar=1,format=yuv420p[v$i];"; i=$((i+1)); done
prev="v0"; off=7.5
for k in 1 2 3 4 5 6 7; do FC+="[$prev][v$k]xfade=transition=fade:duration=0.5:offset=$off[x$k];"; prev="x$k"; off=$(echo "$off+7.5" | bc); done
nice -n 15 ffmpeg -v error -y "${IN[@]}" -filter_complex "${FC}[$prev]trim=0:55,setpts=PTS-STARTPTS[o]" -map "[o]" -q:v 3 "$OUT/%04d.jpg"
ls "$OUT" | wc -l
