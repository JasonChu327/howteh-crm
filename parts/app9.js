
/* ---------- 表單：訂單（拍照 OCR）／出貨／進銷存／預算 ---------- */
function orderOpts(curId){return S.orders.filter(function(o){return o.status!=='取消'&&(isOpenOrder(o)||o.id===curId);}).map(function(o){return [o.id,o.orderNo+' · '+custName(o.customerId)+' · '+o.partNo+' · 未交 '+fmt(orderCalc(o).remain)];});}
function brandOpts(){var a=[];S.pricing.forEach(function(p){var b=String(p.brand||'').trim();if(b&&a.indexOf(b)<0)a.push(b);});return a.sort();}
FORMS.orders={t:'訂單',fields:[
 {k:'orderPhoto',l:'訂單原單照片',type:'photo',full:1},
 {k:'orderNo',l:'訂單編號',req:1,def:function(){return nextNo('SO',S.orders,'orderNo');}},
 {k:'poNo',l:'客戶 PO 號'},
 {k:'customerId',l:'客戶',type:'select',req:1,opts:function(v){var o=[['','（請選擇）']];if(v._newCust)o.push(['__new__','＋ 新增客戶：'+v._newCust]);return o.concat(custOpts());}},
 {k:'endUserId',l:'End User',type:'select',opts:function(v){var o=[['','（同客戶）']];if(v._newEU)o.push(['__newEU__','＋ 新增 End User：'+v._newEU]);return o.concat(custOpts());}},
 {k:'partNo',l:'品番',list:'partList',req:1},
 {k:'status',l:'訂單狀態',type:'select',opts:ORDER_STATUS,def:'待確認'},
 {k:'orderQty',l:'訂購數量',type:'number',req:1},
 {k:'month',l:'接單月份',type:'month',def:thisMonth},
 {k:'dueDate',l:'要求交期',type:'date'},
 {k:'unitPrice',l:'成交單價（NT$）',type:'number'},
 {k:'unitCost',l:'單位成本（NT$，自動帶入）',type:'number'},
 {k:'autoPricing',l:'自動同步新增品番至成本賣價表',type:'check',def:true,full:1},
 {k:'autoTracking',l:'自動同步至產銷追蹤（End User × 品番）',type:'check',def:true,full:1},
 {k:'note',l:'備註／單據摘要',type:'textarea',full:1}],calc:calcOrder};
FORMS.shipments={t:'出貨單',fields:[
 {k:'shipNo',l:'出貨單號',req:1,def:function(){return nextNo('SH',S.shipments,'shipNo');}},
 {k:'status',l:'狀態',type:'select',opts:SHIP_STATUS,def:'待出貨'},
 {k:'orderId',l:'關聯訂單編號',type:'select',full:1,opts:function(v){return [['','（不關聯訂單）']].concat(orderOpts(v.orderId));}},
 {k:'customerId',l:'客戶',type:'select',req:1,opts:function(){return [['','（請選擇）']].concat(custOpts());}},
 {k:'partNo',l:'品番',list:'partList',req:1},
 {k:'qty',l:'出貨數量',type:'number',req:1},
 {k:'shipDate',l:'出貨日期',type:'date',def:today,req:1},
 {k:'transport',l:'運輸方式',type:'select',opts:[['船期','海運船期'],['陸運','陸運'],['空運','空運']],def:'空運'},
 {k:'trackingNo',l:'物流／提單單號'},
 {k:'eta',l:'預計到貨日（自動推算）',type:'date'},
 {k:'etaManual',l:'手動微調預計到貨日',type:'check'},
 {k:'signedDate',l:'實際簽收日',type:'date'},
 {k:'note',l:'備註',type:'textarea',full:1}],calc:calcShipment};
FORMS.inventoryTx={t:'進出貨紀錄',fields:[
 {k:'type',l:'類型',type:'select',opts:TX_TYPES,def:'進貨入庫'},
 {k:'date',l:'日期',type:'date',def:today,req:1},
 {k:'docNo',l:'單號',def:function(){return nextNo('IV',S.inventoryTx,'docNo');}},
 {k:'partNo',l:'品番',list:'partList',req:1},
 {k:'qtyAbs',l:'數量（庫存調整可輸入負數）',type:'number',req:1},
 {k:'unitPrice',l:'單價（NT$）',type:'number'},
 {k:'party',l:'關聯客戶／原廠',list:'partyList'},
 {k:'note',l:'備註',type:'textarea',full:1}],calc:calcTx};
FORMS.budgets={t:'預算',fields:[
 {k:'periodType',l:'期間類型',type:'select',opts:PERIOD_TYPES,def:'月'},
 {k:'period',l:'期間（月 YYYY-MM／季 YYYY-Q1／年 YYYY）',req:1,def:thisMonth},
 {k:'dim',l:'維度',type:'select',opts:BUDGET_DIMS,def:'全公司'},
 {k:'target',l:'目標對象',type:'select',dep:'dim',opts:function(v){if(v.dim==='指定客戶')return [['','（請選擇客戶）']].concat(custOpts());if(v.dim==='產品線')return [['','（請選擇原廠品牌）']].concat(brandOpts().map(function(b){return [b,b];}));return [['','全公司']];}},
 {k:'revenue',l:'預算營收（TWD）',type:'number',req:1},
 {k:'gp',l:'預算毛利（TWD）',type:'number'},
 {k:'note',l:'備註',type:'textarea',full:1}],calc:calcBudget};
