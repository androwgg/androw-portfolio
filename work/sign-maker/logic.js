// Shop sign quote: material by area or by letter, light, fitting height, and what the lamps cost to run. No DOM here.
export const MAT = { box: ['علبة مضيّة', 2600, 0, 55], cut: ['حروف بارزة', 1100, 420, 9], neon: ['نيون فليكس', 700, 560, 12], tin: ['صاج مرسوم', 950, 0, 0] }; // per m2, per letter, watts (per m2 or per letter)
export const COL = [['#c9281c', 'أحمر'], ['#f2b01e', 'أصفر'], ['#1c6e58', 'أخضر'], ['#1f4f9c', 'أزرق'], ['#23211f', 'أسود'], ['#f7f2e6', 'كريمي']];
export const letters = (t) => [...t.replace(/[\s\u064b-\u0652]/g, '')].length;
export function quote(d) {
  const [, m2, let1, w] = MAT[d.m], a = Math.max(1, d.w * d.h), n = letters(d.t), body = a * m2, big = Math.max(1, d.h / 0.6), glyph = n * let1 * big, up = d.fl > 1 ? 900 : 400, sum = Math.round((body + glyph + up) / 50) * 50;
  const watt = d.m === 'box' ? a * w : n * w * big; return { a, n, body: Math.round(body), glyph: Math.round(glyph), up, sum, watt: Math.round(watt), month: watt * d.hr * 30 / 1000 * 2.3, days: d.m === 'tin' ? 4 : d.m === 'box' ? 5 : 8 };
}
/** Read from across the street: about 3 metres of distance for each centimetre of letter height. */
export const reach = (d) => Math.round(d.h * 100 * 0.5 * 3 / 5) * 5;
const lum = (c) => { const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
export const clear = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) >= 3; };
export const seed = () => ({ v: 1, t: 'مكتبة المثال', s: 'أدوات مدرسية وتصوير', m: 'cut', bg: 2, fg: 5, w: 4, h: 0.9, fl: 1, hr: 6, night: true, f: 'Changa' });
