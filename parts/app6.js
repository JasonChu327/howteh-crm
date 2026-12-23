
/* ===================== Settings ===================== */
function openSettings(){
 var tok=ghToken(),key=geminiKey();
 var h='<div class="sec-t">☁️ 雲端同步（GitHub 私人資料倉）</div>';
 h+='<div class="info-box" style="margin-bottom:12px">與名片簿使用<b>同一組 GitHub Token 與 Repo</b>（同一網站 jasonchu327.github.io 會自動共用，名片簿已設定就不用再貼）。貼上 Token 後，CRM 會在同步成功時把資料存到 <code>crm-data.json</code>；<b>是否已備份請看上方狀態標示，顯示「已同步」才代表 GitHub 已確認</b>。CRM 資料存於 <b>'+esc(ghRepo())+' / '+esc(crmPath())+'</b>，名片讀取 <b>'+esc(cardsPath())+'</b>。'+'<br>目前狀態：<b id="ghState">'+esc(cloudState().t)+'</b> — '+esc(cloudStateHint(cloudState()))+'</div>';
 h+='<div class="fg"><div class="f"><label>GitHub Repo（帳號/Repo）</label><input id="sRepo" value="'+esc(ghRepo())+'" placeholder="'+GH_DEFAULT_REPO+'" autocapitalize="off"></div>';
 h+='<div class="f"><label>CRM 資料檔路徑</label><input id="sPath" value="'+esc(crmPath())+'" autocapitalize="off"></div>';
 h+='<div class="f full"><label>GitHub Token（github_pat_ 開頭，需此 Repo 的 Contents：Read and write）</label><div style="display:flex;gap:6px"><input type="password" id="sTok" value="'+esc(tok)+'" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="貼上 GitHub Token" style="flex:1"><button class="btn" data-act="toggle-pw" data-id="sTok">顯示</button></div></div>';
 h+='<div class="f"><label>名片簿資料檔路徑</label><input id="sCards" value="'+esc(cardsPath())+'" autocapitalize="off"></div>';
 h+='<div class="f chk" style="align-self:end"><input type="checkbox" id="sAuto"'+(autoSyncOn()?' checked':'')+'><label for="sAuto">編輯後自動雲端同步</label></div></div>';
 h+='<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn pri" data-act="save-gh">儲存雲端設定</button><button class="btn" data-act="save-gh-sync">'+ic('sync')+'儲存並立即同步</button></div>';
 h+='<div class="sec-t" style="margin-top:22px">✨ Gemini AI 視覺辨識（OCR 交期單）</div>';
 h+='<div class="fg"><div class="f full"><label>Gemini API Key（以 x-goog-api-key 標頭送出，僅存在本機）'+(key?' ✅ 已設定':'')+'</label><div style="display:flex;gap:6px"><input type="password" id="sKey" value="'+esc(key)+'" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="貼上 Gemini API Key" style="flex:1"><button class="btn" data-act="toggle-pw" data-id="sKey">顯示</button></div></div>';
 h+='<div class="f"><label>預設辨識模型</label><select id="sModel">'+MODELS.map(function(m){return '<option value="'+m[0]+'"'+(m[0]===geminiModel()?' selected':'')+'>'+esc(m[1])+'</option>';}).join('')+'</select></div></div>';
 h+='<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn pri" data-act="save-key">儲存 Gemini 設定</button><button class="btn danger" data-act="clear-key">清除 Key</button></div>';
 h+='<div class="sec-t" style="margin-top:22px">🗂 資料管理</div><div style="display:flex;gap:8px;flex-wrap:wrap">';
 h+='<button class="btn" data-act="export-json">'+ic('download')+'匯出 JSON 備份</button><label class="btn">'+ic('upload')+'匯入 JSON 備份<input type="file" id="importJson" accept="application/json,.json" hidden></label>';
 h+=(hasSample()?'<button class="btn acc" data-act="clear-sample">清空範例資料</button>':'<button class="btn" data-act="load-sample">載入範例資料</button>')+'<button class="btn danger" data-act="wipe">清除本機全部資料</button></div>';
 h+='<div class="hint mt">本機資料：客戶 '+S.customers.length+'、聯絡人 '+S.contacts.length+'、拜訪 '+S.visits.length+'、產銷 '+S.tracking.length+'、品番 '+S.pricing.length+'、Request '+S.requests.length+'、訂單 '+S.orders.length+'、出貨 '+S.shipments.length+'、進出貨紀錄 '+S.inventoryTx.length+'、預算 '+S.budgets.length+'、安全庫存設定 '+S.stockSettings.length+'。範例資料不會上傳雲端。</div>';
 h+='<div class="hint mt">HOWTEH CRM V2 · <a href="'+BCB_URL+'" target="_blank" rel="noopener">名片簿 ↗</a> · <a href="https://github.com/JasonChu327/howteh-crm" target="_blank" rel="noopener">GitHub</a></div>';
 openModal('設定',h,'<button class="btn" data-act="modal-close">關閉</button>');
}
function saveGh(){
 var repo=$('sRepo').value.trim()||GH_DEFAULT_REPO;
 if(repo.replace(/^https?:\/\/github\.com\//i,'').split('/').filter(Boolean).length!==2){toast('Repo 格式請填「帳號/Repo」','warn');return false;}
 lsSet(GH_REPO_STORE,repo);lsSet(CRM_PATH_STORE,$('sPath').value.trim()||DEFAULT_CRM_PATH);lsSet(GH_CARDS_PATH_STORE,$('sCards').value.trim()||DEFAULT_CARDS_PATH);
 var t=normalizeGhToken($('sTok').value);if(t)lsSet(GH_TOKEN_STORE,t);else lsDel(GH_TOKEN_STORE);
 lsSet(CRM_AUTOSYNC,$('sAuto').checked?'1':'0');setSyncUi('ok');toast('已儲存雲端設定','ok');return true;
}
function exportJson(){var blob=new Blob([JSON.stringify(Object.assign({exportedAt:new Date().toISOString()},cloudPayload(),{collections:(function(){var c={};COLS.forEach(function(k){c[k]=S[k];});return c;})()}),null,1)],{type:'application/json'});var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='HOWTEH_CRM_backup_'+stamp()+'.json';document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},1500);toast('已匯出 JSON 備份','ok');}
function importJsonFile(file){var r=new FileReader();r.onload=function(){try{var d=JSON.parse(r.result);var n=normData(d);if(!COLS.some(function(c){return n[c].length;}))throw new Error('檔案內沒有 CRM 資料');S=mergeData(S,{deleted:n.deleted,collections:(function(){var c={};COLS.forEach(function(k){c[k]=n[k];});return c;})()});persist();scheduleSync();closeModal();render();toast('已匯入並合併 JSON 備份','ok');}catch(e){toast('匯入失敗：'+e.message,'err');}};r.readAsText(file);}
function clearSample(){if(!confirm('確定清空所有範例資料？（你自己新增或從名片簿同步的資料會保留）'))return;COLS.forEach(function(c){S[c]=S[c].filter(function(r){return !r.sample;});});S.sampleDismissed=false;persist();R.cust=null;R.custDetail=false;closeModal();render();toast('已清空範例資料，可按「從名片簿同步客戶」匯入正式資料','ok');}

