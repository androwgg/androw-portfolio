// Plants matched to a room, a basket, and a watering list. No DOM here.
export const LIGHT = ['ضلمة شوية', 'نور من غير شمس', 'شمس مباشرة'];
export const DAY = 864e5;
export const PL = [
  { id: 'snake', n: 'سنسفيريا', l: [0, 1, 2], w: 14, p: 180, h: 45, pet: 0, easy: 1, f: 'sword' }, { id: 'pothos', n: 'بوتس', l: [0, 1], w: 7, p: 90, h: 25, pet: 0, easy: 1, f: 'trail' }, { id: 'zz', n: 'زاميا', l: [0, 1], w: 16, p: 260, h: 50, pet: 0, easy: 1, f: 'feather' },
  { id: 'spider', n: 'كلوروفيتم', l: [1], w: 5, p: 70, h: 25, pet: 1, easy: 1, f: 'grass' }, { id: 'monst', n: 'مونستيرا', l: [1], w: 8, p: 420, h: 70, pet: 0, easy: 1, f: 'split' }, { id: 'ficus', n: 'فيكس مطاط', l: [1, 2], w: 8, p: 350, h: 90, pet: 0, easy: 1, f: 'oval' },
  { id: 'fern', n: 'فوجير', l: [0, 1], w: 3, p: 120, h: 35, pet: 1, easy: 0, f: 'fern' }, { id: 'aloe', n: 'صبار ألوفيرا', l: [2, 1], w: 16, p: 80, h: 25, pet: 0, easy: 1, f: 'aloe' }, { id: 'cact', n: 'صبار كروي', l: [2], w: 21, p: 60, h: 12, pet: 1, easy: 1, f: 'ball' },
  { id: 'basil', n: 'ريحان', l: [2], w: 2, p: 25, h: 25, pet: 1, easy: 0, f: 'bush' }, { id: 'mint', n: 'نعناع', l: [1, 2], w: 2, p: 25, h: 20, pet: 0, easy: 1, f: 'bush' }, { id: 'areca', n: 'أريكا', l: [1], w: 5, p: 550, h: 130, pet: 1, easy: 0, f: 'palm' }];
export const POTS = [{ id: 'nur', n: 'بلاستيك المشتل', p: 0, c: '#3b3f3a' }, { id: 'clay', n: 'فخار', p: 45, c: '#c8703f' }, { id: 'white', n: 'سيراميك أبيض', p: 120, c: '#f2efe6' }, { id: 'blue', n: 'سيراميك أزرق', p: 130, c: '#3a6ea5' }];
export const SHIP = 60, FREE = 700;
/** Why a plant will not do in this room, or an empty list. */
export function not(p, r) { const o = []; if (!p.l.includes(r.light)) o.push(r.light === 2 ? 'الشمس هتحرقه' : r.light < Math.min(...p.l) ? 'محتاج نور أكتر' : 'مش مناسب للنور ده'); if (r.pet && !p.pet) o.push('مضر للقطط والكلاب'); if (r.busy && p.w < 7) o.push(`بيشرب كل ${p.w === 2 ? 'يومين' : p.w + ' أيام'}`); if (r.h && p.h > r.h) o.push(`طوله ${p.h} سم`); return o; }
export const sorted = (r) => PL.map((p) => ({ p, no: not(p, r) })).sort((a, b) => a.no.length - b.no.length || a.p.l.indexOf(r.light) - b.p.l.indexOf(r.light) || a.p.p - b.p.p);
export function add(d, id, pot) { const k = id + ':' + pot; d.cart[k] = Math.min(9, (d.cart[k] || 0) + 1); return k; }
export function total(d) { const l = Object.entries(d.cart).filter(([, q]) => q > 0).map(([k, q]) => { const [a, b] = k.split(':'), p = PL.find((x) => x.id === a), t = POTS.find((x) => x.id === b); return { k, q, p, t, v: (p.p + t.p) * q }; }), sub = l.reduce((a, x) => a + x.v, 0), ship = !l.length || sub >= FREE ? 0 : SHIP; return { l, n: l.reduce((a, x) => a + x.q, 0), sub, ship, sum: sub + ship, more: Math.max(0, FREE - sub) }; }
/** Watering slows down in winter: December to February the gap is half as long again. */
export const gap = (p, t) => [11, 0, 1].includes(new Date(t).getMonth()) ? Math.round(p.w * 1.5) : p.w;
export function buy(d, now) { const t = total(d); if (!t.n) return { er: 'السلة فاضية' }; for (const x of t.l) if (!d.mine.some((m) => m.id === x.p.id)) d.mine.push({ id: x.p.id, last: now }); d.cart = {}; return { sum: t.sum }; }
export const water = (d, now) => d.mine.map((m) => { const p = PL.find((x) => x.id === m.id), g = gap(p, now); return { m, p, g, left: Math.ceil((m.last + g * DAY - now) / DAY - 1e-6) }; }).sort((a, b) => a.left - b.left);
export const seed = (now = Date.now()) => ({ v: 1, room: { light: 1, pet: false, busy: false, h: 0 }, cart: { 'spider:clay': 1 }, pot: {}, mine: [{ id: 'pothos', last: now - 12 * DAY }, { id: 'snake', last: now - 9 * DAY }] });
