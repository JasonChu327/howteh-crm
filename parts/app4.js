
/* ===================== Modal & Forms ===================== */
function openModal(title,body,foot,wide){
 $('modalRoot').innerHTML='<div class="mback" data-act="mback"><div class="modal'+(wide?' wide':'')+'" role="dialog"><div class="mh"><h3>'+esc(title)+'</h3><button class="ibtn x" data-act="modal-close" title="關閉">'+ic('close',22)+'</button></div><div class="mb" id="mbody">'+body+'</div>'+(foot?'<div class="mf">'+foot+'</div>':'')+'</div></div>';
 document.body.style.overflow='hidden';
}
function closeModal(){$('modalRoot').innerHTML='';document.body.style.overflow='';}
function partOpts(){return S.pricing.map(function(p){return p.partNo;}).filter(function(v,i,a){return v&&a.indexOf(v)===i;}).sort();}
function contactOpts(cid,exclude){return S.contacts.filter(function(k){return k.customerId===cid&&k.id!==exclude;}).map(function(k){return [k.id,k.name+(k.title?'（'+k.title+'）':'')];});}
var FORMS={
 customers:{t:'客戶',fields:[
  {k:'name',l:'公司名稱',req:1,full:1},{k:'type',l:'類型',type:'select',opts:CTYPES,def:'客戶'},{k:'industry',l:'產業',type:'select',opts:INDUSTRIES,def:'其他'},
  {k:'endUserType',l:'End User 屬性',ph:'例如：車用 Tier 1／品牌商／EMS'},{k:'owner',l:'負責業務',def:'Jason'},{k:'phone',l:'電話',type:'tel'},{k:'website',l:'網站'},
  {k:'address',l:'地址',full:1},{k:'note',l:'備註',type:'textarea',full:1}]},
 contacts:{t:'聯絡人',fields:[
  {k:'customerId',l:'所屬客戶',type:'select',opts:function(){return custOpts();},req:1,full:1},
  {k:'name',l:'姓名',req:1},{k:'title',l:'職稱'},{k:'dept',l:'部門'},{k:'role',l:'角色層級',type:'select',opts:ROLES,def:'其他'},
  {k:'managerId',l:'直屬主管',type:'select',opts:function(v){return [['','（無／最上層）']].concat(contactOpts(v.customerId,v.id));},dep:'customerId',full:1},
  {k:'phone',l:'電話',type:'tel'},{k:'mobile',l:'手機',type:'tel'},{k:'email',l:'Email',type:'email',full:1},{k:'address',l:'地址（與名片同步）',full:1},{k:'note',l:'備註',type:'textarea',full:1}]},
 visits:{t:'拜訪報告',fields:[
  {k:'customerId',l:'客戶',type:'select',opts:function(){return custOpts();},req:1},{k:'date',l:'拜訪日期',type:'date',def:today,req:1},
  {k:'contactId',l:'拜訪對象',type:'select',opts:function(v){return [['','（未指定）']].concat(contactOpts(v.customerId));},dep:'customerId'},{k:'topic',l:'議題分類',type:'select',opts:TOPICS,def:'新案開發'},
  {k:'summary',l:'拜訪重點摘要',type:'textarea',full:1,req:1},{k:'nextStep',l:'下一步待辦',type:'textarea',full:1},
  {k:'followUp',l:'下次追蹤日',type:'date'},{k:'done',l:'追蹤事項已完成',type:'check'}]},
 tracking:{t:'產銷追蹤',fields:[
  {k:'endUserId',l:'End User',type:'select',opts:function(){return [['','（請選擇）']].concat(custOpts());},req:1},
  {k:'partNo',l:'品番',list:'partList',req:1,ph:'可輸入或從成本賣價表選取'},
  {k:'forecast',l:'Forecast（數量）',type:'number'},{k:'planMonth',l:'預計接單（月份）',type:'month',def:thisMonth},
  {k:'factoryDate',l:'原廠交期',type:'date'},{k:'transport',l:'運輸方式',type:'select',opts:['船期','陸運','空運'],def:'船期'},
  {k:'transportDays',l:'運輸天數（可自訂）',type:'number',def:function(){return 21;}},{k:'estShip',l:'預計出貨（自動推算）',type:'date'},
  {k:'estShipManual',l:'手動微調預計出貨（不自動推算）',type:'check',full:1},
  {k:'actualMonth',l:'實際接單月份',type:'month'},{k:'actualShip',l:'實際出貨',type:'number'},{k:'stock',l:'備庫存',type:'number'},
  {k:'note',l:'備註',type:'textarea',full:1}],calc:calcTracking},
 pricing:{t:'成本賣價',fields:[
  {k:'partNo',l:'品番',req:1},{k:'brand',l:'原廠品牌'},{k:'spec',l:'品名規格',full:1},
  {k:'currency',l:'幣別',type:'select',opts:['USD','TWD','RMB'],def:'USD'},{k:'rate',l:'匯率（換算台幣）',type:'number',def:function(){return CURRENCY_RATE.USD;}},
  {k:'cost',l:'進貨成本',type:'number'},{k:'price',l:'客戶賣價',type:'number'},{k:'effective',l:'生效日',type:'date',def:today},
  {k:'note',l:'備註',type:'textarea',full:1}],calc:calcPricing},
 requests:{t:'客戶 Request',fields:[
  {k:'customerId',l:'客戶',type:'select',opts:function(){return [['','（請選擇）']].concat(custOpts());},req:1},
  {k:'partNo',l:'品番',list:'partList',req:1},{k:'qty',l:'需求數量',type:'number',req:1},{k:'wantDate',l:'希望交期',type:'date'},
  {k:'status',l:'狀態',type:'select',opts:REQ_STATUS,def:'待確認'},{k:'note',l:'備註',type:'textarea',full:1}],calc:calcRequest},
 orders:{t:'訂單',fields:[
  {k:'orderNo',l:'訂單編號',req:1,def:function(){return 'SO-'+thisMonth().replace('-','')+'-'+pad3(S.orders.length+1);}},
  {k:'status',l:'狀態',type:'select',opts:ORDER_STATUS,def:'已接單'},
  {k:'customerId',l:'客戶',type:'select',opts:function(){return [['','（請選擇）']].concat(custOpts());},req:1},
  {k:'endUserId',l:'End User',type:'select',opts:function(){return [['','（同客戶）']].concat(custOpts());}},
  {k:'partNo',l:'品番',list:'partList',req:1},{k:'month',l:'接單月份',type:'month',def:thisMonth},
  {k:'qty',l:'實際出貨量',type:'number'},{k:'stockOffset',l:'備庫存扣抵',type:'number'},
  {k:'unitPrice',l:'成交單價（NT$）',type:'number'},{k:'unitCost',l:'進貨成本（NT$，自動帶入）',type:'number'},
  {k:'note',l:'備註',type:'textarea',full:1}],calc:calcOrder}
};
function pad3(n){return ('00'+n).slice(-3);}
var FORM_CTX=null;
function fieldHtml(f,v){
 var val=v[f.k];if(val==null)val='';
 var id='fld_'+f.k,lab='<label for="'+id+'">'+esc(f.l)+(f.req?' <span class="req">*</span>':'')+'</label>';
 if(f.type==='check')return '<div class="f chk'+(f.full?' full':'')+'"><input type="checkbox" id="'+id+'" name="'+f.k+'"'+(val?' checked':'')+'><label for="'+id+'">'+esc(f.l)+'</label></div>';
 var inner;
 if(f.type==='select'){var o=typeof f.opts==='function'?f.opts(v):f.opts;inner='<select id="'+id+'" name="'+f.k+'">'+o.map(function(x){var ov=Array.isArray(x)?x[0]:x,ot=Array.isArray(x)?x[1]:x;return '<option value="'+esc(ov)+'"'+(String(val)===String(ov)?' selected':'')+'>'+esc(ot)+'</option>';}).join('')+'</select>';}
 else if(f.type==='textarea')inner='<textarea id="'+id+'" name="'+f.k+'" placeholder="'+esc(f.ph||'')+'">'+esc(val)+'</textarea>';
 else inner='<input id="'+id+'" name="'+f.k+'" type="'+(f.type==='number'?'text':(f.type||'text'))+'"'+(f.type==='number'?' inputmode="decimal"':'')+(f.list?' list="'+f.list+'" autocapitalize="characters"':'')+' placeholder="'+esc(f.ph||'')+'" value="'+esc(val)+'" autocomplete="off">';
 return '<div class="f'+(f.full?' full':'')+'" data-fk="'+f.k+'">'+lab+inner+'</div>';
}
function openForm(type,id,preset){
 var F=FORMS[type],rec=id?byId(type,id):null;
 var v=rec?JSON.parse(JSON.stringify(rec)):{};
 if(!rec){F.fields.forEach(function(f){if(f.def!=null)v[f.k]=typeof f.def==='function'?f.def():f.def;});Object.assign(v,preset||{});}
 FORM_CTX={type:type,id:id,v:v};
 var h='<form id="fform" class="fg" onsubmit="return false">'+F.fields.map(function(f){return fieldHtml(f,v);}).join('')+(F.calc?'<div class="calc" id="fcalc"></div>':'')+'</form><datalist id="partList">'+partOpts().map(function(p){return '<option value="'+esc(p)+'">';}).join('')+'</datalist>';
 openModal((rec?'編輯':'新增')+F.t,h,(rec?'<button class="btn danger" data-act="del" data-t="'+type+'" data-id="'+esc(rec.id)+'" style="margin-right:auto">'+ic('trash')+'刪除</button>':'')+'<button class="btn" data-act="modal-close">取消</button><button class="btn pri" data-act="form-save">儲存</button>');
 if(F.calc)F.calc(readForm(),null);
}
function readForm(){
 var F=FORMS[FORM_CTX.type],v=Object.assign({},FORM_CTX.v),form=$('fform');
 F.fields.forEach(function(f){var el=form.elements[f.k];if(!el)return;if(f.type==='check')v[f.k]=el.checked;else if(f.type==='number')v[f.k]=numOrNull(el.value);else v[f.k]=String(el.value).trim();});
 if(v.partNo)v.partNo=String(v.partNo).toUpperCase();
 return v;
}
function setField(k,val){var el=$('fform')&&$('fform').elements[k];if(!el)return;if(el.type==='checkbox')el.checked=!!val;else el.value=val==null?'':val;}
function onFormChange(name){
 if(!FORM_CTX)return;var F=FORMS[FORM_CTX.type],v=readForm();
 F.fields.forEach(function(f){if(f.dep===name){var w=$('fform').querySelector('[data-fk="'+f.k+'"]');if(w){var tmp=document.createElement('div');v[f.k]='';tmp.innerHTML=fieldHtml(f,v);w.replaceWith(tmp.firstChild);}}});
 if(F.calc)F.calc(readForm(),name);
}
function calcTracking(v,ch){
 if(ch==='transport'){v.transportDays=TRANSPORT[v.transport]||0;setField('transportDays',v.transportDays);}
 var days=v.transportDays==null?(TRANSPORT[v.transport]||0):v.transportDays;
 var auto=addDays(v.factoryDate,days);
 if(!v.estShipManual&&(ch==='transport'||ch==='transportDays'||ch==='factoryDate'||ch==null||ch==='estShipManual')){if(auto)setField('estShip',auto);}
 if(ch==='estShip'&&v.estShip&&v.estShip!==auto){setField('estShipManual',true);}
 var a=v.actualShip,f=num(v.forecast),rate=f>0&&a!=null?a/f:null;
 var p=priceOf(v.partNo);
 $('fcalc').innerHTML='<span>預計出貨 = 原廠交期 '+esc(v.factoryDate||'—')+' + '+esc(v.transport||'')+' '+days+' 天 = <b>'+esc(auto||'—')+'</b></span><span>Forecast 達成率：<b>'+pct(rate)+'</b></span><span>差異數：<b>'+(a==null?'—':fmt(a-f))+'</b></span>'+(p?'<span>成本賣價：'+esc(p.brand||'')+' '+esc(p.currency)+' '+fmtP(p.cost)+' / '+fmtP(p.price)+'</span>':(v.partNo?'<span class="muted">此品番尚未建立成本賣價</span>':''));
}
function calcPricing(v,ch){
 if(ch==='currency'){v.rate=CURRENCY_RATE[v.currency]||1;setField('rate',v.rate);}
 var c=priceCalc(v);
 $('fcalc').innerHTML='<span>單位毛利：<b>'+esc(v.currency||'')+' '+fmtP(r4(c.um))+'</b></span><span>毛利率：<b>'+pct(c.gm)+'</b></span><span>台幣成本：<b>NT$ '+fmtP(r4(c.costT))+'</b></span><span>台幣賣價：<b>NT$ '+fmtP(r4(c.priceT))+'</b></span>';
}
function calcRequest(v,ch){
 var c=reqCalc(v);
 if(ch==='partNo'||ch==='qty'){if(FORM_CTX&&!FORM_CTX.id&&v.qty){setField('status',c.gap>=0?'備庫存充足可交':'需催原廠');}}
 $('fcalc').innerHTML='<span>目前備庫存（自動帶入）：<b>'+fmt(c.stock)+'</b></span><span>'+(c.gap<0?'缺口':'餘裕')+'：<b class="'+(c.gap<0?'red':'green')+'">'+fmt(Math.abs(c.gap))+'</b></span><span>最近預計出貨：<b>'+esc(c.next||'—')+'</b></span>'+(c.gap<0?'<span class="red">建議狀態：需催原廠</span>':'<span class="green">建議狀態：備庫存充足可交</span>');
}
function calcOrder(v,ch){
 var p=priceOf(v.partNo);
 if(ch==='partNo'&&p){setField('unitCost',r4(p.cost*num(p.rate||1)));if(v.unitPrice==null)setField('unitPrice',r4(p.price*num(p.rate||1)));v=readForm();}
 if(ch==='customerId'&&!v.endUserId){}
 var c=orderCalc(v);
 $('fcalc').innerHTML='<span>營收：<b>'+money(c.rev)+'</b></span><span>總成本：<b>'+money(c.cost)+'</b></span><span>毛利額：<b class="'+(c.gp<0?'red':'')+'">'+money(c.gp)+'</b></span><span>毛利率：<b>'+pct(c.gm)+'</b></span>'+(p?'<span class="muted">成本賣價表：'+esc(p.currency)+' '+fmtP(p.cost)+' / '+fmtP(p.price)+' × '+fmtP(p.rate)+'</span>':(v.partNo?'<span class="red">此品番尚未建立成本賣價，請手動輸入成本</span>':''));
}
function saveForm(){
 var F=FORMS[FORM_CTX.type],v=readForm();
 for(var i=0;i<F.fields.length;i++){var f=F.fields[i];if(f.req&&(v[f.k]==null||v[f.k]==='')){toast('請填寫「'+f.l+'」','warn');var el=$('fld_'+f.k);if(el)el.focus();return;}}
 if(FORM_CTX.type==='tracking'){var d=v.transportDays==null?(TRANSPORT[v.transport]||0):v.transportDays;v.transportDays=d;if(!v.estShipManual)v.estShip=addDays(v.factoryDate,d);}
 if(FORM_CTX.type==='orders'){if(!v.endUserId)v.endUserId=v.customerId;var p=priceOf(v.partNo);if(v.unitCost==null&&p)v.unitCost=r4(p.cost*num(p.rate||1));if(v.unitPrice==null&&p)v.unitPrice=r4(p.price*num(p.rate||1));}
 if(FORM_CTX.type==='requests'&&!v.createdAt)v.createdAt=today();
 if(!v.id)v.id=uid(FORM_CTX.type.slice(0,1));
 upsert(FORM_CTX.type,v);
 var t=FORM_CTX.type;closeModal();
 if(t==='customers'){R.cust=v.id;if(R.view!=='customers')go('customers',{cust:v.id,tab:'overview'});else{R.custDetail=true;render();}}else render();
 toast('已儲存'+F.t,'ok');
}
function delRec(type,id){
 var r=byId(type,id);if(!r)return;
 var name=r.name||r.partNo||r.orderNo||r.date||'';
 var msg='確定刪除此'+FORMS[type].t+(name?'「'+name+'」':'')+'？';
 if(type==='customers')msg+='\n（同時刪除其聯絡人與拜訪報告；產銷與訂單會保留）';
 if(!confirm(msg))return;
 if(type==='customers'){S.contacts.filter(function(k){return k.customerId===id;}).forEach(function(k){removeRec('contacts',k.id);});S.visits.filter(function(v){return v.customerId===id;}).forEach(function(v){removeRec('visits',v.id);});if(R.cust===id){R.cust=null;R.custDetail=false;}}
 if(type==='contacts'){S.contacts.forEach(function(k){if(k.managerId===id){k.managerId=r.managerId||'';k.updatedAt=Date.now();}});}
 removeRec(type,id);closeModal();render();toast('已刪除','ok');
}

