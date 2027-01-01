const { chromium } = (()=>{try{return require('playwright-core')}catch{return require('playwright')}})();const fs=require('fs');const {execFileSync}=require('child_process');
const lang=process.argv[2]||'en', only=process.argv[3];
const BASE='http://localhost:3091';const OUT=process.cwd()+'/.learn-media/clips/'+lang;fs.mkdirSync(OUT,{recursive:true});
const DST=process.env.DST;
let p,frames,fdir,fi,LP=null;const setLp=async v=>{LP=v;await p.evaluate(on=>{const f=document.getElementById('__f');if(f)f.style.opacity=on?'0':'1';},!!v);};const posters=[];
async function ctx(state,url,ua,mobile,noGeo){const br=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--autoplay-policy=no-user-gesture-required']});
 const c=await br.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,geolocation:{latitude:21.4225,longitude:39.8262},permissions:['geolocation'],timezoneId:'Asia/Riyadh',...(ua?{userAgent:ua}:{}),...(mobile?{isMobile:true,hasTouch:true}:{})});if(noGeo)await c.clearPermissions();
 await c.addInitScript(([l,s])=>{try{if(!sessionStorage.getItem('__i')){sessionStorage.setItem('__i','1');localStorage.setItem('huda-ui-lang',l);for(const k in s)localStorage.setItem(k,s[k]);}}catch{}},[lang,state]);
 await c.addInitScript(()=>{const add=()=>{const st=document.createElement('style');st.textContent='nextjs-portal{display:none!important}';document.documentElement.append(st);};if(document.documentElement)add();else document.addEventListener('DOMContentLoaded',add);});
 p=await c.newPage();if(url){await p.goto(BASE+url,{waitUntil:'load',timeout:120000});await p.waitForTimeout(7000);}return br;}
// The app's Reading mode button moved from the header into the player row (2026-11): found by data-tour, not a fixed spot.
const TOP={time:[40,36],tr:[175,40],tj:[223,40],rc:[271,40],rm:[317,40],cb:[316,40]};
async function syncRm(){const b=await p.evaluate(()=>{for(const e of document.querySelectorAll('[data-tour=reading]')){const r=e.getBoundingClientRect();if(r.width&&r.height&&r.y>0)return [r.x+r.width/2,r.y+r.height/2];}return null;});if(b)TOP.rm=b;}
const base={'huda-tour-done':'1','huda-install-dismissed':String(Date.now()),'huda-feedback-peeked':'1','huda-support-peeked':'1'};
function start(name){LP=null;fdir=`${OUT}/${name}`;fs.rmSync(fdir,{recursive:true,force:true});fs.mkdirSync(fdir,{recursive:true});frames=[];fi=0;}
async function snap(dur){const f=`${fdir}/${String(fi++).padStart(4,'0')}.png`;await p.screenshot({path:f});frames.push([f,dur,LP]);}
async function hold(sec,step=0.25){for(let t=0;t<sec;t+=step)await snap(step);}
async function finger(){await p.evaluate(()=>{if(document.getElementById('__f'))return;const s=document.createElement('style');s.textContent='#__f{position:fixed;z-index:2147483647;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;background:rgba(255,255,255,.38);border:2px solid rgba(255,255,255,.9);box-shadow:0 2px 10px rgba(0,0,0,.45);pointer-events:none;transition:transform .12s}#__f.down{transform:scale(.78);background:rgba(255,255,255,.6)}.__rip{position:fixed;z-index:2147483646;border:3px solid #E9C46A;border-radius:50%;pointer-events:none}';document.head.append(s);const f=document.createElement('div');f.id='__f';f.style.left='330px';f.style.top='880px';document.body.append(f);});}
async function fingerOff(){await p.evaluate(()=>{document.getElementById('__f')?.remove();document.querySelectorAll('.__rip').forEach(e=>e.remove());});}
async function moveTo(x,y,n=9){const [x0,y0]=await p.evaluate(()=>{const f=document.getElementById('__f');return [parseFloat(f.style.left),parseFloat(f.style.top)];});
 for(let i=1;i<=n;i++){const t=i/n,e=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;await p.evaluate(([x,y])=>{const f=document.getElementById('__f');f.style.left=x+'px';f.style.top=y+'px';},[x0+(x-x0)*e,y0+(y-y0)*e]);await p.mouse.move(x0+(x-x0)*e,y0+(y-y0)*e);await snap(0.05);}}
