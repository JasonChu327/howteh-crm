
/* ---------- Shell：Rail 分組、手機底部「更多」 ---------- */
function renderRail(){
 var groups=[],h='',col=document.body.classList.contains('collapsed');
 Object.keys(VIEWS).forEach(function(k){var s=VIEWS[k].sec,g=groups.filter(function(x){return x.s===s;})[0];if(!g){g={s:s,items:[]};groups.push(g);}g.items.push(k);});
 groups.forEach(function(g){var closed=!!RAIL_CLOSED[g.s];h+='<div class="rsec rtog" data-act="rail-sec" data-id="'+esc(g.s)+'"><span>'+esc(g.s)+'</span><span class="rcar">'+(closed?'▸':'▾')+'</span></div>';
  g.items.forEach(function(k){var v=VIEWS[k];h+='<div class="ri'+(R.view===k?' on':'')+(closed&&R.view!==k?' rhide':'')+'" data-act="nav" data-id="'+k+'" title="'+esc(v.t)+'">'+ic(v.ic,20)+'<span class="rl">'+esc(v.t)+'</span></div>';});});
 h+='<div class="rsec">整合</div><a class="ri" href="'+BCB_URL+'" target="_blank" rel="noopener" title="名片簿">'+ic('card',20)+'<span class="rl">名片簿 ↗</span></a>';
 h+='<div class="ri" data-act="cardsync" title="從名片簿同步客戶">'+ic('sync',20)+'<span class="rl">從名片簿同步客戶</span></div>';
 h+='<div class="ri" data-act="settings" title="設定">'+ic('gear',20)+'<span class="rl">設定</span></div>';
 h+='<div class="rfoot">HOWTEH CRM V2<br>Oracle Redwood 介面</div>';
 $('rail').innerHTML=h;
 var cur=(VIEWS[R.view]||VIEWS.dashboard).tab,tb='';
 TABS.forEach(function(t){tb+='<button class="'+(cur===t[0]?'on':'')+'" data-act="'+(t[0]==='more'?'more-sheet':'nav')+'" data-id="'+t[0]+'">'+ic(t[2])+'<span>'+t[1]+'</span></button>';});
 $('tabbar').innerHTML=tb;
}
function openSheet(){
 var h='<div class="sheet-back" data-act="mback"><div class="sheet" role="dialog" aria-label="更多功能"><div class="grab"></div><h4>更多功能</h4><div class="sheet-grid">';
 SHEET_ITEMS.forEach(function(x){h+='<button class="sbtn" data-act="nav" data-id="'+x[0]+'"><span class="si">'+ic(x[2],20)+'</span>'+esc(x[1])+'</button>';});
 h+='<a class="sbtn a" href="'+BCB_URL+'" target="_blank" rel="noopener"><span class="si">'+ic('card',20)+'</span>名片簿 ↗</a>';
 h+='<button class="sbtn" data-act="settings"><span class="si">'+ic('gear',20)+'</span>設定</button></div></div></div>';
 $('modalRoot').innerHTML=h;document.body.style.overflow='hidden';
}
var VIEW_FN=null;
function render(){
 var ae=document.activeElement,aid=ae&&ae.id,ss=null;
 try{if(ae&&ae.selectionStart!=null)ss=ae.selectionStart;}catch(e){}
 INV_C=null;
 if(relinkAll()){saveLocal();scheduleSync();}
 INV_C=null;
 if(!VIEWS[R.view])R.view='dashboard';
 renderRail();
 VIEW_FN=VIEW_FN||{dashboard:vDashboard,customers:vCustomers,visits:vVisits,tracking:vTracking,requests:vRequests,orders:vOrders,shipments:vShipments,inventory:vInventory,pricing:vPricing,budget:vBudget,margin:vMargin};
 $('main').innerHTML=cloudHintHtml()+sampleBanner()+VIEW_FN[R.view]();
 updateNet();
 if(aid&&$(aid)&&aid!=='gq'){var el=$(aid);el.focus();try{if(ss!=null)el.setSelectionRange(ss,ss);}catch(e){}}
}
function table(cols,rows,o){
 o=o||{};
 if(!rows.length)return '<div class="empty">'+esc(o.empty||'目前沒有資料')+'</div>';
 var act=o.type||o.extra;
 var h='<div class="tbl-wrap"><table class="dt"><thead><tr>'+cols.map(function(c){return '<th class="'+(c.num?'num':'')+'">'+esc(c.l)+'</th>';}).join('')+(act?'<th></th>':'')+'</tr></thead><tbody>';
 rows.forEach(function(r){
  h+='<tr>'+cols.map(function(c,i){var v=c.v(r);return '<td data-label="'+esc(c.l)+'" class="'+(c.num?'num ':'')+(i===0?'c-title ':'')+(c.w?'wrap ':'')+'">'+(v==null?'':v)+'</td>';}).join('');
  if(act){var ed=o.type?((!o.canEdit||o.canEdit(r))?actBtns(o.type,r.id):pill('自動產生','b')):'';h+='<td class="c-act">'+(o.extra?o.extra(r):'')+ed+'</td>';}
  h+='</tr>';
 });
 return h+'</tbody></table></div>';
}
function dateFilter(k,ph){return '<input type="date" class="inp date" id="f_'+k.replace('.','_')+'" data-filter="'+k+'" value="'+esc(fval(k))+'" title="'+esc(ph)+'" aria-label="'+esc(ph)+'">';}
function kpiStrip(arr){return '<div class="mini-kpis">'+arr.map(function(x){return '<span class="mk">'+esc(x[0])+'<b class="'+(x[2]||'')+'">'+x[1]+'</b></span>';}).join('')+'</div>';}

