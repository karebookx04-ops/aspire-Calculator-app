/* Leads screen (admin panel). The lead list is read from the locked file leads-data.enc.json after login.
   Status, notes, follow-up dates and order value are private: Firestore users/{uid}/store_leads/{leadId}. */
(function(){
let DATA=[],LOCK="wait";/* wait | nokey | bad | ok */
const L=()=>DATA;
const b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const cfg=()=>db.collection("users").doc(user.uid).collection("store_cfg").doc("leads");
async function unlock(k){
  try{const r=await fetch("leads-data.enc.json?t="+Date.now(),{cache:"no-store"});if(!r.ok)throw new Error("file");const f=await r.json();
    const key=await crypto.subtle.importKey("raw",b64(k.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-k.length%4)%4)),"AES-GCM",false,["decrypt"]);
    const pt=await crypto.subtle.decrypt({name:"AES-GCM",iv:b64(f.iv)},key,b64(f.ct));
    DATA=JSON.parse(new TextDecoder().decode(pt));LOCK="ok"}
  catch(e){DATA=[];LOCK=e&&e.message==="file"?"wait":"bad"}
  if(PAGE==="leads")renderLeads();drawNav()}
const LST=[["new","Naya"],["msg","Message bheja"],["call","Baat hui"],["rate","Rate bheja"],["sample","Sample diya"],["order","Order mila"],["later","Baad mein"],["no","Nahi"],["wrong","Galat number"]];
const LNEXT={msg:2,rate:2,sample:3,later:7,call:2};
const LCOL={new:"tag-ok",msg:"s-confirmed",call:"s-confirmed",rate:"tag-low",sample:"tag-low",order:"s-delivered",later:"",no:"tag-out",wrong:"tag-out"};
const KIND={"AC Service":"service","AC Rental":"service","AC Dealer":"shop","Electronics Store":"shop","Home Furnishing Shop":"shop","Electrical Shop":"lights","Builder":"lights","Architect":"lights","Interior Designer":"lights","Farmhouse / Resort":"lights"};
const CAT="https://karebookx04-ops.github.io/aspire-Calculator-app/store/catalogue.jpg",SHOP="https://karebookx04-ops.github.io/aspire-Calculator-app/store/";
const DEAD=["no","wrong"],MAXFU=2;
const SIGN="Aspire Enterprises, New Delhi. Phone/WhatsApp: 9990602827";
const DEF={
 wa:"Namaste, main Aspire Enterprises (Delhi) se hu. Hum split AC cover (indoor + outdoor) aur washing machine cover banwate hain, factory rate par. {line} Catalogue: "+CAT+" Kya main aapko rate list bhej du? - "+SIGN,
 fu:"Namaste, Aspire Enterprises (Delhi) se. Maine aapko AC cover ki jaankari bheji thi. Sample ya rate list chahiye to bataiye, bulk order par special rate hai. Catalogue: "+CAT+" - "+SIGN,
 lwa:"Namaste, main Aspire Enterprises (Delhi) se hu. Hum gate light, pillar light aur bollard (garden) light supply karte hain, 130 se zyada design, wholesale rate par. Builder, architect aur dukaan ke liye bulk rate. Designs: "+SHOP+" Kya main aapko rate bhej du? - "+SIGN,
 lfu:"Namaste, Aspire Enterprises (Delhi) se. Maine aapko gate aur bollard lights ki jaankari bheji thi. Kisi design ka rate ya sample chahiye to bataiye. Designs: "+SHOP+" - "+SIGN,
 lsub:"Gate and bollard lights at wholesale rate - Aspire Enterprises, Delhi",
 lem:"Hello,\n\nWe are Aspire Enterprises, New Delhi (GST registered). We supply gate lights, pillar lights and bollard (garden) lights in more than 130 designs at wholesale rates, with bulk pricing for builders, architects and shops.\n\nDesigns: "+SHOP+"\n\nMay we send you our rates?\n\nRegards,\n"+SIGN,
 sub:"AC covers at factory rate - Aspire Enterprises, Delhi",
 em:"Hello,\n\nWe are Aspire Enterprises, New Delhi (GST registered). We supply split AC covers (indoor and outdoor) and washing machine covers directly from the factory.\n\n{line}\n\nCatalogue: "+CAT+"\n\nMay we send you our rate list?\n\nRegards,\n"+SIGN};