async function tap(x,y){await p.evaluate(()=>document.getElementById('__f').classList.add('down'));await snap(0.12);await p.mouse.down();await p.mouse.up();
 await p.evaluate(()=>document.getElementById('__f').classList.remove('down'));
 for(let i=1;i<=5;i++){await p.evaluate(([x,y,i])=>{document.querySelectorAll('.__rip').forEach(e=>e.remove());const r=document.createElement('div');r.className='__rip';const d=20+i*12;Object.assign(r.style,{left:(x-d/2)+'px',top:(y-d/2)+'px',width:d+'px',height:d+'px',opacity:String(1-i/6)});document.body.append(r);},[x,y,i]);await snap(0.05);}
 await p.evaluate(()=>document.querySelectorAll('.__rip').forEach(e=>e.remove()));}
async function tapQuiet(x,y){await p.evaluate(()=>document.getElementById('__f').classList.add('down'));await snap(0.12);
 for(let i=1;i<=5;i++){await p.evaluate(([x,y,i])=>{document.querySelectorAll('.__rip').forEach(e=>e.remove());const r=document.createElement('div');r.className='__rip';const d=20+i*12;Object.assign(r.style,{left:(x-d/2)+'px',top:(y-d/2)+'px',width:d+'px',height:d+'px',opacity:String(1-i/6)});document.body.append(r);},[x,y,i]);await snap(0.05);}
 await p.evaluate(()=>document.querySelectorAll('.__rip').forEach(e=>e.remove()));await p.mouse.down();await p.mouse.up();}