FORMS.visits.t='拜訪紀錄';
var FORM_MSG='';
function fieldHtml(f,v){
 var val=v[f.k];if(val==null)val='';
 var id='fld_'+f.k;
 if(f.type==='photo'){
  return '<div class="f full" data-fk="'+f.k+'"><label>'+esc(f.l)+'（拍照或上傳，可 AI 自動填單）</label><div class="photo-box">'+(val?'<img class="photo-thumb" src="'+safeImg(val)+'" data-act="photo-view-form" alt="訂單原單">':'<div class="photo-empty">尚未附上原單照片（存為壓縮縮圖，方便日後一鍵查看）</div>')+
   '<div class="photo-btns"><label class="btn acc">'+ic('camera')+'拍照<input type="file" id="ordCam" accept="image/*" capture="environment" hidden></label><label class="btn">'+ic('image')+'上傳圖片<input type="file" id="ordFile" accept="image/*" hidden></label>'+
   '<button class="btn pri" data-act="order-ocr"'+(ORDER_IMG||val?'':' disabled')+'>✨ AI 辨識自動填單</button>'+(val?'<button class="btn danger" data-act="photo-remove">移除照片</button>':'')+'</div><div id="ordOcrMsg" class="hint">'+FORM_MSG+'</div></div></div>';
 }
 var lab='<label for="'+id+'">'+esc(f.l)+(f.req?' <span class="req">*</span>':'')+'</label>';
 if(f.type==='check'){var on=val===''?f.def===true:!!val;return '<div class="f chk'+(f.full?' full':'')+'" data-fk="'+f.k+'"><input type="checkbox" id="'+id+'" name="'+f.k+'"'+(on?' checked':'')+'><label for="'+id+'">'+esc(f.l)+'</label></div>';}
 var inner;
 if(f.type==='select'){var o=typeof f.opts==='function'?f.opts(v):f.opts;inner='<select id="'+id+'" name="'+f.k+'">'+o.map(function(x){var ov=Array.isArray(x)?x[0]:x,ot=Array.isArray(x)?x[1]:x;return '<option value="'+esc(ov)+'"'+(String(val)===String(ov)?' selected':'')+'>'+esc(ot)+'</option>';}).join('')+'</select>';}
 else if(f.type==='textarea')inner='<textarea id="'+id+'" name="'+f.k+'" placeholder="'+esc(f.ph||'')+'">'+esc(val)+'</textarea>';
 else inner='<input id="'+id+'" name="'+f.k+'" type="'+(f.type==='number'?'text':(f.type||'text'))+'"'+(f.type==='number'?' inputmode="decimal"':'')+(f.list?' list="'+f.list+'"'+(f.list==='partList'?' autocapitalize="characters"':''):'')+' placeholder="'+esc(f.ph||'')+'" value="'+esc(val)+'" autocomplete="off">';
 return '<div class="f'+(f.full?' full':'')+'" data-fk="'+f.k+'">'+lab+inner+'</div>';
}
function openForm(type,id,preset,vOverride,extra){
 var F=FORMS[type],rec=id?byId(type,id):null,v;
 if(vOverride)v=vOverride;
 else{
  v=rec?JSON.parse(JSON.stringify(rec)):{};
  if(!rec){F.fields.forEach(function(f){if(f.def!=null&&f.def!==true)v[f.k]=typeof f.def==='function'?f.def():f.def;});Object.assign(v,preset||{});}
  if(type==='inventoryTx'&&rec)v.qtyAbs=rec.type==='庫存調整'?num(rec.qty):Math.abs(num(rec.qty));
  if(type==='orders'){ORDER_IMG=null;FORM_MSG='';}
 }
 FORM_CTX=Object.assign({type:type,id:id,v:v},extra||{});
 var parts=partOpts().concat(Object.keys(invAll())).filter(function(x,i,a){return a.indexOf(x)===i;}).sort();
 var h='<form id="fform" class="fg" onsubmit="return false">'+F.fields.map(function(f){return fieldHtml(f,v);}).join('')+(F.calc?'<div class="calc" id="fcalc"></div>':'')+'</form>'+
  '<datalist id="partList">'+parts.map(function(p){return '<option value="'+esc(p)+'">';}).join('')+'</datalist>'+
  '<datalist id="partyList">'+custOpts().map(function(c){return '<option value="'+esc(c[1])+'">';}).concat(brandOpts().map(function(b){return '<option value="'+esc(b)+'">';})).join('')+'</datalist>';
 var title=(rec?'編輯':'新增')+F.t;
 if(type==='inventoryTx'&&rec&&rec.shipmentId)title='出貨自動扣庫紀錄（唯讀）';
 openModal(title,h,(rec?'<button class="btn danger" data-act="del" data-t="'+type+'" data-id="'+esc(rec.id)+'" style="margin-right:auto">'+ic('trash')+'刪除</button>':'')+'<button class="btn" data-act="modal-close">取消</button><button class="btn pri" data-act="form-save">'+(type==='orders'?'儲存並連動':'儲存')+'</button>',type==='orders');
 if(F.calc)F.calc(readForm(),null);
}
function calcOrder(v,ch){
 var p=priceOf(v.partNo);
 if(ch==='partNo'&&p){setField('unitCost',r4(num(p.cost)*num(p.rate||1)));if(v.unitPrice==null)setField('unitPrice',r4(num(p.price)*num(p.rate||1)));v=readForm();}
 var c=orderCalc(v),inv=invAll()[pkey(v.partNo)],stock=inv?inv.onHand:0;
 var cid=v.customerId,eu=v.endUserId&&v.endUserId.indexOf('__')!==0?v.endUserId:(v.endUserId?'':cid);
 var trs=S.tracking.filter(function(t){return eu&&t.endUserId===eu&&pkey(t.partNo)===pkey(v.partNo);});
 var h='<span>目前庫存：'+(v.partNo?'<b class="'+(stock<c.remain?'red':'green')+'">'+fmt(stock)+'</b>'+(stock<c.remain?'（不足未交 '+fmt(c.remain-stock)+'）':''):'—')+'</span>';
 h+='<span>營收：<b>'+money(c.rev)+'</b></span><span>總成本：<b>'+money(c.cost)+'</b></span><span>毛利額：<b class="'+(c.gp<0?'red':'')+'">'+money(c.gp)+'</b></span><span>毛利率：<b>'+pct(c.gm)+'</b></span>';
 h+='<span>已出貨 <b>'+fmt(c.shipped)+'</b>／未交 <b>'+fmt(c.remain)+'</b></span>';
 h+='<span>🔗 成本賣價：'+(p?'<b>已連結</b> '+esc(p.currency)+' '+fmtP(p.cost)+' / '+fmtP(p.price):(v.partNo?(v.autoPricing?'<b>將自動新增品番</b>':'<span class="red">未建立</span>'):'—'))+'</span>';
 h+='<span>🔗 產銷追蹤：'+(trs.length?'<b>已連結 '+trs.length+' 列</b>':(v.partNo&&(eu||cid)?(v.autoTracking?'<b>將自動建立 End User × 品番</b>':'未連結'):'—'))+'</span>';
 if(!p&&v.partNo&&(v.unitCost==null||v.unitCost===''))h+='<span class="red">⚠ 新品番尚無成本，請輸入單位成本以正確計算毛利</span>';
 if(v.customerId==='__new__')h+='<span>🔗 客戶：<b>將自動新增「'+esc(v._newCust)+'」</b></span>';
 $('fcalc').innerHTML=h;
}
function shipRemain(v){var o=byId('orders',v.orderId);if(!o)return null;var c=orderCalc(o);var self=FORM_CTX&&FORM_CTX.id?byId('shipments',FORM_CTX.id):null;return c.remain+(self&&self.orderId===o.id&&shipConfirmed(self)?num(self.qty):0);}
function calcShipment(v,ch){
 var o=byId('orders',v.orderId);
 if(ch==='orderId'&&o){setField('customerId',o.customerId);setField('partNo',o.partNo);setField('qty',shipRemain(v));v=readForm();}
 var days=TRANSPORT[v.transport]||0,auto=addDays(v.shipDate,days);
 if(!v.etaManual&&(ch==null||ch==='transport'||ch==='shipDate'||ch==='etaManual'))if(auto)setField('eta',auto);
 if(ch==='eta'&&v.eta&&v.eta!==auto)setField('etaManual',true);
 if(ch==='signedDate'&&v.signedDate)setField('status','已簽收');
 var stock=stockOf(v.partNo),rem=shipRemain(v);
 var h='<span>預計到貨 = 出貨日 '+esc(v.shipDate||'—')+' + '+esc(TRANSPORT_LABEL[v.transport]||'')+' '+days+' 天 = <b>'+esc(auto||'—')+'</b></span>';
 if(o)h+='<span>訂單 '+esc(o.orderNo)+'：訂購 <b>'+fmt(orderCalc(o).qty)+'</b>／可出未交 <b>'+fmt(rem)+'</b>'+(num(v.qty)>rem?' <span class="red">（超出未交量）</span>':'')+'</span>';
 h+='<span>目前庫存：<b class="'+(stock<num(v.qty)?'red':'green')+'">'+fmt(stock)+'</b>，出貨後 <b>'+fmt(stock-(shipConfirmed(v)&&!(FORM_CTX.id&&shipConfirmed(byId('shipments',FORM_CTX.id)||{}))?num(v.qty):0))+'</b></span>';
 h+='<span class="muted">狀態為「運送中／已簽收」即確認出貨：自動寫入銷貨出庫、更新訂單已出貨量與狀態、產銷追蹤實際出貨。</span>';
 $('fcalc').innerHTML=h;
}
function calcTx(v){var st=stockOf(v.partNo),q=v.type==='庫存調整'?num(v.qtyAbs):Math.abs(num(v.qtyAbs))*(v.type==='銷貨出庫'?-1:1);var old=FORM_CTX.id?num((byId('inventoryTx',FORM_CTX.id)||{}).qty):0;$('fcalc').innerHTML='<span>目前庫存：<b>'+fmt(st)+'</b></span><span>本筆異動：<b class="'+(q>=0?'qty-in':'qty-out')+'">'+(q>0?'+':'')+fmt(q)+'</b></span><span>異動後庫存：<b>'+fmt(st-old+q)+'</b></span>';}
function periodDefault(t){var m=thisMonth();return t==='年'?m.slice(0,4):(t==='季'?quarterOf(m):m);}
function calcBudget(v,ch){if(ch==='periodType'){setField('period',periodDefault(v.periodType));v=readForm();}var c=budgetCalc(v);$('fcalc').innerHTML='<span>實際營收（即時彙總訂單）：<b>'+money(c.rev)+'</b></span><span>營收達成率：<b>'+pct(c.rr)+'</b> '+budgetPill(c.st)+'</span><span>實際毛利：<b>'+money(c.gp)+'</b></span><span>毛利達成率：<b>'+pct(c.gr)+'</b></span>';}