/* ---------- 總覽儀表板（含預算／庫存／出貨） ---------- */
function vDashboard(){
 var cm=thisMonth(),fcM=0,fAll=0,aAll=0;
 S.tracking.forEach(function(t){if(t.planMonth===cm)fcM+=num(t.forecast);if(t.actualShip!=null&&t.actualShip!==''){fAll+=num(t.forecast);aAll+=num(t.actualShip);}});
 var rate=fAll>0?aAll/fAll:null,rev=0,gp=0,revM=0;
 activeOrders().forEach(function(o){var c=orderCalc(o);rev+=c.rev;gp+=c.gp;if(o.month===cm)revM+=c.rev;});
 var inv=invAll(),parts=Object.keys(inv).map(function(k){return inv[k];});
 var invVal=parts.reduce(function(a,r){return a+Math.max(0,r.value);},0),lows=parts.filter(function(r){return r.status!=='充足';});
 var pend=S.shipments.filter(function(s){return s.status==='待出貨';}),openO=S.orders.filter(isOpenOrder);
 var bm=companyBudget(cm),bc=bm?budgetCalc(bm):null;
 var h=ph('總覽儀表板','HOWTEH CRM · '+cm,'<button class="btn" data-act="sync">'+ic('sync')+'雲端同步</button><button class="btn acc" data-act="new-order-ocr">'+ic('camera')+'拍照建單</button><button class="btn pri" data-act="new" data-t="orders">'+ic('plus')+'新增訂單</button>');
 h+='<div class="kpis">'+
  kpi('本月營收',moneyShort(revM),bm?'本月預算 '+moneyShort(num(bm.revenue)):'尚未設定本月預算')+
  kpi('本月預算達成率',bc?pct(bc.rr):'—',bc?budgetPill(bc.st)+' 毛利達成 '+pct(bc.gr):'<span class="xl" data-act="nav" data-id="budget">前往設定預算 →</span>',bc&&bc.st==='落後'?'a':(bc&&bc.st==='接近'?'y':''))+
  kpi('平均毛利率',pct(rev>0?gp/rev:null),'累計營收 '+moneyShort(rev)+'・毛利 '+moneyShort(gp))+
  kpi('實際出貨達成率',pct(rate),'已出貨 '+fmt(aAll)+' / Forecast '+fmt(fAll),rate!=null&&rate<0.9?'y':'')+
  kpi('庫存總值',moneyShort(invVal),lows.length?'<span class="red">⚠ 低庫存／缺貨 '+lows.length+' 項</span>':'低庫存預警 0 項',lows.length?'a':'')+
  kpi('待出貨',fmt(pend.length)+' 張','未交訂單 '+openO.length+' 筆',pend.length?'y':'')+
  kpi('本月 Forecast',fmt(fcM),cm+' 預計接單')+
  kpi('客戶總數',fmt(S.customers.length),'聯絡人 '+fmt(S.contacts.length)+' 位')+'</div>';
 var td=today();
 var fu=S.visits.filter(function(v){return v.followUp&&!v.done;}).sort(function(a,b){return a.followUp<b.followUp?-1:1;}).slice(0,6);
 h+='<div class="grid2">';
 h+='<div class="panel"><div class="panel-h"><h3>出貨待辦</h3><div class="acts"><button class="btn sm ghost" data-act="nav" data-id="shipments">出貨系統 →</button></div></div><div class="list">';
 var sl=pend.map(function(s){return '<div class="li" data-act="edit" data-t="shipments" data-id="'+esc(s.id)+'"><div><div class="lt">'+esc(s.shipNo)+' '+pill('待出貨','y')+'</div><div class="ls">'+esc(custName(s.customerId))+' · '+esc(s.partNo)+' · '+fmt(num(s.qty))+' · '+esc(s.shipDate||'')+'</div></div><div class="lr"><button class="btn sm pri" data-act="ship-confirm" data-id="'+esc(s.id)+'">確認出貨</button></div></div>';});
 openO.filter(function(o){return !pend.some(function(s){return s.orderId===o.id;});}).slice(0,6).forEach(function(o){var c=orderCalc(o);sl.push('<div class="li" data-act="edit" data-t="orders" data-id="'+esc(o.id)+'"><div><div class="lt">'+esc(o.orderNo)+' '+pill(o.status,ORDER_PILL[o.status])+'</div><div class="ls">'+esc(custName(o.customerId))+' · '+esc(o.partNo)+' · 未交 '+fmt(c.remain)+(o.dueDate?' · 交期 '+esc(o.dueDate):'')+'</div></div><div class="lr"><button class="btn sm" data-act="to-ship" data-id="'+esc(o.id)+'">轉出貨單</button></div></div>');});
 h+=(sl.length?sl.join(''):'<div class="empty">目前沒有待出貨 👍</div>')+'</div></div>';
 h+='<div class="panel"><div class="panel-h"><h3>快速操作</h3></div><div class="qa">'+
  '<button class="a" data-act="new-order-ocr"><span class="qi">'+ic('camera')+'</span>拍照／上傳訂單</button>'+
  '<button data-act="new" data-t="shipments"><span class="qi">'+ic('truck')+'</span>新增出貨單</button>'+
  '<button data-act="new" data-t="inventoryTx"><span class="qi">'+ic('box')+'</span>進貨入庫</button>'+
  '<button data-act="new" data-t="visits"><span class="qi">'+ic('visit')+'</span>新增拜訪紀錄</button>'+
  '<button class="a" data-act="ocr"><span class="qi">'+ic('camera')+'</span>OCR 確認交期單</button>'+
  '<button data-act="new" data-t="budgets"><span class="qi">'+ic('target')+'</span>新增預算</button>'+
  '<button class="a" data-act="cardsync"><span class="qi">'+ic('card')+'</span>從名片簿同步</button>'+
  '<button data-act="new" data-t="customers"><span class="qi">'+ic('users')+'</span>新增客戶</button></div></div>';
 h+='</div><div class="grid2 mt">';
 var bl=S.budgets.filter(function(b){return inPeriod(cm,b);});
 h+='<div class="panel"><div class="panel-h"><h3>本期預算達成</h3><div class="acts"><button class="btn sm ghost" data-act="nav" data-id="budget">預算系統 →</button></div></div><div class="list">'+(bl.length?bl.map(function(b){var c=budgetCalc(b);return '<div class="li" data-act="edit" data-t="budgets" data-id="'+esc(b.id)+'"><div style="flex:1;min-width:0"><div class="lt">'+esc(b.dim)+'・'+(b.dim==='全公司'?'全公司':esc(b.dim==='指定客戶'?custName(b.target):b.target))+' <span class="ls">'+esc(b.periodType+' '+b.period)+'</span></div><div class="ls">實際 '+moneyShort(c.rev)+' / 預算 '+moneyShort(num(b.revenue))+'</div>'+prog(c.rr)+'</div><div class="lr">'+budgetPill(c.st)+'</div></div>';}).join(''):'<div class="empty">本期尚無預算</div>')+'</div></div>';
 h+='<div class="panel"><div class="panel-h"><h3>庫存預警</h3><div class="acts"><button class="btn sm ghost" data-act="nav" data-id="inventory">進銷存 →</button></div></div><div class="list">'+(lows.length?lows.slice(0,8).map(function(r){return '<div class="li" data-act="goto-part" data-id="'+esc(r.partNo)+'"><div><div class="lt">'+esc(r.partNo)+'</div><div class="ls">可用 '+fmt(r.onHand)+' / 安全庫存 '+fmt(r.safety)+(r.openDemand?' · 未交需求 '+fmt(r.openDemand):'')+'</div></div><div class="lr">'+pill(r.status,INV_PILL[r.status])+'</div></div>';}).join(''):'<div class="empty">庫存皆充足 👍</div>')+'</div></div>';
 h+='</div><div class="grid2 mt">';
 h+='<div class="panel"><div class="panel-h"><h3>待追蹤提醒</h3><div class="acts"><button class="btn sm ghost" data-act="nav" data-id="visits">拜訪紀錄 →</button></div></div><div class="list">'+(fu.length?fu.map(function(v){var d=daysBetween(td,v.followUp);var p=d<0?pill('逾期 '+(-d)+' 天','r'):(d===0?pill('今天','y'):pill(d+' 天後','t'));return '<div class="li" data-act="open-cust" data-id="'+esc(v.customerId)+'" data-tab="visits"><div><div class="lt">'+esc(custName(v.customerId))+'</div><div class="ls">'+esc(v.nextStep||v.summary||'')+'</div></div><div class="lr">'+p+'<div class="ls">'+esc(v.followUp)+'</div></div></div>';}).join(''):'<div class="empty">目前沒有待追蹤事項 👍</div>')+'</div></div>';
 var pr=S.requests.filter(function(r){return r.status==='待確認'||r.status==='需催原廠';});
 h+='<div class="panel"><div class="panel-h"><h3>客戶 Request & Check 待處理</h3><div class="acts"><button class="btn sm ghost" data-act="nav" data-id="requests">全部 →</button></div></div><div class="list">'+(pr.length?pr.map(function(r){var c=reqCalc(r);return '<div class="li" data-act="edit" data-t="requests" data-id="'+esc(r.id)+'"><div><div class="lt">'+esc(custName(r.customerId))+'</div><div class="ls">'+esc(r.partNo)+' · 需求 '+fmt(num(r.qty))+' · 希望 '+esc(r.wantDate||'—')+'</div></div><div class="lr">'+pill(r.status,REQ_PILL[r.status])+'<div class="ls '+(c.gap<0?'red':'green')+'">'+(c.gap<0?'缺口 ':'餘裕 ')+fmt(Math.abs(c.gap))+'</div></div></div>';}).join(''):'<div class="empty">沒有待處理的 Request</div>')+'</div></div>';
 h+='</div>';
 return h;
}