async function ring(sel,on,rad='14px'){await p.evaluate(([sel,on,rad])=>{const el=typeof sel==='string'?document.querySelector(sel):null;document.getElementById('__ring')?.remove();if(!on||!el)return;const r=el.getBoundingClientRect();const d=document.createElement('div');d.id='__ring';Object.assign(d.style,{position:'fixed',zIndex:2147483646,left:(r.left-8)+'px',top:(r.top-8)+'px',width:(r.width+16)+'px',height:(r.height+16)+'px',border:'3px solid #E9C46A',borderRadius:rad,boxShadow:'0 0 0 8px rgba(233,196,106,.3)',pointerEvents:'none'});document.body.append(d);},[sel,on,rad]);}
const vis=async(sel)=>{const h=p.locator(sel);for(let i=0;i<await h.count();i++){const b=await h.nth(i).boundingBox();if(b&&b.y>0&&b.y<844&&b.x>0&&b.x<390)return {x:b.x+b.width/2,y:b.y+b.height/2,b};}throw new Error('not visible '+sel);};
// A deep link now starts the recitation by itself (app 2026-11): only press Play when it is not already playing.
const playBtn=async()=>{const b=await vis('button[aria-label="Play"],button[aria-label="இயக்கு"]').catch(()=>null);if(b)await p.mouse.click(b.x,b.y);};
async function loupe(){const sharp=require(process.env.SHARP);
 for(const fr of frames){const L=fr[2];if(!L)continue;
  const meta=await sharp(fr[0]).metadata();const W=meta.width,H=meta.height;
  const bx=L.box;const sw=(bx.x2-bx.x1),sh=(bx.y2-bx.y1);const z=L.z||Math.min(2,330/sw);
  const left=Math.max(0,Math.min(W-2*sw,Math.round(bx.x1*2))),top=Math.max(0,Math.min(H-2*sh,Math.round(bx.y1*2)));
  const dw=Math.round(sw*z*2),dh=Math.round(sh*z*2),rad=Math.min(dh/2,56);
  const zoom=await sharp(fr[0]).extract({left,top,width:Math.round(sw*2),height:Math.round(sh*2)}).resize(dw,dh).toBuffer();
  const mask=Buffer.from(`<svg width="${dw}" height="${dh}"><rect width="${dw}" height="${dh}" rx="${rad}" fill="#fff"/></svg>`);
  const lens=await sharp(zoom).composite([{input:mask,blend:'dest-in'}]).png().toBuffer();
  const P=18,bw=dw+2*P,bh=dh+2*P;
  const shadow=Buffer.from(`<svg width="${bw}" height="${bh}"><defs><filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="6" stdDeviation="7" flood-opacity=".55"/></filter></defs><rect x="${P-4}" y="${P-4}" width="${dw+8}" height="${dh+8}" rx="${rad+4}" fill="#111" filter="url(#s)"/></svg>`);
  const rim=Buffer.from(`<svg width="${bw}" height="${bh}"><rect x="${P-3}" y="${P-3}" width="${dw+6}" height="${dh+6}" rx="${rad+3}" fill="none" stroke="#E9C46A" stroke-width="6"/></svg>`);
  const cx=Math.max(bw/2,Math.min(W-bw/2,L.cx*2)),cy=Math.max(bh/2,Math.min(H-bh/2,L.cy*2));
  const out=fr[0].replace('.png','-l.png');
  await sharp(fr[0]).composite([{input:shadow,left:Math.round(cx-bw/2),top:Math.round(cy-bh/2)},{input:lens,left:Math.round(cx-dw/2),top:Math.round(cy-dh/2)},{input:rim,left:Math.round(cx-bw/2),top:Math.round(cy-bh/2)}]).toFile(out);fr[0]=out;}}
async function encode(name){await loupe();const list=fdir+'/list.txt';let s='';for(const [f,d] of frames)s+=`file '${f}'\nduration ${d}\n`;s+=`file '${frames[frames.length-1][0]}'\n`;fs.writeFileSync(list,s);
 fs.mkdirSync(`${DST}/${lang}`,{recursive:true});const mp4=`${DST}/${lang}/${name}.mp4`;
 execFileSync('ffmpeg',['-y','-loglevel','error','-f','concat','-safe','0','-i',list,'-vf','scale=540:-2,fps=30','-c:v','libx264','-pix_fmt','yuv420p','-crf','27','-preset','slow','-movflags','+faststart','-an',mp4]);
 posters.push(require(process.env.SHARP)(frames[frames.length-1][0]).resize(540).webp({quality:78}).toFile(`${DST}/${lang}/${name}.webp`));
 console.log('ok',name,frames.length,(fs.statSync(mp4).size/1024|0)+'KB');}
