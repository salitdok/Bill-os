// price.js v0.8.4.4 — คำนวณราคาจาก v_price_points (ฟังก์ชันล้วน ไม่มี DOM/เครือข่าย)
// กฎ: ไม่แปลงข้ามมิติ (kg/l/pcs) · เฉลี่ยถ่วงน้ำหนัก = Σเงิน ÷ Σปริมาณ · เดือนตามเวลาไทย (month_bkk จาก view) · ราคาที่จ่ายจริง ≠ ราคาก่อน VAT (ไม่ใช่ต้นทุนบัญชีเสมอไป)
export const BASES = { paid: ["unit_price_paid", "total_paid"], pre: ["unit_price_before_vat", "total_before_vat"] };
const n = x => (x == null || x === "" ? NaN : Number(x));
const r2 = x => Math.round(x * 100) / 100, r4 = x => Math.round(x * 1e6) / 1e6; // เก็บ 6 ตำแหน่ง ปัดเป็น 2 ตำแหน่งเฉพาะตอนแสดง (กันปัดซ้ำสองชั้น)
export const prevMonth = m => { const [y, k] = m.split("-").map(Number); return k === 1 ? `${y - 1}-12` : `${y}-${String(k - 1).padStart(2, "0")}`; };
// v0.8.4.3: เหตุผลที่รายการซึ่งมีปริมาณหลายชนิดยังไม่เข้าประวัติราคา (รหัสมาจาก RPC price_history_unresolved) — ระบบไม่เดาหน่วยหลักให้
export const UNRES_REASON = {
  mode_conflict: "ชื่อสินค้านี้ตั้งประเภทการซื้อขัดกัน (หน่วยหลักต่างกัน) ระบบไม่เลือกให้ — เลือก “หน่วยที่ใช้วิเคราะห์ราคา” ที่ จัดกลุ่ม / ตั้งชื่อสินค้า",
  mode_unit_unknown: "ตั้งเป็น Fixed Pack แต่ยังไม่ระบุหน่วยของขนาดบรรจุ — เลือก “หน่วยที่ใช้วิเคราะห์ราคา” ที่ จัดกลุ่ม / ตั้งชื่อสินค้า",
  mode_quantity_missing: "ประเภทการซื้อกำหนดหน่วยหลักไว้ แต่รายการนี้ไม่มีค่าปริมาณหน่วยนั้น — กด แก้ แล้วใส่ค่าหน่วยนั้น (ไม่ต้องลบค่าอื่น)",
  no_primary_unit: "มีปริมาณหลายชนิด แต่ยังระบุหน่วยหลักไม่ได้ — เลือก “หน่วยที่ใช้วิเคราะห์ราคา” ที่ จัดกลุ่ม / ตั้งชื่อสินค้า (ระบบไม่เดาหน่วยให้)",
  price_unit_quantity_missing: "สินค้านี้ตั้งหน่วยวิเคราะห์ราคาไว้ แต่รายการนี้ไม่มีปริมาณของหน่วยนั้น — กด แก้ เพื่อใส่ปริมาณหน่วยนั้น หรือเปลี่ยนหน่วยที่ จัดกลุ่ม / ตั้งชื่อสินค้า (ระบบไม่สลับหน่วยให้เอง)",
  no_standard_unit: "ยังไม่มีหน่วยมาตรฐานของหน่วยหลักใน Workspace นี้"
};
export const unresText = code => UNRES_REASON[code] || "ระบุหน่วยหลักไม่ได้ จึงยังไม่เข้าประวัติราคา";
export const UNIT_LABEL = { kg: "กก.", l: "ลิตร", pcs: "ชิ้น" };
export function validPoints(points) {
  return (points || []).filter(p => p && p.unit_code in UNIT_LABEL && n(p.qty_base) > 0 && n(p.total_paid) > 0 && p.month_bkk);
}
// basis: 'paid' | 'pre' ; คืน {product_id,name,dims:{kg:{...}}} เรียงตามชื่อ
export function buildPriceModel(points, basis = "paid") {
  const [upKey, totKey] = BASES[basis] || BASES.paid, byP = new Map();
  for (const p of validPoints(points)) {
    const tot = n(p[totKey]); if (!(tot > 0)) continue;
    const q = n(p.qty_base), fx = p.price_fix === true && n(p[upKey]) > 0, unit = fx ? n(p[upKey]) : tot / q, pv = fx ? unit * q : tot; // price_fix: ใช้ราคา/หน่วยที่ใบเสร็จพิมพ์ แต่ปริมาณและยอดเงินยังเป็นค่าเดิม
    let P = byP.get(p.product_id); if (!P) byP.set(p.product_id, P = { product_id: p.product_id, name: p.product_name, dims: {} });
    const D = P.dims[p.unit_code] || (P.dims[p.unit_code] = { unit: p.unit_code, rows: [], months: new Map(), qty: 0, amt: 0, pamt: 0 });
    D.rows.push({ id: p.id, day: p.day_bkk, month: p.month_bkk, at: p.purchased_at, seller: p.seller_name || "", receipt_id: p.receipt_id, receipt_no: p.receipt_no, item_id: p.receipt_item_id, qty: q, total: tot, unit_price: unit, pv, tax: p.input_tax_status || "unknown", paid_total: n(p.total_paid), pre_total: n(p.total_before_vat) });
    D.qty += q; D.amt += tot; D.pamt += pv;
    const M = D.months.get(p.month_bkk) || { month: p.month_bkk, qty: 0, amt: 0, pamt: 0, n: 0 }; M.qty += q; M.amt += tot; M.pamt += pv; M.n++; D.months.set(p.month_bkk, M);
  }
  const out = [];
  for (const P of byP.values()) {
    for (const D of Object.values(P.dims)) {
      D.rows.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : a.id < b.id ? 1 : -1)); // ใหม่ → เก่า
      D.latest = D.rows[0];
      const lo = D.rows.reduce((m, x) => (x.unit_price < m.unit_price ? x : m)), hi = D.rows.reduce((m, x) => (x.unit_price > m.unit_price ? x : m));
      D.min = lo; D.max = hi;
      D.avg_all = r4(D.pamt / D.qty);
      D.monthly = [...D.months.values()].sort((a, b) => (a.month < b.month ? -1 : 1)).map(m => ({ month: m.month, avg: r4(m.pamt / m.qty), qty: r4(m.qty), amt: r2(m.amt), n: m.n }));
      D.mom = D.monthly.map((m, i) => { const pm = D.monthly.find(x => x.month === prevMonth(m.month)); // เทียบเฉพาะ "เดือนก่อนหน้าติดกัน" ที่มีข้อมูลจริง
        return { month: m.month, pct: pm ? r2((m.avg - pm.avg) / pm.avg * 100) : null }; });
      delete D.months;
    }
    out.push(P);
  }
  return out.sort((a, b) => String(a.name).localeCompare(String(b.name), "th"));
}
// ผูกสินค้าครอบคลุมกี่ % ของมูลค่าวัตถุดิบ (ใช้กับเป้า 80%) — items: [{amount, linked:boolean}]
export function coverage(items) {
  let all = 0, ok = 0; for (const i of items || []) { const a = Math.max(0, n(i.amount) || 0); all += a; if (i.linked) ok += a; }
  return { total: r2(all), linked: r2(ok), pct: all > 0 ? r2(ok / all * 100) : 0 };
}
// เสนอ "อาจเป็นสินค้าเดียวกัน" (ไม่รวมอัตโนมัติ) : ชื่อ normalize แล้วโทเคนของชื่อที่สั้นกว่าอยู่ในชื่ออีกฝั่ง >= 0.6
export function similar(name, products, norm, min = 0.6) {
  const tok = s => new Set(norm(s).split(/[\s\/,()\-]+/).filter(t => t.length > 1 && !/^\d+(\.\d+)?$/.test(t)));
  const a = tok(name); if (!a.size) return [];
  return (products || []).map(p => { const b = tok(p.name); let c = 0; for (const t of a) if (b.has(t)) c++; return { p, s: c / Math.max(Math.min(a.size, b.size), 1) }; })
    .filter(x => x.s >= min && norm(x.p.name) !== norm(name)).sort((x, y) => y.s - x.s).slice(0, 3).map(x => x.p);
}

