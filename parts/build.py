
import re
d='/workspace/howteh-crm/'
css=open(d+'parts/style.css',encoding='utf-8').read()
js=''.join(open(d+'parts/app%d.js'%i,encoding='utf-8').read() for i in range(1,7))
js=js.replace("   if(remote&&sig(normData(remote).collections?{}:{})===null){}\n","")
js='(function(){\n'+js+'\n})();'
icons={'MENU':'<path d="M4 6h16M4 12h16M4 18h16"/>','SEARCH':'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>','CARD':'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="11" r="2"/><path d="M5.5 16c.6-1.5 1.7-2.2 3-2.2s2.4.7 3 2.2M14 10h4M14 13h4"/>','SYNC':'<path d="M21 12a9 9 0 01-15.5 6.2M3 12a9 9 0 0115.5-6.2"/><path d="M21 4v5h-5M3 20v-5h5"/>','GEAR':'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>'}
h=open(d+'parts/shell.html',encoding='utf-8').read()
for k,v in icons.items():
    h=h.replace('ICON_'+k,'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+v+'</svg>')
h=h.replace(chr(60)+chr(92)+'/script>',chr(60)+'/script>');h=h.replace('/*CSS*/',css).replace('/*JS*/',js)
open(d+'index.html','w',encoding='utf-8').write(h)
open(d+'parts/_app.js','w',encoding='utf-8').write(js)
# icons
from PIL import Image, ImageDraw, ImageFont
def icon(sz,path):
    im=Image.new('RGB',(sz,sz),(22,21,19))
    dr=ImageDraw.Draw(im)
    r=int(sz*0.16); m=int(sz*0.18)
    dr.rounded_rectangle([m,m,sz-m,sz-m],radius=r,fill=(199,70,52))
    try: f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',int(sz*0.42))
    except Exception: f=ImageFont.load_default()
    bb=dr.textbbox((0,0),'H',font=f); w=bb[2]-bb[0]; hh=bb[3]-bb[1]
    dr.text(((sz-w)/2-bb[0],(sz-hh)/2-bb[1]),'H',font=f,fill=(255,255,255))
    dr.rectangle([m,sz-m-int(sz*0.06),sz-m,sz-m],fill=(15,118,110))
    im.save(d+path)
icon(180,'apple-touch-icon.png'); icon(192,'icon-192.png'); icon(512,'icon-512.png')
print(len(h))