/* ---------- 訂單原單照片＋Gemini OCR 自動建單 ---------- */
function compressImg(file,maxW,q){return new Promise(function(res,rej){var url=URL.createObjectURL(file),im=new Image();im.onload=function(){var s=Math.min(1,maxW/im.naturalWidth),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*s);c.height=Math.round(im.naturalHeight*s);var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(url);res(c.toDataURL('image/jpeg',q));};im.onerror=function(){URL.revokeObjectURL(url);rej(new Error('無法讀取圖片，請改用 JPG／PNG'));};im.src=url;});}
async function onOrderPhoto(file){
 if(!file||!FORM_CTX||FORM_CTX.type!=='orders')return;
 try{
  var thumb=await compressImg(file,900,0.72),big=await compressImg(file,1600,0.85);
  ORDER_IMG=big.split(',')[1];
  var v=readForm();v.orderPhoto=thumb;FORM_MSG='已附上原單照片（壓縮後約 '+Math.round(thumb.length*0.75/1024)+' KB）'+(geminiKey()?'':'。設定 Gemini Key 後可 AI 自動填單');
  var auto=FORM_CTX.autoOcr;
  openForm('orders',FORM_CTX.id,null,v,{autoOcr:auto});
  if(auto&&geminiKey())runOrderOcr();
 }catch(e){toast(e.message,'err');}
}
var ORDER_OCR_PROMPT=['You read customer purchase orders (PO / 訂單 / 採購單) received by HOWTEH (好德), an electronic components distributor in Taiwan/China.',
'Return STRICT JSON only: {"customerName":"","poNo":"","endUser":"","partNo":"","orderQty":0,"unitPrice":0,"currency":"","dueDate":"","orderMonth":"","note":"","items":[{"partNo":"","orderQty":0,"unitPrice":0,"currency":"","dueDate":""}]}',
'Rules:','- "customerName": the BUYER company that issued the PO (never HOWTEH / 好德 / the supplier). Keep the printed script (Traditional/Simplified Chinese or English).',
'- "endUser": end customer / project / brand if printed, else "".','- "partNo": manufacturer part number exactly as printed. If several lines, put the first line in the top-level fields and ALL lines in "items".',
'- "orderQty": number without commas. "unitPrice": unit price number. "currency": TWD, USD or RMB ("" if unknown; NT$ = TWD, CNY/人民幣 = RMB).',
'- "dueDate": requested delivery date (交期 / Delivery / Required date) as YYYY-MM-DD. "orderMonth": PO date month as YYYY-MM.','- "note": short summary (PO date, payment / delivery terms, remarks).','- Never invent values; use "" or 0 when not printed.'].join('\n');
async function geminiJson(prompt,b64){
 var key=geminiKey();if(!key)throw new Error('尚未設定 Gemini API Key（設定 → Gemini）');
 if(navigator.onLine===false)throw new Error('目前離線，需連網才能 AI 辨識');
 var model=geminiModel(),tries=[model].concat(MODELS.map(function(m){return m[0];}).filter(function(m){return m!==model&&m!=='gemini-2.5-flash';})),lastErr='';
 for(var i=0;i<tries.length;i++){
  try{
   var resp=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(tries[i])+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({contents:[{role:'user',parts:[{text:prompt},{inline_data:{mime_type:'image/jpeg',data:b64}}]}],generationConfig:{responseMimeType:'application/json',temperature:0}})});
   var txt=await resp.text();
   if(!resp.ok){var dm='';try{dm=JSON.parse(txt).error.message;}catch(e){}lastErr='HTTP '+resp.status+(dm?'：'+dm:'');if(resp.status===400&&/api key/i.test(dm))throw new Error('Gemini API Key 無效，請到設定重新貼上');if(resp.status===404||resp.status===429||resp.status>=500||(resp.status===400&&/model/i.test(dm)))continue;throw new Error(lastErr);}
   var data=JSON.parse(txt),cand=data.candidates&&data.candidates[0];
   var t=cand&&cand.content&&cand.content.parts?cand.content.parts.map(function(p){return p.text||'';}).join(''):'';
   t=t.trim().replace(/^\x60{3}(?:json)?\s*/i,'').replace(/\s*\x60{3}$/,'');var a=t.indexOf('{'),b=t.lastIndexOf('}');
   var out=JSON.parse(a>=0?t.slice(a,b+1):t);out._model=tries[i];return out;
  }catch(e){if(/Key 無效/.test(e.message))throw e;lastErr=(e&&e.message)||String(e);}
 }
 throw new Error(lastErr||'AI 辨識失敗');
}
function findCustomer(name){var k=normCo(name);if(!k)return null;var ex=S.customers.filter(function(c){return normCo(c.name)===k;})[0];if(ex)return ex;return S.customers.filter(function(c){var n=normCo(c.name);return n&&(n.indexOf(k)>=0||k.indexOf(n)>=0);})[0]||null;}
function toTwd(price,cur,pn){cur=String(cur||'').toUpperCase().replace('CNY','RMB').replace('NTD','TWD');if(!price)return null;if(!cur||cur==='TWD')return r4(price);var p=priceOf(pn);var rate=p&&p.currency===cur?num(p.rate):(CURRENCY_RATE[cur]||1);return r4(price*rate);}
function applyOrderOcr(v,r,item){
 var it=item||r;
 var cn=String(r.customerName||'').trim();
 if(cn){var c=findCustomer(cn);if(c){v.customerId=c.id;delete v._newCust;}else{v._newCust=cn;v.customerId='__new__';}}
 var en=String(r.endUser||'').trim();
 if(en&&normCo(en)!==normCo(cn)){var e=findCustomer(en);if(e){v.endUserId=e.id;delete v._newEU;}else{v._newEU=en;v.endUserId='__newEU__';}}
 if(r.poNo)v.poNo=String(r.poNo).trim();
 if(it.partNo)v.partNo=pkey(it.partNo);
 if(num(it.orderQty))v.orderQty=num(it.orderQty);
 var dd=normDate(it.dueDate||r.dueDate);if(dd)v.dueDate=dd;
 var om=String(r.orderMonth||'').match(/(\d{4})[\/\-.年](\d{1,2})/);if(om)v.month=om[1]+'-'+pad(+om[2]);
 var p=priceOf(v.partNo),up=toTwd(num(it.unitPrice),it.currency||r.currency,v.partNo);
 if(up!=null)v.unitPrice=up;else if(p)v.unitPrice=r4(num(p.price)*num(p.rate||1));
 if(p)v.unitCost=r4(num(p.cost)*num(p.rate||1));
 var cur=String(it.currency||r.currency||'').toUpperCase();
 var note=[r.note,cur&&cur!=='TWD'&&num(it.unitPrice)?'原幣單價 '+cur+' '+fmtP(num(it.unitPrice)):''].filter(Boolean).join('；');
 if(note)v.note=note;
 return v;
}
async function runOrderOcr(){
 if(!FORM_CTX||FORM_CTX.type!=='orders')return;
 var b64=ORDER_IMG;if(!b64){var v0=readForm();if(v0.orderPhoto)b64=String(v0.orderPhoto).split(',')[1];}
 if(!b64){toast('請先拍照或上傳訂單照片','warn');return;}
 var msg=$('ordOcrMsg');if(msg)msg.innerHTML='✨ Gemini 辨識訂單中…';
 try{
  var r=await geminiJson(ORDER_OCR_PROMPT,b64);
  var items=Array.isArray(r.items)&&r.items.length?r.items.filter(function(x){return x&&x.partNo;}):[];
  var v=applyOrderOcr(readForm(),r,items[0]);
  FORM_MSG='✅ AI（'+esc(r._model)+'）已自動填入'+(items.length>1?'第 1 項（此 PO 共 '+items.length+' 項，儲存後自動開啟下一項）':'')+'，請確認後按「儲存並連動」。';
  openForm('orders',FORM_CTX.id,null,v,{autoOcr:false,ocrRest:items.slice(1),ocrHead:r});
  toast('AI 已自動填入訂單欄位','ok');
 }catch(e){FORM_MSG='<span class="red">AI 辨識失敗：'+esc(e.message)+'</span>';if(msg)msg.innerHTML=FORM_MSG;toast('AI 辨識失敗：'+e.message,'err');}
}
function lightbox(src,title){closeLightbox();var d=document.createElement('div');d.className='lb';d.id='lb';d.setAttribute('data-act','lb-close');d.innerHTML='<div class="lb-h"><span>'+esc(title||'訂單原單')+'</span><button class="ibtn" data-act="lb-close" aria-label="關閉">'+ic('close',24)+'</button></div><img src="'+safeImg(src)+'" alt="訂單原單照片">';document.body.appendChild(d);}
function closeLightbox(){var l=$('lb');if(l)l.remove();}

