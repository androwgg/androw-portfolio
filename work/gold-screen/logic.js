// Gold shop board: one price is typed, the rest follow from purity. No DOM here.
export const K = [[24, 1], [21, 21 / 24], [18, 18 / 24], [14, 14 / 24]];
export const COIN = 8; // the Egyptian gold pound: 8 g of 21k
export const gram = (d, k) => d.p21 * (k / 21);
export const sell = (d, k) => Math.round(gram(d, k));
/** What the shop pays when it buys back: lower by the spread. */
export const buy = (d, k) => Math.round(gram(d, k) * (1 - d.gap / 100));
export const coin = (d) => ({ sell: Math.round(d.p21 * COIN), buy: Math.round(d.p21 * COIN * (1 - d.gap / 100)) });
export function piece(d) { const g = sell(d, d.k) * d.w, m = d.make * d.w; return { gold: Math.round(g), make: Math.round(m), sum: Math.round(g) + Math.round(m), back: Math.round(buy(d, d.k) * d.w) }; }
/** How far the price must rise before selling back covers what was paid. */
export const even = (d) => { const p = piece(d); return p.back ? (p.sum / p.back - 1) * 100 : 0; };
export function setPrice(d, v) { v = Math.round(v); if (!(v >= 100 && v <= 99999)) return 'اكتب سعر جرام 21 صح'; if (v !== d.p21) { d.hist.push(d.p21); d.hist = d.hist.slice(-11); d.p21 = v; } return null; }
export const change = (d) => { const o = d.hist[d.hist.length - 1]; return o ? { v: d.p21 - o, pc: (d.p21 / o - 1) * 100 } : { v: 0, pc: 0 }; };
export const seed = () => ({ v: 1, p21: 5000, gap: 1.2, hist: [4910, 4935, 4925, 4960, 4985, 4970, 4980], k: 21, w: 10, make: 150, name: 'صاغة المثال' });
