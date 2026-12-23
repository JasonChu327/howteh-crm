
/* =====================================================================
   名片簿 ⇄ CRM 雙向同步
   - 每個已連結的聯絡人用 cardBase 記住「上次兩邊一致時」的名片內容，據此分辨是哪一邊改了哪一欄
   - 只改一邊 → 帶到另一邊；兩邊都改同一欄 → 較新的一方為準（逐欄判斷）
   - CRM 只會寫入姓名／職稱／電話／手機／Email／公司／地址，不碰名片照片、備註、分類、重要度
   - 刪除不互相傳遞；範例資料永不寫入名片簿
   ===================================================================== */
var PAIR_FIELDS=['name','title','phone','mobile','email','address'];
var CONTACT_FIELDS=PAIR_FIELDS.concat(['customerId','dept','role','managerId','note']);
var CARD_MERGE_FIELDS=['name','company','title','phone','mobile','email','website','address','notes','front','back','personPhoto','companyPhoto'];
var CARD_TRACK_FIELDS=CARD_MERGE_FIELDS.concat(['category','importance']);
var CARD_CLEARABLE={name:1,company:1,title:1,phone:1,mobile:1,email:1,address:1};
var BCB_TOMB_KEY='bcb_gh_deleted',NO_NAME='（未具名）';
function str(v){return String(v==null?'':v).trim();}
function canon(v){if(Array.isArray(v))return '['+v.map(canon).join(',')+']';if(v&&typeof v==='object')return '{'+Object.keys(v).filter(function(k){return v[k]!==undefined;}).sort().map(function(k){return JSON.stringify(k)+':'+canon(v[k]);}).join(',')+'}';return JSON.stringify(v===undefined?null:v);}
function normFieldAt(m){if(!m||typeof m!=='object'||Array.isArray(m))return null;var o={};o['*']=Number(m['*'])||0;Object.keys(m).sort().forEach(function(k){if(k!=='*'&&Number(m[k])>0)o[k]=Number(m[k]);});return o;}
function fieldTs(r,f){return r.fieldAt?(Number(r.fieldAt[f])||Number(r.fieldAt['*'])||0):(Number(r.updatedAt)||0);}
function explicitTs(r,f){return r.fieldAt?(Number(r.fieldAt[f])||0):0;}
function starTs(r){return r.fieldAt?(Number(r.fieldAt['*'])||0):(Number(r.updatedAt)||0);}
function stampField(r,f,ts){r.fieldAt=normFieldAt(r.fieldAt)||{'*':Number(r.updatedAt)||0};r.fieldAt[f]=ts;}
function cardOwnTs(c){return Number(c&&c.bookAt)||Number(c&&c.updatedAt)||Number(c&&c.createdAt)||0;}
function hashId(s){var a=5381,b=52711;for(var i=0;i<s.length;i++){var c=s.charCodeAt(i);a=(a*33^c)>>>0;b=(b*31^c)>>>0;}return a.toString(36)+b.toString(36);}

/* ---------- 名片格式（與名片簿 normalizeCard／mergeCardPair 相同規則） ---------- */
function normCard(c){
 c=c||{};
 var o={id:String(c.id||''),name:c.name||'',company:c.company||'',title:c.title||'',phone:c.phone||'',mobile:c.mobile||'',email:c.email||'',website:c.website||c.url||'',address:c.address||'',notes:c.notes||'',category:str(c.category)||'其他',importance:String(Math.min(5,Math.max(1,parseInt(c.importance,10)||3))),front:c.front||c.frontImg||'',back:c.back||c.backImg||'',personPhoto:c.personPhoto||'',companyPhoto:c.companyPhoto||'',created:c.created||'',createdAt:c.createdAt||0};
 if(Number(c.updatedAt)>0)o.updatedAt=Number(c.updatedAt);
 var fa=normFieldAt(c.fieldAt);if(fa)o.fieldAt=fa;
 if(Number(c.bookAt)>0)o.bookAt=Number(c.bookAt);
 if(c.crmId)o.crmId=String(c.crmId);
 if(!isDate(o.created)){var d=o.created?new Date(o.created):(o.createdAt?new Date(o.createdAt):null);o.created=(d&&!isNaN(d))?ymd(d):today();}
 o.createdAt=Number(o.createdAt)||0;
 if(!o.createdAt){var t=new Date(o.created+'T00:00:00').getTime();o.createdAt=isNaN(t)?0:t;}
 if(o.createdAt>0&&o.createdAt<1e11)o.createdAt=o.createdAt*1000;
 return o;
}
function mergeCardPair(local,remote){
 var lu=Number(local.updatedAt)||0,ru=Number(remote.updatedAt)||0,p=ru>lu?remote:local,s=ru>lu?local:remote;
 var out=normCard(p),pn=normCard(p),sn=normCard(s),tracked=!!(p.fieldAt||s.fieldAt);
 if(tracked)CARD_TRACK_FIELDS.forEach(function(f){if(fieldTs(s,f)>fieldTs(p,f))out[f]=sn[f];});
 CARD_MERGE_FIELDS.forEach(function(f){
  if(str(out[f]))return;
  var fromS=fieldTs(s,f)>fieldTs(p,f),win=fromS?s:p,lose=fromS?p:s,other=(fromS?pn:sn)[f];
  if(!str(other))return;
  if(CARD_CLEARABLE[f]&&explicitTs(win,f)>fieldTs(lose,f))return;
  out[f]=other;
 });
 out.created=[local.created,remote.created].filter(Boolean).sort()[0]||out.created;
 var ca=[Number(local.createdAt)||0,Number(remote.createdAt)||0].filter(function(x){return x>0;});
 if(ca.length)out.createdAt=Math.min.apply(null,ca);
 if(Math.max(lu,ru))out.updatedAt=Math.max(lu,ru);
 if(tracked){
  var star=Math.min(starTs(local),starTs(remote)),fa={'*':star};
  CARD_TRACK_FIELDS.forEach(function(f){var w=Math.max(fieldTs(local,f),fieldTs(remote,f));if(w>star&&(str(out[f])||explicitTs(local,f)===w||explicitTs(remote,f)===w))fa[f]=w;});
  out.fieldAt=normFieldAt(fa);
 }
 if(local.bookAt||remote.bookAt){var own=Math.max(cardOwnTs(local),cardOwnTs(remote));if(own<Math.max(lu,ru))out.bookAt=own;else delete out.bookAt;}
 if(!out.crmId&&s.crmId)out.crmId=String(s.crmId);
 return out;
}
function localTombs(){try{var o=JSON.parse(lsGet(BCB_TOMB_KEY)||'{}');return o&&typeof o==='object'?o:{};}catch(e){return {};}}
function cardGone(c,del){var t=Number((del||{})[String(c.id)])||0;return !!t&&cardOwnTs(c)<=t;}