/* ---------- 客戶拜訪紀錄（與客戶明細共用 visits） ---------- */
function vVisits(){
 var q=fval('vis.q'),cu=fval('vis.c'),st=fval('vis.st'),fr=fval('vis.from'),to=fval('vis.to'),cm=thisMonth();
 var all=S.visits;
 var rows=all.filter(function(v){if(cu&&v.customerId!==cu)return false;if(st&&visitStatus(v)!==st)return false;if(fr&&(v.date||'')<fr)return false;if(to&&(v.date||'')>to)return false;return match(q,[custName(v.customerId),contactName(v.contactId),v.topic,v.summary,v.nextStep]);}).sort(function(a,b){return (b.date||'')<(a.date||'')?-1:1;});
 var pendN=all.filter(function(v){var s=visitStatus(v);return s==='待追蹤'||s==='逾期';}).length,odN=all.filter(function(v){return visitStatus(v)==='逾期';}).length;
 var h=ph('客戶拜訪紀錄','跨客戶拜訪紀錄（與客戶明細「拜訪報告」同步）','<button class="btn" data-act="csv-visits">'+ic('download')+'匯出 CSV</button><button class="btn pri" data-act="new" data-t="visits">'+ic('plus')+'新增拜訪紀錄</button>');
 h+='<div class="kpis">'+kpi('總拜訪次數',fmt(all.length),'涵蓋 '+all.map(function(v){return v.customerId;}).filter(function(x,i,a){return a.indexOf(x)===i;}).length+' 家客戶')+kpi('本月拜訪數',fmt(all.filter(function(v){return (v.date||'').slice(0,7)===cm;}).length),cm)+kpi('待追蹤案件',fmt(pendN),'含逾期',pendN?'y':'')+kpi('已逾期追蹤',fmt(odN),odN?'<span class="red">請盡快追蹤</span>':'無逾期',odN?'a':'')+'</div>';
 h+='<div class="panel tblp"><div class="toolbar">'+finput('vis.q','搜尋客戶／對象／重點…')+fselect('vis.c','全部客戶',custOpts())+fselect('vis.st','全部狀態',VIS_STATUS)+dateFilter('vis.from','起始日期')+dateFilter('vis.to','結束日期')+'</div>'+table([
  {l:'拜訪日期',v:function(v){return '<b>'+esc(v.date||'—')+'</b>';}},
  {l:'客戶',v:function(v){return lc(v.customerId);}},
  {l:'拜訪對象',v:function(v){var k=byId('contacts',v.contactId);return k?esc(k.name)+(k.title?' <span class="muted">'+esc(k.title)+'</span>':''):'—';}},
  {l:'議題',v:function(v){return pill(v.topic||'拜訪','t');}},
  {l:'拜訪重點',w:1,v:function(v){return esc(v.summary||'');}},
  {l:'下一步待辦',w:1,v:function(v){return esc(v.nextStep||'');}},
  {l:'下次追蹤',v:function(v){return esc(v.followUp||'—');}},
  {l:'狀態',v:function(v){var s=visitStatus(v);return pill(s,VIS_PILL[s]);}}
 ],rows,{type:'visits',empty:'沒有符合條件的拜訪紀錄',extra:function(v){return v.done?'<button class="btn sm ghost" data-act="visit-done" data-id="'+esc(v.id)+'">↺ 改回待追蹤</button>':'<button class="btn sm pri" data-act="visit-done" data-id="'+esc(v.id)+'">✓ 標記已完成</button>';}})+'</div>';
 return h;
}

