
import re
import os
d=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
P=d+'parts/'
css=open(P+'style.css',encoding='utf-8').read()+open(P+'style2.css',encoding='utf-8').read()
old={i:open(P+'app%d.js'%i,encoding='utf-8').read() for i in range(1,7)}
new=''.join(open(P+'app%s.js'%i,encoding='utf-8').read() for i in (7,8,'_cards',9))
names=set(re.findall(r'(?m)^function (\w+)\(',new))
old[1]=old[1].replace("var COLS=['customers','contacts','visits','tracking','pricing','requests','orders'];","var COLS=['customers','contacts','visits','tracking','pricing','requests','orders','shipments','inventoryTx','budgets','stockSettings'];")
old[1]=old[1].replace("var ORDER_STATUS=['已接單','部分出貨','已出貨','已結案','取消'];","var ORDER_STATUS=['待確認','備貨中','部分出貨','已出貨','已結案','取消'];")
old[1]=old[1].replace("var ORDER_PILL={'已接單':'b',","var ORDER_PILL={'待確認':'y','備貨中':'b','已接單':'b',")
old[1]=old[1].replace('function sampleData(){','function sampleDataV1(){',1)
assert "'stockSettings'" in old[1] and "'備貨中'" in old[1] and 'sampleDataV1' in old[1]
old[5]=old[5].replace("   if(remote&&sig(normData(remote).collections?{}:{})===null){}\n","")
n0=len(old[6]); old[6]=re.sub(r"\ninit\(\);\nwindow\.HOWTEH_CRM=.*?\n","\n",old[6]); assert len(old[6])<n0
removed=[]
def strip(src):
    lines=src.split('\n'); out=[]; i=0
    while i<len(lines):
        m=re.match(r'^function (\w+)\(',lines[i])
        if m and m.group(1) in names and m.group(1)!='sampleData':
            bal=0; j=i
            while True:
                bal+=lines[j].count('{')-lines[j].count('}')
                if bal<=0 and j>=i: break
                j+=1
            removed.append((m.group(1),j-i+1)); i=j+1; continue
        out.append(lines[i]); i+=1
    return '\n'.join(out)
js=''.join(strip(old[i]) for i in range(1,7))+new
js='(function(){\n'+js+'\n})();'
icons={'MENU':'<path d="M4 6h16M4 12h16M4 18h16"/>','SEARCH':'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>','CARD':'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="11" r="2"/><path d="M5.5 16c.6-1.5 1.7-2.2 3-2.2s2.4.7 3 2.2M14 10h4M14 13h4"/>','SYNC':'<path d="M21 12a9 9 0 01-15.5 6.2M3 12a9 9 0 0115.5-6.2"/><path d="M21 4v5h-5M3 20v-5h5"/>','GEAR':'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>'}
h=open(P+'shell.html',encoding='utf-8').read()
for k,v in icons.items():
    h=h.replace('ICON_'+k,'<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+v+'</svg>')
h=h.replace(chr(60)+chr(92)+'/script>',chr(60)+'/script>')
h=h.replace('/*CSS*/',css).replace('/*JS*/',js)
h=h.replace('好德 HOWTEH CRM V1：','好德 HOWTEH CRM V2：')
open(d+'index.html','w',encoding='utf-8').write(h)
open(P+'_app.js','w',encoding='utf-8').write(js)
print('overrides',len(names),'removed',len(removed),sorted(set(names)-set(r[0] for r in removed)-{'sampleData'})[:80])
print(removed)
print(len(h))

# 自動語法檢查：避免語法錯誤悄悄進入 index.html
import shutil,subprocess,sys
if shutil.which('node'):
    _chk=subprocess.run(['node','--check',P+'_app.js'],capture_output=True,text=True)
    if _chk.returncode!=0:
        sys.stderr.write(_chk.stderr)
        raise SystemExit('node --check 失敗：'+P+'_app.js 有語法錯誤，請修正後重新組建')
    _m=re.search(r'<script>(.*)</script>',h,re.S)
    if _m:
        import tempfile,os
        _fd,_tmp=tempfile.mkstemp(suffix='.js')
        with os.fdopen(_fd,'w',encoding='utf-8') as _f:_f.write(_m.group(1))
        _chk2=subprocess.run(['node','--check',_tmp],capture_output=True,text=True)
        os.unlink(_tmp)
        if _chk2.returncode!=0:
            sys.stderr.write(_chk2.stderr)
            raise SystemExit('node --check 失敗：index.html 內的 <script> 有語法錯誤')
    print('node --check ok')
else:
    print('node 未安裝，略過語法檢查')
