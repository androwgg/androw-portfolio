// Cake builder: sizes from guests, price, and how many days the kitchen needs. No DOM here.
export const FLAV = [{ id: 'van', n: 'فانيليا', c: '#f6e3b4', add: 0 }, { id: 'choc', n: 'شوكولاتة', c: '#5b3423', add: 6 }, { id: 'red', n: 'ريد فيلفت', c: '#a3262f', add: 9 }, { id: 'lem', n: 'ليمون', c: '#f3dc6b', add: 5 }, { id: 'pist', n: 'فستق', c: '#a8bf6a', add: 18 }];
export const FILL = [{ id: 'cream', n: 'كريمة', c: '#fff8ec', add: 0 }, { id: 'nut', n: 'نوتيلا', c: '#6b3f27', add: 7 }, { id: 'mango', n: 'مانجو', c: '#ffb02e', add: 6 }, { id: 'berry', n: 'فراولة', c: '#e4586c', add: 6 }, { id: 'lotus', n: 'لوتس', c: '#c98544', add: 8 }];
export const COAT = [{ id: 'white', n: 'أبيض', c: '#fffaf2' }, { id: 'pink', n: 'وردي', c: '#f7b8bd' }, { id: 'sky', n: 'سماوي', c: '#a9d3e4' }, { id: 'mint', n: 'نعناعي', c: '#b7dcc0' }, { id: 'yel', n: 'أصفر', c: '#fbdc7d' }, { id: 'coc', n: 'كاكاو', c: '#6f4431' }];
export const TOP = [{ id: 'none', n: 'سادة', p: 0 }, { id: 'drip', n: 'شوكولاتة سايحة', p: 90 }, { id: 'fruit', n: 'فاكهة', p: 140 }, { id: 'flow', n: 'ورد طبيعي', p: 180 }, { id: 'candle', n: 'شمع', p: 25 }];
/** Tier width in cm, and the people it feeds. Bottom tier first. */
export const TIERS = [{ cm: 32, feeds: 40 }, { cm: 24, feeds: 22 }, { cm: 16, feeds: 10 }];
export const by = (l, id) => l.find((x) => x.id === id) || l[0];
/** Fewest tiers for the guests, using the smallest tier that is enough as the base. */
export function plan(guests) { let best = null; for (let i = 0; i < TIERS.length; i++) for (let n = 1; n <= TIERS.length - i; n++) { const l = TIERS.slice(i, i + n), f = l.reduce((a, t) => a + t.feeds, 0); if (f >= guests && (!best || f < best.feeds || (f === best.feeds && n < best.l.length))) best = { l, feeds: f }; } return best || { l: TIERS, feeds: TIERS.reduce((a, t) => a + t.feeds, 0), short: guests - TIERS.reduce((a, t) => a + t.feeds, 0) }; }
export const BASE = 22;
export function price(d) {
  const p = plan(d.guests), l = p.l.map((t, i) => { const x = d.tiers[i], per = BASE + by(FLAV, x.fl).add + by(FILL, x.fi).add; return { n: `دور ${t.cm} سم، ${by(FLAV, x.fl).n} و${by(FILL, x.fi).n}`, v: per * t.feeds }; }); if (p.short) l.push({ n: `صينية جاتوه لـ ${p.short} زيادة`, v: p.short * 20 });
  if (p.l.length > 1) l.push({ n: 'تركيب الأدوار', v: 75 * (p.l.length - 1) }); const t = by(TOP, d.top); if (t.p) l.push({ n: t.n, v: t.p }); if (d.text.trim()) l.push({ n: 'الكتابة', v: 30 }); return { l, sum: l.reduce((a, x) => a + x.v, 0), days: p.l.length === 1 && d.top !== 'flow' ? 1 : p.l.length === 3 ? 3 : 2 };
}
export const early = (d, now) => { const t = new Date(now); t.setHours(12, 0, 0, 0); t.setDate(t.getDate() + price(d).days); return t.toISOString().slice(0, 10); };
export function order(d, now) { if (!d.date) return { er: 'اختار يوم الاستلام' }; if (d.date < early(d, now)) return { er: `التورتة دي محتاجة ${price(d).days === 1 ? 'يوم' : price(d).days === 2 ? 'يومين' : '3 أيام'} على الأقل` }; const p = price(d); return { ok: true, t: [`تورتة لـ ${d.guests} فرد`, ...p.l.map((x) => `- ${x.n}: ${x.v} ج`), d.text.trim() ? `مكتوب عليها: ${d.text.trim()}` : '', `الاستلام: ${d.date}`, `الإجمالي: ${p.sum} ج`].filter(Boolean).join('\n') }; }
export const seed = () => ({ v: 1, guests: 55, sel: 0, cut: true, tiers: [{ fl: 'choc', fi: 'berry', co: 'pink' }, { fl: 'van', fi: 'mango', co: 'white' }, { fl: 'red', fi: 'cream', co: 'pink' }], top: 'fruit', text: 'كل سنة وانتي طيبة', date: '' });
