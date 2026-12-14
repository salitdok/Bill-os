import {CONFIG as C} from "./config.js";
let sb;
try{const m=await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.4/+esm");sb=m.createClient(C.SUPABASE_URL,C.SUPABASE_KEY)}catch(e){window.__showErr&&window.__showErr("โหลด Supabase ไม่ได้: "+(e&&e.message||e));throw e}
const $=s=>document.querySelector(s),app=$("#app"),S={tab:"home",busy:false},R={};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const baht=n=>Number(n||0).toLocaleString("th-TH",{style:"currency",currency:"THB"});
const bkk=()=>new Date(Date.now()+7*36e5).toISOString();
const logs=[],log=(w,e)=>{logs.unshift(bkk().slice(11,19)+" ["+w+"] "+String(e?.message||e).slice(0,300));logs.length=Math.min(logs.length,30)};
const MSG={receipt_locked:"ใบเสร็จถูกล็อกแล้ว",payment_method_required:"เลือกบัญชีที่ใช้ชำระ",expense_type_required:"เลือกประเภทค่าใช้จ่ายทุกรายการ",net_total_required:"กรอกยอดสุทธิตามใบเสร็จ",purchased_at_required:"กรอกวันเวลาที่ซื้อ",no_items:"ต้องมีอย่างน้อย 1 รายการ",item_total_missing:"กรอกราคารวมทุกรายการ",vat_type_required:"ระบุประเภท VAT ของทุกรายการ (ใบเสร็จมี VAT)",total_mismatch:"ยอดรวมไม่ตรงกับยอดสุทธิ",vat_mismatch:"VAT ไม่ตรงกับที่คำนวณ",possible_duplicate:"อาจเป็นใบเสร็จซ้ำ",discount_exceeds_subtotal:"ส่วนลดมากกว่ายอดรวม",budget_exceeded:"งบ AI เดือนนี้เต็มแล้ว",quota_daily_exceeded:"ถึงโควตาสแกนรายวันแล้ว",quota_monthly_exceeded:"ถึงโควตาสแกนรายเดือนแล้ว",receipt_retry_limit:"สแกนใบเสร็จนี้ซ้ำบ่อยเกินไป",ai_consent_required:"ต้องยอมรับการส่งภาพให้ AI ก่อน",output_truncated:"AI ตอบยาวเกินกำหนด (เก็บผลไว้แล้ว ดูรายละเอียดใน Debug)",bad_json:"AI ตอบรูปแบบไม่ถูกต้อง (เก็บผลไว้แล้ว)","Invalid login":"อีเมลหรือรหัสผ่านไม่ถูกต้อง"};
const msg=e=>{const m=e?.message||String(e);return Object.entries(MSG).find(([k])=>m.includes(k))?.[1]||m};
const toast=t=>{const e=$("#toast");e.textContent=t;e.style.display="block";clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display="none",3500)};
const q=async p=>{const{data,error}=await p;if(error)throw error;return data};
async function run(fn){if(S.busy)return;S.busy=true;document.querySelectorAll("button").forEach(b=>b.disabled=true);
 try{await fn()}catch(e){log("ui",e);toast(msg(e))}finally{S.busy=false;document.querySelectorAll("button").forEach(b=>b.disabled=false)}}
const on=(sel,fn)=>{const e=$(sel);if(e)e.onclick=()=>run(fn)};
const opts=(a,k,v,sel)=>a.map(x=>`<option value="${x[k]}"${x[k]===sel?" selected":""}>${esc(x[v])}</option>`).join("");
const ST={draft:"ฉบับร่าง",uploaded:"รอประมวลผล",processing:"กำลังประมวลผล",needs_review:"รอตรวจ",confirmed:"ยืนยันแล้ว",voided:"ยกเลิก",failed:"ล้มเหลว"};

async function boot(){
 const{data:{session}}=await sb.auth.getSession();S.user=session?.user;
 if(!S.user)return login();
 const[t,c,p,pr]=await Promise.all([sb.from("expense_types").select("id,name_th").is("deleted_at",null).order("sort_order"),sb.from("categories").select("id,name").is("deleted_at",null).order("sort_order"),sb.from("payment_methods").select("id,name").is("deleted_at",null).order("sort_order"),sb.from("profiles").select("default_workspace_id").single()]);
 for(const r of[t,c,p,pr])if(r.error){log("boot",r.error);toast(msg(r.error))}
 R.types=t.data||[];R.cats=c.data||[];R.pms=p.data||[];S.ws=pr.data?.default_workspace_id;go(S.tab)}
