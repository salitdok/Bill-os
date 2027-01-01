// Bill OS purchase-quantity reader (deterministic rules, no AI). Pure functions, no DOM/network.
// Result: {status:"auto"|"pending", weight_kg, volume_l, pieces, piece_label, capacity_ml, basis, reason}
const pend=(r,x={})=>({status:"pending",weight_kg:null,volume_l:null,pieces:null,piece_label:null,capacity_ml:null,basis:"",reason:r,...x});
const GRAM=/^(ก|กรัม|g)$/i,KG=/^(กก|กิโลกรัม|kg)$/i;
const CONTAINER=/ชาม|ถ้วย|แก้ว|จาน|กล่อง|ถาด|ฝา|ภาชนะ|ถุง|หลอด/;
const LABEL=[[/ชาม|ถ้วย|แก้ว|จาน|ถุง|ฝา|ถาด|กล่อง|ภาชนะ/,"ใบ"],[/ไข่/,"ฟอง"],[/ขวด/,"ขวด"],[/กระดาษ|ใบเมี่ยง|แผ่น/,"แผ่น"]];
const lab=n=>(LABEL.find(([r])=>r.test(n))||[0,"ชิ้น"])[1];
const num=x=>Number(x);
export function parseQty(name,qty,mode){
 const q=Number(qty);let s=String(name||"").normalize("NFKC").replace(/[×✕✖]/g,"x").replace(/\*(?=\s*\d)/g,"x").replace(/,/g,"");
 if(!(q>0))return pend("จำนวนซื้อไม่ถูกต้อง");
 // ประเภทการซื้อที่ผู้ใช้กำหนดไว้กับชื่อสินค้า (จำไว้ใน product_aliases.qty_mode) ชนะการเดาจากชื่อ
 if(mode==="variable_weight")return{status:"auto",weight_kg:round3(q),volume_l:null,pieces:null,piece_label:null,capacity_ml:null,basis:`น้ำหนักจริงตามใบเสร็จ ${round3(q)} กก. (ไม่คูณขนาดในชื่อ)`,reason:""};
 if(mode==="count"){if(!Number.isInteger(q))return pend(`ประเภทนับชิ้น แต่จำนวนซื้อ ${q} เป็นทศนิยม ตรวจจากใบเสร็จ`);const lb=lab(String(name||""));return{status:"auto",weight_kg:null,volume_l:null,pieces:q,piece_label:lb,capacity_ml:null,basis:`นับจำนวนจริง ${q} ${lb} (ไม่คูณขนาดในชื่อ)`,reason:""}}
 const perKg=/กก\.?\s*ละ(?:\s*1\s*กก\.?)?/,weighed=perKg.test(s);s=s.replace(perKg," ");
 s=s.replace(/\d+\s*[-–]\s*\d+\s*ตัว\s*\/\s*กก\.?/g," ")           // ขนาดกุ้ง 41-45 ตัว/กก. ไม่ใช่ปริมาณ
  .replace(/\d+(?:\.\d+)?\s*%/g," ")                                  // 10% 100%
  .replace(/\d+(?:\.\d+)?\s*x\s*\d+(?:\.\d+)?\s*(?:ซม|cm|มม|mm|นิ้ว)\.?/gi," ") // 5x7ซม
  .replace(/\d+(?:\.\d+)?\s*(?:ซม|cm|มม|mm)\.?(?![ก-๙])/gi," ");   // 22CM
 const WT=/(\d+(?:\.\d+)?)\s*(กิโลกรัม|กรัม|กก|kg|ก|g)\.?(?![ก-๙a-wyz])/i;
 const hasW=WT.test(s);
 if(weighed){ // สินค้าชั่งน้ำหนัก: qty = น้ำหนักจริง (ห้ามคูณขนาดในชื่อซ้ำ)
  if(hasW)return pend("ขัดแย้ง: ระบุราคา/กก. แต่มีขนาดบรรจุในชื่อ ตรวจจากใบเสร็จ");
  return{status:"auto",weight_kg:round3(q),volume_l:null,pieces:null,piece_label:null,capacity_ml:null,basis:`ชั่งน้ำหนัก (กก.ละ) qty ${q} กก.`,reason:""}}
 if(/\d+\s*ผ(?![ก-๙])/.test(s))return pend("ระบุเป็นจำนวนแผ่น (ผ) ยังไม่รองรับ ตรวจสอบเอง");
 if(/\d+\s*m\d+/i.test(s))return pend("รูปแบบขนาดซ้อนกัน ตรวจจากใบเสร็จ");
 if(/\d+\s*[-–]\s*\d+/.test(s))return pend("ตัวเลขเป็นช่วงและไม่มีหน่วยชัดเจน");
 const out={status:"auto",weight_kg:null,volume_l:null,pieces:null,piece_label:null,capacity_ml:null,basis:"",reason:""},parts=[];
 let rest=s;const w=rest.match(WT);
 if(w){const unit=w[2];let kg=num(w[1])*(KG.test(unit)?1:.001);rest=rest.replace(w[0]," ");
  let mult=1;const m=rest.match(/^\s*x\s*(\d+)/i)||s.slice(s.indexOf(w[0])+w[0].length).match(/^\s*x\s*(\d+)/i);
  const mm=s.slice(s.indexOf(w[0])+w[0].length).match(/^\s*x\s*(\d+)/i);if(mm)mult=num(mm[1]);
  if(!Number.isInteger(q))return pend(`ขัดแย้ง: จำนวนซื้อ ${q} เป็นทศนิยม แต่ชื่อมีขนาดบรรจุ ${w[0].trim()} (อาจเป็นน้ำหนักที่ชั่งจริง) ตรวจจากใบเสร็จ`);
  out.weight_kg=round3(kg*mult*q);parts.push(`${w[0].trim()}${mult>1?" × "+mult:""} × ${q}`);
  rest=s.replace(w[0]+(mm?mm[0]:""),mm?" ":w[0]);}
 const pc=rest.match(/(\d+)\s*(ชิ้น|ฟอง|ใบ|แผ่น|อัน)/);
 if(pc){if(!Number.isInteger(q))return pend("จำนวนซื้อเป็นทศนิยม ตรวจสอบเอง");out.pieces=num(pc[1])*q;out.piece_label=pc[2];parts.push(`${pc[0]} × ${q}`)}
 else if(!w){
  const vol=rest.match(/(\d+(?:\.\d+)?)\s*(ลิตร|ล\.|ซีซี|cc|มล|ml|l)\.?(?![ก-๙])/i);
  const cnt=rest.match(/(?:^|[^\d.])1\s*x\s*(\d+)(?!\d)/i);
  if(vol&&CONTAINER.test(s)&&!/น้ำ|นม|น้ำมัน|ซอส|เครื่องดื่ม/.test(s)){out.capacity_ml=(/ลิตร|ล\.|\bl\b/i.test(vol[2])?1000:1)*num(vol[1]); if(!cnt)return pend("ระบุเฉพาะความจุภาชนะ ไม่ใช่ปริมาณซื้อ",{capacity_ml:out.capacity_ml})}
  else if(vol){if(!Number.isInteger(q))return pend("จำนวนซื้อเป็นทศนิยม ตรวจสอบเอง");const l=num(vol[1])*(/ลิตร|ล\.|\bl\b/i.test(vol[2])?1:.001);const m2=rest.slice(rest.indexOf(vol[0])+vol[0].length).match(/^\s*x\s*(\d+)/i);out.volume_l=round3(l*(m2?num(m2[1]):1)*q);parts.push(`${vol[0].trim()}${m2?" × "+m2[1]:""} × ${q}`)}
  if(cnt&&out.volume_l==null){if(!Number.isInteger(q))return pend("จำนวนซื้อเป็นทศนิยม ตรวจสอบเอง");out.pieces=num(cnt[1])*q;out.piece_label=lab(s);parts.push(`1x${cnt[1]} × ${q}`)}
  else if(!vol&&/\d+\s*x\s*\d+/i.test(rest))return pend("มีรูปแบบ ขนาด×จำนวน แต่ไม่มีหน่วย ห้ามเดา")}
 if(out.weight_kg==null&&out.volume_l==null&&out.pieces==null)return pend(out.capacity_ml!=null?"ระบุเฉพาะความจุภาชนะ":"ไม่พบขนาดบรรจุในชื่อสินค้า",{capacity_ml:out.capacity_ml});
 out.basis=parts.join(" · ");return out}