/* ---------- 儲存（全模組連動） ---------- */
function saveForm(){
 var type=FORM_CTX.type,F=FORMS[type],v=readForm();
 for(var j=0;j<F.fields.length;j++){var nf=F.fields[j];if(nf.type!=='number')continue;var nel=$('fform').elements[nf.k];if(!nel)continue;var raw=String(nel.value==null?'':nel.value).trim();var bad=!!(nel.validity&&nel.validity.badInput)||(raw!==''&&!isFinite(Number(raw.replace(/,/g,''))));if(bad){toast('「'+nf.l+'」不是有效的數字，請重新輸入','warn');try{nel.focus();}catch(e){}return;}if((type==='orders'||type==='shipments'||type==='requests')&&raw!==''&&Number(raw.replace(/,/g,''))<0){toast('「'+nf.l+'」不可為負數，請輸入 0 或正數','warn');try{nel.focus();}catch(e){}return;}}
 for(var i=0;i<F.fields.length;i++){var f=F.fields[i];if(f.req&&(v[f.k]==null||v[f.k]==='')){toast('請填寫「'+f.l+'」','warn');var el=$('fld_'+f.k);if(el)el.focus();return;}}
 if(dupCheckBeforeSave())return;
 var msg='已儲存'+F.t,links=[];
 if(type==='tracking'){var d=v.transportDays==null?(TRANSPORT[v.transport]||0):v.transportDays;v.transportDays=d;if(!v.estShipManual)v.estShip=addDays(v.factoryDate,d);}
 if(type==='budgets'){var okp=v.periodType==='年'?/^\d{4}$/.test(v.period):(v.periodType==='季'?/^\d{4}-?Q[1-4]$/i.test(v.period):/^\d{4}-\d{2}$/.test(v.period));if(!okp){toast('期間格式不正確（月 YYYY-MM／季 YYYY-Q1／年 YYYY）','warn');return;}v.period=String(v.period).toUpperCase();if(v.dim!=='全公司'&&!v.target){toast('請選擇目標對象','warn');return;}if(v.dim==='全公司')v.target='';}
 if(type==='inventoryTx'){var rec0=FORM_CTX.id?byId('inventoryTx',FORM_CTX.id):null;if(rec0&&rec0.shipmentId){closeModal();toast('此筆由出貨單自動產生，請改編輯出貨單','warn');return;}var q=num(v.qtyAbs);v.qty=v.type==='進貨入庫'?Math.abs(q):(v.type==='銷貨出庫'?-Math.abs(q):q);delete v.qtyAbs;v.partNo=pkey(v.partNo);}
 if(type==='shipments'){var o=byId('orders',v.orderId);if(o){if(!v.customerId)v.customerId=o.customerId;if(!v.partNo)v.partNo=o.partNo;}if(!v.etaManual)v.eta=addDays(v.shipDate,TRANSPORT[v.transport]||0);if(v.signedDate)v.status='已簽收';if(shipConfirmed(v))links.push('已自動扣庫存並更新訂單／產銷追蹤');}
 if(type==='requests'&&!v.createdAt)v.createdAt=today();
 var rest=null,head=null;
 if(type==='orders'){
  rest=FORM_CTX.ocrRest;head=FORM_CTX.ocrHead;
  if(v.customerId==='__new__'){var nc={id:uid('c'),name:v._newCust,type:'客戶',industry:'其他',endUserType:'',owner:'Jason',phone:'',website:'',address:'',note:'由訂單 '+v.orderNo+' 自動建立',source:'訂單'};upsert('customers',nc);v.customerId=nc.id;links.push('新增客戶「'+nc.name+'」');}
  if(v.endUserId==='__newEU__'){var ne={id:uid('c'),name:v._newEU,type:'客戶',industry:'其他',endUserType:'End User',owner:'Jason',phone:'',website:'',address:'',note:'由訂單 '+v.orderNo+' 自動建立',source:'訂單'};upsert('customers',ne);v.endUserId=ne.id;links.push('新增 End User「'+ne.name+'」');}
  if(!v.endUserId)v.endUserId=v.customerId;
  var p=priceOf(v.partNo);
  if(v.unitCost==null&&p)v.unitCost=r4(num(p.cost)*num(p.rate||1));
  if(v.unitPrice==null&&p)v.unitPrice=r4(num(p.price)*num(p.rate||1));
  if(!p&&v.autoPricing&&v.partNo){upsert('pricing',{id:uid('p'),partNo:v.partNo,brand:'',spec:'',currency:'TWD',rate:1,cost:v.unitCost,price:v.unitPrice,effective:today(),note:'由訂單 '+v.orderNo+' 自動建立'});links.push('成本賣價表新增 '+v.partNo);}
  if(v.autoTracking){var eu=v.endUserId,pk=pkey(v.partNo);if(!S.tracking.some(function(t){return t.endUserId===eu&&pkey(t.partNo)===pk&&Math.abs(mdiff(t.planMonth,v.month))<=1;})){upsert('tracking',{id:uid('t'),endUserId:eu,partNo:v.partNo,forecast:v.orderQty,planMonth:v.month||thisMonth(),factoryDate:'',transport:'船期',transportDays:21,estShip:'',estShipManual:false,actualMonth:v.month||'',actualShip:null,stock:null,note:'由訂單 '+v.orderNo+' 自動建立'});links.push('產銷追蹤新增 End User × 品番');}else links.push('已連動產銷追蹤');}
  ['_newCust','_newEU','autoPricing','autoTracking'].forEach(function(k){delete v[k];});
  if(v.shippedQty==null)v.shippedQty=0;
  msg='已儲存訂單 '+v.orderNo;links.push('預算／毛利／儀表板已即時更新');
 }
 if(!v.id)v.id=uid(type.slice(0,1));
 v=prepareLinkedSave(type,v);
 upsert(type,v);relinkAll();persist();
 if(type==='contacts'||type==='customers')autoCardSync({silent:true});
 closeModal();
 if(type==='customers'){R.cust=v.id;if(R.view!=='customers')go('customers',{cust:v.id,tab:'overview'});else{R.custDetail=true;render();}}else render();
 toast(msg+(links.length?'：'+links.join('、'):''),'ok');
 if(type==='orders'&&rest&&rest.length){var nv={orderNo:nextNo('SO',S.orders,'orderNo'),status:'待確認',month:v.month,customerId:v.customerId,endUserId:v.endUserId,poNo:v.poNo,orderPhoto:v.orderPhoto,autoPricing:true,autoTracking:true};nv=applyOrderOcr(nv,Object.assign({},head,{customerName:'',endUser:''}),rest[0]);FORM_MSG='✅ 已帶入同一張 PO 的下一項（剩 '+rest.length+' 項），請確認後儲存。';var keep=ORDER_IMG;openForm('orders',null,null,nv,{ocrRest:rest.slice(1),ocrHead:head});ORDER_IMG=keep;}
}
function delRec(type,id){
 var r=byId(type,id);if(!r)return;
 if(type==='inventoryTx'&&r.shipmentId){toast('此筆由出貨單自動產生，請改刪除或修改出貨單','warn');return;}
 var name=r.name||r.orderNo||r.shipNo||r.partNo||r.docNo||r.period||r.date||'';
 var msg='確定刪除此'+FORMS[type].t+(name?'「'+name+'」':'')+'？';
 var shps=type==='orders'?S.shipments.filter(function(s){return s.orderId===id;}):[];
 if(type==='customers')msg+='\n（同時刪除其聯絡人與拜訪紀錄；訂單、產銷與出貨會保留）';
 if(shps.length)msg+='\n（將一併刪除 '+shps.length+' 張關聯出貨單，並回補庫存）';
 if(type==='shipments'&&shipConfirmed(r))msg+='\n（將自動回補庫存並更新訂單已出貨量）';
 if(!confirm(msg))return;
 if(type==='customers'){S.contacts.filter(function(k){return k.customerId===id;}).forEach(function(k){if(k.cardId)S.deleted['card:'+k.cardId]=Date.now();removeRec('contacts',k.id);});S.visits.filter(function(v){return v.customerId===id;}).forEach(function(v){removeRec('visits',v.id);});if(R.cust===id){R.cust=null;R.custDetail=false;}}
 if(type==='contacts'&&r.cardId)S.deleted['card:'+r.cardId]=Date.now();
 if(type==='contacts'){S.contacts.forEach(function(k){if(k.managerId===id){k.managerId=r.managerId||'';k.updatedAt=Date.now();}});}
 shps.forEach(function(s){removeRec('shipments',s.id);});
 removeRec(type,id);relinkAll();persist();closeModal();render();toast('已刪除','ok');
}