const WAL={service:"Aap AC service ke saath apne customer ko cover de sakte hain, achha margin milega.",shop:"Aapki dukaan par AC ke saath cover achha bikta hai, hum wholesale rate par dete hain.",stay:"Sardi mein AC band rehte hain, cover se dhool aur nami se bachav hota hai. Bulk order par special rate."};
const EML={service:"You can offer these covers to your customers along with AC installation and service, at a good margin.",shop:"These covers sell well alongside air conditioners, and we supply at wholesale rates.",stay:"Covers protect your AC units from dust and moisture during the off season. We offer special rates on bulk orders."};
let ST={},F={type:"all",city:"all",st:"all",q:""},SEL=new Set(),QUEUE=null,started=false,showMsg=false;
const tpl=k=>{try{return (JSON.parse(localStorage.getItem("aspire_lead_tpl")||"{}")[k])||DEF[k]}catch(e){return DEF[k]}};
const kindOf=l=>KIND[l.type]||"stay";
const sentBefore=l=>!!(ST[l.id]&&ST[l.id].sent);
const waText=l=>{const li=kindOf(l)==="lights";return sentBefore(l)?tpl(li?"lfu":"fu"):li?tpl("lwa"):tpl("wa").replace("{line}",WAL[kindOf(l)])};
const emText=l=>{const li=kindOf(l)==="lights";return sentBefore(l)?tpl(li?"lfu":"fu"):li?tpl("lem"):tpl("em").replace("{line}",EML[kindOf(l)])};
const emSub=l=>(sentBefore(l)?"Re: ":"")+tpl(kindOf(l)==="lights"?"lsub":"sub");
const emGroup=l=>kindOf(l)+(sentBefore(l)?"-fu":"");
const mob=l=>{for(const p of String(l.phone||"").split(",")){let d=p.replace(/\D/g,"");if(d.length===12&&d.startsWith("91"))d=d.slice(2);if(d.length===10&&"6789".includes(d[0]))return d}return ""};
const mail=l=>/^[^\s@()]+@[^\s@()]+\.[^\s@()]+$/.test(String(l.email||"").trim())?l.email.trim():"";
const CRC=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return b=>{let c=-1;for(let i=0;i<b.length;i++)c=t[(c^b[i])&255]^(c>>>8);return(c^-1)>>>0}})();
function zip(files){const te=new TextEncoder(),parts=[],cen=[];let off=0;const u16=n=>[n&255,n>>>8&255],u32=n=>[n&255,n>>>8&255,n>>>16&255,n>>>24&255];
  files.forEach(([name,text])=>{const nb=te.encode(name),d=te.encode(text),crc=CRC(d),h=[...u32(0x04034b50),...u16(20),...u16(0x800),...u16(0),...u16(0),...u16(33),...u32(crc),...u32(d.length),...u32(d.length),...u16(nb.length),...u16(0)];
    parts.push(new Uint8Array(h),nb,d);cen.push(new Uint8Array([...u32(0x02014b50),...u16(20),...u16(20),...u16(0x800),...u16(0),...u16(0),...u16(33),...u32(crc),...u32(d.length),...u32(d.length),...u16(nb.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(off)]),nb);off+=h.length+nb.length+d.length});
  const cs=cen.reduce((a,b)=>a+b.length,0);return new Blob([...parts,...cen,new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(files.length),...u16(files.length),...u32(cs),...u32(off),...u16(0)])],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"})}
function xlsx(rows,widths){const x=s=>String(s??"").replace(/[^\x09\x0A\x0D\x20-\uD7FF\uE000-\uFFFD]/g,"").replace(/[&<>]/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[m]));
  const colN=i=>{let s="";i++;while(i){s=String.fromCharCode(65+(i-1)%26)+s;i=Math.floor((i-1)/26)}return s};
  const sheet=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${rows.map((r,ri)=>`<row r="${ri+1}">${r.map((v,ci)=>typeof v==="number"?`<c r="${colN(ci)}${ri+1}"${ri?"":' s="1"'}><v>${v}</v></c>`:`<c r="${colN(ci)}${ri+1}" t="inlineStr"${ri?"":' s="1"'}><is><t xml:space="preserve">${x(v)}</t></is></c>`).join("")}</row>`).join("")}</sheetData><autoFilter ref="A1:${colN(rows[0].length-1)}${rows.length}"/></worksheet>`;
  const H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  return zip([["[Content_Types].xml",H+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
   ["_rels/.rels",H+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
   ["xl/workbook.xml",H+'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Leads" sheetId="1" r:id="rId1"/></sheets></workbook>'],
   ["xl/_rels/workbook.xml.rels",H+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
   ["xl/styles.xml",H+'<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF111111"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/></cellXfs></styleSheet>'],
   ["xl/worksheets/sheet1.xml",sheet]])}
const today=()=>{const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const addDays=n=>{const d=new Date();d.setDate(d.getDate()+n);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const stOf=l=>(ST[l.id]&&ST[l.id].st)||"new";
const stName=k=>(LST.find(s=>s[0]===k)||[0,k])[1];
const due=l=>{const s=ST[l.id];return !!(s&&s.next&&s.next<=today()&&!["order","no","wrong"].includes(s.st))};
const sentToday=()=>Object.values(ST).filter(s=>s.sent===today()||s.fu===today()).length;
const col=()=>db.collection("users").doc(user.uid).collection("store_leads");
function save(id,patch){ST[id]={...(ST[id]||{}),...patch,at:Date.now()};return col().doc(id).set(ST[id],{merge:true}).catch(e=>toast(errText(e)))}
function setSt(id,st){const p={st};if(LNEXT[st])p.next=addDays(LNEXT[st]);if(st==="order"||DEAD.includes(st))p.next="";if(st==="msg"&&!(ST[id]&&ST[id].sent))p.sent=today();return save(id,p)}
/* a message (WhatsApp or email) was opened for this lead: first one marks "Message bheja", later ones count as follow-ups (max 2) */
function markSent(l){const s=ST[l.id]||{};if(DEAD.includes(s.st)||s.st==="order")return;
  if(!s.sent)return save(l.id,{st:["new","later",undefined].includes(s.st)?"msg":s.st,sent:today(),next:addDays(2)});
  const n=(s.fuN||0)+1;return save(l.id,{fu:today(),fuN:n,next:n>=MAXFU?"":addDays(3)})}
window.leadsStart=function(){
  if(started||!user)return;started=true;LOCK="wait";DATA=[];
  let pend="";try{pend=sessionStorage.getItem("aspire_leadkey")||""}catch(e){}
  if(pend){cfg().set({k:pend,at:Date.now()}).then(()=>{try{sessionStorage.removeItem("aspire_leadkey")}catch(e){}toast("Leads ki chaabi save ho gayi")}).catch(e=>toast(errText(e)))}
  unsub.push(cfg().onSnapshot(d=>{const k=d.exists&&d.data().k;if(k)unlock(k);else{LOCK="nokey";DATA=[];if(PAGE==="leads")renderLeads()}},()=>{LOCK="nokey";if(PAGE==="leads")renderLeads()}));
  unsub.push(col().onSnapshot(s=>{ST={};s.docs.forEach(d=>ST[d.id]=d.data());if(PAGE==="leads")renderLeads();drawNav()},e=>{started=false;toast(errText(e))}));
  unsub.push(()=>{started=false;ST={};SEL.clear();DATA=[];LOCK="wait"});
};
function list(){const q=F.q.trim().toLowerCase();
  return L().filter(l=>(F.type==="all"||l.type===F.type)&&(F.city==="all"||l.city===F.city)
    &&(F.st==="all"||(F.st==="due"?due(l):F.st==="fresh"?l.added===latest():stOf(l)===F.st))
    &&(!q||[l.name,l.phone,l.email,l.addr,l.city,l.type].join(" ").toLowerCase().includes(q)))
   .sort((a,b)=>(DEAD.includes(stOf(a))-DEAD.includes(stOf(b)))||(due(b)-due(a))||(a.pr-b.pr)||(b.added>a.added?1:b.added<a.added?-1:0)||a.name.localeCompare(b.name))}
const latest=()=>L().reduce((m,l)=>l.added>m?l.added:m,"");
window.renderLeads=function(){
  leadsStart();
  if(LOCK!=="ok"){$("#leads").innerHTML=`<div class="phead"><div><h1>Leads</h1><p>Buyers ki list sirf aapke admin login mein khulti hai.</p></div></div><div class="card"><div class="empty">${LOCK==="wait"?"List khul rahi hai...":LOCK==="bad"?"Chaabi galat hai. Claude ka bheja hua naya chaabi wala link ek baar kholo.":"Is login mein Leads ki chaabi nahi hai. Claude ka bheja hua chaabi wala link ek baar kholo, phir list hamesha yahin khulegi."}</div></div>`;return}
  const all=L(),rows=list(),types=[...new Set(all.map(l=>l.type))],cities=[...new Set(all.map(l=>l.city))].sort();
  const cnt=k=>all.filter(l=>stOf(l)===k).length,ordAmt=all.reduce((x,l)=>x+(stOf(l)==="order"?Number(ST[l.id].amt)||0:0),0);
  const selIn=rows.filter(l=>SEL.has(l.id)),nWa=selIn.filter(mob).length,nEm=selIn.filter(mail).length;
  const kpi=(f,l,b,d)=>`<button class="kpi lk ${F.st===f?"on":""}" data-lf="${f}"><span class="l">${l}</span><b>${b}</b>${d?`<span class="d">${d}</span>`:""}</button>`;
  $("#leads").innerHTML=`<div class="phead"><div><h1>Leads</h1><p>Buyers ki list. Roz naye naam judte hain. Chuno aur ek saath WhatsApp ya email bhejo.</p></div>
    <div class="row" style="gap:8px"><button class="btn" id="lMsgBtn">Message badlo</button><button class="btn" id="lXls">${svg("dl")}Excel download${selIn.length?` (${selIn.length} chune)`:rows.length<all.length?` (${rows.length})`:""}</button></div></div>
  <div id="leadMsg"></div>
  <div class="kpis lkpis">${kpi("all","Kul leads",all.length)}${kpi("fresh","Naye aaye",all.filter(l=>l.added===latest()).length,latest())}${kpi("due","Aaj follow-up",all.filter(due).length)}${kpi("rate","Rate bheja",cnt("rate"))}${kpi("order","Order mile",cnt("order"),ordAmt?rs(ordAmt):"")}</div>
  ${showMsg?`<div class="card" style="margin-bottom:14px"><div class="card-h"><h2>Message badlo</h2><button class="btn sm" id="lTplReset">Purana wapas</button></div>
    <p class="small muted" style="margin:0 0 8px">{line} ki jagah buyer ke type ke hisaab se ek line apne aap aati hai. Is computer/phone par save rehta hai.</p>
    <label class="small"><b>WhatsApp message</b></label><textarea id="lTwa" rows="4" style="width:100%;margin:4px 0 10px">${esc(tpl("wa"))}</textarea>
    <label class="small"><b>Follow-up message (jinhe pehle bhej chuke)</b></label><textarea id="lTfu" rows="3" style="width:100%;margin:4px 0 10px">${esc(tpl("fu"))}</textarea>
    <label class="small"><b>Lights wale buyer ka WhatsApp (builder, architect, electrical dukaan)</b></label><textarea id="lTlwa" rows="4" style="width:100%;margin:4px 0 10px">${esc(tpl("lwa"))}</textarea>
    <label class="small"><b>Email subject</b></label><input id="lTsub" style="width:100%;margin:4px 0 10px" value="${esc(tpl("sub"))}">
    <label class="small"><b>Email</b></label><textarea id="lTem" rows="7" style="width:100%;margin:4px 0 10px">${esc(tpl("em"))}</textarea>
    <button class="btn solid" id="lTplSave">Save</button></div>`:""}
  <div class="card">
    <div class="chips" style="margin-bottom:10px"><button class="chip ${F.type==="all"?"on":""}" data-lt="all">Sab</button>${types.map(t=>`<button class="chip ${F.type===t?"on":""}" data-lt="${esc(t)}">${esc(t)}</button>`).join("")}</div>
    <div class="toolbar"><input type="search" id="lq" placeholder="Naam, mobile, email ya jagah" value="${esc(F.q)}">
      <select id="lcity"><option value="all">Sab sheher</option>${cities.map(c=>`<option ${F.city===c?"selected":""}>${esc(c)}</option>`).join("")}</select>
      <select id="lst"><option value="all">Sab status</option><option value="due" ${F.st==="due"?"selected":""}>Aaj follow-up</option><option value="fresh" ${F.st==="fresh"?"selected":""}>Naye aaye</option>${LST.map(([k,n])=>`<option value="${k}" ${F.st===k?"selected":""}>${n}</option>`).join("")}</select></div>
    <div class="lbulk on"><button class="btn sm dark" id="lAllBtn">${selIn.length?"Sab hatao":`Sab chuno (${rows.filter(l=>!DEAD.includes(stOf(l))).length})`}</button><b>${selIn.length} chune</b><span class="small ${sentToday()>=25?"lwarn":"muted"}">Aaj ${sentToday()} ko bheja${sentToday()>=25?" (aaj ke liye bas)":""}</span>
      <button class="btn sm wa" id="lbWa" ${nWa?"":"disabled"}>${svg("wa")}Bulk WhatsApp (${nWa})</button>
      <button class="btn sm" id="lbEm" ${nEm?"":"disabled"}>Bulk Email (${nEm})</button>
      <select id="lbSt" ${selIn.length?"":"disabled"}><option value="">Status badlo</option>${LST.map(([k,n])=>`<option value="${k}">${n}</option>`).join("")}</select>
      <button class="btn sm" id="lbVcf" ${nWa?"":"disabled"}>${svg("dl")}Contacts file</button>
      </div>
    ${rows.length?`<div class="lwrap"><table class="tbl resp ltbl"><thead><tr><th><input type="checkbox" id="lAll" ${rows.length&&selIn.length===rows.length?"checked":""} aria-label="Sab chuno"></th><th>Naam</th><th>Type / Sheher</th><th>Phone / Email</th><th>Status</th><th>Agli tareekh</th></tr></thead><tbody>
    ${rows.map(l=>{const s=ST[l.id]||{},st=stOf(l),m=mob(l),e=mail(l);return `<tr class="${due(l)?"ldue":""}"><td class="nolabel"><input type="checkbox" data-ls="${l.id}" ${SEL.has(l.id)?"checked":""} aria-label="Chuno"></td>
      <td class="nolabel lname"><b>${esc(l.name)}</b>${l.added===latest()&&st==="new"?` <span class="pill tag-ok">Naya</span>`:""}<div class="small muted">${esc(l.addr||"")}</div>
        <input class="lnote" data-ln="${l.id}" placeholder="Note likho" value="${esc(s.note||"")}"></td>
      <td data-l="Type / Sheher"><b class="small">${esc(l.type)}</b><div class="small muted">${esc(l.city)}</div></td>
      <td class="nolabel lname lph"><div>${esc(l.phone||"")}</div><div class="small muted">${esc(e||"")}</div><div class="lacts">
        <a class="btn sm" href="tel:${esc((String(l.phone||"").split(",")[0]||"").replace(/[^\d+]/g,""))}" data-lact="call" data-id="${l.id}">${svg("phone")}Call</a>
        ${m?`<a class="btn sm wa" href="https://wa.me/91${m}?text=${encodeURIComponent(waText(l))}" target="_blank" rel="noopener" data-lact="msg" data-id="${l.id}">${svg("wa")}WhatsApp</a>`:""}
        ${e?`<a class="btn sm" href="mailto:${esc(e)}?subject=${encodeURIComponent(emSub(l))}&body=${encodeURIComponent(emText(l))}" data-lact="msg" data-id="${l.id}">Email</a>`:""}</div></td>
      <td data-l="Status"><select class="lsel ${LCOL[st]||""}" data-lst="${l.id}">${LST.map(([k,n])=>`<option value="${k}" ${st===k?"selected":""}>${n}</option>`).join("")}</select>${st==="order"?`<input class="lamt" type="number" min="0" data-la="${l.id}" placeholder="₹ order" value="${esc(s.amt||"")}">`:""}</td>
      <td data-l="Agli tareekh"><input type="date" class="ldate" data-ld="${l.id}" value="${esc(s.next||"")}">${due(l)?`<div class="small" style="color:var(--bad,#D92D20);font-weight:700">Aaj karo</div>`:""}</td>
</tr>`}).join("")}
    </tbody></table></div>`:`<div class="empty">${all.length?"Is chhaant mein koi naam nahi.":"Abhi list khaali hai. Roz subah naye naam judenge."}</div>`}
  </div>
  ${QUEUE?queueHTML():""}`;
  bind(rows,selIn);
};
function queueHTML(){const q=QUEUE,l=q.items[q.i];
  if(!l)return `<div class="lq"><div class="lqb"><h2>Ho gaya</h2><p>${q.items.length} logon ki line poori hui. Jinhe pehli baar bheja unka status "Message bheja" ho gaya, follow-up 2 din baad yaad dilayenge.</p><button class="btn solid" id="lqX">Band karo</button></div></div>`;
  return `<div class="lq"><div class="lqb"><div class="small muted">${q.i+1} / ${q.items.length}</div><h2>${esc(l.name)}</h2>${sentBefore(l)?`<span class="pill tag-low">Follow-up ${(ST[l.id].fuN||0)+1}</span>`:""}<p class="muted">${esc(l.type)} · ${esc(l.city)} · ${esc(l.phone)}</p>
    <p class="small" style="background:var(--tile);padding:10px;border-radius:8px;text-align:left">${esc(waText(l))}</p>
    <a class="btn solid wa-go" id="lqGo" href="https://wa.me/91${mob(l)}?text=${encodeURIComponent(waText(l))}" target="_blank" rel="noopener">${svg("wa")}WhatsApp kholo aur Send dabao</a>
    <div class="row" style="gap:8px;justify-content:center;margin-top:10px"><button class="btn sm" id="lqSkip">Chhodo, agla</button><button class="btn sm" id="lqX">Band karo</button></div>
    <p class="small muted" style="margin-top:10px">WhatsApp khud ek saath sabko bhejne nahi deta. Yahan har naam ek tap mein khulta hai. Ek din mein 25-30 naye logon se zyada mat bhejo, warna number block ho sakta hai.</p></div></div>`}
function bind(rows,selIn){
  const on=(sel,ev,fn)=>document.querySelectorAll("#leads "+sel).forEach(el=>el.addEventListener(ev,fn));
  on("[data-lf]","click",e=>{F.st=e.currentTarget.dataset.lf;renderLeads()});
  on("[data-lt]","click",e=>{F.type=e.currentTarget.dataset.lt;renderLeads()});
  const q=$("#lq");q.oninput=()=>{const p=q.selectionStart;F.q=q.value;renderLeads();const n=$("#lq");n.focus();n.setSelectionRange(p,p)};
  $("#lcity").onchange=e=>{F.city=e.target.value;renderLeads()};
  $("#lst").onchange=e=>{F.st=e.target.value;renderLeads()};
  on("[data-ls]","change",e=>{const id=e.target.dataset.ls;e.target.checked?SEL.add(id):SEL.delete(id);renderLeads()});
  const a=$("#lAll");if(a)a.onchange=()=>{rows.forEach(l=>a.checked?SEL.add(l.id):SEL.delete(l.id));renderLeads()};
  on("[data-lst]","change",e=>{setSt(e.target.dataset.lst,e.target.value);renderLeads()});
  on("[data-ld]","change",e=>{save(e.target.dataset.ld,{next:e.target.value});renderLeads()});
  on("[data-ln]","change",e=>save(e.target.dataset.ln,{note:e.target.value.slice(0,300)}));
  on("[data-la]","change",e=>{save(e.target.dataset.la,{amt:Math.max(0,Number(e.target.value)||0)});renderLeads()});
  on("[data-lact]","click",e=>{const el=e.currentTarget,id=el.dataset.id,cur=(ST[id]&&ST[id].st)||"new",l=L().find(x=>x.id===id);
    if(el.dataset.lact==="call"){if(cur==="new"){setSt(id,"call");setTimeout(renderLeads,50)}}else if(l){setTimeout(()=>{markSent(l);renderLeads()},300)}});
  $("#lMsgBtn").onclick=()=>{showMsg=!showMsg;renderLeads()};
  if(showMsg){$("#lTplSave").onclick=()=>{localStorage.setItem("aspire_lead_tpl",JSON.stringify({wa:$("#lTwa").value,fu:$("#lTfu").value,lwa:$("#lTlwa").value,sub:$("#lTsub").value,em:$("#lTem").value}));showMsg=false;toast("Message save hua");renderLeads()};
    $("#lTplReset").onclick=()=>{localStorage.removeItem("aspire_lead_tpl");toast("Purana message wapas");renderLeads()}}
  $("#lXls").onclick=()=>{const src=selIn.length?selIn:list();if(!src.length){toast("Download ke liye koi naam nahi");return}
    const rows=[["Naam","Type","Sheher","Address","Phone","Email","Website","Status","Agli tareekh","Note","Order Rs","List mein aaya"],...src.map(l=>{const s=ST[l.id]||{};return [l.name,l.type,l.city,l.addr||"",l.phone||"",l.email||"",l.web||"",stName(stOf(l)),s.next||"",s.note||"",s.amt?Number(s.amt):"",l.added]})];
    const u=URL.createObjectURL(xlsx(rows,[32,16,12,48,24,32,30,15,13,30,10,13])),a=document.createElement("a");a.href=u;a.download=`aspire-leads-${today()}.xlsx`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);
    toast(`${src.length} naam Excel mein download hue`)};
  $("#lAllBtn").onclick=()=>{const ok=rows.filter(l=>!DEAD.includes(stOf(l)));const allSel=selIn.length>0;rows.forEach(l=>SEL.delete(l.id));if(!allSel)ok.forEach(l=>SEL.add(l.id));renderLeads()};
  $("#lbSt").onchange=e=>{const v=e.target.value;if(!v)return;selIn.forEach(l=>setSt(l.id,v));toast(`${selIn.length} ka status: ${stName(v)}`);SEL.clear();renderLeads()};
  $("#lbWa").onclick=()=>{QUEUE={items:selIn.filter(mob),i:0};renderLeads()};
  $("#lbVcf").onclick=()=>{const v=selIn.filter(mob).map(l=>`BEGIN:VCARD\r\nVERSION:3.0\r\nFN:${l.name} (${l.type})\r\nORG:${l.name}\r\nTEL;TYPE=CELL:+91${mob(l)}\r\n${mail(l)?"EMAIL:"+mail(l)+"\r\n":""}END:VCARD`).join("\r\n");
    const u=URL.createObjectURL(new Blob([v],{type:"text/vcard"})),x=document.createElement("a");x.href=u;x.download=`aspire-leads-${today()}.vcf`;document.body.appendChild(x);x.click();x.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);toast("Contacts file download hui. Phone mein kholo, sab number save ho jayenge")};
  $("#lbEm").onclick=()=>{const m=selIn.filter(mail);if(!m.length)return;
    const kinds={};m.forEach(l=>(kinds[emGroup(l)]=kinds[emGroup(l)]||[]).push(l));const parts=[];
    Object.values(kinds).forEach(g=>{for(let i=0;i<g.length;i+=40)parts.push(g.slice(i,i+40))});
    $("#leadMsg").innerHTML=`<div class="card" style="margin-bottom:14px"><div class="card-h"><h2>Bulk Email (${m.length})</h2><button class="btn sm" id="lbEmX">Band karo</button></div>
      <p class="small muted" style="margin:0 0 10px">Har button ek email kholta hai jisme sab pate BCC mein hain (kisi ko dusre ka email nahi dikhega). Aap bas Send dabao. Jis Gmail se login ho, usi se jayega.</p>
      <div class="row" style="gap:8px;flex-wrap:wrap">${parts.map((g,i)=>`<a class="btn solid" data-lem="${i}" href="mailto:?bcc=${encodeURIComponent(g.map(mail).join(","))}&subject=${encodeURIComponent(emSub(g[0]))}&body=${encodeURIComponent(emText(g[0]))}">Email ${i+1} kholo (${g.length} log${sentBefore(g[0])?", follow-up":""}${kindOf(g[0])==="lights"?", lights":""})</a>`).join("")}</div></div>`;
    $("#lbEmX").onclick=()=>{$("#leadMsg").innerHTML=""};
    document.querySelectorAll("[data-lem]").forEach(el=>el.addEventListener("click",()=>{setTimeout(()=>{parts[+el.dataset.lem].forEach(markSent);},300);el.classList.remove("solid");el.textContent+=" ✓";toast("Status: Message bheja")}))};
  if(QUEUE){const x=$("#lqX");if(x)x.onclick=()=>{QUEUE=null;SEL.clear();renderLeads()};
    const step=mark=>{const l=QUEUE.items[QUEUE.i];if(mark)setTimeout(()=>markSent(l),300);QUEUE.i++;setTimeout(renderLeads,mark?400:0)};
    const g=$("#lqGo");if(g)g.onclick=()=>step(true);const s=$("#lqSkip");if(s)s.onclick=()=>step(false)}
}
window.leadsDue=()=>L().filter(due).length;
addEventListener("hashchange",()=>{const m=/leadkey=([A-Za-z0-9_-]{40,50})/.exec(location.hash);if(!m)return;history.replaceState(null,"","#leads");
  if(user){cfg().set({k:m[1],at:Date.now()}).then(()=>toast("Leads ki chaabi save ho gayi")).catch(e=>toast(errText(e)));go("leads")}else{try{sessionStorage.setItem("aspire_leadkey",m[1])}catch(e){}}});
})();