const round3=x=>Math.round(x*1000)/1000;
/* Ingredient group suggestion (keyword rules; the user's confirmed mapping always wins). Processed food is never merged with fresh meat. */
const PROCESSED=/นักเก็ต|แฟรงค์|ไส้กรอก|ปอเปี๊ยะ|ป๊อป|ซอส|ผงปรุง|ปูอัด|ลูกชิ้น|เบคอน|แฮม|ทอด|ชุบ|หมักซอส|สามเกลอ|เนยกระเทียม|เนื้อออก|ก้ามปู|ทะเพง|ติดตู้/;
export const QTY_MODES=[["","ให้ระบบอ่านจากชื่อ (เดิม)"],["fixed_pack","แพ็คขนาดคงที่: จำนวนซื้อ × ขนาดบรรจุ"],["variable_weight","ชั่งน้ำหนักจริง: จำนวนซื้อ = น้ำหนักจริง (กก.)"],["count","นับชิ้นจริง: จำนวนซื้อ = จำนวนชิ้นจริง"]];
export const GROUPS=["หมู","ไก่","เนื้อวัว","เป็ด","กุ้ง","ปลา","อาหารทะเล","ผัก","ข้าวสาร","ไข่","อาหารแปรรูป","อื่น ๆ"];
export function groupOf(name){const s=String(name||"");if(PROCESSED.test(s))return"อาหารแปรรูป";
 for(const[r,g]of[[/ข้าวหอม|ข้าวสาร|ข้าวเหนียว|ข้าวกล้อง/,"ข้าวสาร"],[/ไข่/,"ไข่"],[/หมู/,"หมู"],[/ไก่/,"ไก่"],[/เนื้อวัว|เนื้อโค|วากิว|บีฟ|ริบอาย|สันใน|สันนอกวัว/,"เนื้อวัว"],[/เป็ด/,"เป็ด"],[/กุ้ง/,"กุ้ง"],[/ปลา|แซลมอน|ทูน่า|ดอลลี่/,"ปลา"],[/หมึก|หอย|ปู(?!อัด)|ปลาหมึก|แมลงภู่|กั้ง/,"อาหารทะเล"],[/แครอท|ผัก|กะหล่ำ|ต้นหอม|หอมแดง|หอมใหญ่|หอมหัว|กระเทียม|มะเขือ|แตงกวา|คะน้า|พริก|มะนาว|ฟักทอง/,"ผัก"],[/ไข่/,"ไข่"]])if(r.test(s))return g;return"อื่น ๆ"}
/* Deterministic cosmetic cleaning only (prefix "สด_", per-kg wording). Different names are never merged without user-confirmed mapping. */
export const cleanName=n=>String(n||"").replace(/^สด_/,"").replace(/กก\.?\s*ละ(\s*1\s*กก\.?)?/g," ").replace(/\s+/g," ").trim();
