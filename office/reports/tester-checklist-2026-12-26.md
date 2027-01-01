# HuDa test build: tester checklist (26 December 2026)

**Open this link:** http://192.168.1.8:3400/app

Your phone or computer must be on the same Wi-Fi as the Mac. Use only this link: not port 3391 and not the live site.

This is a test copy. Nothing you press here is saved to the real HuDa database. "Live" and views show "–". That is expected.

| | Tester A | Tester B |
|---|---|---|
| Name | | |
| Device and system (example: iPhone 14, iOS 26) | | |
| Browser and version | | |
| Date and time | | |

**How to fill it in:** write PASS, FAIL or SKIP in your column. For a FAIL, add the step number to the notes at the end, with the Surah, ayah, reciter and a screenshot. If you use a second device, make a copy of this page.

Try to cover between you: an iPhone (Safari), an Android phone (Chrome), a Mac (Safari) and a computer (Chrome). Keep the sound on. Use headphones for Part B.

## Part A. Main flows

| No. | Do this | This should happen | A | B |
|---|---|---|---|---|
| 1 | Open the link for the first time. | The home screen opens. A question about location appears. | | |
| 2 | Press **Not now**. | A short guided tour is offered. | | |
| 3 | Follow the tour to the end, or skip it. | The tour closes and the home screen is usable. | | |
| 4 | Press the big **Play** button. | The recitation starts. The Arabic words light up with the voice. | | |
| 5 | Press **Pause**, then **Play** again. | It stops at once, then continues from the same place. | | |
| 6 | Press the search button (magnifier). Choose **Surah 36, Ya-Sin**. | Ya-Sin opens and plays. The picture changes. | | |
| 7 | Open search again. Type `2:255`. Open the result. | Ayat al-Kursi (Surah 2, ayah 255) opens. | | |
| 8 | Open search. Type `mercy`. | Matching results appear. | | |
| 9 | Open search. Go to the Juz list and choose **Juz 30**. | Juz 30 opens and plays. The next ayah follows by itself. | | |
| 10 | Press the arrows beside the ayah number (previous and next ayah). | The text and the voice both move to that ayah. | | |
| 11 | Press the reciter photo. Choose **Sudais**. | The voice changes to Sudais. The Surah stays the same. | | |
| 12 | Press the Translation button. Turn on **Show translation** and choose Tamil or English. | The meaning appears with the Arabic. | | |
| 13 | In the same panel, turn on **Read the meaning aloud**. Play Surah 112. | After each ayah a male voice reads the meaning. Then the next ayah starts. | | |
| 14 | Turn **Read the meaning aloud** off. | Only the recitation plays. | | |
| 15 | Press Tajweed. Turn **Tajweed colours** off, then on. | The colours go away, then come back. The words do not change. | | |
| 16 | Press Tajweed. Choose **IndoPak**, then **Uthmani**. | The writing style changes, then changes back. No boxes or missing letters. | | |
| 17 | Press the book button (Reading mode). Let it play for one minute. Then leave Reading mode. | A page of text opens. The lit word stays in view. You return to the player. | | |
| 18 | Press Share, then **Record video**. Choose Surah 112, ayah 1 to 4. Press **Start recording**. | It records by itself, then shows a preview. | | |
| 19 | Play the preview, then press **Download**. | The video has both picture and sound. The words are lit in time with the voice. The file is saved. | | |
| 20 | Press the person button (Settings). Change the text size, background and app language. | Each change shows at once. | | |
| 21 | Close the tab and open the link again. | Your settings are still there. | | |

## Part B. Fixes in this build

### Arabic words in time with the voice

| No. | Do this | This should happen | A | B |
|---|---|---|---|---|
| 22 | Open http://192.168.1.8:3400/surah/18/75?reciter=shatri and listen. If it has moved on, press previous ayah. | The first word lights when the voice starts it, not before. | | |
| 23 | Play any Surah for one minute with each of these: Sudais, Minshawi, Hussary, Abdul Basit. | Words light with the voice. None is skipped and none goes backwards. | | |
| 24 | Open http://192.168.1.8:3400/surah/44/10?reciter=abdulbaset and listen. | The sound is clean and the words match. | | |
| 25 | With Abdul Basit, open Surah 4, 9 and 16. In each, press next ayah five times. | Each press lands on the start of the right ayah. | | |