/* ---------- 產銷追蹤 / Request 表格（加上連結） ---------- */
function trackTable(rows){
 return table([
  {l:'End User',v:function(t){return lc(t.endUserId);}},
  {l:'品番',v:function(t){var p=priceOf(t.partNo);return lp(t.partNo)+(p?'<span class="sub">'+esc(p.brand||'')+' '+esc(p.spec||'')+'</span>':'');}},
  {l:'Forecast',num:1,v:function(t){return fmt(num(t.forecast));}},
  {l:'已接單量',num:1,v:function(t){return t.linked?fmt(num(t.orderedQty))+' <span class="pill b" title="已連動訂單">🔗</span>':'—';}},
  {l:'預計接單',v:function(t){return esc(t.planMonth||'—');}},
  {l:'原廠交期',v:function(t){return esc(t.factoryDate||'—');}},
  {l:'運輸方式',v:function(t){return t.transport?esc(TRANSPORT_LABEL[t.transport]||t.transport)+' <span class="muted">+'+trackCalc(t).days+'天</span>':'—';}},
  {l:'預計出貨',v:function(t){var c=trackCalc(t);return '<b>'+esc(c.est||'—')+'</b>'+(t.estShipManual?' <span class="muted" title="手動微調">✎</span>':'');}},
  {l:'實際接單',v:function(t){return esc(t.actualMonth||'—');}},
  {l:'實際出貨',num:1,v:function(t){return t.actualShip==null||t.actualShip===''?'—':fmt(num(t.actualShip));}},
  {l:'目前庫存',num:1,v:function(t){return stockBadge(t.partNo);}},
  {l:'達成率',v:function(t){var c=trackCalc(t);return pill(c.label,c.cls);}},
  {l:'差異數',num:1,v:function(t){var c=trackCalc(t);return c.diff==null?'—':'<span class="'+(c.diff<0?'red':'green')+'">'+(c.diff>0?'+':'')+fmt(c.diff)+'</span>';}},
  {l:'OCR',v:function(t){return t.ocr&&t.ocr.confirmed?'<span title="'+esc((t.ocr.at||'')+' '+(t.ocr.note||''))+'">'+pill('OCR 已確認 ✓','g')+'</span>':'<span class="muted">—</span>';}}
 ],rows,{type:'tracking',empty:'尚無產銷追蹤資料'});
}
function reqTable(rows){
 return table([
  {l:'客戶',v:function(r){return lc(r.customerId);}},
  {l:'品番',v:function(r){return lp(r.partNo);}},
  {l:'需求數量',num:1,v:function(r){return fmt(num(r.qty));}},
  {l:'希望交期',v:function(r){return esc(r.wantDate||'—');}},
  {l:'目前可用庫存',num:1,v:function(r){return fmt(reqCalc(r).stock);}},
  {l:'缺口/餘裕',num:1,v:function(r){var c=reqCalc(r);return c.gap<0?pill('缺口 '+fmt(-c.gap),'r'):pill('餘裕 '+fmt(c.gap),'g');}},
  {l:'最近預計出貨',v:function(r){return esc(reqCalc(r).next||'—');}},
  {l:'狀態',v:function(r){return pill(r.status||'待確認',REQ_PILL[r.status||'待確認']);}},
  {l:'備註',w:1,v:function(r){return esc(r.note||'');}}
 ],rows,{type:'requests',empty:'尚無客戶 Request'});
}