function login(){app.innerHTML=`<main><h2>Bill OS</h2><form class="card" id="lf"><label>อีเมล<input id="em" type="email" autocomplete="username" required></label><label>รหัสผ่าน<input id="pw" type="password" autocomplete="current-password" required></label><button class="p" style="width:100%">เข้าสู่ระบบ</button></form></main>`;
 $("#lf").onsubmit=e=>{e.preventDefault();run(async()=>{const{error}=await sb.auth.signInWithPassword({email:$("#em").value.trim(),password:$("#pw").value});if(error)throw error;await boot()})}}
function shell(h){app.innerHTML=`<nav><b>Bill OS</b>${[["home","ภาพรวม"],["list","ใบเสร็จ"],["set","ตั้งค่า"]].map(([k,l])=>`<button data-t="${k}" class="${S.tab===k?"on":""}">${l}</button>`).join("")}</nav><main>${h}</main>`;
 document.querySelectorAll("nav [data-t]").forEach(b=>b.onclick=()=>run(()=>go(b.dataset.t)))}
async function go(t){S.tab=t;({home,list,set:settings})[t]()}

async function home(){shell("<p class=mute>กำลังโหลด…</p>");
 const day=bkk().slice(0,10),mo=day.slice(0,7)+"-01";
 const rows=await q(sb.from("v_spend_lines").select("amount_paid,purchase_date").gte("purchase_date",mo));
 const sum=a=>a.reduce((s,x)=>s+Number(x.amount_paid||0),0);
 const{count}=await sb.from("receipts").select("id",{count:"exact",head:true}).in("status",["draft","needs_review"]).is("deleted_at",null);
 shell(`<h2>ภาพรวม</h2><div class="kpi"><div class="card"><div class="mute">วันนี้</div><div class="big">${baht(sum(rows.filter(x=>x.purchase_date===day)))}</div></div><div class="card"><div class="mute">เดือนนี้</div><div class="big">${baht(sum(rows))}</div></div></div><div class="card">ใบเสร็จรอตรวจ/ฉบับร่าง: <b>${count||0}</b><div class="mute">ยอดจ่ายจริง รวม VAT หักส่วนลดแล้ว เฉพาะใบเสร็จที่ยืนยันแล้ว</div></div><div class="bar"><button class="p" id="sc">📷 สแกนใบเสร็จ</button><button class="s" id="nw">+ กรอกเอง</button></div>`);
 on("#nw",()=>form());on("#sc",()=>scan())}

async function list(){const rs=await q(sb.from("receipts").select("id,seller_name_raw,purchased_at,net_total,status").is("deleted_at",null).order("purchased_at",{ascending:false,nullsFirst:true}).limit(50));
 shell(`<h2>ใบเสร็จ</h2><div class="bar"><button class="p" id="sc">📷 สแกนใบเสร็จ</button><button class="s" id="nw">+ กรอกเอง</button></div><div class="card" style="margin-top:12px">${rs.map(r=>`<div class="row" data-id="${r.id}"><div>${esc(r.seller_name_raw||"(ไม่ระบุร้าน)")}<div class="mute">${r.purchased_at?new Date(r.purchased_at).toLocaleString("th-TH",{timeZone:"Asia/Bangkok",dateStyle:"medium",timeStyle:"short"}):"ยังไม่ระบุวันที่"}</div></div><div style="text-align:right">${r.net_total==null?"-":baht(r.net_total)}<div><span class="tag ${r.status==="confirmed"?"ok":""}">${ST[r.status]||r.status}</span></div></div></div>`).join("")||"<p class=mute>ยังไม่มีใบเสร็จ กด “ใบเสร็จใหม่” เพื่อเริ่ม</p>"}</div>`);
 on("#nw",()=>form());on("#sc",()=>scan());document.querySelectorAll(".row").forEach(d=>d.onclick=()=>run(()=>form(d.dataset.id)))}