/* ---------- 聯絡人合併（跨裝置）：逐欄取較新 ---------- */
function mergeContactPair(a,b){
 if(canon(a)===canon(b))return b;
 var au=Number(a.updatedAt)||0,bu=Number(b.updatedAt)||0,p=au>=bu?a:b,s=au>=bu?b:a;
 var out=Object.assign({},p);
 if(a.fieldAt||b.fieldAt){
  var star=Math.min(starTs(a),starTs(b)),fa={'*':star};
  CONTACT_FIELDS.forEach(function(f){
   var tp=fieldTs(p,f),ts=fieldTs(s,f),win=ts>tp?s:p,lose=ts>tp?p:s;
   if(tp===ts&&!str(win[f])&&str(lose[f]))win=lose;
   if(win[f]===undefined)delete out[f];else out[f]=win[f];
   var w=Math.max(tp,ts);if(w>star)fa[f]=w;
  });
  out.fieldAt=normFieldAt(fa);
 }
 if(!out.cardId&&s.cardId)out.cardId=s.cardId;
 var cs=Math.max(Number(a.cardSyncedAt)||0,Number(b.cardSyncedAt)||0);if(cs)out.cardSyncedAt=cs;
 var bs=(Number(s.cardBase&&s.cardBase.at)||0)>(Number(p.cardBase&&p.cardBase.at)||0)?s:p;
 if(bs.cardBase){out.cardBase=bs.cardBase;out.cardId=bs.cardId;}
 return canon(out)===canon(b)?b:(canon(out)===canon(a)?a:out);
}