### Known bugs

| No. | Do this | This should happen | A | B |
|---|---|---|---|---|
| 26 | Open http://192.168.1.8:3400/surah/10/42?reciter=shatri and listen to ayah 42 and 43. | Words light up in both ayat. | | |
| 27 | Open http://192.168.1.8:3400/surah/1/6?reciter=alafasy and let Al-Fatihah finish. | Al-Baqarah starts by itself after a pause of about one second or less. | | |
| 28 | Turn Wi-Fi off and on quickly while you press Play on a new Surah. | A loading sign shows while there is no sound. It goes away when the sound starts. | | |
| 29 | Phone only. Play a Surah and lock the phone. | The sound continues. The lock screen shows the right Surah and a moving time, not 0:00. | | |
| 30 | Phone only. Keep it locked while Al-Fatihah ends. | Al-Baqarah starts by itself. | | |
| 31 | In Settings, set the app language to Urdu. | Menus are in Urdu and readable. Nothing overlaps. Then change it back. | | |
| 32 | Go to another tab for 20 seconds, then come back. | The sound did not stop. The background video is moving again. | | |

### Safari and big screens

| No. | Do this | This should happen | A | B |
|---|---|---|---|---|
| 33 | Mac Safari only. Open Surah 36 and turn Tajweed colours off. | The Arabic keeps the same Mushaf letter shapes, only without colours. | | |
| 34 | Any Safari. Open the link in a private window. When the location question shows, press **Play** behind it if you can reach it. If not, press **Not now**, then Play. | It plays. The page does not reload again and again. | | |
| 35 | Large monitor or TV only (1800 pixels wide or more). Open Surah 18 full screen. | The Arabic and the meaning are clearly larger than on a laptop. Nothing is cut off. | | |

### Text size with Reduce motion

| No. | Do this | This should happen | A | B |
|---|---|---|---|---|
| 36 | Turn on **Reduce motion** in the device settings (Accessibility). Play Surah 36 for one minute. Then turn it off again. | The text stays one steady size in each ayah. It does not jump between small and big. | | |

### Smoother screens

| No. | Do this | This should happen | A | B |
|---|---|---|---|---|
| 37 | Open and close search five times. | It opens smoothly every time. | | |
| 38 | In search, scroll to the end of the Surah list. | All 114 Surahs are there, with pictures. | | |
| 39 | Phone only. Scroll the Surah list slowly and look at the search box at the top. | Surah names passing behind it do not mix with the search text. | | |
| 40 | Phone only. Press the small buttons at the top and in the player. | Each one works on the first touch. | | |
| 41 | Open http://192.168.1.8:3400/ and visit three pages from its menu. | Each page fades in softly. The menu stays in place. | | |

### Small background videos on phones

| No. | Do this | This should happen | A | B |
|---|---|---|---|---|
| 42 | Phone only. Play Surah 18, then Surah 2, then Juz 30. | A moving background shows. It looks clear enough behind the text. | | |
| 43 | Phone only. Press next ayah quickly ten times, then previous ayah five times. | The background changes without a black flash or a wrong frozen picture. | | |

**Already known, please still note it:** in our own check with the Safari engine, the Juz 30 background stayed still while the sound played. The older code does the same. Write down whether it moves on your real Safari or iPhone.

## Cannot be tested on this link

The link is plain http, so browsers block some features. These are not faults:

- Location, prayer times for your place
- Voice search and anything else that uses the microphone
- Copy link and the phone's own share sheet
- Install to the Home Screen as an offline app, and opening without internet
- Reading reminders and notifications
- Keeping the small videos on the phone after the first play

The real database is disconnected on purpose, so these do not work here:

- Sign in and sync between devices
- Likes, comments, views and the Live number
- Sending feedback. Use the notes below instead.

The command that skips the old meaning voice when uploading has no screen. There is nothing to test for it here.

## Notes

| Step | Device and browser | Surah, ayah, reciter | What happened |
|---|---|---|---|
| | | | |
| | | | |
| | | | |
| | | | |
