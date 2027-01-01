// Seven mornings on a foul cart: weather, stock that spoils, and a price people answer to. Same seed, same week.
const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const WX = { cold: ['ساقعة', 1.35], fine: ['معتدلة', 1], hot: ['حر', .68], rain: ['مطر', .5] }, DAY = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
export const COST = { foul: 6, bread: 1.5, salad: 2 }, FAIR = 15; // per plate, with two loaves
export const seed = (n = 3) => ({ v: 1, n, day: 0, cash: 900, plates: 60, price: 15, salad: true, H: [], best: 0 });
export function week(n) { const r = rng(n * 7331); return DAY.map((_, i) => { const a = r(), w = a < .28 ? 'cold' : a < .68 ? 'fine' : a < .9 ? 'hot' : 'rain'; return { w, say: r() < .78 ? w : ['cold', 'fine', 'hot', 'rain'][Math.floor(r() * 4)], base: (i === 6 ? 46 : 72) + Math.round(r() * 26) }; }); }
export const unit = (d) => COST.foul + 2 * COST.bread + (d.salad ? COST.salad : 0);
/** How many people would buy at this price on this day. */
export const wants = (x, d) => { const like = d.salad ? 1.12 : .94, p = Math.max(0, 1 - Math.max(-.35, (d.price - FAIR * like) / FAIR) * 1.25); return Math.round(x.base * WX[x.w][1] * Math.min(1.45, p)); };
export const afford = (d) => Math.floor(d.cash / unit(d));
export function open(d) { const x = week(d.n)[d.day], buy = Math.min(d.plates, afford(d)), w = wants(x, d), sold = Math.min(buy, w), cost = buy * unit(d), got = sold * d.price, res = { day: d.day, w: x.w, buy, wants: w, sold, lost: w - sold, waste: buy - sold, cost, got, net: got - cost }; d.cash += res.net; d.H.push(res); d.day++; if (d.day === 7) d.best = Math.max(d.best, d.cash); return res; }
export const tip = (r) => r.lost > 8 ? `${r.lost} زبون مشيوا من غير أكل. كان لازم تجهّز أكتر أو تغلّي شوية.` : r.waste > 12 ? `رميت ${r.waste} طبق. الفول مبيباتش.` : 'حسبتها صح النهارده.';
