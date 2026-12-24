// Bowl, price and kitchen rules. No DOM here.
export const SIZE = { s: { n: 'وسط', p: 25, cap: 7 }, m: { n: 'كبير', p: 35, cap: 10 }, l: { n: 'عائلي', p: 60, cap: 15 } };
/** free: spoons included in the price. x: price of each spoon above that. */
export const ING = {
  rice: { n: 'رز', free: 2, x: 3 }, mac: { n: 'مكرونة', free: 2, x: 3 }, lent: { n: 'عدس بجبة', free: 1, x: 4 }, chick: { n: 'حمص', free: 1, x: 5 }, sauce: { n: 'صلصة', free: 1, x: 3 }, onion: { n: 'تقلية', free: 1, x: 5 }
};
export const SIDE = { dakka: { n: 'دقة زيادة', p: 3 }, shatta: { n: 'شطة', p: 0 }, salad: { n: 'سلطة خضرا', p: 12 }, rice2: { n: 'رز بلبن', p: 25 }, water: { n: 'مياه', p: 8 } };
export const MAX = 4;
export const fresh = (size = 'm') => ({ size, in: { rice: 2, mac: 2, lent: 1, chick: 1, sauce: 1, onion: 1 }, side: {} });
export const used = (b) => Object.values(b.in).reduce((a, n) => a + n, 0);
export const price = (b) => SIZE[b.size].p + Object.entries(b.in).reduce((a, [k, n]) => a + Math.max(0, n - ING[k].free) * ING[k].x, 0) + Object.entries(b.side).reduce((a, [k, n]) => a + n * SIDE[k].p, 0);
export function bump(b, k, by) { const n = b.in[k] + by; if (n < 0) return null; if (n > MAX) return `آخرنا ${MAX} معالق ${ING[k].n}`; if (by > 0 && used(b) + by > SIZE[b.size].cap) return 'الطبق اتملى، كبّر الحجم أو شيل حاجة'; b.in[k] = n; return null; }
export function resize(b, s) { if (used(b) > SIZE[s].cap) return `اللي في الطبق أكتر من الحجم ${SIZE[s].n}`; b.size = s; return null; }
/** Only what differs from the standard bowl, so the cook reads one short line. */
export function notes(b) { const o = []; for (const [k, n] of Object.entries(b.in)) { const f = ING[k].free; if (n === 0) o.push(`من غير ${ING[k].n}`); else if (n < f) o.push(`${ING[k].n} قليل`); else if (n > f) o.push(`${ING[k].n} زيادة${n - f > 1 ? ' ×' + (n - f) : ''}`); } for (const [k, n] of Object.entries(b.side)) if (n) o.push(SIDE[k].n + (n > 1 ? ' ×' + n : '')); return o; }
export function send(d, bowls, how, at) { if (!bowls.length) return null; const o = { no: ++d.no, how, at, st: 'new', bowls: structuredClone(bowls), sum: bowls.reduce((a, b) => a + price(b), 0) }; d.orders.push(o); return o; }
export const FLOW = { new: ['جديد', 'ابدأ', 'cook'], cook: ['بيتجهز', 'جاهز', 'ready'], ready: ['جاهز', 'اتسلّم', 'gone'] };
export const seed = () => ({ v: 1, no: 47, orders: [{ no: 46, how: 'here', at: '2:14 م', st: 'ready', sum: 35, bowls: [fresh('m')] }, { no: 47, how: 'away', at: '2:17 م', st: 'cook', sum: 71, bowls: [{ size: 'm', in: { rice: 1, mac: 2, lent: 1, chick: 3, sauce: 1, onion: 2 }, side: { shatta: 1 } }, { ...fresh('s'), in: { rice: 2, mac: 2, lent: 1, chick: 0, sauce: 1, onion: 1 } }] }] });
