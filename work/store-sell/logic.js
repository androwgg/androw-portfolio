// Storing only pays when the price rises faster than weight is lost and rent adds up.
/** name, share of weight lost each month in a store, and in a cold room */
export const C = { onion: ['بصل', .06, .025], potato: ['بطاطس', .09, .02], garlic: ['توم', .05, .02], wheat: ['قمح', .01, .005], orange: ['برتقال', .2, .05] };
export const seed = () => ({ v: 1, crop: 'onion', ton: 10, now: 9000, rent: 250, cold: false, rate: 2, guess: [9000, 10200, 12400, 14500, 15200, 13600, 12000] });
export const MAX = 6;
/** Value in today's money of selling in month m, after shrinkage, rent and what the money could have earned. */
export function value(d, m, price) { const keep = (1 - C[d.crop][d.cold ? 2 : 1]) ** m, rent = Array.from({ length: m }, (_, i) => d.ton * d.rent / (1 + d.rate / 100) ** (i + 1)).reduce((a, b) => a + b, 0); return { keep, left: d.ton * keep, rent: d.ton * d.rent * m, net: d.ton * keep * price / (1 + d.rate / 100) ** m - rent }; }
/** The price per ton that makes waiting m months equal to selling today. */
export const even = (d, m) => { const v = value({ ...d, ton: 1 }, m, 0); return (d.now - v.net) * (1 + d.rate / 100) ** m / v.left; };
export function best(d) { const L = Array.from({ length: MAX + 1 }, (_, m) => ({ m, ...value(d, m, m ? d.guess[m] : d.now), even: m ? even(d, m) : d.now })); return { L, top: L.reduce((a, b) => b.net > a.net ? b : a) }; }
/** If the price climbs only half as much as hoped, is it still worth it? */
export const half = (d, m) => value(d, m, d.now + (d.guess[m] - d.now) / 2).net - d.ton * d.now;