/* ---------- 全域搜尋 ---------- */
function gsearch(q){
 q=String(q||'').trim();var box=$('gres');if(!q){box.className='gres';box.innerHTML='';return;}
 var res=[];
 S.customers.forEach(function(c){if(match(q,[c.name,c.endUserType,c.industry]))res.push(['客戶',c.name,c.industry||'','cust',c.id]);});
 S.contacts.forEach(function(k){if(match(q,[k.name,k.title,k.email,k.phone,k.mobile]))res.push(['聯絡人',k.name+(k.title?' · '+k.title:''),custName(k.customerId),'contact',k.customerId]);});
 Object.keys(invAll()).forEach(function(pn){var p=priceOf(pn);if(match(q,[pn,p&&p.spec,p&&p.brand]))res.push(['品番',pn,(p?(p.brand||'')+' '+(p.spec||''):'')+' · 庫存 '+fmt(stockOf(pn)),'part',pn]);});
 S.orders.forEach(function(o){if(match(q,[o.orderNo,o.poNo]))res.push(['訂單',o.orderNo+(o.poNo?' · PO '+o.poNo:''),custName(o.customerId)+' · '+o.partNo,'order',o.id]);});
 S.shipments.forEach(function(s){if(match(q,[s.shipNo,s.trackingNo]))res.push(['出貨',s.shipNo,custName(s.customerId)+' · '+s.partNo+' · '+s.status,'ship',s.id]);});
 box.innerHTML=res.length?res.slice(0,16).map(function(r){return '<div class="gi" data-act="gpick" data-k="'+r[3]+'" data-id="'+esc(r[4])+'"><span class="gk">'+r[0]+'</span><div><div>'+esc(r[1])+'</div><div class="hint">'+esc(r[2])+'</div></div></div>';}).join(''):'<div class="gi muted">找不到「'+esc(q)+'」</div>';
 box.className='gres show';
}
function gotoPart(pn){R.f['inv.q']=pn;R.f['inv.st']='';R.invTab='stock';closeModal();go('inventory');}
function gpick(k,id){$('gres').className='gres';$('gq').value='';document.body.classList.remove('msearch');
 if(k==='cust')go('customers',{cust:id,tab:'overview'});else if(k==='contact')go('customers',{cust:id,tab:'org'});else if(k==='part')gotoPart(id);else if(k==='order')openForm('orders',id);else if(k==='ship')openForm('shipments',id);}