const want=n=>!only||n===only;
(async()=>{
// lens over a control at the bottom: shown above it
const box=(x1,y1,x2,y2)=>({x1,y1,x2,y2});
const elBox=(sel,pad=8)=>p.evaluate(([sel,pad])=>{const e=typeof sel==='string'?document.querySelector(sel):null;if(!e)return null;const r=e.getBoundingClientRect();return {x1:r.left-pad,y1:r.top-pad,x2:r.right+pad,y2:r.bottom+pad};},[sel,pad]);
const textBox=(re,pad=6)=>p.evaluate(([src,pad])=>{const re=new RegExp(src);let best=null;for(const e of document.querySelectorAll('body *')){if(e.children.length>3)continue;const t=(e.innerText||'').replace(/\s+/g,' ').trim();if(!t||!re.test(t)||t.length>60)continue;const r=e.getBoundingClientRect();if(!r.width||r.top<0||r.top>844)continue;if(!best||r.width*r.height>best.a)best={a:r.width*r.height,x1:r.left-pad,y1:r.top-pad,x2:r.right+pad,y2:r.bottom+pad};}return best;},[re.source,pad]);
const waitBox=async re=>{for(let i=0;i<12;i++){const r=await textBox(re);if(r)return r;await p.waitForTimeout(150);}console.log('toast not found',re.source,await p.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>/Bookmark|புக்மார்க்/.test(e.innerText||'')&&e.children.length<4).map(e=>e.tagName+':'+(e.innerText||'').slice(0,30)+':'+Math.round(e.getBoundingClientRect().top)).join(' | ')));return null;};
const union=(...bs)=>bs.filter(Boolean).reduce((a,b)=>({x1:Math.min(a.x1,b.x1),y1:Math.min(a.y1,b.y1),x2:Math.max(a.x2,b.x2),y2:Math.max(a.y2,b.y2)}));
// lens over a bottom-row control (and the label over it), shown above it
const lpAbove=(b,extra)=>{const bx=union(box(b.x-62,b.y-46,b.x+62,b.y+18),extra);const z=Math.min(1.9,330/(bx.x2-bx.x1));return setLp({box:bx,z,cx:195,cy:bx.y1-((bx.y2-bx.y1)*z)/2-24});};
const rect=sel=>p.evaluate(sel=>{const e=document.querySelector(sel);if(!e)return null;const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};},sel);
// 1: hover Add bookmark -> tooltip, zoomed
if(want('bookmarks-1')){const br=await ctx(base,'/surah/2/255');await playBtn();await p.waitForTimeout(5000);
 start('bookmarks-1');await finger();await hold(0.5);const b=await vis('[data-tour=bookmark]');await moveTo(b.x,b.y+4,8);await hold(0.25);await lpAbove(b);await hold(2);await encode('bookmarks-1');await br.close();}
// 2: reading mode, tap -> "Bookmark added" + the mark on the page, zoomed
if(want('bookmarks-2')){const br=await ctx(base,'/surah/2/255');
 await syncRm();await p.mouse.click(...TOP.rm);await p.waitForTimeout(3500);start('bookmarks-2');await finger();await hold(0.4);const b=await vis('[data-tour=bookmark]');await moveTo(b.x,b.y+4,7);await lpAbove(b);await hold(0.3);await tap(b.x,b.y);await lpAbove(b,await waitBox(/(Bookmark added|புக்மார்க் சேர்க்கப்பட்டது)$/));await hold(0.9);
 await moveTo(b.x+70,b.y+80,5);const m=await rect('[data-bookmark]');
 if(m){await setLp({box:box(m.x-70,m.y-26,m.x+70,m.y+26),z:2.2,cx:195,cy:Math.min(560,m.y+110)});await ring('[data-bookmark]',true);}await hold(2);await encode('bookmarks-2');await br.close();}
// 3: open the app: only the Bookmark pill, zoomed
if(want('bookmarks-3')){const br=await ctx({...base,'huda:bookmarks':JSON.stringify([{kind:'surah',surah:2,ayah:255,at:Date.now()}])},null);
 start('bookmarks-3');await p.goto(BASE+'/web-quran',{waitUntil:'commit'});let n=0;for(let i=0;i<60;i++){await p.waitForTimeout(250);if(n<3&&i%3===0){await snap(0.3);n++;}if(await p.evaluate(()=>document.documentElement.classList.contains('huda-ready')))break;}
 await p.evaluate(()=>{document.querySelectorAll('button').forEach(b=>{if(/Bookmark|புக்மார்க்/.test(b.innerText)&&b.getBoundingClientRect().top<200)b.id='__pill';});});
 await hold(0.5);const pb=await elBox('#__pill',6);await ring('#__pill',true,'999px');await setLp({box:pb,cx:195,cy:pb.y2+80});await hold(2.25);await encode('bookmarks-3');await br.close();}
