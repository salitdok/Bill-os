import {CONFIG as C} from "./config.js?v=0.9.23";
import {GROUPS,QTY_MODES,cleanName as cleanN} from "./qty.js?v=0.9.23";
import {buildModel,mergeCheck,nameResolver,normKey,looseKey,dupClusters,sameSize,similarCore,suggestName,sizeSig} from "./pv.js?v=0.9.23";
import {buildPriceModel,coverage,similar,UNIT_LABEL,unresText,refinePoint} from "./price.js?v=0.9.23";
import {supplierRows,dependency,comparePrices,coverageTiers,monthlySpend,UNKNOWN,DEFAULT_THRESHOLD} from "./supplier.js?v=0.9.23";
if(window.__V&&window.__V!==C.VERSION&&window.__showErr)window.__showErr("เวอร์ชันไฟล์ไม่ตรงกัน: index "+window.__V+" / app "+C.VERSION+" — รีเฟรชหน้า หรือล้างแคชเว็บไซต์ แล้วลองใหม่");
let sb;
try{const m=await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.57.4/+esm");sb=m.createClient(C.SUPABASE_URL,C.SUPABASE_KEY)}catch(e){window.__showErr&&window.__showErr("โหลด Supabase ไม่ได้: "+(e&&e.message||e));throw e}
const $=s=>document.querySelector(s),app=$("#app"),S={tab:"home",busy:false},R={};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const baht=n=>Number(n||0).toLocaleString("th-TH",{style:"currency",currency:"THB"});
const bkk=()=>new Date(Date.now()+7*36e5).toISOString();
const logs=[],log=(w,e)=>{logs.unshift(bkk().slice(11,19)+" ["+w+"] "+String(e?.message||e).slice(0,300));logs.length=Math.min(logs.length,30)};
const MSG={purchased_at_required:"ต้องระบุวันที่ซื้อ (ใบเสร็จนี้ AI อ่านวันที่ไม่ได้ หรือยังไม่ได้กรอก)",net_total_required:"ต้องระบุยอดสุทธิตามใบเสร็จ",payment_method_required:"ต้องเลือกบัญชีที่ใช้ชำระ",expense_type_required:"ทุกรายการต้องเลือกประเภทค่าใช้จ่าย",receipt_not_confirmed:"ใบเสร็จนี้ไม่ได้อยู่ในสถานะยืนยันแล้ว",item_discount_exceeds_line:"ส่วนลดของสินค้ารายการหนึ่งมากกว่าราคาของรายการนั้น",discount_allocation_mismatch:"ผลรวมส่วนลดที่ระบุให้แต่ละสินค้าต้องเท่ากับยอดส่วนลด",discount_exceeds_receipt_difference:"ส่วนลดรวม (ท้ายบิล + ตามสินค้า) มากกว่าส่วนต่างระหว่างยอดรวมรายการกับยอดสุทธิตามใบเสร็จ — อาจหักซ้ำ ตรวจสอบก่อนบันทึก",receipt_changed_elsewhere:"ใบเสร็จนี้ถูกแก้ไขจากหน้าจออื่นแล้ว กรุณาเปิดใบเสร็จใหม่ก่อนบันทึก (ยังไม่ได้บันทึกอะไร)",item_has_discounts:"รายการนี้มีส่วนลดผูกอยู่ ลบหรือแก้ส่วนลดก่อนลบรายการ",discount_item_removed:"ส่วนลดอ้างถึงรายการที่ไม่มีอยู่แล้ว",discount_invalid:"ข้อมูลส่วนลดไม่ถูกต้อง",reference_not_in_workspace:"ประเภท/หมวด/บัญชีที่เลือกไม่อยู่ใน Workspace นี้",receipt_not_found:"ไม่พบใบเสร็จนี้",not_authenticated:"กรุณาเข้าสู่ระบบใหม่",item_not_found:"ไม่พบรายการสินค้า (อาจถูกลบจากหน้าจออื่น) เปิดใบเสร็จใหม่",item_total_negative:"ราคารวมของรายการติดลบไม่ได้",discount_negative:"ส่วนลดติดลบไม่ได้",vat_invalid:"ประเภท VAT ไม่ถูกต้อง",NO_MIGRATION:"ฐานข้อมูลยังไม่ได้รัน Migration 013 (ยังไม่ได้บันทึกอะไร) — รัน 013_receipt_discounts.sql ใน Supabase ก่อน",receipt_locked:"ใบเสร็จถูกล็อกแล้ว",payment_method_required:"เลือกบัญชีที่ใช้ชำระ",expense_type_required:"เลือกประเภทค่าใช้จ่ายทุกรายการ",net_total_required:"กรอกยอดสุทธิตามใบเสร็จ",purchased_at_required:"กรอกวันเวลาที่ซื้อ",no_items:"ต้องมีอย่างน้อย 1 รายการ",item_total_missing:"กรอกราคารวมทุกรายการ",vat_type_required:"ระบุประเภท VAT ของทุกรายการ (ใบเสร็จมี VAT)",total_mismatch:"ยอดรวมไม่ตรงกับยอดสุทธิ",vat_mismatch:"VAT ไม่ตรงกับที่คำนวณ",possible_duplicate:"อาจเป็นใบเสร็จซ้ำ",discount_exceeds_subtotal:"ส่วนลดมากกว่ายอดรวม",budget_exceeded:"ระบบ AI ใช้งานไม่ได้ชั่วคราว ใช้ “กรอกเอง” ได้ตามปกติ หรือติดต่อผู้ให้บริการ",membership_expired:"สมาชิกหมดอายุ — ดูและส่งออกข้อมูลเดิมได้ แต่สแกน เพิ่ม หรือแก้ไขใบเสร็จไม่ได้ ติดต่อผู้ดูแลระบบเพื่อต่ออายุ",membership_quota_exceeded:"ใช้โควตาสแกนครบในรอบนี้แล้ว (แก้ไข/กรอกเองยังทำได้)",bonus_already_claimed:"รับโบนัสไปแล้ว (รับได้ครั้งเดียวต่อบัญชี)",journey_incomplete:"ภารกิจยังไม่ครบ 5 ข้อ",bonus_trial_ended:"ช่วงทดลองหมดแล้ว รับโบนัสไม่ได้",quota_daily_exceeded:"ถึงโควตาสแกนรายวันแล้ว",quota_monthly_exceeded:"ถึงโควตาสแกนรายเดือนแล้ว",receipt_retry_limit:"สแกนใบเสร็จนี้ซ้ำบ่อยเกินไป",ai_consent_required:"ยังไม่ได้ให้ความยินยอมใช้ AI (หรือถอนแล้ว) — ระบบไม่ส่งภาพไปยัง AI กดสแกนอีกครั้งเพื่อให้ความยินยอมใหม่",output_truncated:"AI ตอบยาวเกินกำหนด (เก็บผลไว้แล้ว ดูรายละเอียดใน Debug)",bad_json:"AI ตอบรูปแบบไม่ถูกต้อง (เก็บผลไว้แล้ว)","Invalid login":"อีเมลหรือรหัสผ่านไม่ถูกต้อง"};
const msg=e=>{const m=e?.message||String(e);if(/save_receipt_draft/.test(m)&&/(schema cache|does not exist|Could not find)/i.test(m))return MSG.NO_MIGRATION;return Object.entries(MSG).find(([k])=>m.includes(k))?.[1]||m};
const toast=t=>{if(S.syncWarn&&Date.now()-S.syncWarn<4000&&!/ประวัติราคา/.test(t))t+=" · แต่อัปเดตประวัติราคาไม่สำเร็จ (ซ่อมได้ที่แท็บ ราคา)";const e=$("#toast");e.textContent=t;e.style.display="block";clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display="none",3500)};
const q=async p=>{const{data,error}=await p;if(error)throw error;return data};
const taskBtns=()=>document.querySelectorAll("button:not(nav button)");
async function run(fn){if(S.busy)return;S.busy=true;taskBtns().forEach(b=>b.disabled=true);
 try{await fn()}catch(e){log("ui",e);toast(msg(e))}finally{S.busy=false;taskBtns().forEach(b=>b.disabled=false);S.rsui&&S.rsui()}}
const on=(sel,fn)=>{const e=$(sel);if(e)e.onclick=()=>run(fn)};
const opts=(a,k,v,sel)=>a.map(x=>`<option value="${x[k]}"${x[k]===sel?" selected":""}>${esc(x[v])}</option>`).join("");
const ST={draft:"ฉบับร่าง",uploaded:"รอประมวลผล",processing:"กำลังประมวลผล",needs_review:"รอตรวจ",confirmed:"ยืนยันแล้ว",voided:"ยกเลิก",failed:"ล้มเหลว"};

async function boot(){
 const{data:{session}}=await sb.auth.getSession();S.user=session?.user;
 if(REC&&S.user)return login("rec");
 if(REC&&!S.user){REC=false;return login("in","ลิงก์หมดอายุหรือถูกใช้แล้ว กรุณากด ลืมรหัสผ่าน เพื่อขอลิงก์ใหม่")}
 if(!S.user){const n=HERR?"ลิงก์หมดอายุหรือถูกใช้แล้ว กรุณาขอลิงก์ใหม่ (ลืมรหัสผ่าน) หรือเข้าสู่ระบบ":"";if(HERR){try{history.replaceState(null,"",location.pathname)}catch(x){}}return login("in",n)}
 const[t,c,p,pr]=await Promise.all([sb.from("expense_types").select("id,name_th").is("deleted_at",null).order("sort_order"),sb.from("categories").select("id,name").is("deleted_at",null).order("sort_order"),sb.from("payment_methods").select("id,name").is("deleted_at",null).order("sort_order"),sb.from("profiles").select("default_workspace_id").single()]);
 for(const r of[t,c,p,pr])if(r.error){log("boot",r.error);toast(msg(r.error))}
 R.types=t.data||[];R.cats=c.data||[];R.pms=p.data||[];S.ws=pr.data?.default_workspace_id;try{const a=await sb.rpc("is_platform_admin");S.admin=a.data===true}catch(e){S.admin=false}const st=history.state;if(st&&V[st.v]){if(st.v==="home"&&st.d)S.d={...st.d};await render(st);requestAnimationFrame(()=>window.scrollTo(0,st.y||0))}else{try{history.replaceState({v:"home"},"")}catch(e){}await render({v:"home"})}}
let REC=/[#&?]type=recovery/.test(location.hash+location.search);
const HERR=new URLSearchParams(location.hash.slice(1)).get("error_code")||"";
const AUTHMSG=[["Invalid login credentials","อีเมลหรือรหัสผ่านไม่ถูกต้อง"],["Email not confirmed","ยังไม่ได้ยืนยันอีเมล เปิดลิงก์ในอีเมลที่เราส่งให้ก่อน"],["rate limit","ส่งคำขอบ่อยเกินไป รอสักครู่แล้วลองใหม่"],["Signups not allowed","ขณะนี้ระบบยังไม่เปิดรับสมัครบัญชีใหม่"],["Email address not authorized","ระบบส่งอีเมลยังไม่พร้อมใช้งาน กรุณาติดต่อผู้ให้บริการ"],["Password should be","รหัสผ่านสั้นหรือง่ายเกินไป ใช้อย่างน้อย 8 ตัวอักษร"],["different from the old password","ต้องเป็นรหัสผ่านที่ต่างจากเดิม"],["Auth session missing","ลิงก์หมดอายุหรือถูกใช้แล้ว กรุณาขอลิงก์ใหม่ที่ ลืมรหัสผ่าน"]];
const aerr=e=>{const m=String(e?.message||e);const a=AUTHMSG.find(([k])=>m.toLowerCase().includes(k.toLowerCase()));return a?a[1]:msg(e)};
const aRun=fn=>run(async()=>{try{await fn()}catch(e){log("auth",e);throw new Error(aerr(e))}});
/* v0.9.14 Registration UX: ส่งอีเมลยืนยันซ้ำ (จำกัดความถี่ฝั่งแอป 60 วินาที/สูงสุด 4 ครั้งต่ออีเมลใน 24 ชม. นอกเหนือจากเพดานของ Supabase) */
const RSK="bos_rs",RS_WAIT=60,RS_MAX=4,rsAll=()=>{try{return JSON.parse(localStorage.getItem(RSK)||"{}")}catch(x){return{}}},
 rsGet=e=>{const v=rsAll()[String(e).toLowerCase()]||{t:0,n:0};return Date.now()-v.t>864e5?{t:v.t,n:0}:v},
 rsSet=(e,v)=>{try{const o=rsAll();o[String(e).toLowerCase()]=v;localStorage.setItem(RSK,JSON.stringify(o))}catch(x){}};
function login(mode="in",note="",pre=""){
 const nt=note?`<div class="card anote" id="an" role="status">${esc(note)}</div>`:"";
 const em=`<label>อีเมล<input id="em" type="email" autocomplete="username" required></label>`;
 const links=(a,b)=>`<div class="alk">${a?`<button type="button" id="${a[0]}">${a[1]}</button>`:""}${b?`<button type="button" id="${b[0]}">${b[1]}</button>`:""}</div>`;
 let h;
 if(mode==="up")h=`<form class="card" id="lf"><h3 style="margin-top:0">สมัครสมาชิก · ทดลองฟรี 7 วัน (30 ใบ)</h3>${em}<label>รหัสผ่าน (อย่างน้อย 8 ตัวอักษร)<input id="pw" type="password" autocomplete="new-password" minlength="8" required></label><label>ยืนยันรหัสผ่าน<input id="pw2" type="password" autocomplete="new-password" minlength="8" required></label><p class="fnote">เมื่อสมัคร ถือว่ารับทราบ <a href="terms.html" target="_blank" rel="noopener">เงื่อนไขการให้บริการ</a> และ <a href="privacy.html" target="_blank" rel="noopener">ประกาศความเป็นส่วนตัว</a></p><button class="p" style="width:100%">สมัครสมาชิก</button></form>${links(["gin","มีบัญชีแล้ว เข้าสู่ระบบ"],["gvf","ไม่ได้รับอีเมลยืนยัน?"])}`;
 else if(mode==="vf")h=`<form class="card" id="lf"><h3 style="margin-top:0">ยืนยันอีเมลเพื่อเริ่มใช้งาน</h3><ol class="vsteps"><li>เปิดอีเมลจาก <b>Bill OS</b> (ผู้ส่ง wearesupertonic@gmail.com)</li><li>ไม่เห็นอีเมล? ตรวจโฟลเดอร์ <b>สแปม / อีเมลขยะ / โปรโมชัน</b> อีเมลอาจมาช้า 1–5 นาที</li><li>กดลิงก์ในอีเมล (เปิดด้วย Safari) แล้วกลับมาเข้าสู่ระบบ</li></ol>${em}<button class="p" id="rsb" style="width:100%">ส่งอีเมลยืนยันอีกครั้ง</button><p class="fnote" id="rss" role="status"></p><p class="fnote">ยังไม่ได้รับอีเมล? ติดต่อเราทาง LINE OA <a href="https://line.me/R/ti/p/%40404peajv" target="_blank" rel="noopener"><b>@404peajv</b></a> แจ้งอีเมลที่ใช้สมัคร เราจะช่วยตรวจสอบให้ (เราไม่ยืนยันบัญชีแทนคุณ และไม่ขอรหัสผ่านจากคุณ)</p></form>${links(["gin","กลับไปเข้าสู่ระบบ"],["gup","พิมพ์อีเมลผิด? สมัครใหม่"])}`;
 else if(mode==="fg")h=`<form class="card" id="lf"><h3 style="margin-top:0">ลืมรหัสผ่าน</h3>${em}<p class="fnote">เราจะส่งลิงก์ตั้งรหัสผ่านใหม่ไปที่อีเมลนี้</p><button class="p" style="width:100%">ส่งลิงก์ตั้งรหัสผ่านใหม่</button></form>${links(["gin","กลับไปเข้าสู่ระบบ"])}`;
 else if(mode==="rec")h=`<form class="card" id="lf"><h3 style="margin-top:0">ตั้งรหัสผ่านใหม่</h3><label>รหัสผ่านใหม่ (อย่างน้อย 8 ตัวอักษร)<input id="pw" type="password" autocomplete="new-password" minlength="8" required></label><label>ยืนยันรหัสผ่านใหม่<input id="pw2" type="password" autocomplete="new-password" minlength="8" required></label><button class="p" style="width:100%">บันทึกรหัสผ่านใหม่</button></form>`;
 else h=`<form class="card" id="lf">${em}<label>รหัสผ่าน<input id="pw" type="password" autocomplete="current-password" required></label><button class="p" style="width:100%">เข้าสู่ระบบ</button></form>${links(["gup","สมัครสมาชิก"],["gfg","ลืมรหัสผ่าน"])}<div class="alk" style="margin-top:-8px"><button type="button" id="gvf">ไม่ได้รับอีเมลยืนยัน?</button></div>`;
 app.innerHTML=`<main><h2>Bill OS</h2>${nt}${h}</main>`;
 const go=(id,m)=>{const e=$(id);if(e)e.onclick=()=>login(m)};go("#gin","in");go("#gup","up");go("#gfg","fg");go("#gvf","vf");
 const back=location.origin+location.pathname;
 if(mode==="vf"){const emi=$("#em"),btn=$("#rsb"),st=$("#rss");emi.value=pre||"";
  const ui=()=>{if(!$("#rsb")){S.rsui=null;return clearInterval(S.rst)}const e=emi.value.trim(),v=rsGet(e),left=Math.max(0,Math.ceil(RS_WAIT-(Date.now()-v.t)/1000)),max=e&&v.n>=RS_MAX;
   btn.disabled=!e||left>0||max;btn.textContent=max?"ส่งซ้ำครบจำนวนแล้ว":left>0&&e?`ส่งอีกครั้งได้ใน ${left} วินาที`:"ส่งอีเมลยืนยันอีกครั้ง";if(max)st.textContent="ส่งอีเมลซ้ำครบจำนวนแล้ว กรุณาติดต่อเราทาง LINE OA @404peajv"};
  clearInterval(S.rst);S.rst=setInterval(ui,1000);S.rsui=ui;emi.oninput=ui;ui()}
 $("#lf").onsubmit=e=>{e.preventDefault();aRun(async()=>{
  const email=$("#em")?.value.trim(),pw=$("#pw")?.value;
  if(mode==="vf"){const v=rsGet(email);if(!email)throw new Error("กรอกอีเมลที่ใช้สมัครก่อน");if(v.n>=RS_MAX||Date.now()-v.t<RS_WAIT*1000)return;
   const{error}=await sb.auth.resend({type:"signup",email,options:{emailRedirectTo:back}});if(error)throw error;rsSet(email,{t:Date.now(),n:v.n+1});
   $("#rss").textContent="ส่งอีเมลยืนยันอีกครั้งแล้ว (ถ้าอีเมลนี้ยังรอการยืนยัน) ตรวจในสแปมด้วย และรอ 1–5 นาที";return}
  if(mode==="up"){
   if(pw.length<8)throw new Error("รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร");
   if(pw!==$("#pw2").value)throw new Error("รหัสผ่านสองช่องไม่ตรงกัน");
   const{data,error}=await sb.auth.signUp({email,password:pw,options:{emailRedirectTo:back}});if(error)throw error;
   if(data?.session){await boot();return}
   rsSet(email,{t:Date.now(),n:0});login("vf","สมัครสำเร็จ — เราส่งลิงก์ยืนยันไปที่ "+email+" แล้ว (ถ้าเคยสมัครไว้แล้ว ให้กลับไปเข้าสู่ระบบ หรือกด ลืมรหัสผ่าน)",email)}
  else if(mode==="fg"){
   const{error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:back});if(error)throw error;
   login("in","ถ้าอีเมลนี้มีบัญชี เราส่งลิงก์ตั้งรหัสผ่านใหม่ไปให้แล้ว (ดูในสแปมด้วย)")}
  else if(mode==="rec"){
   if(pw.length<8)throw new Error("รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร");
   if(pw!==$("#pw2").value)throw new Error("รหัสผ่านสองช่องไม่ตรงกัน");
   const{error}=await sb.auth.updateUser({password:pw});if(error)throw error;
   REC=false;try{history.replaceState(null,"",location.pathname)}catch(x){}toast("ตั้งรหัสผ่านใหม่แล้ว");await boot()}
  else{const{error}=await sb.auth.signInWithPassword({email,password:pw});if(error){if(/email not confirmed/i.test(error.message||"")){login("vf","บัญชีนี้ยังไม่ได้ยืนยันอีเมล — เปิดลิงก์ในอีเมลที่เราส่งให้ก่อน หรือกดส่งอีเมลยืนยันอีกครั้งด้านล่าง",email);return}throw error}await boot()}
 })}}
let TOK=0;
const IC={home:`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><path d="M14 17h6.5M17.25 13.5v7"/></svg>`,list:`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 3.5h11a1 1 0 0 1 1 1v16l-2.5-1.6-2.5 1.6-2.5-1.6-2.5 1.6-2.5-1.6v-14.4a1 1 0 0 1 1-1z" transform="translate(-0.5 0)"/><path d="M9 8.5h6M9 12.5h6"/></svg>`,more:`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5.5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18.5" cy="12" r="1.4"/></svg>`,scan:`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/><path d="M8 12h8"/></svg>`};
function shell(h){TOK++;closeSheet();const cur=S.v?.v==="scan"?"scan":S.tab,tb=(k,l,ic)=>`<button data-t="${k}" class="${cur===k?"on":""}" aria-label="${l}"><i>${ic}</i><span>${l}</span></button>`;
 app.innerHTML=`<header class="tb"><span class="lg" aria-hidden="true">${IC.list}</span><b>Bill OS</b></header><main>${h}</main><nav class="bn">${tb("home","ภาพรวม",IC.home)}${tb("list","ใบเสร็จ",IC.list)}<button class="scanb${cur==="scan"?" on":""}" data-s="1" aria-label="สแกนใบเสร็จ"><i>${IC.scan}</i><span>สแกน</span></button>${tb("set","เพิ่มเติม",IC.more)}</nav>`;
 document.querySelectorAll("nav [data-t]").forEach(b=>b.onclick=()=>run(()=>go(b.dataset.t)));
 const sb2=document.querySelector("nav [data-s]");if(sb2)sb2.onclick=()=>run(()=>push({v:"scan"}))}
/* ---- v0.7.0 navigation (History API): back button restores period + scroll ---- */
try{history.scrollRestoration="manual"}catch(e){}
function snap(){try{const s={...(history.state||{v:S.tab}),y:window.scrollY};if(s.v==="home"&&S.d)s.d={...S.d};history.replaceState(s,"")}catch(e){log("snap",e)}}
const dOf=t=>t==="home"&&S.d?{...S.d}:undefined;
async function go(t){S.tab=t;snap();if(history.state&&history.state.v===t)history.replaceState({v:t,d:dOf(t)},"");else history.pushState({v:t,d:dOf(t)},"");await render({v:t})}
async function push(d){snap();history.pushState(d,"");await render(d)}
const back=async()=>{if(history.length>1)history.back();else await go(S.tab==="set"?"home":(S.tab||"home"))};
const toList=async()=>{if(history.state?.v==="rcpt")await back();else await go("list")};
const setRid=id=>{try{if(id&&history.state?.v==="rcpt"&&!history.state.id)history.replaceState({...history.state,id},"")}catch(e){}};
const V={scan:()=>scan(),home:async()=>{await home();pendBanner();memCards()},list:()=>list(),set:()=>settings(),rl:d=>recList(d),cat:d=>catView(d),recon:d=>reconView(d),rcpt:d=>form(d.id,{amend:!!d.amend}),pvp:d=>pvProd(d),pvh:d=>pvHist(d),sup:d=>supView(d),pall:d=>pallView(d),supd:d=>supDetail(d)};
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
async function lineDisc(ids){let c=0;for(let i=0;i<ids.length;i+=50){const d=await q(sb.from("receipt_items").select("line_discount").in("receipt_id",ids.slice(i,i+50)).is("deleted_at",null).gt("line_discount",0));d.forEach(x=>c+=cents(x.line_discount))}return c}
async function lns(f,t){let a=[],i=0;for(;;){let y=sb.from("v_spend_lines").select("receipt_id,item_id,split_id,purchase_date,category_id,amount_paid").order("item_id").order("split_id",{nullsFirst:true});
 if(f)y=y.gte("purchase_date",f);if(t)y=y.lte("purchase_date",t);const r=await q(y.range(i,i+999));a=a.concat(r);if(r.length<1000)break;i+=1000}
 const u=uniq(a,x=>x.item_id+"|"+(x.split_id??""));if(u.length!==a.length)log("dup","spend lines de-duplicated: "+(a.length-u.length));return u}
async function fetchIn(tb,cols,ids,col="id"){const ch=[];for(let i=0;i<ids.length;i+=80)ch.push(ids.slice(i,i+80));return(await Promise.all(ch.map(c=>q(sb.from(tb).select(cols).in(col,c))))).flat()}
const sel=(o,v)=>o.map(([k,l])=>`<option value="${k}"${String(k)===String(v)?" selected":""}>${l}</option>`).join("");
const PR=[["today","วันนี้"],["yesterday","เมื่อวาน"],["week","สัปดาห์นี้"],["month","เดือนนี้"],["lastmonth","เดือนที่แล้ว"],["year","ปีนี้"],["ym","เลือกเดือนและปี"],["custom","กำหนดช่วงเอง"],["all","ทั้งหมด"]];
const sum=(a,k)=>a.reduce((s,x)=>s+Number(x[k]||0),0);
const grp=(a,key,val)=>{const m=new Map();a.forEach(x=>{const k=key(x);m.set(k,(m.get(k)||0)+cents(val(x)))});return[...m].map(([k,v])=>[k,v/100]).sort((p,r)=>r[1]-p[1]||String(p[0]).localeCompare(String(r[0])))};
const cntBy=(a,key)=>{const m=new Map();a.forEach(x=>{const k=key(x);m.set(k,(m.get(k)||0)+1)});return m};
const tapW=A=>document.querySelectorAll("[data-a]").forEach(e=>{const fn=()=>run(()=>push(A[+e.dataset.a]));e.onclick=fn;e.onkeydown=ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();fn()}}});
// v0.8.4.3: แถวที่กดเปิดใบเสร็จได้ทั้งแถว แต่มีปุ่มฝังอยู่ (แก้/ระบุปริมาณ/ใช้ค่านี้) — กดพลาดเฉียดปุ่ม (หรือกดขณะปุ่มถูกปิดชั่วคราวตอน run) ต้องไม่ทะลุไปเปิดใบเสร็จ
const nearBtn=(row,ev)=>{if(!ev||ev.clientX==null||(ev.clientX===0&&ev.clientY===0&&ev.detail===0))return false;if(ev.target&&ev.target.closest&&ev.target.closest("button,a,input,select,textarea,label"))return true;const M=22;return[...row.querySelectorAll("button")].some(b=>{const r=b.getBoundingClientRect();return ev.clientX>=r.left-M&&ev.clientX<=r.right+M&&ev.clientY>=r.top-M&&ev.clientY<=r.bottom+M})};
const rowW=()=>document.querySelectorAll("[data-rid]").forEach(e=>{const fn=()=>run(()=>push({v:"rcpt",id:e.dataset.rid}));e.onclick=ev=>{if(nearBtn(e,ev))return;fn()};e.onkeydown=ev=>{if(ev.target!==e)return;if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();fn()}}});
const tbars=(items,tot,A)=>items.map(([label,v,desc])=>{const i=A.push(desc)-1;return `<div class="tap li" role="button" tabindex="0" data-a="${i}"><div class="lr"><span class="ll">${esc(label)}</span><b>${baht(v)}</b><span class="chev">›</span></div><div class="bb"><i style="width:${tot>0?Math.max(0,Math.min(100,Math.round(v/tot*100))):0}%"></i></div></div>`}).join("")||"<p class=mute>ไม่มีข้อมูล</p>";
const WD=["อาทิตย์","จันทร์","อังคาร","พุธ","พฤหัสบดี","ศุกร์","เสาร์"];
const skel=()=>`<div class="card"><div class="sk" style="width:55%"></div><div class="sk"></div><div class="sk" style="width:80%"></div></div><div class="card"><div class="sk" style="width:40%"></div><div class="sk"></div><div class="sk" style="width:70%"></div></div>`;
const catColor=id=>{if(!id)return"var(--cx)";const i=(R.cats||[]).findIndex(c=>c.id===id);return i<0?"var(--cx)":(i<10?`var(--c${i})`:"var(--cx)")};
const hdr=(t,sub,col)=>`<div class="top"><button class="s" id="bkd">‹ กลับ</button></div><h2>${col?`<i class="dot" style="background:${col};margin-right:8px"></i>`:""}${esc(t)}</h2>${sub?`<div class="mute" style="margin:-6px 0 12px">${sub}</div>`:""}`;
const wireBack=()=>{const b=$("#bkd");if(b)b.onclick=()=>run(back)};
const PCH=[["month","เดือนนี้"],["3m","3 เดือน"],["year","ปีนี้"],["all","ทั้งหมด"],["custom","กำหนดเอง"]];
function pcRange(k){const t=today(),[y,m]=t.split("-").map(Number);if(k==="3m"){let yy=y,mm=m-2;if(mm<1){mm+=12;yy--}return[`${yy}-${pad(mm)}-01`,mEnd(y,m)]}return rng({p:k})}
function pcActive(d){if(d.pc==="custom")return"custom";for(const[k]of PCH){if(k==="custom")continue;const[f,t]=pcRange(k);if((d.f||"")===(f||"")&&(d.t||"")===(t||""))return k}return"custom"}
const pchips=d=>{const a=pcActive(d);return `<div class="pdrow"><select id="pcs" class="pill" aria-label="ช่วงเวลา">${PCH.map(([k,l])=>`<option value="${k}"${a===k?" selected":""}>${l}</option>`).join("")}</select></div>${a==="custom"?`<div class="g2 pcc"><label>ตั้งแต่<input id="pcf" type="date" value="${esc(d.f||"")}"></label><label>ถึง<input id="pct" type="date" value="${esc(d.t||"")}"></label></div>`:""}`};
function pchipsW(d){const go2=nd=>{try{history.replaceState({...nd},"")}catch(e){}run(()=>render(nd))};
 const sl=$("#pcs");if(sl)sl.onchange=()=>{const k=sl.value;if(k==="custom"){go2({...d,pc:"custom"});return}const[f,t]=pcRange(k);go2({...d,f,t,pc:undefined})};
 const f=$("#pcf"),t=$("#pct");const ch=()=>{if(f.value&&t.value&&f.value<=t.value)go2({...d,f:f.value,t:t.value,pc:"custom"})};if(f&&t){f.onchange=ch;t.onchange=ch}}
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
function mini(vals,w=320,h=64){const a=vals.map(Number);if(a.length<2||!a.some(v=>v>0))return"";const lo=Math.min(...a),hi=Math.max(...a),sp=hi-lo||1,X=i=>(i*(w-8)/(a.length-1)+4).toFixed(1),Y=v=>(h-6-(v-lo)/sp*(h-16)).toFixed(1),p=a.map((v,i)=>X(i)+","+Y(v)).join(" ");
 return `<svg class="mini" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="mg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><polygon points="4,${h} ${p} ${w-4},${h}" fill="url(#mg)"/><polyline points="${p}" fill="none" stroke="var(--acc)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`}
