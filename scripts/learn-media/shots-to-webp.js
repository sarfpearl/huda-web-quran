const sharp=require(process.env.SHARP);const fs=require('fs');
(async()=>{for(const l of process.argv.slice(2)){const src=process.cwd()+'/.learn-media/out/'+l,dst=process.env.DST+'/'+l;fs.mkdirSync(dst,{recursive:true});let n=0,b=0;
for(const f of fs.readdirSync(src).filter(f=>f.endsWith('.png'))){const o=dst+'/'+f.replace('.png','.webp');await sharp(src+'/'+f).resize(540).webp({quality:78}).toFile(o);n++;b+=fs.statSync(o).size;}console.log(l,n,Math.round(b/1024)+'KB');}})();