// 4: tap the pill -> the bookmarked ayah -> Play -> tap the bookmark -> "Bookmark removed"
if(want('bookmarks-4')){const br=await ctx({...base,'huda:bookmarks':JSON.stringify([{kind:'surah',surah:2,ayah:255,at:Date.now()}])},null);
 await p.goto(BASE+'/web-quran',{waitUntil:'load',timeout:120000});for(let i=0;i<40;i++){await p.waitForTimeout(250);if(await p.evaluate(()=>document.documentElement.classList.contains('huda-ready')))break;}await p.waitForTimeout(400);
 await p.evaluate(()=>{document.querySelectorAll('button').forEach(b=>{if(/Bookmark|புக்மார்க்/.test(b.innerText)&&b.getBoundingClientRect().top<200)b.id='__pill';});});
 start('bookmarks-4');await finger();await hold(0.3);let b=await vis('#__pill');await moveTo(b.x,b.y+4,6);await setLp({box:await elBox('#__pill',6),cx:195,cy:b.y+90});await hold(0.3);await tapQuiet(b.x,b.y);await setLp(null);
 await fingerOff();
 await p.goto(BASE+'/surah/2/255',{waitUntil:'load',timeout:120000});await p.waitForTimeout(7000);
 await p.evaluate(()=>{[...document.querySelectorAll('button')].forEach(b=>{if(/^(Continue|தொடர)/.test(b.innerText.trim())&&b.getBoundingClientRect().top<200)b.style.visibility='hidden';});});
 await finger();await p.evaluate(()=>{const f=document.getElementById('__f');f.style.left='300px';f.style.top='640px';});await hold(0.5);
 const pl=await vis('button[aria-label="Play"],button[aria-label="இயக்கு"]').catch(()=>null);
 if(pl){await moveTo(pl.x,pl.y+4,6);await tap(pl.x,pl.y);}
 for(let i=0;i<4;i++){await p.waitForTimeout(250);await snap(0.25);}
 b=await vis('[data-tour=bookmark]');await moveTo(b.x,b.y+4,6);await lpAbove(b);await hold(0.3);await tap(b.x,b.y);await lpAbove(b,await waitBox(/(Bookmark removed|புக்மார்க் நீக்கப்பட்டது)$/));await hold(1.2);await encode('bookmarks-4');await br.close();}


const IPHONE='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const topBox=k=>box(TOP[k][0]-26,TOP[k][1]-26,TOP[k][0]+26,TOP[k][1]+26);
const lpBelow=(bx,z)=>setLp({box:bx,z:z||Math.min(2,330/(bx.x2-bx.x1)),cx:195,cy:bx.y2+((bx.y2-bx.y1)*(z||Math.min(2,330/(bx.x2-bx.x1))))/2+30});
const typeSlow=async(txt)=>{for(const ch of txt){await p.keyboard.type(ch);await snap(0.12);}};
const T=(en,ta)=>lang==='ta'?ta:en;
// getting-started-2: the Add to Home Screen guide (its own animated phone)
if(want('getting-started-2')){const st={...base};delete st['huda-install-dismissed'];const br=await ctx(st,null,IPHONE,true,true);
 await p.goto(BASE+'/web-quran',{waitUntil:'load',timeout:120000});await p.waitForSelector('text=/^(Not now|இப்போது வேண்டாம்)$/',{timeout:30000});await p.waitForTimeout(600);
 await p.getByText(/^(Not now|இப்போது வேண்டாம்)$/).first().click();await p.waitForSelector('text=/Got it/',{timeout:30000});await p.waitForTimeout(300);
 start('getting-started-2');for(let i=0;i<26;i++){await p.waitForTimeout(200);await snap(0.25);}await encode('getting-started-2');await br.close();}
