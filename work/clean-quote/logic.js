// An instant quote: pieces picked in the room x the owner's own prices, shown as a range, never as a promise.
export const IT = { rug: ['السجادة', 120], sofa: ['الكنبة', 260], arm: ['الفوتيه', 130], curt: ['الستارة', 90], lamp: ['النجفة', 150], win: ['الشباك', 70] };
export const seed = () => ({ v: 1, pick: { rug: 1, sofa: 1 }, price: Object.fromEntries(Object.entries(IT).map(([k, v]) => [k, v[1]])), visit: 80, min: 250, off: 10, offFrom: 3, soon: false, view: 'a' });
export function quote(d) {
  const L = Object.entries(d.pick).filter(([, n]) => n > 0).map(([k, n]) => ({ k, n, t: IT[k][0], sum: n * d.price[k] })), n = L.reduce((a, x) => a + x.n, 0);
  if (!n) return { L, n, total: 0 };
  const sub = L.reduce((a, x) => a + x.sum, 0), cut = n >= d.offFrom ? Math.round(sub * d.off / 100) : 0, soon = d.soon ? Math.round((sub - cut) * .2) : 0, raw = sub - cut + soon + d.visit, total = Math.max(raw, d.min);
  return { L, n, sub, cut, soon, total, floor: total > raw, lo: Math.round(total / 10) * 10, hi: Math.round(total * 1.15 / 10) * 10 };
}
export const text = (d) => { const q = quote(d); return `عايز أنضف: ${q.L.map((x) => (x.n > 1 ? x.n + ' ' : '') + x.t).join('، ')}. السعر التقريبي من ${q.lo} لـ ${q.hi} جنيه.`; };
