
/* ===================== Settings ===================== */
function openSettings(){
 var tok=ghToken(),key=geminiKey();
 var h='<div class="sec-t">☁️ 雲端同步（GitHub 私人資料倉）</div>';
 h+='<div class="info-box" style="margin-bottom:12px">與名片簿使用<b>同一組 GitHub Token 與 Repo</b>（同一網站 jasonchu327.github.io 會自動共用，名片簿已設定就不用再貼）。CRM 資料存於 <b>'+esc(ghRepo())+' / '+esc(crmPath())+'</b>，名片讀取 <b>'+esc(cardsPath())+'</b>。'+(tok?'<br>✅ 已偵測到 Token':'<br>⚠️ 尚未設定 Token')+'</div>';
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
  case 'wipe':if(confirm('確定清除此裝置上的全部 CRM 資料？（雲端資料不受影響，下次同步會再下載）')){S=emptyData();S.sampleDismissed=true;persist();lsDel(CRM_LAST_SYNC);closeModal();render();toast('已清除本機資料');}break;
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
window.addEventListener('online',function(){updateNet();toast('已恢復網路連線','ok');});
window.addEventListener('offline',function(){updateNet();toast('目前離線，需連網才能雲端同步與 OCR','warn');});
var lastMobile=null;window.addEventListener('resize',function(){var m=isMobile();if(m!==lastMobile){lastMobile=m;render();}});
window.addEventListener('storage',function(e){if(e.key===LS_KEY&&e.newValue){try{S=normData(JSON.parse(e.newValue));render();}catch(x){}}});
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible'&&ghToken()&&navigator.onLine!==false&&autoSyncOn())syncNow(false);});

/* ===================== Init ===================== */
function init(){
 S=loadData();if(!lsGet(LS_KEY))persist();
 if(lsGet(LS_UI)==='c')document.body.classList.add('collapsed');
 var h=(location.hash||'').replace('#','');if(VIEWS[h])R.view=h;
 lastMobile=isMobile();
 updateNet();setSyncUi('ok');render();
 if(ghToken()&&navigator.onLine!==false)setTimeout(function(){syncNow(false);},700);
}
init();
window.HOWTEH_CRM={get data(){return S;},version:'1.0.0',clearSample:clearSample,syncNow:syncNow};
