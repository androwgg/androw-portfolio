// Five-a-side booking rules. No DOM here. Hours run 16 to 25, where 24 is midnight.
export const HOURS = [16, 17, 18, 19, 20, 21, 22, 23, 24, 25], DAYS = 7, SIDE = 5, FULL = SIDE * 2, HOLD = 6;
export const SPOT = ['حارس', 'دفاع', 'وسط يمين', 'وسط شمال', 'هجوم'];
export const rate = (hr) => hr >= 20 ? 450 : 320; // lights and rush hours cost more
export const at = (d, day, hr) => d.games.find((g) => g.day === day && g.hr === hr);
/** What each player owes. Split over the full ten, rounded up to 5. */
export const share = (g) => Math.ceil(g.price / FULL / 5) * 5;
export const paid = (g) => g.p.filter((x) => x.paid).length * share(g);
export const missing = (g) => FULL - g.p.length;
export function book(d, day, hr, name) { if (day < 0 || day >= DAYS || !HOURS.includes(hr)) return { er: 'الميعاد مش موجود' }; if (day === 0 && hr <= d.now) return { er: 'الساعة دي عدّت' }; if (at(d, day, hr)) return { er: 'الساعة دي محجوزة' }; const g = { id: ++d.no, day, hr, by: name, me: true, open: false, price: rate(hr), p: [{ n: name, s: 0, paid: true, me: true }] }; d.games.push(g); return { g }; }
/** Joins at a free spot. Spots 0 to 4 are the first side, 5 to 9 the second. */
export function join(g, n, s, me = false) { if (g.p.length >= FULL) return 'الماتش اكتمل'; if (me && g.p.some((x) => x.me)) return 'إنت في الماتش ده'; if (!(s >= 0 && s < FULL) || g.p.some((x) => x.s === s)) return 'المكان ده اتاخد'; g.p.push({ n, s, paid: false, me }); return null; }
export function leave(d, g) { const i = g.p.findIndex((x) => x.me); if (i < 0) return { er: 'إنت مش في الماتش' }; if (g.me) return { er: 'إنت صاحب الحجز، الغيه بدل ما تخرج' }; const [x] = g.p.splice(i, 1); return { back: x.paid ? share(g) : 0 }; }
const until = (d, g) => g.day * 24 + g.hr - d.now;
/** Free to cancel until six hours before kick-off. After that the owner keeps a quarter. */
export function cancel(d, g) { const h = until(d, g), got = paid(g), keep = h >= HOLD ? 0 : Math.round(Math.min(got, g.price * .25)); d.games = d.games.filter((x) => x !== g); return { back: got - keep, keep }; }
export const free = (g) => { const u = g.p.map((x) => x.s); return Array.from({ length: FULL }, (_, i) => i).filter((i) => !u.includes(i)); };
export function owner(d) { const l = d.games, all = HOURS.length * DAYS; return { n: l.length, fill: l.length / all, get: l.reduce((a, g) => a + paid(g), 0), wait: l.reduce((a, g) => a + g.price - Math.min(g.price, paid(g)), 0), quiet: HOURS.map((h) => ({ h, n: l.filter((g) => g.hr === h).length })).sort((a, b) => a.n - b.n || a.h - b.h)[0].h }; }
export function seed() {
  const N = ['كريم', 'عمرو', 'بيشوي', 'سيف', 'مينا', 'زياد', 'حسام', 'علي', 'فادي', 'مروان'], g = (id, day, hr, by, n, pay, open = false) => ({ id, day, hr, by, me: false, open, price: rate(hr), p: Array.from({ length: n }, (_, i) => ({ n: N[(i + id) % 10], s: [0, 5, 1, 6, 4, 9, 2, 7, 3, 8][i], paid: i < pay, me: false })) });
  return { v: 1, now: 17, no: 62, me: 'إنت', games: [g(51, 0, 20, 'كريم', 8, 6, true), g(52, 0, 21, 'شلة الجامعة', 10, 10), g(53, 0, 23, 'سيف', 10, 7), g(54, 1, 19, 'مدرسة كورة', 10, 10), g(55, 1, 21, 'مينا', 7, 7, true), g(56, 2, 20, 'زياد', 10, 4), g(57, 2, 22, 'شركة المثال', 10, 10), g(58, 3, 21, 'علي', 9, 9, true), g(59, 4, 20, 'فادي', 10, 8), g(60, 4, 21, 'مروان', 10, 10), g(61, 4, 22, 'حسام', 6, 2, true), g(62, 5, 20, 'كريم', 10, 5)].map((x, i) => ({ ...x, id: 51 + i })) };
}
