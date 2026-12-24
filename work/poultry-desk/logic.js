// Broiler cycle rules. No DOM here. Weights in grams, feed in kilos, money in pounds.
export const LAST = 35, SACK = 50;
/** Rough growth guide used by the sample, one value a week. The farm's breed table replaces it. */
export const GUIDE = [[0, 42], [7, 185], [14, 480], [21, 930], [28, 1500], [35, 2150], [42, 2800]];
const lerp = (T, x) => { const i = T.findIndex((p) => p[0] >= x); if (i <= 0) return T[i < 0 ? T.length - 1 : 0][1]; const [a, u] = T[i - 1], [b, v] = T[i]; return u + (v - u) * (x - a) / (b - a); };
export const guide = (day) => Math.round(lerp(GUIDE, day));
/** Target house temperature: 33 on day one, down about 3 degrees a week, never under 21. */
export const heat = (day) => Math.max(21, Math.round(33 - (day - 1) * 3 / 7));
export function sums(d) {
  const day = d.days.length, dead = d.days.reduce((a, x) => a + x.dead, 0), live = d.start - dead, feed = d.days.reduce((a, x) => a + x.feed, 0), w = [...d.days].map((x, i) => ({ day: i + 1, w: x.w })).filter((x) => x.w), last = w.at(-1) || { day: 0, w: 42 }, now = Math.round(last.w * (guide(day) / guide(last.day))), kg = live * now / 1000;
  const cost = { chick: d.start * d.p.chick, feed: feed * d.p.ton / 1000, other: d.other.reduce((a, x) => a + x.sum, 0) }, total = cost.chick + cost.feed + cost.other;
  return { day, dead, live, rate: dead / d.start, feed, now, last, kg, fcr: kg ? feed / kg : 0, cost, total, kilo: kg ? total / kg : 0, stock: d.stock - feed + d.bought, left: Math.max(0, LAST - day) };
}
/** What today's figures should make the farmer look at. */
export function alerts(d) {
  const s = sums(d), o = [], t = d.days.at(-1); if (!t) return o;
  const before = d.start - (s.dead - t.dead), pct = t.dead / before; if (pct >= .003) o.push({ k: 'bad', t: `النافق النهارده ${t.dead}`, d: `ده ${(pct * 100).toFixed(2)}% من العنبر في يوم واحد. كلم البيطري النهارده.` });
  const diff = t.temp - heat(s.day); if (Math.abs(diff) >= 2) o.push({ k: 'warn', t: diff > 0 ? `العنبر سخن ${diff} درجات` : `العنبر بارد ${-diff} درجات`, d: `المستهدف ${heat(s.day)} والقراية ${t.temp}. ${diff > 0 ? 'زوّد التهوية وراجع المية.' : 'شغّل الدفايات واقفل التيار.'}` });
  const g = s.last.w / guide(s.last.day); if (s.last.day && g < .93) o.push({ k: 'warn', t: `الوزن أقل من الدليل ${Math.round((1 - g) * 100)}%`, d: `وزنة يوم ${s.last.day} كانت ${s.last.w} جم والدليل ${guide(s.last.day)}. راجع العلف والزحمة.` });
  const use = d.days.slice(-3).reduce((a, x) => a + x.feed, 0) / Math.min(3, d.days.length), n = use ? Math.floor(s.stock / use) : 99; if (n <= 3 && s.left > 0) o.push({ k: 'warn', t: n < 1 ? 'العلف بيخلص النهارده' : `العلف يكفي ${n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : n + ' أيام'}`, d: `باقي ${Math.round(s.stock / SACK)} شيكارة، وبتصرف ${Math.round(use / SACK)} في اليوم.` });
  if (s.day - s.last.day >= 7) o.push({ k: 'info', t: 'ميعاد الوزنة', d: `آخر وزنة كانت يوم ${s.last.day}. زِن عينة من كذا مكان في العنبر.` });
  return o;
}
export function log(d, x) { const s = sums(d); if (s.day >= 42) return 'الدورة خلصت'; if (!(x.dead >= 0) || x.dead > s.live) return 'عدد النافق مش مظبوط'; if (!(x.feed > 0)) return 'اكتب العلف بالشيكارة'; if (x.feed > s.stock) return `المخزن فيه ${Math.floor(s.stock / SACK)} شيكارة بس`; if (!(x.temp >= 10 && x.temp <= 45)) return 'درجة الحرارة مش مظبوطة'; if (x.w && !(x.w >= 30 && x.w <= 4000)) return 'الوزن بالجرام، مثلاً 1200'; d.days.push(x); return null; }
/** Profit at a given farm-gate price per live kilo, and the price that only covers cost. */
export const sell = (d, price) => { const s = sums(d); return { get: Math.round(s.kg * price), net: Math.round(s.kg * price - s.total), even: s.kilo }; };
export function seed() {
  const days = [], W = { 7: 182, 14: 470, 21: 905 }, D = [9, 7, 6, 4, 4, 3, 3, 2, 3, 2, 2, 3, 2, 2, 2, 3, 2, 2, 3, 2, 3, 4, 6, 17]; let live = 5000;
  for (let i = 1; i <= 24; i++) { live -= D[i - 1]; const g = (guide(i) - guide(i - 1)) * (1.12 + i * .021); days.push({ dead: D[i - 1], feed: Math.max(1, Math.round(live * g / 1000 / 25)) * 25, temp: heat(i) + (i === 24 ? 3 : i % 5 === 0 ? 1 : 0), w: W[i] || null }); }
  const used = days.reduce((a, x) => a + x.feed, 0);
  return { v: 1, name: 'عنبر 2', start: 5000, days, stock: 0, bought: used + 1750, p: { chick: 28, ton: 23500 }, other: [{ n: 'تحصينات وأدوية', sum: 16500 }, { n: 'تدفئة وكهربا', sum: 14200 }, { n: 'نشارة ونضافة', sum: 6800 }, { n: 'عمالة', sum: 12000 }] };
}
