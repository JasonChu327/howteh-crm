
/* =====================================================================
   V2：預算／進銷存／出貨／訂單管理（拍照 OCR 建單）／客戶拜訪紀錄 + 全模組連動
   ===================================================================== */
var SHIP_STATUS=['待出貨','運送中','已簽收'];
var SHIP_PILL={'待出貨':'y','運送中':'b','已簽收':'g'};
var TX_TYPES=['進貨入庫','銷貨出庫','庫存調整'];
var TX_PILL={'進貨入庫':'g','銷貨出庫':'o','庫存調整':'y'};
var TRANSPORT_LABEL={'船期':'海運船期','陸運':'陸運','空運':'空運'};
var BUDGET_DIMS=['全公司','指定客戶','產品線'];
var PERIOD_TYPES=['月','季','年'];
var VIS_STATUS=['待追蹤','逾期','已完成','已記錄'];
var VIS_PILL={'待追蹤':'y','逾期':'r','已完成':'g','已記錄':''};
var INV_PILL={'充足':'g','低庫存預警':'y','缺貨':'r'};
IC.truck='<path d="M2 6h12v10H2zM14 9h4l3 3v4h-7"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>';
IC.box='<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>';
IC.target='<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>';
IC.grid='<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>';
VIEWS={
 dashboard:{t:'總覽儀表板',ic:'dash',tab:'dashboard',sec:'總覽'},
 customers:{t:'客戶與組織架構',ic:'users',tab:'customers',sec:'客戶與業務'},
 visits:{t:'客戶拜訪紀錄',ic:'visit',tab:'more',sec:'客戶與業務'},
 tracking:{t:'產銷追蹤 (Forecast)',ic:'track',tab:'more',sec:'客戶與業務'},
 requests:{t:'客戶 Request & Check',ic:'check',tab:'more',sec:'客戶與業務'},
 orders:{t:'訂單管理',ic:'order',tab:'orders',sec:'供應鏈與訂單'},
 shipments:{t:'出貨系統',ic:'truck',tab:'more',sec:'供應鏈與訂單'},
 inventory:{t:'進銷存系統',ic:'box',tab:'inventory',sec:'供應鏈與訂單'},
 pricing:{t:'成本賣價系統',ic:'price',tab:'more',sec:'供應鏈與訂單'},
 budget:{t:'預算系統',ic:'target',tab:'more',sec:'財務與分析'},
 margin:{t:'毛利分析',ic:'chart',tab:'more',sec:'財務與分析'}
};
TABS=[['dashboard','總覽','dash'],['customers','客戶','users'],['orders','訂單','order'],['inventory','進銷存','box'],['more','更多','grid']];
var SHEET_ITEMS=[['visits','客戶拜訪紀錄','visit'],['tracking','產銷追蹤','track'],['shipments','出貨系統','truck'],['budget','預算系統','target'],['pricing','成本賣價','price'],['requests','Request & Check','check'],['margin','毛利分析','chart']];
var RAIL_CLOSED={};try{RAIL_CLOSED=JSON.parse(lsGet('crm_rail_closed')||'{}')||{};}catch(e){}
R.invTab='stock';
var INV_C=null,ORDER_IMG=null;
function pkey(pn){return String(pn||'').trim().toUpperCase();}
function quarterOf(m){return m.slice(0,4)+'-Q'+Math.ceil(+m.slice(5,7)/3);}
function mdiff(a,b){if(!/^\d{4}-\d{2}/.test(a||'')||!/^\d{4}-\d{2}/.test(b||''))return 99;return (+a.slice(0,4)-+b.slice(0,4))*12+(+a.slice(5,7)-+b.slice(5,7));}
function nextNo(prefix,list,field){var ym=thisMonth().replace('-','');var base=prefix+'-'+ym+'-';var n=list.filter(function(r){return String(r[field]||'').indexOf(base)===0;}).length+1;while(list.some(function(r){return r[field]===base+pad3(n);}))n++;return base+pad3(n);}
function lc(id){var n=custName(id);return n?'<span class="xl" role="link" data-act="open-cust" data-id="'+esc(id)+'">'+esc(n)+'</span>':'—';}
function lo(o){return o?'<span class="xl" role="link" data-act="edit" data-t="orders" data-id="'+esc(o.id)+'">'+esc(o.orderNo||'訂單')+'</span>':'—';}
function lp(pn){return pn?'<span class="xl pn" role="link" data-act="goto-part" data-id="'+esc(pkey(pn))+'" title="查看進銷存">'+esc(pn)+'</span>':'—';}
function prog(r){var w=Math.max(0,Math.min(100,(r||0)*100));var c=r==null?'':(r>=1?'g':(r>=0.8?'y':'r'));return '<div class="pcell"><div class="prog"><i class="'+c+'" style="width:'+w.toFixed(1)+'%"></i></div><b>'+pct(r)+'</b></div>';}

