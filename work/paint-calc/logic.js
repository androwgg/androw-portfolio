// How much paint a room really needs: walls minus openings, coats, waste, then whole cans. No DOM here.
export const KIND = { plast: ['بلاستيك', 11, 78], semi: ['نص لامع', 12, 105], jotun: ['قابل للغسيل', 13, 145] }; // name, m2 per litre per coat, pounds per litre
export const CANS = [9, 3, 1], COL = [['#c9d8c5', 'أخضر هادي'], ['#e9d3b4', 'رملي'], ['#bcd3df', 'سماوي'], ['#e6b9a6', 'مشمشي'], ['#f1ece0', 'أوف وايت'], ['#7f9aa3', 'بترولي فاتح']];
export const area = (d) => { const gross = 2 * (d.w + d.l) * d.h, open = Math.min(gross, d.doors * 1.9 + d.wins * 1.7); return { gross, open, ceil: d.ceil ? d.w * d.l : 0, net: gross - open + (d.ceil ? d.w * d.l : 0) }; };
export const litres = (d) => area(d).net * d.coats / KIND[d.k][1] * 1.1;
/** Cheapest mix of cans that covers the need: a bigger can is cheaper per litre. */
export function cans(need, per) { const price = (s) => s * per * (s === 9 ? 1 : s === 3 ? 1.08 : 1.2); let best = null; for (let a = 0; a <= Math.ceil(need / 9); a++) for (let b = 0; b <= 3; b++) { const rest = Math.max(0, need - a * 9 - b * 3), c = Math.ceil(rest - 1e-9); if (c > 3) continue; const cost = a * price(9) + b * price(3) + c * price(1); if (!best || cost < best.cost - 1e-6) best = { n: [a, b, c], cost, l: a * 9 + b * 3 + c }; } return best; }
export function plan(d) { const need = litres(d), c = cans(need, KIND[d.k][2]); return { need, ...c, cost: Math.round(c.cost), prime: d.fresh ? Math.ceil(area(d).net / 10) : 0, days: Math.max(1, Math.ceil(area(d).net * d.coats / 90)) }; }
export const seed = () => ({ v: 1, w: 4, l: 5, h: 2.8, doors: 1, wins: 1, coats: 2, k: 'plast', ceil: false, fresh: false, c: 0 });
