# REQ-009: /mobile-app பக்கத்தில் புது app screens

Owner OK: 2027-01-01 ("சரி, தொடங்கு").

## Scope
- Hero: interactive demo. Phone home screen → Huda icon tap → Asr (4:14). Swipe right → Dhuhr → Fajr → Tahajjud (computer-ல் arrow buttons).
- ✓ → "Where did you pray?" → Alhamdulillah. ✗ → Asr: reminder sheet; முடிந்த Fajr/Dhuhr: Qada reminder; Tahajjud: Qada இல்லை.
- கீழே 4 screens: Daily Schedule, Masjid "when to leave", Tasbih (3D heart), Qada reminder.
- Colour. "Prototype, not the final app" note இருக்கும். Quran, account, Qibla காட்டக்கூடாது.

## Success criteria
1. பழைய screens எதுவும் பக்கத்தில் தெரியாது.
2. Phone (375px), tablet, desktop-ல் demo வேலை செய்யும்; horizontal scroll இல்லை.
3. மேலே சொன்ன ஒவ்வொரு பாதையும் tap / keyboard-ல் முடியும்; "Start again" உண்டு.
4. English, Tamil இரண்டிலும் சரி. Console error இல்லை. `npm run build` pass.

## Steps
UX: owner review செய்த design-ஐயே பயன்படுத்துகிறோம்; design check ஓடும் app-ல். Architecture, backend: தேவையில்லை.

## Change 2027-01-01 (owner): the hero is a video, not a prototype
This replaces every hero acceptance criterion above about tapping the interactive prototype.
- The hero shows a silent walkthrough video (home screen → app icon → Asr, Dhuhr, Fajr, Tahajjud cards → set the time → leave-time sheet → Masjid done → Maghrib alarm → Tasbih → Prayers → home). No Quran page.
- It plays by itself, loops, and has one pause/play button. It does not autoplay under reduced motion, and a visitor's pause is kept.
- Video and poster come from R2 (`videos/app-demo/v1/`). The prototype note stays under it.
- The four lower screens are unchanged.