// getting-started-3: the tour — Begin, then its first stop
if(want('getting-started-3')){const st={...base};delete st['huda-tour-done'];const br=await ctx(st,null);
 await p.goto(BASE+'/web-quran',{waitUntil:'load',timeout:120000});await p.waitForSelector('text=/^(Begin|தொடங்கு)$/',{timeout:30000});await p.waitForTimeout(800);
 start('getting-started-3');await finger();await hold(0.5);const b=await vis('button:has-text("'+T('Begin','தொடங்கு')+'")');await moveTo(b.x,b.y+4,6);await setLp({box:box(b.x-60,b.y-24,b.x+60,b.y+24),z:1.8,cx:195,cy:b.y-90});await hold(0.4);await setLp(null);await tap(b.x,b.y);await fingerOff();
 for(let i=0;i<10;i++){await p.waitForTimeout(250);await snap(0.25);}await hold(0.8);await encode('getting-started-3');await br.close();}
// find-a-surah-3: type 2:255, tap the result
if(want('find-a-surah-3')){const br=await ctx(base,'/web-quran');
 await p.mouse.click(...TOP.cb);await p.waitForTimeout(1500);
 start('find-a-surah-3');await finger();await hold(0.3);const i=await vis('input[aria-label="Search the Quran"],input[aria-label="குர்ஆனைத் தேடுக"]');await moveTo(i.x,i.y+4,6);await tap(i.x,i.y);await fingerOff();
 await typeSlow('2:255');await p.waitForTimeout(900);const rb=await textBox(lang==='ta'?/2:255/:/Ayah 255|2:255/,8);await hold(0.3);
 const r=await vis('button:has-text("255")').catch(()=>null);if(r){await finger();await p.evaluate(([x,y])=>{const f=document.getElementById('__f');f.style.left=x+'px';f.style.top=(y+60)+'px';},[r.x,r.y]);await moveTo(r.x,r.y+4,5);await lpBelow(box(r.b.x-4,r.b.y-4,r.b.x+r.b.width+4,r.b.y+r.b.height+4));await hold(0.5);await setLp(null);await tap(r.x,r.y);await fingerOff();for(let k=0;k<6;k++){await p.waitForTimeout(250);await snap(0.25);}}
 await hold(0.6);await encode('find-a-surah-3');await br.close();}
// change-reciter-3: search, pick, the photo changes
if(want('change-reciter-3')){const br=await ctx(base,'/surah/2/255');
 await p.mouse.click(...TOP.rc);await p.waitForTimeout(1500);
 start('change-reciter-3');await finger();await hold(0.3);const i=await vis('input[placeholder^="Search Reciters"],input[placeholder^="காரிகளைத் தேடுக"]');await moveTo(i.x,i.y+4,6);await tap(i.x,i.y);await fingerOff();
 {const inp=p.locator('input[placeholder^="Search Reciters"],input[placeholder^="காரிகளைத் தேடுக"]').first();for(const t of ['M','Mi','Min','Mins','Minsh']){await inp.fill(t);await snap(0.12);}}await p.waitForTimeout(700);await hold(0.3);
 const r=await vis('button:has-text("Minshawi")');await finger();await p.evaluate(([x,y])=>{const f=document.getElementById('__f');f.style.left=x+'px';f.style.top=(y+70)+'px';},[r.x,r.y]);await moveTo(r.x,r.y+4,5);await tap(r.x,r.y);await fingerOff();
 for(let k=0;k<4;k++){await p.waitForTimeout(250);await snap(0.25);}
 await lpBelow(topBox('rc'),2);await hold(1.6);await encode('change-reciter-3');await br.close();}
