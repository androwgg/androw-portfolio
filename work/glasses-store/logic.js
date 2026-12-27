// Eyewear by the millimetre: frame against face, and how thick the lens comes out. No DOM here.
export const FR = [
  { id: 'nile', n: 'نيل', sh: 'round', lw: 46, lh: 44, br: 22, p: 950, c: ['#5b2f16', '#14202b', '#a8842c'], th: 2.6 },
  { id: 'saad', n: 'سعد', sh: 'square', lw: 52, lh: 41, br: 18, p: 1100, c: ['#14202b', '#5b2f16', '#3f5a48'], th: 4.4 },
  { id: 'faten', n: 'فاتن', sh: 'cat', lw: 51, lh: 40, br: 17, p: 1200, c: ['#7d1f2d', '#14202b', '#5b2f16'], th: 4 },
  { id: 'captin', n: 'كابتن', sh: 'pilot', lw: 57, lh: 48, br: 15, p: 1350, c: ['#a8842c', '#5d666d', '#14202b'], th: 1.7 },
  { id: 'katib', n: 'كاتب', sh: 'rect', lw: 54, lh: 33, br: 17, p: 850, c: ['#14202b', '#2d4d7c', '#5b2f16'], th: 2.8 },
  { id: 'sofra', n: 'سمرا', sh: 'oval', lw: 48, lh: 35, br: 19, p: 780, c: ['#5d666d', '#a8842c', '#7d1f2d'], th: 1.8 }];
export const IDX = [{ n: 1.5, t: 'عادية', p: 300, c: 2 }, { n: 1.56, t: 'أرفع شوية', p: 480, c: 1.6 }, { n: 1.6, t: 'رفيعة', p: 900, c: 1.4 }, { n: 1.67, t: 'رفيعة جدًا', p: 1700, c: 1.2 }];
export const COAT = 220, THICK = 4;
export const frame = (id) => FR.find((f) => f.id === id);
export const wide = (f) => 2 * f.lw + f.br + 2 * (f.th + 5);
/** Frame width against face width. Up to 5 mm either way sits well. */
export function fit(f, face) { const d = wide(f) - face; return { d, k: d < -5 ? 'tight' : d > 5 ? 'loose' : 'ok', t: d < -5 ? `ضيق عليك ${Math.round(-d)} مم` : d > 5 ? `واسع عليك ${Math.round(d)} مم` : 'على مقاس وشك' }; }
export const ranked = (face) => [...FR].sort((a, b) => Math.abs(wide(a) - face) - Math.abs(wide(b) - face));
/** Thickest point in mm. Minus lenses are thick at the edge, plus lenses in the middle. */
export function thick(f, rx, pd, ix) {
  const dec = Math.abs(f.lw + f.br - pd) / 2, r = f.lw / 2 + dec, a = rx.s, b = rx.s + rx.c, p = Math.abs(a) > Math.abs(b) ? a : b, sag = r * r * Math.abs(p) / (2000 * (ix.n - 1));
  return p > 0 ? { mm: 1 + sag, at: 'mid', p } : { mm: ix.c + sag, at: 'edge', p };
}
export const worst = (f, d, ix) => ['r', 'l'].map((e) => thick(f, d.rx[e], d.pd, ix)).sort((a, b) => b.mm - a.mm)[0];
/** Cheapest lens that stays under 4 mm, else the thinnest there is. */
export const advise = (f, d) => IDX.findIndex((ix) => worst(f, d, ix).mm <= THICK) < 0 ? IDX.length - 1 : IDX.findIndex((ix) => worst(f, d, ix).mm <= THICK);
export function total(d) { const f = frame(d.f), lens = d.plain ? 0 : IDX[d.ix].p, coat = d.plain || !d.coat ? 0 : COAT; return { frame: f.p, lens, coat, sum: f.p + lens + coat }; }
export const sg = (v) => (v > 0 ? '+' : v < 0 ? '-' : '') + Math.abs(v).toFixed(2);
export function order(d) { const f = frame(d.f), t = total(d), w = fit(f, d.face); return { t, warn: w.k !== 'ok' ? `الفريم ${w.t}. تحب تكمّل؟` : null, lines: [`فريم ${f.n}، عدسة ${f.lw} وكوبري ${f.br}`, ...(d.plain ? ['من غير عدسات طبية'] : [`يمين ${sg(d.rx.r.s)} / ${sg(d.rx.r.c)}`, `شمال ${sg(d.rx.l.s)} / ${sg(d.rx.l.c)}`, `PD ${d.pd}، عدسة ${IDX[d.ix].n}`])] }; }
export const seed = () => ({ v: 1, f: 'faten', c: 0, face: 136, pd: 62, skin: 1, hair: 'veil', plain: false, coat: true, ix: 1, rx: { r: { s: -2.5, c: -0.5 }, l: { s: -2.75, c: 0 } } });
