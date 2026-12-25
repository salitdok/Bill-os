// Purchase-volume model builder: pure functions (no DOM / network) so they can be unit-tested.
import {parseQty,groupOf,cleanName,GROUPS} from "./qty.js?v=0.8.4.4";
export const cents=x=>Math.round(Number(x||0)*100);
const r3=x=>Math.round(x*1000)/1000;
export const normKey=s=>cleanName(s).toLowerCase().replace(/\s+/g," ").trim();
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
 // one record per item_id (lines are summed; duplicated lines were already removed upstream by item_id|split_id)
 const L=new Map();
 for(const l of lines){let x=L.get(l.item_id);if(!x){x={item_id:l.item_id,receipt_id:l.receipt_id,date:String(l.purchase_date).slice(0,10),amountC:0,split:false};L.set(l.item_id,x)}x.amountC+=cents(l.amount_paid);if(l.split_id)x.split=true}
 const recs=[];
 for(const x of L.values()){
  const it=im.get(x.item_id)||{},name=it.raw_name||"(ไม่พบชื่อสินค้า)",key=normKey(name),ov=om.get(x.item_id),al=am.get(key),pr=al?pm.get(al.product_id):null,r=rm.get(x.receipt_id)||{};
  const rec={item_id:x.item_id,receipt_id:x.receipt_id,date:x.date,amountC:x.amountC,name,qty:it.qty==null?null:Number(it.qty),seller:(r.merchant_id&&mname(r.merchant_id))||r.seller_name_raw||"",receipt_no:r.receipt_no||"",split:x.split,
   q:null,state:"pending",basis:"",reason:"",suggest:null,auto:null,overlay:ov||null,
   product:pr?{key:"p:"+pr.id,name:pr.name,group:pr.ingredient_group||groupOf(pr.name),mapped:true,id:pr.id}:{key:"n:"+key,name:cleanName(name)||name,group:groupOf(cleanName(name)||name),mapped:false,id:null},alias:al||null};
  const ptxt=name+(it.size_text?" "+it.size_text:"");
  const p=x.split?{status:"pending",reason:"รายการถูกแบ่งหลายหมวด ระบบไม่แบ่งปริมาณให้"}:parseQty(ptxt,it.qty,al?.qty_mode||null);
  rec.auto=p;
  if(ov){if(ov.status==="excluded"){rec.state="excluded";rec.basis=ov.note||"ผู้ใช้ระบุว่าไม่นับ"}
   else{rec.state="confirmed";rec.q={weight_kg:ov.weight_kg==null?null:Number(ov.weight_kg),volume_l:ov.volume_l==null?null:Number(ov.volume_l),pieces:ov.pieces==null?null:Number(ov.pieces),piece_label:ov.piece_label};rec.basis=ov.basis||""}}
  else if(p.status==="auto"){rec.state="auto";rec.q={weight_kg:p.weight_kg,volume_l:p.volume_l,pieces:p.pieces,piece_label:p.piece_label};rec.basis=p.basis}
  else{rec.reason=p.reason;if(!x.split)rec.suggest=packSuggest(al,um,it.qty)}
  recs.push(rec)}
 const P=new Map();
 for(const r of recs){let p=P.get(r.product.key);if(!p){p={...r.product,items:[],amountC:0,knownC:0,weight:0,volume:0,pieces:{},wC:0,vC:0,pcC:{},receipts:new Set(),counts:{auto:0,confirmed:0,pending:0,excluded:0}};P.set(r.product.key,p)}
  p.items.push(r);p.amountC+=r.amountC;p.receipts.add(r.receipt_id);p.counts[r.state]++;
  if(has(r.q)&&(r.state==="auto"||r.state==="confirmed")){p.knownC+=r.amountC;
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
  auto:0,confirmed:0,pending:0,excluded:0};
 recs.forEach(r=>T[r.state]++);prods.forEach(p=>Object.entries(p.pieces).forEach(([k,v])=>T.pieces[k]=(T.pieces[k]||0)+v));
 T.nKnown=T.auto+T.confirmed;
 return{items:recs,products:prods,groups,totals:T}}
