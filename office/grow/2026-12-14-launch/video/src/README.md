# HuDa intro video: source
Built 2026-12-19 from real app screens (localhost, clean browser profile, sample data) + the app's own Shuraim recitation and cruz meaning clips. Cost 0.
- `rec/rec.mjs`, `rec/takes.mjs`, `rec/ui.mjs`: record each scene from the running app (Playwright, CDP screencast at 937x1478, audio-element log). Needs a local `next dev -p 3111` of origin/main. Takes (~850 MB) are not kept; re-record about 15 min.
- `build.py <ta|en>`: picks scene windows from the take logs, resamples the screencast to 30 fps (corrects the 0.32 s screencast lag), cuts the Shuraim ayah / cruz meaning chunks, adds soft taps, loudnorm to -14 LUFS.
- `make_page.py` + `page.html`: HyperFrames-style page for the barakahraaz engine (captions, card, end card). `render.sh`: engine capture + ffmpeg encode.
- `check_audio.py`: ayah/edge/gap checks on the clips used. `audio/`, `data/`: the app's existing clips and word timings used.
- Fonts: Tamil ATM 032 Bold (Bharathi Puthakalayam, CC attribution), Poppins. Logo: public/Huda_Logo_Master.png resized (assets/logo-480.png).

## Fix pass 2026-12-19 (v2)
Previous export kept in `export/v1/`.
- Scene 6: now shows the Tajweed panel, then a real tap on IndoPak (panel switches to the IndoPak stop-mark legend). Settings text size not reachable without the sign-in sheet, so skipped; caption unchanged ("Read the way you know").
- Scene 9: real "Prayer times" sheet with the fixed example place Makkah (preset `huda-place`, no permission dialog, no personal location). Caption reworded to "Prayer times for your place" because no reminders screen is shown.
- Scene 5 (both languages): list is held at its top while the sheet opens, so no reciter row slides under the search box.
- Re-recorded takes: ta/en reciters, style, daily (en install and daily once more for a clean pacing check). Re-rendered both languages.
