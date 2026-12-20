One step: rewrite the plan part of build.py (functions `runs()`, `CAP`, scene ids, `main()` details as needed), then run `python3 build.py`. Fix errors and re-run, at most 5 runs. Do not run anything else. If a command is denied, skip it and report. Do not edit the take scripts.

Takes (all in ../work/takes/, times are seconds from the take start t0; I verified them):
- `v4-main` (Al-Fatiha, English UI then Tamil), 69.7 s. Marks: s1_istiadhah 0.76, s1_11 7.52, s1_12 10.53, s2_13 14.05, s3_close 22.93, s3_14play 24.44, s3_14end 27.37, s4_open 30.01, s4_15play 36.87, s4_en5 41.83, s4_en5end 45.77, s4_hold 48.27, s5_open 48.29, s5_pickTa 52.87, s5_15play 56.23, s5_ta5 61.19, s5_ta5end 67.14, s5_hold 69.74. Audio in the log: Isti'adhah prelude 0.7-7.5 (ct 0-6.55); Shuraim 001.mp3: 7.5-16.7 (ct 0-9.01, that is Bismillah 1:1, 1:2, 1:3), 24.5-27.4 (ct 9.26-11.93, 1:4), 36.9-41.8 (ct 12.22-16.86, 1:5), 56.3-61.1 (ct 12.25-16.87, 1:5 again); cruz en 1:5 at 41.8-45.7; cruz ta 1:5 at 61.2-67.1. A 0.3 s `cruz/en/001004` blip at 36.56-36.88 is only in the take log: never put it in the audio (the mix is built from clip files, keep it that way). Because 1:5 occurs twice, `wall_of_ct` must be told which run to use (give it a minimum take time).
- `v4-script` marks: s6_start 7.46, s6_open 7.55, s6_indo 10.09, s6_end 13.29.
- `v4-reciters` marks: s7_start 3.31, s7_open 3.37, s7_settled 4.95, s7_end 8.15.
- `v4-reading` marks: s8_start 2.50, s8_open 2.60, s8_scrollStart 4.91, s8_scrollEnd 13.77, s8_end 16.97.

Scene windows (cut the screen frames from these take windows, in this order): 
1: main [s1_istiadhah-0.35, s2_13]; 2: main [s2_13, s3_close]; 3: main [s3_close, s4_open]; 4: main [s4_open, s4_hold]; 5: main [s5_open, s5_hold]; 6: script [s6_start-0.2, s6_end]; 7: reciters [s7_start-0.2, s7_end]; 8: reading [s8_start-0.2, s8_end]; 9: end card (4 s, no take).
Audio: only these chunks, placed by the real heard time: Isti'adhah prelude + Shuraim 1:1-1:2 (scene 1); Shuraim 1:3 (scene 2); Shuraim 1:4 (scene 3); Shuraim 1:5 (36.9 run) + cruz en 1:5 (scene 4); Shuraim 1:5 (56.3 run) + cruz ta 1:5 (scene 5). Scenes 6, 7, 8 have NO recitation and no meaning voice: soft taps only (the takes have Shuraim playing there; do not use it). Keep: no clip cut inside (start/end of each chunk at the clip's own edges with the existing small fades), -14 LUFS, recitation layer removable with HUDA_RECITATION=0.
Captions (CAP): the 9 scenes of ../storyboard.md, each scene has an English line and a Tamil line (exactly the storyboard text), at most 5 words per line.
Keep WORK default = the absolute folder /Users/pearl-9744/Claude/Projects/HuDa-Web/huda-web-quran/office/grow/2026-12-14-launch/video/work (no old /private/tmp path left).

ANSWER (max 12 lines): the printed scene timeline (id, start, end, seconds), total length, audio chunk list, errors fixed, anything you could not do.