/* ---------- 去重：兩台裝置各自匯入同一張名片時合併成一筆 ---------- */
function eachRef(fn){
 COLS.forEach(function(c){S[c].forEach(function(r){['customerId','endUserId','contactId','managerId'].forEach(function(f){if(r[f]){var n=fn(f,r[f]);if(n&&n!==r[f]){r[f]=n;if(c==='contacts'&&r.fieldAt)stampField(r,f,fieldTs(r,f)+1);r.updatedAt=Math.max(Date.now(),(Number(r.updatedAt)||0)+1);}}});
  if(c==='budgets'&&r.dim==='指定客戶'&&r.target){var t=fn('customerId',r.target);if(t&&t!==r.target){r.target=t;r.updatedAt=Date.now();}}});});
}
function dedupeLinks(){
 var map={cust:{},cont:{}},changed=false,now=Date.now();
 function note(w,ids){var m=(w.mergedIds||[]).slice();ids.forEach(function(i){if(m.indexOf(i)<0&&i!==w.id)m.push(i);});if(m.length!==(w.mergedIds||[]).length){w.mergedIds=m.sort();w.updatedAt=Math.max(now,(Number(w.updatedAt)||0)+1);}}
 // 公司：至少一筆是由名片自動建立的才合併；使用者自己建立的重複公司不動
 var g={};S.customers.forEach(function(c){if(c.sample)return;var k=normCo(c.name);if(k)(g[k]=g[k]||[]).push(c);});
 Object.keys(g).forEach(function(k){
  var a=g[k];if(a.length<2)return;
  var man=a.filter(function(c){return c.source!=='名片簿';}),auto=a.filter(function(c){return c.source==='名片簿';});if(!auto.length)return;
  var byid=function(x,y){return x.id<y.id?-1:1;};man.sort(byid);auto.sort(byid);
  var w=man[0]||auto[0],lose=auto.filter(function(c){return c!==w;});if(!lose.length)return;
  lose.forEach(function(l){['phone','website','address','note'].forEach(function(f){if(!str(w[f])&&str(l[f])){w[f]=l[f];}});map.cust[l.id]=w.id;
   S.contacts.forEach(function(x){if(x.customerId===l.id&&x.cardBase&&x.cardBase.co===l.name)x.cardBase=Object.assign({},x.cardBase,{co:w.name});});});
  note(w,[].concat.apply([],lose.map(function(l){return [l.id].concat(l.mergedIds||[]);})));
  S.customers=S.customers.filter(function(c){return lose.indexOf(c)<0;});lose.forEach(function(l){S.deleted[l.id]=now;});changed=true;
 });
 var h={};S.contacts.forEach(function(k){if(k.cardId&&!k.sample)(h[k.cardId]=h[k.cardId]||[]).push(k);});
 Object.keys(h).forEach(function(cid){
  var a=h[cid];if(a.length<2)return;a.sort(function(x,y){return x.id<y.id?-1:1;});
  var w=a[0],m=w;a.slice(1).forEach(function(l){m=Object.assign({},mergeContactPair(m,Object.assign({},l,{id:w.id})),{id:w.id});['note','dept'].forEach(function(f){if(!str(m[f])&&str(l[f]))m[f]=l[f];});map.cont[l.id]=w.id;});
  m=Object.assign({},m);note(m,[].concat.apply([],a.slice(1).map(function(l){return [l.id].concat(l.mergedIds||[]);})));
  S.contacts=S.contacts.filter(function(k){return a.indexOf(k)<0||k===w;}).map(function(k){return k===w?m:k;});
  a.slice(1).forEach(function(l){S.deleted[l.id]=now;});changed=true;
 });
 S.customers.forEach(function(c){(c.mergedIds||[]).forEach(function(i){if(!byId('customers',i))map.cust[i]=c.id;});});
 S.contacts.forEach(function(c){(c.mergedIds||[]).forEach(function(i){if(!byId('contacts',i))map.cont[i]=c.id;});});
 if(Object.keys(map.cust).length||Object.keys(map.cont).length)eachRef(function(f,id){var m=(f==='contactId'||f==='managerId')?map.cont:map.cust,n=0;while(m[id]&&n++<9)id=m[id];return id;});
 // 別台裝置已刪除的名片聯絡人，若本機只是自動匯入、沒有人工修改過，不讓它復活
 var before=S.contacts.length;
 S.contacts=S.contacts.filter(function(k){if(!k.cardId||k.sample||!k.fieldAt||Object.keys(k.fieldAt).length>1||Number(k.updatedAt)!==starTs(k))return true;var t=Number(S.deleted['card:'+k.cardId])||0;return !(t&&t>=Number(k.updatedAt));});
 return changed||before!==S.contacts.length;
}

