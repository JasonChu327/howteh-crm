
/* ===================== UI State & Router ===================== */
var R={view:'dashboard',cust:null,custTab:'overview',custDetail:false,f:{},marginBy:'part'};
var VIEWS={
 dashboard:{t:'總覽儀表板',ic:'dash',tab:'dashboard',sec:'工作台'},
 customers:{t:'客戶管理',ic:'users',tab:'customers',sec:'客戶'},
 tracking:{t:'產銷追蹤',ic:'track',tab:'tracking',sec:'產銷'},
 requests:{t:'客戶 Request & Check',ic:'check',tab:'tracking',sec:'產銷'},
 pricing:{t:'成本賣價',ic:'price',tab:'pricing',sec:'價格與訂單'},
 orders:{t:'訂單系統',ic:'order',tab:'orders',sec:'價格與訂單'},
 margin:{t:'毛利分析',ic:'chart',tab:'orders',sec:'價格與訂單'}
};
var TABS=[['dashboard','總覽','dash'],['customers','客戶','users'],['tracking','產銷','track'],['pricing','報價','price'],['orders','訂單','order']];
function isMobile(){return window.matchMedia('(max-width: 899px)').matches;}
function go(v,opts){R.view=v;opts=opts||{};if(opts.cust!==undefined){R.cust=opts.cust;R.custDetail=!!opts.cust;}if(opts.tab)R.custTab=opts.tab;if(opts.q!==undefined)R.f[v+'.q']=opts.q;try{history.replaceState(null,'','#'+v);}catch(e){}render();window.scrollTo(0,0);}
function renderRail(){
 var h='',sec='';
 Object.keys(VIEWS).forEach(function(k){var v=VIEWS[k];if(v.sec!==sec){sec=v.sec;h+='<div class="rsec">'+esc(sec)+'</div>';}h+='<div class="ri'+(R.view===k?' on':'')+'" data-act="nav" data-id="'+k+'" title="'+esc(v.t)+'">'+ic(v.ic,20)+'<span class="rl">'+esc(v.t)+'</span></div>';});
 h+='<div class="rsec">整合</div><a class="ri" href="'+BCB_URL+'" target="_blank" rel="noopener" title="名片簿">'+ic('card',20)+'<span class="rl">名片簿 ↗</span></a>';
 h+='<div class="ri" data-act="cardsync" title="從名片簿同步客戶">'+ic('sync',20)+'<span class="rl">從名片簿同步客戶</span></div>';
 h+='<div class="ri" data-act="settings" title="設定">'+ic('gear',20)+'<span class="rl">設定</span></div>';
 h+='<div class="rfoot">HOWTEH CRM V1<br>Oracle Redwood 介面</div>';
 $('rail').innerHTML=h;
 var tb='';var cur=VIEWS[R.view].tab;
 TABS.forEach(function(t){tb+='<button class="'+(cur===t[0]?'on':'')+'" data-act="nav" data-id="'+t[0]+'">'+ic(t[2])+'<span>'+t[1]+'</span></button>';});
 $('tabbar').innerHTML=tb;
}
function render(){
 var ae=document.activeElement,aid=ae&&ae.id,ss=null;
 try{if(ae&&ae.selectionStart!=null)ss=ae.selectionStart;}catch(e){}
 renderRail();
 var fn={dashboard:vDashboard,customers:vCustomers,tracking:vTracking,requests:vRequests,pricing:vPricing,orders:vOrders,margin:vMargin}[R.view]||vDashboard;
 $('main').innerHTML=sampleBanner()+fn();
 if(aid&&$(aid)&&aid!=='gq'){var el=$(aid);el.focus();try{if(ss!=null)el.setSelectionRange(ss,ss);}catch(e){}}
}
function sampleBanner(){
 if(!hasSample()||S.sampleDismissed)return '';
 return '<div class="banner"><span>💡 目前顯示範例資料，可隨時一鍵清空並從名片簿同步正式資料</span><div class="acts"><button class="btn sm" data-act="cardsync">'+ic('card')+'從名片簿同步</button><button class="btn sm acc" data-act="clear-sample">清空範例資料</button><button class="btn sm ghost" data-act="dismiss-sample" title="隱藏提示">✕</button></div></div>';
}
function ph(title,crumb,acts){return '<div class="ph"><div><div class="crumb">'+esc(crumb||'HOWTEH CRM')+'</div><h1>'+esc(title)+'</h1></div>'+(acts?'<div class="acts">'+acts+'</div>':'')+'</div>';}
function seg(items,cur){return '<div class="seg">'+items.map(function(i){return '<button class="'+(cur===i[0]?'on':'')+'" data-act="nav" data-id="'+i[0]+'">'+esc(i[1])+'</button>';}).join('')+'</div>';}
function kpi(l,v,s,c){return '<div class="kpi '+(c||'')+'"><div class="kpi-l">'+esc(l)+'</div><div class="kpi-v">'+v+'</div>'+(s?'<div class="kpi-s">'+s+'</div>':'')+'</div>';}
function fval(k){return R.f[k]||'';}
function finput(k,ph){return '<input class="inp grow" id="f_'+k.replace('.','_')+'" data-filter="'+k+'" placeholder="'+esc(ph)+'" value="'+esc(fval(k))+'" type="search">';}
function fselect(k,label,opts){return '<select class="sel" id="fs_'+k.replace('.','_')+'" data-fsel="'+k+'"><option value="">'+esc(label)+'</option>'+opts.map(function(o){var v=Array.isArray(o)?o[0]:o,t=Array.isArray(o)?o[1]:o;return '<option value="'+esc(v)+'"'+(fval(k)===v?' selected':'')+'>'+esc(t)+'</option>';}).join('')+'</select>';}
function custOpts(){return S.customers.slice().sort(function(a,b){return a.name.localeCompare(b.name,'zh-Hant');}).map(function(c){return [c.id,c.name];});}
function match(q,arr){q=String(q||'').trim().toLowerCase();if(!q)return true;return arr.some(function(x){return String(x==null?'':x).toLowerCase().indexOf(q)>=0;});}
function actBtns(t,id){return '<button class="ibtn" data-act="edit" data-t="'+t+'" data-id="'+esc(id)+'" title="編輯">'+ic('edit')+'</button><button class="ibtn del" data-act="del" data-t="'+t+'" data-id="'+esc(id)+'" title="刪除">'+ic('trash')+'</button>';}
function table(cols,rows,o){
 o=o||{};
 if(!rows.length)return '<div class="empty">'+esc(o.empty||'目前沒有資料')+'</div>';
 var h='<div class="tbl-wrap"><table class="dt"><thead><tr>'+cols.map(function(c){return '<th class="'+(c.num?'num':'')+'">'+esc(c.l)+'</th>';}).join('')+(o.type?'<th></th>':'')+'</tr></thead><tbody>';
 rows.forEach(function(r){
  var ra=o.rowAct?' class="clickable" data-act="'+o.rowAct+'" data-t="'+(o.type||'')+'" data-id="'+esc(r.id)+'"':'';
  h+='<tr'+ra+'>'+cols.map(function(c,i){var v=c.v(r);return '<td data-label="'+esc(c.l)+'" class="'+(c.num?'num ':'')+(i===0?'c-title ':'')+(c.hm?'c-hm ':'')+(c.w?'wrap ':'')+'">'+(v==null?'':v)+'</td>';}).join('')+(o.type?'<td class="c-act">'+actBtns(o.type,r.id)+'</td>':'')+'</tr>';
 });
 return h+'</tbody></table></div>';
}