/* ---------- Data（向下相容 V1） ---------- */
function emptyData(){var d={version:2,updatedAt:0,deleted:{},sampleDismissed:false};COLS.forEach(function(c){d[c]=[];});return d;}
function normData(x){var e=emptyData();e.version=1;if(!x||typeof x!=='object')return e;var src=x.collections&&typeof x.collections==='object'?x.collections:x;COLS.forEach(function(c){e[c]=Array.isArray(src[c])?src[c].filter(function(r){return r&&r.id;}):[];});e.deleted=(x.deleted&&typeof x.deleted==='object')?x.deleted:{};e.updatedAt=Number(x.updatedAt)||0;e.sampleDismissed=!!x.sampleDismissed;e.version=Number(x.version)||1;return e;}
function loadData(){var t=lsGet(LS_KEY);if(t){try{var d=normData(JSON.parse(t));if(d.version<2){if(COLS.some(function(c){return d[c].some(function(r){return r.sample;});})){var sd=sampleData();COLS.forEach(function(c){d[c]=d[c].filter(function(r){return !r.sample;}).concat(sd[c]);});}d.version=2;}return d;}catch(e){}}return sampleData();}
function persist(){S.updatedAt=Date.now();S.version=2;INV_C=null;lsSet(LS_KEY,JSON.stringify(S));}
function cloudPayload(){var col={};COLS.forEach(function(c){col[c]=S[c].filter(function(r){return !r.sample;});});return {app:'HOWTEH CRM',version:2,updatedAt:new Date().toISOString(),deleted:S.deleted,collections:col};}