/* ---------- 名片 → CRM：匯入／連結 ---------- */
function custSole(cust,k){return S.contacts.every(function(x){return x===k||x.customerId!==cust.id;});}
function custHasRecords(cust){return ['visits','tracking','requests','orders','shipments'].some(function(c){return S[c].some(function(r){return r.customerId===cust.id||r.endUserId===cust.id;});})||S.budgets.some(function(b){return b.dim==='指定客戶'&&b.target===cust.id;});}
function promoteCust(cust,card){if(!cust.sample)return false;delete cust.sample;cust.phone=card.phone||'';cust.website=card.website||card.url||'';cust.address=card.address||'';cust.note='';cust.updatedAt=Date.now();return true;}
function newCustFromCard(card,auto){
 var co=str(card.company),cat=str(card.category)||'其他',id='cc_'+hashId(normCo(co)||co.toLowerCase());if(byId('customers',id))id=uid('c');
 var ts=auto?(cardOwnTs(card)||Date.now()):Date.now();if((Number(S.deleted[id])||0)>=ts)ts=Date.now();
 var c={id:id,name:co,type:CTYPES.indexOf(cat)>=0?cat:'其他',industry:'其他',endUserType:'',owner:'Jason',phone:card.phone||'',website:card.website||card.url||'',address:card.address||'',note:'',source:'名片簿',updatedAt:ts};
 S.customers.push(c);delete S.deleted[id];return c;
}
function findCustByCo(co){var key=normCo(co),m=S.customers.filter(function(c){return normCo(c.name)===key&&(key||str(c.name)===str(co));});return m.find(function(c){return !c.sample;})||m[0]||null;}
function applyCards(list,catOk,opts){
 opts=opts||{};
 var st={nc:0,nk:0,uk:0,skip:0,kept:0,promoted:0,held:0,touched:[],changed:false},seen={},now=Date.now();
 list.forEach(function(card){
  var cat=str(card.category)||'其他',cid=String(card.id||'');
  var k=cid?S.contacts.find(function(x){return x.cardId===cid;}):null;
  if(!k&&!catOk(cat))return;
  var co=str(card.company);if(!co&&!k){st.skip++;return;}
  if(cid){if(seen[cid])return;seen[cid]=1;}
  var nm=str(card.name),cust=k?byId('customers',k.customerId):null;
  if(!cust&&co)cust=findCustByCo(co);
  if(!k&&cust&&nm)k=S.contacts.find(function(x){return x.customerId===cust.id&&str(x.name).toLowerCase()===nm.toLowerCase()&&(!x.cardId||cardGone({id:x.cardId},opts.deleted));})||null;
  // 使用者曾在 CRM 刪掉這個名片聯絡人／客戶：自動同步不把它救回來（手動「從名片簿同步」仍可重新匯入）
  if(!k&&opts.auto&&cid&&crmCardGone(cid,card)){st.held++;return;}
  if(!k&&cust&&nm){var dup=S.contacts.find(function(x){return x.customerId===cust.id&&!x.sample&&str(x.name).toLowerCase()===nm.toLowerCase();});
   // 同公司同名、已連到另一張名片：視為同一人的重複名片，不再建立第二位聯絡人
   if(dup){if(cid)st.touched.push({cardId:cid,contactId:dup.id,customerId:dup.customerId});return;}}
  if(!cust){if(!co){st.skip++;return;}cust=newCustFromCard(card,opts.auto);st.nc++;st.changed=true;}
  else if(promoteCust(cust,card)){st.promoted++;st.changed=true;}
  if(k){
   if(k.customerId!==cust.id){k.customerId=cust.id;stampField(k,'customerId',Math.max(now,fieldTs(k,'customerId')+1));st.changed=true;}
   if(k.sample){delete k.sample;PAIR_FIELDS.forEach(function(f){k[f]=str(card[f]);});if(!k.name)k.name=NO_NAME;k.note='';k.updatedAt=now;delete k.cardBase;st.promoted++;st.changed=true;}
   if(cid&&k.cardId!==cid){k.cardId=cid;delete k.cardBase;delete k.cardSyncedAt;st.changed=true;}
   var note=str(card.notes||card.note);if(note&&!str(k.note)&&!explicitTs(k,'note')){k.note=note;st.changed=true;}
   var ch=cid?syncPair(k,normCard(card),{cloud:!!opts.cloud}).pulled:false;if(ch){st.uk++;st.changed=true;}
  }else{
   var id=cid?'kc_'+cid:uid('k');if(byId('contacts',id))id=uid('k');
   var own=cardOwnTs(card)||now,ts=opts.auto?own:now;if((Number(S.deleted[id])||0)>=ts)ts=now;
   k={id:id,customerId:cust.id,name:nm||NO_NAME,title:str(card.title),dept:'',role:guessRole(card.title),managerId:'',phone:str(card.phone),mobile:str(card.mobile),email:str(card.email),address:str(card.address),cardId:cid,note:str(card.notes||card.note),updatedAt:ts,fieldAt:{'*':own}};
   if(Number(card.updatedAt)>0)k.cardSyncedAt=Number(card.updatedAt);
   S.contacts.push(k);delete S.deleted[id];if(cid)delete S.deleted['card:'+cid];st.nk++;st.changed=true;
  }
  st.touched.push({cardId:cid,contactId:k.id,customerId:k.customerId});
 });
 if(st.changed&&!opts.quiet){persist();scheduleSync();}
 return st;
}
function pulledCompany(k,cust,card,ts){
 var co=str(card.company);if(!co)return false;
 if(cust&&normCo(co)===normCo(cust.name)){if(co!==cust.name&&custSole(cust,k)){cust.name=co;cust.nameAt=ts;cust.updatedAt=Date.now();return true;}return false;}
 var t=findCustByCo(co);
 if(!t&&cust&&!cust.sample&&custSole(cust,k)&&!custHasRecords(cust)){cust.name=co;cust.nameAt=ts;cust.updatedAt=Date.now();return true;}
 if(!t)t=newCustFromCard(card,false);else promoteCust(t,card);
 k.customerId=t.id;k.managerId='';stampField(k,'customerId',Math.max(ts,fieldTs(k,'customerId')+1));stampField(k,'managerId',Math.max(ts,fieldTs(k,'managerId')+1));return true;
}
function contactCoTs(k,cust){return Math.max(explicitTs(k,'customerId'),Number(cust&&cust.nameAt)||0)||fieldTs(k,'customerId');}
/* 比對一組聯絡人／名片：名片較新的欄位直接帶進聯絡人；CRM 較新的欄位放在 push 回傳 */
function syncPair(k,card,o){
 var b=k.cardBase&&k.cardBase.v?k.cardBase:null,push={},pulled=false,cust=byId('customers',k.customerId);
 PAIR_FIELDS.forEach(function(f){
  var kv=str(k[f]);if(f==='name'&&kv===NO_NAME)kv='';
  var c=str(card[f]);if(kv===c)return;
  var tk=fieldTs(k,f),tc=fieldTs(card,f),ek=explicitTs(k,f),ec=explicitTs(card,f),win=null;
  if(b){
   var bv=str(b.v[f]),bt=Number(b.t&&b.t[f])||0,kch=kv!==bv,cch=c!==bv&&(tc>bt||(!!o.cloud&&!bv));
   if(kch&&cch)win=tc>tk?'c':'k';else if(kch)win='k';else if(cch)win='c';else win=o.cloud?'k':null;
  }else if(ek||ec)win=tc>tk?'c':'k';
  else{var cu=Number(card.updatedAt)||0,prev=Number(k.cardSyncedAt)||0;win=cu&&(prev?cu>prev:cu>(Number(k.updatedAt)||0))?'c':'k';}
  // 空白不會蓋掉有內容的欄位，除非能確定是使用者刻意清空
  if(win==='k'&&!kv&&!ek)win='c';
  if(win==='c'&&!c&&!ec)win=kv?'k':null;
  if(win==='c'){
   if(f==='address'&&cust&&!cust.sample&&c&&(!str(cust.address)||(str(cust.address)===kv&&custSole(cust,k)))){cust.address=c;cust.updatedAt=Date.now();}
   k[f]=c||(f==='name'?NO_NAME:'');stampField(k,f,Math.max(tc,tk+1));pulled=true;
  }else if(win==='k')push[f]={v:kv,t:Math.max(tk,tc+1)};
 });
 var cc=str(card.company),co=cust?str(cust.name):'';
 if(cust&&co!==cc){
  if(!b){if(!cc&&!cust.sample)push.company={v:co,t:fieldTs(card,'company')+1};}
  else{
   var kc=co!==str(b.co),bt2=Number(b.t&&b.t.company)||0,tcc=fieldTs(card,'company'),cv=cc!==str(b.v.company)&&!!cc&&(tcc>bt2||(!!o.cloud&&!str(b.v.company))),tkc=contactCoTs(k,cust);
   if(kc&&(!cv||tkc>=tcc)){if(!cust.sample)push.company={v:co,t:Math.max(tkc,tcc+1)};}
   else if(cv){if(pulledCompany(k,cust,card,tcc))pulled=true;}
  }
 }
 return {push:push,pulled:pulled};
}