/* ---------- 訂單管理 ---------- */
var ORDER_SEG=[['orders','訂單管理'],['shipments','出貨系統'],['margin','毛利分析']];
function orderTable(rows){
 return table([
  {l:'訂單編號',v:function(o){return lo(o)+(o.orderPhoto?' <button class="ph-btn" data-act="photo" data-id="'+esc(o.id)+'" title="查看訂單原單">📷 原單</button>':'');}},
  {l:'客戶 PO',v:function(o){return esc(o.poNo||'—');}},
  {l:'客戶',v:function(o){return lc(o.customerId);}},
  {l:'End User',v:function(o){return lc(o.endUserId||o.customerId);}},
  {l:'品番',v:function(o){return lp(o.partNo)+' '+stockBadge(o.partNo,orderCalc(o).remain);}},
  {l:'接單月份',v:function(o){return esc(o.month||'—');}},
  {l:'訂購數量',num:1,v:function(o){return fmt(orderCalc(o).qty);}},
  {l:'已出貨量',num:1,v:function(o){return fmt(num(o.shippedQty));}},
  {l:'未交餘量',num:1,v:function(o){var c=orderCalc(o);return c.remain>0?'<b class="'+(o.dueDate&&o.dueDate<today()&&o.status!=='已結案'&&o.status!=='取消'?'red':'')+'">'+fmt(c.remain)+'</b>':'0';}},
  {l:'要求交期',v:function(o){return esc(o.dueDate||'—');}},
  {l:'訂單狀態',v:function(o){return pill(o.status||'待確認',ORDER_PILL[o.status||'待確認']);}},
  {l:'成交單價',num:1,v:function(o){return fmtP(num(o.unitPrice));}},
  {l:'單位成本',num:1,v:function(o){return fmtP(r4(orderCalc(o).unitCost));}},
  {l:'營收',num:1,v:function(o){return money(orderCalc(o).rev);}},
  {l:'毛利額',num:1,v:function(o){var c=orderCalc(o);return '<b class="'+(c.gp<0?'red':'')+'">'+money(c.gp)+'</b>';}},
  {l:'毛利率',v:function(o){var g=orderCalc(o).gm;return pill(pct(g),g==null?'':(g>=0.25?'g':(g>=0.15?'y':'r')));}}
 ],rows,{type:'orders',empty:'尚無訂單',extra:function(o){return isOpenOrder(o)?'<button class="btn sm pri" data-act="to-ship" data-id="'+esc(o.id)+'">'+ic('truck',14)+' 轉出貨單</button>':'';}});
}
function vOrders(){
 var q=fval('ord.q'),m=fval('ord.m'),st=fval('ord.st');
 var months=[];S.orders.forEach(function(o){if(o.month&&months.indexOf(o.month)<0)months.push(o.month);});months.sort().reverse();
 var rows=S.orders.filter(function(o){if(m&&o.month!==m)return false;if(st&&o.status!==st)return false;return match(q,[o.orderNo,o.poNo,o.partNo,custName(o.customerId),custName(o.endUserId)]);}).sort(function(a,b){return (b.month||'')<(a.month||'')?-1:((b.month||'')>(a.month||'')?1:String(b.orderNo).localeCompare(String(a.orderNo)));});
 var rev=0,gp=0,rem=0,open=0;rows.forEach(function(o){if(o.status==='取消')return;var c=orderCalc(o);rev+=c.rev;gp+=c.gp;if(isOpenOrder(o)){open++;rem+=c.remain;}});
 var h=ph('訂單管理','訂單 → 出貨 → 進銷存 → 產銷追蹤 → 預算／毛利 全連動','<button class="btn acc" data-act="new-order-ocr">'+ic('camera')+'📷 拍照／上傳訂單 OCR 自動建單</button><button class="btn" data-act="csv-orders">'+ic('download')+'匯出 Excel (CSV)</button><button class="btn pri" data-act="new" data-t="orders">'+ic('plus')+'新增訂單</button>');
 h+=seg(ORDER_SEG,'orders');
 h+=kpiStrip([['訂單數',rows.length],['未結訂單',open,open?'':''],['未交餘量',fmt(rem)],['營收',moneyShort(rev)],['毛利額',moneyShort(gp)],['毛利率',pct(rev>0?gp/rev:null)]]);
 h+='<div class="panel tblp"><div class="toolbar">'+finput('ord.q','搜尋訂單／PO／客戶／品番…')+fselect('ord.m','全部月份',months)+fselect('ord.st','全部狀態',ORDER_STATUS)+'</div>'+orderTable(rows)+'</div><div class="hint mt">金額單位 NT$；營收＝訂購數量 × 成交單價，單位成本由成本賣價表自動帶入。出貨單「確認出貨」後自動更新已出貨量、訂單狀態、進銷存扣庫與產銷追蹤實際出貨。</div>';
 return h;
}

