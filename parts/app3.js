
/* ===================== Tracking ===================== */
function trackTable(rows){
 return table([
  {l:'End User',v:function(t){return esc(custName(t.endUserId)||'—');}},
  {l:'品番',v:function(t){var p=priceOf(t.partNo);return '<b>'+esc(t.partNo)+'</b>'+(p?'<span class="sub">'+esc(p.brand||'')+' '+esc(p.spec||'')+'</span>':'');}},
  {l:'Forecast',num:1,v:function(t){return fmt(num(t.forecast));}},
  {l:'預計接單',v:function(t){return esc(t.planMonth||'—');}},
  {l:'原廠交期',v:function(t){return esc(t.factoryDate||'—');}},
  {l:'運輸方式',v:function(t){return t.transport?esc(t.transport)+' <span class="muted">+'+trackCalc(t).days+'天</span>':'—';}},
  {l:'預計出貨',v:function(t){var c=trackCalc(t);return '<b>'+esc(c.est||'—')+'</b>'+(t.estShipManual?' <span class="muted" title="手動微調">✎</span>':'');}},
  {l:'實際接單',v:function(t){return esc(t.actualMonth||'—');}},
  {l:'實際出貨',num:1,v:function(t){return t.actualShip==null||t.actualShip===''?'—':fmt(num(t.actualShip));}},
  {l:'備庫存',num:1,v:function(t){var c=trackCalc(t);return fmt(num(t.stock))+(c.low?' '+pill('低','r'):'');}},
  {l:'達成率',v:function(t){var c=trackCalc(t);return pill(c.label,c.cls);}},
  {l:'差異數',num:1,v:function(t){var c=trackCalc(t);return c.diff==null?'—':'<span class="'+(c.diff<0?'red':'green')+'">'+(c.diff>0?'+':'')+fmt(c.diff)+'</span>';}},
  {l:'OCR',v:function(t){return t.ocr&&t.ocr.confirmed?'<span title="'+esc((t.ocr.at||'')+' '+(t.ocr.note||''))+'">'+pill('OCR 已確認 ✓','g')+'</span>':'<span class="muted">—</span>';}}
 ],rows,{type:'tracking',empty:'尚無產銷追蹤資料'});
}
function vTracking(){
 var q=fval('trk.q'),eu=fval('trk.eu'),m=fval('trk.m');
 var months=[];S.tracking.forEach(function(t){if(t.planMonth&&months.indexOf(t.planMonth)<0)months.push(t.planMonth);});months.sort();
 var rows=S.tracking.filter(function(t){if(eu&&t.endUserId!==eu)return false;if(m&&t.planMonth!==m)return false;return match(q,[t.partNo,custName(t.endUserId),t.note,t.transport]);}).sort(function(a,b){return (a.planMonth||'')<(b.planMonth||'')?-1:((a.planMonth||'')>(b.planMonth||'')?1:String(a.partNo).localeCompare(String(b.partNo)));});
 var f=0,a=0,fa=0,ocr=0,low=0;rows.forEach(function(t){f+=num(t.forecast);if(t.actualShip!=null&&t.actualShip!==''){a+=num(t.actualShip);fa+=num(t.forecast);}if(t.ocr&&t.ocr.confirmed)ocr++;if(trackCalc(t).low)low++;});
 var h=ph('核心產銷追蹤表','End User × 品番 · Forecast & Delivery','<button class="btn acc" data-act="ocr">'+ic('camera')+'📷 OCR 確認交期單</button><button class="btn pri" data-act="new" data-t="tracking">'+ic('plus')+'新增追蹤</button>');
 h+=seg([['tracking','產銷追蹤表'],['requests','Request & Check']],'tracking');
 h+='<div class="mini-kpis"><span class="mk">筆數<b>'+rows.length+'</b></span><span class="mk">Forecast<b>'+fmt(f)+'</b></span><span class="mk">已出貨達成率<b>'+pct(fa>0?a/fa:null)+'</b></span><span class="mk">OCR 已確認<b>'+ocr+'</b></span><span class="mk">低庫存<b class="'+(low?'red':'')+'">'+low+'</b></span></div>';
 h+='<div class="panel tblp"><div class="toolbar">'+finput('trk.q','搜尋品番／End User…')+fselect('trk.eu','全部 End User',custOpts())+fselect('trk.m','全部月份',months)+'<button class="btn" data-act="csv-tracking">'+ic('download')+'匯出 CSV</button></div>'+trackTable(rows)+'</div>';
 h+='<div class="hint mt">運輸天數預設：船期 +21 天、陸運 +7 天、空運 +4 天（可在每筆自訂）；預計出貨 = 原廠交期 + 運輸天數，可勾選手動微調。達成率 = 實際出貨 ÷ Forecast（≥90% 綠、60–90% 黃、&lt;60% 紅）。低庫存 = 備庫存 &lt; Forecast 20%。</div>';
 return h;
}
/* ===================== Requests ===================== */
function reqTable(rows){
 return table([
  {l:'客戶',v:function(r){return esc(custName(r.customerId)||'—');}},
  {l:'品番',v:function(r){return '<b>'+esc(r.partNo)+'</b>';}},
  {l:'需求數量',num:1,v:function(r){return fmt(num(r.qty));}},
  {l:'希望交期',v:function(r){return esc(r.wantDate||'—');}},
  {l:'目前備庫存',num:1,v:function(r){return fmt(reqCalc(r).stock);}},
  {l:'缺口/餘裕',num:1,v:function(r){var c=reqCalc(r);return c.gap<0?pill('缺口 '+fmt(-c.gap),'r'):pill('餘裕 '+fmt(c.gap),'g');}},
  {l:'最近預計出貨',v:function(r){return esc(reqCalc(r).next||'—');}},
  {l:'狀態',v:function(r){return pill(r.status||'待確認',REQ_PILL[r.status||'待確認']);}},
  {l:'備註',w:1,v:function(r){return esc(r.note||'');}}
 ],rows,{type:'requests',empty:'尚無客戶 Request'});
}
function vRequests(){
 var q=fval('req.q'),st=fval('req.st');
 var rows=S.requests.filter(function(r){if(st&&r.status!==st)return false;return match(q,[r.partNo,custName(r.customerId),r.note]);}).sort(function(a,b){return (a.wantDate||'')<(b.wantDate||'')?-1:1;});
 var h=ph('客戶 Request & Check','拉貨與備庫存快查（連動產銷追蹤表的備庫存與預計出貨）','<button class="btn pri" data-act="new" data-t="requests">'+ic('plus')+'新增 Request</button>');
 h+=seg([['tracking','產銷追蹤表'],['requests','Request & Check']],'requests');
 var cnt={};REQ_STATUS.forEach(function(s){cnt[s]=0;});S.requests.forEach(function(r){cnt[r.status||'待確認']=(cnt[r.status||'待確認']||0)+1;});
 h+='<div class="mini-kpis">'+REQ_STATUS.map(function(s){return '<span class="mk">'+esc(s)+'<b>'+cnt[s]+'</b></span>';}).join('')+'</div>';
 h+='<div class="panel tblp"><div class="toolbar">'+finput('req.q','搜尋客戶／品番…')+fselect('req.st','全部狀態',REQ_STATUS)+'</div>'+reqTable(rows)+'</div>';
 return h;
}
/* ===================== Pricing ===================== */
function vPricing(){
 var q=fval('pr.q'),cur=fval('pr.cur');
 var rows=S.pricing.filter(function(p){if(cur&&p.currency!==cur)return false;return match(q,[p.partNo,p.brand,p.spec,p.note]);}).sort(function(a,b){return String(a.partNo).localeCompare(String(b.partNo));});
 var h=ph('成本賣價系統','以品番為主鍵 · 連動產銷追蹤與訂單','<button class="btn" data-act="csv-pricing">'+ic('download')+'匯出 CSV</button><button class="btn pri" data-act="new" data-t="pricing">'+ic('plus')+'新增品番</button>');
 var gmAvg=0,n=0;rows.forEach(function(p){var c=priceCalc(p);if(c.gm!=null){gmAvg+=c.gm;n++;}});
 h+='<div class="mini-kpis"><span class="mk">品番數<b>'+rows.length+'</b></span><span class="mk">平均單位毛利率<b>'+pct(n?gmAvg/n:null)+'</b></span></div>';
 h+='<div class="panel tblp"><div class="toolbar">'+finput('pr.q','搜尋品番／品牌／規格…')+fselect('pr.cur','全部幣別',['USD','TWD','RMB'])+'</div>'+table([
  {l:'品番',v:function(p){return '<b>'+esc(p.partNo)+'</b>';}},
  {l:'原廠品牌',v:function(p){return esc(p.brand||'—');}},
  {l:'品名規格',v:function(p){return esc(p.spec||'—');}},
  {l:'幣別',v:function(p){return esc(p.currency||'USD');}},
  {l:'匯率',num:1,v:function(p){return fmtP(num(p.rate));}},
  {l:'進貨成本',num:1,v:function(p){return fmtP(num(p.cost));}},
  {l:'客戶賣價',num:1,v:function(p){return fmtP(num(p.price));}},
  {l:'單位毛利',num:1,v:function(p){return fmtP(r4(priceCalc(p).um));}},
  {l:'毛利率',v:function(p){var g=priceCalc(p).gm;return pill(pct(g),g==null?'':(g>=0.25?'g':(g>=0.15?'y':'r')));}},
  {l:'台幣成本/賣價',num:1,v:function(p){var c=priceCalc(p);return fmtP(r4(c.costT))+' / '+fmtP(r4(c.priceT));}},
  {l:'生效日',v:function(p){return esc(p.effective||'—');}},
  {l:'備註',w:1,v:function(p){return esc(p.note||'');}}
 ],rows,{type:'pricing',empty:'尚無成本賣價資料'})+'</div>';
 return h;
}
/* ===================== Orders ===================== */
function orderTable(rows){
 return table([
  {l:'訂單編號',v:function(o){return '<b>'+esc(o.orderNo||'—')+'</b>';}},
  {l:'客戶',v:function(o){return esc(custName(o.customerId)||'—');}},
  {l:'End User',v:function(o){return esc(custName(o.endUserId)||'—');}},
  {l:'品番',v:function(o){return esc(o.partNo);}},
  {l:'接單月份',v:function(o){return esc(o.month||'—');}},
  {l:'實際出貨量',num:1,v:function(o){return fmt(num(o.qty));}},
  {l:'備庫存扣抵',num:1,v:function(o){return fmt(num(o.stockOffset));}},
  {l:'成交單價',num:1,v:function(o){return fmtP(num(o.unitPrice));}},
  {l:'進貨成本',num:1,v:function(o){return fmtP(r4(orderCalc(o).unitCost));}},
  {l:'營收',num:1,v:function(o){return money(orderCalc(o).rev);}},
  {l:'總成本',num:1,v:function(o){return money(orderCalc(o).cost);}},
  {l:'毛利額',num:1,v:function(o){var c=orderCalc(o);return '<b class="'+(c.gp<0?'red':'')+'">'+money(c.gp)+'</b>';}},
  {l:'毛利率',v:function(o){var g=orderCalc(o).gm;return pill(pct(g),g==null?'':(g>=0.25?'g':(g>=0.15?'y':'r')));}},
  {l:'狀態',v:function(o){return pill(o.status||'已接單',ORDER_PILL[o.status||'已接單']);}}
 ],rows,{type:'orders',empty:'尚無訂單'});
}
function vOrders(){
 var q=fval('ord.q'),m=fval('ord.m'),st=fval('ord.st');
 var months=[];S.orders.forEach(function(o){if(o.month&&months.indexOf(o.month)<0)months.push(o.month);});months.sort().reverse();
 var rows=S.orders.filter(function(o){if(m&&o.month!==m)return false;if(st&&o.status!==st)return false;return match(q,[o.orderNo,o.partNo,custName(o.customerId),custName(o.endUserId)]);}).sort(function(a,b){return (b.month||'')<(a.month||'')?-1:((b.month||'')>(a.month||'')?1:String(b.orderNo).localeCompare(String(a.orderNo)));});
 var rev=0,gp=0;rows.forEach(function(o){if(o.status==='取消')return;var c=orderCalc(o);rev+=c.rev;gp+=c.gp;});
 var h=ph('訂單系統','訂單 → 毛利分析（成交價 × 成本賣價自動帶入）','<button class="btn" data-act="csv-orders">'+ic('download')+'匯出 Excel (CSV)</button><button class="btn pri" data-act="new" data-t="orders">'+ic('plus')+'新增訂單</button>');
 h+=seg([['orders','訂單明細'],['margin','毛利分析']],'orders');
 h+='<div class="mini-kpis"><span class="mk">訂單數<b>'+rows.length+'</b></span><span class="mk">營收<b>'+moneyShort(rev)+'</b></span><span class="mk">毛利額<b>'+moneyShort(gp)+'</b></span><span class="mk">毛利率<b>'+pct(rev>0?gp/rev:null)+'</b></span></div>';
 h+='<div class="panel tblp"><div class="toolbar">'+finput('ord.q','搜尋訂單編號／客戶／品番…')+fselect('ord.m','全部月份',months)+fselect('ord.st','全部狀態',ORDER_STATUS)+'</div>'+orderTable(rows)+'</div><div class="hint mt">金額單位：新台幣（NT$）。進貨成本依成本賣價表「進貨成本 × 匯率」自動帶入，可於訂單內自訂。取消的訂單不計入營收。</div>';
 return h;
}
function marginGroups(by){
 var g={};
 activeOrders().forEach(function(o){
  var k=by==='cust'?(custName(o.customerId)||'（未指定）'):(by==='month'?(o.month||'（未指定）'):(o.partNo||'（未指定）'));
  var c=orderCalc(o);if(!g[k])g[k]={k:k,rev:0,cost:0,gp:0,qty:0,n:0};
  g[k].rev+=c.rev;g[k].cost+=c.cost;g[k].gp+=c.gp;g[k].qty+=num(o.qty);g[k].n++;
 });
 var a=Object.keys(g).map(function(k){var x=g[k];x.gm=x.rev>0?x.gp/x.rev:null;return x;});
 if(by==='month')a.sort(function(x,y){return x.k<y.k?-1:1;});else a.sort(function(x,y){return y.rev-x.rev;});
 return a;
}
function vMargin(){
 var by=R.marginBy,a=marginGroups(by);
 var h=ph('毛利分析','訂單 → 毛利分析儀表板','<button class="btn" data-act="csv-margin">'+ic('download')+'匯出 Excel (CSV)</button>');
 h+=seg([['orders','訂單明細'],['margin','毛利分析']],'margin');
 var rev=0,gp=0,cost=0;a.forEach(function(x){rev+=x.rev;gp+=x.gp;cost+=x.cost;});
 h+='<div class="kpis">'+kpi('總營收',moneyShort(rev),money(rev))+kpi('總成本',moneyShort(cost),money(cost))+kpi('毛利額',moneyShort(gp),money(gp),'a')+kpi('平均毛利率',pct(rev>0?gp/rev:null),'共 '+activeOrders().length+' 筆訂單')+'</div>';
 var mx=a.reduce(function(m,x){return Math.max(m,x.rev);},0)||1;
 h+='<div class="panel"><div class="panel-h"><h3>彙總圖表</h3><div class="acts"><div class="seg" style="margin:0">'+[['part','依品番'],['cust','依客戶'],['month','依月份']].map(function(i){return '<button class="'+(by===i[0]?'on':'')+'" data-act="margin-by" data-id="'+i[0]+'">'+i[1]+'</button>';}).join('')+'</div></div></div><div class="panel-b">';
 h+='<div class="chart-legend"><span><i style="background:#B8DCD8"></i>營收</span><span><i style="background:var(--accent)"></i>毛利額</span></div>';
 h+=a.length?'<div class="bars">'+a.map(function(x){return '<div class="bar-row"><div class="bar-l" title="'+esc(x.k)+'">'+esc(x.k)+'</div><div class="bar-track"><div class="bar" style="width:'+(x.rev/mx*100).toFixed(1)+'%"></div><div class="bar gp" style="width:'+(Math.max(0,x.gp)/mx*100).toFixed(1)+'%"></div></div><div class="bar-v">'+moneyShort(x.rev)+'<br><span class="muted">毛利 '+pct(x.gm)+'</span></div></div>';}).join('')+'</div>':'<div class="empty">尚無訂單資料</div>';
 h+='</div></div><div class="panel tblp mt">'+table([
  {l:by==='cust'?'客戶':(by==='month'?'月份':'品番'),v:function(x){return '<b>'+esc(x.k)+'</b>';}},
  {l:'訂單數',num:1,v:function(x){return fmt(x.n);}},
  {l:'出貨量',num:1,v:function(x){return fmt(x.qty);}},
  {l:'營收',num:1,v:function(x){return money(x.rev);}},
  {l:'成本',num:1,v:function(x){return money(x.cost);}},
  {l:'毛利額',num:1,v:function(x){return '<b>'+money(x.gp)+'</b>';}},
  {l:'毛利率',v:function(x){return pill(pct(x.gm),x.gm==null?'':(x.gm>=0.25?'g':(x.gm>=0.15?'y':'r')));}}
 ],a.map(function(x,i){x.id='g'+i;return x;}),{empty:'尚無資料'})+'</div>';
 return h;
}
/* ===================== CSV ===================== */
function csvCell(v){if(typeof v==='number')return isFinite(v)?String(v):'';v=v==null?'':String(v);if(/^[\s]*[=+@\-\t\r]/.test(v)&&!/^\s*-?[\d,]+(\.\d+)?\s*$/.test(v))v="'"+v;return /[",\r\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}
function downloadCsv(name,rows){
 var txt='\ufeff'+rows.map(function(r){return r.map(csvCell).join(',');}).join('\r\n');
 var blob=new Blob([txt],{type:'text/csv;charset=utf-8'});
 var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();
 setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},1500);toast('已匯出 '+name,'ok');
}
function stamp(){return today().replace(/-/g,'');}
function csvOrders(){var rows=[['訂單編號','客戶','End User','品番','接單月份','實際出貨量','備庫存扣抵','成交單價(NT$)','進貨成本(NT$)','營收','總成本','毛利額','毛利率%','狀態']];S.orders.forEach(function(o){var c=orderCalc(o);rows.push([o.orderNo,custName(o.customerId),custName(o.endUserId),o.partNo,o.month,num(o.qty),num(o.stockOffset),num(o.unitPrice),r4(c.unitCost),Math.round(c.rev),Math.round(c.cost),Math.round(c.gp),c.gm==null?'':(c.gm*100).toFixed(2),o.status]);});downloadCsv('HOWTEH_訂單明細_'+stamp()+'.csv',rows);}
function csvMargin(){var lab={part:'品番',cust:'客戶',month:'月份'}[R.marginBy];var rows=[[lab,'訂單數','出貨量','營收','成本','毛利額','毛利率%']];marginGroups(R.marginBy).forEach(function(x){rows.push([x.k,x.n,x.qty,Math.round(x.rev),Math.round(x.cost),Math.round(x.gp),x.gm==null?'':(x.gm*100).toFixed(2)]);});downloadCsv('HOWTEH_毛利分析_依'+lab+'_'+stamp()+'.csv',rows);}
function csvTracking(){var rows=[['End User','品番','Forecast','預計接單','原廠交期','運輸方式','運輸天數','預計出貨','實際接單月份','實際出貨','備庫存','達成率%','差異數','OCR 確認']];S.tracking.forEach(function(t){var c=trackCalc(t);rows.push([custName(t.endUserId),t.partNo,num(t.forecast),t.planMonth,t.factoryDate,t.transport,c.days,c.est,t.actualMonth,t.actualShip==null?'':t.actualShip,num(t.stock),c.rate==null?'':(c.rate*100).toFixed(1),c.diff==null?'':c.diff,t.ocr&&t.ocr.confirmed?'是':'']);});downloadCsv('HOWTEH_產銷追蹤_'+stamp()+'.csv',rows);}
function csvPricing(){var rows=[['品番','原廠品牌','品名規格','幣別','匯率','進貨成本','客戶賣價','單位毛利','毛利率%','生效日','備註']];S.pricing.forEach(function(p){var c=priceCalc(p);rows.push([p.partNo,p.brand,p.spec,p.currency,p.rate,p.cost,p.price,r4(c.um),c.gm==null?'':(c.gm*100).toFixed(2),p.effective,p.note]);});downloadCsv('HOWTEH_成本賣價_'+stamp()+'.csv',rows);}