const VT=[["vat","มี VAT 7%"],["exempt","ไม่มี VAT"],["zero","VAT 0%"],["unknown","รอตรวจสอบ"]];
const itemRow=(i={})=>`<div class="it" data-vc="${esc(i.raw_vat_code)}"><input class="n" placeholder="ชื่อสินค้า" value="${esc(i.raw_name)}"><input class="q" type="number" step="any" placeholder="จำนวน" value="${i.qty??1}"><input class="t" type="number" step="0.01" placeholder="ราคารวม" value="${i.line_total??""}"><select class="v">${VT.map(([k,l])=>`<option value="${k}"${(i.vat_type||"unknown")===k?" selected":""}>${l}</option>`).join("")}</select><select class="e"><option value="">ประเภท</option>${opts(R.types,"id","name_th",i.expense_type_id)}</select><select class="c"><option value="">หมวด</option>${opts(R.cats,"id","name",i.category_id)}</select><button type="button" class="s x">✕</button>${i.raw_vat_code?`<div class="mute vc">รหัส VAT ต้นฉบับ: <b>${esc(i.raw_vat_code)}</b>${(i.vat_type||"unknown")==="unknown"?" · รอตรวจสอบ":""}</div>`:""}</div>`;
const val=()=>{const g=s=>$(s).value;return{at:g("#at")?g("#at")+":00+07:00":null,seller:g("#sl").trim(),no:g("#no").trim(),tax:g("#tx").trim(),pm:g("#pm"),inc:$("#inc").checked,disc:+g("#dc")||0,vat:g("#vt"),net:g("#nt")}};
const rows=()=>[...document.querySelectorAll(".it")].map(d=>{const f=c=>d.querySelector(c);return{raw_vat_code:d.dataset.vc||null,raw_name:f(".n").value.trim(),qty:+f(".q").value||1,line_total:f(".t").value===""?null:+f(".t").value,vat_type:f(".v").value,expense_type_id:f(".e").value||null,category_id:f(".c").value||null}}).filter(x=>x.raw_name);
async function save(id){const v=val(),it=rows();
 const row={workspace_id:S.ws,purchased_at:v.at,seller_name_raw:v.seller||null,receipt_no:v.no||null,tax_invoice_no:v.tax||null,payment_method_id:v.pm||null,prices_include_vat:v.inc,bill_discount:v.disc,vat_amount:v.vat===""?null:+v.vat,net_total:v.net===""?null:+v.net,source:"manual"};
 if(id)await q(sb.from("receipts").update(row).eq("id",id));else id=(await q(sb.from("receipts").insert(row).select("id").single())).id;
 await q(sb.from("receipt_items").delete().eq("receipt_id",id));
 if(it.length)await q(sb.from("receipt_items").insert(it.map((x,i)=>({...x,workspace_id:S.ws,receipt_id:id,line_no:i+1}))));
 return id}
async function doConfirm(id){let a=false,d=false;
 for(let k=0;k<3;k++){try{return await q(sb.rpc("confirm_receipt",{p_receipt_id:id,p_accept_mismatch:a,p_accept_duplicate:d}))}
 catch(e){const m=e.message||"";if(/total_mismatch|vat_mismatch/.test(m)&&!a&&window.confirm(msg(e)+" — ยืนยันต่อไปหรือไม่?"))a=true;else if(/possible_duplicate/.test(m)&&!d&&window.confirm("อาจเป็นใบเสร็จซ้ำ — ยืนยันต่อไปหรือไม่?"))d=true;else throw e}}}