/* ---------- 出貨系統 ---------- */
function vShipments(){
 var q=fval('shp.q'),st=fval('shp.st'),cm=thisMonth();
 var rows=S.shipments.filter(function(s){if(st&&s.status!==st)return false;var o=byId('orders',s.orderId);return match(q,[s.shipNo,s.partNo,s.trackingNo,custName(s.customerId),o&&o.orderNo,o&&o.poNo]);}).sort(function(a,b){return (b.shipDate||'')<(a.shipDate||'')?-1:1;});
 var cnt={};SHIP_STATUS.forEach(function(x){cnt[x]=S.shipments.filter(function(s){return s.status===x;}).length;});
 var mq=S.shipments.filter(function(s){return shipConfirmed(s)&&(s.shipDate||'').slice(0,7)===cm;}).reduce(function(a,s){return a+num(s.qty);},0);
 var h=ph('出貨系統','出貨單 → 自動扣庫存（銷貨出庫）＋ 更新訂單已出貨量 ＋ 產銷追蹤實際出貨','<button class="btn" data-act="csv-shipments">'+ic('download')+'匯出 CSV</button><button class="btn pri" data-act="new" data-t="shipments">'+ic('plus')+'新增出貨單</button>');
 h+=seg(ORDER_SEG,'shipments');
 h+=kpiStrip([['待出貨',cnt['待出貨'],cnt['待出貨']?'red':''],['運送中',cnt['運送中']],['已簽收',cnt['已簽收']],['本月出貨量',fmt(mq)]]);
 h+='<div class="panel tblp"><div class="toolbar">'+finput('shp.q','搜尋出貨單／訂單／提單號…')+fselect('shp.st','全部狀態',SHIP_STATUS)+'</div>'+table([
  {l:'出貨單號',v:function(s){return '<b>'+esc(s.shipNo)+'</b>';}},
  {l:'關聯訂單',v:function(s){return lo(byId('orders',s.orderId));}},
  {l:'客戶',v:function(s){return lc(s.customerId);}},
  {l:'品番',v:function(s){return lp(s.partNo);}},
  {l:'出貨數量',num:1,v:function(s){return fmt(num(s.qty));}},
  {l:'出貨日期',v:function(s){return esc(s.shipDate||'—');}},
  {l:'運輸方式',v:function(s){return esc(TRANSPORT_LABEL[s.transport]||s.transport||'—');}},
  {l:'物流/提單單號',v:function(s){return esc(s.trackingNo||'—');}},
  {l:'預計到貨',v:function(s){return '<b>'+esc(s.eta||'—')+'</b>';}},
  {l:'實際簽收',v:function(s){return esc(s.signedDate||'—');}},
  {l:'狀態',v:function(s){return pill(s.status,SHIP_PILL[s.status])+(shipConfirmed(s)?' <span class="pill t" title="已寫入進銷存">已扣庫</span>':'');}}
 ],rows,{type:'shipments',empty:'尚無出貨單',extra:function(s){return s.status==='待出貨'?'<button class="btn sm pri" data-act="ship-confirm" data-id="'+esc(s.id)+'">✓ 確認出貨</button>':(s.status==='運送中'?'<button class="btn sm" data-act="ship-sign" data-id="'+esc(s.id)+'">已簽收</button>':'');}})+'</div>';
 h+='<div class="hint mt">預計到貨日＝出貨日期＋運輸天數（海運船期 +21、陸運 +7、空運 +4），可手動微調。狀態為「運送中／已簽收」即視為已出貨。</div>';
 return h;
}

