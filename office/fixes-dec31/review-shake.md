# Review — அர்த்தம் ஆடும் பிரச்சனை (CenterVerseDisplay.tsx)

**Verdict: APPROVED** (Blocker இல்லை, Major இல்லை)

Code படித்து மட்டும் பார்த்தது. build, tsc, phone-ல் ஓட்டிப் பார்ப்பது இந்த review-ல் செய்யவில்லை. இதற்கு automated test எதுவும் சேர்க்கப்படவில்லை.

## சரி என்று பார்த்தவை
- **முடிவில்லா loop நின்றது:** மூன்று margin இடங்களிலும் browser வைத்த மதிப்பு திரும்பப் படிக்கப்படுகிறது; settle fit-ல் "மாறியது" என்று வராது.
- **pendingReset மிச்சமாகாது:** held நிலையில் layout effect fit-ஐ கூப்பிடாது, ஆனால் `document.fonts.ready` / ResizeObserver-ன் முதல் fit உடனே அதை பயன்படுத்திவிடும். பிறகு வரும் pause / மீண்டும் ஓதுதல் fit இடத்தை மாற்றாது. மற்ற deps மாறினால் reset false. Greeting மறைத்திருக்கும்போது effect, `lastFitRef` எழுதும் முன்பே return ஆகிறது; stage வந்ததும் சரியாக reset ஆகும்.
- **scroll restore + ஓடும் followScroll:** fit ஒரே frame-க்குள் முடிகிறது, scrollTop பழைய `f.set`-க்கே திரும்புகிறது. புது max குறைவாக இருந்தால் `f.pos` அதோடு நகரும். மோதல் இல்லை.
- **பின்னால் seek, அதே ayah repeat:** target குறைகிறது, மேலே திரும்புகிறது.
- **word timing இல்லாத மொழிகள்:** அளவு முழு text block-ல் எடுப்பதால் வேலை செய்யும்.

## Minor
1. **அர்த்தம் வாசித்து முடிந்ததும் நீளமான ayah மேலே குதிக்கும்** — line 873 (reset: 795-799). *முன்பே இருந்தது; brief-ன் விதி 2-ம் இதையே சொல்கிறது.*
   - எப்போது: meaning audio on, pane scroll ஆகும் ayah, play ஓடுகிறது. `meaningSpeaking` true → false ஆனதும் held நிலையில் முதல் fit இரண்டு pane-ஐயும் 0-க்கு கொண்டு போகும்; அடுத்த ayah வரும் முன் கடைசி வரியிலிருந்து முதல் வரிக்கு ஒரு குதிப்பு.
   - Fix: held ஆகும்போது reset வேண்டாம். `leavingMeaning && isPlayingRef.current` கிளையில் `pendingReset = false;`.
2. **Glide நடுவில் வரி உயரம் தவறாக அளக்கப்படும்** — line 1059-1065.
   - எப்போது: அர்த்தம் வாசித்தபின் அதே நீளமான ayah-ன் பின்பகுதி Arabic வார்த்தையை தட்டினால், 520 ms glide-ல் scale இன்னும் 1 → 0.8 போய்க்கொண்டிருக்கும். target 25% வரை அதிகமாகி, அடுத்த வார்த்தையில் திரும்பி வரும்: ஒரு முறை முன்னும் பின்னும்.
   - Fix: `currentLine`-ஐ மட்டும் முன்பே கணக்கிட்டு, வரி உயரத்தை followScroll callback-க்குள் எடுக்கவும்.
3. **Side by side: வரி "இரண்டாவது" இடத்தில் நிற்காது** — line 1064.
   - எப்போது: desktop, meaning audio on, scroll ஆகும் நீளமான ayah. "left/right center" scale(0.8)-ஆல் text மேலே அதன் உயரத்தில் 10% வெற்றிடம் விடும்; target அதை சேர்க்கவில்லை. வரி கீழே தெரியும், ஆனால் pane-க்குள்தான் இருக்கும்; ஆட்டம் இல்லை.
   - Fix: target > 0 என்றால் text மேல் விளிம்பின் offset-ஐ சேர்க்கவும் (rect top - pane top + scrollTop - paddingTop).

## இந்த மாற்றத்துக்கு வெளியே (முன்பே இருந்தது)
- **கையால் scroll செய்தால் நிற்கும் விதி முதல் ayah-க்கு பிறகு வேலை செய்யாது** — line 996-1014. touch/wheel listener `[]` effect-ல் ஒரே முறை சேர்கிறது; ஆனால் pane ஒவ்வொரு ayah-க்கும் புதிதாக mount ஆகிறது (`key={itemKey}`). அடுத்த வார்த்தையில் pane பயனரின் கையிலிருந்து திரும்ப இழுக்கப்படும்.
  - Fix: deps-ல் `fitKey, showTranslation, showGreeting, Boolean(activeItemForFit)` சேர்க்கவும்.
- `.next-fix/` untracked ஆக உள்ளது; commit-ல் சேர்க்க வேண்டாம்.