async function form(id){let r={prices_include_vat:true,bill_discount:0,status:"draft"},it=[];
 if(id){r=await q(sb.from("receipts").select("*").eq("id",id).single());it=await q(sb.from("receipt_items").select("*").eq("receipt_id",id).is("deleted_at",null).order("line_no"))}
 if(["confirmed","voided"].includes(r.status))return detail(r,it);if(id&&r.status==="needs_review"&&!r.review_started_at)sb.from("receipts").update({review_started_at:new Date().toISOString()}).eq("id",id).then(()=>{});let vcm="";if(id&&r.source==="scan"){const j=await sb.from("ocr_jobs").select("validation").eq("receipt_id",id).eq("status","succeeded").order("finished_at",{ascending:false}).limit(1);const v=j.data?.[0]?.validation?.vat_check;if(v)vcm="<br>"+({match:"✓ รหัส VAT ตรงกับยอด VAT ท้ายใบเสร็จ",rule_verified:"ใช้กฎรหัส VAT ที่ยืนยันแล้ว (ใบเสร็จไม่มี VAT ท้ายบิลให้เทียบ)",mismatch:`⚠ รหัส VAT ไม่ตรงกับยอดท้ายใบเสร็จ (คำนวณ ${baht(v.computed)} / ใบเสร็จ ${baht(v.printed)}) รายการถูกตั้งเป็นรอตรวจสอบ`,no_printed_vat:"ไม่มี VAT ท้ายใบเสร็จให้เทียบ รายการที่มีรหัสถูกตั้งเป็นรอตรวจสอบ",no_rule:"ไม่รู้จักรหัส VAT ของร้านนี้ รายการถูกตั้งเป็นรอตรวจสอบ"}[v.status]||"")}const lock=false,at=r.purchased_at?new Date(new Date(r.purchased_at).getTime()+7*36e5).toISOString().slice(0,16):bkk().slice(0,16);
 shell(`<h2>${id?"ใบเสร็จ":"ใบเสร็จใหม่"} <span class="tag ${r.status==="confirmed"?"ok":""}">${ST[r.status]}</span></h2><fieldset ${lock?"disabled":""} style="border:0;padding:0;margin:0"><div class="card"><div class="g2"><label>วันเวลาที่ซื้อ (เวลาไทย)<input id="at" type="datetime-local" value="${at}"></label><label>ร้านค้า<input id="sl" value="${esc(r.seller_name_raw)}"></label><label>เลขที่ใบเสร็จ<input id="no" value="${esc(r.receipt_no)}"></label><label>เลขที่ใบกำกับภาษี<input id="tx" value="${esc(r.tax_invoice_no)}"></label><label>บัญชีที่ใช้ชำระ<select id="pm"><option value="">เลือก</option>${opts(R.pms,"id","name",r.payment_method_id)}</select></label><label>ราคาในใบเสร็จ<select id="inc"><option value="1"${r.prices_include_vat?" selected":""}>รวม VAT แล้ว</option><option value="0"${r.prices_include_vat?"":" selected"}>ยังไม่รวม VAT</option></select></label><label>ส่วนลดท้ายบิล (บาท)<input id="dc" type="number" step="0.01" value="${r.bill_discount??0}"></label><label>VAT ตามใบเสร็จ (ถ้ามี)<input id="vt" type="number" step="0.01" value="${r.vat_amount??""}"></label><label>ยอดสุทธิตามใบเสร็จ<input id="nt" type="number" step="0.01" value="${r.net_total??""}"></label></div></div><div class="card"><b>รายการสินค้า</b><div id="its" style="margin-top:8px">${(it.length?it:[{}]).map(itemRow).join("")}</div><button type="button" class="s" id="ad">+ เพิ่มรายการ</button></div></fieldset><div class="card mute" id="rs">${sumHtml(r)}${r.source==="scan"?"<br>AI อ่านให้ ตรวจทุกช่องก่อนยืนยัน":""}${vcm}</div><div class="bar">${lock?"":`<button class="s" id="sv">บันทึกร่าง</button><button class="s" id="ck">ตรวจยอด</button><button class="p" id="cf">ยืนยัน</button>${r.source==="scan"&&r.status==="failed"?`<button class="s" id="rp">ใช้ผลที่เก็บไว้ (ไม่เสียเงิน)</button>`:""}`}${r.status==="confirmed"?`<button class="s" id="ro">เปิดแก้ไข</button>`:""}${id&&r.status!=="voided"?`<button class="d" id="vd">ยกเลิกใบเสร็จ</button>`:""}</div>`);
 $("#inc").onchange=null;const wire=()=>document.querySelectorAll(".x").forEach(b=>b.onclick=()=>b.closest(".it").remove());wire();
 const ad=$("#ad");if(ad)ad.onclick=()=>{$("#its").insertAdjacentHTML("beforeend",itemRow());wire()};
 const sv=async()=>{if(!rows().length)throw new Error("no_items");id=await save(id)};
 const chk=async()=>{const s=await q(sb.rpc("recalculate_receipt",{p_receipt_id:id}));const u=[...document.querySelectorAll(".it .v")].filter(x=>x.value==="unknown").length;$("#rs").innerHTML=`จ่ายจริงรวม <b>${baht(s.paid_total)}</b> · ก่อน VAT ${baht(s.before_vat_total)} · VAT ${baht(s.vat_total)} · VAT คำนวณ ${baht(s.vat_computed)}${$("#vt").value!==""?" / ใบเสร็จ "+baht(+$("#vt").value):""}${Math.abs(s.vat_diff)>.05?" ⚠ VAT ไม่ตรง":""} · ส่วนต่างจากยอดสุทธิ <b>${baht(s.diff)}</b>${Math.abs(s.diff)>.05?" ⚠ ยอดไม่ตรง":""}${u?` · รอตรวจสอบ VAT ${u} รายการ`:""}`};
 $("#its").addEventListener("change",e=>{if(e.target.classList.contains("v"))run(async()=>{await sv();await chk()})});on("#rp",async()=>{const j=await q(sb.from("ocr_jobs").select("id").eq("receipt_id",id).order("created_at",{ascending:false}).limit(1));const x=await sb.functions.invoke("scan-receipt",{body:{job_id:j[0].id,reprocess:true}});if(x.error)throw x.error;if(x.data?.status==="failed")throw new Error(x.data.error);toast("ประมวลผลจากผลที่เก็บไว้แล้ว");await form(id)});on("#sv",async()=>{await sv();toast("บันทึกแล้ว")});
 on("#ck",async()=>{await sv();await chk()});
 on("#cf",async()=>{await sv();await doConfirm(id);toast("ยืนยันแล้ว");await form(id)});
 on("#ro",async()=>{const m=window.prompt("เหตุผลที่เปิดแก้ไข");if(!m)return;await q(sb.rpc("reopen_receipt",{p_receipt_id:id,p_reason:m}));await form(id)});
 on("#vd",async()=>{const m=window.prompt("เหตุผลที่ยกเลิก");if(!m)return;await q(sb.rpc("void_receipt",{p_receipt_id:id,p_reason:m}));toast("ยกเลิกแล้ว");await list()})}

