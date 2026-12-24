// Name necklace: weight and price. No DOM here.
export const KARAT = { 18: { n: 'عيار 18', pure: 0.75 }, 21: { n: 'عيار 21', pure: 0.875 } };
export const SIZE = { s: { n: 'صغير', cm: 2.4, k: 0.72 }, m: { n: 'وسط', cm: 3.2, k: 1 }, l: { n: 'كبير', cm: 4, k: 1.38 } };
export const TONE = { y: { n: 'أصفر', add: 0 }, r: { n: 'روز', add: 0 }, w: { n: 'أبيض', add: 60 } };
export const STONE = { none: { n: 'من غير فص', p: 0 }, white: { n: 'فص أبيض', p: 350, c: '#f4fbff' }, red: { n: 'فص أحمر', p: 420, c: '#c8203c' }, green: { n: 'فص أخضر', p: 420, c: '#1f9a5b' }, blue: { n: 'فص أزرق', p: 420, c: '#2a5bc4' } };
export const CHAIN = { 40: { n: '40 سم', g: 1.6 }, 45: { n: '45 سم', g: 1.8 }, 50: { n: '50 سم', g: 2 } };
export const MAX = 10;
/** One name in one alphabet. Returns { v } or { er }. */
export function clean(raw) {
  const v = raw.normalize('NFC').replace(/[\u064B-\u0652\u0640]/g, '').replace(/\s+/g, ' ').trim();
  if (!v) return { er: 'اكتب الاسم الأول' };
  const ar = /^[\u0621-\u064A]+( [\u0621-\u064A]+)?$/.test(v), en = /^[A-Za-z]+( [A-Za-z]+)?$/.test(v);
  if (!ar && !en) return { er: 'حروف عربي بس أو إنجليزي بس، من غير أرقام أو رموز' };
  if ([...v.replace(' ', '')].length < 2) return { er: 'حرفين على الأقل' };
  if ([...v].length > MAX) return { er: `آخرنا ${MAX} حروف عشان الاسم ما يتنيش` };
  return { v, ar };
}
// letters that sit alone need a joining bar underneath, or the name falls apart
const CUT = 'اأإآدذرزوؤةىء';
/** How many separate pieces the Arabic name breaks into. */
export function parts(v) { let n = 0, open = false; for (const c of v) { if (c === ' ') { open = false; continue; } if (!open) n++; open = !CUT.includes(c); } return n; }
export function needsBar(d) { const c = clean(d.name); return !c.er && (!c.ar || parts(c.v) > 1); }
/** Weight in grams as a range, since only the scale gives the real number. */
export function weight(d) { const c = clean(d.name); if (c.er) return null; const n = [...c.v.replace(' ', '')].length, own = (0.9 + n * 0.32) * SIZE[d.size].k + (needsBar(d) ? 0.35 * SIZE[d.size].k : 0), mid = own + CHAIN[d.chain].g; return { own, mid, lo: mid * 0.92, hi: mid * 1.08 }; }
/** gram: the shop's price today for one gram of 21 karat. */
export function price(d) { const w = weight(d); if (!w) return null; const g = d.gram * KARAT[d.karat].pure / KARAT[21].pure, make = (d.make + TONE[d.tone].add) * w.mid, st = STONE[d.stone].p, all = (x) => Math.round((g * x + (d.make + TONE[d.tone].add) * x + st) / 50) * 50; return { g, gold: Math.round(g * w.mid), make: Math.round(make), stone: st, lo: all(w.lo), hi: all(w.hi) }; }
export const seed = () => ({ v: 1, name: 'مريم', font: 'a', karat: 18, tone: 'y', size: 'm', stone: 'red', chain: 45, gram: 5000, make: 250, saved: [] });