/* ===================== Dashboard ===================== */
function vDashboard(){
 var cm=thisMonth(),fcM=0,fAll=0,aAll=0,stock=0,low=0;
 S.tracking.forEach(function(t){var c=trackCalc(t);if(t.planMonth===cm)fcM+=num(t.forecast);if(t.actualShip!=null&&t.actualShip!==''){fAll+=num(t.forecast);aAll+=num(t.actualShip);}stock+=num(t.stock);if(c.low)low++;});
 var rev=0,gp=0;activeOrders().forEach(function(o){var c=orderCalc(o);rev+=c.rev;gp+=c.gp;});
 var rate=fAll>0?aAll/fAll:null;
 var h=ph('總覽儀表板','HOWTEH CRM · '+cm,'<button class="btn" data-act="sync">'+ic('sync')+'雲端同步</button><button class="btn pri" data-act="new" data-t="customers">'+ic('plus')+'新增客戶</button>');
 h+='<div class="kpis">'+kpi('客戶總數',fmt(S.customers.length),'聯絡人 '+fmt(S.contacts.length)+' 位')+kpi('本月 Forecast 總量',fmt(fcM),cm+' 預計接單')+kpi('實際出貨達成率',pct(rate),'已出貨 '+fmt(aAll)+' / Forecast '+fmt(fAll),rate!=null&&rate<0.9?'y':'')+kpi('備庫存總量',fmt(stock),(low?'<span class="red">⚠ 低庫存預警 '+low+' 項</span>':'低庫存預警 0 項'),low?'a':'')+kpi('總營收',moneyShort(rev),'毛利 '+moneyShort(gp))+kpi('平均毛利率',pct(rev>0?gp/rev:null),'共 '+activeOrders().length+' 筆訂單')+'</div>';
 // follow ups
 var td=today();
 var fu=S.visits.filter(function(v){return v.followUp&&!v.done;}).sort(function(a,b){return a.followUp<b.followUp?-1:1;}).slice(0,6);
 var recent=S.visits.slice().sort(function(a,b){return (b.date||'')<(a.date||'')?-1:1;}).slice(0,5);
 var pend=S.requests.filter(function(r){return r.status==='待確認'||r.status==='需催原廠';});
 h+='<div class="grid2">';
 h+='<div class="panel"><div class="panel-h"><h3>待追蹤提醒</h3><div class="acts"><button class="btn sm" data-act="new" data-t="visits">'+ic('plus')+'新增拜訪報告</button></div></div><div class="list">'+(fu.length?fu.map(function(v){var d=daysBetween(td,v.followUp);var p=d<0?pill('逾期 '+(-d)+' 天','r'):(d===0?pill('今天','y'):pill(d+' 天後','t'));return '<div class="li" data-act="open-cust" data-id="'+esc(v.customerId)+'" data-tab="visits"><div><div class="lt">'+esc(custName(v.customerId))+'</div><div class="ls">'+esc(v.nextStep||v.summary||'')+'</div></div><div class="lr">'+p+'<div class="ls">'+esc(v.followUp)+'</div></div></div>';}).join(''):'<div class="empty">目前沒有待追蹤事項 👍</div>')+'</div></div>';
 h+='<div class="panel"><div class="panel-h"><h3>快速操作</h3></div><div class="qa">'+
  '<button data-act="new" data-t="customers"><span class="qi">'+ic('users')+'</span>新增客戶</button>'+
  '<button data-act="new" data-t="visits"><span class="qi">'+ic('visit')+'</span>新增拜訪報告</button>'+
  '<button class="a" data-act="ocr"><span class="qi">'+ic('camera')+'</span>OCR 確認交期單</button>'+
  '<button class="a" data-act="cardsync"><span class="qi">'+ic('card')+'</span>從名片簿同步</button>'+
  '<button data-act="new" data-t="requests"><span class="qi">'+ic('check')+'</span>新增 Request</button>'+
  '<button data-act="new" data-t="orders"><span class="qi">'+ic('order')+'</span>新增訂單</button></div></div>';
 h+='</div><div class="grid2 mt">';
 h+='<div class="panel"><div class="panel-h"><h3>近期拜訪報告</h3><div class="acts"><button class="btn sm ghost" data-act="nav" data-id="customers">查看客戶 →</button></div></div><div class="list">'+(recent.length?recent.map(function(v){return '<div class="li" data-act="open-cust" data-id="'+esc(v.customerId)+'" data-tab="visits"><div><div class="lt">'+esc(custName(v.customerId))+' '+pill(v.topic||'拜訪','t')+'</div><div class="ls">'+esc(contactName(v.contactId))+' · '+esc((v.summary||'').slice(0,60))+'</div></div><div class="lr ls">'+esc(v.date)+'</div></div>';}).join(''):'<div class="empty">尚無拜訪報告</div>')+'</div></div>';
 h+='<div class="panel"><div class="panel-h"><h3>客戶 Request & Check 待處理</h3><div class="acts"><button class="btn sm ghost" data-act="nav" data-id="requests">全部 →</button></div></div><div class="list">'+(pend.length?pend.map(function(r){var c=reqCalc(r);return '<div class="li" data-act="edit" data-t="requests" data-id="'+esc(r.id)+'"><div><div class="lt">'+esc(custName(r.customerId))+'</div><div class="ls">'+esc(r.partNo)+' · 需求 '+fmt(num(r.qty))+' · 希望 '+esc(r.wantDate||'—')+'</div></div><div class="lr">'+pill(r.status,REQ_PILL[r.status])+'<div class="ls '+(c.gap<0?'red':'green')+'">'+(c.gap<0?'缺口 ':'餘裕 ')+fmt(Math.abs(c.gap))+'</div></div></div>';}).join(''):'<div class="empty">沒有待處理的 Request</div>')+'</div></div>';
 h+='</div>';
 return h;
}

