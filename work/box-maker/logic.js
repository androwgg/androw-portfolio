// Packaging: flat pattern, sheets and price from the box size. Millimetres. No DOM here.
export const ST = { rsc: ['كرتونة شحن', 'ضلفتين فوق وتحت'], tuck: ['علبة بقفل', 'للمنتجات الصغيرة'], sleeve: ['غلاف مفتوح', 'بيتلف حوالين العلبة'] };
export const MAT = { white: ['دوبلكس أبيض', 6.5, '#f4f1ea', 0.4], kraft: ['كرافت', 7.5, '#c79a62', 0.5], flute: ['مضلّع 3 مم', 14, '#b98a52', 3] }; // name, pounds per sheet, colour, thickness
export const SHEET = [1000, 700], GLUE = 18, GAP = 6;
export const COLORS = ['#b3261e', '#0b5f56', '#14315f', '#1b1b1b', '#d98a00'];
/** Every panel as a rectangle on the flat sheet, plus the outer size. */
export function flat(d) {
  const { l, w, h } = d, cols = [[0, GLUE, 'لسان'], [GLUE, l, 'وش'], [GLUE + l, w, 'جنب'], [GLUE + l + w, l, 'ضهر'], [GLUE + 2 * l + w, w, 'جنب']], p = [];
  const flap = d.st === 'sleeve' ? 0 : d.st === 'rsc' ? w / 2 : w + 15;
  cols.forEach(([x, cw, n], i) => { p.push({ x, y: flap, w: cw, h, n, k: i ? 'body' : 'glue' }); if (!i || !flap) return; const face = i % 2 === 1;
    if (d.st === 'rsc') p.push({ x, y: 0, w: cw, h: flap, k: 'flap' }, { x, y: flap + h, w: cw, h: flap, k: 'flap' });
    else if (!face) { const t = Math.min(w * 0.6, l / 2); p.push({ x, y: flap - t, w: cw, h: t, k: 'flap' }, { x, y: flap + h, w: cw, h: t, k: 'flap' }); }
    else { const top = i === 1; p.push({ x, y: top ? flap - w : flap + h, w: cw, h: w, k: 'lid' }, { x: x + 4, y: top ? 0 : flap + h + w, w: cw - 8, h: 15, k: 'tuck' }); } });
  return { p, W: GLUE + 2 * (l + w), H: h + 2 * flap };
}
export function perSheet(d) { const f = flat(d), n = (a, b) => Math.floor((SHEET[0] + GAP) / (a + GAP)) * Math.floor((SHEET[1] + GAP) / (b + GAP)); return Math.max(n(f.W, f.H), n(f.H, f.W)); }
export function price(d) {
  const up = perSheet(d); if (!up) return { er: 'الفرد أكبر من فرخ المطبعة 100×70 سم' };
  const spoil = Math.ceil(50 + d.q * 0.02 / up), sheets = Math.ceil(d.q / up) + spoil, paper = sheets * MAT[d.mat][1], print = d.ink ? 900 + sheets * 0.9 : 0, die = 700 + sheets * 0.35, sum = Math.round(paper + print + die + d.q * 0.25);
  return { up, sheets, paper: Math.round(paper), print: Math.round(print), die: Math.round(die + d.q * 0.25), sum, one: sum / d.q };
}
export const tiers = (d) => [500, 1000, 3000, 5000].map((q) => [q, price({ ...d, q }).one]);
export const volume = (d) => d.l * d.w * d.h / 1e6;
export const seed = () => ({ v: 1, st: 'tuck', mat: 'white', l: 90, w: 60, h: 140, q: 1000, ink: 1, col: 0, txt: 'عسل الحقل' });
