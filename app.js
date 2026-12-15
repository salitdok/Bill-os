import {CONFIG as C} from "./config.js?v=0.7.0";
if(window.__V&&window.__V!==C.VERSION&&window.__showErr)window.__showErr("เวอร์ชันไฟล์ไม่ตรงกัน: index "+window.__V+" / app "+C.VERSION+" — รีเฟรชหน้า หรือล้างแคชเว็บไซต์ แล้วลองใหม่");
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
 R.types=t.data||[];R.cats=c.data||[];R.pms=p.data||[];S.ws=pr.data?.default_workspace_id;const st=history.state;if(st&&V[st.v]){if(st.v==="home"&&st.d)S.d={...st.d};await render(st);requestAnimationFrame(()=>window.scrollTo(0,st.y||0))}else{try{history.replaceState({v:"home"},"")}catch(e){}await render({v:"home"})}}
function login(){app.innerHTML=`<main><h2>Bill OS</h2><form class="card" id="lf"><label>อีเมล<input id="em" type="email" autocomplete="username" required></label><label>รหัสผ่าน<input id="pw" type="password" autocomplete="current-password" required></label><button class="p" style="width:100%">เข้าสู่ระบบ</button></form></main>`;
 $("#lf").onsubmit=e=>{e.preventDefault();run(async()=>{const{error}=await sb.auth.signInWithPassword({email:$("#em").value.trim(),password:$("#pw").value});if(error)throw error;await boot()})}}
let TOK=0;
function shell(h){TOK++;closeSheet();app.innerHTML=`<nav><b>Bill OS</b>${[["home","ภาพรวม"],["list","ใบเสร็จ"],["set","ตั้งค่า"]].map(([k,l])=>`<button data-t="${k}" class="${S.tab===k?"on":""}">${l}</button>`).join("")}</nav><main>${h}</main>`;
 document.querySelectorAll("nav [data-t]").forEach(b=>b.onclick=()=>run(()=>go(b.dataset.t)))}
/* ---- v0.7.0 navigation (History API): back button restores period + scroll ---- */
try{history.scrollRestoration="manual"}catch(e){}
function snap(){try{const s={...(history.state||{v:S.tab}),y:window.scrollY};if(s.v==="home"&&S.d)s.d={...S.d};history.replaceState(s,"")}catch(e){log("snap",e)}}
const dOf=t=>t==="home"&&S.d?{...S.d}:undefined;
async function go(t){S.tab=t;snap();if(history.state&&history.state.v===t)history.replaceState({v:t,d:dOf(t)},"");else history.pushState({v:t,d:dOf(t)},"");await render({v:t})}
async function push(d){snap();history.pushState(d,"");await render(d)}
const back=async()=>{if(history.length>1)history.back();else await go("home")};
const V={home:()=>home(),list:()=>list(),set:()=>settings(),rl:d=>recList(d),cat:d=>catView(d),recon:d=>reconView(d),rcpt:d=>form(d.id)};
async function render(d){if(!V[d.v])d={v:"home"};S.v=d;if(["home","list","set"].includes(d.v))S.tab=d.v;
 try{await V[d.v](d)}catch(e){log("view",e);errView(e,()=>render(d))}}
function errView(e,retry){shell(`<h2>เปิดหน้านี้ไม่ได้</h2><div class="card"><pre>${esc(msg(e))}</pre><div class="bar"><button class="p" id="rt">ลองใหม่</button><button class="s" id="eb">กลับ</button></div></div>`);$("#rt").onclick=()=>run(retry);$("#eb").onclick=()=>run(back)}
addEventListener("popstate",ev=>{if(!S.user)return;const st=ev.state&&V[ev.state.v]?ev.state:{v:"home"};if(st.v==="home"&&st.d)S.d={...st.d};
 render(st).then(()=>requestAnimationFrame(()=>window.scrollTo(0,st.y||0)))});

