const L=require('./lib');const fs=require('fs');
const lang=process.argv[2]||'en';const only=process.argv[3];
const TA={"Not now":"இப்போது வேண்டாம்","Allow location":"இருப்பிடத்தை அனுமதி","Skip":"தவிர்","Begin":"தொடங்கு","Settings":"அமைப்புகள்","Search the Quran":"குர்ஆனைத் தேடுக","Juz":"ஜுஸ்உ","Surah":"சூரா","Show translation":"மொழிபெயர்ப்பைக் காட்டு","Read the meaning aloud":"பொருளை வாசித்துக் காட்டு","Search languages":"மொழிகளைத் தேடு","Word Sync":"சொல் ஒத்திசைவு","Audio Only":"ஒலி மட்டும்","Search Reciters":"காரிகளைத் தேடுக","Tajweed colours":"தஜ்வீத் வண்ணங்கள்","Text size":"எழுத்து அளவு","Reminders":"நினைவூட்டல்கள்","Add a reminder":"நினைவூட்டல் சேர்","Share link":"இணைப்பைப் பகிர்","Record video":"வீடியோ பதிவு","Start recording":"பதிவைத் தொடங்கு","Continue reading":"தொடர்ந்து ஓதுக","Bookmark":"புக்மார்க்","Remove bookmark":"புக்மார்க்கை நீக்கு","Add bookmark":"புக்மார்க் சேர்","Update location":"இருப்பிடத்தைப் புதுப்பி","Calculation method":"கணக்கீட்டு முறை","Ayah + meaning":"ஆயத் + பொருள்","Meaning only":"பொருள் மட்டும்","Uthmani":"உஸ்மானி","IndoPak":"இந்தோபாக்","Share":"பகிர்","Reading mode":"வாசிப்பு முறை","Open Content Browser":"சூரா & ஜுஸ்உ பட்டியலைத் திற","Tajweed":"தஜ்வீத்"};
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const R=(en,exact)=>{const a=[en,TA[en]].filter(Boolean).map(esc);return new RegExp(exact?'^('+a.join('|')+')$':'('+a.join('|')+')');};
const OUT=process.cwd()+'/.learn-media/out/'+lang;fs.mkdirSync(OUT,{recursive:true});
const BASE='http://localhost:3091';
const done={'huda-tour-done':'1','huda-install-dismissed':String(Date.now())};
let p;const W=ms=>p.waitForTimeout(ms);
const btn=(en,exact)=>p.getByRole('button',{name:R(en,exact)}).first();
const at=(x,y)=>p.evaluateHandle(([x,y])=>{let el=document.elementFromPoint(x,y);return el.closest('button,a,[role=button]')||el;},[x,y]);
async function hl(target){const h=target.evaluate?target:await target.elementHandle();await h.evaluate(el=>{el.dataset.hl='1';el.style.outline='3px solid #E9C46A';el.style.outlineOffset='3px';el.style.boxShadow='0 0 0 8px rgba(233,196,106,.35)';});}
async function unhl(){await p.evaluate(()=>document.querySelectorAll('[data-hl]').forEach(el=>{el.style.outline='';el.style.outlineOffset='';el.style.boxShadow='';delete el.dataset.hl;}));}
async function shot(id){if(only&&!id.startsWith(only)){await unhl();return;}await W(900);await p.screenshot({path:`${OUT}/${id}.png`});console.log('ok',id);await unhl();}
async function step(id,f){try{await f();}catch(e){console.log('FAIL',id,e.message.split('\n')[0]);}}
// The app's Reading mode button moved from the header into the player row (2026-11): found by data-tour, not a fixed spot.
const TOP={time:[40,36],tr:[175,40],tj:[223,40],rc:[271,40],rm:[317,40],cb:[316,40],acc:[362,40]}; // Settings now sits in the Profile sheet (acc)
async function syncRm(){const b=await p.evaluate(()=>{for(const e of document.querySelectorAll('[data-tour=reading]')){const r=e.getBoundingClientRect();if(r.width&&r.height&&r.y>0)return [r.x+r.width/2,r.y+r.height/2];}return null;});if(b)TOP.rm=b;}