/* ===================== Global search ===================== */
function gsearch(q){
 q=String(q||'').trim();var box=$('gres');if(!q){box.className='gres';box.innerHTML='';return;}
 var res=[];
 S.customers.forEach(function(c){if(match(q,[c.name,c.endUserType,c.industry]))res.push(['客戶',c.name,c.industry||'','cust',c.id]);});
 S.contacts.forEach(function(k){if(match(q,[k.name,k.title,k.email,k.phone,k.mobile]))res.push(['聯絡人',k.name+(k.title?' · '+k.title:''),custName(k.customerId),'contact',k.customerId]);});
 var seen={};S.pricing.concat(S.tracking).forEach(function(p){if(p.partNo&&!seen[p.partNo]&&match(q,[p.partNo,p.spec,p.brand])){seen[p.partNo]=1;res.push(['品番',p.partNo,p.spec||'','part',p.partNo]);}});
 S.orders.forEach(function(o){if(match(q,[o.orderNo]))res.push(['訂單',o.orderNo,custName(o.customerId)+' · '+o.partNo,'order',o.orderNo]);});
 box.innerHTML=res.length?res.slice(0,14).map(function(r){return '<div class="gi" data-act="gpick" data-k="'+r[3]+'" data-id="'+esc(r[4])+'"><span class="gk">'+r[0]+'</span><div><div>'+esc(r[1])+'</div><div class="hint">'+esc(r[2])+'</div></div></div>';}).join(''):'<div class="gi muted">找不到「'+esc(q)+'」</div>';
 box.className='gres show';
}
function gpick(k,id){$('gres').className='gres';$('gq').value='';document.body.classList.remove('msearch');
 if(k==='cust')go('customers',{cust:id,tab:'overview'});else if(k==='contact')go('customers',{cust:id,tab:'org'});else if(k==='part'){R.f['pr.q']=id;R.f['trk.q']=id;go(byPart(S.pricing,id)?'pricing':'tracking');}else if(k==='order')go('orders',{q:''}),R.f['ord.q']=id,render();}