const today=()=>bkk().slice(0,10),pad=n=>String(n).padStart(2,"0");
const addD=(d,n)=>{const x=new Date(d+"T00:00:00Z");x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
const bk=ts=>new Date(new Date(ts).getTime()+7*36e5).toISOString();
const th=d=>{const[y,m,dd]=d.split("-");return `${+dd}/${+m}/${+y+543}`};
const MN=["ม.ค.","ก.พ.","มี.ค.","เม.ย.","พ.ค.","มิ.ย.","ก.ค.","ส.ค.","ก.ย.","ต.ค.","พ.ย.","ธ.ค."];
const mEnd=(y,m)=>addD(`${m===12?y+1:y}-${pad(m===12?1:m+1)}-01`,-1);
function rng(d,t=today()){const[y,m]=t.split("-").map(Number);
 switch(d.p){case"today":return[t,t];case"yesterday":return[addD(t,-1),addD(t,-1)];
 case"week":{const w=(new Date(t+"T00:00:00Z").getUTCDay()+6)%7;return[addD(t,-w),addD(t,6-w)]}
 case"month":return[`${y}-${pad(m)}-01`,mEnd(y,m)];
 case"lastmonth":{const yy=m===1?y-1:y,mm=m===1?12:m-1;return[`${yy}-${pad(mm)}-01`,mEnd(yy,mm)]}
 case"year":return[`${y}-01-01`,`${y}-12-31`];
 case"ym":return[`${d.y}-${pad(d.m)}-01`,mEnd(d.y,d.m)];
 case"custom":return[d.f<=d.t?d.f:d.t,d.f<=d.t?d.t:d.f];default:return[null,null]}}
const cents=x=>Math.round(Number(x||0)*100);
const sumC=(a,f)=>a.reduce((s,x)=>s+cents(f(x)),0)/100;
const uniq=(a,k)=>{const m=new Map();for(const x of a){const i=k(x);if(!m.has(i))m.set(i,x)}return[...m.values()]};
/* Stable ordering for pagination: purchased_at + id (receipts), item_id + split_id (lines). Rows are de-duplicated client side. */
async function rcv(f,t,sel){if(!/\bid\b/.test(sel))sel+=",id";if(!/\bnotes\b/.test(sel))sel+=",notes";let a=[],i=0;for(;;){let y=sb.from("receipts").select(sel).eq("status","confirmed").is("deleted_at",null).order("purchased_at").order("id");
 if(f)y=y.gte("purchased_at",f+"T00:00:00+07:00");if(t)y=y.lt("purchased_at",addD(t,1)+"T00:00:00+07:00");
 const r=await q(y.range(i,i+999));a=a.concat(r);if(r.length<1000)break;i+=1000}
 const raw=a.filter(x=>x.notes!=="MOCK TEST"),u=uniq(raw,x=>x.id);if(u.length!==raw.length)log("dup","receipt rows de-duplicated: "+(raw.length-u.length));return u}
async function lns(f,t){let a=[],i=0;for(;;){let y=sb.from("v_spend_lines").select("receipt_id,item_id,split_id,purchase_date,category_id,amount_paid").order("item_id").order("split_id",{nullsFirst:true});
 if(f)y=y.gte("purchase_date",f);if(t)y=y.lte("purchase_date",t);const r=await q(y.range(i,i+999));a=a.concat(r);if(r.length<1000)break;i+=1000}
 const u=uniq(a,x=>x.item_id+"|"+(x.split_id??""));if(u.length!==a.length)log("dup","spend lines de-duplicated: "+(a.length-u.length));return u}
async function fetchIn(tb,cols,ids){const ch=[];for(let i=0;i<ids.length;i+=80)ch.push(ids.slice(i,i+80));return(await Promise.all(ch.map(c=>q(sb.from(tb).select(cols).in("id",c))))).flat()}
const sel=(o,v)=>o.map(([k,l])=>`<option value="${k}"${String(k)===String(v)?" selected":""}>${l}</option>`).join("");
const PR=[["today","วันนี้"],["yesterday","เมื่อวาน"],["week","สัปดาห์นี้"],["month","เดือนนี้"],["lastmonth","เดือนที่แล้ว"],["year","ปีนี้"],["ym","เลือกเดือนและปี"],["custom","กำหนดช่วงเอง"],["all","ทั้งหมด"]];
const sum=(a,k)=>a.reduce((s,x)=>s+Number(x[k]||0),0);
const grp=(a,key,val)=>{const m=new Map();a.forEach(x=>{const k=key(x);m.set(k,(m.get(k)||0)+cents(val(x)))});return[...m].map(([k,v])=>[k,v/100]).sort((p,r)=>r[1]-p[1]||String(p[0]).localeCompare(String(r[0])))};
const cntBy=(a,key)=>{const m=new Map();a.forEach(x=>{const k=key(x);m.set(k,(m.get(k)||0)+1)});return m};
const tapW=A=>document.querySelectorAll("[data-a]").forEach(e=>{const fn=()=>run(()=>push(A[+e.dataset.a]));e.onclick=fn;e.onkeydown=ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();fn()}}});
const rowW=()=>document.querySelectorAll("[data-rid]").forEach(e=>{const fn=()=>run(()=>push({v:"rcpt",id:e.dataset.rid}));e.onclick=fn;e.onkeydown=ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();fn()}}});
const tbars=(items,tot,A)=>items.map(([label,v,desc])=>{const i=A.push(desc)-1;return `<div class="tap li" role="button" tabindex="0" data-a="${i}"><div class="lr"><span class="ll">${esc(label)}</span><b>${baht(v)}</b><span class="chev">›</span></div><div class="bb"><i style="width:${tot>0?Math.max(0,Math.min(100,Math.round(v/tot*100))):0}%"></i></div></div>`}).join("")||"<p class=mute>ไม่มีข้อมูล</p>";
const WD=["อาทิตย์","จันทร์","อังคาร","พุธ","พฤหัสบดี","ศุกร์","เสาร์"];
const skel=()=>`<div class="card"><div class="sk" style="width:55%"></div><div class="sk"></div><div class="sk" style="width:80%"></div></div><div class="card"><div class="sk" style="width:40%"></div><div class="sk"></div><div class="sk" style="width:70%"></div></div>`;
const hdr=(t,sub)=>`<div class="top"><button class="s" id="bkd">‹ กลับ</button></div><h2>${esc(t)}</h2>${sub?`<div class="mute" style="margin:-6px 0 12px">${sub}</div>`:""}`;
const wireBack=()=>{const b=$("#bkd");if(b)b.onclick=()=>run(back)};
const perTx=d=>d.f?th(d.f)+" – "+th(d.t):"ทุกช่วงเวลา";
function closeSheet(){const e=$("#sheet");if(e)e.remove();document.querySelectorAll(".cb.sel").forEach(x=>x.classList.remove("sel"))}
function sheet(html,wire){closeSheet();const el=document.createElement("div");el.id="sheet";el.className="sh";el.innerHTML=`<div class="shb"></div><div class="shp" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;document.body.appendChild(el);requestAnimationFrame(()=>el.classList.add("open"));el.querySelector(".shb").onclick=closeSheet;if(wire)wire(el)}
addEventListener("keydown",e=>{if(e.key==="Escape")closeSheet()});
function chart(m,keys,lab){const n=keys.length;if(!n)return"";const mx=Math.max(1,...keys.map(k=>m[k]||0)),lw=keys[0].length===10?34:62,st=Math.max(1,Math.ceil(lw/Math.max(22,320/n)));
 return `<div class="ch"><div class="chi" style="min-width:${n*22+28}px">${keys.map((k,i)=>{const v=m[k]||0;return `<div class="cb" role="button" tabindex="0" data-k="${k}" aria-label="${esc(lab(k))} ${baht(v)}"><div class="cc"><i class="${v>0?"":"z"}" style="height:${v>0?Math.max(2,Math.round(v/mx*100))+"%":"2px"}"></i></div><span class="cl">${i%st===0?"<span>"+esc(lab(k))+"</span>":""}</span></div>`}).join("")}</div></div>`}
/* receipts whose item lines (v_spend_lines) do not add up to the receipt total. Never auto-corrected. */
function recon(rs,ls){const L={};ls.forEach(x=>{L[x.receipt_id]=(L[x.receipt_id]||0)+cents(x.amount_paid)});const out=[],seen=new Set();
 rs.forEach(r=>{seen.add(r.id);const n=cents(r.net_total),l=L[r.id]||0;if(n!==l)out.push({id:r.id,net:n/100,lines:l/100,diff:(l-n)/100,r})});
 Object.keys(L).forEach(id=>{if(!seen.has(id)&&L[id]!==0)out.push({id,net:0,lines:L[id]/100,diff:L[id]/100,r:null,orphan:true})});return out.sort((a,b)=>Math.abs(b.diff)-Math.abs(a.diff)||String(a.id).localeCompare(b.id))}
const loadH=t=>`<h2>${esc(t)}</h2>${skel()}`;
async function home(){const d=S.d||(S.d={p:"month",m:+today().slice(5,7),y:+today().slice(0,4),f:today(),t:today()});
 const[f,t]=rng(d);shell(loadH("ภาพรวมรายจ่าย"));const my=TOK;let rs,ls;
 try{[rs,ls]=await Promise.all([rcv(f,t,"id,purchased_at,net_total,before_vat_total,vat_total,bill_discount,seller_name_raw,payment_method_id,receipt_no,notes"),lns(f,t)])}catch(e){log("home",e);return errView(e,home)}
 if(my!==TOK)return;
 const tot=sumC(rs,x=>x.net_total),vat=sumC(rs,x=>x.vat_total),bef=sumC(rs,x=>x.before_vat_total??(Number(x.net_total||0)-Number(x.vat_total||0))),nr=new Set(rs.map(x=>x.id)).size;
 const cn=Object.fromEntries(R.cats.map(c=>[c.id,c.name])),pn=Object.fromEntries(R.pms.map(p=>[p.id,p.name]));
 const bycat=grp(ls,x=>x.category_id||"",x=>x.amount_paid),catSum=sumC(ls,x=>x.amount_paid);
 const pmc=cntBy(rs,x=>x.payment_method_id||""),stk=x=>(x.seller_name_raw||"ไม่ระบุร้าน").trim(),stc=cntBy(rs,stk);
 const bypm=grp(rs,x=>x.payment_method_id||"",x=>x.net_total),bystore=grp(rs,stk,x=>x.net_total).slice(0,10);
 const A=[],ai=x=>A.push(x)-1;
 const ds=rs.map(x=>bk(x.purchased_at).slice(0,10)),lo=f||ds[0],hi=t||ds[ds.length-1];let keys=[],m={},kc={},lab=k=>k,kind="d";
 if(lo&&hi){const dly=(new Date(hi)-new Date(lo))/864e5<62;
  if(dly){for(let k=lo;k<=hi;k=addD(k,1))keys.push(k);lab=k=>+k.slice(8)+"/"+ +k.slice(5,7)}
  else{kind="m";let y=+lo.slice(0,4),mo=+lo.slice(5,7);while(`${y}-${pad(mo)}`<=hi.slice(0,7)){keys.push(`${y}-${pad(mo)}`);mo===12?(y++,mo=1):mo++}lab=k=>MN[+k.slice(5,7)-1]+" "+(+k.slice(0,4)+543)}
  rs.forEach((x,i)=>{const k=dly?ds[i]:ds[i].slice(0,7);m[k]=(m[k]||0)+cents(x.net_total);kc[k]=(kc[k]||0)+1});keys.forEach(k=>m[k]=(m[k]||0)/100)}
 const SH={};keys.forEach(k=>{const n=kc[k]||0,v=m[k]||0;let title,desc;
  if(kind==="d"){title=`วัน${WD[new Date(k+"T00:00:00Z").getUTCDay()]}ที่ ${th(k)}`;desc={v:"rl",title:"ใบเสร็จวันที่ "+th(k),f:k,t:k,exp:{n,t:v}}}
  else{const ms=k+"-01",me=mEnd(+k.slice(0,4),+k.slice(5,7));title="เดือน "+lab(k);desc={v:"rl",title:"ใบเสร็จเดือน "+lab(k),f:f&&f>ms?f:ms,t:t&&t<me?t:me,exp:{n,t:v}}}
  SH[k]={title,v,n,desc}});
 const yrs=[];for(let y=+today().slice(0,4);y>=+today().slice(0,4)-7;y--)yrs.push([y,y+543]);
 const rc=recon(rs,ls),gap=cents(catSum)-cents(tot);
 const kA=ai({v:"rl",title:"ใบเสร็จที่รวมเป็นยอดรวม",f,t,exp:{n:nr,t:tot}}),kB=ai({v:"rl",title:"ใบเสร็จทั้งหมดในช่วงนี้",f,t,exp:{n:nr,t:tot}});
 const warn=gap!==0||rc.length?`<div class="warn tap" role="button" tabindex="0" data-a="${ai({v:"recon",f,t})}">⚠ ผลรวมหมวด ${baht(catSum)} ต่างจากยอดรวม ${baht(tot)} (ส่วนต่าง ${baht(gap/100)}) · ใบเสร็จที่ต้องตรวจ ${rc.length} ใบ · <b>ดูรายละเอียด ›</b></div>`:`<div class="mute okl">✓ ผลรวมหมวดตรงกับยอดรวม</div>`;
 const catItems=bycat.map(([k,v])=>{const l=cn[k]||"ไม่ระบุหมวด";return[l,v,{v:"cat",f,t,cat:k,name:l,exp:v}]});
 const pmItems=bypm.map(([k,v])=>{const l=pn[k]||"ไม่ระบุบัญชี";return[l,v,{v:"rl",title:"ใบเสร็จ — "+l,sub:"บัญชี: "+l,f,t,pm:k,exp:{n:pmc.get(k)||0,t:v}}]});
 const stItems=bystore.map(([k,v])=>[k,v,{v:"rl",title:"ใบเสร็จ — "+k,sub:"ร้าน: "+k,f,t,store:k,exp:{n:stc.get(k)||0,t:v}}]);
 shell(`<h2>ภาพรวมรายจ่าย</h2><div class="card"><div class="g2"><label>ช่วงเวลา<select id="dp">${sel(PR,d.p)}</select></label>${d.p==="ym"?`<label>เดือน / ปี (พ.ศ.)<div class="g2"><select id="dm">${sel(MN.map((n,i)=>[i+1,n]),d.m)}</select><select id="dy">${sel(yrs,d.y)}</select></div></label>`:""}${d.p==="custom"?`<label>ตั้งแต่<input id="df" type="date" value="${d.f}"></label><label>ถึง<input id="dt" type="date" value="${d.t}"></label>`:""}</div><div class="mute">${f?th(f)+" – "+th(t):"ทุกช่วงเวลา"} · เฉพาะใบเสร็จที่ยืนยันแล้ว นับตามวันที่ซื้อ (เวลาไทย)</div></div>
 <div class="kpi"><div class="card tap" role="button" tabindex="0" data-a="${kA}"><div class="mute">รายจ่ายรวม (จ่ายจริง) <span class="chev">›</span></div><div class="big">${baht(tot)}</div></div><div class="card tap" role="button" tabindex="0" data-a="${kB}"><div class="mute">จำนวนใบเสร็จ <span class="chev">›</span></div><div class="big">${nr}</div></div></div>
 <div class="card">ก่อน VAT <b>${baht(bef)}</b> · VAT <b>${baht(vat)}</b> · ส่วนลดท้ายบิล <b>${baht(sumC(rs,x=>x.bill_discount))}</b></div>
 ${keys.length?`<div class="card"><b>${kind==="d"?"รายวัน":"รายเดือน"}</b> <span class="mute">แตะแท่งกราฟเพื่อดูรายละเอียด</span>${chart(m,keys,lab)}</div>`:""}
 <div class="card"><b>แยกตามหมวดหมู่</b> <span class="mute">แตะเพื่อดูรายการสินค้า</span>${tbars(catItems,catSum,A)}${warn}</div>
 <div class="card"><b>แยกตามบัญชีที่ใช้ชำระ</b>${tbars(pmItems,tot,A)}</div><div class="card"><b>แยกตามร้านค้า (10 อันดับ)</b>${tbars(stItems,tot,A)}</div><p class="mute" style="text-align:center">Bill OS v${esc(C.VERSION)}</p>`);
 tapW(A);
 document.querySelectorAll(".cb").forEach(e=>{const fn=()=>{const k=e.dataset.k,s=SH[k];if(!s)return;document.querySelectorAll(".cb").forEach(x=>x.classList.toggle("sel",x===e));
  sheet(`<div class="mute">${esc(s.title)}</div><div class="big">${baht(s.v)}</div><div>${s.n?s.n+" ใบเสร็จ":(kind==="d"?"ไม่มีรายจ่ายในวันนี้":"ไม่มีรายจ่ายในเดือนนี้")}</div><div class="bar">${s.n?`<button class="p" id="shg">${kind==="d"?"ดูใบเสร็จของวันนี้":"ดูใบเสร็จของเดือนนี้"}</button>`:""}<button class="s" id="shx">ปิด</button></div>`,el=>{const g=el.querySelector("#shg");if(g)g.onclick=()=>run(()=>push(s.desc));el.querySelector("#shx").onclick=closeSheet})};
  e.onclick=fn;e.onkeydown=ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();fn()}}});
 $("#dp").onchange=e=>{d.p=e.target.value;snap();run(home)};
 if($("#dm")){$("#dm").onchange=e=>{d.m=+e.target.value;snap();run(home)};$("#dy").onchange=e=>{d.y=+e.target.value;snap();run(home)}}
 if($("#df")){$("#df").onchange=e=>{d.f=e.target.value||d.f;snap();run(home)};$("#dt").onchange=e=>{d.t=e.target.value||d.t;snap();run(home)}}}

/* ---- drill-down: receipts list (daily/monthly bar, count/total cards, payment account, store) ---- */
async function recList(d){shell(hdr(d.title,esc(perTx(d))+(d.sub?" · "+esc(d.sub):""))+skel());wireBack();const my=TOK;let rs;
 try{rs=await rcv(d.f,d.t,"id,purchased_at,net_total,seller_name_raw,payment_method_id,receipt_no,notes")}catch(e){log("rl",e);return errView(e,()=>recList(d))}
 if(my!==TOK)return;
 if(d.pm!=null)rs=rs.filter(x=>(x.payment_method_id||"")===d.pm);
 if(d.store!=null)rs=rs.filter(x=>(x.seller_name_raw||"ไม่ระบุร้าน").trim()===d.store);
 rs=[...rs].sort((a,b)=>new Date(b.purchased_at)-new Date(a.purchased_at)||String(a.id).localeCompare(String(b.id)));
 const n=rs.length,tot=sumC(rs,x=>x.net_total),pn=Object.fromEntries(R.pms.map(p=>[p.id,p.name]));
 const chk=d.exp?(d.exp.n===n&&cents(d.exp.t)===cents(tot)?`<div class="okl">✓ ตรงกับ Dashboard (${d.exp.n} ใบ · ${baht(d.exp.t)})</div>`:`<div class="warn">⚠ ไม่ตรงกับ Dashboard (Dashboard: ${d.exp.n} ใบ · ${baht(d.exp.t)}) ข้อมูลอาจเปลี่ยนหลังเปิด Dashboard ให้กลับไปที่ Dashboard แล้วเปิดใหม่</div>`):"";
 shell(hdr(d.title,esc(perTx(d))+(d.sub?" · "+esc(d.sub):""))+`<div class="card"><b>${n} ใบเสร็จ</b> · ยอดรวม <b>${baht(tot)}</b>${chk}</div>`+(n?`<div class="card">${rs.map(r=>`<div class="row tap" role="button" tabindex="0" data-rid="${r.id}"><div style="min-width:0;word-break:break-word">${esc(r.seller_name_raw||"(ไม่ระบุร้าน)")}<div class="mute">${th(bk(r.purchased_at).slice(0,10))} ${bk(r.purchased_at).slice(11,16)} · ${esc(pn[r.payment_method_id]||"ไม่ระบุบัญชี")}${r.receipt_no?" · เลขที่ "+esc(r.receipt_no):""}</div></div><div style="text-align:right;white-space:nowrap">${baht(r.net_total)}<span class="chev">›</span></div></div>`).join("")}</div>`:`<div class="card"><p class="mute">ไม่พบใบเสร็จที่ยืนยันแล้วในเงื่อนไขนี้</p></div>`));
 wireBack();rowW()}

/* ---- drill-down: items of one category ---- */
async function catView(d){const sub=esc(perTx(d));shell(hdr("หมวด: "+d.name,sub)+skel());wireBack();const my=TOK;let ls,its,rcs,mine;
 try{ls=await lns(d.f,d.t);mine=ls.filter(x=>(x.category_id||"")===d.cat);
  [its,rcs]=await Promise.all([fetchIn("receipt_items","id,raw_name",[...new Set(mine.map(x=>x.item_id))]),fetchIn("receipts","id,seller_name_raw,purchased_at,receipt_no,net_total",[...new Set(mine.map(x=>x.receipt_id))])])}catch(e){log("cat",e);return errView(e,()=>catView(d))}
 if(my!==TOK)return;
 const rm=Object.fromEntries(rcs.map(r=>[r.id,r])),im=Object.fromEntries(its.map(i=>[i.id,i]));
 const L={};ls.forEach(x=>{L[x.receipt_id]=(L[x.receipt_id]||0)+cents(x.amount_paid)});
 const bad=[...new Set(mine.map(x=>x.receipt_id))].filter(id=>rm[id]&&cents(rm[id].net_total)!==(L[id]||0));const badS=new Set(bad);
 mine.sort((a,b)=>String(b.purchase_date).localeCompare(String(a.purchase_date))||cents(b.amount_paid)-cents(a.amount_paid)||String(a.item_id).localeCompare(String(b.item_id))||String(a.split_id??"").localeCompare(String(b.split_id??"")));
 const tot=sumC(mine,x=>x.amount_paid),nr=new Set(mine.map(x=>x.receipt_id)).size;
 const chk=d.exp==null?"":cents(d.exp)===cents(tot)?`<div class="okl">✓ ตรงกับยอดหมวดบน Dashboard (${baht(d.exp)})</div>`:`<div class="warn">⚠ ไม่ตรงกับ Dashboard (Dashboard ${baht(d.exp)} · รายการรวม ${baht(tot)} · ส่วนต่าง ${baht((cents(tot)-cents(d.exp))/100)}) ข้อมูลอาจเปลี่ยนหลังเปิด Dashboard ให้กลับไปเปิดใหม่</div>`;
 const bw=bad.length?`<div class="warn"><b>⚠ ใบเสร็จ ${bad.length} ใบในหมวดนี้ ยอดรวมรายการไม่ตรงกับยอดใบเสร็จ (ระบบไม่ปรับยอดให้อัตโนมัติ)</b>${bad.map(id=>{const r=rm[id],l=(L[id]||0)/100;return `<div class="row tap" role="button" tabindex="0" data-rid="${id}"><div style="min-width:0;word-break:break-word">${esc(r.seller_name_raw||"(ไม่ระบุร้าน)")}<div class="mute">${th(bk(r.purchased_at).slice(0,10))} · ใบเสร็จ ${baht(r.net_total)} · รายการรวม ${baht(l)}</div></div><div style="text-align:right;white-space:nowrap">ส่วนต่าง ${baht(l-Number(r.net_total||0))}<span class="chev">›</span></div></div>`}).join("")}</div>`:"";
 shell(hdr("หมวด: "+d.name,sub)+`<div class="card"><b>${mine.length} รายการ</b> จาก ${nr} ใบเสร็จ · รวม <b>${baht(tot)}</b>${chk}</div>${bw}`+(mine.length?`<div class="card">${mine.map(x=>{const r=rm[x.receipt_id]||{},it=im[x.item_id];return `<div class="row tap" role="button" tabindex="0" data-rid="${x.receipt_id}"><div style="min-width:0;word-break:break-word">${esc(it?.raw_name||"(ไม่พบชื่อสินค้า)")}${x.split_id?' <span class="tag">แบ่งรายการ</span>':""}<div class="mute">${th(String(x.purchase_date).slice(0,10))} · ${esc(r.seller_name_raw||"ไม่ระบุร้าน")}${r.receipt_no?" · เลขที่ "+esc(r.receipt_no):""}${badS.has(x.receipt_id)?" · ⚠ ยอดใบเสร็จไม่ตรง":""}</div></div><div style="text-align:right;white-space:nowrap">${baht(x.amount_paid)}<span class="chev">›</span></div></div>`}).join("")}</div>`:`<div class="card"><p class="mute">ไม่มีรายการในหมวดนี้ในช่วงเวลาที่เลือก</p></div>`));
 wireBack();rowW()}

/* ---- reconciliation: receipts whose lines != receipt total (display only, no auto-fix) ---- */
async function reconView(d){shell(hdr("ใบเสร็จที่ยอดไม่ตรง",esc(perTx(d)))+skel());wireBack();const my=TOK;let rs,ls,rc,ex=[];
 try{[rs,ls]=await Promise.all([rcv(d.f,d.t,"id,purchased_at,net_total,seller_name_raw,receipt_no,notes"),lns(d.f,d.t)]);rc=recon(rs,ls);const oid=rc.filter(x=>x.orphan).map(x=>x.id);if(oid.length)ex=await fetchIn("receipts","id,seller_name_raw,purchased_at,status,net_total,notes",oid)}catch(e){log("recon",e);return errView(e,()=>reconView(d))}
 if(my!==TOK)return;
 const xm=Object.fromEntries(ex.map(r=>[r.id,r])),tot=sumC(rs,x=>x.net_total),cs=sumC(ls,x=>x.amount_paid),gap=(cents(cs)-cents(tot))/100;
 shell(hdr("ใบเสร็จที่ยอดไม่ตรง",esc(perTx(d)))+`<div class="card">ยอดรวมใบเสร็จ <b>${baht(tot)}</b> · ผลรวมรายการตามหมวด <b>${baht(cs)}</b> · ส่วนต่าง <b>${baht(gap)}</b><div class="mute">ระบบไม่ปรับยอดอัตโนมัติ ตรวจใบเสร็จด้านล่าง แล้วเปิดแก้ไข/คำนวณใหม่ด้วยตนเอง</div></div>`+(rc.length?`<div class="card">${rc.map(x=>{const r=x.r||xm[x.id]||{};return `<div class="row tap" role="button" tabindex="0" data-rid="${x.id}"><div style="min-width:0;word-break:break-word">${esc(r.seller_name_raw||"(ไม่ระบุร้าน)")}<div class="mute">${r.purchased_at?th(bk(r.purchased_at).slice(0,10)):""} · ใบเสร็จ ${baht(x.net)} · รายการรวม ${baht(x.lines)}${x.orphan?` · ไม่อยู่ในยอดรวมของ Dashboard${r.status?" (สถานะ "+esc(ST[r.status]||r.status)+")":""}`:""}</div></div><div style="text-align:right;white-space:nowrap">ส่วนต่าง ${baht(x.diff)}<span class="chev">›</span></div></div>`}).join("")}</div>`:`<div class="card okl">✓ ไม่พบใบเสร็จที่ยอดไม่ตรงในช่วงนี้</div>`));
 wireBack();rowW()}

const G={ok:["confirmed"],wip:["draft","uploaded","processing","needs_review"],bad:["voided","failed"],test:["confirmed","draft","uploaded","processing","needs_review","voided","failed"]};
const SO=[["d_desc","วันที่ซื้อ ใหม่→เก่า"],["d_asc","วันที่ซื้อ เก่า→ใหม่"],["a_desc","ยอดเงิน มาก→น้อย"],["a_asc","ยอดเงิน น้อย→มาก"]];
async function list(){const h=S.h||(S.h={g:"ok",f:"",t:"",pm:"",st:"",s:"",o:"d_desc"});
 let y=sb.from("receipts").select("id,seller_name_raw,purchased_at,net_total,status,notes").is("deleted_at",null).in("status",G[h.g]);
 if(h.f)y=y.gte("purchased_at",h.f+"T00:00:00+07:00");if(h.t)y=y.lt("purchased_at",addD(h.t,1)+"T00:00:00+07:00");
 if(h.pm)y=y.eq("payment_method_id",h.pm);if(h.st)y=y.ilike("seller_name_raw","%"+h.st.replace(/[,()*%]/g,"")+"%");
 if(h.s){const x=h.s.replace(/[,()*%]/g,"").trim();if(x){const it=await q(sb.from("receipt_items").select("receipt_id").ilike("raw_name","%"+x+"%").limit(500)),ids=[...new Set(it.map(i=>i.receipt_id))];
  y=y.or(`receipt_no.ilike.*${x}*,tax_invoice_no.ilike.*${x}*${ids.length?`,id.in.(${ids.join(",")})`:""}`)}}
 const[c,dir]=h.o.split("_");y=y.order(c==="d"?"purchased_at":"net_total",{ascending:dir==="asc",nullsFirst:false});
 const rs=(await q(y.limit(300))).filter(r=>(r.notes==="MOCK TEST")===(h.g==="test"));
 shell(`<h2>ใบเสร็จ</h2><div class="bar" style="margin:0 0 12px"><button class="p" id="sc">📷 สแกนใบเสร็จ</button><button class="s" id="nw">+ กรอกเอง</button></div><div class="card"><div class="g2"><label>กลุ่ม<select id="hg">${sel([["ok","ยืนยันแล้ว"],["wip","รอตรวจ/ฉบับร่าง"],["bad","ยกเลิก/ล้มเหลว"],["test","รายการทดสอบ"]],h.g)}</select></label><label>เรียงตาม<select id="ho">${sel(SO,h.o)}</select></label><label>ตั้งแต่วันที่ซื้อ<input id="hf" type="date" value="${h.f}"></label><label>ถึงวันที่ซื้อ<input id="ht" type="date" value="${h.t}"></label><label>บัญชีที่ชำระ<select id="hp"><option value="">ทั้งหมด</option>${opts(R.pms,"id","name",h.pm)}</select></label><label>ร้านค้า<input id="hs" value="${esc(h.st)}"></label></div><label>ค้นหา ชื่อสินค้า / เลขใบเสร็จ / เลขใบกำกับภาษี<input id="hq" value="${esc(h.s)}"></label><div class="bar"><button class="p" id="hgo">ค้นหา</button><button class="s" id="hrs">ล้างตัวกรอง</button></div></div>
 <div class="mute" style="margin-bottom:8px">พบ ${rs.length} ใบ${rs.length>=300?" (แสดง 300 ใบแรก ใช้ตัวกรองเพื่อเจาะจง)":""} · ยอดรวม ${baht(sum(rs,"net_total"))}</div><div class="card">${rs.map(r=>`<div class="row" data-id="${r.id}"><div style="min-width:0;word-break:break-word">${esc(r.seller_name_raw||"(ไม่ระบุร้าน)")}<div class="mute">${r.purchased_at?th(bk(r.purchased_at).slice(0,10))+" "+bk(r.purchased_at).slice(11,16):"ยังไม่ระบุวันที่"}</div></div><div style="text-align:right">${r.net_total==null?"-":baht(r.net_total)}<div><span class="tag ${r.status==="confirmed"?"ok":""}">${ST[r.status]||r.status}</span></div></div></div>`).join("")||"<p class=mute>ไม่พบใบเสร็จตามเงื่อนไข</p>"}</div>`);
 on("#nw",()=>form());on("#sc",()=>scan());
 const go=()=>{h.g=$("#hg").value;h.o=$("#ho").value;h.f=$("#hf").value;h.t=$("#ht").value;h.pm=$("#hp").value;h.st=$("#hs").value.trim();h.s=$("#hq").value.trim();run(list)};
 $("#hgo").onclick=go;$("#hg").onchange=go;$("#ho").onchange=go;$("#hrs").onclick=()=>{S.h=null;run(list)};
 document.querySelectorAll(".row").forEach(e=>e.onclick=()=>run(()=>form(e.dataset.id)))}
async function loadImgs(id){const e=$("#imgs");if(!e)return;try{const im=await q(sb.from("receipt_images").select("storage_path").eq("receipt_id",id).order("page_no"));
 if(!im.length){e.remove();return}const u=await sb.storage.from("receipts").createSignedUrls(im.map(x=>x.storage_path),300);
 e.innerHTML=(u.data||[]).filter(x=>x.signedUrl).map(x=>`<a href="${x.signedUrl}" target="_blank" rel="noopener"><img src="${x.signedUrl}" alt="ภาพใบเสร็จต้นฉบับ" style="max-width:100%;border-radius:8px;margin-bottom:8px"></a>`).join("")||"<div class=mute>ไม่พบภาพต้นฉบับ</div>"}catch(er){log("img",er.message);e.innerHTML="<div class=mute>โหลดภาพไม่ได้</div>"}}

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
 shell(`<h2>${esc(r.seller_name_raw||"ใบเสร็จ")} <span class="tag ${ok?"ok":""}">${ST[r.status]}</span></h2><div class="card"><div class="mute">${r.purchased_at?new Date(r.purchased_at).toLocaleString("th-TH",{timeZone:"Asia/Bangkok",dateStyle:"long",timeStyle:"short"}):""}</div><div>เลขที่ ${esc(r.receipt_no||"-")} · ใบกำกับภาษี ${esc(r.tax_invoice_no||"-")}</div>${r.void_reason?`<div class="mute">เหตุผลที่ยกเลิก: ${esc(r.void_reason)}</div>`:""}</div><div class="card">${it.map(i=>`<div class="row" style="cursor:default"><div style="min-width:0;word-break:break-word">${esc(i.raw_name)}<div class="mute">${i.qty} หน่วย · ${i.vat_type==="vat"?"VAT "+(i.vat_rate??"")+"%":i.vat_type==="exempt"?"ไม่มี VAT":i.vat_type==="zero"?"VAT 0%":"รอตรวจสอบ"}${i.raw_vat_code?" · รหัส "+esc(i.raw_vat_code):""}</div></div><div style="text-align:right">${baht(i.net_amount??i.line_total)}</div></div>`).join("")}</div><div class="card">${sumHtml(r)}</div><div class="card" id="imgs"><div class="mute">กำลังโหลดภาพต้นฉบับ…</div></div><div class="bar"><button class="s" id="bk">กลับ</button>${ok?`<button class="s" id="ro">เปิดแก้ไข</button>`:""}${r.status!=="voided"?`<button class="d" id="vd">ยกเลิกใบเสร็จ</button>`:""}</div>`);
 on("#bk",()=>history.state?.v==="rcpt"?back():list());loadImgs(r.id);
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
