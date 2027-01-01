// One road, stops in order. A seat is free or taken per leg, so it can be sold twice in one trip. No DOM here.
export const STOPS = [['أبو قرقاص', 0], ['سمالوط', 45], ['بني مزار', 70], ['مغاغة', 85], ['الفشن', 105], ['بني سويف', 145], ['القاهرة', 265]];
export const km = (a, b) => STOPS[b][1] - STOPS[a][1];
export const load = (r, leg) => r.seats.filter((x) => x.a <= leg && x.b > leg).reduce((s, x) => s + x.n, 0);
export const free = (r, a, b) => { let m = r.cap; for (let i = a; i < b; i++) m = Math.min(m, r.cap - load(r, i)); return m; };
/** Fuel and tolls only, shared between everyone the car can hold, driver included. */
export const share = (r, a, b) => Math.max(5, Math.round(km(a, b) * r.perKm / (r.cap + 1) / 5) * 5);
export const find = (d, a, b, n, girls) => d.rides.filter((r) => r.a <= a && r.b >= b && free(r, a, b) >= n && (!girls || r.girls)).sort((x, y) => x.at - y.at);
export function book(d, id, a, b, n) {
  const r = d.rides.find((x) => x.id === id); if (!(a < b) || r.a > a || r.b < b) return { er: 'العربية مش ماشية في السكة دي' }; if (r.seats.some((x) => x.me)) return { er: 'إنت حاجز في العربية دي' };
  if (!(Number.isInteger(n) && n > 0) || free(r, a, b) < n) return { er: 'الكراسي خلصت في جزء من السكة' };
  r.seats.push({ n, a, b, who: 'إنت', me: true }); return { sum: share(r, a, b) * n };
}
export function cancel(d, id) { const r = d.rides.find((x) => x.id === id), k = r.seats.length; r.seats = r.seats.filter((x) => !x.me); return k !== r.seats.length; }
/** Minutes after leaving, at 80 km an hour. */
export const pass = (r, i) => r.at + Math.round(km(r.a, i) / 80 * 60);
export const seed = () => ({ v: 1, rides: [
  { id: 1, who: 'م. جرجس', car: 'هيونداي فضي', at: 390, a: 0, b: 6, cap: 3, perKm: 2.4, girls: false, seats: [{ who: 'سامح', n: 1, a: 0, b: 6 }, { who: 'رامي', n: 1, a: 0, b: 3 }] },
  { id: 2, who: 'د. منال', car: 'نيسان أبيض', at: 420, a: 0, b: 5, cap: 3, perKm: 2.2, girls: true, seats: [{ who: 'هبة', n: 1, a: 0, b: 5 }] },
  { id: 3, who: 'أ. محمود', car: 'كيا كحلي', at: 495, a: 1, b: 6, cap: 4, perKm: 2.6, girls: false, seats: [{ who: 'علي', n: 2, a: 1, b: 5 }, { who: 'يوسف', n: 1, a: 5, b: 6 }] },
  { id: 4, who: 'م. إيناس', car: 'تويوتا أحمر', at: 840, a: 0, b: 6, cap: 4, perKm: 2.5, girls: true, seats: [{ who: 'ندى', n: 1, a: 2, b: 6 }] },
  { id: 5, who: 'أ. شادي', car: 'شيفروليه أسود', at: 960, a: 0, b: 3, cap: 3, perKm: 2.3, girls: false, seats: [] }] });