/* ===================== Customers ===================== */
function vCustomers(){
 var q=fval('cust.q'),ind=fval('cust.ind'),own=fval('cust.own');
 var owners=[];S.customers.forEach(function(c){if(c.owner&&owners.indexOf(c.owner)<0)owners.push(c.owner);});
 var list=S.customers.filter(function(c){if(ind&&c.industry!==ind)return false;if(own&&c.owner!==own)return false;var cn=S.contacts.filter(function(k){return k.customerId===c.id;}).map(function(k){return k.name;}).join(' ');return match(q,[c.name,c.industry,c.endUserType,c.owner,c.address,cn]);}).sort(function(a,b){return a.name.localeCompare(b.name,'zh-Hant');});
 if(R.cust&&!byId('customers',R.cust)){R.cust=null;R.custDetail=false;}
 if(!R.cust&&list.length&&!isMobile())R.cust=list[0].id;
 var acts='<a class="btn" href="'+BCB_URL+'" target="_blank" rel="noopener">'+ic('ext')+'開啟名片簿 ↗</a><button class="btn" data-act="cardsync">'+ic('card')+'從名片簿同步客戶</button><button class="btn pri" data-act="new" data-t="customers">'+ic('plus')+'新增客戶</button>';
 var mobileDetail=isMobile()&&R.custDetail&&R.cust;
 var h='';
 if(!mobileDetail)h+=ph('客戶管理','客戶 · 組織架構 · 拜訪報告',acts);
 var left='<div class="panel"><div class="toolbar clist-tb">'+finput('cust.q','搜尋客戶／聯絡人…')+fselect('cust.ind','全部產業',INDUSTRIES)+fselect('cust.own','全部業務',owners)+'</div><div class="clist">'+(list.length?list.map(function(c){var n=S.contacts.filter(function(k){return k.customerId===c.id;}).length;return '<div class="ci'+(c.id===R.cust&&!isMobile()?' on':'')+'" data-act="open-cust" data-id="'+esc(c.id)+'"><div class="cn">'+esc(c.name)+'</div><div class="cm">'+pill(c.industry||'未分類','t')+(c.type&&c.type!=='客戶'?pill(c.type,''):'')+'<span>👤 '+n+'</span><span>業務 '+esc(c.owner||'—')+'</span>'+(c.sample?'<span>範例</span>':'')+'</div></div>';}).join(''):'<div class="empty">找不到客戶。<br>可按「從名片簿同步客戶」匯入。</div>')+'</div></div>';
 if(isMobile()){h+=mobileDetail?custDetail(byId('customers',R.cust)):left;return h;}
 h+='<div class="split">'+left+'<div>'+(R.cust?custDetail(byId('customers',R.cust)):'<div class="panel empty">請選擇左側客戶</div>')+'</div></div>';
 return h;
}
function custDetail(c){
 if(!c)return '';
 var kids=S.contacts.filter(function(k){return k.customerId===c.id;});
 var vis=S.visits.filter(function(v){return v.customerId===c.id;});
 var trk=S.tracking.filter(function(t){return t.endUserId===c.id;});
 var ords=S.orders.filter(function(o){return o.customerId===c.id||o.endUserId===c.id;});
 var rev=0,gp=0;ords.forEach(function(o){if(o.status==='取消')return;var x=orderCalc(o);rev+=x.rev;gp+=x.gp;});
 var fc=trk.reduce(function(a,t){return a+num(t.forecast);},0);
 var tabs=[['overview','概覽'],['org','組織架構（'+kids.length+'）'],['visits','拜訪報告（'+vis.length+'）'],['related','關聯產銷與訂單']];
 var h='<div class="panel">';
 h+='<div class="dh">'+(isMobile()?'<button class="ibtn" data-act="cust-back" title="返回">'+ic('back',22)+'</button>':'')+'<div class="av">'+initials(c.name)+'</div><div style="flex:1;min-width:0"><h2>'+esc(c.name)+'</h2><div class="cm" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">'+pill(c.type||'客戶','o')+pill(c.industry||'未分類','t')+(c.endUserType?pill(c.endUserType,'b'):'')+'</div></div><div class="acts"><button class="btn sm" data-act="edit" data-t="customers" data-id="'+esc(c.id)+'">'+ic('edit')+'編輯</button><button class="btn sm" data-act="new" data-t="visits" data-p="'+esc(c.id)+'">'+ic('plus')+'拜訪報告</button><button class="btn sm danger" data-act="del" data-t="customers" data-id="'+esc(c.id)+'">'+ic('trash')+'</button></div></div>';
 h+='<div class="tabs">'+tabs.map(function(t){return '<button class="'+(R.custTab===t[0]?'on':'')+'" data-act="cust-tab" data-id="'+t[0]+'">'+esc(t[1])+'</button>';}).join('')+'</div><div class="panel-b">';
 if(R.custTab==='overview'){
  h+='<div class="mini-kpis"><span class="mk">聯絡人<b>'+kids.length+'</b></span><span class="mk">拜訪次數<b>'+vis.length+'</b></span><span class="mk">Forecast 總量<b>'+fmt(fc)+'</b></span><span class="mk">營收<b>'+moneyShort(rev)+'</b></span><span class="mk">毛利率<b>'+pct(rev>0?gp/rev:null)+'</b></span></div>';
  h+='<div class="kv">'+[['公司名稱',c.name],['類型',c.type],['產業',c.industry],['End User 屬性',c.endUserType],['負責業務',c.owner],['電話',c.phone],['網站',c.website]].map(function(x){return '<div><div class="k">'+x[0]+'</div><div class="v">'+esc(x[1]||'—')+'</div></div>';}).join('')+'<div class="full"><div class="k">地址</div><div class="v">'+esc(c.address||'—')+'</div></div><div class="full"><div class="k">備註</div><div class="v" style="white-space:pre-wrap">'+esc(c.note||'—')+'</div></div>'+(c.source?'<div class="full"><div class="k">資料來源</div><div class="v">'+esc(c.source)+'</div></div>':'')+'</div>';
 } else if(R.custTab==='org'){
  h+='<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px"><div class="legend">'+ROLES.map(function(r){return pill(r+' '+kids.filter(function(k){return (k.role||'其他')===r;}).length,ROLE_PILL[r]);}).join('')+'</div><button class="btn sm pri" style="margin-left:auto" data-act="new" data-t="contacts" data-p="'+esc(c.id)+'">'+ic('plus')+'新增聯絡人</button></div>';
  h+=orgTree(kids);
 } else if(R.custTab==='visits'){
  h+='<div style="display:flex;margin-bottom:10px"><button class="btn sm pri" style="margin-left:auto" data-act="new" data-t="visits" data-p="'+esc(c.id)+'">'+ic('plus')+'新增拜訪報告</button></div>';
  h+=table([
   {l:'拜訪日期',v:function(v){return esc(v.date)+' '+pill(v.topic||'拜訪','t');}},
   {l:'拜訪對象',v:function(v){return esc(contactName(v.contactId)||v.contactText||'—');}},
   {l:'拜訪重點',w:1,v:function(v){return '<span style="white-space:pre-wrap">'+esc(v.summary||'')+'</span>';}},
   {l:'下一步待辦',w:1,v:function(v){return esc(v.nextStep||'');}},
   {l:'下次追蹤',v:function(v){if(!v.followUp)return '—';if(v.done)return pill('已完成','g');var d=daysBetween(today(),v.followUp);return esc(v.followUp)+' '+(d<0?pill('逾期','r'):pill(d+' 天後','t'));}}
  ],vis.slice().sort(function(a,b){return (b.date||'')<(a.date||'')?-1:1;}),{type:'visits',empty:'尚無拜訪報告'});
 } else {
  h+='<div class="sec-t">產銷追蹤（End User = 此客戶）</div>'+trackTable(trk);
  h+='<div class="sec-t">訂單</div>'+orderTable(ords);
  var rq=S.requests.filter(function(r){return r.customerId===c.id;});
  h+='<div class="sec-t">Request & Check</div>'+reqTable(rq);
 }
 return h+'</div></div>';
}
function orgTree(kids){
 if(!kids.length)return '<div class="empty">尚無聯絡人，可新增或從名片簿同步。</div>';
 var ids={};kids.forEach(function(k){ids[k.id]=1;});
 var order={'決策者':0,'採購':1,'RD':2,'業務':3,'其他':4};
 function sorted(a){return a.slice().sort(function(x,y){return (order[x.role]||4)-(order[y.role]||4)||String(x.name).localeCompare(String(y.name),'zh-Hant');});}
 var seen={};
 function node(k){
  if(seen[k.id])return '';seen[k.id]=1;
  var ch=sorted(kids.filter(function(x){return x.managerId===k.id&&x.id!==k.id;}));
  var role=k.role||'其他';
  return '<li><div class="node r-'+esc(role)+'"><div class="navatar">'+initials(k.name)+'</div><div style="min-width:0"><div class="nm">'+esc(k.name)+' '+pill(role,ROLE_PILL[role])+'</div><div class="nt">'+esc([k.title,k.dept].filter(Boolean).join(' · ')||'—')+(k.managerId&&ids[k.managerId]?' ｜ 直屬：'+esc(contactName(k.managerId)):'')+'</div><div class="nc">'+(k.phone||k.mobile?'<a href="tel:'+esc(k.mobile||k.phone)+'">'+ic('phone',14)+' '+esc(k.mobile||k.phone)+'</a>':'')+(k.email?'<a href="mailto:'+esc(k.email)+'">'+ic('mail',14)+' '+esc(k.email)+'</a>':'')+(k.cardId?'<a class="card-link" href="../business-card-book/?cardId='+encodeURIComponent(k.cardId)+'" title="在名片簿查看原名片">📇 查看原名片</a>':'')+'</div></div><div class="na">'+actBtns('contacts',k.id)+'</div></div>'+(ch.length?'<ul>'+ch.map(node).join('')+'</ul>':'')+'</li>';
 }
 var roots=sorted(kids.filter(function(k){return !k.managerId||!ids[k.managerId]||k.managerId===k.id;}));
 var h='<ul class="tree">'+roots.map(node).join('');
 kids.forEach(function(k){if(!seen[k.id])h+=node(k);});
 return h+'</ul>';
}
