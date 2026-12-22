
'use strict';
var LS_KEY='howteh_crm_v1', LS_UI='howteh_crm_ui';
var GH_REPO_STORE='bcb_gh_repo', GH_TOKEN_STORE='bcb_gh_token', GH_CARDS_PATH_STORE='bcb_gh_path';
var CRM_PATH_STORE='crm_gh_path', CRM_LAST_SYNC='crm_gh_last_sync', CRM_AUTOSYNC='crm_autosync';
var GEMINI_KEY_STORE='bcb_gemini_key', CRM_MODEL_STORE='crm_gemini_model';
var GH_DEFAULT_REPO='JasonChu327/business-card-data', DEFAULT_CRM_PATH='crm-data.json', DEFAULT_CARDS_PATH='cards.json';
var BCB_URL='https://jasonchu327.github.io/business-card-book/';
var BCB_LOCAL_KEY='businessCards';
var MODELS=[['gemini-3.5-flash-lite','Gemini 3.5 Flash-Lite（預設・快速）'],['gemini-3.5-flash','Gemini 3.5 Flash（較精準）'],['gemini-3.1-flash-lite','Gemini 3.1 Flash-Lite'],['gemini-2.5-flash','Gemini 2.5 Flash（舊版，可能已下架）']];
var DEFAULT_MODEL='gemini-3.5-flash-lite';
var COLS=['customers','contacts','visits','tracking','pricing','requests','orders'];
var TRANSPORT={'船期':21,'陸運':7,'空運':4};
var ROLES=['決策者','採購','RD','業務','其他'];
var ROLE_PILL={'決策者':'o','採購':'t','RD':'b','業務':'y','其他':''};
var REQ_STATUS=['待確認','備庫存充足可交','需催原廠','已回覆客戶'];
var REQ_PILL={'待確認':'y','備庫存充足可交':'g','需催原廠':'r','已回覆客戶':'b'};
var ORDER_STATUS=['已接單','部分出貨','已出貨','已結案','取消'];
var ORDER_PILL={'已接單':'b','部分出貨':'y','已出貨':'g','已結案':'','取消':'r'};
var TOPICS=['新案開發','報價議價','交期追蹤','品質議題','Forecast 檢討','拜訪問候','其他'];
var INDUSTRIES=['EMS 代工','車用電子','工業控制','消費電子','機器人／自動化','通訊網通','醫療電子','其他'];
var CTYPES=['客戶','廠商','合作夥伴','其他'];
var CURRENCY_RATE={USD:32.2,TWD:1,RMB:4.45};