// meaning-language-3: tap Tamil -> tick, close -> meaning under the ayah
if(want('meaning-language-3')){const br=await ctx(base,'/surah/2/255');
 await p.mouse.click(...TOP.tr);await p.waitForTimeout(1500);await p.getByRole('switch').first().click();await p.waitForTimeout(1200);
 start('meaning-language-3');await finger();await hold(0.3);const r=await vis('button:has-text("Jan Trust")');await moveTo(r.x,r.y+4,7);
 await lpAbove(r,box(r.b.x-4,r.b.y-4,r.b.x+r.b.width+4,r.b.y+r.b.height+4));await hold(0.3);await tap(r.x,r.y);await hold(0.8);await setLp(null);
 await fingerOff();await p.keyboard.press('Escape');for(let k=0;k<4;k++){await p.waitForTimeout(250);await snap(0.25);}await hold(1.2);await encode('meaning-language-3');await br.close();}
// meaning-audio-2: switch on Read the meaning aloud
if(want('meaning-audio-2')){const br=await ctx(base,'/surah/2/255');
 await p.mouse.click(...TOP.tr);await p.waitForTimeout(1500);await p.getByRole('switch').first().click();await p.waitForTimeout(1200);
 start('meaning-audio-2');await finger();await hold(0.3);const sw=p.getByRole('switch').nth(1);const sb=await sw.boundingBox();const row=await sw.evaluate(e=>{const r=e.parentElement.getBoundingClientRect();return {x1:r.left-4,y1:r.top-4,x2:r.right+4,y2:r.bottom+4};});
 await moveTo(sb.x+sb.width/2,sb.y+sb.height/2+4,7);await setLp({box:row,z:Math.min(1.6,330/(row.x2-row.x1)),cx:195,cy:row.y1-70});await hold(0.3);await tap(sb.x+sb.width/2,sb.y+sb.height/2);await hold(1.6);await encode('meaning-audio-2');await br.close();}
// reading-mode-1: tap the book button -> the Mushaf page
if(want('reading-mode-1')){const br=await ctx(base,'/surah/2/255');await playBtn();await p.waitForTimeout(3000);
 await syncRm();start('reading-mode-1');await finger();await hold(0.3);await moveTo(TOP.rm[0],TOP.rm[1]+4,7);await lpAbove({x:TOP.rm[0],y:TOP.rm[1]});await hold(0.4);await setLp(null);await tap(TOP.rm[0],TOP.rm[1]);await fingerOff();
 for(let k=0;k<6;k++){await p.waitForTimeout(250);await snap(0.25);}await hold(1);await encode('reading-mode-1');await br.close();}
// reading-mode-3: tap an ayah on the page -> it lights and plays from there
if(want('reading-mode-3')){const br=await ctx(base,'/surah/2/255');await syncRm();await p.mouse.click(...TOP.rm);await p.waitForTimeout(3500);
 const a=await p.evaluate(()=>{for(const e of document.querySelectorAll('[data-key]')){if(e.dataset.key==='2:255')continue;const rs=[...e.getClientRects()].filter(r=>r.top>130&&r.bottom<620&&r.width>60);if(rs.length){const r=rs[rs.length-1];return {x:r.left+r.width/2,y:r.top+r.height/2,k:e.dataset.key};}}return null;});console.log('ayah',a&&a.k);
 start('reading-mode-3');await finger();await hold(0.3);if(a){await moveTo(a.x,a.y+4,7);await tap(a.x,a.y);await fingerOff();for(let k=0;k<10;k++){await p.waitForTimeout(250);await snap(0.25);}}await encode('reading-mode-3');await br.close();}
// tajweed-colours-2: switch the colours off and on again
if(want('tajweed-colours-2')){const br=await ctx(base,'/surah/2/255');await p.mouse.click(...TOP.tj);await p.waitForTimeout(1500);
 start('tajweed-colours-2');await finger();await hold(0.3);const sw=p.getByRole('switch').first();const sb=await sw.boundingBox();const x=sb.x+sb.width/2,y=sb.y+sb.height/2;await moveTo(x,y+4,7);
 await tap(x,y);await hold(1.1);await tap(x,y);await hold(1.3);await encode('tajweed-colours-2');await br.close();}
})();