async function settings(){shell(`<h2>ตั้งค่า</h2><div class="card"><b>เพิ่มบัญชีที่ใช้ชำระ</b><label>ชื่อบัญชี<input id="pn"></label><button class="p" id="pa">เพิ่ม</button></div><div class="card"><b>งบ AI</b><div id="aic" class="mute">กำลังโหลด…</div><div class="bar"><button class="s" id="ab">ตั้งงบรายเดือน</button></div></div><div class="card"><b>Debug</b><pre>เวอร์ชัน ${C.VERSION}\nผู้ใช้ ${esc(S.user?.email)}\nWorkspace ${esc(S.ws)}\n\n${esc(logs.join("\n")||"(ยังไม่มี Error)")}</pre><div class="bar"><button class="s" id="tc">ทดสอบการเชื่อมต่อ</button><button class="s" id="cp">คัดลอก Log</button><button class="s" id="mk">ทดสอบ Mock (ไม่เสียเงิน)</button></div></div><button class="d" id="lo">ออกจากระบบ</button>`);
 aiCost().catch(e=>log("ai",e));on("#ab",setBudget);on("#pa",async()=>{const n=$("#pn").value.trim();if(!n)return;await q(sb.from("payment_methods").insert({workspace_id:S.ws,name:n,kind:"bank"}));R.pms=await q(sb.from("payment_methods").select("id,name").is("deleted_at",null).order("sort_order"));toast("เพิ่มแล้ว")});
 on("#tc",async()=>{const{error}=await sb.from("receipts").select("id",{head:true,count:"exact"});if(error)throw error;toast("เชื่อมต่อสำเร็จ")});
 on("#mk",mockTest);on("#cp",async()=>{await navigator.clipboard.writeText(logs.join("\n"));toast("คัดลอกแล้ว")});
 on("#lo",async()=>{await sb.auth.signOut();S.user=null;login()})}