/* v0.9.20 ราคาต่อหน่วยที่ใบเสร็จพิมพ์ไว้ — แก้เฉพาะ "การปัดเศษของราคา" โดยไม่แตะปริมาณ/ยอดเงินที่บันทึกหรือผู้ใช้ยืนยัน
   (ปริมาณ qty_base และยอด total_* คงเดิมทุกค่า จึงตรงกับหน้าสรุป) ใช้เมื่อครบทุกข้อ:
   1) ปริมาณที่บันทึกเป็น confirmed และหน่วยตรงกับมิติของปริมาณ (kg↔น้ำหนัก, l↔ปริมาตร, pcs↔ชิ้น) และเท่ากับ qty_base ของ view
   2) ปริมาณในใบเสร็จต่างจากที่บันทึกเพียงการปัดเศษ (ไม่เกิน 0.0051 และไม่เกิน 0.5%) — ถ้าต่างมากกว่านั้น (แพ็ค/เปลี่ยนหน่วย/ผู้ใช้แก้) ไม่ใช้
   3) ใบเสร็จคำนวณลงตัวเอง: ราคา×จำนวน = ยอดบรรทัด = ยอดสุทธิ = ยอดจ่าย (±1 สตางค์) และไม่มีส่วนลดบรรทัด/ส่วนลดท้ายบิล
   เงื่อนไขไม่ครบ → คืนจุดเดิมทุกประการ (ไม่ซ่อนการเปลี่ยนราคาจริง) */
export function refinePoint(p, it, ov) {
  if (!it || !ov || ov.status !== "confirmed") return p;
  const up = n(it.unit_price), q = n(it.qty), L = n(it.line_total), qb = n(p.qty_base), tp = n(p.total_paid), ok = x => Number.isFinite(x) && x > 0;
  if (![up, q, L, qb, tp].every(ok)) return p;
  const mv = p.unit_code === "kg" ? n(ov.weight_kg) : p.unit_code === "l" ? n(ov.volume_l) : p.unit_code === "pcs" ? n(ov.pieces) : NaN;
  if (!ok(mv) || Math.abs(mv - qb) > 0.0006) return p; // หน่วย/มิติของปริมาณที่ยืนยันต้องตรงกับ qty_base ที่ใช้คำนวณ
  const e = 0.0101;
  if (Math.abs(up * q - L) > e || !ok(n(it.net_amount)) || Math.abs(n(it.net_amount) - L) > e || Math.abs(tp - L) > e) return p;
  if (Math.abs(n(it.line_discount) || 0) > 0.005 || Math.abs(n(it.allocated_bill_discount) || 0) > 0.005) return p;
  const d = Math.abs(q - qb); if (d > 0.0051 || d / qb > 0.005) return p;
  const pre = n(p.total_before_vat) > 0 ? up * n(p.total_before_vat) / tp : p.unit_price_before_vat;
  return { ...p, price_fix: true, unit_price_paid: up, unit_price_before_vat: pre };
}
