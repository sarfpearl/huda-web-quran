# Renders the stills added in round 2. Args: <design files dir>. Run from this folder.
import os,re,sys,subprocess
B=sys.argv[1]; HERE=os.path.dirname(os.path.abspath(__file__)); OUT=HERE+"/stills"; TMP=HERE+"/out/html"
os.makedirs(TMP,exist_ok=True)
A={f[:4]:os.path.join(B,f) for f in os.listdir(B) if os.path.isfile(os.path.join(B,f))}
def load(n): return open(f"{B}/project/{n}Light.dc.html",encoding="utf-8").read()
def shot(name,s):
    s=re.sub(r">(1?\d:\d\d)<",">4:14<",s,count=1)
    s=re.sub(r"/_blob/([0-9a-f]{32})",lambda m:"file://"+A.get(m.group(1)[:4],""),s)
    s=re.sub(r"<script[^>]*(support\.js|data-dc-script)[^>]*>.*?</script>","",s,flags=re.S)
    s=s.replace("</head>","<style>html,body{margin:0;padding:0}x-dc{display:block}helmet{display:none}</style></head>")
    o=f"{TMP}/{name}.html"; open(o,"w").write(s)
    subprocess.run(["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome","--headless=new","--hide-scrollbars","--allow-file-access-from-files","--force-device-scale-factor=2","--window-size=393,852","--virtual-time-budget=4000",f"--screenshot={OUT}/{name}.png","file://"+o],capture_output=True,timeout=90,check=True)
def card(s,pics,name,time):
    n=[0]
    def pic(m):
        k=pics[min(n[0],2)]; n[0]+=1; return "file://"+A[k]
    s=re.sub(r"/_blob/([0-9a-f]{32})",pic,s)
    return s.replace(">Asr<",f">{name}<").replace('aria-label="Asr"',f'aria-label="{name}"').replace("04:14 PM – 05:50 PM",time)
def js(s,code): return s.replace("</body>",f"<script>{code}</script></body>")

# Maghrib: alarm already set
s=card(load("HomeSet"),("b8cc","dd1b","c4be"),"Maghrib","05:50 PM – 07:07 PM")
s=s.replace("04:04 PM","05:40 PM").replace("02:29:56","01:35:56")
shot("maghrib-set",s)

# Tahajjud: not prayed, one red cross, no qada (voluntary prayer)
s=card(load("HomeNow"),("dd1b","5c62","d0a2"),"Tahajjud","01:25 AM – 05:13 AM")
ring=re.compile(r'<g fill="none" stroke-width="12.6".*?</g><path transform="[^"]*"[^>]*></path>',re.S)
ended=ring.search(load("HomeMissed")).group(0)
s=ring.sub(lambda m:ended,s,count=1).replace(">ends in<",">has ended<").replace("01:35:57","00:00:00").replace("01:35:56","00:00:00")
s=s.replace("Did you perform Asr?","Tahajjud not prayed.")
s=js(s,"""const all=[...document.querySelectorAll('a,button,label,div')];
const btn=all.filter(e=>{const r=e.getBoundingClientRect();return r.top>520&&r.top<720&&r.width>40&&r.width<80&&r.height>40&&r.height<80});
const L=btn.filter(e=>e.getBoundingClientRect().left<196),R=btn.filter(e=>e.getBoundingClientRect().left>=196);
L.forEach(e=>e.style.visibility='hidden');
if(R.length){const e=R[0],r=e.getBoundingClientRect();e.style.translate=(196.5-(r.left+r.width/2))+'px 0'}
for(const t of ['No reminder was set','Set the time']){const m=all.find(e=>e.textContent.trim()===t);if(m)m.style.visibility='hidden'}
for(const e of document.querySelectorAll('div,img,a,span')){const r=e.getBoundingClientRect();if(r.left<0&&r.right>0&&r.right<40&&r.height>150)e.style.visibility='hidden'}""")
shot("tahajjud-missed",s)

# Schedule: Fajr has a qada reminder, Asr was prayed at the masjid
s=js(load("HomeSchedule"),"""const pill=t=>[...document.querySelectorAll('a,button,label,span,div')].filter(e=>e.textContent.trim()===t);
const fajr=pill('Masjid')[0],dhuhrAll=pill('Masjid'),asr=pill('Turn on')[0],mg=pill('05:40 PM')[0];
const dh=dhuhrAll.find(e=>e!==fajr&&!fajr.contains(e)&&!e.contains(fajr));
const q=mg.cloneNode(true);const w=document.createTreeWalker(q,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode())if(n.nodeValue.trim()==='05:40 PM')n.nodeValue=n.nodeValue.replace('05:40 PM','06:05 PM');
asr.replaceWith(dh.cloneNode(true));fajr.replaceWith(q)""")
shot("schedule",s)

# Tasbih: the heart starts dark and lights up with every count
raw=load("Tasbih3DHeartStart")
for c in range(34):
    p=c/33
    v=dict(p=f"{p:.3f}",ts=f"{0.86+0.14*p:.3f}",hs=f"{0.55+0.45*p:.3f}",hc="h0",hx="202",hy="412",mo="mo on" if c==33 else "mo",o17=f"{min(1,c/17):.3f}",o33=f"{max(0,(c-17)/16):.3f}",n=str(c),today=str(17+c),hint="Completed" if c==33 else "")
    shot(f"tasbih-{c}",re.sub(r"\{\{\s*(\w+)\s*\}\}",lambda m:v.get(m.group(1),""),raw))
print("ok")