const sumHtml=r=>`จ่ายจริง <b>${baht(r.net_total)}</b> · ก่อน VAT ${baht(r.before_vat_total??r.net_total)} · VAT ${baht(r.vat_total??r.vat_amount??0)}${r.bill_discount>0?" · ส่วนลด "+baht(r.bill_discount):""}`;
function detail(r,it){const ok=r.status==="confirmed";
 shell(`<h2>${esc(r.seller_name_raw||"ใบเสร็จ")} <span class="tag ${ok?"ok":""}">${ST[r.status]}</span></h2><div class="card"><div class="mute">${r.purchased_at?new Date(r.purchased_at).toLocaleString("th-TH",{timeZone:"Asia/Bangkok",dateStyle:"long",timeStyle:"short"}):""}</div><div>เลขที่ ${esc(r.receipt_no||"-")} · ใบกำกับภาษี ${esc(r.tax_invoice_no||"-")}</div>${r.void_reason?`<div class="mute">เหตุผลที่ยกเลิก: ${esc(r.void_reason)}</div>`:""}</div><div class="card">${it.map(i=>`<div class="row" style="cursor:default"><div style="min-width:0;word-break:break-word">${esc(i.raw_name)}<div class="mute">${i.qty} หน่วย · ${i.vat_type==="vat"?"VAT "+(i.vat_rate??"")+"%":i.vat_type==="exempt"?"ไม่มี VAT":i.vat_type==="zero"?"VAT 0%":"รอตรวจสอบ"}${i.raw_vat_code?" · รหัส "+esc(i.raw_vat_code):""}</div></div><div style="text-align:right">${baht(i.net_amount??i.line_total)}</div></div>`).join("")}</div><div class="card">${sumHtml(r)}</div><div class="bar"><button class="s" id="bk">กลับ</button>${ok?`<button class="s" id="ro">เปิดแก้ไข</button>`:""}${r.status!=="voided"?`<button class="d" id="vd">ยกเลิกใบเสร็จ</button>`:""}</div>`);
 on("#bk",list);
 on("#ro",async()=>{const m=window.prompt("เหตุผลที่เปิดแก้ไข");if(!m)return;await q(sb.rpc("reopen_receipt",{p_receipt_id:r.id,p_reason:m}));await form(r.id)});
 on("#vd",async()=>{const m=window.prompt("เหตุผลที่ยกเลิก");if(!m)return;await q(sb.rpc("void_receipt",{p_receipt_id:r.id,p_reason:m}));toast("ยกเลิกแล้ว");await list()})}
async function aiCost(){const s=await q(sb.rpc("get_ai_cost_status",{p_workspace_id:S.ws}));const e=$("#aic");if(e)e.innerHTML=`ใช้แล้ว ${baht(s.spent_thb)} จากงบ ${baht(s.budget_thb)} (${s.pct}%)${s.pct>=100?" — เต็มแล้ว":s.pct>=s.warn_pct?" ⚠ ใกล้เต็ม":""}`;return s}
async function setBudget(){const v=window.prompt("งบ AI ต่อเดือน (บาท)");if(v==null||v===""||isNaN(+v)||+v<0)return;await q(sb.rpc("set_ai_budget",{p_workspace_id:S.ws,p_budget:+v}));await aiCost()}
async function shrink(f){const bm=await createImageBitmap(f,{imageOrientation:"from-image"});const k=Math.min(1,2000/Math.max(bm.width,bm.height)),c=document.createElement("canvas");c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);c.getContext("2d").drawImage(bm,0,0,c.width,c.height);
 const b=await new Promise(r=>c.toBlob(r,"image/jpeg",.85)),h=[...new Uint8Array(await crypto.subtle.digest("SHA-256",await b.arrayBuffer()))].map(x=>x.toString(16).padStart(2,"0")).join("");return{b,h,w:c.width,hh:c.height}}
function scan(){shell(`<h2>สแกนใบเสร็จ</h2><div class="card"><p class="mute">ภาพจะถูกส่งให้ผู้ให้บริการ AI เพื่ออ่านข้อมูล ใบเสร็จยาวให้เลือกหลายภาพเรียงจากบนลงล่าง (สูงสุด 4 ภาพ)</p><label>ถ่ายภาพ<input id="cam" type="file" accept="image/*" capture="environment"></label><label>เลือกจากคลังภาพ<input id="lib" type="file" accept="image/*" multiple></label><div id="sp"></div><div id="aic" class="mute"></div></div><p class="mute">ถ้า AI ใช้ไม่ได้ ใช้ “กรอกเอง” ได้ตามปกติ</p>`);
 aiCost().then(s=>{if(s.pct>=100)$("#sp").textContent="งบ AI เดือนนี้เต็มแล้ว ใช้ “กรอกเอง” หรือเพิ่มงบในตั้งค่า"}).catch(e=>log("ai",e));
 for(const i of["#cam","#lib"])$(i).onchange=e=>{const f=[...e.target.files].slice(0,4);run(()=>doScan(f))}}
