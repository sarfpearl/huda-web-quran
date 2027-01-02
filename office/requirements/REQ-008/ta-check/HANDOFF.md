# தமிழ் (Jan Trust) பிழை சரிபார்ப்பு — நிலை (2027-01-01)
- Step 1, 2 முடிந்தது: review.html. Owner "முடிவுகளை copy பண்ணு" text அனுப்பினதும் step 3.
- Step 3: worktree `.claude/worktrees/ta-proofread` (branch fix/ta-proofread). 2:140, 11:84 சேர்த்தாச்சு (commit இல்ல).
- Apply: apply.py (ஒரு ஆயத்துக்கு ஒரு fix மட்டும் கையாளும்; பல fix / word count மாற்றம் இருந்தா நீட்டணும்).
- பிறகு: tests → computer listening → புது audio-க்கு முன் எண்ணிக்கை + ₹ சொல்லி OK → revisions bump → PR → R2 → live check → docs/Tester-Issue-List.md #5.
- 2:140-க்கு புது clip வேணும் (audio தப்பா படிக்குது). முடிந்ததும் மற்ற மொழிகள் பற்றி கேட்கணும்.

## நிலை 2027-01-01
- "உறுதியான" திருத்தங்கள் (2:140, 11:84 உட்பட 663 ஆயத்) worktree `.claude/worktrees/ta-proofread` (branch fix/ta-proofread)-ல file-கள்ல உள்ளன. commit/push/live ஆகல. typecheck, node --test 295, translations ta, timings ta எல்லாம் pass.
- Audio சோதனை: listen.py → listen.json; audio-groups.json: wrong 133, suspect +119, unclear +188 ஆயத். செலவு (Batch, GST): ₹38 / ₹78 / ₹137.
- Owner OK-க்கு காத்திருக்கு: எத்தனை clip புதுசா எடுக்கணும். அதுக்கு முன் Gemini கூப்பிடக்கூடாது; live-க்கு முன் owner கேட்கணும்; meaningAudioRevisions.json bump.
- "சந்தேகம்" / "அர்த்தம் மாறுது" group-கள் மாத்தல. Issue #5 (docs/Tester-Issue-List.md) கடைசியில update.
- 2027-01-01: 252 புது clip `huda-media/3-working/ta-proofread-audio` (staging; மத்த ஃபைல் காலி placeholder — live copy-க்கு copy பண்ணும்போது size>0 மட்டும்). verify.py/verify2.py பார்த்தாச்சு, retake இல்ல. Owner கேட்க: listen-check.html (10), listen-all.html. 36:33, 36:54 பழைய clip "அன்றியம்/ஏதம்" — புது clip-க்கு owner OK கேட்கணும்.

## 2027-01-01: live
- PR 369 merged; 254 Cruz clips + data uploaded to R2. Old clips: huda-media/3-working/ta-proofread-audio/old-backup/.
- Reading pages showed old text (Vercel data cache, force-cache in src/lib/dataFile.ts); fixed with `vercel cache purge`; all 87 changed Surah pages rechecked. Permanent code fix still open.
- Open: doubt / meaning-change groups (owner), 8 ayahs with missing text (printed book), other languages.
- Not checked: highlight sync by playing in the live app.
- 2027-01-02: permanent cache fix live (PR 372, DATA_VERSION). On the next text fix, check the reading pages change without a manual purge.