/* ---------- CSV ---------- */
function csvOrders(){var rows=[['訂單編號','客戶 PO','客戶','End User','品番','接單月份','訂購數量','已出貨量','未交餘量','要求交期','訂單狀態','成交單價(NT$)','單位成本(NT$)','營收','總成本','毛利額','毛利率%','附原單照片']];S.orders.forEach(function(o){var c=orderCalc(o);rows.push([o.orderNo,o.poNo,custName(o.customerId),custName(o.endUserId||o.customerId),o.partNo,o.month,c.qty,c.shipped,c.remain,o.dueDate,o.status,num(o.unitPrice),r4(c.unitCost),Math.round(c.rev),Math.round(c.cost),Math.round(c.gp),c.gm==null?'':(c.gm*100).toFixed(2),o.orderPhoto?'是':'']);});downloadCsv('HOWTEH_訂單管理_'+stamp()+'.csv',rows);}
function csvMargin(){var lab={part:'品番',cust:'客戶',month:'月份'}[R.marginBy];var rows=[[lab,'訂單數','訂購量','營收','成本','毛利額','毛利率%']];marginGroups(R.marginBy).forEach(function(x){rows.push([x.k,x.n,x.qty,Math.round(x.rev),Math.round(x.cost),Math.round(x.gp),x.gm==null?'':(x.gm*100).toFixed(2)]);});downloadCsv('HOWTEH_毛利分析_依'+lab+'_'+stamp()+'.csv',rows);}
function csvShipments(){var rows=[['出貨單號','關聯訂單編號','客戶','品番','出貨數量','出貨日期','運輸方式','物流/提單單號','預計到貨日','實際簽收日','狀態','備註']];S.shipments.forEach(function(s){var o=byId('orders',s.orderId);rows.push([s.shipNo,o?o.orderNo:'',custName(s.customerId),s.partNo,num(s.qty),s.shipDate,TRANSPORT_LABEL[s.transport]||s.transport,s.trackingNo,s.eta,s.signedDate,s.status,s.note]);});downloadCsv('HOWTEH_出貨系統_'+stamp()+'.csv',rows);}
function csvInventory(){var inv=invAll(),rows=[['品番','品牌','品名規格','累計進貨','累計銷貨','庫存調整','目前可用庫存','未交訂單需求','安全庫存','庫存總值(NT$)','狀態']];Object.keys(inv).sort().forEach(function(k){var r=inv[k];rows.push([k,r.p?r.p.brand:'',r.p?r.p.spec:'',r.inQty,r.outQty,r.adj,r.onHand,r.openDemand,r.safety,Math.round(r.value),r.status]);});downloadCsv('HOWTEH_即時庫存_'+stamp()+'.csv',rows);}
function csvTx(){var rows=[['日期','單號','類型','品番','數量(+/-)','單價','關聯客戶/原廠','備註']];S.inventoryTx.slice().sort(function(a,b){return (a.date||'')<(b.date||'')?-1:1;}).forEach(function(x){rows.push([x.date,x.docNo,x.type,x.partNo,num(x.qty),x.unitPrice==null?'':x.unitPrice,x.party,x.note]);});downloadCsv('HOWTEH_進出貨流水帳_'+stamp()+'.csv',rows);}
function csvBudget(){var rows=[['期間類型','期間','維度','目標對象','預算營收','實際營收','營收達成率%','預算毛利','實際毛利','毛利達成率%','營收差異額','狀態','備註']];S.budgets.forEach(function(b){var c=budgetCalc(b);rows.push([b.periodType,b.period,b.dim,b.dim==='指定客戶'?custName(b.target):(b.target||'全公司'),num(b.revenue),Math.round(c.rev),c.rr==null?'':(c.rr*100).toFixed(1),num(b.gp),Math.round(c.gp),c.gr==null?'':(c.gr*100).toFixed(1),Math.round(c.diff),c.st,b.note]);});downloadCsv('HOWTEH_預算系統_'+stamp()+'.csv',rows);}
function csvVisits(){var rows=[['拜訪日期','客戶','拜訪對象','議題','拜訪重點','下一步待辦','下次追蹤日','狀態']];S.visits.forEach(function(v){rows.push([v.date,custName(v.customerId),contactName(v.contactId),v.topic,v.summary,v.nextStep,v.followUp,visitStatus(v)]);});downloadCsv('HOWTEH_客戶拜訪紀錄_'+stamp()+'.csv',rows);}

/* ---------- V2 事件 ---------- */
document.addEventListener('click',function(e){
 var el=e.target.closest('[data-act]');if(!el)return;
 var a=el.getAttribute('data-act'),id=el.getAttribute('data-id');
 if(a==='lb-close'){if(e.target===el||el.tagName==='BUTTON'){e.preventDefault();closeLightbox();}return;}
 var act={
  'more-sheet':function(){openSheet();},
  'rail-sec':function(){RAIL_CLOSED[id]=!RAIL_CLOSED[id];lsSet('crm_rail_closed',JSON.stringify(RAIL_CLOSED));renderRail();},
  'rail-toggle':function(){renderRail();},
  'goto-part':function(){gotoPart(id);},
  'part-pricing':function(){R.f['pr.q']=id;go('pricing');},
  'inv-tab':function(){R.invTab=id;render();},
  'inv-in':function(){openForm('inventoryTx',null,{partNo:id,type:'進貨入庫'});},
  'visit-done':function(){var v=byId('visits',id);if(!v)return;v=Object.assign({},v,{done:!v.done});upsert('visits',v);render();toast(v.done?'已標記完成':'已改回待追蹤','ok');},
  'to-ship':function(){var o=byId('orders',id);if(!o)return;closeModal();openForm('shipments',null,{orderId:o.id,customerId:o.customerId,partNo:o.partNo,qty:orderCalc(o).remain,status:'待出貨',transport:'空運',note:'由訂單 '+o.orderNo+' 轉出貨'});},
  'ship-confirm':function(){var s=byId('shipments',id);if(!s)return;s=Object.assign({},s,{status:'運送中',shipDate:s.shipDate||today()});if(!s.etaManual)s.eta=addDays(s.shipDate,TRANSPORT[s.transport]||0);upsert('shipments',s);relinkAll();persist();render();toast('已確認出貨 '+s.shipNo+'：已扣庫存、更新訂單與產銷追蹤','ok');},
  'ship-sign':function(){var s=byId('shipments',id);if(!s)return;s=Object.assign({},s,{status:'已簽收',signedDate:today()});upsert('shipments',s);relinkAll();persist();render();toast('已簽收 '+s.shipNo,'ok');},
  'photo':function(){var o=byId('orders',id);if(o&&o.orderPhoto)lightbox(o.orderPhoto,(o.orderNo||'')+(o.poNo?' · PO '+o.poNo:'')+' 原單');},
  'photo-view-form':function(){var v=readForm();if(v.orderPhoto)lightbox(v.orderPhoto,'訂單原單');},
  'photo-remove':function(){var v=readForm();v.orderPhoto='';ORDER_IMG=null;FORM_MSG='';openForm('orders',FORM_CTX.id,null,v,{});},
  'order-ocr':function(){runOrderOcr();},
  'new-order-ocr':function(){closeModal();openForm('orders',null,{},null,{autoOcr:true});FORM_MSG=geminiKey()?'拍照或上傳訂單後，AI 會自動辨識並填入欄位。':'尚未設定 Gemini Key：照片仍會存為原單縮圖；到設定貼上 Key 即可 AI 自動填單。';var m=$('ordOcrMsg');if(m)m.innerHTML=FORM_MSG;var inp=$(isMobile()?'ordCam':'ordFile');try{if(inp)inp.click();}catch(x){}},
  'csv-shipments':csvShipments,'csv-inventory':csvInventory,'csv-tx':csvTx,'csv-budget':csvBudget,'csv-visits':csvVisits
 }[a];
 if(act){e.preventDefault();act();}
});
document.addEventListener('change',function(e){
 var t=e.target;
 if((t.id==='ordCam'||t.id==='ordFile')&&t.files&&t.files[0])onOrderPhoto(t.files[0]);
 var sp=t.getAttribute&&t.getAttribute('data-safety');
 if(sp){var k=pkey(sp),ex=byId('stockSettings','ss_'+k);upsert('stockSettings',Object.assign({},ex||{id:'ss_'+k,partNo:k},{safety:numOrNull(t.value)||0}));render();toast('已更新 '+k+' 安全庫存','ok');}
});
document.addEventListener('keydown',function(e){if(e.key==='Escape')closeLightbox();});