/* ---------- 進銷存系統 ---------- */
function vInventory(){
 var inv=invAll(),list=Object.keys(inv).map(function(k){return inv[k];}).sort(function(a,b){return a.partNo.localeCompare(b.partNo);});
 var tab=R.invTab==='tx'?'tx':'stock';
 var val=list.reduce(function(a,r){return a+Math.max(0,r.value);},0),low=list.filter(function(r){return r.status==='低庫存預警';}).length,out=list.filter(function(r){return r.status==='缺貨';}).length;
 var h=ph('進銷存系統','即時庫存（依品番）＋ 進出貨流水帳','<button class="btn" data-act="'+(tab==='tx'?'csv-tx':'csv-inventory')+'">'+ic('download')+'匯出 CSV</button><button class="btn pri" data-act="new" data-t="inventoryTx">'+ic('plus')+'新增入庫／出庫／調整</button>');
 h+='<div class="seg"><button class="'+(tab==='stock'?'on':'')+'" data-act="inv-tab" data-id="stock">即時庫存總覽</button><button class="'+(tab==='tx'?'on':'')+'" data-act="inv-tab" data-id="tx">進出貨流水帳</button></div>';
 h+=kpiStrip([['品番數',list.length],['庫存總值',moneyShort(val)],['低庫存預警',low,low?'red':''],['缺貨',out,out?'red':''],['流水帳筆數',S.inventoryTx.length]]);
 if(tab==='stock'){
  var q=fval('inv.q'),st=fval('inv.st');
  var rows=list.filter(function(r){if(st&&r.status!==st)return false;return match(q,[r.partNo,r.p&&r.p.brand,r.p&&r.p.spec]);}).map(function(r){r.id=r.partNo;return r;});
  h+='<div class="panel tblp"><div class="toolbar">'+finput('inv.q','搜尋品番／品牌…')+fselect('inv.st','全部狀態',['充足','低庫存預警','缺貨'])+'</div>'+table([
   {l:'品番',v:function(r){return '<b>'+esc(r.partNo)+'</b>';}},
   {l:'品牌/品名',v:function(r){return r.p?esc((r.p.brand||'')+' '+(r.p.spec||'')):'<span class="muted">未建成本賣價</span>';}},
   {l:'累計進貨',num:1,v:function(r){return fmt(r.inQty);}},
   {l:'累計銷貨',num:1,v:function(r){return fmt(r.outQty);}},
   {l:'庫存調整',num:1,v:function(r){return r.adj?fmt(r.adj):'—';}},
   {l:'目前可用庫存',num:1,v:function(r){return '<b>'+fmt(r.onHand)+'</b>'+(r.fromTracking?'<span class="sub">取自產銷備庫存</span>':'');}},
   {l:'未交訂單需求',num:1,v:function(r){return r.openDemand?fmt(r.openDemand):'—';}},
   {l:'安全庫存',num:1,v:function(r){return '<input class="safety" inputmode="numeric" data-safety="'+esc(r.partNo)+'" value="'+(r.safety||'')+'" placeholder="0" aria-label="安全庫存">';}},
   {l:'庫存總值',num:1,v:function(r){return money(r.value);}},
   {l:'狀態',v:function(r){return pill(r.status,INV_PILL[r.status]);}}
  ],rows,{empty:'尚無品番',extra:function(r){return '<button class="btn sm" data-act="inv-in" data-id="'+esc(r.partNo)+'">＋入庫</button><button class="btn sm ghost" data-act="part-pricing" data-id="'+esc(r.partNo)+'">成本賣價</button>';}})+'</div>';
  h+='<div class="hint mt">目前可用庫存＝進貨入庫 − 銷貨出庫 ± 庫存調整（尚無流水帳的品番暫以產銷追蹤表「備庫存」計）。庫存總值以成本賣價表的台幣成本計。安全庫存可直接修改。</div>';
 } else {
  var q2=fval('tx.q'),ty=fval('tx.ty');
  var rows2=S.inventoryTx.filter(function(x){if(ty&&x.type!==ty)return false;return match(q2,[x.partNo,x.docNo,x.party,x.note]);}).sort(function(a,b){return (b.date||'')<(a.date||'')?-1:((b.date||'')>(a.date||'')?1:0);});
  h+='<div class="panel tblp"><div class="toolbar">'+finput('tx.q','搜尋品番／單號／對象…')+fselect('tx.ty','全部類型',TX_TYPES)+'</div>'+table([
   {l:'日期',v:function(x){return '<b>'+esc(x.date||'—')+'</b>';}},
   {l:'單號',v:function(x){return esc(x.docNo||'—');}},
   {l:'類型',v:function(x){return pill(x.type,TX_PILL[x.type]);}},
   {l:'品番',v:function(x){return lp(x.partNo);}},
   {l:'數量 (+/-)',num:1,v:function(x){var q=num(x.qty);return '<span class="'+(q>=0?'qty-in':'qty-out')+'">'+(q>0?'+':'')+fmt(q)+'</span>';}},
   {l:'單價',num:1,v:function(x){return x.unitPrice==null||x.unitPrice===''?'—':fmtP(num(x.unitPrice));}},
   {l:'關聯客戶/原廠',v:function(x){return esc(x.party||'—');}},
   {l:'備註',w:1,v:function(x){var s=x.shipmentId?byId('shipments',x.shipmentId):null;return esc(x.note||'')+(s?' <span class="xl" data-act="edit" data-t="shipments" data-id="'+esc(s.id)+'">'+esc(s.shipNo)+'</span>':'');}}
  ],rows2,{type:'inventoryTx',empty:'尚無進出貨紀錄',canEdit:function(x){return !x.shipmentId;}})+'</div>';
 }
 return h;
}

/* ---------- 預算系統 ---------- */
function vBudget(){
 var dim=fval('bud.d'),pt=fval('bud.p'),q=fval('bud.q');
 var rows=S.budgets.filter(function(b){if(dim&&b.dim!==dim)return false;if(pt&&b.periodType!==pt)return false;return match(q,[b.period,b.target,custName(b.target),b.note]);}).sort(function(a,b){return String(b.period).localeCompare(String(a.period));});
 var br=0,ar=0,bg=0,ag=0;rows.forEach(function(b){var c=budgetCalc(b);br+=num(b.revenue);ar+=c.rev;bg+=num(b.gp);ag+=c.gp;});
 var cb=companyBudget(thisMonth()),cc=cb?budgetCalc(cb):null;
 var h=ph('預算系統','預算 vs. 實際（自動彙總訂單營收與毛利）','<button class="btn" data-act="csv-budget">'+ic('download')+'匯出 CSV</button><button class="btn pri" data-act="new" data-t="budgets">'+ic('plus')+'新增預算</button>');
 h+='<div class="kpis">'+kpi('本月全公司達成率',cc?pct(cc.rr):'—',cc?budgetPill(cc.st)+' 實際 '+moneyShort(cc.rev)+' / '+moneyShort(num(cb.revenue)):'尚未設定本月預算',cc&&cc.st==='落後'?'a':'')+kpi('預算營收（篩選）',moneyShort(br),'實際 '+moneyShort(ar))+kpi('營收達成率',pct(br>0?ar/br:null),'差異 '+moneyShort(ar-br),br>0&&ar/br<0.8?'a':'')+kpi('預算毛利（篩選）',moneyShort(bg),'實際 '+moneyShort(ag))+kpi('毛利達成率',pct(bg>0?ag/bg:null),'差異 '+moneyShort(ag-bg))+'</div>';
 h+='<div class="panel tblp"><div class="toolbar">'+finput('bud.q','搜尋期間／對象…')+fselect('bud.d','全部維度',BUDGET_DIMS)+fselect('bud.p','全部期間類型',PERIOD_TYPES)+'</div>'+table([
  {l:'期間',v:function(b){return '<b>'+esc(b.period)+'</b> <span class="muted">'+esc(b.periodType||'月')+'</span>';}},
  {l:'維度',v:function(b){return pill(b.dim,b.dim==='全公司'?'o':(b.dim==='指定客戶'?'t':'b'));}},
  {l:'目標對象',v:function(b){return budgetTarget(b);}},
  {l:'預算營收',num:1,v:function(b){return money(num(b.revenue));}},
  {l:'實際營收',num:1,v:function(b){return money(budgetCalc(b).rev);}},
  {l:'營收達成率',v:function(b){return prog(budgetCalc(b).rr);}},
  {l:'預算毛利',num:1,v:function(b){return money(num(b.gp));}},
  {l:'實際毛利',num:1,v:function(b){return money(budgetCalc(b).gp);}},
  {l:'毛利達成率',v:function(b){return prog(budgetCalc(b).gr);}},
  {l:'營收差異額',num:1,v:function(b){var d=budgetCalc(b).diff;return '<span class="'+(d<0?'red':'green')+'">'+(d>0?'+':'')+money(d)+'</span>';}},
  {l:'狀態',v:function(b){return budgetPill(budgetCalc(b).st);}},
  {l:'備註',w:1,v:function(b){return esc(b.note||'');}}
 ],rows,{type:'budgets',empty:'尚無預算，按「新增預算」開始規劃'})+'</div><div class="hint mt">實際營收／毛利即時彙總自訂單管理（排除取消訂單）：全公司＝期間內全部訂單；指定客戶＝該客戶訂單；產品線＝成本賣價表「原廠品牌」相符的品番。達標 ≥100%、接近 ≥80%、落後 &lt;80%。</div>';
 return h;
}