/* ---------- CRM → 名片簿 ---------- */
function applyPush(card,push){
 var ks=Object.keys(push);if(!ks.length)return card;
 var c=Object.assign({},card),prev=Number(c.updatedAt)||0,own=cardOwnTs(c);
 c.fieldAt=Object.assign({},normFieldAt(c.fieldAt)||{'*':prev});
 ks.forEach(function(f){c[f]=push[f].v;c.fieldAt[f]=push[f].t;});
 c.fieldAt=normFieldAt(c.fieldAt);c.updatedAt=Math.max(Date.now(),prev+1);c.bookAt=own;return c;
}
function sameIdentity(k,cust,c){
 if(!str(k.name)||str(k.name).toLowerCase()!==str(c.name).toLowerCase())return false;
 if(normCo(c.company)===normCo(cust.name))return true;
 var d=function(v){return String(v||'').replace(/\D/g,'').slice(-8);};
 return (!!str(k.email)&&str(k.email).toLowerCase()===str(c.email).toLowerCase())||(d(k.mobile).length>=8&&d(k.mobile)===d(c.mobile));
}
function newCardFromContact(k,cust,cid){
 var now=Date.now(),cat=CTYPES.indexOf(cust.type)>=0?cust.type:'其他',c=normCard({id:cid,name:str(k.name),company:str(cust.name),title:str(k.title),phone:str(k.phone),mobile:str(k.mobile),email:str(k.email),website:str(cust.website),address:str(k.address)||str(cust.address),category:cat,importance:'3',created:today(),createdAt:now,updatedAt:now});
 c.crmId=k.id;return c;
}
/* cards：目前有效的名片（normCard 後）；回傳需要寫回名片簿的名片與同步基準 */
function reconcileCards(cards,o){
 var idx={},changed={},bases=[],out={changed:changed,bases:bases,pulled:0,pushed:0,created:0,st:null,dirty:false};
 cards.forEach(function(c){if(c.id)idx[c.id]=c;});
 if(dedupeLinks())out.dirty=true;
 // 尚未連結的 CRM 聯絡人先找既有名片（含「同事」分類），找到就連結，不另建新卡
 var used={};S.contacts.forEach(function(k){if(k.cardId)used[k.cardId]=k;});
 S.contacts.forEach(function(k){
  if(k.sample||k.cardId)return;var cust=byId('customers',k.customerId);if(!cust||cust.sample)return;
  var c=cards.find(function(x){return x.id&&!used[x.id]&&sameIdentity(k,cust,x);});
  if(c){k.cardId=c.id;used[c.id]=k;delete S.deleted['card:'+c.id];out.dirty=true;}
 });
 var st=out.st=applyCards(cards,function(cat){return cat!=='同事';},{auto:true,quiet:true,cloud:o.cloud,deleted:o.deleted});
 if(st.changed)out.dirty=true;out.pulled=st.uk+st.nk;
 if(o.create)S.contacts.forEach(function(k){
  if(k.sample||!str(k.name)||k.name===NO_NAME)return;
  if(k.cardId&&!(k.cardId.indexOf('crm_')===0&&!k.cardBase))return;
  var cid=k.cardId||'crm_'+k.id;if(idx[cid]||(o.deleted||{})[cid])return;
  var cust=byId('customers',k.customerId);if(!cust||cust.sample)return;
  // 同公司同名、且沒有不同的 Email／手機可分辨：已有名片，不再重複建立
  if(S.contacts.some(function(x){return x!==k&&x.cardId&&idx[x.cardId]&&x.customerId===k.customerId&&str(x.name).toLowerCase()===str(k.name).toLowerCase()&&!(str(k.email)&&str(x.email)&&str(k.email).toLowerCase()!==str(x.email).toLowerCase())&&!(str(k.mobile)&&str(x.mobile)&&str(k.mobile).replace(/\D/g,'')!==str(x.mobile).replace(/\D/g,''));}))return;
  var c=newCardFromContact(k,cust,cid);k.cardId=cid;idx[cid]=c;changed[cid]=c;out.created++;out.dirty=true;
 });
 S.contacts.forEach(function(k){
  var c=k.cardId&&!k.sample?idx[k.cardId]:null;if(!c)return;
  var r=syncPair(k,c,o);if(r.pulled){out.dirty=true;}
  if(Object.keys(r.push).length){c=applyPush(c,r.push);idx[c.id]=c;changed[c.id]=c;out.pushed++;}
  var cust=byId('customers',k.customerId),v={},t={};
  PAIR_FIELDS.concat(['company']).forEach(function(f){v[f]=str(c[f]);t[f]=fieldTs(c,f);});
  bases.push({id:k.id,cardId:k.cardId,cu:Number(c.updatedAt)||0,v:v,t:t,co:cust?str(cust.name):''});
 });
 return out;
}
/* 只有確認名片簿那一邊真的寫入成功後，才更新同步基準；失敗時下次會再試 */
function commitBases(bases){
 var ch=false;
 bases.forEach(function(b){
  var k=byId('contacts',b.id);if(!k||k.cardId!==b.cardId)return;
  var o=k.cardBase;if(o&&canon(o.v)===canon(b.v)&&o.co===b.co)return;
  k.cardBase={at:Math.max(Date.now(),(Number(o&&o.at)||0)+1),v:b.v,t:b.t,co:b.co};if(b.cu)k.cardSyncedAt=b.cu;ch=true;
 });
 return ch;
}
function writeLocalCards(changed,insert){
 var ids=Object.keys(changed);if(!ids.length)return true;
 try{
  var raw=localStorage.getItem(BCB_LOCAL_KEY),a=raw?JSON.parse(raw):[];if(!Array.isArray(a))return false;
  if(raw==null&&!insert)return true;
  var ch=false;
  ids.forEach(function(id){
   var i=a.findIndex(function(c){return c&&String(c.id)===id;});
   if(i<0){if(!cardGone(changed[id],localTombs())){a.push(changed[id]);ch=true;}return;}
   var old=normCard(a[i]),m=mergeCardPair(old,changed[id]);if(canon(m)!==canon(old)){a[i]=Object.assign({},a[i],m);if(!m.bookAt)delete a[i].bookAt;ch=true;}
  });
  if(ch)localStorage.setItem(BCB_LOCAL_KEY,JSON.stringify(a));
  return true;
 }catch(e){return false;} // 空間不足等情況：原本的名片與照片維持不動
}
/* 雲端：讀取 cards.json → 與本機名片合併 → 比對 CRM → 有差異才寫回；409／422 會重新讀取再合併 */
async function cardSyncCloud(tok,run){
 var path=cardsPath();
 for(var i=0;i<4;i++){
  if(i)await new Promise(function(r){setTimeout(r,350*i+Math.floor(Math.random()*250));});
  syncGuard(run);
  var f=await ghGet(path,tok,run),data=f.data,isObj=!!data&&typeof data==='object'&&!Array.isArray(data);
  syncGuard(run);
  var remote=data?cardsFrom(data):[],del={},cd=isObj&&data.deleted&&typeof data.deleted==='object'?data.deleted:{},ld=localTombs();
  [cd,ld].forEach(function(m){Object.keys(m).forEach(function(id){del[id]=Math.max(del[id]||0,Number(m[id])||0);});});
  var rows=[],at={};
  remote.forEach(function(c){var id=c&&typeof c==='object'&&c.id?String(c.id):'';var row={raw:c,base:id?normCard(c):null};row.cur=row.base;if(id&&at[id]==null)at[id]=rows.length;rows.push(row);});
  localCards().forEach(function(l){if(!l||typeof l!=='object'||!l.id)return;var n=normCard(l),r=at[n.id]!=null?rows[at[n.id]]:null;if(r)r.cur=mergeCardPair(n,r.cur);else if(!cardGone(n,del)){at[n.id]=rows.length;rows.push({raw:null,base:null,cur:n});}});
  var live=rows.filter(function(r){return r.cur&&!cardGone(r.cur,del);}).map(function(r){return r.cur;});
  var rc=reconcileCards(live,{cloud:true,create:true,deleted:del});
  rememberCardLinks(rc.st.touched);
  Object.keys(rc.changed).forEach(function(id){if(at[id]!=null)rows[at[id]].cur=rc.changed[id];else{at[id]=rows.length;rows.push({raw:null,base:null,cur:rc.changed[id]});}});
  var dirtyCloud=false,list=rows.map(function(r){if(!r.cur)return r.raw;if(r.base&&canon(r.base)===canon(r.cur))return r.raw;dirtyCloud=true;var o=Object.assign({},r.raw||{},r.cur);if(!r.cur.bookAt)delete o.bookAt;return o;});
  if(rc.dirty)saveLocal();
  if(dirtyCloud){
   var payload=Object.assign({version:1},isObj?data:{},{updatedAt:new Date().toISOString(),count:list.length,cards:list,deleted:cd});
   syncGuard(run);
   var res=await ghPut(path,tok,payload,f.sha,'Sync business cards ('+list.length+') from HOWTEH CRM');
   syncGuard(run);
   if(res.ok){try{var pj=await res.clone().json();syncGuard(run);if(pj&&pj.content&&pj.content.sha)cardsCachePut(path,pj.content.sha,JSON.stringify(payload,null,1)+'\n');}catch(pe){if(pe&&pe.stale)throw pe;}}
   if(res.status===409||res.status===422)continue;
   if(!res.ok)throw new Error(ghErrorText(res.status,await readErr(res),res.headers.get('x-ratelimit-remaining')));
  }
  writeLocalCards(rc.changed,false);
  if(commitBases(rc.bases))saveLocal();
  return rc;
 }
 throw new Error('名片簿雲端檔案版本衝突，請稍後再同步一次。');
}
/* 本機（同一瀏覽器）：立即互通。已設定 Token 時不更新同步基準，等雲端確認 */
function cardSyncLocal(){
 var del=localTombs(),noTok=!ghToken();
 var live=localCards().filter(function(c){return c&&typeof c==='object'&&c.id;}).map(normCard).filter(function(c){return !cardGone(c,del);});
 var rc=reconcileCards(live,{cloud:noTok,create:noTok,deleted:del});
 var ok=writeLocalCards(rc.changed,noTok),based=false;
 if(ok&&noTok)based=commitBases(rc.bases);
 rememberCardLinks(rc.st.touched);
 if(rc.dirty||based){persist();if(rc.dirty)scheduleSync();}
 return rc;
}
function cardSyncToast(n){
 var a=[];if(n.nk)a.push('從名片簿帶入 '+n.nk+' 位聯絡人');if(n.uk)a.push('依名片更新 '+n.uk+' 位聯絡人');if(n.created)a.push('新增 '+n.created+' 張名片');if(n.pushed)a.push('更新 '+n.pushed+' 張名片');
 if(a.length)toast('名片簿 ⇄ CRM：'+a.join('、'),'ok');
}
function autoCardSync(o){
 try{
  var rc=cardSyncLocal(),st=rc.st;
  if(rc.dirty)render();
  if(!(o&&o.silent))cardSyncToast({nk:st.nk,uk:st.uk,created:rc.created,pushed:rc.pushed});
  if(FROM_CARD)locateFromCard(false);
  return rc;
 }catch(e){console.warn('card sync',e);return null;}
}
/* 編輯表單存檔：只寫入真的改過的欄位並記下時間，開著表單時同步進來的其他變更不會被蓋掉 */
function prepareLinkedSave(type,v){
 var orig=FORM_CTX.v||{},cur=v.id?byId(type,v.id):null,now=Date.now();
 if(type==='contacts'){
  if(!cur){v.fieldAt={'*':now};return v;}
  var r=Object.assign({},cur),ts=Math.max(now,(Number(cur.updatedAt)||0)+1);
  FORMS.contacts.fields.forEach(function(f){var a=str(orig[f.k]),b=str(v[f.k]);if(a===b)return;r[f.k]=v[f.k];stampField(r,f.k,Math.max(ts,fieldTs(r,f.k)+1));});
  if(!r.fieldAt)r.fieldAt={'*':Number(cur.updatedAt)||0};
  return r;
 }
 if(type==='customers'&&cur){
  var c=Object.assign({},cur),old=str(cur.address);
  FORMS.customers.fields.forEach(function(f){if(str(orig[f.k])!==str(v[f.k]))c[f.k]=v[f.k];});
  if(str(c.name)!==str(cur.name))c.nameAt=now;
  // 公司地址有改：原本用同一個地址（或沒填地址）的聯絡人一起更新，名片地址也會跟著同步
  if(!c.sample&&str(c.address)&&str(c.address)!==old)S.contacts.forEach(function(k){if(k.customerId===c.id&&!k.sample&&(!str(k.address)||str(k.address)===old)){k.address=str(c.address);stampField(k,'address',Math.max(now,fieldTs(k,'address')+1));k.updatedAt=now;}});
  return c;
 }
 return v;
}

