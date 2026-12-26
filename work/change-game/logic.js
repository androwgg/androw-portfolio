// Giving change. Whole pounds only. No DOM here.
export const NOTES = [200, 100, 50, 20, 10, 5, 1];
export const LEVELS = [{ id: 1, n: 'لحد 20', pay: [5, 10, 20] }, { id: 2, n: 'لحد 100', pay: [20, 50, 100] }, { id: 3, n: 'لحد 200', pay: [100, 200] }];
export const GOODS = ['عيش وجبنة', 'كراسة وقلم', 'لبن وبيض', 'عصير قصب', 'كيس بلح', 'كيلو برتقال', 'علبة ألوان', 'طبق كشري'], WHO = ['عم حسن', 'طنط منى', 'كريم', 'أبلة سارة', 'الحاج فؤاد', 'ليلى'];
export const ROUND = 8;
/** The fewest notes that make n. Largest first is always best with this set of notes. */
export function best(n) { const o = []; for (const v of NOTES) while (n >= v) { o.push(v); n -= v; } return o; }
export const sum = (l) => l.reduce((a, b) => a + b, 0);
const rnd = (d) => { d.r = (d.r * 48271) % 2147483647; return d.r / 2147483647; }, any = (d, l) => l[Math.floor(rnd(d) * l.length)];
export function ask(d) {
  const L = LEVELS.find((x) => x.id === d.level), pay = any(d, L.pay), min = Math.max(1, Math.floor(pay * 0.12)); let price;
  do price = min + Math.floor(rnd(d) * (pay - min)); while (price >= pay || price === d.q?.price);
  d.q = { pay, price, good: any(d, GOODS), who: any(d, WHO) }; d.hand = []; d.res = null;
}
export function start(d, level) { d.level = level ?? d.level; d.i = 0; d.log = []; d.over = false; ask(d); }
export function put(d, v) { if (d.res?.ok || d.over || d.hand.length >= 14) return false; d.hand.push(v); d.res = null; return true; }
/** exact and fewest notes = 3 stars, exact = 2, exact after a mistake = 1 */
export function give(d) {
  const need = d.q.pay - d.q.price, got = sum(d.hand), diff = got - need;
  if (diff) { d.q.miss = (d.q.miss || 0) + 1; return (d.res = { ok: false, diff, need }); }
  const stars = d.q.miss ? 1 : d.hand.length === best(need).length ? 3 : 2;
  d.log.push({ need, stars, miss: d.q.miss || 0 }); return (d.res = { ok: true, stars, need, best: best(need) });
}
export function next(d) { d.i++; if (d.i >= ROUND) { d.over = true; return; } ask(d); }
/** Count up from the price to the money paid, the way a shopkeeper says it. */
export function countUp(price, pay) { const o = []; let x = price; for (const v of best(pay - price).reverse()) { x += v; o.push({ v, x }); } return o; }
export const seed = () => { const d = { v: 1, r: 4211, level: 1 }; start(d); return d; };