/* ---------- 全模組連動引擎 ---------- */
function orderQtyOf(o){return o.orderQty!=null&&o.orderQty!==''?num(o.orderQty):num(o.qty);}
function orderCalc(o){var pr=priceOf(o.partNo);var uc=o.unitCost!=null&&o.unitCost!==''?num(o.unitCost):(pr?num(pr.cost)*num(pr.rate||1):0);var up=num(o.unitPrice),q=orderQtyOf(o);var rev=q*up,cost=q*uc,sh=num(o.shippedQty);return {unitCost:uc,rev:rev,cost:cost,gp:rev-cost,gm:rev>0?(rev-cost)/rev:null,qty:q,shipped:sh,remain:Math.max(0,q-sh)};}
function shipConfirmed(s){return s.status==='運送中'||s.status==='已簽收';}
function isOpenOrder(o){return ['已結案','取消','已出貨'].indexOf(o.status)<0&&orderCalc(o).remain>0;}
function setIf(r,k,v){if(r[k]!==v&&!(r[k]==null&&v==null)){r[k]=v;r._ch=1;}}
function relinkAll(){
 var now=Date.now(),changed=false;
 S.orders.forEach(function(o){if(o.orderQty==null||o.orderQty===''){o.orderQty=num(o.qty);o.legacyShipped=['已出貨','已結案','部分出貨'].indexOf(o.status)>=0?num(o.qty):0;if(o.status==='已接單')o.status='備貨中';o._ch=1;}});
 // 出貨 → 訂單已出貨量／狀態
 S.orders.forEach(function(o){
  var sh=S.shipments.reduce(function(a,s){return a+(s.orderId===o.id&&shipConfirmed(s)?num(s.qty):0);},0)+num(o.legacyShipped);
  setIf(o,'shippedQty',sh);
  var oq=orderQtyOf(o);
  if(o.status!=='已結案'&&o.status!=='取消'){if(oq>0&&sh>=oq)setIf(o,'status','已出貨');else if(sh>0)setIf(o,'status','部分出貨');else if(o.status==='部分出貨'||o.status==='已出貨')setIf(o,'status','備貨中');}
 });
 // 出貨 → 進銷存「銷貨出庫」（以 shipmentId 防重複）
 var txBy={};S.inventoryTx.forEach(function(x){if(x.shipmentId)txBy[x.shipmentId]=x;});
 S.shipments.forEach(function(s){
  var x=txBy[s.id];
  if(shipConfirmed(s)){
   var o=byId('orders',s.orderId);
   var want={date:s.shipDate||today(),docNo:s.shipNo,type:'銷貨出庫',partNo:pkey(s.partNo),qty:-Math.abs(num(s.qty)),unitPrice:o?num(o.unitPrice):null,party:custName(s.customerId),note:'出貨單 '+s.shipNo+' 自動扣庫'};
   if(!x){x=Object.assign({id:'x_'+s.id,shipmentId:s.id,auto:true},want);if(s.sample)x.sample=true;x.updatedAt=now;S.inventoryTx.push(x);delete S.deleted[x.id];changed=true;}
   else Object.keys(want).forEach(function(k){setIf(x,k,want[k]);});
  } else if(x){S.inventoryTx=S.inventoryTx.filter(function(y){return y!==x;});if(!x.sample)S.deleted[x.id]=now;changed=true;}
 });
 var before=S.inventoryTx.length;
 S.inventoryTx=S.inventoryTx.filter(function(x){if(x.shipmentId&&!byId('shipments',x.shipmentId)){if(!x.sample)S.deleted[x.id]=now;return false;}return true;});
 if(S.inventoryTx.length!==before)changed=true;
 // 訂單 → 產銷追蹤（End User × 品番，同月優先、±1 個月內）
 var assign={};
 S.orders.forEach(function(o){
  if(o.status==='取消'){setIf(o,'trackingId','');return;}
  var eu=o.endUserId||o.customerId,pk=pkey(o.partNo);
  var rows=S.tracking.filter(function(t){return t.endUserId===eu&&pkey(t.partNo)===pk&&Math.abs(mdiff(t.planMonth,o.month))<=1;});
  if(!rows.length){setIf(o,'trackingId','');return;}
  var best=rows.filter(function(t){return t.planMonth===o.month;})[0]||rows.sort(function(a,b){return Math.abs(mdiff(a.planMonth,o.month))-Math.abs(mdiff(b.planMonth,o.month));})[0];
  setIf(o,'trackingId',best.id);(assign[best.id]=assign[best.id]||[]).push(o);
 });
 S.tracking.forEach(function(t){
  var os=assign[t.id];
  if(os&&os.length){var sh=os.reduce(function(a,o){return a+num(o.shippedQty);},0);setIf(t,'linked',true);setIf(t,'orderedQty',os.reduce(function(a,o){return a+orderQtyOf(o);},0));setIf(t,'actualShip',sh>0?sh:null);setIf(t,'actualMonth',os.map(function(o){return o.month||'';}).sort().pop()||t.actualMonth||'');}
  else if(t.linked){setIf(t,'linked',false);setIf(t,'orderedQty',null);}
 });
 COLS.forEach(function(c){S[c].forEach(function(r){if(r._ch){delete r._ch;r.updatedAt=now;changed=true;}});});
 if(changed)INV_C=null;
 return changed;
}
function invAll(){
 if(INV_C)return INV_C;
 var m={};
 function g(pn){var k=pkey(pn);if(!k)return null;if(!m[k])m[k]={partNo:k,inQty:0,outQty:0,adj:0,onHand:0,hasTx:false};return m[k];}
 S.pricing.forEach(function(p){g(p.partNo);});S.tracking.forEach(function(t){g(t.partNo);});S.orders.forEach(function(o){g(o.partNo);});
 S.inventoryTx.forEach(function(x){var r=g(x.partNo);if(!r)return;var q=num(x.qty);r.hasTx=true;if(x.type==='進貨入庫')r.inQty+=q;else if(x.type==='銷貨出庫')r.outQty+=-q;else r.adj+=q;r.onHand+=q;});
 Object.keys(m).forEach(function(k){var r=m[k],p=priceOf(k);r.p=p;r.unitCostT=p?num(p.cost)*num(p.rate||1):0;var ss=byId('stockSettings','ss_'+k);r.safety=ss?num(ss.safety):0;
  if(!r.hasTx){r.onHand=S.tracking.reduce(function(a,t){return a+(pkey(t.partNo)===k?num(t.stock):0);},0);r.fromTracking=true;}
  r.value=r.onHand*r.unitCostT;r.status=r.onHand<=0?'缺貨':(r.onHand<r.safety?'低庫存預警':'充足');
  r.openDemand=S.orders.reduce(function(a,o){return a+(pkey(o.partNo)===k&&o.status!=='取消'&&o.status!=='已結案'?orderCalc(o).remain:0);},0);});
 INV_C=m;return m;
}
function stockOf(pn){var r=invAll()[pkey(pn)];return r?r.onHand:0;}
function stockBadge(pn,need){var r=invAll()[pkey(pn)];if(!r)return '';var c=r.onHand<=0?'r':((need&&r.onHand<need)||r.status!=='充足'?'y':'t');return '<span class="pill '+c+'" title="目前可用庫存">庫存 '+fmt(r.onHand)+'</span>';}
function inPeriod(m,b){if(!m)return false;var p=String(b.period||'').trim();if(b.periodType==='年')return m.slice(0,4)===p.slice(0,4);if(b.periodType==='季'){var mt=p.match(/^(\d{4})-?Q([1-4])$/i);return !!mt&&m.slice(0,4)===mt[1]&&Math.ceil(+m.slice(5,7)/3)===+mt[2];}return m===p.slice(0,7);}
function budgetCalc(b){var rev=0,gp=0;activeOrders().forEach(function(o){if(!inPeriod(o.month,b))return;if(b.dim==='指定客戶'&&o.customerId!==b.target)return;if(b.dim==='產品線'){var p=priceOf(o.partNo);if(!p||String(p.brand||'').trim().toLowerCase()!==String(b.target||'').trim().toLowerCase())return;}var c=orderCalc(o);rev+=c.rev;gp+=c.gp;});var br=num(b.revenue),bg=num(b.gp);var rr=br>0?rev/br:null,gr=bg>0?gp/bg:null;return {rev:rev,gp:gp,rr:rr,gr:gr,diff:rev-br,gdiff:gp-bg,st:rr==null?'—':(rr>=1?'達標':(rr>=0.8?'接近':'落後'))};}
function budgetPill(st){return pill(st,st==='達標'?'g':(st==='接近'?'y':(st==='落後'?'r':'')));}
function budgetTarget(b){if(b.dim==='指定客戶')return lc(b.target);if(b.dim==='產品線')return esc(b.target||'—');return '全公司';}
function companyBudget(m){var od={'月':0,'季':1,'年':2};return S.budgets.filter(function(b){return b.dim==='全公司'&&inPeriod(m,b);}).sort(function(a,b){return (od[a.periodType]||0)-(od[b.periodType]||0);})[0]||null;}
function visitStatus(v){if(v.done)return '已完成';if(v.followUp)return v.followUp<today()?'逾期':'待追蹤';return '已記錄';}