/* ---------- 安全性／本機儲存／同步版本號（V2 優化） ---------- */
var editRev=0; // 每次本機資料異動 +1；同步期間若有新異動，結束後會保留「尚未同步」並重新排程
function safeImg(s){s=String(s==null?'':s);return /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(s)?esc(s):'';}
var saveWarnAt=0;
function saveLocal(){
 try{localStorage.setItem(LS_KEY,JSON.stringify(S));return true;}
 catch(e){
  var quota=!!e&&(e.name==='QuotaExceededError'||e.name==='NS_ERROR_DOM_QUOTA_REACHED'||e.code===22||e.code===1014);
  var now=Date.now();
  if(now-saveWarnAt>4000){saveWarnAt=now;var wmsg=quota?'⚠️ 本機儲存空間已滿，這次變更尚未寫入此裝置！請立刻到「設定」匯出 JSON 備份，並移除較大的訂單原單照片或清除不需要的資料後再儲存。':'⚠️ 本機儲存失敗，這次變更尚未寫入此裝置：'+((e&&e.message)||e)+'。請到「設定」匯出 JSON 備份。';setTimeout(function(){toast(wmsg,'err');},60);}
  return false;
 }
}


/* ---------- 12/23 修正：範例資料與正式資料並存時的提示與清除（只移除範例，保留使用者修改過或被正式資料使用的範例） ---------- */
var COL_LABEL={customers:'客戶',contacts:'聯絡人',visits:'拜訪紀錄',tracking:'產銷追蹤',pricing:'成本賣價',requests:'Request',orders:'訂單',shipments:'出貨',inventoryTx:'進出貨紀錄',budgets:'預算',stockSettings:'安全庫存設定'};
function sampleCount(){return COLS.reduce(function(a,c){return a+S[c].filter(function(r){return r.sample;}).length;},0);}
function sampleBanner(){
 if(!hasSample()||S.sampleDismissed)return '';
 if(realCount()>0){
  var n=sampleCount();
  return '<div class="banner" id="sampleBanner"><span>💡 目前同時顯示範例資料與正式資料：其中 <b>'+n+'</b> 筆是範例資料，其餘 '+realCount()+' 筆是正式資料。可清除範例資料，正式資料會保留。</span><div class="acts"><button class="btn sm" data-act="cardsync">'+ic('card')+'從名片簿同步</button><button class="btn sm acc" data-act="clear-sample">清除範例資料</button><button class="btn sm ghost" data-act="dismiss-sample" title="隱藏提示">✕</button></div></div>';
 }
 return '<div class="banner" id="sampleBanner"><span>💡 目前顯示範例資料，可隨時一鍵清空並從名片簿同步正式資料</span><div class="acts"><button class="btn sm" data-act="cardsync">'+ic('card')+'從名片簿同步</button><button class="btn sm acc" data-act="clear-sample">清空範例資料</button><button class="btn sm ghost" data-act="dismiss-sample" title="隱藏提示">✕</button></div></div>';
}
function sampleCanon(o){
 var c={};Object.keys(o).sort().forEach(function(k){if(k==='updatedAt'||k==='_ch')return;c[k]=o[k];});
 return JSON.stringify(c);
}
function sampleTemplates(){
 // 以各範例紀錄的 updatedAt 當作可能的產生時間，重新產生範例資料作為比對基準（涵蓋跨日、跨月）
 var cands={},out=[];
 COLS.forEach(function(c){S[c].forEach(function(r){if(r.sample&&Number(r.updatedAt)>0)cands[Number(r.updatedAt)]=1;});});
 cands[Date.now()]=1;
 var RD=Date,prev=S;
 Object.keys(cands).forEach(function(ts){
  ts=Number(ts);
  var F=function(){var a=[].slice.call(arguments);if(!a.length)return new RD(ts);return new (Function.prototype.bind.apply(RD,[null].concat(a)))();};
  F.prototype=RD.prototype;F.now=function(){return ts;};F.parse=RD.parse;F.UTC=RD.UTC;
  try{Date=F;var d=sampleData(),m={};COLS.forEach(function(c){(d[c]||[]).forEach(function(r){m[c+'|'+r.id]=sampleCanon(r);});});out.push(m);}catch(e){}
  finally{Date=RD;S=prev;}
 });
 return out;
}
function sampleRefs(col,r){
 var ids=[];
 ['customerId','endUserId','contactId','managerId','orderId','trackingId','shipmentId'].forEach(function(f){if(r[f]&&typeof r[f]==='string'&&r[f].indexOf('__')!==0)ids.push(r[f]);});
 if(col==='budgets'&&r.dim==='指定客戶'&&r.target)ids.push(r.target);
 return ids;
}
function samplePlan(){
 var idx={},samples=[];
 COLS.forEach(function(c){S[c].forEach(function(r){idx[r.id]={col:c,r:r};if(r.sample)samples.push({col:c,r:r});});});
 var tpls=sampleTemplates(),keep={};
 function mark(id,why){var x=idx[id];if(!x||!x.r.sample)return false;if(!keep[id]){keep[id]={why:why,col:x.col};return true;}return false;}
 // 1. 使用者修改過的範例（內容與原始範例不同）
 samples.forEach(function(s){var k=s.col+'|'+s.r.id,cn=sampleCanon(s.r);if(!tpls.some(function(m){return m[k]===cn;}))mark(s.r.id,'edited');});
 // 2. 正式資料直接關聯的範例（正式資料指向範例，或範例指向正式資料）
 var realParts={};
 COLS.forEach(function(c){S[c].forEach(function(r){if(!r.sample&&r.partNo)realParts[pkey(r.partNo)]=1;});});
 COLS.forEach(function(c){S[c].forEach(function(r){
  if(r.sample){sampleRefs(c,r).forEach(function(id){var x=idx[id];if(x&&!x.r.sample)mark(r.id,'linked');});}
  else sampleRefs(c,r).forEach(function(id){mark(id,'linked');});
 });});
 S.pricing.forEach(function(p){if(p.sample&&realParts[pkey(p.partNo)])mark(p.id,'linked');});
 S.stockSettings.forEach(function(p){if(p.sample&&realParts[pkey(p.partNo)])mark(p.id,'linked');});
 // 3. 會改變正式資料計算結果的範例：正式訂單底下的範例出貨、正式產銷追蹤所連動的範例訂單
 S.shipments.forEach(function(s){if(!s.sample)return;var o=idx[s.orderId];if(o&&!o.r.sample)mark(s.id,'linked');});
 S.orders.forEach(function(o){if(!o.sample)return;var t=o.trackingId&&idx[o.trackingId];if(t&&!t.r.sample)mark(o.id,'linked');});
 // 4. 遞移：保留的範例所關聯的範例、關聯到保留範例的範例、保留訂單的出貨、保留出貨的自動扣庫紀錄、保留產銷追蹤連動的訂單
 var again=true;
 while(again){again=false;
  Object.keys(keep).forEach(function(id){var x=idx[id];sampleRefs(x.col,x.r).forEach(function(t){if(mark(t,'dep'))again=true;});});
  samples.forEach(function(s){
   if(keep[s.r.id])return;
   if(sampleRefs(s.col,s.r).some(function(t){return keep[t];})){mark(s.r.id,'dep');again=true;return;}
   if(s.col==='shipments'&&keep[s.r.orderId]){mark(s.r.id,'dep');again=true;return;}
   if(s.col==='inventoryTx'&&s.r.shipmentId&&keep[s.r.shipmentId]){mark(s.r.id,'dep');again=true;return;}
   if(s.col==='orders'&&s.r.trackingId&&keep[s.r.trackingId]){mark(s.r.id,'dep');again=true;return;}
  });
 }
 var rm={},kp={},why={edited:0,linked:0,dep:0},rmN=0,kpN=0;
 COLS.forEach(function(c){rm[c]=0;kp[c]=0;});
 samples.forEach(function(s){if(keep[s.r.id]){kp[s.col]++;kpN++;why[keep[s.r.id].why]++;}else{rm[s.col]++;rmN++;}});
 return {keep:keep,rm:rm,kp:kp,why:why,rmN:rmN,kpN:kpN,total:samples.length};
}
function sampleListText(cnt){return COLS.filter(function(c){return cnt[c];}).map(function(c){return COL_LABEL[c]+' '+cnt[c];}).join('、');}
function clearSample(){
 if(!hasSample()){toast('目前沒有範例資料');return;}
 var plan=samplePlan();
 if(!plan.rmN){
  alert('目前的 '+plan.total+' 筆範例資料都已被修改，或被正式資料使用／與保留的範例相關，為避免遺失資料或產生失效的關聯，這次不清除任何資料。');
  return;
 }
 var msg='確定清除範例資料？\n\n將清除 '+plan.rmN+' 筆範例資料：\n'+COLS.filter(function(c){return plan.rm[c];}).map(function(c){return '・'+COL_LABEL[c]+' '+plan.rm[c]+' 筆';}).join('\n');
 msg+='\n\n你自己新增、修改、匯入或從名片簿同步的正式資料（'+realCount()+' 筆）全部保留。';
 if(plan.kpN){
  var ws=[];if(plan.why.edited)ws.push('已被修改 '+plan.why.edited+' 筆');if(plan.why.linked)ws.push('被正式資料使用或與正式資料關聯 '+plan.why.linked+' 筆');if(plan.why.dep)ws.push('與上述保留的範例相關 '+plan.why.dep+' 筆');
  msg+='\n另有 '+plan.kpN+' 筆範例資料會保留（'+ws.join('；')+'）：'+sampleListText(plan.kp)+'。';
 }
 msg+='\n\n範例資料不會上傳雲端，清除只影響這台裝置。';
 if(!confirm(msg))return;
 plan=samplePlan();
 COLS.forEach(function(c){S[c]=S[c].filter(function(r){return !(r.sample&&!plan.keep[r.id]);});});
 S.sampleDismissed=false;persist();R.cust=null;R.custDetail=false;closeModal();relinkAll();saveLocal();render();
 toast('已清除 '+plan.rmN+' 筆範例資料，正式資料已保留'+(plan.kpN?'；另保留 '+plan.kpN+' 筆已修改或被正式資料使用的範例資料':''),'ok');
}