/* ===================== Toast & network ===================== */
var toastT=null;
function toast(msg,kind){var t=$('toast');t.textContent=msg;t.className='toast show '+(kind||'');clearTimeout(toastT);toastT=setTimeout(function(){t.className='toast';},kind==='err'?6000:3000);}
/* ---------- GitHub 雲端同步狀態（只在 GitHub 真正確認同步成功後才顯示「已同步」） ---------- */
var CRM_SYNC_OK_KEY='crm_sync_ok_v3'; // 另存的小紀錄：{at:最後成功時間, cfg:Repo＋路徑＋Token 的不可逆指紋}，不含 Token 本身
var syncFailMsg='',syncFailCfg='';
function syncHash(str){var h1=0x811c9dc5,h2=0x01000193^0x5bd1e995;for(var i=0;i<str.length;i++){var c=str.charCodeAt(i);h1^=c;h1=Math.imul(h1,0x01000193);h2^=c+i;h2=Math.imul(h2,0x5bd1e995);}return (h1>>>0).toString(36)+'.'+(h2>>>0).toString(36)+'.'+str.length.toString(36);}
function syncCfg(){var t=ghToken();if(!t)return '';return syncHash(ghRepo().toLowerCase()+'\n'+crmPath()+'\n'+t);}
function lastSyncOk(){try{var o=JSON.parse(lsGet(CRM_SYNC_OK_KEY)||'null');var cfg=syncCfg();if(!o||!cfg||o.cfg!==cfg||!(Number(o.at)>0))return 0;return Number(o.at);}catch(e){return 0;}}
function markSyncOk(){var cfg=syncCfg();if(cfg)lsSet(CRM_SYNC_OK_KEY,JSON.stringify({at:Date.now(),cfg:cfg}));syncFailMsg='';syncFailCfg='';}
function markSyncFail(msg){syncFailMsg=String(msg||'未知錯誤');syncFailCfg=syncCfg();}
function clearSyncOk(){lsDel(CRM_SYNC_OK_KEY);syncFailMsg='';syncFailCfg='';}
function fmtSyncTime(t){var d=new Date(t),n=new Date();var hm=pad(d.getHours())+':'+pad(d.getMinutes());return d.toDateString()===n.toDateString()?hm:pad(d.getMonth()+1)+'/'+pad(d.getDate())+' '+hm;}
function sampleOnly(){return typeof hasSample==='function'&&hasSample()&&realCount()===0;}
function cloudState(){
 if(navigator.onLine===false)return {k:'offline',t:'離線',s:'離線'};
 if(!ghToken())return {k:'nocfg',t:'未設定 GitHub',s:'未設定'};
 if(syncing)return {k:'busy',t:'同步中…',s:'同步中'};
 if(syncFailMsg&&syncFailCfg===syncCfg())return {k:'fail',t:'同步失敗',s:'失敗'};
 var last=lastSyncOk();
 if(dirty)return {k:'dirty',t:'尚未同步',s:'未同步',last:last};
 if(sampleOnly())return {k:'sample',t:'尚未同步',s:'未同步',last:last};
 if(last){var tm=fmtSyncTime(last);return {k:'ok',t:'已同步 '+tm,s:tm,last:last};}
 return {k:'never',t:'尚未同步',s:'未同步'};
}
function cloudStateHint(st){
 var last=st.last?'（上次成功同步：'+fmtSyncTime(st.last)+'）':'';
 switch(st.k){
  case 'offline':return '目前離線，無法連上 GitHub'+(lastSyncOk()?'；上次成功同步：'+fmtSyncTime(lastSyncOk()):'');
  case 'nocfg':return '尚未設定 GitHub Token，資料只存在這個瀏覽器。點一下開啟設定';
  case 'busy':return '正在與 GitHub 同步…';
  case 'fail':return '同步失敗：'+syncFailMsg+' 點一下重新同步';
  case 'dirty':return '有修改尚未同步到 GitHub'+last+'。點一下立即同步';
  case 'sample':return '目前只有範例資料，範例資料不會上傳雲端'+last+'。點一下立即同步';
  case 'ok':return 'CRM 資料已於 '+fmtSyncTime(st.last)+' 成功同步到 GitHub（'+ghRepo()+' / '+crmPath()+'）。點一下重新同步';
 }
 return 'CRM 資料尚未成功同步到 GitHub，目前只存在這個瀏覽器。點一下立即同步';
}
function updateNet(){var n=$('net');if(!n)return;var st=cloudState(),hint=cloudStateHint(st);
 n.className='net st-'+st.k;n.innerHTML='<span class="nt">'+esc(st.t)+'</span>';n.setAttribute('data-s',st.s);n.setAttribute('data-k',st.k);
 n.title=hint;n.setAttribute('aria-label','GitHub 同步狀態：'+st.t+'。'+hint);
}
async function onNetTap(){
 if(!ghToken()){toast(navigator.onLine===false?'尚未設定 GitHub Token，且目前離線；資料只存在這個瀏覽器。請連網後在設定貼上 Token。':'尚未設定 GitHub Token，資料只存在這個瀏覽器。請在設定貼上 Token。','warn');openSettings();return;}
 if(navigator.onLine===false){toast('目前離線，無法連上 GitHub 同步。請連上網路後再點一次。','warn');updateNet();return;}
 if(syncing){toast('正在同步中，請稍候…');return;}
 await syncNow(true);
}
function refreshSyncUi(){updateNet();setSyncUi(syncing?'busy':(syncFailMsg&&syncFailCfg===syncCfg()?'err':'ok'));}
