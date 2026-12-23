
/* ===================== GitHub Cloud Sync（與名片簿相同 PAT 慣例） ===================== */
function normalizeGhToken(v){v=String(v||'').trim();var m=v.match(/(?:authorization\s*:\s*)?(?:bearer|token)\s+([^\s'"]+)/i);if(m)v=m[1];return v.replace(/^['"]+|['"]+$/g,'').replace(/\s+/g,'');}
function ghToken(){return normalizeGhToken(lsGet(GH_TOKEN_STORE));}
function ghRepo(){return (lsGet(GH_REPO_STORE)||GH_DEFAULT_REPO).trim().replace(/^https?:\/\/github\.com\//i,'').replace(/\.git$/i,'').replace(/^\/+|\/+$/g,'');}
function crmPath(){return (lsGet(CRM_PATH_STORE)||DEFAULT_CRM_PATH).trim().replace(/^\/+/,'');}
function cardsPath(){return (lsGet(GH_CARDS_PATH_STORE)||DEFAULT_CARDS_PATH).trim().replace(/^\/+/,'');}
function autoSyncOn(){return lsGet(CRM_AUTOSYNC)!=='0';}
function ghHeaders(token){return {'Authorization':'Bearer '+token,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'};}
function repoParts(){var r=ghRepo().split('/');if(r.length!==2||!r[0]||!r[1])throw new Error('GitHub Repo 格式不正確，請填「帳號/Repo」，例如 '+GH_DEFAULT_REPO);return r;}
function contentsUrl(path){var r=repoParts();var p=path.split('/').filter(Boolean).map(encodeURIComponent).join('/');if(!p)throw new Error('檔案路徑不可空白');return 'https://api.github.com/repos/'+encodeURIComponent(r[0])+'/'+encodeURIComponent(r[1])+'/contents/'+p;}
function utf8ToBase64(str){var bytes=new TextEncoder().encode(String(str==null?'':str));var bin='',C=0x8000;for(var i=0;i<bytes.length;i+=C)bin+=String.fromCharCode.apply(null,bytes.subarray(i,Math.min(i+C,bytes.length)));return btoa(bin);}
function base64ToUtf8(b64){var bin=atob(String(b64||'').replace(/\s+/g,''));var bytes=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);return new TextDecoder('utf-8').decode(bytes);}
function ghErrorText(status,body,remain){var msg=body&&body.message?body.message:'';
 if(status===401)return 'GitHub Token 無效或已過期（401），請到設定重新貼上 Token。';
 if(status===403)return remain==='0'?'GitHub API 次數已達上限，請稍後再試（403）。':'Token 權限不足（403）：請確認 Token 對 '+ghRepo()+' 有 Contents「Read and write」權限。';
 if(status===404)return '找不到 Repo 或檔案（404）：請確認 Repo 名稱正確，且 Token 已授權此 Repo 的 Contents 權限。';
 if(status===409||status===422)return '雲端檔案版本衝突（'+status+'），請再按一次同步。';
 return 'GitHub 回應錯誤（'+status+'）'+(msg?'：'+msg:'');}
var GH_TIMEOUT_MS=30000; // 單一 GitHub 請求連續 30 秒沒有任何進度（沒收到回應或資料）就中止；有持續收到資料的慢速傳輸不會被中止
var GH_STALL_MSG='GitHub 超過 '+Math.round(GH_TIMEOUT_MS/1000)+' 秒沒有回應（連線逾時），請檢查網路後再同步一次。';
var SYNC_ROUND_MS=120000; // 一整輪同步（含重試）的上限：期間完全沒有進度達 120 秒就結束並顯示失敗，可重新同步
var syncRun=0,syncCur=0,syncBeat=0,syncCtl=null,syncStalled=false,syncWatch=null;
function syncAlive(run){return run===syncCur;}
function syncProgress(){syncBeat=Date.now();}
function syncAbortNow(){syncStalled=true;if(syncCtl){try{syncCtl.abort();}catch(e){}}}
function syncStaleErr(){var e=new Error('sync-stale');e.stale=true;return e;}
function syncGuard(run){if(run!==undefined&&!syncAlive(run))throw syncStaleErr();}
// 以實際經過時間判斷（iPhone 切到背景時計時器會暫停，回到前景時再檢查一次）
function syncCheckStall(){
 if(!syncing||!syncCur)return false;
 var idle=Date.now()-syncBeat;if(idle<SYNC_ROUND_MS)return false;
 var run=syncCur;syncCur=0;syncAbortNow();syncing=false;
 markSyncFail('同步超過 '+Math.round(idle/1000)+' 秒沒有進度，已停止這一輪同步。請檢查網路後再同步一次。');
 setSyncUi('err');refreshSyncUi();
 if(syncQueued){syncQueued=false;setTimeout(function(){if(!syncing)syncNow(false);},500);}
 return true;
}
async function ghFetch(url,opts){
 var run=syncCur,inRound=syncing&&!!syncCur,ctl=typeof AbortController==='function'?new AbortController():null,timedOut=false,timer=null,last=Date.now();
 if(inRound&&syncStalled)throw new Error(GH_STALL_MSG);
 if(inRound&&ctl)syncCtl=ctl;
 var o=Object.assign({},opts||{});if(ctl)o.signal=ctl.signal;
 var beat=function(){last=Date.now();if(inRound)syncProgress();};
 var timeout=new Promise(function(_,rej){timer=setInterval(function(){if(Date.now()-last>=GH_TIMEOUT_MS){timedOut=true;if(ctl)ctl.abort();rej(new Error('timeout'));}},1000);});
 timeout.catch(function(){});
 try{
  beat();
  var res=await Promise.race([fetch(url,o),timeout]);
  beat();
  // 連回應內容也要讀完；讀取期間有持續收到資料就不算逾時
  var buf=await Promise.race([readBodyProgress(res,beat),timeout]);
  if(inRound&&!syncAlive(run))throw syncStaleErr();
  var bodyless=res.status===204||res.status===205||res.status===304;
  return new Response(bodyless?null:buf,{status:res.status,statusText:res.statusText,headers:res.headers});
 }catch(e){
  if(e&&e.stale)throw e;
  if(inRound&&!syncAlive(run))throw syncStaleErr();
  if(timedOut||(inRound&&syncStalled))throw new Error(GH_STALL_MSG);
  throw new Error('網路連線失敗，無法連上 GitHub（'+((e&&e.message)||e)+'）。');
 }finally{clearInterval(timer);if(inRound&&syncCtl===ctl)syncCtl=null;}
}
async function readBodyProgress(res,beat){
 if(!res.body||typeof res.body.getReader!=='function'){var b=await res.arrayBuffer();beat();return b;}
 var rd=res.body.getReader(),chunks=[],len=0;
 while(true){var x=await rd.read();if(x.done)break;beat();if(x.value){chunks.push(x.value);len+=x.value.length;}}
 var out=new Uint8Array(len),off=0;chunks.forEach(function(c){out.set(c,off);off+=c.length;});
 return out.buffer;
}
async function readErr(res){try{return await res.json();}catch(e){return null;}}
async function ghGet(path,token,run){
 if(path===cardsPath()){var hit=await cardsCacheHit(path,token,run);if(hit)return hit;}
 var res=await ghFetch(contentsUrl(path)+'?ref=main&t='+Date.now(),{method:'GET',headers:ghHeaders(token),cache:'no-store'});
 if(res.status===404)return {exists:false,sha:null,data:null};
 if(!res.ok)throw new Error(ghErrorText(res.status,await readErr(res),res.headers.get('x-ratelimit-remaining')));
 var meta=await res.json();if(Array.isArray(meta))throw new Error('檔案路徑指向資料夾，請填檔案名稱');
 var text='',fromBlob=false;
 if(meta.encoding==='base64'&&meta.content)text=base64ToUtf8(meta.content);
 else if(meta.size>0){var r=repoParts();var b=await ghFetch('https://api.github.com/repos/'+encodeURIComponent(r[0])+'/'+encodeURIComponent(r[1])+'/git/blobs/'+meta.sha,{method:'GET',headers:ghHeaders(token),cache:'no-store'});if(!b.ok)throw new Error(ghErrorText(b.status,await readErr(b),b.headers.get('x-ratelimit-remaining')));var blob=await b.json();text=blob.encoding==='base64'?base64ToUtf8(blob.content):String(blob.content||'');fromBlob=true;}
 var data=null;if(text.trim()){try{data=JSON.parse(text);}catch(e){throw new Error('雲端檔案不是有效的 JSON。');}}
 syncGuard(run);
 if(path===cardsPath()&&!fromBlob&&meta.sha)cardsCachePut(path,meta.sha,text);
 return {exists:true,sha:meta.sha,data:data};
}
async function ghPut(path,token,payload,sha,msg){
 var body={message:msg,content:utf8ToBase64(JSON.stringify(payload,null,1)+'\n'),branch:'main'};if(sha)body.sha=sha;
 var h=ghHeaders(token);h['Content-Type']='application/json';
 return ghFetch(contentsUrl(path),{method:'PUT',headers:h,body:JSON.stringify(body),cache:'no-store'});
}
function mergeData(local,remote){
 var out=emptyData();out.sampleDismissed=local.sampleDismissed;
 var rd=remote&&remote.deleted&&typeof remote.deleted==='object'?remote.deleted:{},del={};
 Object.keys(rd).forEach(function(k){del[k]=Number(rd[k])||0;});
 Object.keys(local.deleted||{}).forEach(function(k){del[k]=Math.max(del[k]||0,Number(local.deleted[k])||0);});
 var rc=remote?(remote.collections||remote):{};
 COLS.forEach(function(c){var m={},order=[];
  (Array.isArray(rc[c])?rc[c]:[]).forEach(function(r){if(r&&r.id){if(!m[r.id])order.push(r.id);m[r.id]=r;}});
  local[c].forEach(function(r){var x=m[r.id];if(!x){order.push(r.id);m[r.id]=r;}else if(c==='contacts')m[r.id]=mergeContactPair(r,x);else if((Number(r.updatedAt)||0)>=(Number(x.updatedAt)||0))m[r.id]=r;});
  out[c]=order.map(function(id){return m[id];}).filter(function(r){return !(del[r.id]&&del[r.id]>=(Number(r.updatedAt)||0));});
 });
 var cut=Date.now()-180*86400000;Object.keys(del).forEach(function(k){if(del[k]<cut)delete del[k];});
 out.deleted=del;return out;
}
function cloudPayload(){var col={};COLS.forEach(function(c){col[c]=S[c].filter(function(r){return !r.sample;});});return {app:'HOWTEH CRM',version:1,updatedAt:new Date().toISOString(),deleted:S.deleted,collections:col};}
function sig(p){return JSON.stringify({d:p.deleted||{},c:p.collections||{}});}
var syncing=false,syncQueued=false,syncTimer=null,dirty=false;
function scheduleSync(){dirty=true;editRev++;setSyncUi(syncing?'busy':'ok');if(!ghToken()||!autoSyncOn())return;clearTimeout(syncTimer);syncTimer=setTimeout(function(){if(navigator.onLine!==false)syncNow(false);},2500);}
function setSyncUi(st){var b=$('btnSync');if(!b)return;b.classList.toggle('spin',st==='busy');var cs=cloudState(),last=lastSyncOk();var lt=last?fmtSyncTime(last):'';var txt;if(cs.k==='offline')txt='離線';else if(cs.k==='nocfg')txt='未設定 GitHub';else if(cs.k==='busy')txt='同步中…';else if(cs.k==='fail')txt='同步失敗';else if(cs.k==='ok')txt=cs.t;else txt='尚未同步'+(lt?'（上次 '+lt+'）':'');$('syncTime').textContent=txt;$('syncTime').title=cloudStateHint(cs);$('syncTime').classList.toggle('dirty',cs.k!=='ok');updateNet();}
async function syncNow(manual){
 if(navigator.onLine===false){toast('目前離線，無法連上 GitHub 同步。請連上網路後再試。','warn');updateNet();return;}
 var tok=ghToken();
 if(!tok){if(manual){toast('尚未設定 GitHub Token，請在設定中貼上（與名片簿相同的 Token）','warn');openSettings();}return;}
 if(syncing){syncCheckStall();if(syncing){syncQueued=true;return;}}
 syncing=true;var run=++syncRun;syncCur=run;syncStalled=false;syncProgress();if(!syncWatch)syncWatch=setInterval(syncCheckStall,5000);setSyncUi('busy');updateNet();
 try{
  var path=crmPath(),done=false,cardErr=null,cardRc=null,cardN={nk:0,uk:0,created:0,pushed:0};
  var rev0=editRev;syncProgress();
  for(var i=0;i<4&&!done;i++){
   if(i)await new Promise(function(r){setTimeout(r,350*i+Math.floor(Math.random()*250));});
   syncGuard(run);
   var f=await ghGet(path,tok);
   syncGuard(run);
   var remote=f.data&&typeof f.data==='object'?f.data:null;
   S=mergeData(S,remote);dedupeLinks();saveLocal();
   // 先和名片簿（cards.json）雙向比對，再上傳 CRM；名片簿失敗不影響 CRM 備份，但會明確顯示失敗原因
   cardErr=null;try{cardRc=await cardSyncCloud(tok,run);syncGuard(run);['nk','uk'].forEach(function(x){cardN[x]+=cardRc.st[x];});cardN.created+=cardRc.created;cardN.pushed+=cardRc.pushed;}catch(ce){cardErr=ce;}
   var p=cloudPayload();
   var rp=remote?{deleted:remote.deleted||{},collections:(remote.collections&&typeof remote.collections==='object')?remote.collections:remote}:null;
   if(rp){var rpc={};COLS.forEach(function(c){rpc[c]=Array.isArray(rp.collections[c])?rp.collections[c]:[];});rp={deleted:rp.deleted,collections:rpc};}
   if(rp&&sig(rp)===sig(p)){done=true;break;}
   syncGuard(run);
   var res=await ghPut(path,tok,p,f.sha,'Sync HOWTEH CRM ('+COLS.map(function(c){return p.collections[c].length;}).reduce(function(a,b){return a+b;},0)+' records)');
   syncGuard(run);
   if(res.ok){done=true;break;}
   if(res.status===409||res.status===422)continue;
   throw new Error(ghErrorText(res.status,await readErr(res),res.headers.get('x-ratelimit-remaining')));
  }
  syncGuard(run);
  if(!done)throw new Error('雲端版本衝突，請稍後再同步一次。');
  var editedDuring=editRev!==rev0;dirty=editedDuring;lsSet(CRM_LAST_SYNC,String(Date.now()));markSyncOk();setSyncUi('ok');render();
  if(editedDuring&&autoSyncOn()){clearTimeout(syncTimer);syncTimer=setTimeout(function(){if(navigator.onLine!==false)syncNow(false);},2500);}
  else clearTimeout(syncTimer); // 這一輪已包含先前排程的變更（例如開啟時匯入名片），不再多跑一輪
  if(cardErr)throw new Error('CRM 資料已備份，但名片簿同步失敗：'+((cardErr&&cardErr.message)||cardErr));
  if(manual)toast('雲端同步完成（'+ghRepo()+' / '+path+'）','ok');
  cardSyncToast(cardN);
  if(FROM_CARD)locateFromCard(false);
 }catch(e){if(syncAlive(run)&&!(e&&e.stale)){markSyncFail((e&&e.message)||e);setSyncUi('err');toast('雲端同步失敗：'+syncFailMsg,'err');if(editRev===rev0)clearTimeout(syncTimer);}}
 finally{if(syncAlive(run)){syncCur=0;syncing=false;setSyncUi(syncFailMsg&&syncFailCfg===syncCfg()?'err':'ok');if(syncQueued){syncQueued=false;if(editRev!==rev0&&dirty&&navigator.onLine!==false)setTimeout(function(){syncNow(false);},500);}}}
}

/* ===================== 名片簿 → CRM 客戶同步 ===================== */
function localCards(){try{var a=JSON.parse(localStorage.getItem(BCB_LOCAL_KEY)||'[]');return Array.isArray(a)?a:[];}catch(e){return [];}}
function cardsFrom(data){if(Array.isArray(data))return data;if(data&&Array.isArray(data.cards))return data.cards;throw new Error('找不到名片陣列（cards）');}
function openCardSync(){
 var lc=localCards().length,tok=!!ghToken();
 var h='<div class="info-box">將名片依「公司」自動歸戶為 CRM 客戶，名片聯絡人加入組織架構；已存在的客戶與聯絡人不會重複建立（以名片 ID 與公司名稱比對）。</div>';
 h+='<div class="sec-t" style="margin-top:16px">選擇名片來源</div><div class="qa" style="padding:0">';
 h+='<button data-act="cards-cloud"'+(tok?'':' disabled')+'><span class="qi">'+ic('sync')+'</span><span>雲端 cards.json<br><span class="hint">'+(tok?esc(ghRepo()+' / '+cardsPath()):'需先在設定貼上 GitHub Token')+'</span></span></button>';
 h+='<button data-act="cards-local"'+(lc?'':' disabled')+'><span class="qi">'+ic('card')+'</span><span>本機名片簿<br><span class="hint">'+(lc?'此瀏覽器的名片簿有 '+lc+' 張名片':'此瀏覽器未找到名片簿資料')+'</span></span></button>';
 h+='<label class="btn" style="height:auto;min-height:52px;justify-content:flex-start;padding:12px"><span class="qi" style="width:32px;height:32px;border-radius:8px;background:#E2F1EF;color:var(--teal);display:grid;place-items:center">'+ic('upload')+'</span><span>匯入名片 JSON 備份檔<br><span class="hint">名片簿匯出的 .json</span></span><input type="file" id="cardsFile" accept="application/json,.json" hidden></label>';
 h+='<a class="btn" style="height:auto;min-height:52px;justify-content:flex-start;padding:12px" href="'+BCB_URL+'" target="_blank" rel="noopener">'+ic('ext')+'<span>開啟名片簿 ↗<br><span class="hint">先在名片簿新增／同步名片</span></span></a>';
 h+='</div><div id="cardPrev" class="mt"></div>';
 openModal('從名片簿同步客戶',h,'<button class="btn" data-act="modal-close">關閉</button>');
}
var CARD_BUF=[];
async function loadCloudCards(){
 if(navigator.onLine===false){toast('目前離線，需連網才能讀取雲端名片','warn');return;}
 $('cardPrev').innerHTML='<div class="empty">讀取雲端名片中…</div>';
 try{var f=await ghGet(cardsPath(),ghToken());if(!f.exists)throw new Error('雲端尚無 '+cardsPath()+'，請先在名片簿按雲端同步。');previewCards(cardsFrom(f.data),'雲端 '+cardsPath());}
 catch(e){$('cardPrev').innerHTML='<div class="warn-box">'+esc((e&&e.message)||e)+'</div>';}
}
function previewCards(cards,src){
 CARD_BUF=cards.filter(function(c){return c&&typeof c==='object';});
 var cats={},noCo=0,cos={};
 CARD_BUF.forEach(function(c){var k=String(c.category||'其他').trim()||'其他';cats[k]=(cats[k]||0)+1;var co=String(c.company||'').trim();if(!co)noCo++;else cos[normCo(co)]=1;});
 var h='<div class="panel"><div class="panel-h"><h3>來源：'+esc(src)+'</h3><span class="hint">共 '+CARD_BUF.length+' 張名片 · '+Object.keys(cos).length+' 家公司'+(noCo?' · '+noCo+' 張無公司名稱將略過':'')+'</span></div><div class="panel-b"><div class="hint" style="margin-bottom:8px">勾選要匯入的名片分類：</div><div style="display:flex;gap:14px;flex-wrap:wrap">';
 Object.keys(cats).forEach(function(k){h+='<label class="f chk" style="flex-direction:row"><input type="checkbox" class="catck" value="'+esc(k)+'"'+(k==='同事'?'':' checked')+'> '+esc(k)+'（'+cats[k]+'）</label>';});
 h+='</div><button class="btn pri mt" data-act="cards-import">'+ic('download')+'開始匯入為 CRM 客戶</button></div></div>';
 $('cardPrev').innerHTML=h;
}
function normCo(s){return String(s||'').toLowerCase().replace(/\s+/g,'').replace(/[（）()·.,，、]/g,'').replace(/(股份有限公司|有限公司|有限責任公司|公司|coltd|ltd|inc|corp|corporation|limited)/g,'');}
function guessRole(t){t=String(t||'').toLowerCase();
 if(/採購|采购|資材|资材|purchas|buyer|procure|sourcing|scm|供應鏈|供应链/.test(t))return '採購';
 if(/研發|研发|rd|r&d|工程|engineer|硬體|硬件|fae|設計|设计|技術|技术|cto/.test(t))return 'RD';
 if(/業務|业务|sales|行銷|市场|marketing|bd|pm|產品|产品/.test(t))return '業務';
 if(/董事|總經理|总经理|ceo|coo|president|vp|副總|副总|總監|总监|director|負責人|负责人|老闆|老板|owner|founder|gm|協理|处长|處長|經理|经理|manager/.test(t))return '決策者';
 return '其他';}
function importCards(){
 var cats=[].slice.call(document.querySelectorAll('.catck')).filter(function(x){return x.checked;}).map(function(x){return x.value;});
 var nc=0,nk=0,uk=0,skip=0,kept=0,promoted=0,seenCard={};
 function promote(r){if(r&&r.sample){delete r.sample;r.updatedAt=Date.now();promoted++;return true;}return false;}
 var st=applyCards(CARD_BUF,function(cat){return cats.indexOf(cat)>=0;},{});
 nc=st.nc;nk=st.nk;uk=st.uk;skip=st.skip;kept=st.kept;promoted=st.promoted;
 closeModal();render();
 toast('名片同步完成：新增客戶 '+nc+'、新增聯絡人 '+nk+'、更新 '+uk+(promoted?'、範例轉正式 '+promoted:'')+(kept?'、保留 CRM 手動修改 '+kept:'')+(skip?'、略過無公司 '+skip:''),'ok');
}

/* ===================== OCR 確認交期單（Gemini Vision） ===================== */
function geminiKey(){var v=lsGet(GEMINI_KEY_STORE).trim();var m=v.match(/x-goog-api-key\s*:\s*['"]?([^\s'"\\]+)/i);if(m)v=m[1];return v.replace(/^['"]+|['"]+$/g,'').replace(/\s+/g,'');}
function geminiModel(){var m=lsGet(CRM_MODEL_STORE);return MODELS.some(function(x){return x[0]===m;})?m:DEFAULT_MODEL;}
var OCR={img:null,mime:'image/jpeg',items:[],doc:''};
var OCR_PROMPT=['You read supplier / factory delivery confirmation documents for an electronic components distributor (original factory lead-time replies, PO acknowledgements, packing lists, shipping notices, bills of lading, air waybills).',
'Return STRICT JSON only: { "docNo": "", "supplier": "", "items": [ { "partNo": "", "factoryDate": "YYYY-MM-DD", "transportMode": "船期|陸運|空運|", "qty": 0, "note": "" } ] }',
'Rules:','- One item per part number / line. "partNo" is the manufacturer part number exactly as printed (keep dashes and suffixes).',
'- "factoryDate": the confirmed factory delivery / ship / ETD / 交期 date, normalized to YYYY-MM-DD. If only month is shown use the 1st. If unknown use "".',
'- "transportMode": 船期 for sea/ocean/vessel/海運/船; 陸運 for truck/land/road/陸運/卡車; 空運 for air/flight/AWB/空運/快遞 courier; "" if not stated.',
'- "qty": confirmed quantity as a number (no commas). 0 if unknown.','- "note": PO number, invoice / B/L / AWB number or short remark for that line.',
'- Never invent values; leave "" when not printed.'].join('\n');
function openOcr(){
 var key=geminiKey();
 var h='';
 if(navigator.onLine===false)h+='<div class="warn-box" style="margin-bottom:12px">目前離線，OCR 需連網才能使用 Gemini 辨識。</div>';
 if(!key)h+='<div class="warn-box" style="margin-bottom:12px">尚未設定 Gemini API Key。請到 <a href="#" data-act="settings">設定</a> 貼上（與名片簿相同的 Key；同一網站會自動共用）。</div>';
 h+='<div class="info-box">拍攝或上傳「原廠交期回覆單／PO 確認／出貨單／提單」，AI 會擷取品番、原廠交期、運輸方式、數量與單號，確認後可自動新增或更新產銷追蹤表並標示「OCR 已確認 ✓」。</div>';
 h+='<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px"><label class="btn acc" style="flex:1">'+ic('camera')+'拍照<input type="file" id="ocrCam" accept="image/*" capture="environment" hidden></label><label class="btn" style="flex:1">'+ic('image')+'選擇圖片<input type="file" id="ocrFile" accept="image/*" hidden></label></div>';
 h+='<div id="ocrPrev"></div><div class="fg mt"><div class="f"><label>辨識模型</label><select id="ocrModel">'+MODELS.map(function(m){return '<option value="'+m[0]+'"'+(m[0]===geminiModel()?' selected':'')+'>'+esc(m[1])+'</option>';}).join('')+'</select></div><div class="f"><label>新增列預設 End User</label><select id="ocrEu">'+custOpts().map(function(c){return '<option value="'+c[0]+'">'+esc(c[1])+'</option>';}).join('')+'</select></div></div>';
 h+='<div id="ocrOut" class="mt"></div>';
 OCR={img:null,mime:'image/jpeg',items:[],doc:''};
 openModal('📷 OCR 確認交期單',h,'<button class="btn" data-act="modal-close">取消</button><button class="btn pri" id="ocrRun" data-act="ocr-run" disabled>開始辨識</button>',true);
}
function fileToJpeg(file){return new Promise(function(res,rej){var url=URL.createObjectURL(file);var im=new Image();im.onload=function(){var mx=1800,w=im.naturalWidth,h=im.naturalHeight,s=Math.min(1,mx/Math.max(w,h));var c=document.createElement('canvas');c.width=Math.round(w*s);c.height=Math.round(h*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(url);res(c.toDataURL('image/jpeg',0.88));};im.onerror=function(){URL.revokeObjectURL(url);rej(new Error('無法讀取圖片，請改用 JPG／PNG'));};im.src=url;});}
async function onOcrFile(file){if(!file)return;try{var d=await fileToJpeg(file);OCR.img=d.split(',')[1];$('ocrPrev').innerHTML='<img class="ocr-prev" src="'+d+'" alt="交期單預覽">';$('ocrRun').disabled=false;}catch(e){toast(e.message,'err');}}
function mapTransport(s){s=String(s||'');if(/船|海|sea|ocean|vessel/i.test(s))return '船期';if(/陸|卡車|truck|land|road/i.test(s))return '陸運';if(/空|air|awb|flight|快遞|courier|express/i.test(s))return '空運';return '';}
function normDate(s){s=String(s||'').trim();var m=s.match(/(\d{4})[\/\-.年](\d{1,2})[\/\-.月](\d{1,2})/);if(m)return m[1]+'-'+pad(+m[2])+'-'+pad(+m[3]);m=s.match(/(\d{4})[\/\-.年](\d{1,2})/);if(m)return m[1]+'-'+pad(+m[2])+'-01';return '';}
async function runOcr(){
 if(navigator.onLine===false){toast('目前離線，需連網才能 OCR 辨識','warn');return;}
 var key=geminiKey();if(!key){toast('請先在設定貼上 Gemini API Key','warn');return;}
 if(!OCR.img)return;
 var model=$('ocrModel').value;lsSet(CRM_MODEL_STORE,model);
 var tries=[model].concat(MODELS.map(function(m){return m[0];}).filter(function(m){return m!==model&&m!=='gemini-2.5-flash';}));
 $('ocrRun').disabled=true;$('ocrOut').innerHTML='<div class="empty">✨ Gemini 辨識中（'+esc(model)+'）…</div>';
 var out=null,lastErr='';
 for(var i=0;i<tries.length&&!out;i++){
  try{
   var resp=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(tries[i])+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({contents:[{role:'user',parts:[{text:OCR_PROMPT},{inline_data:{mime_type:'image/jpeg',data:OCR.img}}]}],generationConfig:{responseMimeType:'application/json',temperature:0}})});
   var txt=await resp.text();
   if(!resp.ok){var dm='';try{dm=JSON.parse(txt).error.message;}catch(e){}lastErr='HTTP '+resp.status+(dm?'：'+dm:'');if(resp.status===404||resp.status===400&&/model/i.test(dm))continue;if(resp.status===400&&/api key/i.test(dm)){lastErr='Gemini API Key 無效，請到設定重新貼上';break;}if(resp.status===429||resp.status>=500)continue;break;}
   var data=JSON.parse(txt),cand=data.candidates&&data.candidates[0];
   var t=cand&&cand.content&&cand.content.parts?cand.content.parts.map(function(p){return p.text||'';}).join(''):'';
   t=t.trim().replace(/^\x60{3}(?:json)?\s*/i,'').replace(/\s*\x60{3}$/,'');
   var a=t.indexOf('{'),b=t.lastIndexOf('}');out=JSON.parse(a>=0?t.slice(a,b+1):t);out._model=tries[i];
  }catch(e){lastErr=(e&&e.message)||String(e);out=null;}
 }
 $('ocrRun').disabled=false;
 if(!out){$('ocrOut').innerHTML='<div class="warn-box">OCR 辨識失敗：'+esc(lastErr)+'</div>';return;}
 var items=Array.isArray(out.items)?out.items:[out];
 OCR.doc=[out.docNo,out.supplier].filter(Boolean).join(' · ');
 OCR.items=items.map(function(it){return {partNo:String(it.partNo||'').trim().toUpperCase(),factoryDate:normDate(it.factoryDate),transport:mapTransport(it.transportMode),qty:num(it.qty),note:String(it.note||'').trim()};});
 if(!OCR.items.length){$('ocrOut').innerHTML='<div class="warn-box">沒有辨識到任何品番，請換一張更清晰的照片。</div>';return;}
 renderOcrItems(out._model);
}
function renderOcrItems(model){
 var h='<div class="sec-t">辨識結果（'+esc(model||'')+(OCR.doc?' · '+esc(OCR.doc):'')+'）— 請確認後套用</div>';
 OCR.items.forEach(function(it,i){
  var matches=S.tracking.filter(function(t){return String(t.partNo).toUpperCase()===it.partNo;});
  var others=S.tracking.filter(function(t){return String(t.partNo).toUpperCase()!==it.partNo;});
  var opts='<option value="new"'+(matches.length?'':' selected')+'>＋ 新增一列產銷追蹤</option>'+matches.map(function(t,j){return '<option value="'+esc(t.id)+'"'+(j===0?' selected':'')+'>★ 更新：'+esc(custName(t.endUserId))+' · '+esc(t.partNo)+' · '+esc(t.planMonth||'')+'</option>';}).join('')+others.map(function(t){return '<option value="'+esc(t.id)+'">更新：'+esc(custName(t.endUserId))+' · '+esc(t.partNo)+'</option>';}).join('');
  h+='<div class="ocr-item"><label class="f chk" style="margin-bottom:8px"><input type="checkbox" id="oi_use_'+i+'" checked> <b>第 '+(i+1)+' 筆</b> '+(matches.length?pill('找到 '+matches.length+' 筆相同品番','g'):pill('產銷表無此品番','y'))+'</label><div class="fg">'+
   '<div class="f"><label>品番</label><input id="oi_pn_'+i+'" value="'+esc(it.partNo)+'"></div>'+
   '<div class="f"><label>原廠交期</label><input type="date" id="oi_fd_'+i+'" value="'+esc(it.factoryDate)+'"></div>'+
   '<div class="f"><label>運輸方式</label><select id="oi_tr_'+i+'">'+['','船期','陸運','空運'].map(function(x){return '<option value="'+x+'"'+(x===it.transport?' selected':'')+'>'+(x||'（未辨識）')+'</option>';}).join('')+'</select></div>'+
   '<div class="f"><label>數量</label><input inputmode="decimal" id="oi_q_'+i+'" value="'+(it.qty||'')+'"></div>'+
   '<div class="f"><label>單號／摘要</label><input id="oi_n_'+i+'" value="'+esc(it.note)+'"></div>'+
   '<div class="f"><label>套用方式</label><select id="oi_t_'+i+'">'+opts+'</select></div></div></div>';
 });
 h+='<button class="btn pri" data-act="ocr-apply" style="width:100%;min-height:46px">'+ic('check')+'套用到產銷追蹤表（標示 OCR 已確認 ✓）</button>';
 $('ocrOut').innerHTML=h;
}
function applyOcr(){
 var eu=$('ocrEu')?$('ocrEu').value:'',n=0,u=0;
 OCR.items.forEach(function(_,i){
  if(!$('oi_use_'+i).checked)return;
  var pn=$('oi_pn_'+i).value.trim().toUpperCase(),fd=$('oi_fd_'+i).value,tr=$('oi_tr_'+i).value,q=numOrNull($('oi_q_'+i).value),note=$('oi_n_'+i).value.trim(),tg=$('oi_t_'+i).value;
  var ocr={confirmed:true,at:today(),note:[OCR.doc,note].filter(Boolean).join(' · ')};
  if(tg==='new'){var days=TRANSPORT[tr||'船期'];upsert('tracking',{id:uid('t'),endUserId:eu,partNo:pn,forecast:q,planMonth:thisMonth(),factoryDate:fd,transport:tr||'船期',transportDays:days,estShip:addDays(fd,days),estShipManual:false,actualMonth:'',actualShip:null,stock:null,note:'由 OCR 建立',ocr:ocr});n++;}
  else{var t=byId('tracking',tg);if(!t)return;t=Object.assign({},t);if(fd)t.factoryDate=fd;if(tr&&tr!==t.transport){t.transport=tr;t.transportDays=TRANSPORT[tr];}if(!t.estShipManual)t.estShip=addDays(t.factoryDate,t.transportDays==null?TRANSPORT[t.transport]:t.transportDays);if(q&&!num(t.forecast))t.forecast=q;t.ocr=ocr;upsert('tracking',t);u++;}
 });
 closeModal();if(R.view!=='tracking')go('tracking');else render();
 toast('OCR 套用完成：新增 '+n+' 筆、更新確認 '+u+' 筆','ok');
}
