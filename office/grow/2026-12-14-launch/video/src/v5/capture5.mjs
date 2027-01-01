// usage: node capture5.mjs <t0> <t1> ; writes work-v5/comp/out/%04d.jpg (frame index = round(t*30))
import fs from 'fs';import path from 'path';import {pathToFileURL,fileURLToPath} from 'url';import {createRequire} from 'module';
const __d=path.dirname(fileURLToPath(import.meta.url));const require=createRequire(import.meta.url);
const WORK=path.resolve(__d,'../../work-v5')+'/';
const [t0,t1]=[+process.argv[2]||0,+process.argv[3]||55];
let pw;for(const m of ['playwright','playwright-core','/Users/pearl-9744/Claude/Projects/HuDa-Web/huda-reels/.node/playwright','/Users/pearl-9744/Claude/Projects/HuDa-Web/huda-reels/.node/node_modules/playwright','/Users/pearl-9744/Claude/Projects/HuDa-Web/huda-rec/node_modules/playwright']){try{pw=require(m);if(pw.chromium)break}catch{}}
const exe='/Users/pearl-9744/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const b=await pw.chromium.launch({headless:true,...(fs.existsSync(exe)?{executablePath:exe}:{}),args:['--no-sandbox','--allow-file-access-from-files']});
const p=await (await b.newContext({viewport:{width:1080,height:1920},deviceScaleFactor:1})).newPage();
const tl=JSON.parse(fs.readFileSync(WORK+'comp/timeline.json'));
await p.addInitScript(([w,t])=>{window.WORK=w;window.TL=t},[pathToFileURL(WORK).href+'/'.slice(0,0),tl]);
await p.goto(pathToFileURL(path.join(__d,'page5.html')).href);
await p.evaluate(()=>document.fonts.ready);
const out=WORK+'comp/out/';fs.mkdirSync(out,{recursive:true});
for(let i=Math.round(t0*30);i<Math.round(t1*30);i++){
 await p.evaluate(async t=>{window.seek(t);await Promise.all([...document.images].map(im=>im.decode().catch(()=>{})))},i/30);
 await p.screenshot({path:out+String(i+1).padStart(4,'0')+'.jpg',type:'jpeg',quality:92});
 if(i%150==0)console.log(i);}
await b.close();