/* ---------- 12/23 修正：新增／更名客戶時的同名提醒（仍可儲存） ---------- */
function normCustDup(s){return String(s==null?'':s).normalize('NFKC').replace(/\s+/g,' ').trim().toLowerCase();}
function dupCustMatches(name,selfId){
 var k=normCustDup(name);if(!k)return [];
 return S.customers.filter(function(c){return c.id!==selfId&&normCustDup(c.name)===k;});
}
function dupCustDesc(c){
 var n=S.contacts.filter(function(k){return k.customerId===c.id;}).length,bits=[];
 if(c.type)bits.push(c.type);if(c.industry)bits.push(c.industry);if(c.owner)bits.push('業務 '+c.owner);if(c.phone)bits.push('電話 '+c.phone);
 bits.push('聯絡人 '+n+' 位');
 return '「'+c.name+'」'+(c.sample?'（範例資料）':'')+'：'+bits.join('・');
}
var DUP_OK=null;
function hideDupWarn(){var w=$('dupWarn');if(w)w.remove();}
function showDupWarn(list,isRename){
 hideDupWarn();
 var form=$('fform');if(!form)return;
 var d=document.createElement('div');d.id='dupWarn';d.className='banner';d.setAttribute('role','alert');d.style.display='block';d.style.marginBottom='12px';
 var h='<div>⚠️ 已有同名客戶'+(isRename?'，更名後會與下列客戶同名':'')+'，請確認是否重複：</div><ul style="margin:6px 0 8px 18px;padding:0">'+list.map(function(c){return '<li>'+esc(dupCustDesc(c))+'</li>';}).join('')+'</ul>';
 if(list.some(function(c){return c.sample;}))h+='<div class="small" style="margin-bottom:6px">標示「範例資料」的是系統範例客戶。</div>';
 h+='<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn sm" data-act="dup-back">返回修改</button>'+list.map(function(c,i){return '<button type="button" class="btn sm" data-act="dup-open" data-id="'+esc(c.id)+'">開啟既有客戶'+(list.length>1?' '+(i+1):'')+'</button>';}).join('')+'<button type="button" class="btn sm acc" data-act="dup-save">仍要儲存</button></div>';
 d.innerHTML=h;form.parentNode.insertBefore(d,form);
 try{d.scrollIntoView({block:'nearest'});}catch(e){}
}
function dupCheckBeforeSave(){
 if(!FORM_CTX||FORM_CTX.type!=='customers'||DUP_OK===FORM_CTX)return false;
 var v=readForm();
 for(var i=0;i<FORMS.customers.fields.length;i++){var f=FORMS.customers.fields[i];if(f.req&&(v[f.k]==null||v[f.k]===''))return false;}
 var selfId=FORM_CTX.id||null,isRename=false;
 if(selfId){var cur=byId('customers',selfId);if(cur&&normCustDup(cur.name)===normCustDup(v.name))return false;isRename=true;}
 var m=dupCustMatches(v.name,selfId);
 if(!m.length)return false;
 showDupWarn(m,isRename);return true;
}
document.addEventListener('click',function(e){
 var el=e.target.closest('[data-act]');if(!el)return;
 var a=el.getAttribute('data-act');
 if(a==='dup-back'){e.preventDefault();hideDupWarn();var n=$('fld_name');if(n)try{n.focus();}catch(x){}return;}
 if(a==='dup-open'){e.preventDefault();var id=el.getAttribute('data-id');closeModal();R.cust=id;R.custDetail=true;R.custTab='overview';if(R.view!=='customers')go('customers',{cust:id});else render();window.scrollTo(0,0);return;}
 if(a==='dup-save'){e.preventDefault();hideDupWarn();DUP_OK=FORM_CTX;try{saveForm();}finally{DUP_OK=null;}return;}
});
document.addEventListener('input',function(e){if(e.target&&e.target.name==='name'&&FORM_CTX&&FORM_CTX.type==='customers')hideDupWarn();});

/* ---------- 啟動 ---------- */
init();
window.HOWTEH_CRM={get data(){return S;},version:'2.0.0',clearSample:clearSample,syncNow:syncNow,relinkAll:relinkAll,invAll:invAll,budgetCalc:budgetCalc};