/* ---------- 毛利分析 ---------- */
function marginGroups(by){
 var g={};
 activeOrders().forEach(function(o){
  var k=by==='cust'?(custName(o.customerId)||'（未指定）'):(by==='month'?(o.month||'（未指定）'):(o.partNo||'（未指定）'));
  var c=orderCalc(o);if(!g[k])g[k]={k:k,rev:0,cost:0,gp:0,qty:0,n:0};
  g[k].rev+=c.rev;g[k].cost+=c.cost;g[k].gp+=c.gp;g[k].qty+=c.qty;g[k].n++;
 });
 var a=Object.keys(g).map(function(k){var x=g[k];x.gm=x.rev>0?x.gp/x.rev:null;return x;});
 if(by==='month')a.sort(function(x,y){return x.k<y.k?-1:1;});else a.sort(function(x,y){return y.rev-x.rev;});
 return a;
}
function vMargin(){
 var by=R.marginBy,a=marginGroups(by);
 var h=ph('毛利分析','訂單 → 毛利分析儀表板（即時連動訂單與成本賣價）','<button class="btn" data-act="csv-margin">'+ic('download')+'匯出 Excel (CSV)</button>');
 h+=seg(ORDER_SEG,'margin');
 var rev=0,gp=0,cost=0;a.forEach(function(x){rev+=x.rev;gp+=x.gp;cost+=x.cost;});
 h+='<div class="kpis">'+kpi('總營收',moneyShort(rev),money(rev))+kpi('總成本',moneyShort(cost),money(cost))+kpi('毛利額',moneyShort(gp),money(gp),'a')+kpi('平均毛利率',pct(rev>0?gp/rev:null),'共 '+activeOrders().length+' 筆訂單')+'</div>';
 var mx=a.reduce(function(m,x){return Math.max(m,x.rev);},0)||1;
 h+='<div class="panel"><div class="panel-h"><h3>彙總圖表</h3><div class="acts"><div class="seg" style="margin:0">'+[['part','依品番'],['cust','依客戶'],['month','依月份']].map(function(i){return '<button class="'+(by===i[0]?'on':'')+'" data-act="margin-by" data-id="'+i[0]+'">'+i[1]+'</button>';}).join('')+'</div></div></div><div class="panel-b">';
 h+='<div class="chart-legend"><span><i style="background:#B8DCD8"></i>營收</span><span><i style="background:var(--accent)"></i>毛利額</span></div>';
 h+=a.length?'<div class="bars">'+a.map(function(x){return '<div class="bar-row"><div class="bar-l" title="'+esc(x.k)+'">'+esc(x.k)+'</div><div class="bar-track"><div class="bar" style="width:'+(x.rev/mx*100).toFixed(1)+'%"></div><div class="bar gp" style="width:'+(Math.max(0,x.gp)/mx*100).toFixed(1)+'%"></div></div><div class="bar-v">'+moneyShort(x.rev)+'<br><span class="muted">毛利 '+pct(x.gm)+'</span></div></div>';}).join('')+'</div>':'<div class="empty">尚無訂單資料</div>';
 h+='</div></div><div class="panel tblp mt">'+table([
  {l:by==='cust'?'客戶':(by==='month'?'月份':'品番'),v:function(x){return '<b>'+esc(x.k)+'</b>';}},
  {l:'訂單數',num:1,v:function(x){return fmt(x.n);}},{l:'訂購量',num:1,v:function(x){return fmt(x.qty);}},
  {l:'營收',num:1,v:function(x){return money(x.rev);}},{l:'成本',num:1,v:function(x){return money(x.cost);}},
  {l:'毛利額',num:1,v:function(x){return '<b>'+money(x.gp)+'</b>';}},
  {l:'毛利率',v:function(x){return pill(pct(x.gm),x.gm==null?'':(x.gm>=0.25?'g':(x.gm>=0.15?'y':'r')));}}
 ],a.map(function(x,i){x.id='g'+i;return x;}),{empty:'尚無資料'})+'</div>';
 return h;
}