const ILLU_RCPT=`<svg class="deco" viewBox="0 0 120 120" aria-hidden="true"><circle cx="64" cy="58" r="46" fill="#fff" opacity=".10"/><g transform="rotate(-9 58 56)"><rect x="34" y="22" width="48" height="62" rx="7" fill="#DFF8F0"/><rect x="42" y="33" width="32" height="4" rx="2" fill="#7FCFBE"/><rect x="42" y="42" width="32" height="4" rx="2" fill="#7FCFBE"/><rect x="42" y="51" width="22" height="4" rx="2" fill="#7FCFBE"/><path d="M42 66h30" stroke="#A9DED2" stroke-width="2" stroke-dasharray="3 3"/></g><circle cx="82" cy="82" r="16" fill="#5FE3C8"/><path d="M74 82l6 6 11-12" fill="none" stroke="#0B3D36" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ILLU_BARS=`<svg class="deco" viewBox="0 0 120 120" aria-hidden="true"><circle cx="64" cy="62" r="46" fill="#fff" opacity=".10"/><rect x="34" y="68" width="14" height="22" rx="4" fill="#BFEFE3"/><rect x="54" y="54" width="14" height="36" rx="4" fill="#DFF8F0"/><rect x="74" y="38" width="14" height="52" rx="4" fill="#FFFFFF"/><path d="M30 56l22-14 16 8 28-24" fill="none" stroke="#8CF0D8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M84 26h12v12" fill="none" stroke="#8CF0D8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ILLU_EMPTY=`<svg viewBox="0 0 120 80" width="96" height="64" aria-hidden="true"><rect x="14" y="40" width="16" height="26" rx="5" style="fill:var(--c1)" opacity=".35"/><rect x="38" y="28" width="16" height="38" rx="5" style="fill:var(--c2)" opacity=".5"/><rect x="62" y="18" width="16" height="48" rx="5" style="fill:var(--c3)" opacity=".6"/><path d="M14 30l30-12 24 10 34-18" fill="none" style="stroke:var(--c0)" stroke-width="4" stroke-linecap="round"/></svg>`;
const DECO=`<svg class="deco" viewBox="0 0 120 120" aria-hidden="true"><circle cx="86" cy="34" r="46" fill="#fff" opacity=".06"/><circle cx="104" cy="60" r="30" fill="#fff" opacity=".07"/><g fill="none" stroke="#fff" stroke-width="1.6" opacity=".35" stroke-linecap="round" stroke-linejoin="round"><path d="M70 22h26a2 2 0 0 1 2 2v34l-5-3-5 3-5-3-5 3-5-3-3 2V24a2 2 0 0 1 2-2z"/><path d="M76 33h16M76 41h10"/></g></svg>`;
/* ===== v0.9.6 Dashboard: Donut + legend / Horizontal bar (สีประจำรายการ ตามลำดับยอด — แสดงผลอย่างเดียว ไม่เปลี่ยนการคำนวณ) ===== */
const pcol=i=>i<10?`var(--c${i})`:"var(--cx)";
const baht0=n=>"฿"+Math.round(Number(n||0)).toLocaleString("th-TH");
function donutSvg(rows,base,ctr,lab){const r=44,C=2*Math.PI*r;let off=0;const b=base>0?base:1;
 const seg=rows.map(x=>{if(!(x.v>0))return"";const len=Math.min(C,x.v/b*C),d=Math.max(0,len-(rows.length>1?1.4:0));const el=`<circle cx="60" cy="60" r="${r}" fill="none" style="stroke:${x.c}" stroke-width="16" stroke-dasharray="${d.toFixed(2)} ${(C-d).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 60 60)"/>`;off+=len;return el}).join("");
 return `<svg class="dn-s" viewBox="0 0 120 120" role="img" aria-label="${esc(lab)}"><circle cx="60" cy="60" r="${r}" fill="none" style="stroke:var(--line)" stroke-width="16"/>${seg}<text x="60" y="58" text-anchor="middle" class="dn-t1">${esc(ctr)}</text><text x="60" y="73" text-anchor="middle" class="dn-t2">${esc(lab)}</text></svg>`}
/* items: [label,value,desc] ; other: ยอดที่เหลือ (ไม่แตะต้องได้) ; bars: แสดงแท่งแนวนอนใต้แต่ละแถว */
function donutCard(items,A,{base,ctr,lab,other=0,bars=false}){
 if(!items.length)return"<p class=mute>ไม่มีข้อมูล</p>";
 const rows=items.map(([l,v,desc,col],i)=>({l,v,desc,c:col||pcol(i)}));
 const all=rows.slice();if(other>0.004)all.push({l:"อื่น ๆ",v:other,c:"var(--cx)",desc:null});
 const bs=base>0?base:all.reduce((a,x)=>a+x.v,0),mx=Math.max(0.01,...all.map(x=>x.v));
 const lg=all.map(x=>{const pct=bs>0?Math.round(x.v/bs*1000)/10:0,i=x.desc?A.push(x.desc)-1:null;
  return `<div class="lg${i!=null?" tap":""}"${i!=null?` role="button" tabindex="0" data-a="${i}"`:""}><div class="lr"><span class="ll"><i class="dot" style="background:${x.c}"></i>${esc(x.l)}</span><span class="pc">${pct}%</span><b>${baht(x.v)}</b>${i!=null?'<span class="chev">›</span>':'<span class="chev"></span>'}</div>${bars?`<div class="bb"><i style="width:${Math.max(1,Math.round(x.v/mx*100))}%;background:${x.c}"></i></div>`:""}</div>`}).join("");
 return `<div class="dn">${donutSvg(all,bs,ctr,lab)}<div class="dn-l">${lg}</div></div>`}
function pmOne([l,v,desc],A,pmc){const i=A.push(desc)-1,n=desc.exp?.n??0;return `<div class="tap pm1" role="button" tabindex="0" data-a="${i}"><div class="lr"><span class="ll"><i class="dot" style="background:var(--c0)"></i>${esc(l)}</span><b>${baht(v)}</b><span class="chev">›</span></div><div class="ts mute">ใบเสร็จทั้งหมด ${n} ใบ ชำระด้วยบัญชีนี้บัญชีเดียว</div></div>`}
async function home(){const d=S.d||(S.d={p:"month",m:+today().slice(5,7),y:+today().slice(0,4),f:today(),t:today()});
 const[f,t]=rng(d);shell(loadH("ภาพรวมรายจ่าย"));const my=TOK;let rs,ls,sn;
 try{[rs,ls,sn]=await Promise.all([rcv(f,t,"id,purchased_at,net_total,before_vat_total,vat_total,bill_discount,seller_name_raw,merchant_id,payment_method_id,receipt_no,notes"),lns(f,t),merchFn(f,t)])}catch(e){log("home",e);return errView(e,home)}
 if(my!==TOK)return;
 let ld=null;try{ld=await lineDisc([...new Set(rs.map(x=>x.id))])}catch(e){log("disc",e)}
 if(my!==TOK)return;
 const tot=sumC(rs,x=>x.net_total),vat=sumC(rs,x=>x.vat_total),bef=sumC(rs,x=>x.before_vat_total??(Number(x.net_total||0)-Number(x.vat_total||0))),nr=new Set(rs.map(x=>x.id)).size;
 const cn=Object.fromEntries(R.cats.map(c=>[c.id,c.name])),pn=Object.fromEntries(R.pms.map(p=>[p.id,p.name]));
 const bycat=grp(ls,x=>x.category_id||"",x=>x.amount_paid),catSum=sumC(ls,x=>x.amount_paid);
 const pmc=cntBy(rs,x=>x.payment_method_id||""),stk=x=>sn(x),stc=cntBy(rs,stk);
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
 const catItems=bycat.map(([k,v])=>{const l=cn[k]||"ไม่ระบุหมวด";return[l,v,{v:"cat",f,t,cat:k,name:l,exp:v},catColor(k)]});
 const pmItems=bypm.map(([k,v])=>{const l=pn[k]||"ไม่ระบุบัญชี";return[l,v,{v:"rl",title:"ใบเสร็จ — "+l,sub:"บัญชี: "+l,f,t,pm:k,exp:{n:pmc.get(k)||0,t:v}}]});
 const stItems=bystore.map(([k,v])=>[k,v,{v:"rl",title:"ใบเสร็จ — "+k,sub:"ร้าน: "+k,f,t,store:k,exp:{n:stc.get(k)||0,t:v}}]);
 const bdisc=sumC(rs,x=>x.bill_discount),spk=mini(keys.map(k=>m[k]||0));
 shell(`<div class="hero-c">${ILLU_RCPT}<div class="hc-top"><span class="hc-l">รายจ่ายรวม (จ่ายจริง)</span><select id="dp" class="pill" aria-label="ช่วงเวลา">${sel(PR,d.p)}</select></div>
 <div class="hc-n num">${baht(tot)}</div><div class="hc-s">${f?th(f)+" – "+th(t):"ทุกช่วงเวลา"} · ${nr} ใบเสร็จ</div>${spk}
 ${d.p==="ym"?`<div class="g2 hc-in"><label>เดือน<select id="dm">${sel(MN.map((n,i)=>[i+1,n]),d.m)}</select></label><label>ปี (พ.ศ.)<select id="dy">${sel(yrs,d.y)}</select></label></div>`:""}${d.p==="custom"?`<div class="g2 hc-in"><label>ตั้งแต่<input id="df" type="date" value="${d.f}"></label><label>ถึง<input id="dt" type="date" value="${d.t}"></label></div>`:""}
 <div class="hc-f"><span>เฉพาะใบเสร็จที่ยืนยันแล้ว · วันที่ซื้อเวลาไทย</span><span class="hc-lk tap" role="button" tabindex="0" data-a="${kA}">ดูใบเสร็จ ›</span></div></div>
 <div class="tiles"><div class="tile t-info tap" role="button" tabindex="0" data-a="${kB}"><div class="tl">จำนวนใบเสร็จ <span class="chev">›</span></div><div class="tv num">${nr}</div></div>
 <div class="tile t-lav"><div class="tl">ก่อน VAT</div><div class="tv num">${baht(bef)}</div><div class="ts">VAT ${baht(vat)}</div></div>
 <div class="tile t-amb"><div class="tl">ส่วนลดรวม</div><div class="tv num">${baht(ld==null?bdisc:bdisc+ld/100)}</div><div class="ts">${ld==null?"ส่วนลดท้ายบิล":`(รายสินค้า ${baht(ld/100)} + ท้ายบิล ${baht(bdisc)})`}</div></div></div>
 ${S.noPrice?"":`<div class="card ptk" id="ptrk"><div class="lr"><b>ติดตามราคาวัตถุดิบ</b><span class="mute">ราคาเฉลี่ยต่อหน่วย</span></div><div class="mute" style="padding:8px 0">กำลังโหลด…</div></div>`}
 ${keys.length?`<div class="card"><b>${kind==="d"?"รายวัน":"รายเดือน"}</b> <span class="mute">แตะแท่งกราฟเพื่อดูรายละเอียด</span>${chart(m,keys,lab)}</div>`:""}
 <div class="card"><b>แยกตามหมวดหมู่</b> <span class="mute">แตะเพื่อดูรายการสินค้า</span>${donutCard(catItems,A,{base:catSum,ctr:baht0(catSum),lab:"รวมทุกหมวด"})}${warn}</div>
 <div class="card tap" role="button" tabindex="0" data-a="${ai({v:"sup",f,t})}"><div class="lr"><span class="ll"><b>ผู้ขาย</b> <span class="mute">ยอดจัดซื้อ สัดส่วน เปรียบเทียบราคา</span></span><span class="chev">›</span></div></div><div class="card"><b>แยกตามบัญชีที่ใช้ชำระ</b>${pmItems.length===1?pmOne(pmItems[0],A,pmc):donutCard(pmItems,A,{base:tot,ctr:baht0(tot),lab:"จ่ายจริง"})}</div><div class="card"><b>แยกตามร้านค้า (10 อันดับ)</b>${donutCard(stItems,A,{base:tot,ctr:baht0(tot),lab:"จ่ายจริง",other:Math.round((cents(tot)-stItems.reduce((a,x)=>a+cents(x[1]),0)))/100,bars:true})}</div><p class="mute" style="text-align:center">Bill OS v${esc(C.VERSION)}</p>`);
 tapW(A);priceTrack(ls,f,t);
 document.querySelectorAll(".cb").forEach(e=>{const fn=()=>{const k=e.dataset.k,s=SH[k];if(!s)return;document.querySelectorAll(".cb").forEach(x=>x.classList.toggle("sel",x===e));
  sheet(`<div class="mute">${esc(s.title)}</div><div class="big">${baht(s.v)}</div><div>${s.n?s.n+" ใบเสร็จ":(kind==="d"?"ไม่มีรายจ่ายในวันนี้":"ไม่มีรายจ่ายในเดือนนี้")}</div><div class="bar">${s.n?`<button class="p" id="shg">${kind==="d"?"ดูใบเสร็จของวันนี้":"ดูใบเสร็จของเดือนนี้"}</button>`:""}<button class="s" id="shx">ปิด</button></div>`,el=>{const g=el.querySelector("#shg");if(g)g.onclick=()=>run(()=>push(s.desc));el.querySelector("#shx").onclick=closeSheet})};
  e.onclick=fn;e.onkeydown=ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();fn()}}});
 $("#dp").onchange=e=>{d.p=e.target.value;snap();run(home)};
 if($("#dm")){$("#dm").onchange=e=>{d.m=+e.target.value;snap();run(home)};$("#dy").onchange=e=>{d.y=+e.target.value;snap();run(home)}}
 if($("#df")){$("#df").onchange=e=>{d.f=e.target.value||d.f;snap();run(home)};$("#dt").onchange=e=>{d.t=e.target.value||d.t;snap();run(home)}}}

/* ===== v0.9.5 Membership / Business Journey / ส่งออก CSV (แอปแสดงผลเท่านั้น — การบังคับอยู่ที่เซิร์ฟเวอร์) ===== */
const JM=[["m1","สแกนใบเสร็จใบแรกและกดยืนยัน"],["m2","ยืนยันใบเสร็จครบ 5 ใบ"],["m3","มีสินค้าชื่อเดียวกันอยู่ในใบเสร็จ 2 ใบขึ้นไป"],["m4","ซื้อจากผู้ขาย 2 ราย (ถ้าซื้อร้านเดียว ยืนยันครบ 8 ใบแทนได้)"],["m5","เปิดดูรายงานภาพรวม"]];
const dTh=t=>{try{return th(bk(t).slice(0,10))}catch(e){return""}};
function memHtml(m){const pct=m.quota?Math.min(100,Math.round((m.used||0)/m.quota*100)):0;
 const bar=m.quota!=null?`<div class="bb"><i style="width:${pct}%"></i></div><div class="ts">สแกนเหลือ <b>${m.remaining}</b> จาก ${m.quota}${m.cycle_ends_at&&m.state==="member"?` · รอบนี้สิ้นสุด ${dTh(m.cycle_ends_at)}`:""}</div>`:"";
 if(m.state==="trial"){const d=Math.max(0,Math.ceil((new Date(m.ends_at)-Date.now())/864e5));return `<div class="tile t-info mem"><div class="tl">ทดลองใช้ฟรี · เหลือ ${d} วัน</div>${bar}</div>`}
 if(m.state==="member")return `<div class="tile ${pct>=80?"t-warn":"t-good"} mem"><div class="tl">สมาชิก${m.plan==="annual"?"รายปี":"รายเดือน"} · ใช้ได้ถึง ${dTh(m.ends_at)}</div>${bar}${pct>=100?`<div class="ts">โควตาสแกนรอบนี้เต็มแล้ว กรอกเอง/แก้ไขได้ตามปกติ</div>`:pct>=80?`<div class="ts">ใช้โควตาสแกนไปแล้ว ${pct}%</div>`:""}</div>`;
 if(m.state==="expired"||m.state==="none")return `<div class="tile t-cost mem"><div class="tl">สมาชิกหมดอายุ</div><div class="ts">ดูและส่งออกข้อมูลเดิมได้ · สแกน เพิ่ม และแก้ไขใบเสร็จไม่ได้</div><button class="s sm" id="mrn">วิธีต่ออายุ</button></div>`;
 return""}
function journeyHtml(j,m){if(m.state!=="trial")return"";const can=j.done===5&&!j.bonus_claimed,left=5-j.done;
 const sub=j.bonus_claimed?"รับโบนัสแล้ว ขอบคุณที่ใช้ Bill OS":can?"ครบทุกภารกิจแล้ว! รับโบนัสได้เลย":`อีก ${left} ภารกิจ รับสิทธิ์ใช้งานฟรีเพิ่ม 3 วัน`;
 return `<details class="card jny" open><summary><span class="jic"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/></svg></span><span class="jt"><b>Business Journey</b><span class="mute">${sub}</span></span><span class="tag jn">${j.done}/5</span></summary>
 <div class="jbar"><i style="width:${j.done*20}%"></i></div>
 ${JM.map(([k,l])=>`<div class="jm ${j[k]?"ok":""}"><span class="jck" aria-hidden="true">${j[k]?"✓":""}</span><span>${l}</span></div>`).join("")}
 <div class="mute" style="font-size:12.5px;margin-top:6px">ทำได้จากการใช้งานปกติ ไม่ต้องสร้างข้อมูลเทียม · ครบ 5 ภารกิจรับโบนัส +3 วัน และ +10 สแกน (รับได้ครั้งเดียว)</div>
 ${can?`<div class="bar"><button class="p" id="jbn">รับโบนัส +3 วัน +10 สแกน</button></div>`:""}</details>`}
async function memCards(){const my=TOK;try{
  if(!S.rep){S.rep=1;try{await q(sb.rpc("journey_log_report_opened",{p_ws:S.ws}))}catch(e){log("rep",e)}}
  const m=await q(sb.rpc("membership_state",{p_ws:S.ws}));S.mem=m;if(my!==TOK)return;
  let j=null;if(m.state==="trial"){try{j=await q(sb.rpc("journey_status",{p_ws:S.ws}))}catch(e){log("jny",e)}}
  if(my!==TOK||$("#memc"))return;const h=document.querySelector(".hero-c");if(!h)return;
  const el=document.createElement("div");el.id="memc";el.innerHTML=memHtml(m)+(j?journeyHtml(j,m):"");if(!el.innerHTML.trim())return;h.after(el);
  const b=$("#jbn");if(b)b.onclick=()=>run(async()=>{await q(sb.rpc("claim_journey_bonus",{p_ws:S.ws}));toast("รับโบนัสแล้ว +3 วัน +10 สแกน");el.remove();await memCards()});
  const r=$("#mrn");if(r)r.onclick=renewSheet;
 }catch(e){log("mem",e)}}
function renewSheet(){sheet(`<b>ต่ออายุสมาชิก</b><p>รายเดือน 149 บาท · รายปี 1,490 บาท ชำระผ่าน PromptPay แล้วแจ้งผู้ดูแลระบบเพื่อเปิดสิทธิ์ ข้อมูลเดิมของคุณยังอยู่ครบและส่งออกได้ตลอด</p><div class="bar"><button class="s" id="shx">ปิด</button></div>`,el2=>el2.querySelector("#shx").onclick=closeSheet)}
async function memNow(){try{S.mem=await q(sb.rpc("membership_state",{p_ws:S.ws}))}catch(e){log("mem",e)}return S.mem}
function csvCell(v){if(v==null)return"";if(typeof v==="number")return String(v);let t=String(v);if(/^[=+\-@\t\r]/.test(t))t="'"+t;return /[",\r\n]/.test(t)?'"'+t.replace(/"/g,'""')+'"':t}
const csvText=(head,rows)=>"\ufeff"+[head,...rows].map(r=>r.map(csvCell).join(",")).join("\r\n")+"\r\n";
async function csvPage(tbl,cols,ord){const out=[];for(let a=0;;a+=1000){const d=await q(sb.from(tbl).select(cols).eq("workspace_id",S.ws).is("deleted_at",null).order(ord).range(a,a+999));out.push(...d);if(d.length<1000)break}return out}
function csvDownload(name,text){const u=URL.createObjectURL(new Blob([text],{type:"text/csv;charset=utf-8"})),a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4e4)}
async function exportCsv(kind){const[rs,ms]=await Promise.all([csvPage("receipts","id,purchased_at,seller_name_raw,merchant_id,receipt_no,status,payment_method_id,before_vat_total,vat_total,bill_discount,net_total,notes","id"),q(sb.from("merchants").select("id,name").eq("workspace_id",S.ws).limit(5000)).catch(()=>[])]);
 const mn=Object.fromEntries(ms.map(x=>[x.id,x.name])),pn=Object.fromEntries(R.pms.map(p=>[p.id,p.name])),day=t=>t?bk(t).slice(0,10):"",rm=Object.fromEntries(rs.map(r=>[r.id,r])),sell=r=>(r.merchant_id&&mn[r.merchant_id])||r.seller_name_raw||"";
 const stamp=bk(Date.now()).slice(0,10);
 if(kind==="receipts"){const rows=[...rs].sort((a,b)=>String(a.purchased_at).localeCompare(String(b.purchased_at))).map(r=>[day(r.purchased_at),sell(r),r.receipt_no,ST[r.status]||r.status,pn[r.payment_method_id]||"",r.before_vat_total==null?"":Number(r.before_vat_total),r.vat_total==null?"":Number(r.vat_total),Number(r.bill_discount||0),r.net_total==null?"":Number(r.net_total),r.notes]);
  csvDownload(`bill-os-receipts-${stamp}.csv`,csvText(["วันที่ซื้อ","ผู้ขาย","เลขที่ใบเสร็จ","สถานะ","บัญชีที่ชำระ","ก่อน VAT","VAT","ส่วนลดท้ายบิล","ยอดจ่ายจริง","หมายเหตุ"],rows));return rows.length}
 const its=await csvPage("receipt_items","receipt_id,line_no,raw_name,qty,raw_unit,unit_price,line_discount,net_amount,vat_amount","receipt_id");
 const rows=its.filter(i=>rm[i.receipt_id]).sort((a,b)=>String(rm[a.receipt_id].purchased_at).localeCompare(String(rm[b.receipt_id].purchased_at))||a.line_no-b.line_no).map(i=>{const r=rm[i.receipt_id];return[day(r.purchased_at),sell(r),r.receipt_no,ST[r.status]||r.status,i.line_no,i.raw_name,i.qty==null?"":Number(i.qty),i.raw_unit,i.unit_price==null?"":Number(i.unit_price),Number(i.line_discount||0),i.net_amount==null?"":Number(i.net_amount),i.vat_amount==null?"":Number(i.vat_amount)]});
 csvDownload(`bill-os-items-${stamp}.csv`,csvText(["วันที่ซื้อ","ผู้ขาย","เลขที่ใบเสร็จ","สถานะ","ลำดับ","ชื่อสินค้า","จำนวน","หน่วย","ราคาต่อหน่วย","ส่วนลดรายสินค้า","ยอดสุทธิ","VAT"],rows));return rows.length}

/* ---- drill-down: receipts list (daily/monthly bar, count/total cards, payment account, store) ---- */
/* v0.9.8: ชื่อร้านบน Dashboard = ชื่อผู้ขายชุดเดียวกับหน้า "ผู้ขาย" (v_supplier_lines: รวมผู้ขาย/เลขผู้เสียภาษีแล้ว) ถ้าใบเสร็จไม่มีในมุมมองนั้นให้ใช้ชื่อบนใบเสร็จ — ไม่แก้ข้อมูลใบเสร็จ */
async function merchFn(f,t){const mp=new Map();try{for(const l of await supLines(f,t))if(l.receipt_id&&l.supplier_name&&!mp.has(l.receipt_id))mp.set(l.receipt_id,String(l.supplier_name).trim())}catch(e){log("merch",e)}
 return x=>mp.get(x.id)||(x.seller_name_raw||"ไม่ระบุร้าน").trim()}
async function recList(d){shell(hdr(d.title,esc(perTx(d))+(d.sub?" · "+esc(d.sub):""))+skel());wireBack();const my=TOK;let rs;
 let sn=null;try{[rs,sn]=await Promise.all([rcv(d.f,d.t,"id,purchased_at,net_total,seller_name_raw,merchant_id,payment_method_id,receipt_no,notes"),d.store!=null?merchFn(d.f,d.t):null])}catch(e){log("rl",e);return errView(e,()=>recList(d))}
 if(my!==TOK)return;
 if(d.pm!=null)rs=rs.filter(x=>(x.payment_method_id||"")===d.pm);
 if(d.store!=null)rs=rs.filter(x=>sn(x)===d.store);
 rs=[...rs].sort((a,b)=>new Date(b.purchased_at)-new Date(a.purchased_at)||String(a.id).localeCompare(String(b.id)));
 const n=rs.length,tot=sumC(rs,x=>x.net_total),pn=Object.fromEntries(R.pms.map(p=>[p.id,p.name]));
 const chk=d.exp?(d.exp.n===n&&cents(d.exp.t)===cents(tot)?`<div class="okl">✓ ตรงกับ Dashboard (${d.exp.n} ใบ · ${baht(d.exp.t)})</div>`:`<div class="warn">⚠ ไม่ตรงกับ Dashboard (Dashboard: ${d.exp.n} ใบ · ${baht(d.exp.t)}) ข้อมูลอาจเปลี่ยนหลังเปิด Dashboard ให้กลับไปที่ Dashboard แล้วเปิดใหม่</div>`):"";
 shell(hdr(d.title,esc(perTx(d))+(d.sub?" · "+esc(d.sub):""))+`<div class="card"><b>${n} ใบเสร็จ</b> · ยอดรวม <b>${baht(tot)}</b>${chk}</div>`+(n?`<div class="card">${rs.map(r=>`<div class="row tap" role="button" tabindex="0" data-rid="${r.id}"><div style="min-width:0;word-break:break-word">${esc(r.seller_name_raw||"(ไม่ระบุร้าน)")}<div class="mute">${th(bk(r.purchased_at).slice(0,10))} ${bk(r.purchased_at).slice(11,16)} · ${esc(pn[r.payment_method_id]||"ไม่ระบุบัญชี")}${r.receipt_no?" · เลขที่ "+esc(r.receipt_no):""}</div></div><div style="text-align:right;white-space:nowrap">${baht(r.net_total)}<span class="chev">›</span></div></div>`).join("")}</div>`:`<div class="card"><p class="mute">ไม่พบใบเสร็จที่ยืนยันแล้วในเงื่อนไขนี้</p></div>`));
 wireBack();rowW()}

/* ---- drill-down: items of one category ---- */
async function catView(d){if(d.tab==="pv")return pvView(d);if(d.tab==="price")return priceView(d);const sub=esc(perTx(d));shell(hdr("หมวด: "+d.name,sub,catColor(d.cat))+catTabs(d)+skel());wireBack();tabsW(d);const my=TOK;let ls,its,rcs,mine;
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
 shell(hdr("หมวด: "+d.name,sub,catColor(d.cat))+catTabs(d)+`<div class="card"><b>${mine.length} รายการ</b> จาก ${nr} ใบเสร็จ · รวม <b>${baht(tot)}</b>${chk}</div>${bw}`+(mine.length?`<div class="card">${mine.map(x=>{const r=rm[x.receipt_id]||{},it=im[x.item_id];return `<div class="row tap" role="button" tabindex="0" data-rid="${x.receipt_id}"><div style="min-width:0;word-break:break-word">${esc(it?.raw_name||"(ไม่พบชื่อสินค้า)")}${x.split_id?' <span class="tag">แบ่งรายการ</span>':""}<div class="mute">${th(String(x.purchase_date).slice(0,10))} · ${esc(r.seller_name_raw||"ไม่ระบุร้าน")}${r.receipt_no?" · เลขที่ "+esc(r.receipt_no):""}${badS.has(x.receipt_id)?" · ⚠ ยอดใบเสร็จไม่ตรง":""}</div></div><div style="text-align:right;white-space:nowrap">${baht(x.amount_paid)}<span class="chev">›</span></div></div>`}).join("")}</div>`:`<div class="card"><p class="mute">ไม่มีรายการในหมวดนี้ในช่วงเวลาที่เลือก</p></div>`));
 wireBack();tabsW(d);rowW()}

/* ================= v0.8.0 Purchase Volume Analytics ================= */
const fmtN=x=>Number(x||0).toLocaleString("th-TH",{maximumFractionDigits:3});
const pct=(a,b)=>b>0?Math.round(a/b*100):0;
const LBL=["ชิ้น","ใบ","ฟอง","แผ่น","ขวด","ถุง","ซอง","แพ็ค","กล่อง"];
const catTabs=d=>`<div class="tabs"><button data-tab="items" class="${d.tab==="pv"||d.tab==="price"?"":"on"}">รายการจัดซื้อ</button><button data-tab="pv" class="${d.tab==="pv"?"on":""}">ปริมาณจัดซื้อ</button><button data-tab="price" class="${d.tab==="price"?"on":""}">ราคา</button></div>`;
const tabsW=d=>document.querySelectorAll(".tabs [data-tab]").forEach(b=>b.onclick=()=>{const nd={...d};if(b.dataset.tab==="pv"||b.dataset.tab==="price")nd.tab=b.dataset.tab;else delete nd.tab;try{history.replaceState({...nd},"")}catch(e){}run(()=>render(nd))});
const qtyTxt=q=>q?[q.weight_kg!=null?fmtN(q.weight_kg)+" กก.":"",q.volume_l!=null?fmtN(q.volume_l)+" ลิตร":"",q.pieces!=null?fmtN(q.pieces)+" "+(q.piece_label||"ชิ้น"):""].filter(Boolean).join(" + "):"";
const sumTxt=(w,v,p)=>[w>0?fmtN(w)+" กก.":"",v>0?fmtN(v)+" ลิตร":"",...Object.entries(p||{}).map(([k,x])=>fmtN(x)+" "+k)].filter(Boolean).join(" · ")||"–";
const ST2={auto:["ระบบอ่านอัตโนมัติ","t-auto"],confirmed:["ผู้ใช้ยืนยันแล้ว","ok"],pack:["ใช้ขนาดบรรจุที่เคยยืนยัน","t-auto"],pending:["รอตรวจสอบ","t-pend"],excluded:["ไม่นับ",""]};
const stTag=s=>`<span class="tag ${ST2[s][1]}">${ST2[s][0]}</span>`;
const needMig=e=>/receipt_item_quantities|ingredient_group|qty_mode|PGRST20|schema cache|does not exist/i.test(e?.message||"");
// v0.8.4.4: products.price_unit (migration 018) — ถ้ายังไม่ได้รัน 018 ให้ใช้ระบบเดิมต่อโดยไม่แสดงช่องตั้งหน่วย
async function loadProducts(){if(!S.noPU){try{return await q(sb.from("products").select("id,name,ingredient_group,base_unit_id,price_unit").is("deleted_at",null).limit(1000))}catch(e){if(/price_unit/i.test(e?.message||""))S.noPU=true;else throw e}}
 return q(sb.from("products").select("id,name,ingredient_group,base_unit_id").is("deleted_at",null).limit(1000))}
async function pvLoad(d){const ls=await lns(d.f,d.t),mine=ls.filter(x=>(x.category_id||"")===d.cat),iids=[...new Set(mine.map(x=>x.item_id))],rids=[...new Set(mine.map(x=>x.receipt_id))];
 const[items,receipts,overlays,aliases,products,units,merchants]=await Promise.all([fetchIn("receipt_items","id,receipt_id,raw_name,qty,size_text",iids),fetchIn("receipts","id,seller_name_raw,receipt_no,merchant_id",rids),
  fetchIn("receipt_item_quantities","id,receipt_item_id,receipt_id,status,weight_kg,volume_l,pieces,piece_label,source,basis,note",iids,"receipt_item_id"),
  q(sb.from("product_aliases").select("id,product_id,alias_text,pack_qty,pack_unit_id,qty_mode,status").limit(1000)),
  loadProducts(),
  q(sb.from("units").select("id,code,kind,name_th").is("deleted_at",null)),
  q(sb.from("merchants").select("id,name,merged_into").limit(2000)).catch(e=>{log("merchants",e);return[]})]);
 return{mine,units,products,aliases,model:buildModel({lines:mine,items,receipts,overlays,aliases,products,units,merchants})}}
async function pvLoadSafe(d){try{return await pvLoad(d)}catch(e){log("pv",e);throw needMig(e)?new Error("ยังไม่ได้รัน migration 012/014 (ปริมาณจัดซื้อ / ประเภทการซื้อ) ใน Supabase หรือโครงสร้างไม่ตรง ("+(e.message||"")+")"):e}}
const reload=async()=>{const y=window.scrollY;await render(S.v);window.scrollTo(0,y)};
const upsertQ=async rows=>{for(let i=0;i<rows.length;i+=100)await q(sb.from("receipt_item_quantities").upsert(rows.slice(i,i+100),{onConflict:"receipt_item_id"}));await syncPrice(rows.map(r=>r.receipt_id))};
/* ===== v0.8.3 ประวัติราคา: sync ไม่เคยบล็อกการบันทึก/ยืนยัน — ล้มเหลวแล้วแจ้ง และซ่อมได้จากแท็บ ราคา โดยไม่ต้องยืนยันใบเสร็จใหม่ ===== */
const noPriceMig=e=>/sync_price_history|price_history_status|receipt_item_products|v_price_points|schema cache|Could not find|does not exist/i.test(e?.message||"");
async function syncPrice(ids){if(S.noPrice)return false;try{const a=[...new Set((ids||[]).filter(Boolean))];await q(sb.rpc("sync_price_history",{p_workspace_id:S.ws,p_receipt_ids:a.length?a:null}));S.syncFail=false;return true}
 catch(e){log("sync",e);if(noPriceMig(e)){S.noPrice=true;return false}S.syncFail=true;S.syncWarn=Date.now();toast("บันทึกแล้ว แต่อัปเดตประวัติราคาไม่สำเร็จ — กด อัปเดตประวัติราคา ที่แท็บ ราคา (ไม่ต้องยืนยันใบเสร็จใหม่)");return false}}
async function pageAll(mk){const out=[];for(let i=0;;i+=1000){const r=await q(mk().range(i,i+999));out.push(...r);if(r.length<1000)break}return out}
async function linkRows(rows){for(let i=0;i<rows.length;i+=100)await q(sb.from("receipt_item_products").upsert(rows.slice(i,i+100).map(x=>({workspace_id:S.ws,receipt_id:x.receipt_id,receipt_item_id:x.receipt_item_id,product_id:x.product_id,source:x.source||"mapping"})),{onConflict:"receipt_item_id"}))}
// ผูกรายการของใบเสร็จใบเดียวกับสินค้าที่มี alias ยืนยันแล้ว (ไม่ทับลิงก์เดิมที่ผู้ใช้ผูกไว้)
async function autoLink(rid){if(S.noPrice)return;try{const[its,als,ex,prs]=await Promise.all([q(sb.from("receipt_items").select("id,receipt_id,raw_name").eq("receipt_id",rid).is("deleted_at",null)),q(sb.from("product_aliases").select("product_id,alias_text,status").limit(1000)),q(sb.from("receipt_item_products").select("receipt_item_id").eq("receipt_id",rid)),loadProducts()]);
 const pidOf=nameResolver(prs,als);const have=new Set(ex.map(x=>x.receipt_item_id));
 const rows=its.filter(i=>!have.has(i.id)&&pidOf(i.raw_name)).map(i=>({receipt_id:rid,receipt_item_id:i.id,product_id:pidOf(i.raw_name),source:"alias_auto"}));if(rows.length)await linkRows(rows)}
 catch(e){log("autolink",e);if(noPriceMig(e))S.noPrice=true}}
// รายการในใบเสร็จที่ยืนยันแล้วทั้งหมดที่ชื่อตรงกับชื่อที่ผูก และยังไม่ผูก/ผูกกับสินค้าอื่น
async function linkCandidates(variants,pid){const keys=new Set(variants.map(normKey));const rs=await pageAll(()=>sb.from("receipts").select("id").eq("status","confirmed").is("deleted_at",null).order("id"));
 const its=(await fetchIn("receipt_items","id,receipt_id,raw_name,deleted_at",rs.map(r=>r.id),"receipt_id")).filter(i=>!i.deleted_at&&keys.has(normKey(i.raw_name)));
 const lk=await fetchIn("receipt_item_products","receipt_item_id,product_id",its.map(i=>i.id),"receipt_item_id"),lm=new Map(lk.map(x=>[x.receipt_item_id,x.product_id]));
 const todo=its.filter(i=>lm.get(i.id)!==pid);return{rows:todo.map(i=>({receipt_id:i.receipt_id,receipt_item_id:i.id,product_id:pid,source:"mapping",from:lm.get(i.id)||null})),moved:todo.filter(i=>lm.has(i.id)).length}}
const rowOf=(rec,v)=>({workspace_id:S.ws,receipt_id:rec.receipt_id,receipt_item_id:rec.item_id,status:"confirmed",weight_kg:v.weight_kg??null,volume_l:v.volume_l??null,pieces:v.pieces??null,piece_label:v.pieces!=null?(v.piece_label||"ชิ้น"):null,source:v.source,basis:v.basis||null,auto_snapshot:rec.auto||null,note:v.note||null});
async function confirmAuto(recs,label){const a=recs.filter(r=>r.state==="auto");if(!a.length)return toast("ไม่มีรายการที่ระบบอ่านอัตโนมัติ");
 if(!window.confirm(`ยืนยันปริมาณ ${a.length} รายการ${label?" ของ "+label:""} ตามที่ระบบอ่านได้?\nค่าจะถูกบันทึกเป็น "ผู้ใช้ยืนยันแล้ว" แยกจากข้อมูลใบเสร็จต้นฉบับ (ไม่แก้ยอดเงิน/VAT/ส่วนลด)`))return;
 await upsertQ(a.map(r=>rowOf(r,{...r.q,source:"auto_confirmed",basis:r.basis})));toast(`ยืนยันแล้ว ${a.length} รายการ`);await reload()}
function covCard(m,tot,exp){const T=m.totals;const chk=exp==null?"":cents(exp)===cents(tot)?`<div class="okl">✓ มูลค่ารวม ${baht(tot)} ตรงกับยอดหมวดบน Dashboard</div>`:`<div class="warn">⚠ มูลค่ารวมไม่ตรง Dashboard (${baht(exp)} / ${baht(tot)}) ข้อมูลอาจเปลี่ยน ให้กลับไปเปิดใหม่</div>`;
 return `<div class="card"><b>ปริมาณจัดซื้อ</b> <span class="mute">ไม่ใช่ปริมาณการใช้จริงหรือสต็อกคงเหลือ</span>
 <div class="g2 pvs"><div><div class="mute">น้ำหนักที่ซื้อรวม</div><div class="big2">${fmtN(T.weight)} <small>กก.</small></div></div><div><div class="mute">ปริมาตรที่ซื้อรวม</div><div class="big2">${fmtN(T.volume)} <small>ลิตร</small></div></div></div>
 <div class="mute">จำนวนสินค้าแยกตามหน่วย</div><div>${Object.keys(T.pieces).length?Object.entries(T.pieces).map(([k,v])=>`<span class="tag">${fmtN(v)} ${esc(k)}</span>`).join(" "):"<span class=mute>–</span>"}</div>
 <div class="cov"><div class="mute" style="margin-top:10px">ความครอบคลุมของข้อมูลปริมาณ</div><div class="bb"><i style="width:${pct(T.knownC,T.amountC)}%"></i></div>
 <div>ทราบปริมาณ <b>${T.nKnown}</b> จาก ${T.nItems} รายการ (${pct(T.nKnown,T.nItems)}%) · มูลค่า <b>${baht(T.knownC/100)}</b> จาก ${baht(T.amountC/100)} (${pct(T.knownC,T.amountC)}%)</div>
 <div class="mute">ระบบอ่านอัตโนมัติ ${T.auto} · ใช้ขนาดบรรจุที่เคยยืนยัน ${T.pack} · ผู้ใช้ยืนยันแล้ว ${T.confirmed} · <b>รอตรวจสอบ ${T.pending}</b> · ไม่นับ ${T.excluded}</div>
 ${T.pending?`<div class="mute" style="margin-top:6px">ปริมาณรวมนับเฉพาะรายการที่ทราบปริมาณ · ยังไม่ทราบ ${T.pending} รายการ (${baht(m.items.filter(r=>r.state==="pending").reduce((a,r)=>a+r.amountC,0)/100)}) ไม่ได้นับเป็นศูนย์</div>`:""}</div>${chk}
 </div>`}
async function pvView(d){const sub=esc(perTx(d)),head=hdr("หมวด: "+d.name,sub,catColor(d.cat))+catTabs(d);shell(head+skel());wireBack();tabsW(d);const my=TOK;let r;
 try{r=await pvLoadSafe(d)}catch(e){return errView(e,()=>pvView(d))}
 if(my!==TOK)return;S.pvr={d,r};drawPv()}
function drawPv(){const{d,r}=S.pvr,m=r.model,DC=dupClusters(m.products),DUPK=new Set(DC.flatMap(c=>c.members.map(p=>p.key))),SEL=S.pvSel||new Set(),open=S.pvOpen||(S.pvOpen={}),tot=sumC(r.mine,x=>x.amount_paid),A=[],ai=x=>A.push(x)-1;
 const g=m.groups.map(G=>{const o=!!open[G.name];return `<div class="card grp"><div class="tap li gtog" role="button" tabindex="0" data-g="${esc(G.name)}"><div class="lr"><span class="ll"><b>${esc(G.name)}</b> <span class="mute">${G.products.length} สินค้า</span></span><b>${baht(G.amountC/100)}</b><span class="chev">${o?"⌄":"›"}</span></div><div class="mute">${esc(sumTxt(G.weight,G.volume,G.pieces))}${G.pending?` · <span class="t-pend-txt">รอตรวจสอบ ${G.pending}</span>`:""}</div></div>
 ${o?G.products.map(p=>{const k=ai({v:"pvp",f:d.f,t:d.t,cat:d.cat,name:d.name,exp:d.exp,key:p.key});return `<div class="tap li prow${SEL.has(p.key)?" sel":""}" role="button" tabindex="0" data-a="${k}" data-pk="${esc(p.key)}">${S.pvSel?`<span class="ck" aria-hidden="true">${SEL.has(p.key)?"☑":"☐"}</span>`:""}<div class="lr"><span class="ll">${esc(p.name)}${DUPK.has(p.key)?' <span class="tag t-pend">อาจซ้ำ</span>':""}</span><b>${baht(p.amountC/100)}</b><span class="chev">›</span></div><div class="mute">${esc(sumTxt(p.weight,p.volume,p.pieces))} · ซื้อ ${p.nReceipts} ครั้ง${p.avgKg!=null?" · เฉลี่ย "+baht(p.avgKg)+"/กก.":""}${p.avgL!=null?" · เฉลี่ย "+baht(p.avgL)+"/ลิตร":""}${Object.entries(p.avgPc).map(([k2,v])=>" · "+baht(v)+"/"+esc(k2)).join("")}${p.counts.pending?` · <span class="t-pend-txt">รอตรวจสอบ ${p.counts.pending}</span>`:""}</div></div>`}).join(""):""}</div>`}).join("");
 shell(hdr("หมวด: "+d.name,esc(perTx(d)),catColor(d.cat))+catTabs(d)+reviewCard(DC,m,ai,d)+covCard(m,tot,d.exp)+(m.groups.length?`<div class="ghd"><span class="mute">กดที่กลุ่มเพื่อดูสินค้า · กดค้างแล้วลากสินค้าวางทับอีกรายการเพื่อรวมชื่อที่เหมือนกัน</span><button class="s sm" id="selb">${S.pvSel?"ยกเลิก":"เลือกเพื่อรวม"}</button></div>${g}${S.pvSel?`<div class="selbar"><span>เลือกแล้ว ${SEL.size} รายการ</span><button class="p" id="selgo"${SEL.size<2?" disabled":""}>รวมที่เลือก</button></div>`:""}`:`<div class="card"><p class="mute">ไม่มีรายการในหมวดนี้ในช่วงเวลาที่เลือก</p></div>`));
 wireBack();tabsW(d);tapW(A);
 document.querySelectorAll(".gtog").forEach(e=>{const fn=()=>{const y=window.scrollY;open[e.dataset.g]=!open[e.dataset.g];drawPv();window.scrollTo(0,y)};e.onclick=fn;e.onkeydown=ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();fn()}}});