async function session(state,perm,url,f,ua){if(only){const src=f.toString();const ids=[...src.matchAll(/shot\('([^']+)'\)|\['([a-z-]+-\d)'/g)].map(m=>m[1]||m[2]);if(!ids.some(i=>i.startsWith(only)))return;}const o=await L.open(lang,state,ua);p=o.p;if(!perm)await o.c.clearPermissions();await p.goto(BASE+url,{waitUntil:'load',timeout:120000});await W(7000);try{await f();}finally{await o.br.close();}}
const play=async()=>{const b=p.locator('button[aria-label="Play"],button[aria-label="இயக்கு"]');const n=await b.count();for(let i=0;i<n;i++){const bb=await b.nth(i).boundingBox();if(bb&&bb.x>0&&bb.x<390&&bb.y<844){await p.mouse.click(bb.x+bb.width/2,bb.y+bb.height/2);break;}}await W(5000);};
const tap=async l=>{const b=await l.boundingBox();await p.mouse.click(b.x+b.width/2,b.y+b.height/2);};
const sw=i=>p.getByRole('switch').nth(i);
const row=l=>l.evaluateHandle(el=>el.parentElement);
const close=async()=>{await p.keyboard.press('Escape');await W(900);};
(async()=>{
// A: onboarding
await session({},false,'/web-quran',async()=>{
 await step('gs-1',async()=>{await hl(btn('Allow location'));await shot('getting-started-1');});
 await step('gs-2',async()=>{await btn('Not now').click();await W(4500);await shot('getting-started-2');});
 await step('gs-3',async()=>{await p.getByRole('button',{name:/Got it/}).first().click();await W(3000);await shot('getting-started-3');});
 await step('gs-4',async()=>{await tap(p.getByText(R('Skip',true)).first());await W(5000);if(!(await p.getByLabel(R('Search the Quran')).first().isVisible().catch(()=>false))){await (await at(...TOP.cb)).click();await W(2000);}await shot('getting-started-4');});
});
// B: no location
await session(done,false,'/web-quran',async()=>{
 await step('pt-1',async()=>{await hl(await at(...TOP.time));await shot('prayer-times-1');});
});
// C: main
await session(done,true,'/surah/2/255',async()=>{
 await play();
 for(const [id,k] of [['find-a-surah-1','cb'],['change-reciter-1','rc'],['meaning-language-1','tr'],['meaning-audio-1','tr'],['tajweed-colours-1','tj'],['reading-mode-1','rm']])
  await step(id,async()=>{if(k==='rm')await syncRm();await hl(await at(...TOP[k]));await shot(id);});
 await step('fs-4',async()=>{await shot('find-a-surah-4');});
 await step('bm-1',async()=>{await hl(btn('Add bookmark'));await shot('bookmarks-1');});
 await step('rs-1',async()=>{await hl(btn('Share',true));await shot('record-share-1');});
 await step('bm-4',async()=>{await btn('Add bookmark').click();await W(800);await hl(btn('Remove bookmark'));await shot('bookmarks-4');});
 await step('fs-2',async()=>{await (await at(...TOP.cb)).click();await W(1500);const t=p.getByRole('button',{name:R('Juz',true)}).first();await hl(await t.evaluateHandle(el=>el.parentElement));await shot('find-a-surah-2');});
 await step('fs-3',async()=>{const i=p.getByLabel(R('Search the Quran')).first();await i.click();await p.keyboard.type('2:255',{delay:60});await W(2000);await shot('find-a-surah-3');});
 await close();
 await step('cr-2',async()=>{await (await at(...TOP.rc)).click();await W(1500);const t=btn('Word Sync');await hl(await t.evaluateHandle(el=>el.parentElement));await shot('change-reciter-2');});
 await step('cr-3',async()=>{await p.getByPlaceholder(R('Search Reciters')).first().click();await p.keyboard.type('Minsh',{delay:60});await W(1500);await shot('change-reciter-3');});
 await close();
 await step('ml-2',async()=>{await (await at(...TOP.tr)).click();await W(1500);await sw(0).click();await W(1200);const s=p.getByPlaceholder(R('Search languages')).first();await s.click();await p.keyboard.type(lang==='ta'?'தமிழ்':'Tamil',{delay:60});await W(1500);await hl(s);await shot('meaning-language-2');});
 await step('ml-3',async()=>{await tap(p.getByText(/Jan Trust/).first());await W(1500);if(!(await sw(0).isVisible().catch(()=>false))){await (await at(...TOP.tr)).click();await W(1500);}await hl(await p.getByText(/Jan Trust/).first().evaluateHandle(el=>el.closest('button,[role=button],li')||el.parentElement));await shot('meaning-language-3');});
 await close();
 await step('ma-2',async()=>{await (await at(...TOP.tr)).click();await W(1500);await sw(1).click();await W(1200);await hl(await row(sw(1)));await shot('meaning-audio-2');});
 await step('ma-3',async()=>{await hl(await row(p.getByRole('radio').nth(0)));await shot('meaning-audio-3');});
 await step('ml-4',async()=>{await hl(await row(sw(0)));await shot('meaning-language-4');});
 await close();
 await step('tj-2',async()=>{await (await at(...TOP.tj)).click();await W(1500);await hl(await row(sw(0)));await shot('tajweed-colours-2');});
 await step('tj-3',async()=>{await hl(await row(p.getByRole('radio').nth(0)));await shot('tajweed-colours-3');});
 await close();
 await step('pt-2',async()=>{await (await at(...TOP.time)).click();await W(1800);await hl(btn('Update location'));await shot('prayer-times-2');});
 await step('pt-3',async()=>{const t=p.getByText(R('Calculation method')).first();await t.scrollIntoViewIfNeeded();await W(600);await hl(await t.evaluateHandle(el=>el.closest('section,div')));await shot('prayer-times-3');});
 await close();
 await step('rm-4',async()=>{await (await at(...TOP.acc)).click();await W(1200);await btn('Settings',true).click();await W(1200);await btn('Text size').click();await W(1500);await shot('reading-mode-4');});
 await p.keyboard.press('Escape');await W(600);
 await close();await close();
 await step('rs-2',async()=>{await btn('Share',true).click();await W(1500);await hl(await btn('Share link').evaluateHandle(el=>el.parentElement));await shot('record-share-2');});
 await step('rs-3',async()=>{await btn('Record video').click();await W(2500);await hl(btn('Start recording'));await shot('record-share-3');});
 await step('rs-4',async()=>{await unhl();await btn('Start recording').click();await W(5000);await shot('record-share-4');});
 await step('rs-5',async()=>{const st=p.getByRole('button',{name:/Stop|நிறுத்து/}).first();await st.click();await W(5000);await shot('record-share-5');});
});
// E: reminders (Android, so notifications are allowed)
await session(done,true,'/surah/2/255',async()=>{
 await step('pt-4',async()=>{   const s=btn('Settings',true);if(await s.isVisible().catch(()=>false)){await s.click();await W(1000);} else {await (await at(...TOP.acc)).click();await W(1200);await btn('Settings',true).click();await W(1000);}
   await btn('Reminders').click();await W(1500);await hl(btn('Add a reminder'));await shot('prayer-times-4');});
},'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36');
// F: continue reading (no bookmark, last read 2:255, open Ya-Sin)
await session({...done,'huda:last-read':JSON.stringify({surah:2,ayah:255,at:Date.now()})},true,'/surah/36/1',async()=>{
 await syncRm();await (await at(...TOP.rm)).click();await W(3500);
 await step('rm-5',async()=>{await hl(await p.getByText(R('Continue reading')).first().evaluateHandle(el=>el.closest('button,[role=button]')||el.parentElement));await shot('reading-mode-5');});
});
// D: home with bookmark (pill) + reading mode
await session(done,true,'/surah/2/255',async()=>{
 await btn('Add bookmark').click();await W(800);
 await p.goto(BASE+'/web-quran',{waitUntil:'load'});await W(7000);
 await step('bm-3',async()=>{await hl(p.getByRole('button',{name:R('Bookmark')}).first());await shot('bookmarks-3');});
 await p.goto(BASE+'/surah/2/255',{waitUntil:'load'});await W(7000);
 await syncRm();await (await at(...TOP.rm)).click();await W(3000);
 await step('rm-2',async()=>{await hl(p.getByRole('button',{name:/^(Page|பக்கம்) \d+/}).last());await shot('reading-mode-2');});
 await step('bm-2',async()=>{await hl(btn('Remove bookmark'));await shot('bookmarks-2');});
 await step('rm-3',async()=>{await play();await W(3000);await shot('reading-mode-3');});
});
})();
