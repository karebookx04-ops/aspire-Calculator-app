/* Leads screen (admin panel). Lead list comes from leads-data.js (public business contacts).
   Status, notes, follow-up dates and order value are private: Firestore users/{uid}/store_leads/{leadId}. */
(function(){
const L=()=>window.ASPIRE_LEADS||[];
const LST=[["new","Naya"],["msg","Message bheja"],["call","Baat hui"],["rate","Rate bheja"],["sample","Sample diya"],["order","Order mila"],["later","Baad mein"],["no","Nahi"]];
const LNEXT={msg:2,rate:2,sample:3,later:7,call:2};
const LCOL={new:"tag-ok",msg:"s-confirmed",call:"s-confirmed",rate:"tag-low",sample:"tag-low",order:"s-delivered",later:"",no:"tag-out"};
const KIND={"AC Service":"service","AC Rental":"service","AC Dealer":"shop","Electronics Store":"shop","Electrical Shop":"shop"};
const SIGN="Aspire Enterprises, New Delhi. Phone/WhatsApp: 9990602827";
const DEF={
 wa:"Namaste, main Aspire Enterprises (Delhi) se hu. Hum split AC cover (indoor + outdoor) aur washing machine cover banwate hain, factory rate par. {line} Kya main aapko photo aur rate list bhej du? - "+SIGN,
 sub:"AC covers at factory rate - Aspire Enterprises, Delhi",
 em:"Hello,\n\nWe are Aspire Enterprises, New Delhi (GST registered). We supply split AC covers (indoor and outdoor) and washing machine covers directly from the factory.\n\n{line}\n\nMay we send you photos and our rate list?\n\nRegards,\n"+SIGN};
const WAL={service:"Aap AC service ke saath apne customer ko cover de sakte hain, achha margin milega.",shop:"Aapki dukaan par AC ke saath cover achha bikta hai, hum wholesale rate par dete hain.",stay:"Sardi mein AC band rehte hain, cover se dhool aur nami se bachav hota hai. Bulk order par special rate."};
const EML={service:"You can offer these covers to your customers along with AC installation and service, at a good margin.",shop:"These covers sell well alongside air conditioners, and we supply at wholesale rates.",stay:"Covers protect your AC units from dust and moisture during the off season. We offer special rates on bulk orders."};
let ST={},F={type:"all",city:"all",st:"all",q:""},SEL=new Set(),QUEUE=null,started=false,showMsg=false;
const tpl=k=>{try{return (JSON.parse(localStorage.getItem("aspire_lead_tpl")||"{}")[k])||DEF[k]}catch(e){return DEF[k]}};
const kindOf=l=>KIND[l.type]||"stay";
const waText=l=>tpl("wa").replace("{line}",WAL[kindOf(l)]);
const emText=l=>tpl("em").replace("{line}",EML[kindOf(l)]);
const mob=l=>{for(const p of String(l.phone||"").split(",")){let d=p.replace(/\D/g,"");if(d.length===12&&d.startsWith("91"))d=d.slice(2);if(d.length===10&&"6789".includes(d[0]))return d}return ""};
const mail=l=>/^[^\s@()]+@[^\s@()]+\.[^\s@()]+$/.test(String(l.email||"").trim())?l.email.trim():"";
const today=()=>{const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const addDays=n=>{const d=new Date();d.setDate(d.getDate()+n);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const stOf=l=>(ST[l.id]&&ST[l.id].st)||"new";
const stName=k=>(LST.find(s=>s[0]===k)||[0,k])[1];
const due=l=>{const s=ST[l.id];return !!(s&&s.next&&s.next<=today()&&!["order","no"].includes(s.st))};
const col=()=>db.collection("users").doc(user.uid).collection("store_leads");
function save(id,patch){ST[id]={...(ST[id]||{}),...patch,at:Date.now()};return col().doc(id).set(ST[id],{merge:true}).catch(e=>toast(errText(e)))}
function setSt(id,st){const p={st};if(LNEXT[st])p.next=addDays(LNEXT[st]);if(st==="order"||st==="no")p.next="";return save(id,p)}
window.leadsStart=function(){
  if(started||!user)return;started=true;
  unsub.push(col().onSnapshot(s=>{ST={};s.docs.forEach(d=>ST[d.id]=d.data());if(PAGE==="leads")renderLeads();drawNav()},e=>{started=false;const el=$("#leadMsg");if(el)el.innerHTML=`<div class="msg bad">${esc(errText(e))}</div>`}));
  unsub.push(()=>{started=false;ST={};SEL.clear()});
};
function list(){const q=F.q.trim().toLowerCase();
  return L().filter(l=>(F.type==="all"||l.type===F.type)&&(F.city==="all"||l.city===F.city)
    &&(F.st==="all"||(F.st==="due"?due(l):F.st==="fresh"?l.added===latest():stOf(l)===F.st))
    &&(!q||[l.name,l.phone,l.email,l.addr,l.city,l.type].join(" ").toLowerCase().includes(q)))
   .sort((a,b)=>(due(b)-due(a))||(a.pr-b.pr)||(b.added>a.added?1:b.added<a.added?-1:0)||a.name.localeCompare(b.name))}
const latest=()=>L().reduce((m,l)=>l.added>m?l.added:m,"");
window.renderLeads=function(){
  leadsStart();
  const all=L(),rows=list(),types=[...new Set(all.map(l=>l.type))],cities=[...new Set(all.map(l=>l.city))].sort();
  const cnt=k=>all.filter(l=>stOf(l)===k).length,ordAmt=all.reduce((x,l)=>x+(stOf(l)==="order"?Number(ST[l.id].amt)||0:0),0);
  const selIn=rows.filter(l=>SEL.has(l.id)),nWa=selIn.filter(mob).length,nEm=selIn.filter(mail).length;
  const kpi=(f,l,b,d)=>`<button class="kpi lk ${F.st===f?"on":""}" data-lf="${f}"><span class="l">${l}</span><b>${b}</b>${d?`<span class="d">${d}</span>`:""}</button>`;
  $("#leads").innerHTML=`<div class="phead"><div><h1>Leads</h1><p>Delhi NCR ke buyers ki list. Roz naye naam judte hain. Chuno aur ek saath WhatsApp ya email bhejo.</p></div>
    <div class="row" style="gap:8px"><button class="btn" id="lMsgBtn">Message badlo</button><button class="btn" id="lXls">${svg("dl")}Excel download</button></div></div>
  <div id="leadMsg"></div>
  <div class="kpis lkpis">${kpi("all","Kul leads",all.length)}${kpi("fresh","Naye aaye",all.filter(l=>l.added===latest()).length,latest())}${kpi("due","Aaj follow-up",all.filter(due).length)}${kpi("rate","Rate bheja",cnt("rate"))}${kpi("order","Order mile",cnt("order"),ordAmt?rs(ordAmt):"")}</div>
  ${showMsg?`<div class="card" style="margin-bottom:14px"><div class="card-h"><h2>Message badlo</h2><button class="btn sm" id="lTplReset">Purana wapas</button></div>
    <p class="small muted" style="margin:0 0 8px">{line} ki jagah buyer ke type ke hisaab se ek line apne aap aati hai. Is computer/phone par save rehta hai.</p>
    <label class="small"><b>WhatsApp message</b></label><textarea id="lTwa" rows="4" style="width:100%;margin:4px 0 10px">${esc(tpl("wa"))}</textarea>
    <label class="small"><b>Email subject</b></label><input id="lTsub" style="width:100%;margin:4px 0 10px" value="${esc(tpl("sub"))}">
    <label class="small"><b>Email</b></label><textarea id="lTem" rows="7" style="width:100%;margin:4px 0 10px">${esc(tpl("em"))}</textarea>
    <button class="btn solid" id="lTplSave">Save</button></div>`:""}
  <div class="card">
    <div class="chips" style="margin-bottom:10px"><button class="chip ${F.type==="all"?"on":""}" data-lt="all">Sab</button>${types.map(t=>`<button class="chip ${F.type===t?"on":""}" data-lt="${esc(t)}">${esc(t)}</button>`).join("")}</div>
    <div class="toolbar"><input type="search" id="lq" placeholder="Naam, mobile, email ya jagah" value="${esc(F.q)}">
      <select id="lcity"><option value="all">Sab sheher</option>${cities.map(c=>`<option ${F.city===c?"selected":""}>${esc(c)}</option>`).join("")}</select>
      <select id="lst"><option value="all">Sab status</option><option value="due" ${F.st==="due"?"selected":""}>Aaj follow-up</option><option value="fresh" ${F.st==="fresh"?"selected":""}>Naye aaye</option>${LST.map(([k,n])=>`<option value="${k}" ${F.st===k?"selected":""}>${n}</option>`).join("")}</select></div>
    <div class="lbulk on"><button class="btn sm dark" id="lAllBtn">${rows.length&&selIn.length===rows.length?"Sab hatao":`Sab chuno (${rows.length})`}</button><b>${selIn.length} chune</b>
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
        ${e?`<a class="btn sm" href="mailto:${esc(e)}?subject=${encodeURIComponent(tpl("sub"))}&body=${encodeURIComponent(emText(l))}" data-lact="msg" data-id="${l.id}">Email</a>`:""}</div></td>
      <td data-l="Status"><select class="lsel ${LCOL[st]||""}" data-lst="${l.id}">${LST.map(([k,n])=>`<option value="${k}" ${st===k?"selected":""}>${n}</option>`).join("")}</select>${st==="order"?`<input class="lamt" type="number" min="0" data-la="${l.id}" placeholder="₹ order" value="${esc(s.amt||"")}">`:""}</td>
      <td data-l="Agli tareekh"><input type="date" class="ldate" data-ld="${l.id}" value="${esc(s.next||"")}">${due(l)?`<div class="small" style="color:var(--bad,#D92D20);font-weight:700">Aaj karo</div>`:""}</td>
</tr>`}).join("")}
    </tbody></table></div>`:`<div class="empty">${all.length?"Is chhaant mein koi naam nahi.":"Abhi list khaali hai. Roz subah naye naam judenge."}</div>`}
  </div>
  ${QUEUE?queueHTML():""}`;
  bind(rows,selIn);
};
function queueHTML(){const q=QUEUE,l=q.items[q.i];
  if(!l)return `<div class="lq"><div class="lqb"><h2>Ho gaya</h2><p>${q.items.length} logon ka WhatsApp khola gaya. Sabka status "Message bheja" ho gaya, follow-up 2 din baad yaad dilayenge.</p><button class="btn solid" id="lqX">Band karo</button></div></div>`;
  return `<div class="lq"><div class="lqb"><div class="small muted">${q.i+1} / ${q.items.length}</div><h2>${esc(l.name)}</h2><p class="muted">${esc(l.type)} · ${esc(l.city)} · ${esc(l.phone)}</p>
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
  on("[data-lact]","click",e=>{const el=e.currentTarget,id=el.dataset.id,cur=(ST[id]&&ST[id].st)||"new";
    if(cur==="new"){setSt(id,el.dataset.lact==="call"?"call":"msg");setTimeout(renderLeads,50)}});
  $("#lMsgBtn").onclick=()=>{showMsg=!showMsg;renderLeads()};
  if(showMsg){$("#lTplSave").onclick=()=>{localStorage.setItem("aspire_lead_tpl",JSON.stringify({wa:$("#lTwa").value,sub:$("#lTsub").value,em:$("#lTem").value}));showMsg=false;toast("Message save hua");renderLeads()};
    $("#lTplReset").onclick=()=>{localStorage.removeItem("aspire_lead_tpl");toast("Purana message wapas");renderLeads()}}
  $("#lXls").onclick=()=>{downloadCSV(`aspire-leads-${today()}.csv`,[["Naam","Type","Sheher","Address","Phone","Email","Website","Status","Agli tareekh","Note","Order Rs","List mein aaya"],...list().map(l=>{const s=ST[l.id]||{};return [l.name,l.type,l.city,l.addr,l.phone,l.email,l.web,stName(stOf(l)),s.next||"",s.note||"",s.amt||"",l.added]})]);toast("Leads list download hui")};
  $("#lAllBtn").onclick=()=>{const allSel=rows.length&&selIn.length===rows.length;rows.forEach(l=>allSel?SEL.delete(l.id):SEL.add(l.id));renderLeads()};
  $("#lbSt").onchange=e=>{const v=e.target.value;if(!v)return;selIn.forEach(l=>setSt(l.id,v));toast(`${selIn.length} ka status: ${stName(v)}`);SEL.clear();renderLeads()};
  $("#lbWa").onclick=()=>{QUEUE={items:selIn.filter(mob),i:0};renderLeads()};
  $("#lbVcf").onclick=()=>{const v=selIn.filter(mob).map(l=>`BEGIN:VCARD\r\nVERSION:3.0\r\nFN:${l.name} (${l.type})\r\nORG:${l.name}\r\nTEL;TYPE=CELL:+91${mob(l)}\r\n${mail(l)?"EMAIL:"+mail(l)+"\r\n":""}END:VCARD`).join("\r\n");
    const u=URL.createObjectURL(new Blob([v],{type:"text/vcard"})),x=document.createElement("a");x.href=u;x.download=`aspire-leads-${today()}.vcf`;document.body.appendChild(x);x.click();x.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);toast("Contacts file download hui. Phone mein kholo, sab number save ho jayenge")};
  $("#lbEm").onclick=()=>{const m=selIn.filter(mail);if(!m.length)return;
    const kinds={};m.forEach(l=>(kinds[kindOf(l)]=kinds[kindOf(l)]||[]).push(l));const parts=[];
    Object.values(kinds).forEach(g=>{for(let i=0;i<g.length;i+=40)parts.push(g.slice(i,i+40))});
    $("#leadMsg").innerHTML=`<div class="card" style="margin-bottom:14px"><div class="card-h"><h2>Bulk Email (${m.length})</h2><button class="btn sm" id="lbEmX">Band karo</button></div>
      <p class="small muted" style="margin:0 0 10px">Har button ek email kholta hai jisme sab pate BCC mein hain (kisi ko dusre ka email nahi dikhega). Aap bas Send dabao. Jis Gmail se login ho, usi se jayega.</p>
      <div class="row" style="gap:8px;flex-wrap:wrap">${parts.map((g,i)=>`<a class="btn solid" data-lem="${i}" href="mailto:?bcc=${encodeURIComponent(g.map(mail).join(","))}&subject=${encodeURIComponent(tpl("sub"))}&body=${encodeURIComponent(emText(g[0]))}">Email ${i+1} kholo (${g.length} log)</a>`).join("")}</div></div>`;
    $("#lbEmX").onclick=()=>{$("#leadMsg").innerHTML=""};
    document.querySelectorAll("[data-lem]").forEach(el=>el.addEventListener("click",()=>{parts[+el.dataset.lem].forEach(l=>{if(["new","later"].includes(stOf(l)))setSt(l.id,"msg")});el.classList.remove("solid");el.textContent+=" ✓";toast("Status: Message bheja")}))};
  if(QUEUE){const x=$("#lqX");if(x)x.onclick=()=>{QUEUE=null;SEL.clear();renderLeads()};
    const step=mark=>{const l=QUEUE.items[QUEUE.i];if(mark&&["new","later"].includes(stOf(l)))setSt(l.id,"msg");QUEUE.i++;setTimeout(renderLeads,mark?400:0)};
    const g=$("#lqGo");if(g)g.onclick=()=>step(true);const s=$("#lqSkip");if(s)s.onclick=()=>step(false)}
}
window.leadsDue=()=>L().filter(due).length;
})();