function $(id){return document.getElementById(id);}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function uid(p){return (p||'id')+'_'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);}
function pad(n){return (n<10?'0':'')+n;}
function ymd(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
function today(){return ymd(new Date());}
function thisMonth(){return today().slice(0,7);}
function isDate(s){return /^\d{4}-\d{2}-\d{2}$/.test(s||'');}
function addDays(s,n){if(!isDate(s))return '';var d=new Date(s+'T00:00:00');d.setDate(d.getDate()+(Number(n)||0));return ymd(d);}
function dayOff(n){var d=new Date();d.setDate(d.getDate()+n);return ymd(d);}
function monOff(n){var d=new Date();d.setDate(1);d.setMonth(d.getMonth()+n);return d.getFullYear()+'-'+pad(d.getMonth()+1);}
function daysBetween(a,b){return Math.round((new Date(b+'T00:00:00')-new Date(a+'T00:00:00'))/86400000);}
function num(v){if(v===''||v==null)return 0;var n=parseFloat(String(v).replace(/,/g,''));return isFinite(n)?n:0;}
function numOrNull(v){if(v===''||v==null)return null;var n=parseFloat(String(v).replace(/,/g,''));return isFinite(n)?n:null;}
function fmt(n,d){if(n==null||!isFinite(n))return '—';d=d||0;return Number(n).toLocaleString('zh-TW',{minimumFractionDigits:d,maximumFractionDigits:d});}
function fmtP(n){if(n==null||!isFinite(n))return '—';return Number(n).toLocaleString('zh-TW',{maximumFractionDigits:4});}
function money(n){if(n==null||!isFinite(n))return '—';return 'NT$ '+fmt(Math.round(n));}
function moneyShort(n){if(!isFinite(n))return '—';var a=Math.abs(n);if(a>=1e8)return 'NT$ '+(n/1e8).toFixed(2)+' 億';if(a>=1e4)return 'NT$ '+(n/1e4).toFixed(1)+' 萬';return money(n);}
function pct(x){return (x==null||!isFinite(x))?'—':(x*100).toFixed(1)+'%';}
function r4(x){return Math.round(x*10000)/10000;}
function lsGet(k){try{return localStorage.getItem(k)||'';}catch(e){return '';}}
function lsSet(k,v){try{localStorage.setItem(k,v);return true;}catch(e){return false;}}
function lsDel(k){try{localStorage.removeItem(k);}catch(e){}}
function pill(t,c){return '<span class="pill '+(c||'')+'">'+esc(t)+'</span>';}
function initials(s){s=String(s||'').trim();return esc(s?s.charAt(0):'?');}

var IC={
dash:'<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 010 7M18 14.8c1.9.7 3.1 2.4 3.5 5.2"/>',
track:'<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-7"/>',
check:'<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 01-2 2H6a2 2 0 01-2-2V5a2 2 0 012-2h9"/>',
price:'<path d="M20.6 13.4l-7.2 7.2a2 2 0 01-2.8 0L3 13V3h10l7.6 7.6a2 2 0 010 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
order:'<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h8M9 17h8"/>',
chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
sync:'<path d="M21 12a9 9 0 01-15.5 6.2M3 12a9 9 0 0115.5-6.2"/><path d="M21 4v5h-5M3 20v-5h5"/>',
gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
ext:'<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5"/>',
plus:'<path d="M12 5v14M5 12h14"/>',
camera:'<path d="M4 8h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="13.5" r="3.5"/>',
image:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
close:'<path d="M6 6l12 12M18 6L6 18"/>',
back:'<path d="M15 5l-7 7 7 7"/>',
edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',
trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
download:'<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
upload:'<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
card:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="11" r="2"/><path d="M5.5 16c.6-1.5 1.7-2.2 3-2.2s2.4.7 3 2.2M14 10h4M14 13h4"/>',
visit:'<path d="M8 2v4M16 2v4M3 9h18"/><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 14h5"/>',
phone:'<path d="M5 3h4l2 5-2.5 1.5a11 11 0 006 6L16 13l5 2v4a2 2 0 01-2 2A17 17 0 013 5a2 2 0 012-2z"/>',
mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>'
};
function ic(n,s){return '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"'+(s?' style="width:'+s+'px;height:'+s+'px"':'')+'>'+(IC[n]||'')+'</svg>';}

/* ===================== Data ===================== */
var S=null;
function emptyData(){var d={version:1,updatedAt:0,deleted:{},sampleDismissed:false};COLS.forEach(function(c){d[c]=[];});return d;}
function normData(x){var e=emptyData();if(!x||typeof x!=='object')return e;var src=x.collections&&typeof x.collections==='object'?x.collections:x;COLS.forEach(function(c){e[c]=Array.isArray(src[c])?src[c].filter(function(r){return r&&r.id;}):[];});e.deleted=(x.deleted&&typeof x.deleted==='object')?x.deleted:{};e.updatedAt=Number(x.updatedAt)||0;e.sampleDismissed=!!x.sampleDismissed;return e;}
function loadData(){var t=lsGet(LS_KEY);if(t){try{return normData(JSON.parse(t));}catch(e){}}return sampleData();}
function persist(){S.updatedAt=Date.now();lsSet(LS_KEY,JSON.stringify(S));}
function byId(col,id){if(!id)return null;for(var i=0;i<S[col].length;i++)if(S[col][i].id===id)return S[col][i];return null;}
function upsert(col,rec){rec.updatedAt=Date.now();var a=S[col],i=a.findIndex(function(r){return r.id===rec.id;});if(i>=0)a[i]=rec;else a.push(rec);delete S.deleted[rec.id];persist();scheduleSync();}
function removeRec(col,id){var r=byId(col,id);S[col]=S[col].filter(function(x){return x.id!==id;});if(r&&!r.sample)S.deleted[id]=Date.now();persist();scheduleSync();}
function hasSample(){return COLS.some(function(c){return S[c].some(function(r){return r.sample;});});}
function realCount(){return COLS.reduce(function(a,c){return a+S[c].filter(function(r){return !r.sample;}).length;},0);}
function custName(id){var c=byId('customers',id);return c?c.name:'';}
function contactName(id){var c=byId('contacts',id);return c?c.name:'';}

function sampleData(){
 var d=emptyData(),T=Date.now();
 function s(o){o.sample=true;o.updatedAt=T;return o;}
 d.customers=[
  s({id:'c_s1',name:'鴻遠電子科技股份有限公司',type:'客戶',industry:'車用電子',endUserType:'車用 Tier 1（BMS／車燈模組）',owner:'Jason',phone:'02-2268-5566',website:'www.example-hy.com.tw',address:'新北市土城區中央路三段 88 號',note:'2027 新平台 BMS 案進入 DV 階段，主推 MLCC 與 DC/DC。'}),
  s({id:'c_s2',name:'立崴精密工業股份有限公司',type:'客戶',industry:'工業控制',endUserType:'工控 PLC／伺服驅動',owner:'Jason',phone:'04-2358-7788',website:'www.example-lw.com.tw',address:'台中市西屯區工業區一路 120 號',note:'伺服驅動器改版，MCU 需求穩定，關注交期。'}),
  s({id:'c_s3',name:'深圳華創智能科技有限公司',type:'客戶',industry:'機器人／自動化',endUserType:'服務型／人形機器人',owner:'Jason',phone:'+86-755-8666-1234',website:'www.example-hc.cn',address:'深圳市南山區科技園南區 6 棟',note:'人形機器人關節驅動板量產導入中，拉貨頻繁。'})
 ];
 function k(id,c,n,t,dept,role,m,ph,em){return s({id:id,customerId:c,name:n,title:t,dept:dept,role:role,managerId:m||'',phone:ph||'',mobile:'',email:em||'',note:''});}
 d.contacts=[
  k('k_s1','c_s1','陳志明','總經理','經營管理','決策者','','02-2268-5566 #100','cm.chen@example-hy.com.tw'),
  k('k_s2','c_s1','林佩君','採購經理','資材部','採購','k_s1','02-2268-5566 #321','pj.lin@example-hy.com.tw'),
  k('k_s3','c_s1','王建宏','研發處長','研發處','RD','k_s1','02-2268-5566 #501','jh.wang@example-hy.com.tw'),
  k('k_s4','c_s1','張雅婷','採購專員','資材部','採購','k_s2','02-2268-5566 #325','yt.chang@example-hy.com.tw'),
  k('k_s5','c_s1','李俊賢','資深硬體工程師','研發處','RD','k_s3','02-2268-5566 #518','jx.li@example-hy.com.tw'),
  k('k_s6','c_s2','黃國峰','副總經理','經營管理','決策者','','04-2358-7788 #200','gf.huang@example-lw.com.tw'),
  k('k_s7','c_s2','吳淑芬','資材課長','資材課','採購','k_s6','04-2358-7788 #230','sf.wu@example-lw.com.tw'),
  k('k_s8','c_s2','蔡明哲','RD 經理','研發部','RD','k_s6','04-2358-7788 #260','mz.tsai@example-lw.com.tw'),
  k('k_s9','c_s3','劉偉','CEO','總經辦','決策者','','+86-138-0000-1111','liuwei@example-hc.cn'),
  k('k_s10','c_s3','周婷','採購總監','供應鏈','採購','k_s9','+86-139-0000-2222','zhouting@example-hc.cn'),
  k('k_s11','c_s3','趙磊','硬件總監','研發中心','RD','k_s9','+86-137-0000-3333','zhaolei@example-hc.cn'),
  k('k_s12','c_s3','孫曉','產品 PM','產品部','業務','k_s11','+86-136-0000-4444','sunxiao@example-hc.cn')
 ];
 function p(id,pn,b,sp,cur,c,pr){return s({id:id,partNo:pn,brand:b,spec:sp,currency:cur,rate:CURRENCY_RATE[cur],cost:c,price:pr,effective:dayOff(-60),note:''});}
 d.pricing=[
  p('p_s1','GRM188R71H104KA93D','Murata','MLCC 0603 0.1µF 50V X7R','USD',0.0021,0.0032),
  p('p_s2','BD9G341AEFJ-E2','ROHM','降壓 DC/DC 3A 76V HTSOP-J8','USD',0.86,1.18),
  p('p_s3','STM32G071RBT6','ST','MCU Cortex-M0+ 128KB LQFP64','USD',1.62,2.08),
  p('p_s4','TPS7A2033PDBVR','TI','LDO 300mA 3.3V SOT-23-5','USD',0.18,0.26),
  p('p_s5','DRV8323RSRTAR','TI','三相 BLDC 閘極驅動 WQFN-40','USD',2.35,3.05)
 ];
 function t(id,eu,pn,fc,pm,fd,tr,am,as,st,ocr){var r={id:id,endUserId:eu,partNo:pn,forecast:fc,planMonth:pm,factoryDate:fd,transport:tr,transportDays:TRANSPORT[tr],estShipManual:false,actualMonth:am||'',actualShip:as,stock:st,note:''};r.estShip=addDays(fd,r.transportDays);if(ocr)r.ocr={confirmed:true,at:dayOff(-35),note:'原廠交期回覆單 #CF-2290'};return s(r);}
 d.tracking=[
  t('t_s1','c_s1','GRM188R71H104KA93D',2000000,monOff(0),dayOff(-18),'船期',monOff(0),1850000,300000),
  t('t_s2','c_s1','BD9G341AEFJ-E2',60000,monOff(0),dayOff(10),'空運','',null,8000),
  t('t_s3','c_s2','STM32G071RBT6',25000,monOff(-1),dayOff(-40),'陸運',monOff(-1),18000,6000,true),
  t('t_s4','c_s3','DRV8323RSRTAR',12000,monOff(1),dayOff(25),'船期','',null,3000),
  t('t_s5','c_s3','TPS7A2033PDBVR',80000,monOff(0),dayOff(-5),'空運',monOff(0),82000,15000)
 ];
 d.requests=[
  s({id:'r_s1',customerId:'c_s3',partNo:'DRV8323RSRTAR',qty:5000,wantDate:dayOff(7),status:'待確認',note:'客戶要求 Pull-in 一週，配合機器人展示機',createdAt:dayOff(-1)}),
  s({id:'r_s2',customerId:'c_s1',partNo:'GRM188R71H104KA93D',qty:200000,wantDate:dayOff(3),status:'備庫存充足可交',note:'BMS 產線臨時加開',createdAt:dayOff(-2)}),
  s({id:'r_s3',customerId:'c_s2',partNo:'STM32G071RBT6',qty:8000,wantDate:dayOff(10),status:'需催原廠',note:'伺服驅動改版提前試產',createdAt:dayOff(-3)})
 ];
 function o(id,no,c,eu,pn,m,q,so,st){var pr=byPart(d.pricing,pn);return s({id:id,orderNo:no,customerId:c,endUserId:eu,partNo:pn,month:m,qty:q,stockOffset:so,unitPrice:r4(pr.price*pr.rate),unitCost:r4(pr.cost*pr.rate),status:st,note:''});}
 var ym=monOff(0).replace('-','');
 d.orders=[
  o('o_s1','SO-'+monOff(-2).replace('-','')+'-001','c_s1','c_s1','GRM188R71H104KA93D',monOff(-2),1500000,0,'已結案'),
  o('o_s2','SO-'+monOff(-1).replace('-','')+'-002','c_s1','c_s1','BD9G341AEFJ-E2',monOff(-1),40000,0,'已出貨'),
  o('o_s3','SO-'+monOff(-1).replace('-','')+'-003','c_s2','c_s2','STM32G071RBT6',monOff(-1),18000,2000,'已出貨'),
  o('o_s4','SO-'+monOff(-1).replace('-','')+'-004','c_s3','c_s3','DRV8323RSRTAR',monOff(-1),6000,0,'已出貨'),
  o('o_s5','SO-'+ym+'-005','c_s3','c_s3','TPS7A2033PDBVR',monOff(0),82000,10000,'部分出貨'),
  o('o_s6','SO-'+ym+'-006','c_s1','c_s1','GRM188R71H104KA93D',monOff(0),1850000,0,'已出貨')
 ];
 function v(id,c,dt,ct,tp,sm,ns,fu,dn){return s({id:id,customerId:c,date:dt,contactId:ct,topic:tp,summary:sm,nextStep:ns,followUp:fu,done:!!dn});}
 d.visits=[
  v('v_s1','c_s1',dayOff(-6),'k_s2','報價議價','討論 2027 年度 MLCC 年度議價，客戶希望再降 5%；DC/DC 新案需提供 EVB。','提供 Murata 年度價格方案與 ROHM EVB 申請','',false),
  v('v_s2','c_s3',dayOff(-3),'k_s11','新案開發','人形機器人關節驅動板 V2 改版，評估 DRV8323 替代方案與散熱設計。','安排 TI FAE 線上會議，提供參考設計',dayOff(5),false),
  v('v_s3','c_s2',dayOff(-12),'k_s7','交期追蹤','STM32G071 交期延長至 16 週，客戶擔心 Q1 斷料。','向 ST 申請 Allocation 並回覆客戶備庫存方案',dayOff(-1),false),
  v('v_s4','c_s1',dayOff(-20),'k_s3','Forecast 檢討','檢視 Q1 Forecast，BMS 平台用量上修 10%。','已更新產銷追蹤表',dayOff(-10),true)
 ];
 d.visits[0].followUp=dayOff(2);
 return d;
}
function byPart(list,pn){pn=String(pn||'').trim().toUpperCase();if(!pn)return null;var best=null;list.forEach(function(r){if(String(r.partNo||'').trim().toUpperCase()===pn){if(!best||String(r.effective||'')>=String(best.effective||''))best=r;}});return best;}
function priceOf(pn){return byPart(S.pricing,pn);}

/* ===================== Calculations ===================== */
function trackCalc(t){
 var days=t.transportDays!=null&&t.transportDays!==''?num(t.transportDays):(TRANSPORT[t.transport]||0);
 var auto=addDays(t.factoryDate,days);
 var est=t.estShipManual&&t.estShip?t.estShip:auto;
 var f=num(t.forecast),a=t.actualShip==null||t.actualShip===''?null:num(t.actualShip);
 var rate=f>0&&a!=null?a/f:null;
 var cls='',label='未出貨';
 if(rate!=null){label=pct(rate);cls=rate>=0.9?'g':(rate>=0.6?'y':'r');}
 var low=num(t.stock)<f*0.2&&f>0;
 return {days:days,auto:auto,est:est,rate:rate,diff:a==null?null:a-f,cls:cls,label:label,low:low};
}
function stockOf(pn){pn=String(pn||'').trim().toUpperCase();return S.tracking.reduce(function(a,t){return a+(String(t.partNo||'').trim().toUpperCase()===pn?num(t.stock):0);},0);}
function nextShipOf(pn){pn=String(pn||'').trim().toUpperCase();var best='';S.tracking.forEach(function(t){if(String(t.partNo||'').trim().toUpperCase()!==pn)return;var c=trackCalc(t);if(c.est&&c.est>=today()&&(!best||c.est<best))best=c.est;});return best;}
function reqCalc(r){var st=stockOf(r.partNo);return {stock:st,gap:st-num(r.qty),next:nextShipOf(r.partNo)};}
function orderCalc(o){var pr=priceOf(o.partNo);var uc=o.unitCost!=null&&o.unitCost!==''?num(o.unitCost):(pr?pr.cost*num(pr.rate||1):0);var up=num(o.unitPrice);var q=num(o.qty);var rev=q*up,cost=q*uc;return {unitCost:uc,rev:rev,cost:cost,gp:rev-cost,gm:rev>0?(rev-cost)/rev:null};}
function priceCalc(p){var c=num(p.cost),pr=num(p.price),rt=num(p.rate)||1;return {um:pr-c,gm:pr>0?(pr-c)/pr:null,costT:c*rt,priceT:pr*rt};}
function activeOrders(){return S.orders.filter(function(o){return o.status!=='取消';});}
