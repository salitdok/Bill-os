// supplier.js v0.8.4.2 — สถิติผู้ขายจากข้อมูลที่มีอยู่ (ฟังก์ชันล้วน ไม่มี DOM/เครือข่าย/AI)
// กฎ: ยอดคิดเป็นสตางค์ (กันเศษทศนิยม) · ยอดผู้ขาย = ผลรวมยอดรายการ (ไม่ใช่ยอดเต็มใบ) · เปรียบเทียบราคา = สินค้าเดียวกัน หน่วยเดียวกัน ช่วงเวลาเดียวกัน ฐาน VAT เดียวกัน ไม่แปลงข้ามหน่วย
import { UNIT_LABEL } from "./price.js?v=0.8.4.2";
export const UNKNOWN = "ไม่ระบุผู้ขาย";
export const DEFAULT_THRESHOLD = 50;
const c = x => Math.round(Number(x || 0) * 100);
const r2 = x => Math.round(x * 100) / 100;
export const BASIS = { paid: "total_paid", pre: "total_before_vat" };
// lines: แถวจาก v_supplier_lines (ผ่านตัวกรองช่วงเวลา/หมวดแล้ว)
export function supplierRows(lines) {
  const m = new Map(); let grand = 0; const receipts = new Set();
  for (const l of lines || []) {
    const k = l.supplier_id || "";
    const a = c(l.amount_paid); grand += a; receipts.add(l.receipt_id);
    let s = m.get(k); if (!s) m.set(k, s = { id: k || null, name: l.supplier_name || UNKNOWN, tax: l.supplier_tax_id || null, cents: 0, receipts: new Set(), items: new Set(), branches: new Set(), last: "" });
    s.cents += a; s.receipts.add(l.receipt_id); s.items.add(l.item_id);
    if (l.branch_code) s.branches.add(l.branch_code);
    if (l.purchase_date && l.purchase_date > s.last) s.last = l.purchase_date;
  }
  const rows = [...m.values()].sort((a, b) => b.cents - a.cents || String(a.name).localeCompare(String(b.name), "th"))
    .map(s => ({ id: s.id, name: s.name, tax: s.tax, total: s.cents / 100, cents: s.cents, receipts: s.receipts.size, items: s.items.size, branches: s.branches.size, last: s.last, share: grand > 0 ? r2(s.cents / grand * 100) : 0 }));
  return { rows, grand: grand / 100, grandCents: grand, receipts: receipts.size, known: rows.filter(r => r.id).length };
}
// การพึ่งพา: เกณฑ์เป็นค่าที่ผู้ใช้ปรับได้ — เป็นข้อมูลประกอบการตัดสินใจ ไม่ใช่การประเมินผู้ขาย
export function dependency(rows, threshold = DEFAULT_THRESHOLD) {
  const t = Number(threshold); const thr = t > 0 && t <= 100 ? t : DEFAULT_THRESHOLD;
  const known = (rows || []).filter(r => r.id); // ไม่นับ "ไม่ระบุผู้ขาย" เป็นผู้ขายรายหนึ่ง
  const base = known.reduce((s, r) => s + r.cents, 0);
  if (!known.length || base <= 0) return { top1: null, top1Pct: 0, top3Pct: 0, over: false, threshold: thr, n: known.length, basis: "known" };
  const pct = x => r2(x / base * 100);
  return { top1: known[0], top1Pct: pct(known[0].cents), top3Pct: pct(known.slice(0, 3).reduce((s, r) => s + r.cents, 0)), over: pct(known[0].cents) >= thr, threshold: thr, n: known.length, basis: "known" };
}
// เปรียบเทียบราคาข้ามผู้ขาย: points จาก v_supplier_price_points (ผ่านตัวกรองช่วงเวลา/หมวดแล้ว) ; basis 'paid' | 'pre'
export function comparePrices(points, basis = "paid") {
  const key = BASIS[basis] || BASIS.paid, g = new Map();
  for (const p of points || []) {
    const q = Number(p.qty_base), t = Number(p[key]);
    if (!(p.unit_code in UNIT_LABEL) || !(q > 0) || !(t > 0) || !p.product_id) continue;
    const k = p.product_id + "|" + p.unit_code; // แยกมิติ ไม่ข้ามหน่วย
    let G = g.get(k); if (!G) g.set(k, G = { product_id: p.product_id, name: p.product_name, unit: p.unit_code, sup: new Map(), amt: 0 });
    const sk = p.supplier_id || "";
    let S = G.sup.get(sk); if (!S) G.sup.set(sk, S = { id: sk || null, name: p.supplier_name || UNKNOWN, qty: 0, cents: 0, n: 0, latest: "" });
    S.qty += q; S.cents += Math.round(t * 100); S.n++; G.amt += Math.round(t * 100);
    const d = p.day_bkk || ""; if (d > S.latest) S.latest = d;
  }
  const out = [];
  for (const G of g.values()) {
    const sup = [...G.sup.values()].map(s => ({ id: s.id, name: s.name, avg: s.cents / 100 / s.qty, qty: s.qty, total: s.cents / 100, n: s.n, latest: s.latest })).sort((a, b) => a.avg - b.avg);
    const known = sup.filter(s => s.id);
    const comparable = known.length >= 2; // ต้องรู้ผู้ขายอย่างน้อย 2 ราย
    const lo = known[0] ? known[0].avg : null;
    out.push({ product_id: G.product_id, name: G.name, unit: G.unit, total: G.amt / 100, comparable, cheapest: comparable ? known[0].id : null,
      suppliers: sup.map(s => ({ ...s, diffPct: comparable && s.id && lo > 0 ? r2((s.avg - lo) / lo * 100) : null })),
      spreadPct: comparable && lo > 0 ? r2((known[known.length - 1].avg - lo) / lo * 100) : null });
  }
  return out.sort((a, b) => (b.comparable - a.comparable) || b.total - a.total || String(a.name).localeCompare(String(b.name), "th"));
}
// ความครอบคลุม 3 ระดับ: ยอดจัดซื้อทั้งหมด > มีราคาต่อหน่วย (ผูกสินค้า+ยืนยันปริมาณ) > เทียบข้ามผู้ขายได้
export function coverageTiers(grandCents, comparisons) {
  const priced = (comparisons || []).reduce((s, x) => s + Math.round(x.total * 100), 0);
  const comp = (comparisons || []).filter(x => x.comparable).reduce((s, x) => s + Math.round(x.total * 100), 0);
  const pct = v => grandCents > 0 ? r2(v / grandCents * 100) : 0;
  return { total: grandCents / 100, priced: priced / 100, pricedPct: pct(priced), comparable: comp / 100, comparablePct: pct(comp) };
}
// แนวโน้มยอดรายเดือนของผู้ขายหนึ่งราย (เดือนจาก purchase_date ซึ่งเป็นเวลาไทยจาก view)
export function monthlySpend(lines, sid) {
  const m = new Map();
  for (const l of lines || []) { if ((l.supplier_id || "") !== (sid || "") || !l.purchase_date) continue; const k = l.purchase_date.slice(0, 7); m.set(k, (m.get(k) || 0) + c(l.amount_paid)); }
  return [...m.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([month, cents]) => ({ month, total: cents / 100 }));
}