/* ---------- cards.json 未變更時不重新下載：先查雲端 SHA，相同就用本機快取（快取另存 IndexedDB，不動名片資料） ---------- */
var CARDS_MEM=null;
function cardsCacheId(path){return ghRepo().toLowerCase()+'/'+path;}
function idbOpen(){return new Promise(function(res){try{if(!window.indexedDB)return res(null);var q=indexedDB.open('howteh_sync_cache',1);q.onupgradeneeded=function(){try{q.result.createObjectStore('f');}catch(e){}};q.onsuccess=function(){res(q.result);};q.onerror=function(){res(null);};q.onblocked=function(){res(null);};}catch(e){res(null);}});}
async function cardsCacheGet(path){
 var id=cardsCacheId(path);if(CARDS_MEM&&CARDS_MEM.id===id)return CARDS_MEM;
 var db=await idbOpen();if(!db)return null;
 return new Promise(function(res){try{var tx=db.transaction('f','readonly'),rq=tx.objectStore('f').get(id);rq.onsuccess=function(){var v=rq.result;res(v&&v.sha&&typeof v.text==='string'?{id:id,sha:v.sha,text:v.text}:null);};rq.onerror=function(){res(null);};}catch(e){res(null);}});
}
function cardsCachePut(path,sha,text){
 var id=cardsCacheId(path);CARDS_MEM={id:id,sha:sha,text:text};
 idbOpen().then(function(db){if(!db)return;try{db.transaction('f','readwrite').objectStore('f').put({sha:sha,text:text},id);}catch(e){}});
}
async function gitBlobSha(text){
 try{if(!window.crypto||!crypto.subtle||!crypto.subtle.digest)return '';
  var body=new TextEncoder().encode(text),head=new TextEncoder().encode('blob '+body.length+'\0'),all=new Uint8Array(head.length+body.length);all.set(head);all.set(body,head.length);
  var h=new Uint8Array(await crypto.subtle.digest('SHA-1',all)),s='';for(var i=0;i<h.length;i++)s+=(h[i]<16?'0':'')+h[i].toString(16);return s;
 }catch(e){return '';}
}
async function cloudFileSha(path,token){
 var r=repoParts(),parts=path.split('/').filter(Boolean),name=parts.pop(),dir=parts.join('/');
 var url='https://api.github.com/repos/'+encodeURIComponent(r[0])+'/'+encodeURIComponent(r[1])+'/contents/'+(dir?dir.split('/').map(encodeURIComponent).join('/')+'/':'')+'?ref=main&t='+Date.now();
 var res=await ghFetch(url,{method:'GET',headers:ghHeaders(token),cache:'no-store'});
 if(res.status===404)return {exists:false,sha:null};
 if(!res.ok)return null;
 var arr=await res.json();if(!Array.isArray(arr))return null;
 for(var i=0;i<arr.length;i++)if(arr[i]&&arr[i].name===name&&arr[i].type==='file')return {exists:true,sha:arr[i].sha,size:arr[i].size};
 if(arr.length>=1000)return null; // 目錄列表可能被截斷，改為完整讀取
 return {exists:false,sha:null};
}
async function cardsCacheHit(path,token,run){
 try{
  var c=await cardsCacheGet(path);if(!c)return null;
  var cs=await cloudFileSha(path,token);if(!cs||!cs.exists||cs.sha!==c.sha)return null;
  if(cs.size>1048576)return null; // 超過 1MB 的檔案內容不是直接取得，照原方式讀
  var h=await gitBlobSha(c.text);if(!h||h!==c.sha)return null; // 快取內容必須與雲端 SHA 完全相符
  var data=null;if(c.text.trim()){try{data=JSON.parse(c.text);}catch(e){return null;}}
  syncGuard(run);
  CARDS_MEM=c;
  return {exists:true,sha:c.sha,data:data,cached:true};
 }catch(e){if(e&&e.stale)throw e;return null;}
}
