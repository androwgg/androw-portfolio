// Visitor codes: each opens in its own window and a limited number of times; three wrong tries lock the pad for a minute.
export const KINDS = { guest: ['ضيف', 1, 3], work: ['صنايعي', 1, 8], clean: ['تنضيف', 10, 4], ride: ['توصيل', 1, 1] }; // name, uses, hours
const H = 60;
export const seed = () => ({ v: 1, now: 15 * H + 30, C: [{ c: '4829', n: 'كريم', k: 'guest', from: 15 * H, to: 18 * H, left: 1 }, { c: '7316', n: 'سباك', k: 'work', from: 9 * H, to: 17 * H, left: 1 }, { c: '2054', n: 'أم سيد', k: 'clean', from: 10 * H, to: 14 * H, left: 10 }], log: [], bad: 0, lock: 0 });
/** Four random digits that are not in use and not easy to guess. */
export const weak = (c) => /^(\d)\1+$/.test(c) || '01234567890'.includes(c) || '09876543210'.includes(c) || /^(\d\d)\1$/.test(c) || /^(19|20)\d\d$/.test(c);
export function make(d, k, n, rnd = () => crypto.getRandomValues(new Uint32Array(1))[0]) { let c; do { c = String(rnd() % 10000).padStart(4, '0'); } while (weak(c) || d.C.some((x) => x.c === c)); const [t, u, h] = KINDS[k], x = { c, n: n.trim().slice(0, 20) || t, k, from: d.now, to: Math.min(1439, d.now + h * H), left: u }; d.C.unshift(x); return x; }
export function enter(d, c) {
  const say = (ok, t, who) => { d.log.unshift({ at: d.now, ok, t, who }); d.log.length = Math.min(d.log.length, 8); return { ok, t, who }; };
  if (d.now < d.lock) return say(false, 'اللوحة مقفولة، استنى دقيقة'); const x = d.C.find((q) => q.c === c);
  if (!x) { d.bad++; if (d.bad >= 3) { d.lock = d.now + 1; d.bad = 0; return say(false, 'تلات محاولات غلط، اتقفلت دقيقة'); } return say(false, 'كود غلط'); }
  d.bad = 0; if (x.left < 1) return say(false, 'الكود اتستخدم خلاص', x.n); if (d.now < x.from) return say(false, 'لسه بدري على معاده', x.n); if (d.now >= x.to) return say(false, 'معاده عدّى', x.n); x.left--; return say(true, 'اتفضل', x.n);
}
export const state = (d, x) => x.left < 1 ? 'done' : d.now < x.from ? 'soon' : d.now >= x.to ? 'late' : 'live';
