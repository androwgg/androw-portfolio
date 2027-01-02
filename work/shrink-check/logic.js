// Price per 100 units tells the truth when the pack gets smaller.
export const per = (p) => p.w > 0 ? p.price / p.w * 100 : 0;
export function compare(a, b) {
  const x = per(a), y = per(b); if (!x || !y) return null;
  return { a: x, b: y, rise: (y / x - 1) * 100, tag: (b.price / a.price - 1) * 100, less: (1 - b.w / a.w) * 100, fair: x * b.w / 100 };
}
/** cheapest per unit first */
export const rank = (l) => l.filter((x) => per(x)).map((x) => ({ ...x, per: per(x) })).sort((p, q) => p.per - q.per);
export const ITEMS = [{ id: 'chips', t: 'كيس شيبسي', u: 'جم', c: '#e8402a', a: { w: 80, price: 15 }, b: { w: 62, price: 15 } }, { id: 'soap', t: 'مسحوق غسيل', u: 'جم', c: '#1f62d0', a: { w: 2500, price: 180 }, b: { w: 2250, price: 195 } }, { id: 'juice', t: 'علبة عصير', u: 'مل', c: '#f08a00', a: { w: 1000, price: 42 }, b: { w: 850, price: 42 } }];
export const SHELF = [{ id: 's', t: 'الصغير', w: 250, price: 38 }, { id: 'm', t: 'الوسط', w: 500, price: 69 }, { id: 'l', t: 'العرض الكبير', w: 900, price: 131 }];
export const seed = () => ({ v: 1, id: 'chips', items: structuredClone(ITEMS), shelf: structuredClone(SHELF) });
