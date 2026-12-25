// Shirt prices and print checks. No DOM here.
export const SZ = ['S', 'M', 'L', 'XL', 'XXL'], MAX = 16;
export const total = (d) => SZ.reduce((a, k) => a + d.q[k], 0);
const lum = (c) => { const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const WAYS = (n, big) => [{ k: 'dtf', n: 'الطباعة الحرارية', print: n * (45 + (big ? 20 : 0)) }, { k: 'screen', n: 'السلك سكرين', print: 600 + n * (15 + (big ? 10 : 0)) }];
/** Two ways to print. Screen printing has a setup cost, so it only wins on bigger runs. */
export function price(d) { const n = total(d), shirts = n * 150 + d.q.XXL * 20, w = WAYS(n, d.size === 'l').map((x) => ({ ...x, sum: shirts + x.print })).sort((a, b) => a.sum - b.sum); return { n, best: w[0], other: w[1], each: n ? w[0].sum / n : 0 }; }
/** First run size where screen printing is the cheaper one. */
export const turn = (big) => { let n = 1; while (WAYS(n, big)[1].print >= WAYS(n, big)[0].print) n++; return n; };
export const clean = (t) => String(t).replace(/[<>\n\r]/g, '').replace(/\s+/g, ' ').slice(0, MAX);
export const seed = () => ({ v: 1, text: 'فريق الحارة', color: '#17205c', ink: '#ffd84d', font: 'Baloo', art: 'ball', size: 'm', q: { S: 2, M: 5, L: 4, XL: 1, XXL: 0 } });