const pr0=$("#plr");if(pr0)pr0.onclick=()=>run(plRetry);const pk=$("#pkbf");if(pk)pk.onclick=()=>run(()=>packBackfill(m.items));
 document.querySelectorAll(".dmg").forEach(b=>b.onclick=()=>dupSheet(DC[+b.dataset.i],r));
 dndWire(m,r)}

/* ===== v0.9.23 จัดกลุ่มง่าย: รวมรายการที่ต้องตรวจไว้จุดเดียว + รวมสินค้าที่อาจซ้ำพร้อมตัวอย่าง + ยกเลิกการรวม ===== */
/* v0.9.23b ปริมาณที่ระบบคำนวณจากขนาดบรรจุ/วิธีนับที่ผู้ใช้เคยยืนยัน: บันทึกเป็น source=pack_auto (ไม่ใช่ user_entered) → เข้าประวัติราคาได้ แต่แสดงแยกว่า "ใช้ขนาดบรรจุที่เคยยืนยัน"
   ไม่ทับค่าที่มีอยู่ (ignoreDuplicates) ไม่แตะใบเสร็จ/ยอดเงิน/VAT/ส่วนลด ถ้ายังไม่ได้รัน 025 จะข้ามเงียบ ๆ และใช้ค่าคำนวณในหน้าจอต่อ */
const packRow=r=>({workspace_id:S.ws,receipt_id:r.receipt_id,receipt_item_id:r.item_id,status:"confirmed",weight_kg:r.q.weight_kg??null,volume_l:r.q.volume_l??null,pieces:r.q.pieces??null,piece_label:r.q.pieces!=null?(r.q.piece_label||"ชิ้น"):null,source:"pack_auto",basis:String(r.basis||"ใช้ขนาดบรรจุที่เคยยืนยัน").slice(0,300),auto_snapshot:r.auto||null});
async function savePack(recs){const a=recs.filter(r=>r.fromPack&&r.state==="auto"&&!r.overlay&&r.q);if(!a.length||S.noPack)return 0;
 try{for(let i=0;i<a.length;i+=100)await q(sb.from("receipt_item_quantities").upsert(a.slice(i,i+100).map(packRow),{onConflict:"receipt_item_id",ignoreDuplicates:true}));return a.length}
 catch(e){log("packauto",e);if(/source_check|violates check/i.test(e?.message||""))S.noPack=true;return 0}}
async function autoQty(rid){if(S.noPrice)return;try{const its=await q(sb.from("receipt_items").select("id,receipt_id,raw_name,qty,size_text").eq("receipt_id",rid).is("deleted_at",null));if(!its.length)return;const ids=its.map(i=>i.id);
 const[ov,sp,als,prs,un]=await Promise.all([fetchIn("receipt_item_quantities","id,receipt_item_id,receipt_id,status,weight_kg,volume_l,pieces,piece_label,source,basis,note",ids,"receipt_item_id"),q(sb.from("receipt_item_splits").select("receipt_item_id").eq("receipt_id",rid)),q(sb.from("product_aliases").select("id,product_id,alias_text,pack_qty,pack_unit_id,qty_mode,status").limit(1000)),loadProducts(),q(sb.from("units").select("id,code,kind,name_th").is("deleted_at",null))]);
 const sps=new Set(sp.map(x=>x.receipt_item_id)),lines=its.map(i=>({item_id:i.id,receipt_id:rid,split_id:sps.has(i.id)?"s":null,purchase_date:"2000-01-01",amount_paid:0}));
 const m=buildModel({lines,items:its,receipts:[{id:rid}],overlays:ov,aliases:als,products:prs,units:un});const n=await savePack(m.items);if(n)log("packauto","saved "+n)}catch(e){log("autoqty",e)}}
async function packBackfill(recs){const n=await savePack(recs);if(!n){toast(S.noPack?"ยังไม่ได้ติดตั้งตัวรองรับ (025) — ระบบยังคำนวณปริมาณให้ในหน้าจอตามเดิม":"ไม่มีรายการที่ต้องใช้ขนาดบรรจุเดิม");return}await syncPrice(null);toast(`ใช้ขนาดบรรจุที่เคยยืนยันกับ ${n} รายการแล้ว (ไม่เปลี่ยนยอดเงิน และไม่ทับค่าที่คุณยืนยันไว้)`);await reload()}
/* v0.9.23 งานผูกประวัติราคาที่ยังไม่สำเร็จ (หลังรวม/แยกสินค้า): เก็บไว้ ไม่แจ้งสำเร็จเท็จ และกด "ลองอีกครั้ง" ได้อย่างปลอดภัย (ทำซ้ำได้ ไม่ทับข้อมูลเดิม) */
const plKey=()=>"bos_pl_"+S.ws,plGet=()=>{try{return JSON.parse(localStorage.getItem(plKey())||"[]")}catch(e){return[]}},plSet=a=>{try{a.length?localStorage.setItem(plKey(),JSON.stringify(a)):localStorage.removeItem(plKey())}catch(e){}};
async function plRun(j){if(S.noPrice)return true;let rows=j.rows||[];if(j.k==="cand"){const c=await linkCandidates(j.variants,j.pid);rows=c.moved?[]:c.rows}
 if(rows.length)await linkRows(rows);return await syncPrice(rows.length?[...new Set(rows.map(x=>x.receipt_id))]:null)}
async function plDo(j){let ok=false;try{ok=await plRun(j)}catch(e){log("pljob",e);if(noPriceMig(e)){S.noPrice=true;ok=true}}if(!ok){plSet([...plGet(),j]);S.syncFail=true}return ok}
async function plRetry(){const js=plGet();plSet([]);const bad=[];for(const j of js){let ok=false;try{ok=await plRun(j)}catch(e){log("pljob",e)}if(!ok)bad.push(j)}plSet(bad);toast(bad.length?`ยังผูกประวัติราคาไม่สำเร็จ ${bad.length} งาน — ข้อมูลและยอดเงินไม่เสียหาย ลองอีกครั้งภายหลังได้`:"ผูกประวัติราคาครบแล้ว");await reload()}
const plBox=()=>plGet().length?`<div class="warn" style="margin:8px 0">⚠ หลังรวม/แยกสินค้า ยังผูกประวัติราคาไม่ครบ ${plGet().length} งาน (ข้อมูลใบเสร็จ ยอดเงิน และปริมาณไม่เสียหาย) <button class="s sm" id="plr">ลองอีกครั้ง</button></div>`:"";
function reviewCard(DC,m,ai,d){const pp=m.products.filter(p=>p.counts.pending>0).sort((a,b)=>b.amountC-a.amountC),bf=S.noPack?0:m.items.filter(r=>r.fromPack&&r.state==="auto"&&!r.overlay).length;if(!DC.length&&!pp.length&&!bf&&!plGet().length)return"";
 const pk=p=>ai({v:"pvp",f:d.f,t:d.t,cat:d.cat,name:d.name,exp:d.exp,key:p.key});
 return `<div class="card rvw"><b>สิ่งที่ควรตรวจสอบในหมวดนี้</b>${plBox()}${DC.length?`<div class="mute" style="margin:6px 0 2px">สินค้าที่อาจเป็นชนิดเดียวกัน — ดูตัวอย่างก่อนรวม</div>${DC.slice(0,5).map((c,i)=>`<div class="row" style="flex-wrap:wrap"><div style="min-width:0;word-break:break-word;flex:1">${c.members.map(p=>esc(p.name)).join(" · ")}${c.review?`<div class="mute">ชื่อเขียนต่างกัน ควรตรวจว่าใช่สินค้าเดียวกันหรือไม่</div>`:""}</div><button class="s sm dmg" data-i="${i}">ดูและรวม</button></div>`).join("")}${DC.length>5?`<div class="mute">และอีก ${DC.length-5} กลุ่ม</div>`:""}`:""}${pp.length?`<div class="mute" style="margin:8px 0 2px">ระบบยังอ่านปริมาณไม่ได้ — ระบุครั้งเดียว ครั้งหน้าระบบจำให้</div>${pp.slice(0,5).map(p=>`<div class="row tap" role="button" tabindex="0" data-a="${pk(p)}"><div style="min-width:0;word-break:break-word;flex:1">${esc(p.name)}<div class="mute">${p.counts.pending} รายการ</div></div><span class="chev">›</span></div>`).join("")}${pp.length>5?`<div class="mute">และอีก ${pp.length-5} สินค้า</div>`:""}`:""}${bf?`<div class="row" style="flex-wrap:wrap;margin-top:8px"><div class="mute" style="flex:1;min-width:0">${bf} รายการเก่าคำนวณปริมาณจากขนาดบรรจุที่คุณเคยยืนยันได้</div><button class="s sm" id="pkbf">ใช้กับรายการเก่า</button></div>`:""}</div>`}
/* v0.9.23 รวมสินค้า: หน้าต่างเดียวสำหรับทุกทาง (ลากวาง / แตะเลือก / การ์ดแนะนำ / หน้าสินค้า) — ตัวอย่างก่อนบันทึก, ตั้งชื่อได้, ขนาดขัดแย้งไม่รวมให้ */
function openMerge(members,r,review,pref){members=[...new Map(members.filter(Boolean).map(p=>[p.key,p])).values()];if(members.length<2)return toast("เลือกสินค้าอย่างน้อย 2 รายการ");
 const base=members.find(p=>p.mapped)||members[0],mc=mergeCheck(members),bad=mc.ok?[]:[1],mp=[...new Set(members.filter(p=>p.mapped).map(p=>p.id))];
 if(bad.length){sheet(`<b>รวมไม่ได้</b><div class="mute">${mc.reason==="unit"?"หน่วยที่ยืนยันไว้ไม่ตรงกัน (เช่น กก. กับ ชิ้น)":mc.reason==="perpack"?"ปริมาณต่อแพ็คที่ยืนยันไว้ไม่ตรงกัน":mc.reason==="type"?"ชนิดสินค้าดูไม่ตรงกัน":"ขนาดหรือชนิดของสินค้าไม่ตรงกัน"} ระบบไม่รวมให้เพื่อไม่ให้ราคาและปริมาณเพี้ยน</div><div class="card" style="margin:8px 0">${members.map(p=>`<div class="row"><div style="min-width:0;word-break:break-word">${esc(p.name)}</div></div>`).join("")}</div><div class="mute">ถ้าเป็นสินค้าเดียวกันจริง ให้แก้ชื่อในใบเสร็จให้ขนาดตรงกันก่อน</div><div class="bar"><button class="s" id="dmx">ปิด</button></div>`,el=>{el.querySelector("#dmx").onclick=closeSheet});return}
 const nm0=pref||suggestName(members),cnt=members.reduce((a,p)=>a+p.items.length,0),amt=members.reduce((a,p)=>a+p.amountC,0),rv=review||mc.warn||new Set(members.map(p=>sizeSig(p.name))).size>1;
 sheet(`<b>รวมสินค้าที่เหมือนกัน</b><div class="mute">ตัวอย่างผลลัพธ์ — ยังไม่บันทึกจนกว่าคุณจะกดยืนยัน</div>
 <label>ชื่อสินค้าหลัก<input id="dmn" value="${esc(nm0)}"></label><div class="mute">แตะเพื่อใช้ชื่อนี้: ${members.map((p,k)=>`<button type="button" class="s sm dnm" data-k="${k}">${esc(p.name)}</button>`).join(" ")}</div>
 <div class="mute" style="margin-top:8px">ชื่อที่จะรวมเป็นสินค้าเดียวกัน</div>${members.map(p=>`<div class="row"><div style="min-width:0;word-break:break-word">${esc(p.name)}<div class="mute">${p.items.length} รายการ · ซื้อ ${p.nReceipts} ครั้ง</div></div><b>${baht(p.amountC/100)}</b></div>`).join("")}
 ${rv?`<div class="warn" style="margin-top:8px">${mc.warn?"ชื่อต่างกันจากข้อความที่ระบบอ่านจากใบเสร็จ (OCR) แต่หน่วยและปริมาณที่คุณยืนยันไว้ตรงกัน ชื่อในใบเสร็จต้นฉบับจะไม่ถูกแก้ ":"ชื่อเขียนขนาดต่างกันเล็กน้อย "}โปรดตรวจว่าเป็นสินค้าชนิดเดียวกันจริงก่อนยืนยัน</div>`:""}
 <div class="mute" style="margin-top:8px">หลังรวม: ${cnt} รายการ · ${baht(amt/100)} อยู่ในสินค้าเดียวกัน · ไม่เปลี่ยนยอดเงิน ส่วนลด VAT หรือปริมาณที่ยืนยันแล้ว · ถ้ารวมผิด แยกออกได้ที่หน้าสินค้า</div>
 <div class="bar"><button class="p" id="dmy">ยืนยันรวม</button><button class="s" id="dmx">ยกเลิก</button></div>`,el=>{el.querySelector("#dmx").onclick=closeSheet;
  el.querySelectorAll(".dnm").forEach(b=>b.onclick=()=>{el.querySelector("#dmn").value=members[+b.dataset.k].name});
  el.querySelector("#dmy").onclick=()=>run(async()=>{const name=el.querySelector("#dmn").value.trim();if(!name)throw new Error("กรอกชื่อสินค้าหลัก");
   const vs=[...new Map(members.flatMap(p=>p.items.map(i=>[normKey(i.name),i.name]))).values()],keep=members.find(p=>p.mapped);
   const pr=await saveMapping({name,group:(keep||members[0]).group,variants:vs,r,silent:true,pid:keep?.id||null});if(!pr)return;
   let ok=true;if(!S.noPrice){try{const k=await linkCandidates(vs,pr.id),allow=new Set([...mp,pr.id]);const rows=k.rows.filter(x=>!x.from||allow.has(x.from));ok=await plDo({k:"rows",rows})}catch(e){log("dlink",e);ok=false}}
   S.pvSel=null;closeSheet();toast(ok?`รวมแล้ว ${members.length} ชื่อ`:"รวมชื่อแล้ว แต่ผูกประวัติราคายังไม่สำเร็จ — ข้อมูลและยอดเงินไม่เสียหาย กด \"ลองอีกครั้ง\" ที่การ์ด สิ่งที่ควรตรวจสอบ");await reload()})})}
const dupSheet=(c,r)=>c&&openMerge(c.members,r,c.review);
/* ลากวาง: กดค้างที่แถวสินค้าแล้วลากไปวางบนอีกรายการ (มือถือ/เมาส์) | โหมดแตะ: ปุ่ม "เลือกเพื่อรวม" */
function dndWire(m,r){const byKey=new Map(m.products.map(p=>[p.key,p])),rd=()=>{const y=scrollY;drawPv();scrollTo(0,y)};
 const sb=$("#selb");if(sb)sb.onclick=()=>{S.pvSel=S.pvSel?null:new Set();if(S.pvSel)document.querySelectorAll(".gtog").length&&(S.pvOpen=S.pvOpen||{},m.groups.forEach(g=>S.pvOpen[g.name]=true));rd()};
 if(S.pvSel){document.querySelectorAll(".prow").forEach(e=>{const fn=ev=>{ev&&ev.preventDefault&&ev.preventDefault();const k=e.dataset.pk;S.pvSel.has(k)?S.pvSel.delete(k):S.pvSel.add(k);rd()};e.onclick=fn;e.onkeydown=ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();fn()}}});
  const go=$("#selgo");if(go)go.onclick=()=>openMerge([...S.pvSel].map(k=>byKey.get(k)),r,false);return}
 document.querySelectorAll(".prow").forEach(e=>{let t=null,sx=0,sy=0,drag=null,gh=null,tg=null,tm=null;
  const stop=()=>{clearTimeout(t);t=null;clearInterval(tm);tm=null;document.removeEventListener("touchmove",pv,{passive:false});removeEventListener("pointermove",mv);removeEventListener("pointerup",up);removeEventListener("pointercancel",cn);if(gh)gh.remove();gh=null;e.classList.remove("dragging");document.querySelectorAll(".prow.dt").forEach(x=>x.classList.remove("dt"));document.body.classList.remove("dnd");drag=null;tg=null};
  const pv=ev=>{if(drag)ev.preventDefault()},at=(x,y)=>{const el=document.elementFromPoint(x,y),t2=el&&el.closest?el.closest(".prow"):null;return t2&&t2!==e?t2:null};
  const mv=ev=>{if(!drag){if(Math.hypot(ev.clientX-sx,ev.clientY-sy)>10){clearTimeout(t);t=null;stop()}return}
   gh.style.left=ev.clientX+"px";gh.style.top=ev.clientY+"px";const n=at(ev.clientX,ev.clientY);if(n!==tg){if(tg)tg.classList.remove("dt");tg=n;if(n)n.classList.add("dt")}
   clearInterval(tm);const H=innerHeight;if(ev.clientY<90||ev.clientY>H-150){const dy=ev.clientY<90?-12:12;tm=setInterval(()=>scrollBy(0,dy),16)}};
  const up=()=>{const tgt=tg,src=e;const ok=drag&&tgt;if(drag)S.dndT=Date.now();/* v0.9.23 บล็อก click เฉพาะเมื่อเกิดการลากจริง (กดค้างจนเข้าโหมดลากแล้ว) — แตะปกติไม่บล็อก */stop();if(ok)openMerge([byKey.get(src.dataset.pk),byKey.get(tgt.dataset.pk)],r,false)};
  const cn=()=>stop();
  const begin=()=>{drag=true;e.classList.add("dragging");document.body.classList.add("dnd");gh=document.createElement("div");gh.className="dgh";gh.textContent=(e.querySelector(".ll")?.firstChild?.textContent||"").trim();gh.style.left=sx+"px";gh.style.top=sy+"px";document.body.appendChild(gh);try{navigator.vibrate&&navigator.vibrate(12)}catch(x){}
   document.addEventListener("touchmove",pv,{passive:false})};
  e.addEventListener("pointerdown",ev=>{if(ev.button>0)return;sx=ev.clientX;sy=ev.clientY;stop();S.dndT=0;addEventListener("pointermove",mv);addEventListener("pointerup",up);addEventListener("pointercancel",cn);t=setTimeout(begin,450)});
  e.addEventListener("contextmenu",ev=>ev.preventDefault());
  e.addEventListener("click",ev=>{if(Date.now()-(S.dndT||0)<500){ev.stopImmediatePropagation();ev.preventDefault()}},true)})}