/* ===================== Events ===================== */
document.addEventListener('click',function(e){
 var el=e.target.closest('[data-act]');
 if(!el){if(!e.target.closest('.gsearch'))$('gres').className='gres';return;}
 var a=el.getAttribute('data-act'),id=el.getAttribute('data-id'),t=el.getAttribute('data-t');
 if(a==='mback'){if(e.target===el)closeModal();return;}
 if(el.tagName==='A'&&a!=='settings')return;
 e.preventDefault();
 switch(a){
  case 'nav':if(id==='customers'&&isMobile())R.custDetail=false;closeModal();go(id);break;
  case 'open-cust':closeModal();R.cust=id;R.custDetail=true;R.custTab=el.getAttribute('data-tab')||(R.view==='customers'?R.custTab:'overview');if(R.view!=='customers')go('customers',{cust:id});else{render();if(isMobile())window.scrollTo(0,0);}break;
  case 'cust-tab':R.custTab=id;render();break;
  case 'cust-back':R.custDetail=false;render();break;
  case 'new':var p=el.getAttribute('data-p');var pre={};if(p){if(t==='contacts'||t==='visits')pre.customerId=p;}else if(R.view==='customers'&&R.cust&&(t==='visits'||t==='contacts'))pre.customerId=R.cust;if(t==='visits'&&!pre.customerId&&S.customers[0])pre.customerId=custOpts()[0][0];if(t==='contacts'&&!pre.customerId&&S.customers[0])pre.customerId=custOpts()[0][0];openForm(t,null,pre);break;
  case 'edit':openForm(t,id);break;
  case 'del':delRec(t,id);break;
  case 'form-save':saveForm();break;
  case 'modal-close':closeModal();break;
  case 'margin-by':R.marginBy=id;render();break;
  case 'sync':syncNow(true);break;
  case 'settings':closeModal();openSettings();break;
  case 'net-status':onNetTap();break;
  case 'cardsync':closeModal();openCardSync();break;
  case 'cards-local':previewCards(localCards(),'本機名片簿');break;
  case 'cards-cloud':loadCloudCards();break;
  case 'cards-import':importCards();break;
  case 'ocr':closeModal();openOcr();break;
  case 'ocr-run':runOcr();break;
  case 'ocr-apply':applyOcr();break;
  case 'clear-sample':clearSample();break;
  case 'dismiss-sample':S.sampleDismissed=true;persist();render();break;
  case 'load-sample':var sd=sampleData();COLS.forEach(function(c){S[c]=S[c].filter(function(r){return !r.sample;}).concat(sd[c]);});S.sampleDismissed=false;persist();closeModal();render();toast('已載入範例資料','ok');break;
  case 'wipe':if(confirm('確定清除此裝置上的全部 CRM 資料？（雲端資料不受影響，下次同步會再下載）')){S=emptyData();S.sampleDismissed=true;persist();lsDel(CRM_LAST_SYNC);clearSyncOk();closeModal();render();toast('已清除本機資料');}break;
  case 'toggle-pw':var inp=$(id);inp.type=inp.type==='password'?'text':'password';el.textContent=inp.type==='password'?'顯示':'隱藏';break;
  case 'save-gh':saveGh();break;
  case 'save-gh-sync':if(saveGh()){closeModal();syncNow(true);}break;
  case 'save-key':var k=$('sKey').value.trim();var m=k.match(/x-goog-api-key\s*:\s*['"]?([^\s'"\\]+)/i);if(m)k=m[1];k=k.replace(/^['"]+|['"]+$/g,'').replace(/\s+/g,'');if(k)lsSet(GEMINI_KEY_STORE,k);lsSet(CRM_MODEL_STORE,$('sModel').value);toast(k?'已儲存 Gemini 設定':'已儲存模型設定','ok');break;
  case 'clear-key':if(confirm('清除 Gemini Key？（名片簿也會一併清除，因為兩者共用）')){lsDel(GEMINI_KEY_STORE);$('sKey').value='';toast('已清除 Gemini Key');}break;
  case 'export-json':exportJson();break;
  case 'csv-orders':csvOrders();break;
  case 'csv-margin':csvMargin();break;
  case 'csv-tracking':csvTracking();break;
  case 'csv-pricing':csvPricing();break;
  case 'rail-toggle':document.body.classList.toggle('collapsed');lsSet(LS_UI,document.body.classList.contains('collapsed')?'c':'');break;
  case 'toggle-search':document.body.classList.toggle('msearch');if(document.body.classList.contains('msearch'))$('gq').focus();break;
  case 'gpick':gpick(el.getAttribute('data-k'),id);break;
  case 'home':go('dashboard');break;
 }
});
document.addEventListener('input',function(e){
 var t=e.target;
 if(t.id==='gq'){gsearch(t.value);return;}
 var fk=t.getAttribute('data-filter');if(fk){R.f[fk]=t.value;render();return;}
 if(t.closest&&t.closest('#fform')&&t.name&&t.tagName!=='SELECT'&&t.type!=='checkbox')onFormChange(t.name);
});
document.addEventListener('change',function(e){
 var t=e.target;
 var fs=t.getAttribute('data-fsel');if(fs){R.f[fs]=t.value;render();return;}
 if(t.closest&&t.closest('#fform')&&t.name&&(t.tagName==='SELECT'||t.type==='checkbox'||t.type==='date'||t.type==='month'))onFormChange(t.name);
 if(t.id==='ocrCam'||t.id==='ocrFile')onOcrFile(t.files&&t.files[0]);
 if(t.id==='cardsFile'&&t.files&&t.files[0]){var r=new FileReader();r.onload=function(){try{previewCards(cardsFrom(JSON.parse(r.result)),t.files[0].name);}catch(x){toast('讀取失敗：'+x.message,'err');}};r.readAsText(t.files[0]);}
 if(t.id==='importJson'&&t.files&&t.files[0])importJsonFile(t.files[0]);
});
document.addEventListener('keydown',function(e){if(e.key==='Escape'){if($('modalRoot').innerHTML)closeModal();$('gres').className='gres';}});
window.addEventListener('online',function(){refreshSyncUi();toast('已恢復網路連線','ok');if(ghToken()&&dirty)scheduleSync();});
window.addEventListener('offline',function(){refreshSyncUi();toast('目前離線，需連網才能雲端同步與 OCR','warn');});
var lastMobile=null;window.addEventListener('resize',function(){var m=isMobile();if(m!==lastMobile){lastMobile=m;render();}});
window.addEventListener('storage',function(e){if(e.key===GH_REPO_STORE||e.key===CRM_PATH_STORE){refreshSyncUi();return;}if(e.key===BCB_LOCAL_KEY){setTimeout(function(){autoCardSync({cloud:false});},50);return;}if(e.key===GH_TOKEN_STORE){syncFailMsg='';refreshSyncUi();render();if(e.newValue)setTimeout(function(){syncNow(false);},300);return;}if(e.key===LS_KEY&&e.newValue){try{S=normData(JSON.parse(e.newValue));render();}catch(x){}}});
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible'&&ghToken()&&navigator.onLine!==false&&autoSyncOn())syncNow(false);});

/* ===================== Init ===================== */
function init(){
 S=loadData();if(!lsGet(LS_KEY))persist();
 if(lsGet(LS_UI)==='c')document.body.classList.add('collapsed');
 var h=(location.hash||'').replace('#','');if(VIEWS[h])R.view=h;
 lastMobile=isMobile();
 updateNet();setSyncUi('ok');render();
 autoCardSync({cloud:false});
 handleFromCard();
 if(ghToken()&&navigator.onLine!==false)setTimeout(function(){syncNow(false);},700);
 else if(FROM_CARD)setTimeout(function(){autoCardSync({cloud:false});},100);
 document.addEventListener('visibilitychange',function(){if(!document.hidden)autoCardSync({cloud:false});});
}

/* ===================== 名片簿 ⇄ CRM 自動連結 ===================== */
var FROM_CARD=(function(){try{return new URLSearchParams(location.search).get('fromCard')||'';}catch(e){return '';}})();
function crmCardGone(cid,card){
 // 使用者在 CRM 刪掉由這張名片建立的聯絡人／客戶時，delRec 會記下 'card:<cardId>'；之後名片若有更新才會再次自動匯入
 var t=Number((S.deleted||{})['card:'+cid])||0;
 if(!t)return false;
 var u=Number(card&&card.updatedAt)||0;
 return u<=t;
}
var CARD_LINKS_KEY='crm_card_links';
function cardLinks(){try{var o=JSON.parse(lsGet(CARD_LINKS_KEY)||'{}');return o&&typeof o==='object'?o:{};}catch(e){return {};}}
function rememberCardLinks(touched){if(!touched||!touched.length)return;var L=cardLinks(),ch=false;touched.forEach(function(t){if(!t.cardId)return;var o=L[t.cardId];if(!o||o.contactId!==t.contactId||o.customerId!==t.customerId){L[t.cardId]={contactId:t.contactId,customerId:t.customerId};ch=true;}});if(ch)lsSet(CARD_LINKS_KEY,JSON.stringify(L));}
function cardTombFilter(list,deleted){deleted=deleted&&typeof deleted==='object'?deleted:{};return list.filter(function(c){if(!c||typeof c!=='object')return false;var t=Number(deleted[String(c.id)])||0;if(!t)return true;var u=Number(c.updatedAt)||Number(c.createdAt)||0;return u>t;});}
function mergeCardLists(a,b){var m={},order=[];[a,b].forEach(function(arr){(arr||[]).forEach(function(c){if(!c||typeof c!=='object')return;var id=String(c.id||'');if(!id){order.push(c);return;}var p=m[id];if(!p){m[id]=c;order.push(id);return;}var pu=Number(p.updatedAt)||Number(p.createdAt)||0,cu=Number(c.updatedAt)||Number(c.createdAt)||0;if(cu>=pu)m[id]=c;});});return order.map(function(x){return typeof x==='string'?m[x]:x;});}
var autoCardBusy=false,autoCardCloudAt=0;
async function autoCardSync(opts){
 opts=opts||{};
 if(autoCardBusy)return;
 autoCardBusy=true;
 try{
  var local=localCards(),cloud=[],cloudDeleted={};
  if(opts.cloud&&ghToken()&&navigator.onLine!==false&&Date.now()-autoCardCloudAt>1500){
   autoCardCloudAt=Date.now();
   try{var f=await ghGet(cardsPath(),ghToken());if(f.exists&&f.data){cloud=cardsFrom(f.data);if(!Array.isArray(f.data)&&f.data.deleted)cloudDeleted=f.data.deleted;}}catch(e){}
  }
  var list=cardTombFilter(mergeCardLists(local,cloud),cloudDeleted);
  if(!list.length)return;
  var before=JSON.stringify([S.customers.length,S.contacts.length]);
  var st=applyCards(list,function(cat){return cat!=='同事'||(FROM_CARD&&false);},{auto:true});
  rememberCardLinks(st.touched);
  if(st.nk||st.nc||st.uk||st.promoted){render();}
  if(st.nk>0)toast('已自動從名片簿同步 '+st.nk+' 筆名片至 CRM','ok');
  if(FROM_CARD)locateFromCard(false);
 }catch(e){}
 finally{autoCardBusy=false;}
}
function findContactForCard(cid){
 var k=S.contacts.find(function(x){return String(x.cardId||'')===String(cid);});
 if(k)return k;
 var l=cardLinks()[cid];
 if(l&&l.contactId)return byId('contacts',l.contactId);
 return null;
}
var fromCardDone=false;
function locateFromCard(final){
 if(!FROM_CARD||fromCardDone)return;
 var k=findContactForCard(FROM_CARD);
 if(k&&byId('customers',k.customerId)){fromCardDone=true;go('customers',{cust:k.customerId,tab:'org'});return;}
 if(!final)return;
 // 尚未匯入：可能是「同事」分類或名片在雲端；強制匯入這一張
 var card=localCards().find(function(c){return String(c.id)===String(FROM_CARD);});
 if(card){
  if(!String(card.company||'').trim()){fromCardDone=true;toast('這張名片沒有公司名稱，CRM 無法自動建立客戶，請先在名片簿補上公司。','warn');return;}
  var st=applyCards([card],function(){return true;},{});rememberCardLinks(st.touched);
  k=findContactForCard(FROM_CARD);
  if(k){fromCardDone=true;go('customers',{cust:k.customerId,tab:'org'});if(st.nk)toast('已從名片簿加入 CRM','ok');return;}
 }
 if(ghToken()&&navigator.onLine!==false){
  ghGet(cardsPath(),ghToken()).then(function(f){
   if(fromCardDone)return;fromCardDone=true;
   var arr=[];try{arr=f.exists?cardsFrom(f.data):[];}catch(e){}
   var c2=arr.find(function(c){return c&&String(c.id)===String(FROM_CARD);});
   if(c2&&String(c2.company||'').trim()){var st2=applyCards([c2],function(){return true;},{});rememberCardLinks(st2.touched);var k2=findContactForCard(FROM_CARD);if(k2){go('customers',{cust:k2.customerId,tab:'org'});return;}}
   toast('找不到這張名片對應的 CRM 客戶（名片可能已刪除或沒有公司名稱）','warn');
  }).catch(function(){fromCardDone=true;toast('找不到這張名片對應的 CRM 客戶','warn');});
  return;
 }
 fromCardDone=true;toast('找不到這張名片對應的 CRM 客戶（名片可能已刪除或沒有公司名稱）','warn');
}
function handleFromCard(){if(!FROM_CARD)return;locateFromCard(false);setTimeout(function(){locateFromCard(true);},900);}
function cloudHintHtml(){
 if(ghToken())return '';
 return '<div class="cloud-hint" id="cloudHint"><span>☁️</span><span><b>尚未設定 GitHub Token，目前資料只存在這個瀏覽器</b>（清除瀏覽器資料就會不見）。在 <a href="../business-card-book/">名片簿</a> 或 <a role="button" data-act="settings">CRM 設定</a> 任一邊貼上 Token 一次，兩個 App 才能雲端同步（同步成功才會備份；私人庫 JasonChu327/business-card-data：cards.json＋crm-data.json）。</span></div>';
}
init();
window.HOWTEH_CRM={get data(){return S;},version:'1.0.0',clearSample:clearSample,syncNow:syncNow};
