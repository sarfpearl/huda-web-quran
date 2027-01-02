# Meaning audio check, all 6,236 ayahs (2026-12-13)

Owner asked: do Tamil, English, Hindi, Urdu, Indonesian and Bengali carry the same meaning for every ayah?

## How
1. Coverage: text + live audio file for every ayah in all 6 languages (incl. Isti'adhah): all present.
2. Meaning across languages: LaBSE (Google, free, local) embeddings of all 6 × 6,236 texts; each ayah compared with the same ayah and its neighbours in English and Tamil.
3. Voice vs screen text (hi/ur/id/bn): Whisper large-v3 transcripts (kept take; ~600 fresh, ~150 re-done in 10 s pieces) compared by meaning (LaBSE) and by sound (letter skeleton).
4. Live server files = local files (252-file sample, sizes identical).

## Results
- hi, ur, id, bn line up ayah by ayah with BOTH English and Tamil: 0 shifted ayahs (the 4 neighbour hits — id 69:50, bn 56:29, 56:88, 77:4 — read by hand: translator wording, same ayah).
- Voice = text: all clips except 4 that the machine could not confirm: hi 80:39 (heard only "प्रसन्न होंगे", 1.6 s), bn 6:53 and 34:45 (middle sentence not heard), bn 11:52 (Whisper loops "আপনা"; length normal). Need a human listen or a re-make.
- Ur/id muqatta'at (Ta-Sin-Mim…) flagged by length only: letters spoken, expected.
- **Tamil bug (already live before this work):** Surah 26, ayahs 126–205 (80 ayahs) are one ayah ahead. Tamil text for 26:126 ("So fear Allah and obey me") is missing; 26:205 and 26:206 are the same text. The error is in the source itself (alquran.cloud and Quran.com Jan Trust 26:126). Tamil meaning audio was made from this text, so it has the same shift.

## Fix proposed for Tamil (needs owner OK: changes files on R2)
- Text: 26:126 = "ஆகவே, அல்லாஹ்வுக்கு அஞ்சுங்கள்; எனக்கும் வழிபடுங்கள்." (Jan Trust wording of the same refrain, 26:108/110); 26:127–205 = old 126–204; 26:206 unchanged.
- Audio (cruz/ta and lora/ta): 026127–026205 = old 026126–026204; 026126 = the 26:108 refrain clip (same sentence) or one new clip (a few paise).
- Tamil meaning word timings for Surah 26: same shift.

Data and scripts: scratchpad mcheck (texts.json, emb.npz, result.json, final.json, chunked.jsonl).

## Fixed (owner OK, 2026-12-13)
- Owner said fix now. Quran.com check: Jan Trust (50) has the same skip; Omar Sharif (229) and Abdul Hameed Baqavi (133) have 26:126 right.
- Text, cruz/lora ta timings and lengths moved; 26:126 = 26:144 refrain sentence and clip. 160 clips replaced on R2 (checked byte-for-byte); backup in huda-media/3-working/ta26-shift-backup-2026-12-13. Changed URLs carry ?r=2. PR #327.