// ยกเลิกการรวมชื่อหนึ่งออกจากสินค้า: alias กลับเป็นสถานะ suggested (ไม่ถูกใช้จัดกลุ่ม) + ลบลิงก์ประวัติราคาที่ผูกจากชื่อนั้น ไม่แตะใบเสร็จ/ปริมาณ
async function unmergeAlias(a,p){const its=p.items.filter(i=>!i.product.loose&&i.alias&&i.alias.id===a.id);
 if(!window.confirm(`แยกชื่อ "${a.alias_text}" ออกจากสินค้า "${p.name}"?\n${its.length} รายการจะกลายเป็นสินค้าแยกของตัวเอง ประวัติราคาและปริมาณยังอยู่ครบ ไม่เปลี่ยนยอดเงิน ส่วนลด VAT และระบบจะไม่จับกลับเข้ากลุ่มเดิมเอง`))return;
 // ย้าย alias ไปผูกกับสินค้าใหม่ของชื่อนั้นเอง (ไม่ปล่อยให้ว่าง) → ไม่ถูกจับกลับกลุ่มเดิม และประวัติราคา/ปริมาณของรายการเหล่านั้นคงอยู่
 const r=S.pvr.r,nm=cleanN(a.alias_text)||a.alias_text,pr=await saveMapping({name:nm.trim().toLowerCase()===String(p.name).trim().toLowerCase()?String(a.alias_text).trim():nm,group:p.group,variants:[a.alias_text],r,silent:true});if(!pr)return;
 const ok=(S.noPrice||!its.length)?true:await plDo({k:"rows",rows:its.map(i=>({receipt_id:i.receipt_id,receipt_item_id:i.item_id,product_id:pr.id,source:"mapping"}))});
 toast(ok?"แยกออกแล้ว":"แยกชื่อแล้ว แต่ผูกประวัติราคายังไม่สำเร็จ — ข้อมูลไม่เสียหาย กด \"ลองอีกครั้ง\" ในหน้านี้");await reload()}
function mergePicker(p,r){const others=r.model.products.filter(x=>x.key!==p.key).sort((a,b)=>String(a.name).localeCompare(String(b.name),"th"));
 if(!others.length)return toast("ไม่มีสินค้าอื่นในช่วงเวลานี้ให้รวม");
 sheet(`<b>รวม "${esc(p.name)}" กับสินค้าอื่น</b><div class="mute">เลือกชื่ออื่นที่เป็นสินค้าชนิดเดียวกัน (ขนาดต้องตรงกัน) — ดูตัวอย่างก่อนบันทึก</div><input id="mps" type="search" placeholder="ค้นหาชื่อสินค้า" style="margin:8px 0"><div id="mpl" style="max-height:46vh;overflow:auto">${others.map((x,k)=>`<label class="mpi" data-n="${esc(String(x.name).toLowerCase())}" style="display:flex;gap:8px;align-items:center;color:var(--ink);margin:6px 0"><input type="checkbox" class="mpc" data-k="${k}"><span style="min-width:0;word-break:break-word;flex:1">${esc(x.name)}</span><span class="mute">${baht(x.amountC/100)}</span></label>`).join("")}</div>
 <div class="bar"><button class="p" id="mpg">ดูตัวอย่างการรวม</button><button class="s" id="mpx">ปิด</button></div>`,el=>{el.querySelector("#mpx").onclick=closeSheet;
  el.querySelector("#mps").oninput=e=>{const v=e.target.value.trim().toLowerCase();el.querySelectorAll(".mpi").forEach(x=>x.hidden=!!v&&!x.dataset.n.includes(v))};
  el.querySelector("#mpg").onclick=()=>{const sel=[...el.querySelectorAll(".mpc")].filter(c=>c.checked).map(c=>others[+c.dataset.k]);if(!sel.length)return toast("เลือกอย่างน้อย 1 ชื่อ");openMerge([p,...sel],r,false,p.name)}})}
function mergedNames(p){const m=new Map();p.items.forEach(i=>{if(i.alias&&!i.product.loose&&normKey(i.alias.alias_text)!==normKey(p.name)&&!m.has(i.alias.id))m.set(i.alias.id,i.alias)});return[...m.values()]}

/* ---- product page: purchase history ---- */
async function pvProd(d){const sub=esc(perTx(d));shell(hdr("สินค้า",sub)+skel());wireBack();const my=TOK;let r;
 try{r=await pvLoadSafe(d)}catch(e){return errView(e,()=>pvProd(d))}
 if(my!==TOK)return;S.pvr={d,r};const p=r.model.products.find(x=>x.key===d.key);
 if(!p){shell(hdr("ไม่พบสินค้า",sub)+`<div class="card"><p class="mute">ไม่พบสินค้านี้ในช่วงเวลาที่เลือก (อาจถูกเปลี่ยนการจัดกลุ่ม) กลับไปเลือกใหม่ที่หน้าปริมาณจัดซื้อ</p></div>`);return wireBack()}
 shell(hdr(p.name,sub)+pchips(d)+plBox()+`<div id="pcard"></div><div class="card mng"><b>จัดการสินค้านี้</b><div class="mute" style="margin-top:4px">กลุ่มวัตถุดิบ: <b>${esc(p.group)}</b>${p.items.some(i=>i.alias?.qty_mode)?` · วิธีนับ: <b>${esc(QTY_MODES.find(x=>x[0]===p.items.find(i=>i.alias?.qty_mode).alias.qty_mode)[1].split(":")[0])}</b>`:""}${p.mapped?"":" · สินค้าใหม่ ยังไม่ได้ตั้งชื่อหลัก"}</div>
 ${(()=>{const ms=mergedNames(p);return ms.length?`<div class="mute" style="margin-top:8px">ชื่ออื่นที่รวมไว้ในสินค้านี้ (รวมผิดกด แยกออก)</div>${ms.map(a=>`<div class="row"><div style="min-width:0;word-break:break-word">${esc(a.alias_text)}</div><button class="s sm unm" data-a="${a.id}">แยกออก</button></div>`).join("")}`:""})()}
 <div class="bar"><button class="s" id="mrg">รวมกับสินค้าอื่น</button><button class="s" id="mp">ตั้งค่าสินค้า</button>${p.counts.auto?`<button class="p" id="cfp">ยืนยันที่ระบบอ่าน (${p.counts.auto})</button>`:""}</div></div>`);
 wireBack();pchipsW(d);
 $("#mp").onclick=()=>mapSheet(p,r);$("#mrg").onclick=()=>mergePicker(p,r);{const x=$("#plr");if(x)x.onclick=()=>run(plRetry)}document.querySelectorAll(".unm").forEach(b=>b.onclick=()=>run(()=>unmergeAlias(mergedNames(p).find(x=>x.id===b.dataset.a),p)));const cf=$("#cfp");if(cf)cf.onclick=()=>run(()=>confirmAuto(p.items,p.name));priceCard(p,d)}
/* v0.9.13 ประวัติการซื้อของสินค้า (หน้าแยก) — ย้ายรายการ/ปริมาณ/ประวัติราคาออกจาก Product Detail */
const qtyRows=p=>p.items.map((i,k)=>`<div class="row tap" role="button" tabindex="0" data-rid="${i.receipt_id}" data-iid="${i.item_id}" style="flex-wrap:wrap"><div style="min-width:0;word-break:break-word;flex:1"><div>${esc(i.name)}</div><div class="mute">${th(i.date)} · ${esc(i.seller||"ไม่ระบุร้าน")}${i.receipt_no?" · เลขที่ "+esc(i.receipt_no):""} · จำนวนซื้อ ${i.qty==null?"–":fmtN(i.qty)}</div>
 <div>${stTag(i.state)} ${i.q?`<b>${esc(qtyTxt(i.q))}</b>`:""}${i.q&&i.q.weight_kg>0?` <span class="mute">${baht(i.amountC/100/i.q.weight_kg)}/กก.</span>`:""}${i.q&&i.q.volume_l>0?` <span class="mute">${baht(i.amountC/100/i.q.volume_l)}/ลิตร</span>`:""}${i.q&&i.q.pieces>0&&i.q.weight_kg==null&&i.q.volume_l==null?` <span class="mute">${baht(i.amountC/100/i.q.pieces)}/${esc(i.q.piece_label||"ชิ้น")}</span>`:""}</div>
 ${i.state==="pending"?`<div class="mute t-pend-txt">${esc(i.reason||"")}</div>`:""}${i.suggest?`<div class="mute">ข้อเสนอจากขนาดบรรจุที่เคยยืนยัน: <b>${esc(qtyTxt(i.suggest))}</b> (ยังไม่นับ จนกว่าจะกดใช้)</div>`:""}${i.basis&&i.state!=="pending"?`<div class="mute">ที่มา: ${esc(i.basis)}</div>`:""}</div>
 <div style="text-align:right;white-space:nowrap">${baht(i.amountC/100)}<span class="chev">›</span><div><button class="s sm ed" data-k="${k}">${i.state==="pending"?"ระบุปริมาณ":"แก้"}</button>${i.suggest?` <button class="p sm us" data-k="${k}">ใช้ค่านี้</button>`:""}</div></div></div>`).join("");
async function pvHist(d){const sub=esc(perTx(d));shell(hdr("ประวัติการซื้อ",sub)+skel());wireBack();const my=TOK;let r;
 try{r=await pvLoadSafe(d)}catch(e){return errView(e,()=>pvHist(d))}
 if(my!==TOK)return;S.pvr={d,r};const p=r.model.products.find(x=>x.key===d.key);
 if(!p){shell(hdr("ไม่พบสินค้า",sub)+`<div class="card"><p class="mute">ไม่พบสินค้านี้ในช่วงเวลาที่เลือก</p></div>`);return wireBack()}
 shell(hdr("ประวัติการซื้อ: "+p.name,sub)+pchips(d)+`<div id="hpr"></div><div class="card"><div class="sch"><b>รายการและปริมาณ</b>${infB()}</div>${infT("กดแถวเพื่อเปิดใบเสร็จต้นฉบับ · กดปุ่ม “แก้” เพื่อแก้ปริมาณของรายการนั้น")}${qtyRows(p)}</div>`);
 wireBack();pchipsW(d);rowW();
 document.querySelectorAll(".ed").forEach(b=>b.onclick=e=>{e.stopPropagation();editSheet(p.items[+b.dataset.k],r)});
 document.querySelectorAll(".us").forEach(b=>b.onclick=e=>{e.stopPropagation();const i=p.items[+b.dataset.k];run(async()=>{await upsertQ([rowOf(i,{...i.suggest,source:"pack_suggestion",basis:"จากขนาดบรรจุที่ผู้ใช้เคยยืนยัน"})]);toast("บันทึกแล้ว");await reload()})});
 pvHistPrice(p,d);try{unresRows(await unresFor(p))}catch(e){log("unr",e)}}
async function pvHistPrice(p,d){const box=$("#hpr");if(!box||!p.id||S.noPrice)return;try{const{Mr}=await pvPrice(p,d);if(!$("#hpr"))return;const dims=Mr?Object.values(Mr.dims):[];
  $("#hpr").innerHTML=dims.length?basisBar()+dims.map(D=>{const L=fU(D.unit);return `<div class="card"><div class="sch"><b>ประวัติราคาซื้อ</b><span class="mute">${D.rows.length} ครั้ง · บาท/${L}</span></div>${D.rows.map(x=>`<div class="hrow tap" role="button" tabindex="0" data-rid="${x.receipt_id}"><i class="hi"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg></i><div class="hm"><b>${thS(x.day)}</b><div class="mute">${esc(x.seller||"ไม่ระบุร้าน")} · ${fmtN(x.qty)} ${L}</div><div class="mute"><span class="tag">${esc(TAXL[x.tax]||x.tax)}</span> ${fP(x.unit_price)}/${L}</div></div><div class="hr"><b class="num">${baht(x.total)}</b><span class="chev">›</span></div></div>`).join("")}</div>`}).join(""):"";
  basisW(()=>pvHistPrice(p,d));rowW()}catch(e){log("hpr",e);if(noPriceMig(e))S.noPrice=true}}
function editSheet(rec,r){const v=rec.q||rec.suggest||{},ov=rec.overlay,md=rec.alias?.qty_mode||"",K=new Set(),a0=rec.auto&&rec.auto.status==="auto"?rec.auto:{};
 [[v.weight_kg,"w"],[v.volume_l,"v"],[v.pieces,"p"]].forEach(([x,k])=>{if(x!=null)K.add(k)});
 if(!K.size){if(md==="variable_weight")K.add("w");else if(md==="count")K.add("p");else[[a0.weight_kg,"w"],[a0.volume_l,"v"],[a0.pieces,"p"]].forEach(([x,k])=>{if(x!=null)K.add(k)})}
 const H=k=>K.has(k)?"":" hidden";
 sheet(`<b>${esc(rec.name)}</b><div class="mute">${th(rec.date)} · ${esc(rec.seller)} · จำนวนซื้อในใบเสร็จ ${rec.qty==null?"–":fmtN(rec.qty)} · ยอด ${baht(rec.amountC/100)}</div>
 <div class="mute">ระบบอ่านได้: ${rec.auto&&rec.auto.status==="auto"?esc(qtyTxt(rec.auto))+" ("+esc(rec.auto.basis)+")":"ไม่ได้ — "+esc(rec.auto?.reason||"")}</div>
 <div id="qk"${K.size?" hidden":""}><div class="mute" style="margin:8px 0 4px">สินค้านี้นับปริมาณเป็นอะไร?</div><div class="bar" style="margin-top:0"><button class="s" data-k="w">น้ำหนัก (กก.)</button><button class="s" data-k="v">ปริมาตร (ลิตร)</button><button class="s" data-k="p">จำนวนชิ้น</button></div></div>
 <div class="g2 qf">${""}<label id="lw"${H("w")}>${md==="variable_weight"?"น้ำหนักจริงที่ชั่งได้ (กก.)":"น้ำหนักรวมที่ซื้อ (กก.)"}<input id="qw" type="number" step="0.001" min="0" inputmode="decimal" value="${v.weight_kg??""}"></label><label id="lv"${H("v")}>ปริมาตรรวมที่ซื้อ (ลิตร)<input id="qv" type="number" step="0.001" min="0" inputmode="decimal" value="${v.volume_l??""}"></label>
 <label id="lp"${H("p")}>จำนวนชิ้นรวมที่ซื้อ<input id="qp" type="number" step="1" min="0" inputmode="decimal" value="${v.pieces??""}"></label><label id="lu"${H("p")}>หน่วยนับ<select id="ql">${LBL.map(x=>`<option${(v.piece_label||"ชิ้น")===x?" selected":""}>${x}</option>`).join("")}</select></label></div>
 <div${K.size?"":" hidden"} id="qc"><button type="button" class="s sm" id="qcb">เปลี่ยนวิธีนับ</button></div>
 <label>หมายเหตุ (เช่น ตรวจจากใบเสร็จต้นฉบับ)<input id="qn" value="${esc(ov?.note||"")}"></label>
 ${Number.isInteger(rec.qty)&&rec.qty>0?`<label style="display:flex;gap:8px;align-items:center;color:var(--ink)"><input id="qpk" type="checkbox" checked> <span id="qpt">จำไว้ใช้ครั้งต่อไป — ครั้งหน้าระบบคำนวณให้เอง ไม่ต้องยืนยันซ้ำ (ไม่เปลี่ยนข้อมูลในอดีต)</span></label>`:""}
 <div class="bar"><button class="p" id="qs">บันทึก</button><button class="s" id="qe">ไม่นับรายการนี้</button>${ov?`<button class="s" id="qr">ล้างค่าที่ยืนยัน</button>`:""}<button class="s" id="qx">ปิด</button></div>`,el=>{
  const g=s=>el.querySelector(s);g("#qx").onclick=closeSheet;
  {const show=k=>{g("#lw").hidden=k!=="w";g("#lv").hidden=k!=="v";g("#lp").hidden=k!=="p";g("#lu").hidden=k!=="p";g("#qk").hidden=true;g("#qc").hidden=false;g("#qw").dispatchEvent(new Event("input"))};
   el.querySelectorAll("#qk [data-k]").forEach(b=>b.onclick=()=>show(b.dataset.k));
   g("#qcb").onclick=()=>{["#qw","#qv","#qp"].forEach(x=>g(x).value="");["#lw","#lv","#lp","#lu"].forEach(x=>g(x).hidden=true);g("#qk").hidden=false;g("#qc").hidden=true;g("#qw").dispatchEvent(new Event("input"))}}
  {const pk=g("#qpk"),tx=g("#qpt");if(pk){let touched=false;pk.onchange=()=>{touched=true};
   const upd=()=>{const f=x=>{const t=g(x).value.trim();return t===""?null:+t},a=[[f("#qw"),"กก."],[f("#qv"),"ลิตร"],[f("#qp"),g("#ql").value]].filter(x=>x[0]!=null&&x[0]>0);
    if(a.length!==1){tx.textContent="จำไว้ใช้ครั้งต่อไปได้เมื่อระบุปริมาณเพียงชนิดเดียว";if(!touched)pk.checked=false;pk.disabled=a.length!==1;return}
    pk.disabled=false;const val=Math.round(a[0][0]/rec.qty*1000)/1000,round4=Number.isInteger(val*4);
    tx.textContent=`จำไว้ใช้ครั้งต่อไป: 1 แพ็ค = ${fmtN(val)} ${a[0][1]} · ครั้งหน้าซื้อ 2 แพ็ค ระบบคิดให้ ${fmtN(val*2)} ${a[0][1]} ไม่ต้องยืนยันซ้ำ${round4?"":" (ค่าไม่ปัดเศษ ถ้าเป็นสินค้าชั่งน้ำหนักจริง ให้ตั้ง วิธีนับ ที่ ตั้งค่าสินค้า แทน)"}`;if(!touched)pk.checked=round4};
   ["#qw","#qv","#qp","#ql"].forEach(x=>g(x).addEventListener("input",upd));upd()}}
  g("#qs").onclick=()=>run(async()=>{const nv=x=>{const t=g(x).value.trim();if(t==="")return null;const n=Math.round(+t*1000)/1000;if(!(n>0))throw new Error("ปริมาณต้องมากกว่า 0");return n};
   const w=nv("#qw"),vl=nv("#qv"),pc=nv("#qp");if(w==null&&vl==null&&pc==null)throw new Error("กรอกปริมาณอย่างน้อย 1 ชนิด หรือกด ไม่นับรายการนี้");
   const a=rec.auto&&rec.auto.status==="auto"?rec.auto:null,same=a&&(a.weight_kg??null)===w&&(a.volume_l??null)===vl&&(a.pieces??null)===pc;
   await upsertQ([rowOf(rec,{weight_kg:w,volume_l:vl,pieces:pc,piece_label:g("#ql").value,source:same?"auto_confirmed":"user_entered",basis:same?rec.auto.basis:"ผู้ใช้ระบุ",note:g("#qn").value.trim()})]);
   let learned=null;const pk=g("#qpk");if(pk&&pk.checked){const one=[w,vl,pc].filter(x=>x!=null).length===1;if(one){
    const code=w!=null?"kg":vl!=null?"l":"pcs",u=r.units.find(x=>x.code===code),val=(w??vl??pc)/rec.qty;learned=await saveMapping({name:rec.product.name,group:rec.product.group,variants:[rec.name],pack:{pack_qty:Math.round(val*1000)/1000,pack_unit_id:u?.id},r,silent:true})}}
   // เรียนรู้ครั้งแรก: ยืนยันปริมาณครั้งแรกของสินค้าใหม่ → สร้างสินค้า+จำชื่อให้เอง (ไม่ต้องไปจัดกลุ่มแยก) และผูกประวัติราคาเฉพาะรายการที่ยังไม่ผูกกับสินค้าใด
   if(!learned&&!rec.product.mapped&&!(rec.alias))learned=await saveMapping({name:rec.product.name,group:rec.product.group,variants:[rec.name],r,silent:true});
   if(learned&&!rec.product.mapped&&!S.noPrice){try{const k=await linkCandidates([rec.name],learned.id);const rows=k.rows.filter(x=>!x.from);if(rows.length)await plDo({k:"rows",rows})}catch(e){log("learn",e)}}
   closeSheet();toast("บันทึกแล้ว");await reload()});
  g("#qe").onclick=()=>run(async()=>{await q(sb.from("receipt_item_quantities").upsert({workspace_id:S.ws,receipt_id:rec.receipt_id,receipt_item_id:rec.item_id,status:"excluded",source:"user_entered",basis:"ผู้ใช้ระบุว่าไม่นับ",auto_snapshot:rec.auto||null,note:g("#qn").value.trim()||null},{onConflict:"receipt_item_id"}));await syncPrice([rec.receipt_id]);closeSheet();toast("ไม่นับรายการนี้แล้ว");await reload()});
  const rr=g("#qr");if(rr)rr.onclick=()=>run(async()=>{if(!window.confirm("ล้างค่าที่ยืนยันไว้ แล้วกลับไปใช้ค่าที่ระบบอ่านจากชื่อสินค้า?"))return;await q(sb.from("receipt_item_quantities").delete().eq("receipt_item_id",rec.item_id));await syncPrice([rec.receipt_id]);closeSheet();toast("ล้างแล้ว");await reload()})})}
/* ---- Product Master mapping (uses existing products + product_aliases; never rewrites past quantities) ---- */
async function saveMapping({name,group,variants,pack,mode,priceUnit,r,silent,pid}){name=String(name||"").trim();if(!name)throw new Error("กรอกชื่อสินค้ามาตรฐาน");
 let pr=r.products.find(x=>x.name.trim().toLowerCase()===name.toLowerCase());
 const cur=!pr&&pid?r.products.find(x=>x.id===pid):null; // เปลี่ยนชื่อสินค้าที่ผูกอยู่: แก้ชื่อใน id เดิม ไม่สร้างสินค้าใหม่ (Product ID คงที่)
 if(cur){await q(sb.from("products").update({name,...(group?{ingredient_group:group}:{})}).eq("id",cur.id));pr={...cur,name,ingredient_group:group||cur.ingredient_group}}
 if(pr&&!cur){const cnt=r.aliases.filter(a=>a.product_id===pr.id&&a.status==="confirmed").length;
  if(!silent&&!window.confirm(`มีสินค้า "${pr.name}" อยู่แล้ว (กลุ่ม ${pr.ingredient_group||"ยังไม่กำหนด"}, ${cnt} ชื่อที่ยืนยัน)\nต้องการรวมชื่อที่เลือกเข้ากับสินค้านี้ใช่หรือไม่?${pr.price_unit&&!S.noPU?`\nหน่วยที่ใช้วิเคราะห์ราคาของสินค้านี้คือ ${UNIT_LABEL[pr.price_unit]||pr.price_unit} (ชื่อที่รวมเข้ามาจะใช้หน่วยนี้ ไม่เปลี่ยนปริมาณที่ยืนยันไว้)`:""}`))return false;
  if(group&&pr.ingredient_group!==group&&!silent){if(window.confirm(`เปลี่ยนกลุ่มของ "${pr.name}" จาก ${pr.ingredient_group||"ยังไม่กำหนด"} เป็น ${group}?`))await q(sb.from("products").update({ingredient_group:group}).eq("id",pr.id))}}
 else if(!pr){const u=r.units.find(x=>x.code==="kg");pr=await q(sb.from("products").insert({workspace_id:S.ws,name,product_type:"food",ingredient_group:group||null,base_unit_id:u?.id||null}).select("id,name,ingredient_group,base_unit_id").single())}
 if(priceUnit!==undefined&&!S.noPU&&(pr.price_unit||null)!==(priceUnit||null)){await q(sb.from("products").update({price_unit:priceUnit||null}).eq("id",pr.id));pr={...pr,price_unit:priceUnit||null,puChanged:true}}
 for(const raw of variants){const key=normKey(raw),ex=r.aliases.find(a=>a.alias_text&&normKey(a.alias_text)===key),row={product_id:pr.id,status:"confirmed",...(mode!==undefined?{qty_mode:mode||null}:{}),...(pack?{pack_qty:pack.pack_qty,pack_unit_id:pack.pack_unit_id||null}:{})};
  if(ex)await q(sb.from("product_aliases").update(row).eq("id",ex.id));else await q(sb.from("product_aliases").insert({workspace_id:S.ws,alias_text:String(raw).slice(0,300),...row}))}
 return pr}
function mapSheet(p,r){const curPU=(r.products.find(x=>x.id===p.id)||{}).price_unit||"";const vs=[...new Map(p.items.map(i=>[normKey(i.name),i.name])).values()];const ms=[...new Set(p.items.filter(i=>i.alias).map(i=>i.alias.qty_mode||""))],curMode=ms.length===1?ms[0]:"";
 sheet(`<b>ตั้งค่าสินค้า</b><div class="mute">แก้ชื่อ กลุ่มวัตถุดิบ วิธีนับ และหน่วยแสดงราคา · ไม่เปลี่ยนยอดเงินหรือปริมาณในอดีต · จะรวมกับสินค้าอื่น ใช้ปุ่ม "รวมกับสินค้าอื่น" ที่หน้าสินค้า</div>
 <label>ชื่อสินค้า<input id="mn" value="${esc(p.name)}"></label>${(()=>{const sm=similar(p.name,r.products.filter(x=>x.id!==p.id&&sameSize(x.name,p.name)),normKey);return sm.length?`<div class="mute">อาจเป็นสินค้าเดียวกับ (แตะเพื่อใช้ชื่อนี้แล้วกดบันทึกเพื่อรวม — ระบบไม่รวมให้เอง): ${sm.map((x,k)=>`<button type="button" class="s sm sg" data-k="${k}">${esc(x.name)}</button>`).join(" ")}</div>`:""})()}<label>กลุ่มวัตถุดิบ (ใช้จัดหมู่ในหน้าปริมาณจัดซื้อ)<select id="mg">${GROUPS.map(x=>`<option${x===p.group?" selected":""}>${esc(x)}</option>`).join("")}</select></label>
 <label>วิธีนับปริมาณ (จำไว้ใช้กับการซื้อครั้งต่อไป)<select id="mq">${QTY_MODES.map(([v,t])=>`<option value="${v}"${v===curMode?" selected":""}>${esc(t)}</option>`).join("")}</select></label><div class="mute">"ชั่งน้ำหนักจริง" ใช้กับสินค้าที่ใบเสร็จระบุจำนวนเป็นกิโลกรัมที่ชั่งจริง (เช่น หมูบดแพ็คประมาณ 5 กก. ระบบจะไม่เอา 5 กก. ในชื่อไปคูณซ้ำ) · "นับเป็นแพ็ค" = จำนวนซื้อ × น้ำหนักต่อแพ็ค</div>
 ${S.noPU?"":`<label>แสดงราคาต่อ (กก./ลิตร/ชิ้น)<select id="mu">${[["","ให้ระบบเลือกอัตโนมัติ (เดิม)"],["kg","กก."],["l","ลิตร"],["pcs","ชิ้น"]].map(([v,t])=>`<option value="${v}"${v===curPU?" selected":""}>${t}</option>`).join("")}</select></label><div class="mute">ใช้กับสินค้าที่ซื้อมาหลายหน่วย (เช่น 1 กก. + 40 ชิ้น) เลือกหน่วยเดียวเพื่อคิดราคาเฉลี่ยและกราฟ · ปริมาณทุกหน่วยยังเก็บครบ รายการที่ไม่มีปริมาณของหน่วยที่เลือกจะไม่เข้าประวัติราคา</div>`}
 <div class="mute">ชื่อในใบเสร็จที่ใช้ชื่อสินค้านี้</div>${vs.map((v,k)=>`<label style="display:flex;gap:8px;align-items:center;color:var(--ink);margin:4px 0"><input type="checkbox" class="mv" data-k="${k}" checked> ${esc(v)}</label>`).join("")}
 <div class="bar"><button class="p" id="ms">บันทึก</button><button class="s" id="mx">ปิด</button></div>`,el=>{el.querySelector("#mx").onclick=closeSheet;const sg0=similar(p.name,r.products.filter(x=>x.id!==p.id&&sameSize(x.name,p.name)),normKey);el.querySelectorAll(".sg").forEach(b=>b.onclick=()=>{const x=sg0[+b.dataset.k];el.querySelector("#mn").value=x.name;if(x.ingredient_group)el.querySelector("#mg").value=x.ingredient_group});
  el.querySelector("#ms").onclick=()=>run(async()=>{const sel2=[...el.querySelectorAll(".mv")].filter(x=>x.checked).map(x=>vs[+x.dataset.k]);if(!sel2.length)throw new Error("เลือกอย่างน้อย 1 ชื่อ");
   const pr=await saveMapping({name:el.querySelector("#mn").value,group:el.querySelector("#mg").value,variants:sel2,mode:el.querySelector("#mq").value,priceUnit:(()=>{const u=el.querySelector("#mu");return u&&u.value!==curPU?u.value:undefined})(),r,pid:p.id||null});if(!pr)return;
   let puSync=false;if(pr.puChanged&&!S.noPrice){try{await syncPrice(null);puSync=true}catch(e){log("pusync",e)}}
   let linked=0;if(!S.noPrice){try{const c=await linkCandidates(sel2,pr.id);if(c.rows.length&&window.confirm(`ผูกย้อนหลัง ${c.rows.length} รายการในใบเสร็จที่ยืนยันแล้วกับสินค้า "${pr.name}"?${c.moved?`\n(ในนี้ ${c.moved} รายการเคยผูกกับสินค้าอื่น จะย้ายมาผูกกับสินค้านี้)`:""}\nไม่เปลี่ยนยอดเงิน/VAT/ปริมาณเดิม — ประวัติราคาจะคำนวณใหม่จากปริมาณที่คุณยืนยันแล้วเท่านั้น`)){await linkRows(c.rows);linked=c.rows.length;await syncPrice([...new Set(c.rows.map(x=>x.receipt_id))])}}catch(e){log("link",e);if(noPriceMig(e))S.noPrice=true;else toast("บันทึกชื่อแล้ว แต่ผูกย้อนหลังไม่สำเร็จ — เปิดแท็บ ราคา แล้วลองใหม่")}}
   closeSheet();toast((linked?`บันทึกแล้ว · ผูกย้อนหลัง ${linked} รายการ`:"บันทึกแล้ว")+(puSync?" · อัปเดตประวัติราคาตามหน่วยที่เลือกแล้ว":""));const nd={...S.v,key:"p:"+pr.id};try{history.replaceState({...nd},"")}catch(e){}const y=window.scrollY;await render(nd);window.scrollTo(0,y)})})}

