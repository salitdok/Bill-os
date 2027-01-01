// Purchase-volume model builder: pure functions (no DOM / network) so they can be unit-tested.
import {parseQty,groupOf,cleanName,GROUPS} from "./qty.js?v=0.8.4.4";
export const cents=x=>Math.round(Number(x||0)*100);
const r3=x=>Math.round(x*1000)/1000;
export const normKey=s=>cleanName(s).toLowerCase().replace(/\s+/g," ").trim();
/* v0.9.15 จับคู่ชื่อแบบหลวม: ต่างกันเฉพาะช่องว่าง/เครื่องหมาย/x และรูปแบบหน่วย (กก./kg, ก./กรัม, ล./ลิตร, มล./ml) เท่านั้น — ตัวเลขและขนาดต้องตรงกันทุกตัว */
export const looseKey=s=>{let t=cleanName(s).normalize("NFKC").toLowerCase().replace(/[×✕✖*]/g,"x");
 t=t.replace(/(\d),(\d{3})(?!\d)/g,"$1$2").replace(/(\d)\.(\d)/g,"$1¤$2")
  .replace(/(\d)\s*(?:กิโลกรัม|กก|kg)\.?(?![a-z])/g,"$1kg").replace(/(\d)\s*(?:มิลลิลิตร|มล|ซีซี|cc|ml)\.?(?![a-z])/g,"$1ml")
  .replace(/(\d)\s*(?:ลิตร|ล|l)\.?(?![a-zก-๙])/g,"$1l").replace(/(\d)\s*(?:กรัม|ก|g)\.?(?![a-zก-๙])/g,"$1g")
  .replace(/(\d)[\s,\-\/]+(?=\d)/g,"$1¦").replace(/[\s.,\-_\/()\[\]{}'"`!?:;+]/g,"");
 return t};
export const sizeSig=s=>{const t=looseKey(s);return [...(t.match(/\d+(?:¤\d+)?(?:kg|ml|g|l)/g)||[]),...(t.match(/\d+x\d+/g)||[]),...(t.match(/\d+(?:ชิ้น|ฟอง|ใบ|แผ่น|อัน|ซอง|ขวด|ถุง|แพ็ค|กล่อง)/g)||[]),"#"+(t.match(/\d+(?:¤\d+)?/g)||[]).sort().join(",")].sort().join("|")};
const baseKey=s=>looseKey(s).replace(/\d+(?:¤\d+)?(?:kg|ml|g|l|x|ชิ้น|ฟอง|ใบ|แผ่น|อัน|ซอง|ขวด|ถุง|แพ็ค|กล่อง)?|¦|¤/g,"");
const lev1=(a,b)=>{if(a===b)return true;if(Math.abs(a.length-b.length)>1)return false;let i=0;while(i<a.length&&i<b.length&&a[i]===b[i])i++;if(a.length===b.length)return a.slice(i+1)===b.slice(i+1);const[l,sh]=a.length>b.length?[a,b]:[b,a];return l.slice(i+1)===sh.slice(i)};
/* v0.9.18 ระดับ 2 (ต้องให้ผู้ใช้ตรวจ ไม่รวมเอง): ชื่อเขียนต่างกันเรื่องยี่ห้อ/คำย่อ/ลำดับคำ แต่ตัวเลขขนาดและหน่วยตรงกันทุกตัว
   ยี่ห้อ ARO/เอโร่ ไม่ใช่ข้อมูลขนาด FZ=แช่แข็ง  "100-200 ตัว/กก." เป็นเกรดขนาด = "100-200" และ "X1" (แพ็ค 1) ไม่ใช่ขนาด */
export const nameCore=s=>{let t=cleanName(s).normalize("NFKC").toLowerCase().replace(/[×*]/g,"x").replace(/\baro\b|เอโร่|เอโร/g," ").replace(/\bfz\b|frozen/g,"แช่แข็ง")
  .replace(/(\d+\s*[-–]\s*\d+)\s*ตัว\s*\/?\s*(?:กก|กิโลกรัม|kg)\.?/g,"$1 ").replace(/x\s*1(?!\d)/g," ")
  .replace(/\d+\s*แถม\s*\d+(?:\s+\d(?!\d))*/g," "); // v0.9.23 โปรโมชั่น "4แถม1" (OCR อาจอ่านเป็น "4แถม1 5") ไม่ใช่ขนาดสินค้า — ตัดออกก่อนเทียบขนาด (ใช้เฉพาะเทียบตอนรวมเอง/ข้อเสนอ ไม่ใช่การรวมอัตโนมัติ)
 const k=looseKey(t);return{text:k.replace(/\d+(?:¤\d+)?(?:kg|ml|g|l)?|¦|¤|x/g,""),meas:(k.match(/\d+(?:¤\d+)?(?:kg|ml|g|l)/g)||[]).sort().join(","),nums:(k.match(/\d+(?:¤\d+)?/g)||[]).sort().join(","),seq:(k.match(/\d/g)||[]).join("")}};
const dice=(a,b)=>{if(a===b)return 1;const g=s=>{const m=new Map();for(let i=0;i<s.length-1;i++){const x=s.slice(i,i+2);m.set(x,(m.get(x)||0)+1)}return m},A=g(a),B=g(b);let c=0,n=0,m=0;for(const[k,v]of A){n+=v;c+=Math.min(v,B.get(k)||0)}for(const v of B.values())m+=v;return n+m?2*c/(n+m):0};
export const sameSize=(a,b)=>{const x=nameCore(a),y=nameCore(b);return x.meas===y.meas&&x.nums===y.nums};
export const similarCore=(a,b)=>{const x=nameCore(a),y=nameCore(b);return x.meas===y.meas&&x.nums===y.nums&&Math.min(x.text.length,y.text.length)>=6&&dice(x.text,y.text)>=0.88};
/* ชื่อที่เหมาะสมที่สุดสำหรับเสนอเป็นชื่อสินค้าหลัก: ใช้ชื่อที่ผูกไว้แล้ว ไม่งั้นเลือกชื่อที่เป็นภาษาไทยอ่านง่ายที่สุด (ไม่ขึ้นต้นด้วยรหัส/ยี่ห้อตัวย่อ) */
export const suggestName=members=>{const m=members.find(p=>p.mapped);if(m)return m.name;const sc=n=>(String(n).match(/[ก-๙]/g)||[]).length-3*(String(n).match(/\b[A-Za-z]{2,}\b/g)||[]).length-((/^\s*[A-Za-z]/.test(n))?4:0);return[...members].sort((a,b)=>sc(b.name)-sc(a.name)||b.amountC-a.amountC)[0].name};
/* กลุ่มสินค้าที่อาจซ้ำกัน: ชื่อหลักเหมือนกัน (หรือต่างกัน 1 ตัวอักษร) และขนาด/ตัวเลขตรงกันทุกตัว — ไม่รวมสินค้าที่ผูกไว้ต่างกันสองตัว */
export function dupClusters(products){const rv=new Set(),P=products.filter(p=>p.items&&p.items.length),par=P.map((_,i)=>i),f=i=>par[i]===i?i:(par[i]=f(par[i]));
 const info=P.map(p=>({b:baseKey(p.name),z:sizeSig(p.name)}));
 for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const sg=info[i].z===info[j].z;if(!sg&&!similarCore(P[i].name,P[j].name))continue;if(P[i].mapped&&P[j].mapped&&P[i].id!==P[j].id&&looseKey(P[i].name)!==looseKey(P[j].name))continue;const a=info[i].b,b=info[j].b;
  const t1=sg&&a&&b&&(a===b||(Math.min(a.length,b.length)>=6&&lev1(a,b)));
  if(t1||similarCore(P[i].name,P[j].name)){if(!t1)rv.add(i).add(j);
   const ri=f(i),rj=f(j);if(ri===rj)continue;const mp=new Set([...P.keys()].filter(k=>f(k)===ri||f(k)===rj).filter(k=>P[k].mapped).map(k=>looseKey(P[k].name)));if(mp.size>1)continue;par[ri]=rj}}
 const M=new Map();P.forEach((p,i)=>{const r=f(i);(M.get(r)||M.set(r,[]).get(r)).push(p)});
 return[...M.values()].filter(a=>a.length>1).map(a=>{const mem=[...a].sort((x,y)=>(y.mapped-x.mapped)||y.amountC-x.amountC);return{members:mem,target:mem[0],review:a.some(p=>rv.has(P.indexOf(p)))}}).sort((a,b)=>b.members.reduce((s,p)=>s+p.amountC,0)-a.members.reduce((s,p)=>s+p.amountC,0))}
const has=q=>q&&(q.weight_kg!=null||q.volume_l!=null||q.pieces!=null);
function packSuggest(alias,units,qty){if(!alias||alias.pack_qty==null||!alias.pack_unit_id)return null;if(!Number.isInteger(Number(qty))||!(qty>0))return null;
 const u=units.get(alias.pack_unit_id);if(!u)return null;const t=Number(alias.pack_qty)*Number(qty);
 switch(u.code){case"kg":return{weight_kg:r3(t)};case"g":return{weight_kg:r3(t/1000)};case"l":return{volume_l:r3(t)};case"ml":return{volume_l:r3(t/1000)};case"pcs":return{pieces:t,piece_label:"ชิ้น"};default:return null}}
export function buildModel({lines,items,receipts,overlays,aliases,products,units,merchants=[]}){
 const mer=new Map(merchants.map(m=>[m.id,m])),mname=id=>{let m=mer.get(id),n=0;while(m&&m.merged_into&&mer.has(m.merged_into)&&n++<5)m=mer.get(m.merged_into);return m?.name||""};
 const im=new Map(items.map(i=>[i.id,i])),rm=new Map(receipts.map(r=>[r.id,r])),om=new Map(overlays.map(o=>[o.receipt_item_id,o]));
 const um=new Map(units.map(u=>[u.id,u])),pm=new Map(products.map(p=>[p.id,p])),am=new Map();
 // match on alias_text with the app's own normKey: DB column alias_normalized is GENERATED (expression owned by the DB), so the client never relies on it
 aliases.filter(a=>a.status==="confirmed"&&a.alias_text).forEach(a=>{const k=normKey(a.alias_text);if(k&&!am.has(k))am.set(k,a)});
 // v0.9.15: ชื่อที่ต่างกันเฉพาะช่องว่าง/เครื่องหมาย/รูปแบบหน่วย → ใช้ alias ที่ยืนยันแล้วของสินค้าเดียวกัน (ถ้ามีหลายสินค้าที่ชนกันจะไม่เดา)
 const lm=new Map();aliases.filter(a=>a.status==="confirmed"&&a.alias_text).forEach(a=>{const k=looseKey(a.alias_text);if(!k)return;const o=lm.get(k);if(o===null)return;if(o===undefined)lm.set(k,a);else if(o.product_id!==a.product_id)lm.set(k,null)});
 // v0.9.18 ชื่อในใบเสร็จเหมือนชื่อสินค้าที่ตั้งไว้ (ไม่ต้องมี alias) → เป็นสินค้านั้นเลย ถ้ามีสินค้าชื่อซ้ำหลายตัวจะไม่เดา
 const pnm=new Map();products.forEach(p=>{const k=looseKey(p.name);if(!k)return;const o=pnm.get(k);if(o===undefined)pnm.set(k,p);else if(o&&o.id!==p.id)pnm.set(k,null)});
 // one record per item_id (lines are summed; duplicated lines were already removed upstream by item_id|split_id)
 const L=new Map();
 for(const l of lines){let x=L.get(l.item_id);if(!x){x={item_id:l.item_id,receipt_id:l.receipt_id,date:String(l.purchase_date).slice(0,10),amountC:0,split:false};L.set(l.item_id,x)}x.amountC+=cents(l.amount_paid);if(l.split_id)x.split=true}
 const recs=[];
 for(const x of L.values()){
  const it=im.get(x.item_id)||{},name=it.raw_name||"(ไม่พบชื่อสินค้า)",key=normKey(name),ov=om.get(x.item_id),al0=am.get(key),lk0=looseKey(name),alL=al0?null:lm.get(lk0),ambA=!al0&&lm.get(lk0)===null,al=al0||alL||undefined,pByName=al||ambA?null:(pnm.get(looseKey(name))||null),pr=al?pm.get(al.product_id):pByName,r=rm.get(x.receipt_id)||{};
  const rec={item_id:x.item_id,receipt_id:x.receipt_id,date:x.date,amountC:x.amountC,name,qty:it.qty==null?null:Number(it.qty),seller:(r.merchant_id&&mname(r.merchant_id))||r.seller_name_raw||"",receipt_no:r.receipt_no||"",split:x.split,
   q:null,state:"pending",basis:"",reason:"",suggest:null,auto:null,overlay:ov||null,
   product:pr?{key:"p:"+pr.id,name:pr.name,group:pr.ingredient_group||groupOf(pr.name),mapped:true,id:pr.id,loose:!!alL||!!pByName}:{key:"n:"+(looseKey(name)||key),name:cleanName(name)||name,group:groupOf(cleanName(name)||name),mapped:false,id:null},alias:al||null};
  const ptxt=name+(it.size_text?" "+it.size_text:"");
  const p=x.split?{status:"pending",reason:"รายการถูกแบ่งหลายหมวด ระบบไม่แบ่งปริมาณให้"}:parseQty(ptxt,it.qty,al?.qty_mode||null);
  rec.auto=p;
  if(ov){if(ov.status==="excluded"){rec.state="excluded";rec.basis=ov.note||"ผู้ใช้ระบุว่าไม่นับ"}
   else{rec.state=ov.source==="pack_auto"?"pack":"confirmed";rec.q={weight_kg:ov.weight_kg==null?null:Number(ov.weight_kg),volume_l:ov.volume_l==null?null:Number(ov.volume_l),pieces:ov.pieces==null?null:Number(ov.pieces),piece_label:ov.piece_label};rec.basis=ov.basis||""}}
  else if(p.status==="auto"){rec.state="auto";if(al?.qty_mode)rec.fromPack=true;rec.q={weight_kg:p.weight_kg,volume_l:p.volume_l,pieces:p.pieces,piece_label:p.piece_label};rec.basis=p.basis}
  else{rec.reason=p.reason;if(!x.split){rec.suggest=packSuggest(al,um,it.qty);
   // v0.9.15: ขนาดบรรจุที่ผู้ใช้เคยยืนยันกับชื่อนี้ → ใช้ต่อให้เลย (ยังเป็น "ระบบอ่านอัตโนมัติ" ไม่ใช่ "ยืนยันแล้ว") ยกเว้นกรณีข้อมูลขัดแย้งให้ถามเหมือนเดิม
   if(rec.suggest&&!/ขัดแย้ง/.test(p.reason||"")){const g=rec.suggest;rec.state="auto";rec.q={weight_kg:g.weight_kg??null,volume_l:g.volume_l??null,pieces:g.pieces??null,piece_label:g.piece_label||null};rec.basis=`ใช้ขนาดบรรจุที่คุณเคยยืนยันไว้ (${al.pack_qty}) × จำนวนซื้อ ${it.qty}`;rec.fromPack=true;rec.suggest=null;rec.reason=""}}}
  recs.push(rec)}
 const P=new Map();
 for(const r of recs){let p=P.get(r.product.key);if(!p){p={...r.product,items:[],amountC:0,knownC:0,weight:0,volume:0,pieces:{},wC:0,vC:0,pcC:{},receipts:new Set(),counts:{auto:0,confirmed:0,pack:0,pending:0,excluded:0}};P.set(r.product.key,p)}
  p.items.push(r);p.amountC+=r.amountC;p.receipts.add(r.receipt_id);p.counts[r.state]++;
  if(has(r.q)&&(r.state==="auto"||r.state==="confirmed"||r.state==="pack")){p.knownC+=r.amountC;
   if(r.q.weight_kg!=null){p.weight+=r.q.weight_kg;p.wC+=r.amountC}
   if(r.q.volume_l!=null){p.volume+=r.q.volume_l;p.vC+=r.amountC}
   if(r.q.pieces!=null){const lb=r.q.piece_label||"ชิ้น";p.pieces[lb]=(p.pieces[lb]||0)+r.q.pieces;p.pcC[lb]=(p.pcC[lb]||0)+r.amountC}}}
 const prods=[...P.values()].map(p=>({...p,weight:r3(p.weight),volume:r3(p.volume),
  avgKg:p.weight>0?p.wC/100/p.weight:null,avgL:p.volume>0?p.vC/100/p.volume:null,
  avgPc:Object.fromEntries(Object.entries(p.pieces).map(([k,v])=>[k,p.pcC[k]/100/v])),
  nReceipts:p.receipts.size,items:p.items.sort((a,b)=>b.date.localeCompare(a.date)||String(a.item_id).localeCompare(String(b.item_id)))}))
  .sort((a,b)=>b.amountC-a.amountC||a.name.localeCompare(b.name));
 const groups=GROUPS.map(g=>{const ps=prods.filter(p=>p.group===g);if(!ps.length)return null;const pcs={};ps.forEach(p=>Object.entries(p.pieces).forEach(([k,v])=>pcs[k]=(pcs[k]||0)+v));
  return{name:g,products:ps,amountC:ps.reduce((s,p)=>s+p.amountC,0),weight:r3(ps.reduce((s,p)=>s+p.weight,0)),volume:r3(ps.reduce((s,p)=>s+p.volume,0)),pieces:pcs,
   pending:ps.reduce((s,p)=>s+p.counts.pending,0),auto:ps.reduce((s,p)=>s+p.counts.auto,0),nItems:ps.reduce((s,p)=>s+p.items.length,0),receipts:new Set(ps.flatMap(p=>[...p.receipts])).size}}).filter(Boolean);
 const T={nItems:recs.length,amountC:recs.reduce((s,r)=>s+r.amountC,0),knownC:prods.reduce((s,p)=>s+p.knownC,0),weight:r3(prods.reduce((s,p)=>s+p.weight,0)),volume:r3(prods.reduce((s,p)=>s+p.volume,0)),pieces:{},
  auto:0,confirmed:0,pack:0,pending:0,excluded:0};
 recs.forEach(r=>T[r.state]++);prods.forEach(p=>Object.entries(p.pieces).forEach(([k,v])=>T.pieces[k]=(T.pieces[k]||0)+v));
 T.nKnown=T.auto+T.confirmed+T.pack;
 return{items:recs,products:prods,groups,totals:T}}

/* v0.9.20 ชื่อในใบเสร็จ → product_id (ใช้ใน autoLink) กติกาเดียวกับ buildModel: exact alias → loose alias → ชื่อสินค้า
   loose key ที่ชนกันหลายสินค้า = กำกวมตลอด (null) ไม่เลือกใหม่แม้พบรายการที่ 3 และไม่ถอยไปเดาจากชื่อสินค้า */
export function nameResolver(products, aliases) {
  const am = new Map(), lm = new Map(), pn = new Map();
  const put = (m, k, id) => { if (!k) return; const o = m.get(k); if (o === null) return; if (o === undefined) m.set(k, id); else if (o !== id) m.set(k, null); };
  (products || []).forEach(p => put(pn, looseKey(p.name), p.id));
  (aliases || []).filter(a => a.status === "confirmed" && a.alias_text).forEach(a => { const k = normKey(a.alias_text); if (k && !am.has(k)) am.set(k, a.product_id); put(lm, looseKey(a.alias_text), a.product_id); });
  return n => { const x = am.get(normKey(n)); if (x) return x; const l = looseKey(n); if (lm.has(l)) return lm.get(l) || null; return pn.get(l) || null; };
}

/* v0.9.23 ตรวจก่อนรวมสินค้า "ด้วยตนเอง" (openMerge) — ไม่ใช่การรวมอัตโนมัติ (ซึ่งยังใช้ looseKey/alias แบบเข้มงวดเดิม)
   ok:true  → รวมได้ (warn:true = ชื่อต่างกันจากข้อความ OCR ให้แสดงคำเตือนแล้วให้ผู้ใช้ยืนยัน)
   ok:false → ไม่รวม: ขนาดในชื่อขัดแย้งและไม่มีข้อมูลที่ผู้ใช้ยืนยันรองรับ หรือหน่วย/ปริมาณต่อหน่วยที่ยืนยันแล้วขัดแย้งกันจริง
   ข้อมูลยืนยัน = รายการที่ state confirmed/pack ที่มี q (หน่วยและปริมาณต่อจำนวนซื้อ) */
const dataProf=p=>{const m=new Map();for(const r of p.items||[]){if(!(r.state==="confirmed"||r.state==="pack")||!r.q||!(r.qty>0))continue;
  for(const[d,v]of[["kg",r.q.weight_kg],["l",r.q.volume_l],["pcs",r.q.pieces]])if(v>0){const a=m.get(d)||[];a.push(v/r.qty);m.set(d,a)}}return m};
export function mergeCheck(members){
  const ms=(members||[]).filter(Boolean);if(ms.length<2)return{ok:false,reason:"count"};
  const base=ms.find(p=>p.mapped)||ms[0],diff=ms.filter(p=>p!==base&&!sameSize(p.name,base.name));
  if(!diff.length)return{ok:true,warn:false};
  const pr=ms.map(dataProf);
  if(pr.some(m=>!m.size))return{ok:false,reason:"size"};              // ไม่มีข้อมูลยืนยันรองรับ → คงการป้องกันเดิม
  const dk=m=>[...m.keys()].sort().join("+");
  if(new Set(pr.map(dk)).size>1)return{ok:false,reason:"unit"};       // หน่วยที่ยืนยัน (กก./ลิตร/ชิ้น) ไม่ตรงกัน
  const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
  for(const d of pr[0].keys()){const v=pr.map(m=>mean(m.get(d)));if(Math.max(...v)-Math.min(...v)>0.01*Math.max(...v))return{ok:false,reason:"perpack"}}
  const cs=ms.map(p=>nameCore(p.name));
  if(new Set(cs.map(c=>c.meas)).size>1||new Set(cs.map(c=>c.seq)).size>1)return{ok:false,reason:"size"}; // ต่างกันเฉพาะการเว้นวรรคตัวเลข (เช่น "18" กับ "1 8") เท่านั้นที่ถือเป็นความต่างจาก OCR; ตัวเลขขนาดคนละค่า (18 กับ 24) ยังบล็อก
   // ขนาดมีหน่วยวัด (กก./ก./มล./ล.) ในชื่อต่างกัน
  const a=cs.map(c=>c.text);for(let i=1;i<a.length;i++)if(dice(a[0],a[i])<0.6)return{ok:false,reason:"type"}; // ชนิดสินค้าต่างกัน
  return{ok:true,warn:true};
}