/* ---------- 範例資料 V2 ---------- */
function sampleData(){
 var d=sampleDataV1(),T=Date.now();d.version=2;
 COLS.forEach(function(c){if(!Array.isArray(d[c]))d[c]=[];});
 function s(o){o.sample=true;o.updatedAt=T;return o;}
 function P(pn){return byPart(d.pricing,pn);}
 function o(id,n,m,c,pn,q,st,po,due){var p=P(pn);return s({id:id,orderNo:'SO-'+m.replace('-','')+'-'+pad3(n),poNo:po,customerId:c,endUserId:c,partNo:pn,month:m,orderQty:q,shippedQty:0,dueDate:due,unitPrice:r4(p.price*p.rate),unitCost:r4(p.cost*p.rate),status:st,note:'',orderPhoto:''});}
 var m2=monOff(-2),m1=monOff(-1),m0=monOff(0);
 d.orders=[
  o('o_s1',1,m2,'c_s1','GRM188R71H104KA93D',1500000,'已結案','HY-PO-24061',dayOff(-50)),
  o('o_s2',2,m1,'c_s1','BD9G341AEFJ-E2',40000,'已出貨','HY-PO-24102',dayOff(-25)),
  o('o_s3',3,m1,'c_s2','STM32G071RBT6',18000,'已出貨','LW-2411-088',dayOff(-20)),
  o('o_s4',4,m1,'c_s3','DRV8323RSRTAR',6000,'已出貨','HC-PO-5521',dayOff(-18)),
  o('o_s5',5,m0,'c_s3','TPS7A2033PDBVR',100000,'部分出貨','HC-PO-5630',dayOff(5)),
  o('o_s6',6,m0,'c_s1','GRM188R71H104KA93D',1850000,'已出貨','HY-PO-24155',dayOff(-2)),
  o('o_s7',7,m0,'c_s2','STM32G071RBT6',8000,'待確認','LW-2412-015',dayOff(20)),
  o('o_s8',8,m0,'c_s3','DRV8323RSRTAR',6000,'備貨中','HC-PO-5702',dayOff(12))
 ];
 function sh(id,n,oid,q,dt,tr,st,trk,sg){var od=d.orders.filter(function(x){return x.id===oid;})[0];return s({id:id,shipNo:'SH-'+dt.slice(0,7).replace('-','')+'-'+pad3(n),orderId:oid,customerId:od.customerId,partNo:od.partNo,qty:q,shipDate:dt,transport:tr,trackingNo:trk,eta:addDays(dt,TRANSPORT[tr]),etaManual:false,signedDate:sg||'',status:st,note:''});}
 d.shipments=[
  sh('s_s1',1,'o_s1',1500000,dayOff(-55),'船期','已簽收','EGLV-142300551',dayOff(-33)),
  sh('s_s2',2,'o_s2',40000,dayOff(-28),'空運','已簽收','AWB 297-1234 5675',dayOff(-24)),
  sh('s_s3',3,'o_s3',18000,dayOff(-22),'陸運','已簽收','黑貓 9031-2210',dayOff(-15)),
  sh('s_s4',4,'o_s4',6000,dayOff(-20),'空運','已簽收','SF 1028 3345 991',dayOff(-16)),
  sh('s_s5',5,'o_s5',50000,dayOff(-8),'空運','已簽收','SF 1028 4410 223',dayOff(-4)),
  sh('s_s6',6,'o_s5',32000,dayOff(-2),'空運','運送中','SF 1028 4555 870'),
  sh('s_s7',7,'o_s6',1850000,dayOff(-6),'船期','運送中','EGLV-142300987'),
  sh('s_s8',8,'o_s5',18000,dayOff(3),'空運','待出貨','')
 ];
 function tx(id,dt,n,ty,pn,q,party,note){var p=P(pn);return s({id:id,date:dt,docNo:'IV-'+dt.slice(0,7).replace('-','')+'-'+pad3(n),type:ty,partNo:pn,qty:q,unitPrice:ty==='進貨入庫'&&p?r4(p.cost*p.rate):null,party:party,note:note});}
 d.inventoryTx=[
  tx('x_s1',dayOff(-75),1,'進貨入庫','GRM188R71H104KA93D',4000000,'Murata','年度備庫'),
  tx('x_s2',dayOff(-30),2,'進貨入庫','GRM188R71H104KA93D',500000,'Murata','補貨'),
  tx('x_s3',dayOff(-40),3,'進貨入庫','BD9G341AEFJ-E2',50000,'ROHM',''),
  tx('x_s4',dayOff(-35),4,'進貨入庫','STM32G071RBT6',30000,'ST','Allocation 配額'),
  tx('x_s5',dayOff(-25),5,'進貨入庫','TPS7A2033PDBVR',110000,'TI',''),
  tx('x_s6',dayOff(-30),6,'進貨入庫','DRV8323RSRTAR',9000,'TI',''),
  tx('x_s7',dayOff(-10),7,'庫存調整','GRM188R71H104KA93D',-2000,'倉庫','盤點差異')
 ];
 d.stockSettings=[['GRM188R71H104KA93D',500000],['BD9G341AEFJ-E2',15000],['STM32G071RBT6',8000],['TPS7A2033PDBVR',20000],['DRV8323RSRTAR',5000]].map(function(x){return s({id:'ss_'+x[0],partNo:x[0],safety:x[1]});});
 function b(id,pt,p,dim,tg,rv,gp,note){return s({id:id,periodType:pt,period:p,dim:dim,target:tg,revenue:rv,gp:gp,note:note||''});}
 d.budgets=[
  b('b_s1','月',m2,'全公司','',200000,50000),b('b_s2','月',m1,'全公司','',3000000,700000),
  b('b_s3','月',m0,'全公司','',2500000,600000,'年底拉貨旺季'),b('b_s4','月',monOff(1),'全公司','',2800000,650000),
  b('b_s5','月',m0,'指定客戶','c_s3',1200000,280000,'人形機器人量產導入'),b('b_s6','季',quarterOf(m0),'產品線','TI',3000000,700000,'TI 產品線季目標')
 ];
 d.requests.forEach(function(r){if(r.id==='r_s3')r.qty=15000;});
 d.tracking.forEach(function(t){t.actualShip=null;t.actualMonth='';});
 var prev=S;S=d;try{relinkAll();}finally{S=prev;}
 return d;
}