/* ===== v0.8.3 ราคาจัดซื้อ (อ่านจาก v_price_points เท่านั้น — ไม่เรียก AI, ไม่แก้ใบเสร็จ) ===== */
const TAXL={claimable:"ขอภาษีซื้อได้",not_claimable:"ขอภาษีซื้อไม่ได้",unknown:"ยังไม่ระบุสิทธิภาษีซื้อ"};
const PCOLS="id,product_id,product_name,receipt_id,receipt_item_id,seller_name,receipt_no,purchased_at,month_bkk,day_bkk,unit_code,qty_base,unit_price_paid,unit_price_before_vat,total_paid,total_before_vat,input_tax_status";
const NOMIG3="ยังไม่ได้รัน migration 015 (ประวัติราคา) ใน Supabase — ระบบเดิมยังใช้ได้ตามปกติ";
const fU=u=>UNIT_LABEL[u]||u,fP=x=>Number(x).toLocaleString("th-TH",{minimumFractionDigits:2,maximumFractionDigits:2});
const thS=d=>{if(!d)return"–";const[y,m,dd]=String(d).split("-"),M=["ม.ค.","ก.พ.","มี.ค.","เม.ย.","พ.ค.","มิ.ย.","ก.ค.","ส.ค.","ก.ย.","ต.ค.","พ.ย.","ธ.ค."];return `${+dd} ${M[+m-1]} ${String(+y+543).slice(-2)}`};
/* v0.9.11: ชื่อสั้นสำหรับแสดงผลเท่านั้น (ตัดคำนำหน้า/ท้ายนิติบุคคล) — ไม่แก้ข้อมูล ชื่อเต็มกดดูได้ */
const shortSup=n=>{const f=String(n||""),s=f.replace(/^\s*(บริษัท|บจก\.?|บมจ\.?|หจก\.?|ห้างหุ้นส่วนจำกัด)\s*/,"").replace(/\s*(จำกัด\s*\(มหาชน\)|\(มหาชน\)|จำกัด|co\.?,?\s*ltd\.?|limited)\s*$/i,"").trim();return s||f};
const infB=()=>`<button type="button" class="inf" aria-label="ข้อมูลเพิ่มเติม" aria-expanded="false">i</button>`,infT=t=>`<div class="infb" hidden>${t}</div>`;
document.addEventListener("click",e=>{const b=e.target.closest(".inf");if(b){const n=b.parentElement.nextElementSibling;if(n&&n.classList.contains("infb")){n.hidden=!n.hidden;b.setAttribute("aria-expanded",String(!n.hidden))}return}const f=e.target.closest(".sr2n[data-full]");if(f){const n=f.closest(".sr2h").nextElementSibling;if(n&&n.classList.contains("sr2f"))n.hidden=!n.hidden}});
const basisBar=()=>{const b=S.pb||"paid";return `<div class="bsr"><div class="tabs"><button data-pb="paid" class="${b==="paid"?"on":""}">รวม VAT</button><button data-pb="pre" class="${b==="pre"?"on":""}">ก่อน VAT</button></div>${infB()}</div>`+infT(b==="pre"?"ราคาก่อน VAT ไม่ใช่ต้นทุนทางบัญชีเสมอไป — ขึ้นกับสิทธิขอภาษีซื้อของรายการนั้น (ดูป้ายสิทธิภาษีในประวัติ)":"รวม VAT = ราคาที่จ่ายจริง คือยอดหลังส่วนลดของรายการ ÷ ปริมาณที่คุณยืนยันแล้ว")};
const basisW=fn=>document.querySelectorAll("[data-pb]").forEach(b=>b.onclick=()=>{S.pb=b.dataset.pb;fn()});
function spark(rows,unit){// กราฟเส้นราคาต่อหน่วยตามเวลา (เก่า→ใหม่) SVG ล้วน — v0.8.4.3: เว้นขอบซ้ายสำหรับป้ายราคา และแถวป้ายวันที่แยกจากป้ายราคา ไม่ทับกัน
 const a=[...rows].reverse();if(a.length<2)return `<div class="mute">ต้องมีอย่างน้อย 2 ครั้งจึงแสดงกราฟ</div>`;const W=Math.round(Math.min(Math.max((window.innerWidth||360)-72,280),720)),H=120,PL=50,PR=16,PT=14,PB=30,ys=a.map(x=>x.unit_price),lo=Math.min(...ys),hi=Math.max(...ys),sp=Math.max(hi-lo,hi*0.02)||1,yl=(lo+hi)/2-sp/2;/* v0.9.23 ช่วงแกนขั้นต่ำ 2% ของราคา: ส่วนต่างระดับสตางค์ไม่ถูกขยายเป็นกราฟดิ่ง */
 const X=i=>PL+i*(W-PL-PR)/(a.length-1),Y=v=>H-PB-(v-yl)/sp*(H-PB-PT),pts=a.map((x,i)=>`${X(i).toFixed(1)},${Y(x.unit_price).toFixed(1)}`).join(" "),sy=lblY(Y(hi)+3,Y(lo)+3);
 return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-height:150px" role="img" aria-label="กราฟราคาต่อ${fU(unit)}"><line x1="${PL}" y1="${H-PB}" x2="${W-PR}" y2="${H-PB}" stroke="currentColor" opacity=".25"/><polyline points="${pts}" fill="none" stroke="var(--acc,#6ea8fe)" stroke-width="2"/>${a.map((x,i)=>`<circle cx="${X(i).toFixed(1)}" cy="${Y(x.unit_price).toFixed(1)}" r="3" fill="var(--acc,#6ea8fe)"><title>${esc(x.day)} ${fP(x.unit_price)}</title></circle>`).join("")}<text class="yl" x="${PL-6}" y="${sy[0].toFixed(1)}" font-size="11" text-anchor="end" fill="currentColor">${fP(hi)}</text><text class="yl" x="${PL-6}" y="${sy[1].toFixed(1)}"${hi-lo<=0.0101?" display=\"none\"":""} font-size="11" text-anchor="end" fill="currentColor">${fP(lo)}</text><text class="xl" x="${PL}" y="${H-8}" font-size="11" text-anchor="start" fill="currentColor">${esc(a[0].day)}</text><text class="xl" x="${W-PR}" y="${H-8}" font-size="11" text-anchor="end" fill="currentColor">${esc(a[a.length-1].day)}</text></svg>`}
function dimHtml(D,basis,noHist){const L=fU(D.unit),m=D.monthly,mm=Object.fromEntries(D.mom.map(x=>[x.month,x.pct]));
 const pv=D.rows[1],cg=pv&&pv.unit_price>0?(D.latest.unit_price-pv.unit_price)/pv.unit_price*100:null,cgH=cg==null?`<div class="hc-s">ซื้อครั้งแรกในช่วงนี้ — ยังไม่มีราคาก่อนหน้าให้เทียบ</div>`:`<div><span class="chg ${cg>0.005?"up":cg<-0.005?"dn":"fl"}">${cg>0.005?"▲ +":cg<-0.005?"▼ ":"● "}${cg.toFixed(2)}%</span> <span class="hc-s">จากครั้งก่อน (${fP(pv.unit_price)})</span></div>`;
 return `<div class="hero-c pr">${DECO}<div class="hc-l">ราคาซื้อล่าสุด · ${esc(D.latest.day)}</div><div class="hc-n num">${fP(D.latest.unit_price)} <small>บาท/${L}</small></div>${cgH}<div class="hc-s">${esc(D.latest.seller||"ไม่ระบุร้าน")}</div>
 ${spark(D.rows,D.unit)}</div>
 <div class="tiles"><div class="tile t-info"><div class="tl">เฉลี่ยถ่วงน้ำหนัก</div><div class="tv num">${fP(D.avg_all)}</div></div><div class="tile t-good"><div class="tl">ต่ำสุด</div><div class="tv num">${fP(D.min.unit_price)}</div><div class="ts">${esc(D.min.day)}</div></div><div class="tile t-cost"><div class="tl">สูงสุด</div><div class="tv num">${fP(D.max.unit_price)}</div><div class="ts">${esc(D.max.day)}</div></div></div>
 <div class="card"> <div class="mute" style="margin-top:8px">เฉลี่ยรายเดือน (ถ่วงน้ำหนัก = ยอดรวม ÷ ปริมาณรวม · เดือนตามเวลาไทย)</div>
 <table class="pt"><tr><th>เดือน</th><th>บาท/${L}</th><th>ปริมาณ</th><th>vs เดือนก่อน</th></tr>${[...m].reverse().map(x=>`<tr><td>${esc(x.month)}</td><td>${fP(x.avg)}</td><td>${fmtN(x.qty)} ${L} (${x.n} ครั้ง)</td><td>${mm[x.month]==null?"–":(mm[x.month]>0?"▲ +":mm[x.month]<0?"▼ ":"")+mm[x.month].toFixed(2)+"%"}</td></tr>`).join("")}</table>
 <div class="mute">"–" = ไม่มีข้อมูลเดือนก่อนหน้า จึงไม่เทียบ</div>
 ${noHist?"":`<b style="display:block;margin-top:8px">ประวัติการซื้อ</b>`}${noHist?"":D.rows.map(x=>`<div class="row tap" role="button" tabindex="0" data-rid="${x.receipt_id}"><div style="min-width:0;word-break:break-word"><div>${esc(x.day)} · ${esc(x.seller||"ไม่ระบุร้าน")}${x.receipt_no?" · เลขที่ "+esc(x.receipt_no):""}</div><div class="mute">${fmtN(x.qty)} ${L} · ${baht(x.total)} <span class="tag">${esc(TAXL[x.tax]||x.tax)}</span></div></div><div style="text-align:right;white-space:nowrap"><b>${fP(x.unit_price)}</b>/${L}<span class="chev">›</span></div></div>`).join("")}</div>`}
async function loadPoints(pids){if(!pids.length)return[];const pts=await fetchIn("v_price_points",PCOLS,pids,"product_id");try{const ids=[...new Set(pts.map(x=>x.receipt_item_id))],its=new Map((await fetchIn("receipt_items","id,qty,unit_price,line_total,net_amount,line_discount,allocated_bill_discount",ids)).map(i=>[i.id,i])),ovs=new Map((await fetchIn("receipt_item_quantities","receipt_item_id,status,weight_kg,volume_l,pieces,source",ids,"receipt_item_id")).map(o=>[o.receipt_item_id,o]));return pts.map(x=>refinePoint(x,its.get(x.receipt_item_id),ovs.get(x.receipt_item_id)))}catch(e){log("refine",e);return pts}}
async function priceStatus(){try{return await q(sb.rpc("price_history_status",{p_workspace_id:S.ws}))}catch(e){log("pstatus",e);if(noPriceMig(e)){S.noPrice=true;return null}throw e}}
async function priceView(d){const sub=esc(perTx(d));shell(hdr("หมวด: "+d.name,sub,catColor(d.cat))+catTabs(d)+skel());wireBack();tabsW(d);const my=TOK;let r,lk,pts,st;
 try{r=await pvLoadSafe(d);const iids=r.model.items.map(i=>i.item_id);
  try{lk=await fetchIn("receipt_item_products","receipt_item_id,product_id",iids,"receipt_item_id");st=await priceStatus();
   const pids=[...new Set([...lk.map(x=>x.product_id),...r.model.products.filter(p=>p.id).map(p=>p.id)])];pts=st?await loadPoints(pids):[]}
  catch(e){if(noPriceMig(e)){S.noPrice=true;lk=null}else throw e}}catch(e){return errView(e,()=>priceView(d))}
 if(my!==TOK)return;if(S.noPrice||!lk){shell(hdr("หมวด: "+d.name,sub,catColor(d.cat))+catTabs(d)+`<div class="card"><p class="mute">${NOMIG3}</p></div>`);wireBack();tabsW(d);return}
 const draw=()=>{const ls=new Set(lk.map(x=>x.receipt_item_id)),cov=coverage(r.model.items.map(i=>({amount:i.amountC/100,linked:ls.has(i.item_id)}))),M=buildPriceModel(pts,S.pb||"paid"),inCat=new Set(r.model.products.filter(p=>p.id).map(p=>p.id)),A=[],ai=x=>A.push(x)-1;
  const queue=r.model.products.map(p=>{const un=p.items.filter(i=>!ls.has(i.item_id));return{p,n:un.length,c:un.reduce((s,i)=>s+i.amountC,0)}}).filter(x=>x.n).sort((a,b)=>b.c-a.c).slice(0,15);
  shell(hdr("หมวด: "+d.name,sub,catColor(d.cat))+catTabs(d)+
  (st&&st.needs_sync?`<div class="warn">ประวัติราคายังไม่ตรงกับข้อมูลล่าสุด (ขาด ${st.missing} · ค้าง ${st.stale}) — ไม่กระทบใบเสร็จ <div class="bar"><button class="p" id="syp">อัปเดตประวัติราคา</button></div></div>`:S.syncFail?`<div class="warn">การอัปเดตประวัติราคาครั้งล่าสุดไม่สำเร็จ <div class="bar"><button class="p" id="syp">ลองอัปเดตอีกครั้ง</button></div></div>`:"")+
  `<div class="card"><b>การผูกสินค้า</b> <span class="mute">เป้าหมาย 80% ของมูลค่า (เป็นเป้า ไม่ใช่เงื่อนไขปิดเฟส)</span><div class="bb"><i style="width:${Math.min(100,cov.pct)}%"></i></div><div>ผูกแล้ว <b>${cov.pct}%</b> · ${baht(cov.linked)} จาก ${baht(cov.total)} ในหมวดนี้</div>${st&&st.linked_without_confirmed_quantity?`<div class="mute">ผูกแล้วแต่ยังไม่ได้ยืนยันปริมาณ ${st.linked_without_confirmed_quantity} รายการ — ไปแท็บ ปริมาณจัดซื้อ แล้วยืนยัน ราคาจึงจะขึ้นที่นี่</div>`:""}${st&&st.unresolved_primary_unit?`<div class="mute">${st.unresolved_primary_unit} รายการมีปริมาณหลายชนิดแต่ระบุหน่วยหลักไม่ได้ จึงยังไม่เข้าประวัติราคา (เปิดสินค้าเพื่อดูเหตุผลรายรายการ)</div>`:""}${st&&st.missing_standard_unit?`<div class="mute">${st.missing_standard_unit} รายการที่ปริมาณไม่ใช่หน่วยมาตรฐาน (กก./ลิตร/ชิ้นอย่างเดียว) จะไม่เข้าประวัติราคา</div>`:""}</div>`+basisBar()+
  (M.filter(x=>inCat.has(x.product_id)).length?M.filter(x=>inCat.has(x.product_id)).map(P=>{const k=ai({v:"pvp",f:d.f,t:d.t,cat:d.cat,name:d.name,exp:d.exp,key:"p:"+P.product_id});return `<div class="card tap li" role="button" tabindex="0" data-a="${k}"><div class="lr"><span class="ll"><b>${esc(P.name)}</b></span><span class="chev">›</span></div>${Object.values(P.dims).map(D=>`<div>ล่าสุด <b>${fP(D.latest.unit_price)}</b>/${fU(D.unit)} · เฉลี่ย ${fP(D.avg_all)} · ${D.rows.length} ครั้ง${(()=>{const x=D.mom[D.mom.length-1];return x&&x.pct!=null?` · เดือนล่าสุด ${x.pct>0?"▲ +":x.pct<0?"▼ ":""}${x.pct.toFixed(2)}%`:""})()}</div>`).join("")}</div>`}).join(""):`<div class="card"><p class="mute">ยังไม่มีประวัติราคาในหมวดนี้ — ผูกสินค้า (ด้านล่าง) และยืนยันปริมาณในแท็บ ปริมาณจัดซื้อ</p></div>`)+
  `<div class="card"><b>รอผูกสินค้า</b> <span class="mute">เรียงตามมูลค่า</span>${queue.length?queue.map((x,k)=>`<div class="row"><div style="min-width:0;word-break:break-word">${esc(x.p.name)}<div class="mute">${x.n} รายการยังไม่ผูก · ${baht(x.c/100)}</div></div><button class="s sm qk" data-k="${k}">ผูกสินค้า</button></div>`).join(""):`<div class="okl">✓ ผูกครบทุกรายการในหมวดนี้</div>`}</div>`);
  wireBack();tabsW(d);tapW(A);basisW(draw);const sy=$("#syp");if(sy)sy.onclick=()=>run(async()=>{const ok=await syncPrice(null);if(ok)toast("อัปเดตประวัติราคาแล้ว");await priceView(d)});
  document.querySelectorAll(".qk").forEach(b=>b.onclick=()=>mapSheet(queue[+b.dataset.k].p,r))};draw()}
async function supCmp(p,box){if(S.noSup||!box)return;try{const pts=await q(sb.from("v_supplier_price_points").select(SPCOLS).eq("product_id",p.id).order("receipt_item_id")),CP=comparePrices(pts,S.pb||"paid");
  box.insertAdjacentHTML("beforeend",`<b style="display:block;margin:10px 0 4px">เปรียบเทียบราคาระหว่างผู้ขาย</b>`+(CP.length?CP.map(C=>cmpHtml(C)).join("")+`<div class="mute">ใช้ฐานราคาเดียวกับที่เลือกด้านบน · เฉพาะผู้ขายที่ระบุได้จึงนับว่าเทียบได้</div>`:`<div class="mute">ยังไม่มีข้อมูลราคาตามผู้ขาย</div>`))}catch(e){log("supcmp",e);if(noSupMig(e))S.noSup=true}}
async function unresFor(p){try{const ids=new Set(p.items.map(i=>i.item_id)),rows=await q(sb.rpc("price_history_unresolved",{p_workspace_id:S.ws}));return new Map(rows.filter(x=>ids.has(x.receipt_item_id)).map(x=>[x.receipt_item_id,x.reason]))}catch(e){log("unres",e);return new Map()}} // ไม่มี 017 หรือเรียกไม่ได้ = ไม่แสดงเหตุผล (ไม่กระทบอย่างอื่น)
function unresRows(U){document.querySelectorAll("[data-iid]").forEach(e=>{const c=U.get(e.dataset.iid);if(!c||e.querySelector("[data-why]"))return;const h=e.firstElementChild;if(h)h.insertAdjacentHTML("beforeend",`<div class="mute t-pend-txt" data-why>ไม่เข้าประวัติราคา: ${esc(unresText(c))}</div>`)})}
/* v0.9.13 Product Detail: ราคาในช่วงที่เลือก = buildPriceModel เดิม ป้อนเฉพาะจุดราคาในช่วง (สูตรเดียวกับ Dashboard Watchlist) */
async function pvPrice(p,d){const pts=await loadPoints([p.id]),b=S.pb||"paid",inR=x=>(!d.f||x>=d.f)&&(!d.t||x<=d.t);return{Mr:buildPriceModel(pts.filter(x=>inR(x.day_bkk)),b)[0],Ma:buildPriceModel(pts,b)[0]}}
const pvPct=D=>D.avg_all>0&&D.rows.length>1?(Math.abs(D.latest.unit_price-D.avg_all)<=0.0101?0:(D.latest.unit_price-D.avg_all)/D.avg_all*100):null; // ต่างกันไม่เกิน 1 สตางค์ = เท่ากัน (ไม่แสดงการปัดเศษเป็นขึ้น/ลงราคา)
const IC_I=(inner)=>`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;
const pvIllu=tn=>{const c=tn==="up"?["#F6C6D1","#FBE3E9","#FFFFFF","#FFB3C6"]:tn==="dn"?["#BFEFE3","#DFF8F0","#FFFFFF","#8CF0D8"]:["#C9D3D9","#E3E9EC","#FFFFFF","#C3CFD5"],h=tn==="up"?[22,36,52]:tn==="dn"?[52,36,22]:[36,36,36],ln=tn==="up"?"M30 56l22-14 16 8 28-24":tn==="dn"?"M30 30l22 14 16-8 28 24":"M30 44h66",ar=tn==="up"?"M84 26h12v12":tn==="dn"?"M84 62h12V50":"";
 return `<svg class="deco" viewBox="0 0 120 120" aria-hidden="true"><circle cx="64" cy="62" r="46" fill="#fff" opacity=".10"/>${[34,54,74].map((x,i)=>`<rect x="${x}" y="${90-h[i]}" width="14" height="${h[i]}" rx="4" fill="${c[i]}"/>`).join("")}<path d="${ln}" fill="none" stroke="${c[3]}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"${tn==="fl"?' stroke-dasharray="1 9"':""}/>${ar?`<path d="${ar}" fill="none" stroke="${c[3]}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`:""}</svg>`};
function pvOverview(D){const L=fU(D.unit),pc=pvPct(D),tn=pc==null?"fl":tone(pc),lbl=D.rows.length<2?"ซื้อครั้งเดียวในช่วงนี้":tn==="fl"?"= ค่าเฉลี่ย":(pc>0?"▲ ":"▼ ")+Math.abs(pc).toFixed(2)+"%";
 return `<div class="hero-c pr pd-${tn}">${pvIllu(tn)}<div class="hc-top"><div class="hc-l">ราคาเฉลี่ยถ่วงน้ำหนัก · ช่วงที่เลือก</div>${infB()}</div>${infT("ราคาเฉลี่ยถ่วงน้ำหนัก = ยอดรวม ÷ ปริมาณรวม ของการซื้อในช่วงที่เลือก ตามฐานราคาที่เลือก (รวม VAT/ก่อน VAT) เฉพาะรายการที่ทราบปริมาณ · ▲ ราคาล่าสุดสูงกว่าราคาเฉลี่ย ▼ ต่ำกว่า เทียบกับราคาเฉลี่ย ไม่ใช่ราคาซื้อครั้งก่อน")}<div class="hc-n num">${baht(D.avg_all)}</div><div class="hc-s">ต่อ${UFULL[D.unit]||L}</div><div class="hc-div"></div><div class="hc-row"><span>ล่าสุด <b class="num">${baht(D.latest.unit_price)}</b>/${L}<br><span class="hc-s">${thS(D.latest.day)} · ${esc(D.latest.seller||"ไม่ระบุร้าน")}</span></span><span class="chg ${tn} pvc">${lbl}</span></div></div>`}
function pvTrend(D){return `<div class="card"><div class="sch"><b>แนวโน้มราคา</b><span class="mute">${D.rows.length} ครั้ง</span>${infB()}</div>${infT("แสดงเฉพาะการซื้อในช่วงที่เลือก · เส้นประ = ราคาเฉลี่ยถ่วงน้ำหนัก · จุดใหญ่ = ซื้อล่าสุด")}${trendSvg(D,D.avg_all,pvPct(D)==null?"fl":tone(pvPct(D)))}</div>`}
function pvStats(D){const L=fU(D.unit),m=D.monthly,mm=Object.fromEntries(D.mom.map(x=>[x.month,x.pct]));
 return `<div class="card"><div class="sch"><b>สถิติราคา</b><span class="mute">บาท/${L}</span>${infB()}</div>${infT("ต่ำสุด/สูงสุด = ราคาต่อหน่วยของการซื้อครั้งนั้นในช่วงที่เลือก · เฉลี่ย = ถ่วงน้ำหนักตามปริมาณ")}<div class="tiles t3" style="margin:10px 0 4px"><div class="tile t-teal"><div class="tl">ต่ำสุด</div><div class="tv num">${fP(D.min.unit_price)}</div><div class="ts">${thS(D.min.day)}</div></div><div class="tile t-lav"><div class="tl">เฉลี่ย</div><div class="tv num">${fP(D.avg_all)}</div></div><div class="tile t-rose"><div class="tl">สูงสุด</div><div class="tv num">${fP(D.max.unit_price)}</div><div class="ts">${thS(D.max.day)}</div></div></div>
 <details class="mo"><summary>เฉลี่ยรายเดือน</summary><table class="pt"><tr><th>เดือน</th><th>บาท/${L}</th><th>ปริมาณ</th><th>vs เดือนก่อน</th></tr>${[...m].reverse().map(x=>`<tr><td>${esc(x.month)}</td><td>${fP(x.avg)}</td><td>${fmtN(x.qty)} ${L} (${x.n} ครั้ง)</td><td>${mm[x.month]==null?"–":(mm[x.month]>0?"▲ +":mm[x.month]<0?"▼ ":"")+mm[x.month].toFixed(2)+"%"}</td></tr>`).join("")}</table><div class="mute">"–" = ไม่มีข้อมูลเดือนก่อนหน้า จึงไม่เทียบ</div></details></div>`}
function pvSummary(p){const kn=p.items.filter(i=>i.state==="auto"||i.state==="confirmed"||i.state==="pack").length;
 return `<div class="card"><div class="sch"><b>สรุปการซื้อ</b>${infB()}</div>${infT(`ยอดซื้อรวมนับทุกรายการของสินค้านี้ในช่วงที่เลือก · ราคาเฉลี่ยและสถิติคำนวณเฉพาะรายการที่ทราบปริมาณ (ทราบ ${kn} จาก ${p.items.length} รายการ)`)}<div class="tiles t3" style="margin:10px 0 8px"><div class="tile t-teal"><div class="tl">ยอดซื้อรวม</div><div class="tv num">${baht(p.amountC/100)}</div></div><div class="tile t-info"><div class="tl">ปริมาณซื้อรวม</div><div class="tv num">${esc(sumTxt(p.weight,p.volume,p.pieces))}</div></div><div class="tile t-lav"><div class="tl">จำนวนครั้ง</div><div class="tv num">${p.nReceipts} ครั้ง</div></div></div><button type="button" class="s wall" id="pvh">ดูประวัติการซื้อ ›</button></div>`}
async function priceCard(p,d){const box=$("#pcard");if(!box)return;d=d||S.pvr?.d||{};const wire=()=>{const b=$("#pvh");if(b)b.onclick=()=>run(()=>push({...d,v:"pvh"}))};
 if(!p.id||S.noPrice){box.innerHTML=pvSummary(p);return wire()}
 try{const{Mr,Ma}=await pvPrice(p,d),my=TOK;if(my!==TOK||!$("#pcard"))return;
  const dims=Mr?Object.values(Mr.dims):[],U=await unresFor(p),Da=Ma?Object.values(Ma.dims):[];
  const body=dims.length?dims.map(D=>pvOverview(D)+pvTrend(D)+pvStats(D)).join(""):Da.length?`<div class="card"><p class="mute">ไม่มีการซื้อในช่วงที่เลือก — ซื้อล่าสุด ${thS(Da[0].latest.day)} เลือกช่วงเวลาที่กว้างขึ้นเพื่อดูราคา</p></div>`:`<div class="card"><p class="mute">${U.size?`ยังไม่มีประวัติราคา — มี ${U.size} รายการที่มีปริมาณหลายชนิดแต่ระบุหน่วยหลักไม่ได้ (ดูเหตุผลที่แต่ละรายการในหน้าประวัติการซื้อ) ปริมาณที่คุณยืนยันไว้ยังอยู่ครบ`:"ยังไม่มีประวัติราคา — ต้องผูกสินค้าและยืนยันปริมาณ และใบเสร็จต้องยืนยันแล้ว"}</p></div>`;
  $("#pcard").innerHTML=`${basisBar()}${dims.length>1?`<div class="mute">สินค้านี้มีหลายหน่วย ระบบแสดงแยกตามหน่วย ไม่รวมหรือเปรียบเทียบข้ามหน่วย</div>`:""}${body}${pvSummary(p)}<div id="scmp"></div>`;
  await supCmp(p,$("#scmp"));basisW(()=>priceCard(p,d));wire()}catch(e){log("pcard",e);if(noPriceMig(e)){S.noPrice=true;box.innerHTML=`<div class="mute">${NOMIG3}</div>`+pvSummary(p);wire()}else{box.innerHTML=`<div class="warn">โหลดประวัติราคาไม่สำเร็จ: ${esc(msg(e))}</div>`+pvSummary(p);wire()}}}


/* ===== v0.9.6 ติดตามราคา (Dashboard) + หน้าสินค้าตามต้นแบบ — ใช้ v_price_points + buildPriceModel เดิม เทียบเฉพาะหน่วยเดียวกันและฐาน VAT เดียวกัน ===== */
const UFULL={kg:"กิโลกรัม",l:"ลิตร",pcs:"ชิ้น"};
const tone=p=>p==null?"fl":p>0.005?"up":p<-0.005?"dn":"fl";
const pctTxt=p=>p==null?"":(p>0.005?"+":"")+p.toFixed(2)+"%";
function miniSp(vals,tn,avg){const a=vals.map(Number).filter(Number.isFinite),W=110,H=34,av=Number.isFinite(avg)?avg:null;
 if(a.length<2)return `<svg class="msp ${tn}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><line x1="2" y1="17" x2="${W-2}" y2="17" stroke-width="2" stroke-dasharray="3 3"/></svg>`;
 const all=av==null?a:[...a,av],lo=Math.min(...all),hi=Math.max(...all),sp=Math.max(hi-lo,hi*0.02)||1,yl=(lo+hi)/2-sp/2,X=i=>2+i*(W-4)/(a.length-1),Y=v=>H-4-(v-yl)/sp*(H-8),pts=a.map((v,i)=>`${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(" ");
 return `<svg class="msp ${tn}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><polygon points="${X(0).toFixed(1)},${H} ${pts} ${X(a.length-1).toFixed(1)},${H}" class="ar"/>${av==null?"":`<line class="avl" x1="2" x2="${W-2}" y1="${Y(av).toFixed(1)}" y2="${Y(av).toFixed(1)}" stroke-width="1.2" stroke-dasharray="3 3"/>`}<polyline points="${pts}" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`}
/* ===== v0.9.12 Smart Price Watchlist =====
   ค่าเริ่มต้น (ผู้ใช้ยังไม่ตั้งค่า) = 6 สินค้า/หน่วยที่มียอดซื้อสูงสุดในช่วงที่เลือก (ยอดรวมตามฐานราคาที่เลือก) และมีราคาต่อหน่วยจริงในช่วงนั้น — เงื่อนไขเดิมของระบบ
   รายการของผู้ใช้เก็บในตาราง price_watchlists (แยกผู้ใช้+Workspace, RLS) ถ้ายังไม่ได้รัน migration 024 จะใช้รายการอัตโนมัติและซ่อนปุ่มจัดการ */
const noWlE=e=>/price_watchlists|schema cache|Could not find|does not exist/i.test(e?.message||"");
async function wlGet(){if(S.noWl||!S.user)return null;try{const r=await q(sb.from("price_watchlists").select("product_ids").eq("workspace_id",S.ws).eq("user_id",S.user.id).maybeSingle());S.wl=r&&r.product_ids&&r.product_ids.length?r.product_ids:null;return S.wl}catch(e){log("wl",e);if(noWlE(e))S.noWl=true;return null}}
async function wlSave(ids){if(!ids||!ids.length){await q(sb.from("price_watchlists").delete().eq("workspace_id",S.ws).eq("user_id",S.user.id));S.wl=null}else{await q(sb.from("price_watchlists").upsert({workspace_id:S.ws,user_id:S.user.id,product_ids:ids,updated_at:new Date().toISOString()},{onConflict:"workspace_id,user_id"}));S.wl=ids}}
const WL_MAX=20;
function ptBuild(M,f,t,ls){const inR=d=>(!f||d>=f)&&(!t||d<=t),it=new Map(ls.map(x=>[x.item_id,x.category_id||""])),rows=[];
 for(const P of M)for(const D of Object.values(P.dims)){const inr=D.rows.filter(x=>inR(x.day));
  if(!inr.length){rows.push({P,D,cur:null,last:D.rows[0],pct:null,spend:0,hist:[],cat:undefined,avg:null,n:0});continue}
  const cur=inr[0],spend=inr.reduce((a,x)=>a+x.total,0),qty=inr.reduce((a,x)=>a+x.qty,0),avg=qty>0?inr.reduce((a,x)=>a+x.pv,0)/qty:null,hist=inr.slice(0,10).reverse().map(x=>x.unit_price),
   hit=inr.find(x=>it.has(x.item_id)),cat=hit?it.get(hit.item_id):undefined,pct=avg>0&&inr.length>1?(Math.abs(cur.unit_price-avg)<=0.0101?0:(cur.unit_price-avg)/avg*100):null;
  rows.push({P,D,cur,last:cur,pct,spend,hist,cat,avg,n:inr.length})}
 return rows}
const ptAuto=all=>all.filter(r=>r.n>0).sort((a,b)=>b.spend-a.spend).slice(0,6);
function ptRows(ids,all,names){const out=[];for(const id of ids){const rs=all.filter(r=>r.P.product_id===id);
  if(!rs.length){out.push({nodata:true,P:{product_id:id,name:names.get(id)||"สินค้า"},n:0});continue}
  const inr=rs.filter(r=>r.n>0).sort((a,b)=>b.spend-a.spend);out.push(...(inr.length?inr:[rs[0]]))}
 return out}
function ptRow(r,i,o={}){const L=r.D?fU(r.D.unit):"",pid=r.P.product_id,
  star=o.star?`<button type="button" class="wst${o.on?" on":""}" data-pid="${pid}" aria-pressed="${o.on?"true":"false"}" aria-label="${o.on?"เลิกติดตาม ":"ติดตาม "}${esc(r.P.name)}">${o.on?"★":"☆"}</button>`:"";
 if(r.nodata)return `<div class="prw st"><div class="pn"><div class="pnl">${star}<b>${esc(r.P.name)}</b></div><div class="mute">ยังไม่มีข้อมูลราคาต่อหน่วย (ยังไม่ผูกหน่วย/ปริมาณจากใบเสร็จที่ยืนยันแล้ว)</div></div></div>`;
 if(r.n===0)return `<div class="prw st"><div class="pn"><div class="pnl">${star}<b>${esc(r.P.name)}</b></div><div class="mute">ซื้อล่าสุด ${thS(r.last.day)}</div></div><div class="pa"><span class="mute">ไม่มีการซื้อในช่วงนี้</span></div></div>`;
 const tn=r.pct==null?"fl":tone(r.pct),lbl=r.n<2?"ซื้อครั้งเดียวในช่วงนี้":tn==="fl"?"= ค่าเฉลี่ย":(r.pct>0?"▲ ":"▼ ")+Math.abs(r.pct).toFixed(2)+"%";
 return `<div class="prw${r.cat!==undefined?" tap":""}" data-i="${i}"${r.cat!==undefined?' role="button" tabindex="0"':""}><div class="pn"><div class="pnl">${star}<b>${esc(r.P.name)}</b></div><div class="mute">ซื้อล่าสุด ${thS(r.cur.day)}${r.D&&r.D.unit&&o.unit?" · ต่อ"+L:""}</div></div><div class="pa"><b class="num">${baht(r.avg)}</b><span class="mute">/${L} · เฉลี่ย</span></div><div class="ps">${miniSp(r.hist,tn,r.avg)}</div><div class="pl"><span class="mute">ล่าสุด <b class="num">${baht(r.cur.unit_price)}</b>/${L}</span><div class="pc ${tn}">${lbl}</div></div></div>`}
function ptWire(root,list,f,t){root.querySelectorAll(".prw.tap").forEach(e=>{const r=list[+e.dataset.i],go1=()=>run(()=>push({v:"pvp",f,t,cat:r.cat,name:(R.cats.find(c=>c.id===r.cat)||{}).name||"ไม่ระบุหมวด",key:"p:"+r.P.product_id}));e.onclick=ev=>{if(ev.target.closest(".wst"))return;go1()};e.onkeydown=ev=>{if(ev.target.closest(".wst"))return;if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();go1()}}})}
const WL_TIP="ราคาเฉลี่ยถ่วงน้ำหนักตามปริมาณซื้อในช่วงที่เลือก · ตัวเลขใหญ่คือราคาเฉลี่ย ส่วน “ล่าสุด” คือราคาซื้อครั้งล่าสุด · ▲ ราคาล่าสุดสูงกว่าราคาเฉลี่ย (สีชมพู) · ▼ ต่ำกว่าราคาเฉลี่ย (สีเขียว) · % เทียบกับราคาเฉลี่ย ไม่ใช่ราคาซื้อครั้งก่อน · เส้นประในกราฟ = ราคาเฉลี่ย · สินค้าเดียวกัน หน่วยเดียวกัน ฐานราคาเดียวกัน เฉพาะใบเสร็จที่ยืนยันแล้ว",
 WL_TIP2=" · รายการอัตโนมัติ = 6 สินค้าที่ซื้อมูลค่าสูงสุดในช่วงที่เลือก (ที่มีราคาต่อหน่วย) กดไอคอนจัดการเพื่อเลือกรายการเอง";
const WL_ICON='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.2"/><circle cx="8" cy="17" r="2.2"/></svg>';
async function priceTrack(ls,f,t){const my=TOK;let box=$("#ptrk");if(!box)return;
 try{const [pts,wl]=await Promise.all([q(sb.from("v_price_points").select(PCOLS).order("purchased_at",{ascending:false}).limit(3000)),wlGet()]);
  if(my!==TOK||!$("#ptrk"))return;box=$("#ptrk");
  const M=buildPriceModel(pts,S.pb||"paid"),all=ptBuild(M,f,t,ls),auto=ptAuto(all);S.ptc={ls,f,t,M,all,auto};
  const custom=!!(wl&&wl.length);let names=new Map(M.map(P=>[P.product_id,P.name]));
  if(custom){const miss=wl.filter(id=>!names.has(id));if(miss.length){try{for(const p of await q(sb.from("products").select("id,name").in("id",miss)))names.set(p.id,p.name)}catch(e){log("wln",e)}}}
  const top=custom?ptRows(wl,all,names):auto;
  const head=`<div class="sch"><b>ติดตามราคาวัตถุดิบ</b><span class="mute">ราคาเฉลี่ยต่อหน่วย</span>${custom?'<span class="wlc">รายการของฉัน</span>':""}${infB()}${S.noWl?"":`<button type="button" class="ibt" id="wlb" aria-label="จัดการรายการติดตาม">${WL_ICON}</button>`}</div>${infT(WL_TIP+(S.noWl?"":WL_TIP2))}`,
   foot=`<button type="button" class="s wall" id="pall">ดูราคาสินค้าทั้งหมด ›</button>`;
  if(!top.length){box.innerHTML=head+`<div class="empty">${ILLU_EMPTY}<div class="mute">ยังไม่มีประวัติราคาในช่วงนี้ — ยืนยันใบเสร็จและผูกสินค้า ระบบจะแสดงราคาล่าสุดและแนวโน้มให้อัตโนมัติ</div></div>`+foot}
  else box.innerHTML=head+top.map((r,i)=>ptRow(r,i)).join("")+foot;
  ptWire(box,top,f,t);const pa=$("#pall");if(pa)pa.onclick=()=>run(()=>push({v:"pall",f,t}));const wb=$("#wlb");if(wb)wb.onclick=()=>wlSheet(custom?wl:auto.map(r=>r.P.product_id).filter((x,i,a)=>a.indexOf(x)===i));
 }catch(e){log("ptrk",e);if(noPriceMig(e)){S.noPrice=true;box.remove()}else box.innerHTML=`<div class="lr"><b>ติดตามราคาวัตถุดิบ</b></div><div class="mute">โหลดข้อมูลราคาไม่สำเร็จ ลองเปิดหน้านี้ใหม่</div>`}}
async function wlSheet(init){let cur=[...init],prods=[],err="",qs="";const C=S.ptc,has=new Set((C?.M||[]).map(P=>P.product_id));
 try{prods=await loadProducts()}catch(e){log("wlp",e)}
 const nm=new Map(prods.map(p=>[p.id,p.name]));for(const P of C?.M||[])if(!nm.has(P.product_id))nm.set(P.product_id,P.name);
 sheet(`<h3 style="margin:0 0 4px">จัดการรายการติดตามราคา</h3><div class="mute" id="wlm"></div><div id="wll"></div><label style="margin-top:10px">เพิ่มสินค้า<input id="wls" type="search" placeholder="พิมพ์ชื่อสินค้าเพื่อค้นหา" autocomplete="off"></label><div id="wlc"></div><div class="warn" id="wle" hidden></div><div class="wlbt"><button type="button" class="p" id="wlsv">บันทึก</button><button type="button" class="s" id="wlau">กลับไปใช้รายการอัตโนมัติ</button></div>`,el=>{
  const paint=()=>{el.querySelector("#wlm").textContent=`ติดตาม ${cur.length} จาก ${WL_MAX} รายการ · เรียงตามลำดับที่แสดงบน Dashboard`;
   el.querySelector("#wll").innerHTML=cur.length?cur.map((id,i)=>`<div class="wli" data-id="${id}"><span class="wn">${esc(nm.get(id)||"สินค้า")}${has.has(id)?"":' <span class="mute">· ยังไม่มีข้อมูลราคา</span>'}</span><button type="button" class="wb" data-m="up" aria-label="เลื่อนขึ้น"${i?"":" disabled"}>↑</button><button type="button" class="wb" data-m="dn" aria-label="เลื่อนลง"${i<cur.length-1?"":" disabled"}>↓</button><button type="button" class="wb x" data-m="rm" aria-label="ลบออก">✕</button></div>`).join(""):`<div class="mute" style="padding:8px 0">ยังไม่มีรายการ — ค้นหาแล้วเพิ่มสินค้าด้านล่าง หรือกลับไปใช้รายการอัตโนมัติ</div>`;
   const k=qs.trim().toLowerCase(),cs=k?prods.filter(p=>!cur.includes(p.id)&&String(p.name).toLowerCase().includes(k)).slice(0,30):[];
   el.querySelector("#wlc").innerHTML=k?(cs.length?cs.map(p=>`<div class="wli" data-id="${p.id}"><span class="wn">${esc(p.name)}${has.has(p.id)?"":' <span class="mute">· ยังไม่มีข้อมูลราคา</span>'}</span><button type="button" class="wb add" data-m="add">+ เพิ่ม</button></div>`).join(""):`<div class="mute" style="padding:6px 0">ไม่พบสินค้า</div>`):"";
   const e=el.querySelector("#wle");e.hidden=!err;e.textContent=err};
  el.addEventListener("click",ev=>{const b=ev.target.closest("[data-m]");if(!b)return;const id=b.closest(".wli").dataset.id,i=cur.indexOf(id);err="";
   if(b.dataset.m==="add"){if(cur.length>=WL_MAX)err=`ติดตามได้สูงสุด ${WL_MAX} รายการ`;else{cur.push(id);qs="";el.querySelector("#wls").value=""}}
   else if(b.dataset.m==="rm")cur.splice(i,1);else if(b.dataset.m==="up"&&i>0)[cur[i-1],cur[i]]=[cur[i],cur[i-1]];else if(b.dataset.m==="dn"&&i<cur.length-1)[cur[i+1],cur[i]]=[cur[i],cur[i+1]];paint()});
  el.querySelector("#wls").oninput=ev=>{qs=ev.target.value;paint()};
  const fin=async(ids,msg)=>{try{await wlSave(ids);closeSheet();toast(msg);if(C)await priceTrack(C.ls,C.f,C.t)}catch(e){log("wlsave",e);err="บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง";paint()}};
  el.querySelector("#wlsv").onclick=()=>fin(cur,cur.length?"บันทึกรายการติดตามแล้ว":"ใช้รายการอัตโนมัติ");
  el.querySelector("#wlau").onclick=()=>fin(null,"กลับไปใช้รายการอัตโนมัติแล้ว");
  paint()})}
const PA_SORT=[["spend","ยอดจัดซื้อสูงสุด"],["name","ชื่อสินค้า ก–ฮ"],["up","ราคาเพิ่มขึ้น (เทียบค่าเฉลี่ย)"],["dn","ราคาลดลง (เทียบค่าเฉลี่ย)"]];
async function pallView(d){const sub=esc(perTx(d));shell(hdr("ราคาสินค้าทั้งหมด",sub)+skel());wireBack();const my=TOK;let pts,ls,prods=[],wl;
 try{[pts,ls,wl]=await Promise.all([q(sb.from("v_price_points").select(PCOLS).order("purchased_at",{ascending:false}).limit(3000)),lns(d.f,d.t),wlGet()]);try{prods=await loadProducts()}catch(e){log("pap",e)}}
 catch(e){if(noPriceMig(e)){S.noPrice=true;shell(hdr("ราคาสินค้าทั้งหมด",sub)+`<div class="card"><p class="mute">${NOMIG3}</p></div>`);return wireBack()}log("pall",e);return errView(e,()=>pallView(d))}
 if(my!==TOK)return;const PA=S.pa||(S.pa={q:"",sort:"spend"});
 const draw=()=>{const M=buildPriceModel(pts,S.pb||"paid"),all=ptBuild(M,d.f,d.t,ls),auto=ptAuto(all).map(r=>r.P.product_id),inM=new Set(M.map(P=>P.product_id));
  let list=all.slice();for(const p of prods)if(!inM.has(p.id))list.push({nodata:true,P:{product_id:p.id,name:p.name},n:0});
  const watch=()=>new Set(S.wl&&S.wl.length?S.wl:auto),rank=r=>r.nodata?3:r.n===0?2:r.pct==null?1:0;
  const rows=()=>{const k=PA.q.trim().toLowerCase();let L=k?list.filter(r=>String(r.P.name).toLowerCase().includes(k)):list.slice();
   const nm=(a,b)=>String(a.P.name).localeCompare(String(b.P.name),"th");
   if(PA.sort==="name")L.sort(nm);else if(PA.sort==="spend")L.sort((a,b)=>(b.n>0)-(a.n>0)||b.spend-a.spend||rank(a)-rank(b)||nm(a,b));
   else{const sg=PA.sort==="up"?-1:1;L.sort((a,b)=>(a.pct==null)-(b.pct==null)||(a.pct==null?0:sg*(a.pct-b.pct))||rank(a)-rank(b)||nm(a,b))}
   return L};
  shell(hdr("ราคาสินค้าทั้งหมด",sub)+`<div class="card"><label>ค้นหาสินค้า<input id="pas" type="search" value="${esc(PA.q)}" placeholder="พิมพ์ชื่อสินค้า" autocomplete="off"></label><label>เรียงตาม<select id="pao">${sel(PA_SORT,PA.sort)}</select></label>${basisBar()}</div><div id="pal"></div>`);
  const paint=()=>{const L=rows(),w=watch();$("#pal").innerHTML=`<div class="mute" style="margin:0 2px 6px">${L.length} รายการ · ★ = กำลังติดตามบน Dashboard${PA.sort==="up"||PA.sort==="dn"?" · เรียงตามส่วนต่างระหว่างราคาล่าสุดกับราคาเฉลี่ย (ไม่ใช่ราคาซื้อครั้งก่อน)":""}</div>`+(L.length?`<div class="card ptk">${L.map((r,i)=>ptRow(r,i,{star:!S.noWl,on:w.has(r.P.product_id)})).join("")}</div>`:`<div class="card"><p class="mute">ไม่พบสินค้า</p></div>`);
   ptWire($("#pal"),L,d.f,d.t);
   $("#pal").querySelectorAll(".wst").forEach(b=>b.onclick=async ev=>{ev.stopPropagation();if(S.wlb)return;const pid=b.dataset.pid,on=b.classList.contains("on");let c=S.wl&&S.wl.length?[...S.wl]:[...auto];
    if(on)c=c.filter(x=>x!==pid);else if(c.length>=WL_MAX)return toast(`ติดตามได้สูงสุด ${WL_MAX} รายการ`);else c.push(pid);
    S.wlb=true;try{await wlSave(c.length?c:null);toast(on?"เลิกติดตามแล้ว":"เพิ่มในรายการติดตามแล้ว");paint()}catch(e){log("wlstar",e);toast("บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง")}finally{S.wlb=false}})};
  wireBack();basisW(draw);$("#pas").oninput=e=>{PA.q=e.target.value;paint()};$("#pao").onchange=e=>{PA.sort=e.target.value;paint()};paint()};draw()}
const lblY=(h,l)=>{if(l-h>=14)return[h,l];const c=(h+l)/2;return[c-7,c+7]};
function trendSvg(D,avg,st){const a=[...D.rows].reverse();if(a.length<2)return `<div class="mute" style="padding:12px 0">ซื้อครั้งเดียว — ยังไม่มีแนวโน้มให้เทียบ</div>`;
 const W=Math.round(Math.min(Math.max((window.innerWidth||360)-72,280),720)),H=170,PL=52,PR=14,PT=14,PB=30,ys=a.map(x=>x.unit_price),av=Number.isFinite(avg)?avg:null,yz=av==null?ys:[...ys,av],lo=Math.min(...yz),hi=Math.max(...yz),flat=hi-lo<=0.0101,sp=Math.max(hi-lo,hi*0.02)||1,yl=(lo+hi)/2-sp/2;
 const X=i=>PL+i*(W-PL-PR)/(a.length-1),Y=v=>flat?(PT+H-PB)/2:H-PB-(v-yl)/sp*(H-PB-PT),pts=a.map((x,i)=>`${X(i).toFixed(1)},${Y(x.unit_price).toFixed(1)}`).join(" "),last=a[a.length-1],tn=st||tone(a.length>1&&a[a.length-2].unit_price>0?(last.unit_price-a[a.length-2].unit_price)/a[a.length-2].unit_price*100:null);
 const g=[0,.5,1].map(k=>H-PB-k*(H-PB-PT)),[yh,yw]=lblY(Y(hi)+4,Y(lo)+4);/* v0.9.23 ป้ายราคาสูง/ต่ำห่างกันอย่างน้อย 14px ไม่ซ้อนกัน (ราคาจริงยังอ่านได้ครบ) */
 return `<svg class="trd${st?" "+st:""}" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="แนวโน้มราคาต่อ${fU(D.unit)}">${g.map(y=>`<line x1="${PL}" y1="${y.toFixed(1)}" x2="${W-PR}" y2="${y.toFixed(1)}" class="gl"/>`).join("")}<polygon points="${X(0).toFixed(1)},${H-PB} ${pts} ${X(a.length-1).toFixed(1)},${H-PB}" class="ar"/>${av==null?"":`<line x1="${PL}" x2="${W-PR}" y1="${Y(av).toFixed(1)}" y2="${Y(av).toFixed(1)}" class="avl" stroke-width="1.4"/>`}<polyline points="${pts}" class="ln" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>${a.map((x,i)=>`<circle cx="${X(i).toFixed(1)}" cy="${Y(x.unit_price).toFixed(1)}" r="${i===a.length-1?5.5:3.6}" class="${i===a.length-1?"dl "+tn:"dt"}"><title>${esc(x.day)} ${fP(x.unit_price)}</title></circle>`).join("")}<text x="${PL-8}" y="${yh.toFixed(1)}" text-anchor="end" class="yt">${fP(hi)}</text>${flat?"":`<text x="${PL-8}" y="${yw.toFixed(1)}" text-anchor="end" class="yt">${fP(lo)}</text>`}<text x="${PL}" y="${H-8}" class="xt">${esc(a[0].day)}</text><text x="${W-PR}" y="${H-8}" text-anchor="end" class="xt">${esc(a[a.length-1].day)}</text></svg>`}
const dShort=d=>{const[y,m,dd]=d.split("-");return `${+dd} ${MN[+m-1]}`};
/* ===== v0.8.4.3 ผู้ขาย (อ่านจาก v_supplier_lines / v_supplier_price_points — ไม่เรียก AI, ไม่แก้ใบเสร็จ, ไม่เขียนข้ามระบบ) ===== */
const NOMIG4="ยังไม่ได้รัน migration 016 (ผู้ขาย) ใน Supabase — ระบบเดิมยังใช้ได้ตามปกติ";
const noSupMig=e=>/sync_suppliers|supplier_status|merge_suppliers|unmerge_supplier|v_supplier|v_receipt_supplier|merged_into|schema cache|Could not find|does not exist/i.test(e?.message||"");
const thGet=()=>{try{const v=+localStorage.getItem("bill.depThr");return v>0&&v<=100?v:DEFAULT_THRESHOLD}catch(e){return DEFAULT_THRESHOLD}};
const thSet=v=>{try{localStorage.setItem("bill.depThr",String(v))}catch(e){}};
const LCOLS="receipt_id,item_id,split_id,purchase_date,category_id,amount_paid,supplier_id,supplier_name,supplier_tax_id,branch_code";
const SPCOLS="product_id,product_name,receipt_id,receipt_item_id,day_bkk,month_bkk,unit_code,qty_base,total_paid,total_before_vat,supplier_id,supplier_name,branch_code";
async function syncSup(){if(S.noSup)return false;try{await q(sb.rpc("sync_suppliers",{p_workspace_id:S.ws}));return true}catch(e){log("syncsup",e);if(noSupMig(e))S.noSup=true;return false}}
async function supLines(f,t){let a=[];for(let i=0;;i+=1000){let y=sb.from("v_supplier_lines").select(LCOLS).order("item_id").order("split_id",{nullsFirst:true});if(f)y=y.gte("purchase_date",f);if(t)y=y.lte("purchase_date",t);const r=await q(y.range(i,i+999));a.push(...r);if(r.length<1000)break}return a}
async function supPoints(f,t,sid){let a=[];for(let i=0;;i+=1000){let y=sb.from("v_supplier_price_points").select(SPCOLS).order("receipt_item_id");if(f)y=y.gte("day_bkk",f);if(t)y=y.lte("day_bkk",t);if(sid)y=y.eq("supplier_id",sid);const r=await q(y.range(i,i+999));a.push(...r);if(r.length<1000)break}return a}
const pctF=x=>Number(x).toLocaleString("th-TH",{minimumFractionDigits:1,maximumFractionDigits:2})+"%";
function cmpHtml(C,basis){const L=fU(C.unit),lo=C.comparable?C.suppliers.find(s=>s.id===C.cheapest):null,mx=Math.max(...C.suppliers.map(s=>s.avg));
 return `<div class="card sc2"><div class="sch"><b>${esc(C.name)}</b><span class="mute">บาทต่อ${L}</span></div>${C.comparable?"":`<div class="mute">ยังเทียบข้ามผู้ขายไม่ได้ — ต้องมีข้อมูลจากผู้ขายที่ระบุได้อย่างน้อย 2 ราย</div>`}`+
 C.suppliers.map(s=>{const low=C.comparable&&s.id===C.cheapest,dA=C.comparable&&lo&&s.id&&!low?s.avg-lo.avg:null,full=String(s.name||""),nm=shortSup(full),has=nm!==full;
  return `<div class="sr2h"><span class="sr2n"${has?` role="button" tabindex="0" data-full="1"`:""}>${esc(nm)}</span>${low?'<span class="sr2b">ถูกที่สุด</span>':""}<b class="sr2p">฿${fP(s.avg)}</b></div>${has?`<div class="mute sr2f" hidden>${esc(full)}</div>`:'<div class="sr2f" hidden></div>'}<div class="sr2bar${low?" lo":""}"><i style="width:${mx>0?Math.max(3,s.avg/mx*100):0}%"></i></div><div class="mute sr2m">ซื้อ ${s.n} ครั้ง · ล่าสุด ${thS(s.latest)}${dA!=null&&s.diffPct!=null?` · <span class="sr2d">สูงกว่า +฿${fP(dA)}/${L} (+${s.diffPct.toFixed(2)}%)</span>`:""}</div>`}).join("")+
 (C.comparable?`<div class="mute sr2x">ส่วนต่างเทียบราคาเฉลี่ยที่ผ่านมา ไม่ใช่เงินที่ประหยัดได้จริง</div>`:"")+`</div>`}
async function supView(d){const sub=esc(perTx(d));shell(hdr("ผู้ขาย",sub)+skel());wireBack();const my=TOK;let ls,pts=[],st=null,cmpErr=false;
 try{if(!S.noSup){try{st=await q(sb.rpc("supplier_status",{p_workspace_id:S.ws}));if(st&&st.needs_sync){await syncSup()}}catch(e){if(noSupMig(e))S.noSup=true;else throw e}}
  if(!S.noSup){ls=await supLines(d.f,d.t);try{pts=await supPoints(d.f,d.t)}catch(e){log("supp",e);cmpErr=true}}}catch(e){log("sup",e);return errView(e,()=>supView(d))}
 if(my!==TOK)return;if(S.noSup){shell(hdr("ผู้ขาย",sub)+`<div class="card"><p class="mute">${NOMIG4}</p></div>`);wireBack();return}
 const cats=[["","ทุกหมวด"],...R.cats.map(c=>[c.id,c.name])],cf=S.sc||"";
 const draw=()=>{const cfl=S.sc||"",L=cfl?ls.filter(x=>(x.category_id||"")===cfl):ls,SR=supplierRows(L),D=dependency(SR.rows,thGet()),b=S.pb||"paid";
  // เปรียบเทียบราคา: จุดราคาไม่มีหมวดในวิว จึงกรองหมวดโดยรายการ (receipt_item_id) ที่อยู่ในยอดหมวดนั้น
  const itemSet=cfl?new Set(L.map(x=>x.item_id)):null,P=itemSet?pts.filter(x=>itemSet.has(x.receipt_item_id)):pts,CP=comparePrices(P,b),T=coverageTiers(SR.grandCents,CP),A=[],ai=x=>A.push(x)-1;
  shell(hdr("ผู้ขาย",sub)+`<div class="card"><div class="g2"><label>หมวดหมู่<select id="sc">${sel(cats,cfl)}</select></label></div><div class="mute">ยอดผู้ขายรวมเฉพาะ <b>ยอดรายการ</b>ที่อยู่ในหมวดที่เลือก ไม่ใช่ยอดเต็มใบเสร็จ จึงไม่นับซ้ำ · เฉพาะใบเสร็จที่ยืนยันแล้ว</div></div>`+
  (SR.rows.length?`<div class="kpi"><div class="card"><div class="mute">ยอดจัดซื้อรวม</div><div class="big">${baht(SR.grand)}</div></div><div class="card"><div class="mute">ผู้ขายที่ระบุได้</div><div class="big">${SR.known}</div></div></div>`:"")+
  (D.top1?`<div class="card ${D.over?"warn":""}"><b>การพึ่งพาผู้ขาย</b> <span class="mute">(คิดจากผู้ขายที่ระบุได้)</span><div>รายใหญ่สุด <b>${esc(D.top1.name)}</b> ${pctF(D.top1Pct)} · 3 อันดับแรก ${pctF(D.top3Pct)}</div>${D.over?`<div>สัดส่วนผู้ขายรายเดียวถึงเกณฑ์ที่ตั้งไว้ (${D.threshold}%) — เป็นข้อมูลประกอบการวางแผนจัดซื้อ ไม่ได้บอกว่าผู้ขายรายนี้ดีหรือไม่ดี</div>`:`<div class="mute">ต่ำกว่าเกณฑ์ที่ตั้งไว้ (${D.threshold}%)</div>`}<div class="g2" style="margin-top:6px"><label>เกณฑ์เตือน (% ต่อผู้ขายรายเดียว)<input id="th" type="number" min="1" max="100" step="1" value="${D.threshold}"></label></div><div class="mute">เกณฑ์เก็บไว้ในเครื่อง/เบราว์เซอร์นี้</div></div>`:"")+
  `<div class="card"><b>ยอดจัดซื้อตามผู้ขาย</b>${SR.rows.length?SR.rows.map(r=>{const k=r.id?ai({v:"supd",sid:r.id,name:r.name,f:d.f,t:d.t}):null;return `<div class="${k!=null?"tap ":""}li"${k!=null?` role="button" tabindex="0" data-a="${k}"`:""}><div class="lr"><span class="ll">${esc(r.name)}</span><b>${baht(r.total)}</b>${k!=null?'<span class="chev">›</span>':""}</div><div class="bb"><i style="width:${Math.min(100,r.share)}%"></i></div><div class="mute">${pctF(r.share)} · ${r.receipts} ใบ · ล่าสุด ${esc(r.last?th(r.last):"–")}${r.branches>1?` · ${r.branches} สาขา`:""}${r.tax?"":r.id?" · ไม่มีเลขผู้เสียภาษี":""}</div></div>`}).join(""):`<p class="mute">ไม่มีรายการในช่วง/หมวดนี้</p>`}${SR.rows.some(r=>!r.id)?`<div class="mute">"${UNKNOWN}" = ใบเสร็จที่ไม่มีทั้งชื่อร้านและเลขผู้เสียภาษี (ยังนับในยอดรวม)</div>`:""}</div>`+
  `<div class="card cv"><div class="sch"><b>ความพร้อมของข้อมูลจัดซื้อ</b>${infB()}</div>${infT("ยอดจัดซื้อรวมเฉพาะยอดรายการ ไม่ใช่ยอดเต็มใบเสร็จ · “วิเคราะห์ราคาต่อหน่วยได้” = รายการที่ผูกสินค้าและยืนยันปริมาณแล้ว · “เปรียบเทียบข้ามผู้ขายได้” = สินค้านั้นมีผู้ขายที่ระบุได้อย่างน้อย 2 ราย ยอดที่เหลือยังไม่ถูกนำมาเปรียบเทียบราคา")}<div class="mute">ยอดจัดซื้อทั้งหมด</div><div class="big">${baht(T.total)}</div><div class="cvr"><div class="cvl"><span>วิเคราะห์ราคาต่อหน่วยได้</span><b>${baht(T.priced)} · ${pctF(T.pricedPct)}</b></div><div class="bb cvb"><i style="width:${Math.min(100,T.pricedPct)}%"></i></div></div><div class="cvr"><div class="cvl"><span>เปรียบเทียบข้ามผู้ขายได้</span><b>${baht(T.comparable)} · ${pctF(T.comparablePct)}</b></div><div class="bb cvb g"><i style="width:${Math.min(100,T.comparablePct)}%"></i></div></div><div class="mute">ผูกสินค้าและยืนยันปริมาณเพิ่มเพื่อให้ครอบคลุมขึ้น</div></div>`+
  `<div class="sch sh2"><b>เปรียบเทียบราคาระหว่างผู้ขาย</b>${infB()}</div>${infT("สินค้าเดียวกัน หน่วยเดียวกัน (ไม่แปลงข้าม กก./ลิตร/ชิ้น) ช่วงเวลาเดียวกับที่เลือก และฐานราคาเดียวกัน — ราคาเฉลี่ยถ่วงน้ำหนักต่อหน่วย")}${basisBar()}`+
  (cmpErr?`<div class="warn">โหลดราคาตามผู้ขายไม่สำเร็จ</div>`:CP.length?CP.map(C=>cmpHtml(C,b)).join(""):`<div class="card"><p class="mute">ยังไม่มีสินค้าที่มีราคาต่อหน่วยในช่วง/หมวดนี้</p></div>`));
  wireBack();tapW(A);basisW(draw);$("#sc").onchange=e=>{S.sc=e.target.value;draw()};const thI=$("#th");if(thI)thI.onchange=()=>{const v=+thI.value;if(v>0&&v<=100){thSet(v);draw()}else{toast("ใส่ค่า 1–100");thI.value=D.threshold}}};draw()}
async function supDetail(d){const sub=esc(perTx(d));shell(hdr("ผู้ขาย: "+d.name,sub)+skel());wireBack();const my=TOK;let ls,pts,ms;
 try{[ls,pts,ms]=await Promise.all([supLines(d.f,d.t),supPoints(d.f,d.t,d.sid).catch(e=>{log("supd",e);return[]}),q(sb.from("merchants").select("id,name,tax_id,merged_into").eq("workspace_id",S.ws).is("deleted_at",null))])}catch(e){log("supd",e);return errView(e,()=>supDetail(d))}
 if(my!==TOK)return;const mine=ls.filter(x=>x.supplier_id===d.sid),SR=supplierRows(mine).rows[0],mo=monthlySpend(mine,d.sid),me=ms.find(x=>x.id===d.sid)||{},merged=ms.filter(x=>x.merged_into===d.sid),others=ms.filter(x=>x.id!==d.sid&&!x.merged_into);
 const br=[...new Map(mine.filter(x=>x.branch_code).map(x=>[x.branch_code,0])).keys()],byB=new Map();mine.forEach(x=>{const k=x.branch_code||"";byB.set(k,(byB.get(k)||0)+Math.round(Number(x.amount_paid||0)*100))});
 const M=buildPriceModel(pts.map(x=>({...x,id:x.receipt_item_id,seller_name:d.name,receipt_no:"",purchased_at:x.day_bkk,input_tax_status:"unknown",price_fix:false,unit_price_paid:x.qty_base>0?x.total_paid/x.qty_base:null,unit_price_before_vat:x.qty_base>0&&x.total_before_vat!=null?x.total_before_vat/x.qty_base:null})),S.pb||"paid");
 shell(hdr("ผู้ขาย: "+d.name,sub)+(SR?`<div class="kpi"><div class="card"><div class="mute">ยอดจัดซื้อ</div><div class="big">${baht(SR.total)}</div></div><div class="card"><div class="mute">ใบเสร็จ</div><div class="big">${SR.receipts}</div></div></div><div class="card">${me.tax_id?"เลขผู้เสียภาษี "+esc(me.tax_id):"ไม่มีเลขผู้เสียภาษี (ใช้ชื่อร้านเป็นตัวระบุ)"} · ซื้อล่าสุด ${esc(SR.last?th(SR.last):"–")}</div>`:`<div class="card"><p class="mute">ไม่มียอดในช่วงนี้</p></div>`)+
  `<div class="card"><b>แนวโน้มยอดรายเดือน</b>${mo.length?`<table class="pt"><tr><th>เดือน</th><th>ยอด</th></tr>${[...mo].reverse().map(x=>`<tr><td>${esc(x.month)}</td><td>${baht(x.total)}</td></tr>`).join("")}</table>`:`<p class="mute">–</p>`}</div>`+
  `<div class="card"><b>สาขา</b> <span class="mute">แสดงตามรหัสสาขาในใบเสร็จ (ยังไม่มีหน้าวิเคราะห์รายสาขา)</span>${[...byB].map(([k,v])=>`<div class="row"><div>${k?"สาขา "+esc(k):"ไม่ระบุสาขา"}</div><b>${baht(v/100)}</b></div>`).join("")||`<p class="mute">–</p>`}</div>`+
  `<div class="card"><b>ราคาที่ซื้อจากผู้ขายรายนี้</b>${M.length?M.map(P=>`<div><b>${esc(P.name)}</b>${Object.values(P.dims).map(D=>`<div>ล่าสุด <b>${fP(D.latest.unit_price)}</b>/${fU(D.unit)} (${esc(D.latest.day)}) · เฉลี่ย ${fP(D.avg_all)} · ${D.rows.length} ครั้ง</div><div class="mute">เฉลี่ยรายเดือน: ${[...D.monthly].reverse().slice(0,6).map(x=>esc(x.month)+" "+fP(x.avg)).join(" · ")}</div>`).join("")}</div>`).join(""):`<p class="mute">ยังไม่มีราคาต่อหน่วยจากผู้ขายรายนี้ (ต้องผูกสินค้าและยืนยันปริมาณ)</p>`}</div>`+
  `<div class="card"><b>รวมผู้ขาย (ย้อนกลับได้)</b><div class="mute">ใช้เมื่อผู้ขายรายเดียวกันถูกอ่านเป็นหลายรายการ — ไม่แก้ใบเสร็จต้นฉบับ ไม่ลบข้อมูล และยกเลิกการรวมได้ทุกเมื่อ</div>`+
  (merged.length?merged.map(m=>`<div class="row"><div>${esc(m.name)}<div class="mute">${m.tax_id?esc(m.tax_id):"ไม่มีเลขผู้เสียภาษี"} · ถูกรวมเข้ามา</div></div><button class="s sm un" data-m="${m.id}">ยกเลิกการรวม</button></div>`).join(""):"")+
  (others.length?`<div class="g2" style="margin-top:6px"><label>รวมผู้ขายนี้เข้ากับ<select id="mg">${sel([["","— เลือก —"],...others.map(o=>[o.id,esc(o.name)+(o.tax_id?" · "+esc(o.tax_id):"")])],"")}</select></label></div><div class="bar"><button class="s" id="mgb">รวมผู้ขาย</button></div>`:"")+`</div>`);
 wireBack();
 document.querySelectorAll(".un").forEach(b=>b.onclick=()=>run(async()=>{try{await q(sb.rpc("unmerge_supplier",{p_workspace_id:S.ws,p_id:b.dataset.m}));toast("ยกเลิกการรวมแล้ว");await supDetail(d)}catch(e){log("unmerge",e);toast(msg(e))}}));
 const mb=$("#mgb");if(mb)mb.onclick=()=>run(async()=>{const to=$("#mg").value;if(!to)return toast("เลือกผู้ขายปลายทาง");const tg=ms.find(x=>x.id===to);
  if(!window.confirm(`รวม "${d.name}" เข้ากับ "${tg.name}"?\n${(me.tax_id||"")!==(tg.tax_id||"")?"⚠ เลขผู้เสียภาษีไม่ตรงกัน — ยืนยันเฉพาะเมื่อแน่ใจว่าเป็นผู้ขายเดียวกัน\n":""}ยอดและราคาจะนับรวมกัน ใบเสร็จต้นฉบับไม่ถูกแก้ และยกเลิกได้`))return;
  try{await q(sb.rpc("merge_suppliers",{p_workspace_id:S.ws,p_from:d.sid,p_into:to}));toast("รวมผู้ขายแล้ว");await back()}catch(e){log("merge",e);toast(msg(e))}})}

/* ---- reconciliation: receipts whose lines != receipt total (display only, no auto-fix) ---- */
async function reconView(d){shell(hdr("ใบเสร็จที่ยอดไม่ตรง",esc(perTx(d)))+skel());wireBack();const my=TOK;let rs,ls,rc,ex=[];
 try{[rs,ls]=await Promise.all([rcv(d.f,d.t,"id,purchased_at,net_total,seller_name_raw,receipt_no,notes"),lns(d.f,d.t)]);rc=recon(rs,ls);const oid=rc.filter(x=>x.orphan).map(x=>x.id);if(oid.length)ex=await fetchIn("receipts","id,seller_name_raw,purchased_at,status,net_total,notes",oid)}catch(e){log("recon",e);return errView(e,()=>reconView(d))}
 if(my!==TOK)return;
 const xm=Object.fromEntries(ex.map(r=>[r.id,r])),tot=sumC(rs,x=>x.net_total),cs=sumC(ls,x=>x.amount_paid),gap=(cents(cs)-cents(tot))/100;
 shell(hdr("ใบเสร็จที่ยอดไม่ตรง",esc(perTx(d)))+`<div class="card">ยอดรวมใบเสร็จ <b>${baht(tot)}</b> · ผลรวมรายการตามหมวด <b>${baht(cs)}</b> · ส่วนต่าง <b>${baht(gap)}</b><div class="mute">ระบบไม่ปรับยอดอัตโนมัติ ตรวจใบเสร็จด้านล่าง แล้วเปิดแก้ไข/คำนวณใหม่ด้วยตนเอง</div></div>`+(rc.length?`<div class="card">${rc.map(x=>{const r=x.r||xm[x.id]||{};return `<div class="row tap" role="button" tabindex="0" data-rid="${x.id}"><div style="min-width:0;word-break:break-word">${esc(r.seller_name_raw||"(ไม่ระบุร้าน)")}<div class="mute">${r.purchased_at?th(bk(r.purchased_at).slice(0,10)):""} · ใบเสร็จ ${baht(x.net)} · รายการรวม ${baht(x.lines)}${x.orphan?` · ไม่อยู่ในยอดรวมของ Dashboard${r.status?" (สถานะ "+esc(ST[r.status]||r.status)+")":""}`:""}</div></div><div style="text-align:right;white-space:nowrap">ส่วนต่าง ${baht(x.diff)}<span class="chev">›</span></div></div>`}).join("")}</div>`:`<div class="card okl">✓ ไม่พบใบเสร็จที่ยอดไม่ตรงในช่วงนี้</div>`));
 wireBack();rowW()}

const G={all:["confirmed","draft","uploaded","processing","needs_review","voided","failed"],ok:["confirmed"],wip:["draft","uploaded","processing","needs_review"],bad:["voided","failed"],test:["confirmed","draft","uploaded","processing","needs_review","voided","failed"]};
const SO=[["d_desc","วันที่ซื้อ ใหม่→เก่า"],["d_asc","วันที่ซื้อ เก่า→ใหม่"],["a_desc","ยอดเงิน มาก→น้อย"],["a_asc","ยอดเงิน น้อย→มาก"]];
async function list(){const h=S.h||(S.h={g:"ok",f:"",t:"",pm:"",st:"",s:"",o:"d_desc"});
 let y=sb.from("receipts").select("id,seller_name_raw,purchased_at,net_total,status,notes,version,receipt_no").is("deleted_at",null).in("status",G[h.g]);
 if(h.f)y=y.gte("purchased_at",h.f+"T00:00:00+07:00");if(h.t)y=y.lt("purchased_at",addD(h.t,1)+"T00:00:00+07:00");
 if(h.pm)y=y.eq("payment_method_id",h.pm);if(h.st)y=y.ilike("seller_name_raw","%"+h.st.replace(/[,()*%]/g,"")+"%");
 if(h.s){const x=h.s.replace(/[,()*%]/g,"").trim();if(x){const it=await q(sb.from("receipt_items").select("receipt_id").ilike("raw_name","%"+x+"%").limit(500)),ids=[...new Set(it.map(i=>i.receipt_id))];
  y=y.or(`receipt_no.ilike.*${x}*,tax_invoice_no.ilike.*${x}*${ids.length?`,id.in.(${ids.join(",")})`:""}`)}}
 const[c,dir]=h.o.split("_");y=y.order(c==="d"?"purchased_at":"net_total",{ascending:dir==="asc",nullsFirst:false});
 const rs=(await q(y.limit(300))).filter(r=>(r.notes==="MOCK TEST")===(h.g==="test"));
 shell(`<h2>ใบเสร็จ</h2><div class="bar" style="margin:0 0 12px"><button class="p" id="sc">📷 สแกนใบเสร็จ</button><button class="s" id="nw">+ กรอกเอง</button></div><div class="card"><div class="g2"><label>กลุ่ม<select id="hg">${sel([["ok","ยืนยันแล้ว"],["wip","รอตรวจ/ฉบับร่าง"],["all","ทั้งหมด"],["bad","ยกเลิก/ล้มเหลว"],["test","รายการทดสอบ"]],h.g)}</select></label><label>เรียงตาม<select id="ho">${sel(SO,h.o)}</select></label><label>ตั้งแต่วันที่ซื้อ<input id="hf" type="date" value="${h.f}"></label><label>ถึงวันที่ซื้อ<input id="ht" type="date" value="${h.t}"></label><label>บัญชีที่ชำระ<select id="hp"><option value="">ทั้งหมด</option>${opts(R.pms,"id","name",h.pm)}</select></label><label>ร้านค้า<input id="hs" value="${esc(h.st)}"></label></div><label>ค้นหา ชื่อสินค้า / เลขใบเสร็จ / เลขใบกำกับภาษี<input id="hq" value="${esc(h.s)}"></label><div class="bar"><button class="p" id="hgo">ค้นหา</button><button class="s" id="hrs">ล้างตัวกรอง</button></div></div>
 <div class="mute" style="margin-bottom:8px">พบ ${rs.length} ใบ${rs.length>=300?" (แสดง 300 ใบแรก ใช้ตัวกรองเพื่อเจาะจง)":""} · ยอดรวม ${baht(sum(rs,"net_total"))}</div><div class="card">${rs.map(r=>`<div class="row" data-id="${r.id}"><div style="min-width:0;word-break:break-word">${esc(r.seller_name_raw||"(ไม่ระบุร้าน)")}<div class="mute">${r.purchased_at?th(bk(r.purchased_at).slice(0,10))+" "+bk(r.purchased_at).slice(11,16):"ยังไม่ระบุวันที่"}</div></div><div style="text-align:right">${r.net_total==null?"-":baht(r.net_total)}<div><span class="tag ${r.status==="confirmed"?"ok":""}">${ST[r.status]||r.status}</span>${r.status==="needs_review"&&r.version>1?`<span class="tag warnt">เปิดแก้ไขค้าง</span>`:""}</div></div></div>`).join("")||`<p class=mute>ไม่พบใบเสร็จตามเงื่อนไข${(h.s||h.st||h.f||h.t||h.pm)&&h.g!=="all"?`</p><div class="bar"><button class="s" id="hall">ค้นหาในทุกสถานะ</button></div>`:"</p>"}`}</div>`);
 on("#nw",()=>push({v:"rcpt",id:null}));on("#sc",()=>push({v:"scan"}));pendBanner();
 const go=()=>{h.g=$("#hg").value;h.o=$("#ho").value;h.f=$("#hf").value;h.t=$("#ht").value;h.pm=$("#hp").value;h.st=$("#hs").value.trim();h.s=$("#hq").value.trim();run(list)};
 $("#hgo").onclick=go;{const ha=$("#hall");if(ha)ha.onclick=()=>run(async()=>{h.g="all";await list()})}$("#hg").onchange=go;$("#ho").onchange=go;$("#hrs").onclick=()=>{S.h=null;run(list)};
 document.querySelectorAll(".row[data-id]").forEach(e=>e.onclick=()=>run(()=>push({v:"rcpt",id:e.dataset.id})))}
async function pendCounts(){const f=(st,gt)=>{let y=sb.from("receipts").select("id",{count:"exact",head:true}).is("deleted_at",null).in("status",st);if(gt)y=y.gt("version",1);return y};
 const[a,b]=await Promise.all([f(["needs_review"],true),f(["draft","uploaded","needs_review"],false)]);return{reo:a.count||0,wip:b.count||0}}
async function pendBanner(){const my=TOK;try{const c=await pendCounts();if(my!==TOK||!c.wip)return;const m=document.querySelector("main");if(!m||$("#pb"))return;
 const e=document.createElement("div");e.className="card pend";e.id="pb";
 e.innerHTML=`<b>มี ${c.wip} ใบที่ยังไม่ได้ยืนยัน</b>${c.reo?` · <span class="warnt">เปิดแก้ไขค้าง ${c.reo} ใบ — ยอดยังไม่นับในภาพรวม</span>`:""}<div class="bar"><button class="s" id="pbg">ดูรายการที่ค้าง</button></div>`;
 m.prepend(e);e.querySelector("#pbg").onclick=()=>run(async()=>{S.h=Object.assign(S.h||{f:"",t:"",pm:"",st:"",s:"",o:"d_desc"},{g:"wip"});if(S.v?.v==="list")await list();else await go("list")})}catch(e){log("pb",e)}}
async function loadImgs(id){const e=$("#imgs");if(!e)return;try{const im=await q(sb.from("receipt_images").select("storage_path").eq("receipt_id",id).order("page_no"));
 if(!im.length){e.remove();return}const u=await sb.storage.from("receipts").createSignedUrls(im.map(x=>x.storage_path),300);
 e.innerHTML=(u.data||[]).filter(x=>x.signedUrl).map(x=>`<a href="${x.signedUrl}" target="_blank" rel="noopener"><img src="${x.signedUrl}" alt="ภาพใบเสร็จต้นฉบับ" style="max-width:100%;border-radius:8px;margin-bottom:8px"></a>`).join("")||"<div class=mute>ไม่พบภาพต้นฉบับ</div>"}catch(er){log("img",er.message);e.innerHTML="<div class=mute>โหลดภาพไม่ได้</div>"}}

const D={list:[],upd:null,n:0,noMig:false};
const VT=[["vat","มี VAT 7%"],["exempt","ไม่มี VAT"],["zero","VAT 0%"],["unknown","รอตรวจสอบ"]];
const itemRow=(i={})=>{const k=i.id||("n"+(++D.n));return `<div class="it${i.needs_check?" chk":""}" data-id="${esc(i.id||"")}" data-k="${esc(k)}" data-vc="${esc(i.raw_vat_code)}"><input class="n" placeholder="ชื่อสินค้า" value="${esc(i.raw_name)}"><input class="q" type="number" step="any" placeholder="จำนวน" value="${i.qty??1}"><input class="t" type="number" step="0.01" placeholder="ราคารวม" value="${i.line_total??""}"><select class="v">${VT.map(([k,l])=>`<option value="${k}"${(i.vat_type||"unknown")===k?" selected":""}>${l}</option>`).join("")}</select><select class="e"><option value="">ประเภท</option>${opts(R.types,"id","name_th",i.expense_type_id)}</select><select class="c"><option value="">หมวด</option>${opts(R.cats,"id","name",i.category_id)}</select><button type="button" class="s x">✕</button><div class="mute dh" hidden></div>${i.raw_vat_code?`<div class="mute vc">รหัส VAT ต้นฉบับ: <b>${esc(i.raw_vat_code)}</b>${(i.vat_type||"unknown")==="unknown"?" · รอตรวจสอบ":""}</div>`:""}</div>`};
const val=()=>{const g=s=>$(s).value;return{at:g("#at")?g("#at")+":00+07:00":null,seller:g("#sl").trim(),no:g("#no").trim(),tax:g("#tx").trim(),pm:g("#pm"),inc:$("#inc").value==="1",disc:+g("#dc")||0,vat:g("#vt"),net:g("#nt")}};
const rows=()=>[...document.querySelectorAll(".it")].map(d=>{const f=c=>d.querySelector(c);return{id:d.dataset.id||null,key:d.dataset.k,raw_vat_code:d.dataset.vc||null,raw_name:f(".n").value.trim(),qty:+f(".q").value||1,line_total:f(".t").value===""?null:+f(".t").value,vat_type:f(".v").value,expense_type_id:f(".e").value||null,category_id:f(".c").value||null}}).filter(x=>x.raw_name);
async function save(id,mode){const v=val(),it=rows();
 if(D.noMig)throw new Error(MSG.NO_MIGRATION);
 const rec={purchased_at:v.at,seller_name_raw:v.seller||null,receipt_no:v.no||null,tax_invoice_no:v.tax||null,payment_method_id:v.pm||null,prices_include_vat:v.inc,bill_discount:v.disc,vat_amount:v.vat===""?null:+v.vat,net_total:v.net===""?null:+v.net};
 if(mode&&mode.amend)return await q(sb.rpc("amend_receipt",{p_receipt_id:id,p_receipt:rec,p_items:it,p_discounts:D.list,p_expected_updated_at:D.upd,p_accept_mismatch:!!mode.a,p_accept_duplicate:!!mode.d}));
 const res=await q(sb.rpc("save_receipt_draft",{p_receipt_id:id||null,p_workspace_id:S.ws,p_receipt:rec,p_items:it,p_discounts:D.list,p_expected_updated_at:id?D.upd:null}));
 for(const m of res.items||[]){const el=[...document.querySelectorAll(".it")].find(e=>e.dataset.k===m.key);if(el){el.dataset.id=m.id;if(m.key!==m.id){el.dataset.k=m.id;D.list.forEach(d=>d.allocations.forEach(a=>{if(a.item_key===m.key)a.item_key=m.id}))}}}
 D.upd=res.updated_at;return res.receipt_id}
const tok=async id=>{const x=await sb.from("receipts").select("updated_at").eq("id",id).single();return x.data?.updated_at||null};
async function loadDisc(id){try{const ds=await q(sb.from("receipt_discounts").select("id,kind,amount,condition_text").eq("receipt_id",id).order("created_at")),di=await q(sb.from("receipt_discount_items").select("discount_id,receipt_item_id,amount").eq("receipt_id",id));
 return ds.map(d=>({kind:d.kind,amount:+d.amount,condition_text:d.condition_text||"",allocations:di.filter(x=>x.discount_id===d.id).map(x=>({item_key:x.receipt_item_id,amount:+x.amount}))}))}catch(e){log("disc",e);D.noMig=true;return[]}}
async function doConfirm(id,a0=false,d0=false){let a=!!a0,d=!!d0;
 for(let k=0;k<3;k++){try{return await q(sb.rpc("confirm_receipt",{p_receipt_id:id,p_accept_mismatch:a,p_accept_duplicate:d}))}
 catch(e){const m=e.message||"";if(/total_mismatch|vat_mismatch/.test(m)&&!a&&window.confirm(msg(e)+" — ยืนยันต่อไปหรือไม่?"))a=true;else if(/possible_duplicate/.test(m)&&!d&&window.confirm("อาจเป็นใบเสร็จซ้ำ — ยืนยันต่อไปหรือไม่?"))d=true;else throw e}}}
/* ===== v0.8.1 ส่วนลดตามสินค้า (ผู้ใช้ผูกเอง ไม่เดา) ===== */
const r2=n=>Math.round((+n+Number.EPSILON)*100)/100;
function dcShow(){const l=$("#dcl"),b=$("#dcb");if(l)l.hidden=false;if(b)b.hidden=true}
function refreshDisc(){const els=[...document.querySelectorAll(".it")];if(!els.length||!$("#dl"))return;const sp={};D.list.forEach(d=>d.allocations.forEach(a=>sp[a.item_key]=r2((sp[a.item_key]||0)+a.amount)));
 els.forEach(el=>{const h=el.querySelector(".dh");if(!h)return;const s=sp[el.dataset.k];if(s){const lt=+el.querySelector(".t").value||0;h.hidden=false;h.textContent=`ราคาเดิม ${baht(lt)} · ส่วนลดตามสินค้า ${baht(s)} → ${baht(lt-s)}`}else{h.hidden=true;h.textContent=""}});
 const nm=k=>els.find(e=>e.dataset.k===k)?.querySelector(".n").value.trim()||"?";
 /* ส่วนลดท้ายบิล: แสดงช่องกรอกเมื่อมีค่า (จาก AI/ที่บันทึกไว้/ที่ผู้ใช้กรอก) ไม่ซ่อนช่องที่มีค่าอยู่ + ส่วนลดรวม (ตามสินค้า + เพิ่มเติมทั้งบิล) นับครั้งเดียว */
 const bd=+$("#dc").value||0,spT=r2(Object.values(sp).reduce((s,x)=>s+x,0));if(bd>0)dcShow();
 const dt=$("#dt");if(dt){dt.hidden=!(bd>0||spT>0);dt.innerHTML=dt.hidden?"":`ส่วนลดรวมทั้งใบเสร็จ <b>${baht(r2(bd+spT))}</b> <span class="mute">(ตามสินค้า ${baht(spT)} + เพิ่มเติมทั้งบิล ${baht(bd)} — ไม่นับซ้ำ)</span>`}
 const dl=$("#dl");dl.hidden=!D.list.length;dl.innerHTML=D.list.length?`<b>ส่วนลดตามสินค้า</b>`+D.list.map((d,i)=>`<div class="row" style="cursor:default"><div style="min-width:0;word-break:break-word">${baht(d.amount)}${d.kind==="multi"?" (หลายสินค้า)":""} — ${d.allocations.map(a=>esc(nm(a.item_key))+" "+baht(a.amount)).join(", ")}${d.condition_text?`<div class="mute">${esc(d.condition_text)}</div>`:""}</div><div><button type="button" class="s" data-de="${i}">แก้</button> <button type="button" class="s" data-dx="${i}">ลบ</button></div></div>`).join(""):"";
 dl.querySelectorAll("[data-de]").forEach(b=>b.onclick=()=>discSheet(+b.dataset.de,null));dl.querySelectorAll("[data-dx]").forEach(b=>b.onclick=()=>{if(window.confirm("ลบส่วนลดนี้?")){D.list.splice(+b.dataset.dx,1);refreshDisc()}});
 // ผลรวมรายการไม่ตรงยอดสุทธิ: ระบบไม่เดาว่าเป็นส่วนลดหรือ OCR อ่านผิด — ให้ผู้ใช้เลือกเอง (ไม่แปลงเป็นส่วนลดอัตโนมัติ)
 const du=$("#du");du.hidden=true;du.innerHTML="";const net=$("#nt").value;const ts=els.map(e=>e.querySelector(".t").value);
 if(net!==""&&$("#inc").value==="1"&&ts.length&&ts.every(t=>t!=="")){const unk=r2(ts.reduce((s,t)=>s+(+t),0)-(+net)-(+$("#dc").value||0)-Object.values(sp).reduce((s,x)=>s+x,0));
  if(Math.abs(unk)>.05){const pos=unk>0,acc=D.accept===unk;du.hidden=false;
   du.innerHTML=`<b>${pos?"ผลรวมรายการมากกว่ายอดสุทธิ":"ผลรวมรายการน้อยกว่ายอดสุทธิ"} ${baht(Math.abs(unk))}</b>${D.ocrBad?`<div class="warn">AI เองก็ตรวจพบว่าตัวเลขไม่ลงตัว — มักเป็นตัวเลขที่อ่านผิด (ไม่ใช่ส่วนลด) ให้เทียบกับภาพก่อน</div>`:""}<div class="mute">${pos?"เป็นส่วนลดจริงที่พิมพ์ในใบเสร็จ หรือ AI อ่านตัวเลขผิด? ระบบไม่เดาให้":"อาจขาดรายการหรืออ่านราคาผิด ส่วนลดอธิบายส่วนนี้ไม่ได้"}</div><div class="bar">${pos?`<button type="button" class="s" id="du1">ส่วนลดจริง · ผูกกับสินค้า</button><button type="button" class="s" id="du2">ส่วนลดจริง · ท้ายบิล</button>`:""}<button type="button" class="s" id="du3">AI อ่านผิด · ไปแก้ตัวเลข</button><button type="button" class="s" id="du4">${acc?"✓ ยอมรับส่วนต่างแล้ว":"ยอมรับส่วนต่างนี้"}</button></div>`;
   if(pos){$("#du1").onclick=()=>discSheet(null,unk);$("#du2").onclick=()=>{$("#dc").value=r2((+$("#dc").value||0)+unk);refreshDisc()}}
   $("#du3").onclick=()=>{D.fo=false;D.tbf&&D.tbf(true);const t=document.querySelector(".it.chk .t")||$("#nt");t.focus();t.scrollIntoView({block:"center"})};
   $("#du4").onclick=()=>{D.accept=acc?false:unk;refreshDisc()}}}}
function discSheet(idx,pref){const ex=idx!=null?D.list[idx]:null,els=[...document.querySelectorAll(".it")].map(e=>({k:e.dataset.k,n:e.querySelector(".n").value.trim(),t:+e.querySelector(".t").value||0})).filter(x=>x.n),al=Object.fromEntries((ex?.allocations||[]).map(a=>[a.item_key,a.amount]));
 if(!els.length){toast("เพิ่มรายการสินค้าก่อน");return}
 sheet(`<h3 style="margin-top:0">ส่วนลดตามสินค้า</h3><label>ยอดส่วนลด (บาท)<input id="sa" type="number" step="0.01" value="${ex?.amount??pref??""}"></label><label>เงื่อนไขตามใบเสร็จ (ถ้ามี)<input id="sc" maxlength="500" value="${esc(ex?.condition_text)}" placeholder="เช่น 2 ลด4บ./แพค เมื่อซื้อแตงกวา 2 แพคขึ้นไป"></label><div class="mute" style="margin-bottom:6px">ติ๊กสินค้าที่ได้ส่วนลดนี้ เลือกรายการเดียว ระบบหักให้รายการนั้นทั้งหมด เลือกหลายรายการให้ระบุจำนวนเงินของแต่ละรายการ (ผลรวมต้องเท่ากับยอดส่วนลด)</div>${els.map(x=>`<div class="row dsr" style="cursor:default"><label><input type="checkbox" class="sk" data-k="${esc(x.k)}"${x.k in al?" checked":""}><span>${esc(x.n)} <span class="mute">(${baht(x.t)})</span></span></label><input class="sam" data-k="${esc(x.k)}" type="number" step="0.01" inputmode="decimal" aria-label="จำนวนเงินส่วนลดของ ${esc(x.n)}" value="${al[x.k]??""}" hidden><div class="mute nn" data-k="${esc(x.k)}" hidden></div></div>`).join("")}<div class="mute" id="sm" style="margin:8px 0"></div><div class="bar"><button class="p" id="ss" type="button">บันทึกส่วนลด</button><button class="s" id="sx" type="button">ปิด</button></div>`,el=>{
  const err=t=>{el.querySelector("#sm").textContent=t;el.querySelector("#sm").style.color="var(--bad)"};
  el.querySelector("#sx").onclick=closeSheet;
  /* แสดงช่องจำนวนเงินรายรายการเฉพาะเมื่อเลือก >1 รายการ; เลือก 1 รายการ = จัดสรรทั้งหมดให้รายการนั้นอัตโนมัติ; แสดงราคาหลังหักส่วนลดทันที */
  const upd=()=>{const sel=[...el.querySelectorAll(".sk")].filter(c=>c.checked).map(c=>c.dataset.k),amt=r2(el.querySelector("#sa").value),multi=sel.length>1;let sum=0;
   els.forEach(x=>{const on=sel.includes(x.k),sam=el.querySelector(`.sam[data-k="${x.k}"]`),nn=el.querySelector(`.nn[data-k="${x.k}"]`);sam.hidden=!(multi&&on);
    const a1=!on?0:multi?r2(sam.value):amt;if(multi&&on)sum+=a1;
    const other=D.list.filter((_,i)=>i!==idx).reduce((t,d)=>t+d.allocations.filter(z=>z.item_key===x.k).reduce((u,z)=>u+z.amount,0),0);
    nn.hidden=!(on&&a1>0);if(!nn.hidden){const net=r2(x.t-other-a1);nn.textContent=`ราคาเดิม ${baht(x.t)}${other?` − ส่วนลดอื่น ${baht(other)}`:""} − ส่วนลดนี้ ${baht(a1)} = หลังหักส่วนลด ${baht(net)}`;nn.style.color=net<0?"var(--bad)":""}});
   const sm=el.querySelector("#sm");sm.style.color="";sm.textContent=multi&&amt>0?`จัดสรรแล้ว ${baht(r2(sum))} จาก ${baht(amt)} · คงเหลือ ${baht(r2(amt-sum))}`:""};
  el.addEventListener("input",upd);el.addEventListener("change",upd);upd();
  el.querySelector("#ss").onclick=()=>{const amt=r2(el.querySelector("#sa").value);if(!(amt>0))return err("กรอกยอดส่วนลดมากกว่า 0");
   const sel=[...el.querySelectorAll(".sk")].filter(c=>c.checked).map(c=>c.dataset.k);if(!sel.length)return err("เลือกสินค้าอย่างน้อย 1 รายการ");
   let allocs;if(sel.length===1)allocs=[{item_key:sel[0],amount:amt}];else{allocs=sel.map(k=>({item_key:k,amount:r2(el.querySelector(`.sam[data-k="${k}"]`).value)}));if(allocs.some(a=>!(a.amount>0)))return err("ระบุจำนวนเงินที่หักของทุกรายการที่เลือก");const s=r2(allocs.reduce((t,a)=>t+a.amount,0));if(s!==amt)return err(`ผลรวมของแต่ละรายการ ${baht(s)} ต้องเท่ากับยอดส่วนลด ${baht(amt)}`)}
   for(const a of allocs){const it=els.find(x=>x.k===a.item_key),other=D.list.filter((_,i)=>i!==idx).reduce((t,d)=>t+d.allocations.filter(z=>z.item_key===a.item_key).reduce((u,z)=>u+z.amount,0),0);if(it&&r2(other+a.amount)>it.t)return err(`ส่วนลดของ “${it.n}” รวม ${baht(r2(other+a.amount))} มากกว่าราคาของรายการ ${baht(it.t)}`)}
   const d={kind:allocs.length>1?"multi":"item",amount:amt,condition_text:el.querySelector("#sc").value.trim(),allocations:allocs};if(idx==null)D.list.push(d);else D.list[idx]=d;closeSheet();refreshDisc()}})}
/* ===== v0.9.2 Usability Recovery 001 ===== */
const sumChk=()=>{const els=[...document.querySelectorAll(".it")],ts=els.map(e=>e.querySelector(".t").value),net=$("#nt")?.value??"";
 if(net===""||!ts.length||ts.some(t=>t===""))return{unk:0,known:false};
 const sp={};D.list.forEach(d=>d.allocations.forEach(a=>sp[a.item_key]=r2((sp[a.item_key]||0)+a.amount)));
 const spec=Object.values(sp).reduce((a,b)=>a+b,0);const inc=$("#inc").value==="1";
 const tot=ts.reduce((s,t)=>s+(+t),0)-spec-(+$("#dc").value||0)+(inc?0:(+$("#vt").value||0));return{unk:r2(tot-(+net)),known:true}};
function dateHint(DC,r,id){const e=$("#ath");if(!e)return;const f=$("#at");
 const T={missing:"AI อ่านวันที่ไม่พบ — กรอกวันที่เอง (ระบบไม่ใส่วันที่ปัจจุบันแทน)",invalid:"AI อ่านวันที่ไม่ถูกต้อง"+(DC?.raw?` (“${DC.raw}”)`:"")+" — กรอกเอง",future_rejected:"วันที่ที่ AI อ่านเป็นวันในอนาคต"+(DC?.raw?` (“${DC.raw}”)`:"")+" จึงไม่ใช้ — กรอกเอง",date_only:"ใบเสร็จมีแต่วันที่ ไม่มีเวลา — ระบบใส่ 12:00 ปรับได้",old:"วันที่เก่ากว่า 1 ปี — ตรวจกับใบเสร็จอีกครั้ง"};
 let t="",bad=false;if(DC&&T[DC.status]){t=T[DC.status];bad=["missing","invalid","future_rejected"].includes(DC.status)}
 else if(!id&&!r.purchased_at)t="ตั้งเป็นวันและเวลาปัจจุบัน — แก้ถ้าไม่ใช่";
 else if(!f.value){t="ยังไม่ระบุวันที่ — กรอกก่อนยืนยัน";bad=true}
 e.textContent=t;e.style.color=bad?"var(--bad)":"var(--ac)";if(bad&&!f.value)f.classList.add("need");f.addEventListener("input",()=>{f.classList.toggle("need",!f.value);if(f.value&&bad){e.textContent=""}})}
function itemTb(r,keep){const b=$("#itb");if(!b)return;const rows_=[...document.querySelectorAll(".it")],fl=rows_.filter(x=>x.classList.contains("chk")).length,n=rows_.length;
 const apply=()=>{rows_.forEach(x=>x.classList.toggle("okrow",D.fo&&!x.classList.contains("chk")));
  b.innerHTML=(r.source==="scan"&&n?(fl?`<div class="mute">AI ไม่มั่นใจ <b>${fl}</b> จาก ${n} รายการ (ไฮไลต์สีเหลือง)</div>`:`<div class="mute">AI มั่นใจทุกรายการ</div>`)+(fl&&fl<n||!fl&&n>3?`<div class="bar" style="margin:6px 0"><button type="button" class="s" id="fo">${D.fo?`แสดงทั้งหมด (${n})`:`แสดงเฉพาะที่ต้องตรวจ (${fl||0})`}</button></div>`:""):"");
  const bt=$("#fo");if(bt)bt.onclick=()=>{D.fo=!D.fo;apply()}};
 if(!keep){const k=sumChk();D.fo=r.source==="scan"&&n>3&&k.known&&Math.abs(k.unk)<=.05&&!D.ocrBad}apply()}
async function dupFind(id){const v=val(),no=v.no.replace(/[,()*%]/g,""),tx=v.tax.replace(/[,()*%]/g,""),sl=v.seller.replace(/[,()*%]/g,"");const out=new Map();
 const base=()=>{let y=sb.from("receipts").select("id,seller_name_raw,purchased_at,net_total,status,receipt_no,tax_invoice_no").is("deleted_at",null).in("status",["confirmed","needs_review","draft","uploaded"]);if(id)y=y.neq("id",id);return y};
 try{const ors=[];if(no)ors.push(`receipt_no.eq.${no}`);if(tx)ors.push(`tax_invoice_no.eq.${tx}`);
  if(ors.length)(await q(base().or(ors.join(",")).limit(5))).forEach(x=>out.set(x.id,x));
  if(sl&&v.at&&v.net!==""){const d=v.at.slice(0,10),n=+v.net;const rs=await q(base().ilike("seller_name_raw","%"+sl+"%").gte("purchased_at",d+"T00:00:00+07:00").lt("purchased_at",addD(d,1)+"T00:00:00+07:00").limit(10));
   rs.filter(x=>x.net_total!=null&&Math.abs(+x.net_total-n)<=Math.max(1,n*.01)).forEach(x=>out.set(x.id,x))}}catch(e){log("dup",e)}
 return[...out.values()]}
function dupWire(getId){const w=$("#dupw");if(!w)return;let t=0,seq=0;const show=async()=>{const my=++seq,id=getId(),ds=await dupFind(id);if(my!==seq)return;
  w.innerHTML=ds.length?`<div class="card warn"><b>⚠ อาจซ้ำกับใบเสร็จที่มีอยู่แล้ว ${ds.length} ใบ</b>${ds.map(x=>`<div class="row tap" data-dup="${x.id}" role="button" tabindex="0"><div style="min-width:0;word-break:break-word">${esc(x.seller_name_raw||"(ไม่ระบุร้าน)")}<div class="mute">${x.purchased_at?th(bk(x.purchased_at).slice(0,10)):""} · เลขที่ ${esc(x.receipt_no||x.tax_invoice_no||"-")}</div></div><div style="text-align:right">${baht(x.net_total)}<div><span class="tag ${x.status==="confirmed"?"ok":""}">${ST[x.status]}</span></div></div></div>`).join("")}<div class="mute">เช็คจากเลขที่ใบเสร็จ/ใบกำกับภาษี หรือร้านเดียวกัน วันเดียวกัน ยอดใกล้เคียง — ถ้าเป็นใบเดียวกัน ให้เปิดดูแล้วยกเลิกใบที่ไม่ใช้ก่อนยืนยัน</div></div>`:"";
  w.querySelectorAll("[data-dup]").forEach(e=>e.onclick=()=>run(async()=>{if(window.confirm("เปิดใบเสร็จนั้น? (ข้อมูลที่ยังไม่บันทึกในหน้านี้จะหาย)"))await push({v:"rcpt",id:e.dataset.dup})}))};
 const sched=()=>{clearTimeout(t);t=setTimeout(show,700)};for(const sel of["#no","#tx","#sl","#at","#nt"]){const e=$(sel);if(e)e.addEventListener("input",sched)}show()}
async function form(id,opt={}){let r={prices_include_vat:true,bill_discount:0,status:"draft"},it=[];
 D.list=[];D.upd=null;D.n=0;D.noMig=false;
 if(id){r=await q(sb.from("receipts").select("*").eq("id",id).single());it=await q(sb.from("receipt_items").select("*").eq("receipt_id",id).is("deleted_at",null).order("line_no"));D.list=await loadDisc(id);D.upd=r.updated_at}
 const AM=!!opt.amend&&r.status==="confirmed";if(["confirmed","voided"].includes(r.status)&&!AM)return detail(r,it,D.list);
 if(id&&r.status==="needs_review"&&!r.review_started_at){try{const u=await sb.from("receipts").update({review_started_at:new Date().toISOString()}).eq("id",id).select("updated_at").single();if(u.data?.updated_at)D.upd=u.data.updated_at}catch(e){log("rs",e)}}let vcm="",DC=null;D.ocrBad=false;D.accept=false;D.fo=false;if(id&&r.source==="scan"){const j=await sb.from("ocr_jobs").select("validation").eq("receipt_id",id).eq("status","succeeded").order("finished_at",{ascending:false}).limit(1);const vl=j.data?.[0]?.validation||{};DC=vl.date_check||null;D.ocrBad=vl.ok===false&&vl.why==="total_mismatch";const v=vl.vat_check;if(v)vcm="<br>"+({match:"✓ รหัส VAT ตรงกับยอด VAT ท้ายใบเสร็จ",rule_verified:"ใช้กฎรหัส VAT ที่ยืนยันแล้ว (ใบเสร็จไม่มี VAT ท้ายบิลให้เทียบ)",mismatch:`⚠ รหัส VAT ไม่ตรงกับยอดท้ายใบเสร็จ (คำนวณ ${baht(v.computed)} / ใบเสร็จ ${baht(v.printed)}) รายการถูกตั้งเป็นรอตรวจสอบ`,no_printed_vat:"ไม่มี VAT ท้ายใบเสร็จให้เทียบ รายการที่มีรหัสถูกตั้งเป็นรอตรวจสอบ",no_rule:"ไม่รู้จักรหัส VAT ของร้านนี้ รายการถูกตั้งเป็นรอตรวจสอบ"}[v.status]||"")}const lock=false,at=r.purchased_at?new Date(new Date(r.purchased_at).getTime()+7*36e5).toISOString().slice(0,16):(id?"":bkk().slice(0,16));
 shell(`<div class="bar" style="margin:0 0 8px"><button class="s" id="bk">‹ กลับ</button></div><h2>${id?"ใบเสร็จ":"ใบเสร็จใหม่"} <span class="tag ${r.status==="confirmed"?"ok":""}">${ST[r.status]}</span></h2>${AM?`<div class="card warn">กำลังแก้ไขใบเสร็จที่ยืนยันแล้ว — ข้อมูลเดิมยังใช้งานอยู่และยังไม่ถูกเปลี่ยน จนกว่าจะกด “บันทึกการแก้ไข” สำเร็จ</div>`:""}<div id="dupw"></div><div class="split"><div class="imgc"><div class="card" id="imgs"${id?"":" hidden"}><div class="mute">กำลังโหลดภาพต้นฉบับ…</div></div></div><div class="formc"><fieldset ${lock?"disabled":""} style="border:0;padding:0;margin:0"><div class="card"><div class="g2"><label>วันเวลาที่ซื้อ (เวลาไทย)<input id="at" type="datetime-local" value="${at}"><span class="mute" id="ath"></span></label><label>ร้านค้า<input id="sl" value="${esc(r.seller_name_raw)}"></label><label>เลขที่ใบเสร็จ<input id="no" value="${esc(r.receipt_no)}"></label><label>เลขที่ใบกำกับภาษี<input id="tx" value="${esc(r.tax_invoice_no)}"></label><label>บัญชีที่ใช้ชำระ<select id="pm"><option value="">เลือก</option>${opts(R.pms,"id","name",r.payment_method_id)}</select></label><label>ราคาในใบเสร็จ<select id="inc"><option value="1"${r.prices_include_vat?" selected":""}>รวม VAT แล้ว</option><option value="0"${r.prices_include_vat?"":" selected"}>ยังไม่รวม VAT</option></select></label><div class="dcw"><label id="dcl"${+r.bill_discount>0?"":" hidden"}>ส่วนลดเพิ่มเติมทั้งบิล (บาท)<input id="dc" type="number" step="0.01" inputmode="decimal" value="${r.bill_discount??0}"><span class="mute">ส่วนลดที่ยังไม่ได้หักในรายการสินค้า เช่น คูปองหรือส่วนลดท้ายใบเสร็จ ถ้าเป็นส่วนลดของสินค้าชิ้นใดให้ใช้ “+ ส่วนลดตามสินค้า” เพื่อไม่ให้หักซ้ำ</span></label><button type="button" class="s" id="dcb"${+r.bill_discount>0?" hidden":""}>+ ส่วนลดเพิ่มเติมทั้งบิล</button></div><label>VAT ตามใบเสร็จ (ถ้ามี)<input id="vt" type="number" step="0.01" value="${r.vat_amount??""}"></label><label>ยอดสุทธิตามใบเสร็จ<input id="nt" type="number" step="0.01" value="${r.net_total??""}"></label></div></div><div class="card"><b>รายการสินค้า</b><div id="itb"></div><div id="its" style="margin-top:8px">${(it.length?it:[{}]).map(itemRow).join("")}</div><button type="button" class="s" id="ad">+ เพิ่มรายการ</button> <button type="button" class="s" id="da">+ ส่วนลดตามสินค้า</button></div><div class="card" id="dl" hidden></div><div class="card mute" id="dt" hidden></div><div class="card" id="du" hidden></div></fieldset><div class="card mute" id="rs">${sumHtml(r)}${r.source==="scan"?"<br>AI อ่านให้ — เทียบกับภาพต้นฉบับ โดยเฉพาะรายการที่ไฮไลต์":""}${vcm}</div><div class="bar">${AM?`<button class="p" id="am">บันทึกการแก้ไข</button><button class="s" id="ac">ยกเลิกการแก้ไข</button>`:`<button class="p" id="cf">ยืนยัน</button><button class="s" id="sv">บันทึกร่าง</button><button class="s" id="ck">ตรวจยอด</button>${r.source==="scan"&&r.status==="failed"?`<button class="s" id="rp">ใช้ผลที่เก็บไว้ (ไม่เสียเงิน)</button>`:""}`}${id&&r.status!=="voided"&&!AM?`<button class="d" id="vd">ยกเลิกใบเสร็จ</button>`:""}</div></div></div>`);
 $("#inc").onchange=null;const wire=()=>document.querySelectorAll(".x").forEach(b=>b.onclick=()=>{const row=b.closest(".it");if(D.list.some(d=>d.allocations.some(a=>a.item_key===row.dataset.k))){toast("รายการนี้มีส่วนลดผูกอยู่ — ลบหรือแก้ส่วนลดก่อน");return}row.remove();refreshDisc()});wire();
 const ad=$("#ad");if(ad)ad.onclick=()=>{$("#its").insertAdjacentHTML("beforeend",itemRow());wire();refreshDisc()};
 $("#da").onclick=()=>discSheet(null,null);$("#dcb").onclick=()=>{dcShow();$("#dc").focus()};
 $("#its").addEventListener("input",refreshDisc);for(const s of["#dc","#nt","#inc"]){$(s).addEventListener("input",refreshDisc);$(s).addEventListener("change",refreshDisc)}refreshDisc();
 const sv=async()=>{if(!rows().length)throw new Error("no_items");id=await save(id);setRid(id)};
 const chk=async()=>{const b=id?await tok(id):null;const s=await q(sb.rpc("recalculate_receipt",{p_receipt_id:id}));if(id&&b&&b===D.upd){const a=await tok(id);if(a)D.upd=a}
  const u=[...document.querySelectorAll(".it .v")].filter(x=>x.value==="unknown").length,hasV=$("#vt").value!=="",nd=Math.abs(s.diff)>.05,vd=Math.abs(s.vat_diff)>.05;
  $("#rs").innerHTML=`จ่ายจริงรวม <b>${baht(s.paid_total)}</b> · ก่อน VAT ${baht(s.before_vat_total)} · VAT ${baht(s.vat_total)}${s.specific_discount>0?" · ส่วนลดตามสินค้า "+baht(s.specific_discount):""}${s.bill_discount>0?" · ส่วนลดท้ายบิล "+baht(s.bill_discount):""}${u?` · รอตรวจสอบ VAT ${u} รายการ`:""}<div class="chips"><span class="chip ${nd?"bad":"good"}">ยอดสุทธิ: ${nd?"⚠ ไม่ตรง ต่าง "+baht(s.diff):"✓ ตรงกับใบเสร็จ"}</span><span class="chip ${hasV?(vd?"bad":"good"):""}">VAT: ${hasV?`ใบเสร็จ ${baht(+$("#vt").value)} / คำนวณ ${baht(s.vat_computed)} — ${vd?"⚠ ต่าง "+baht(s.vat_diff):"✓ ตรง"}`:`คำนวณ ${baht(s.vat_computed)} (ไม่ได้กรอก VAT ตามใบเสร็จ จึงไม่มีให้เทียบ)`}</span></div>`};
 $("#its").addEventListener("change",e=>{if(!AM&&e.target.classList.contains("v"))run(async()=>{await sv();await chk()})});on("#rp",async()=>{const j=await q(sb.from("ocr_jobs").select("id").eq("receipt_id",id).order("created_at",{ascending:false}).limit(1));const x=await sb.functions.invoke("scan-receipt",{body:{job_id:j[0].id,reprocess:true}});if(x.error){let b=null;try{b=await x.error.context.json()}catch(e){}if(b?.error)throw new Error(b.error);throw x.error}if(x.data?.status==="failed")throw new Error(x.data.error);toast("ประมวลผลจากผลที่เก็บไว้แล้ว");await form(id)});on("#sv",async()=>{await sv();toast("บันทึกแล้ว")});
 on("#ck",async()=>{await sv();await chk()});
 on("#bk",toList);
 const pre=async()=>{ // ตรวจก่อนบันทึก/ยืนยัน: ฟิลด์จำเป็น + สรุปคำเตือนรวมในกล่องเดียว (แทนการถามทีละข้อ)
  if(!$("#at").value){$("#at").focus();$("#at").scrollIntoView({block:"center"});throw new Error("purchased_at_required")}
  if($("#nt").value===""){$("#nt").focus();throw new Error("net_total_required")}
  if(!$("#pm").value){$("#pm").focus();throw new Error("payment_method_required")}
  const w=[];const k=sumChk(),bad=Math.abs(k.unk)>.05;if(bad&&D.accept!==k.unk)w.push(`ผลรวมรายการไม่ตรงกับยอดสุทธิ (ต่าง ${baht(k.unk)})`);
  const dp=await dupFind(id);if(dp.length)w.push(`อาจซ้ำกับใบเสร็จที่มีอยู่แล้ว ${dp.length} ใบ (${dp.slice(0,2).map(x=>(x.seller_name_raw||"ไม่ระบุร้าน")+" "+baht(x.net_total)+" "+ST[x.status]).join(", ")})`);
  if(w.length&&!window.confirm("พบข้อควรตรวจ:\n• "+w.join("\n• ")+"\n\nยืนยันต่อไปทั้งที่ยังมีข้อนี้ใช่หรือไม่?"))return false;
  return{a:bad,d:dp.length>0}};
 on("#cf",async()=>{const o=await pre();if(!o)return;await sv();await doConfirm(id,o.a,o.d);await autoLink(id);await autoQty(id);await syncPrice([id]);syncSup();toast("ยืนยันแล้ว");await form(id)});
 on("#ac",async()=>{await back()});
 on("#am",async()=>{const o=await pre();if(!o)return;
  try{await save(id,{amend:true,a:o.a,d:o.d})}catch(e){const m=e.message||"";
   if(/amend_receipt/.test(m)&&/(schema cache|does not exist|Could not find)/i.test(m))throw new Error("ระบบยังไม่พร้อมสำหรับการแก้ไขใบเสร็จที่ยืนยันแล้ว (ยังไม่ได้ติดตั้งส่วนฐานข้อมูล) — ยังไม่ได้บันทึกอะไร ใบเสร็จเดิมไม่เปลี่ยนแปลง");
   throw e}
  await autoLink(id);await autoQty(id);await syncPrice([id]);syncSup();toast("บันทึกการแก้ไขแล้ว");await back()});
 if(id)loadImgs(id);dateHint(DC,r,id);D.tbf=k=>itemTb(r,k);itemTb(r);dupWire(()=>id);
 on("#vd",async()=>{const m=window.prompt("เหตุผลที่ยกเลิก");if(!m)return;await q(sb.rpc("void_receipt",{p_receipt_id:id,p_reason:m}));toast("ยกเลิกแล้ว");await toList()})}

async function settings(){shell(`<h2>ตั้งค่า</h2><div class="card"><b>เพิ่มบัญชีที่ใช้ชำระ</b><label>ชื่อบัญชี<input id="pn"></label><button class="p" id="pa">เพิ่ม</button></div><div class="card"><b>ส่งออกข้อมูล (CSV)</b><div class="mute">ดาวน์โหลดข้อมูลของคุณได้ตลอด แม้สมาชิกหมดอายุ</div><div class="bar"><button class="s" id="xr">ใบเสร็จทั้งหมด</button><button class="s" id="xi">รายการสินค้าทั้งหมด</button></div></div><div class="card"><b>ความยินยอมใช้ AI</b><div id="cns" class="mute">กำลังโหลด…</div><div class="bar"><button class="s" id="cw" style="display:none">ถอนความยินยอมใช้ AI</button></div></div>${S.admin?`<div class="card"><b>งบ AI</b><div id="aic" class="mute">กำลังโหลด…</div><div class="bar"><button class="s" id="ab">ตั้งงบรายเดือน</button></div></div><div class="card"><b>Debug</b><pre>เวอร์ชัน ${C.VERSION}\nผู้ใช้ ${esc(S.user?.email)}\nWorkspace ${esc(S.ws)}\n\n${esc(logs.join("\n")||"(ยังไม่มี Error)")}</pre><div class="bar"><button class="s" id="tc">ทดสอบการเชื่อมต่อ</button><button class="s" id="cp">คัดลอก Log</button><button class="s" id="mk">ทดสอบ Mock (ไม่เสียเงิน)</button></div></div>`:""}<button class="d" id="lo">ออกจากระบบ</button>`);
 if(S.admin)aiCost().catch(e=>log("ai",e));on("#ab",setBudget);consentCard();on("#pa",async()=>{const n=$("#pn").value.trim();if(!n)return;await q(sb.from("payment_methods").insert({workspace_id:S.ws,name:n,kind:"bank"}));R.pms=await q(sb.from("payment_methods").select("id,name").is("deleted_at",null).order("sort_order"));toast("เพิ่มแล้ว")});
 on("#tc",async()=>{const{error}=await sb.from("receipts").select("id",{head:true,count:"exact"});if(error)throw error;toast("เชื่อมต่อสำเร็จ")});
 on("#xr",async()=>{const n=await exportCsv("receipts");toast(`ส่งออกใบเสร็จ ${n} รายการ`)});on("#xi",async()=>{const n=await exportCsv("items");toast(`ส่งออกรายการสินค้า ${n} รายการ`)});on("#mk",mockTest);on("#cp",async()=>{await navigator.clipboard.writeText(logs.join("\n"));toast("คัดลอกแล้ว")});
 on("#lo",async()=>{await sb.auth.signOut();S.user=null;login()})}

const sumHtml=r=>`จ่ายจริง <b>${baht(r.net_total)}</b> · ก่อน VAT ${baht(r.before_vat_total??r.net_total)} · VAT ${baht(r.vat_total??r.vat_amount??0)}${r.bill_discount>0?" · ส่วนลด "+baht(r.bill_discount):""}`;
function detail(r,it,dl=[]){const ok=r.status==="confirmed";const sp={};dl.forEach(d=>d.allocations.forEach(a=>sp[a.item_key]=(sp[a.item_key]||0)+a.amount));
 shell(`<h2>${esc(r.seller_name_raw||"ใบเสร็จ")} <span class="tag ${ok?"ok":""}">${ST[r.status]}</span></h2><div class="card"><div class="mute">${r.purchased_at?new Date(r.purchased_at).toLocaleString("th-TH",{timeZone:"Asia/Bangkok",dateStyle:"long",timeStyle:"short"}):""}</div><div>เลขที่ ${esc(r.receipt_no||"-")} · ใบกำกับภาษี ${esc(r.tax_invoice_no||"-")}</div>${r.void_reason?`<div class="mute">เหตุผลที่ยกเลิก: ${esc(r.void_reason)}</div>`:""}</div><div class="card">${it.map(i=>`<div class="row" style="cursor:default"><div style="min-width:0;word-break:break-word">${esc(i.raw_name)}<div class="mute">${i.qty} หน่วย · ${i.vat_type==="vat"?"VAT "+(i.vat_rate??"")+"%":i.vat_type==="exempt"?"ไม่มี VAT":i.vat_type==="zero"?"VAT 0%":"รอตรวจสอบ"}${i.raw_vat_code?" · รหัส "+esc(i.raw_vat_code):""}</div>${sp[i.id]?`<div class="mute">ราคาเดิม ${baht(i.line_total)} · ส่วนลดตามสินค้า ${baht(sp[i.id])}</div>`:""}</div><div style="text-align:right">${baht(i.net_amount??i.line_total)}</div></div>`).join("")}</div>${dl.length?`<div class="card"><b>ส่วนลดตามสินค้า</b>${dl.map(d=>`<div class="mute" style="margin-top:6px">${baht(d.amount)}${d.kind==="multi"?" (หลายสินค้า)":""} — ${d.allocations.map(a=>esc(it.find(i=>i.id===a.item_key)?.raw_name||"?")+" "+baht(a.amount)).join(", ")}${d.condition_text?`<br>เงื่อนไข: ${esc(d.condition_text)}`:""}</div>`).join("")}</div>`:""}<div class="card">${sumHtml(r)}</div><div class="card" id="imgs"><div class="mute">กำลังโหลดภาพต้นฉบับ…</div></div><div class="bar"><button class="s" id="bk">‹ กลับ</button>${ok?`<button class="s" id="ro">แก้ไขใบเสร็จนี้</button>`:""}${r.status!=="voided"?`<button class="d" id="vd">ยกเลิกใบเสร็จ</button>`:""}</div>`);
 on("#bk",toList);loadImgs(r.id);
 on("#ro",()=>push({v:"rcpt",id:r.id,amend:true}));
 on("#vd",async()=>{const m=window.prompt("เหตุผลที่ยกเลิก");if(!m)return;await q(sb.rpc("void_receipt",{p_receipt_id:r.id,p_reason:m}));toast("ยกเลิกแล้ว");await toList()})}
async function consentCard(){const e=$("#cns"),b=$("#cw");if(!e)return;
 try{const p=await q(sb.from("profiles").select("ai_consent_at,ai_consent_withdrawn_at").single());
  if(p.ai_consent_at){e.textContent="คุณยินยอมให้ส่งภาพใบเสร็จไปยัง Anthropic (AI Claude) เมื่อกดสแกนเท่านั้น ถอนได้ทุกเมื่อ — การถอนไม่กระทบการดูและส่งออกข้อมูลเดิม และไม่กระทบสิ่งที่ประมวลผลไปแล้ว";b.style.display="";b.onclick=()=>run(async()=>{if(!window.confirm("ถอนความยินยอมใช้ AI?\nหลังถอน ระบบจะไม่ส่งภาพใบเสร็จไปยัง AI และสแกนไม่ได้ จนกว่าคุณจะให้ความยินยอมใหม่ในการสแกนครั้งถัดไป การดูและส่งออกข้อมูลเดิมยังใช้ได้ตามปกติ"))return;await q(sb.rpc("ai_consent_withdraw"));toast("ถอนความยินยอมแล้ว");await consentCard()})}
  else{e.textContent=p.ai_consent_withdrawn_at?"คุณถอนความยินยอมใช้ AI แล้ว — ระบบไม่ส่งภาพไปยัง AI เมื่อกดสแกนครั้งถัดไป ระบบจะถามความยินยอมใหม่อย่างชัดเจน":"ยังไม่ได้ให้ความยินยอมใช้ AI — ระบบจะถามเมื่อคุณกดสแกนครั้งแรก";b.style.display="none"}
 }catch(x){log("consent",x);e.textContent="โหลดสถานะไม่ได้"}}
async function aiCost(){const s=await q(sb.rpc("get_ai_cost_status",{p_workspace_id:S.ws}));const e=$("#aic");if(e)e.innerHTML=`ใช้แล้ว ${baht(s.spent_thb)} จากงบ ${baht(s.budget_thb)} (${s.pct}%)${s.pct>=100?" — เต็มแล้ว":s.pct>=s.warn_pct?" ⚠ ใกล้เต็ม":""}`;return s}
async function setBudget(){const v=window.prompt("งบ AI ต่อเดือน (บาท)");if(v==null||v===""||isNaN(+v)||+v<0)return;await q(sb.rpc("set_ai_budget",{p_workspace_id:S.ws,p_budget:+v}));await aiCost()}
async function shrink(f){const bm=await createImageBitmap(f,{imageOrientation:"from-image"});const k=Math.min(1,2000/Math.max(bm.width,bm.height)),c=document.createElement("canvas");c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);c.getContext("2d").drawImage(bm,0,0,c.width,c.height);
 const b=await new Promise(r=>c.toBlob(r,"image/jpeg",.85)),h=[...new Uint8Array(await crypto.subtle.digest("SHA-256",await b.arrayBuffer()))].map(x=>x.toString(16).padStart(2,"0")).join("");return{b,h,w:c.width,hh:c.height}}
async function scan(){const m=await memNow();const blocked=m&&m.can_scan===false;
 const exp=blocked&&(m.state==="expired"||m.state==="none"),why=blocked?(exp?MSG.membership_expired:MSG.membership_quota_exceeded):"";
 shell(`<div class="bar" style="margin:0 0 8px"><button class="s" id="bk">‹ กลับ</button></div><h2>สแกนใบเสร็จ</h2>`+(blocked?`<div class="card blk"><b>${exp?"สมาชิกหมดอายุ":"โควตาสแกนรอบนี้เต็มแล้ว"}</b><p>${esc(why)}</p><div class="bar">${exp?`<button class="p" id="mrn2">วิธีต่ออายุ</button>`:""}<button class="s" id="nw2">+ กรอกเอง</button></div></div>`:`<div class="card"><p class="mute">เมื่อกดสแกน ภาพจะถูกส่งให้ Anthropic (AI Claude) เพื่ออ่านข้อมูล ใบเสร็จยาวให้เลือกหลายภาพเรียงจากบนลงล่าง (สูงสุด 4 ภาพ)</p><label>ถ่ายภาพ<input id="cam" type="file" accept="image/*" capture="environment"></label><label>เลือกจากคลังภาพ<input id="lib" type="file" accept="image/*" multiple></label><div id="sp"></div>${S.admin?`<div id="aic" class="mute"></div>`:""}</div><p class="mute">ถ้า AI ใช้ไม่ได้ ใช้ “กรอกเอง” ได้ตามปกติ</p>`));
 on("#bk",toList);
 if(blocked){const r=$("#mrn2");if(r)r.onclick=renewSheet;const n=$("#nw2");if(n)n.onclick=()=>run(()=>push({v:"rcpt",id:null}));return}
 if(S.admin)aiCost().then(s=>{if(s.pct>=100)$("#sp").textContent="งบ AI เดือนนี้เต็มแล้ว ใช้ “กรอกเอง” หรือเพิ่มงบในตั้งค่า"}).catch(e=>log("ai",e));
 for(const i of["#cam","#lib"])$(i).onchange=e=>{const f=[...e.target.files].slice(0,4);run(()=>doScan(f))}}
async function doScan(fs){if(!fs.length)return;const say=t=>{const e=$("#sp");if(e)e.textContent=t};
 const m0=await memNow();if(m0&&m0.can_scan===false)throw new Error((m0.state==='expired'||m0.state==='none')?'membership_expired':'membership_quota_exceeded');
 const pr=await q(sb.from("profiles").select("ai_consent_at").single());
 if(!pr.ai_consent_at){if(!window.confirm("เมื่อคุณกดสแกน ภาพใบเสร็จจะถูกส่งไปยัง Anthropic (บริการ AI Claude) ซึ่งเป็นผู้ให้บริการภายนอกที่อาจอยู่ในต่างประเทศ เพื่ออ่านข้อความบนใบเสร็จเท่านั้น ผลที่ได้อาจผิดพลาด คุณต้องตรวจและกดยืนยันก่อนบันทึกทุกครั้ง\n\nคุณถอนความยินยอมได้ที่ เพิ่มเติม › ตั้งค่า › ความยินยอมใช้ AI\n\nยินยอมหรือไม่?"))return;await q(sb.from("profiles").update({ai_consent_at:new Date().toISOString(),ai_consent_withdrawn_at:null}).eq("id",S.user.id))}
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
 toast("AI อ่านเสร็จแล้ว ตรวจสอบก่อนยืนยัน");try{history.replaceState({v:"rcpt",id:rid},"")}catch(e){}await form(rid)}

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
