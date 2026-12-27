// Shelf labels: parse a pasted list, give each item an EAN-13 and draw its bars. No DOM here.
const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'], R = L.map((c) => c.replace(/./g, (b) => 1 - b)), G = R.map((c) => [...c].reverse().join('')), PAR = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
export const check = (c12) => (10 - [...c12].reduce((s, c, i) => s + c * (i % 2 ? 3 : 1), 0) % 10) % 10;
export const valid = (c) => /^\d{13}$/.test(c) && check(c.slice(0, 12)) === +c[12];
export function bars(c) { const p = PAR[c[0]]; return '101' + [...c.slice(1, 7)].map((x, i) => p[i] === 'L' ? L[x] : G[x]).join('') + '01010' + [...c.slice(7)].map((x) => R[x]).join('') + '101'; }
/** In-store numbers start with 2, so they never clash with a maker's own barcode. */
export const own = (i) => { const c = '20' + String(10000 + i).padStart(10, '0'); return c + check(c); };
const west = (t) => t.replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 0x660);
/** "name | price | old price | barcode", also with commas or tabs. */
export function parse(t) { const items = [], er = []; west(t).split('\n').forEach((l, i) => { if (!l.trim()) return; const [n, p, o, c] = l.split(/[|،,\t]/).map((x) => x.trim()), price = parseFloat(p), old = parseFloat(o) || 0; if (!n || !(price > 0)) return er.push(`سطر ${i + 1}: مفيش سعر`); if (c && !valid(c)) er.push(`سطر ${i + 1}: الباركود مش مظبوط، فاتعمل رقم داخلي`); items.push({ n, p: price, o: old > price ? old : 0, c: c && valid(c) ? c : own(i + 1) }); }); return { items: items.slice(0, 48), er }; }
export const cut = (i) => i.o ? Math.round((1 - i.p / i.o) * 100) : 0;
export const SIZES = { s: ['صغير', 4, 10], m: ['وسط', 3, 7], l: ['كبير', 2, 4] };
export const pages = (d, n) => Math.ceil(n * d.x / (SIZES[d.sz][1] * SIZES[d.sz][2]));
export const seed = () => ({ v: 1, sz: 'm', x: 1, shop: 'ماركت المثال', code: true, txt: 'زيت عباد 800 مل | 78 | 92\nأرز بسمتي 1 كيلو | 64\nسكر 1 كيلو | 36\nشاي 250 جم | 58.5 | 70\nمكرونة 400 جم | 17\nلبن 1 لتر | 42\nجبنة بيضا 500 جم | 55 | 65\nصابون سايل 750 مل | 48\nعسل 500 جم | 120 | 150' });