async function doScan(fs){if(!fs.length)return;const say=t=>{const e=$("#sp");if(e)e.textContent=t};
 const pr=await q(sb.from("profiles").select("ai_consent_at").single());
 if(!pr.ai_consent_at){if(!window.confirm("ภาพใบเสร็จจะถูกส่งไปยังผู้ให้บริการ AI ภายนอกเพื่ออ่านข้อมูล ยอมรับหรือไม่?"))return;await q(sb.from("profiles").update({ai_consent_at:new Date().toISOString()}).eq("id",S.user.id))}
 say("กำลังย่อภาพ…");const im=[];for(const f of fs)im.push(await shrink(f));
 const dup=await q(sb.from("receipt_images").select("receipt_id").in("sha256",im.map(x=>x.h)).limit(1));
 if(dup.length&&!window.confirm("พบภาพนี้เคยอัปโหลดแล้ว สแกนซ้ำหรือไม่?"))return;
 const rid=(await q(sb.from("receipts").insert({workspace_id:S.ws,status:"draft",source:"scan"}).select("id").single())).id;
 say("กำลังอัปโหลด…");
 for(const[i,x]of im.entries()){const p=`${S.ws}/${rid}/${crypto.randomUUID()}.jpg`,u=await sb.storage.from("receipts").upload(p,x.b,{contentType:"image/jpeg"});if(u.error)throw u.error;
  await q(sb.from("receipt_images").insert({workspace_id:S.ws,receipt_id:rid,page_no:i+1,kind:"compressed",storage_path:p,sha256:x.h,mime_type:"image/jpeg",byte_size:x.b.size,width:x.w,height:x.hh}))}
 say("AI กำลังอ่าน (ไม่เกิน 2 นาที)…");
 const j=await q(sb.rpc("request_ocr_job",{p_receipt_id:rid,p_force:false,p_prompt_version:"v1"}));
 if(!j.reused){const r=await sb.functions.invoke("scan-receipt",{body:{job_id:j.job_id}});if(r.error)log("scan",r.error);let done=false;
  for(let k=0;k<40&&!done;k++){const s=await q(sb.from("ocr_jobs").select("status,error_code,last_error").eq("id",j.job_id).single());
   if(s.status==="succeeded")done=true;else if(s.status==="failed"||s.status==="cancelled")throw new Error("AI อ่านไม่สำเร็จ ["+(s.error_code||"")+"] "+(s.last_error||""));else await new Promise(z=>setTimeout(z,3000))}
  if(!done)throw new Error("AI ยังไม่เสร็จภายใน 2 นาที ลองเปิดใบเสร็จนี้อีกครั้งภายหลัง")}
 toast("AI อ่านเสร็จแล้ว ตรวจสอบก่อนยืนยัน");await form(rid)}

async function mockTest(){const sc=(window.prompt("ฉากทดสอบ: ok / prose / bad_json / truncated","ok")||"").trim();if(!sc)return;
 const rid=(await q(sb.from("receipts").insert({workspace_id:S.ws,status:"draft",source:"scan",notes:"MOCK TEST"}).select("id").single())).id;
 const h=[...crypto.getRandomValues(new Uint8Array(32))].map(x=>x.toString(16).padStart(2,"0")).join("");
 await q(sb.from("receipt_images").insert({workspace_id:S.ws,receipt_id:rid,page_no:1,kind:"compressed",storage_path:`${S.ws}/${rid}/mock.jpg`,sha256:h,mime_type:"image/jpeg"}));
 const j=await q(sb.rpc("request_ocr_job",{p_receipt_id:rid,p_force:true,p_prompt_version:"mock"}));
 await sb.functions.invoke("scan-receipt",{body:{job_id:j.job_id,provider:"mock",model:"mock",mock:sc}});
 const s=await q(sb.from("ocr_jobs").select("status,error_code,last_error,cost_thb").eq("id",j.job_id).single());
 const it=await q(sb.from("receipt_items").select("raw_vat_code,vat_type").eq("receipt_id",rid).order("line_no"));
 log("mock",`${sc}: ${s.status} ${s.error_code||""} ${s.last_error||""} cost=${s.cost_thb||0} items=${it.map(i=>i.raw_vat_code+">"+i.vat_type).join(",")}`);
 await q(sb.rpc("void_receipt",{p_receipt_id:rid,p_reason:"mock test"}));toast("Mock: "+s.status);await settings()}
window.addEventListener("error",e=>log("js",e.message));window.addEventListener("unhandledrejection",e=>log("promise",e.reason));
boot().catch(e=>{log("boot",e);app.innerHTML=`<main><h2>เปิดแอปไม่ได้</h2><pre>${esc(msg(e))}</pre></main>`});
