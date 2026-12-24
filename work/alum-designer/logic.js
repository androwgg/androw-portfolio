// Window geometry, cutting and price. No DOM here. Lengths in millimetres.
export const TYPE = { s2: { n: 'جرار ضلفتين', p: 2, slide: true }, s3: { n: 'جرار 3 ضلف', p: 3, slide: true }, h2: { n: 'مفصلي ضلفتين', p: 2, slide: false }, h1: { n: 'مفصلي ضلفة', p: 1, slide: false } };
export const COLOR = { white: { n: 'أبيض', c: '#f4f5f3', k: 1 }, grey: { n: 'رمادي', c: '#5e666b', k: 1.08 }, bronze: { n: 'بني', c: '#6b4a35', k: 1.08 }, wood: { n: 'خشابي', c: '#a86a3a', k: 1.25 } };
export const GLASS = { clear: { n: 'شفاف 6 مم', p: 480, c: '#cfe6f2' }, tint: { n: 'عاكس أزرق', p: 620, c: '#5c8fb5' }, dbl: { n: 'دبل عازل', p: 1350, c: '#d9ecec' } };
export const BAR = 6000, KERF = 5, METER = { frame: 210, sash: 185, fix: 150 }, NET = 260, HARD = { slide: 340, hinge: 420 };
export const LIM = { w: [500, 3000], h: [400, 2400] };
/** Why this window should not be made as drawn, or null. */
export function problem(x) { const t = TYPE[x.type], w = x.w / t.p, h = x.h - x.top; if (x.top && h < 400) return 'الشراعة واخدة ارتفاع كبير من الشباك'; if (!t.slide && w > 800) return 'الضلفة المفصلي أعرض من 80 سم، هتهبّط مع الوقت. زوّد ضلفة أو خليه جرار'; if (t.slide && w > 1300) return 'الضلفة عريضة وهتبقى تقيلة. خليها 3 ضلف'; if (t.slide && w < 350) return 'الضلفة ضيقة، المفصلي أريح هنا'; return null; }
/** Every aluminium piece and glass pane for one window. */
export function pieces(x) {
  const t = TYPE[x.type], H = x.h - x.top, lap = t.slide ? 40 : 0, sw = Math.round((x.w - 80 + lap * (t.p - 1)) / t.p), sh = H - 80, b = [], g = [];
  const p = (prof, n, len, q) => b.push(...Array.from({ length: q }, () => ({ prof, n, len })));
  p('frame', 'حلق أفقي', x.w, 2); p('frame', 'حلق رأسي', x.h, 2);
  if (x.top) { p('fix', 'فاصل الشراعة', x.w - 80, 1); g.push({ n: 'زجاج الشراعة', w: x.w - 100, h: x.top - 60 }); }
  p('sash', 'ضلفة أفقي', sw, 2 * t.p); p('sash', 'ضلفة رأسي', sh, 2 * t.p);
  for (let i = 0; i < t.p; i++) g.push({ n: 'زجاج ضلفة', w: sw - 90, h: sh - 90 });
  return { bars: b, glass: g };
}
/** Longest first, each piece in the first bar that still has room. */
export function cut(list) { const out = []; for (const x of [...list].sort((a, b) => b.len - a.len)) { let bar = out.find((o) => o.left >= x.len + KERF); if (!bar) out.push(bar = { left: BAR, cuts: [] }); bar.cuts.push(x); bar.left -= x.len + KERF; } return out; }
export function price(x) {
  const { bars, glass } = pieces(x), t = TYPE[x.type], al = bars.reduce((a, b) => a + b.len / 1000 * METER[b.prof], 0) * COLOR[x.color].k, area = glass.reduce((a, g) => a + g.w * g.h / 1e6, 0), gl = area * GLASS[x.glass].p, net = x.net ? (x.w * (x.h - x.top)) / 1e6 / (t.slide ? t.p : 1) * NET : 0, hd = t.p * (t.slide ? HARD.slide : HARD.hinge), one = Math.round((al + gl + net + hd) / 10) * 10;
  return { al: Math.round(al), gl: Math.round(gl), net: Math.round(net), hd, one, all: one * x.q, area };
}
/** The whole order: one cutting plan per profile, waste as a share of what is bought. */
export function plan(items) { const by = {}; for (const x of items) for (let i = 0; i < x.q; i++) for (const b of pieces(x).bars) (by[b.prof] ??= []).push({ ...b, id: x.id }); const sets = Object.entries(by).map(([prof, l]) => ({ prof, bars: cut(l) })), n = sets.reduce((a, s) => a + s.bars.length, 0), left = sets.reduce((a, s) => a + s.bars.reduce((c, b) => c + b.left, 0), 0); return { sets, n, waste: n ? left / (n * BAR) : 0 }; }
export const PROF = { frame: 'قطاع الحلق', sash: 'قطاع الضلفة', fix: 'قطاع الفاصل' };
export const blank = () => ({ id: 0, name: 'شباك الصالة', type: 's2', w: 1600, h: 1300, top: 300, color: 'grey', glass: 'clear', net: true, q: 1 });
export const seed = () => ({ v: 1, id: 2, cur: blank(), items: [{ ...blank(), id: 1, name: 'أوضة النوم', w: 1200, h: 1200, top: 0, q: 2 }, { ...blank(), id: 2, name: 'الحمام', type: 'h1', w: 600, h: 600, top: 0, glass: 'tint', net: false }] });
