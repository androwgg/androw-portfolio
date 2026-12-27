// A money circle (gameya): everyone pays the same share each month and one member takes the pot. No DOM here.
const MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
export const month = (d, i) => MON[(d.start + i) % 12];
export const pot = (d) => d.share * d.m.length;
export const who = (d, id) => d.m.find((x) => x.id === id);
export const taker = (d, i = d.now) => who(d, d.order[i]);
const row = (d, i) => (d.paid[i] ||= {});
export const paid = (d, id, i = d.now) => !!d.paid[i]?.[id];
export const inBox = (d) => d.m.filter((x) => paid(d, x.id)).length * d.share;
export const left = (d) => d.m.filter((x) => !paid(d, x.id));
export const over = (d) => d.now >= d.m.length;
export function pay(d, id) { if (over(d)) return; const r = row(d, d.now); if (r[id]) delete r[id]; else r[id] = 1; }
/** The pot goes out only when it is full; then the wheel moves one month. */
export function handOver(d) { if (over(d)) return 'الجمعية خلصت'; const l = left(d); if (l.length) return `ناقص ${l.length}، والمبلغ لسه مكملش`; d.log.push({ i: d.now, id: d.order[d.now], sum: pot(d) }); d.now++; return null; }
/** Turns can be swapped only while both are still ahead. */
export function swap(d, a, b) { const i = d.order.indexOf(a), j = d.order.indexOf(b); if (i < 0 || j < 0 || i === j) return 'اختار اتنين مختلفين'; if (Math.min(i, j) < d.now) return 'اللي قبض خلاص مينفعش يبدّل'; if (Math.min(i, j) === d.now && Object.keys(d.paid[d.now] || {}).length === d.m.length) return 'مبلغ الشهر ده اكتمل، سلّمه الأول'; [d.order[i], d.order[j]] = [b, a]; return null; }
export const given = (d, id) => d.order.reduce((s, _, i) => s + (paid(d, id, i) ? d.share : 0), 0);
export const got = (d, id) => d.log.some((l) => l.id === id) ? pot(d) : 0;
const N = ['أم كريم', 'هبة', 'أ. سامي', 'منال', 'عم رضا', 'نورا', 'ياسر', 'دعاء', 'مينا', 'سعاد'];
export const seed = () => { const m = N.map((n, i) => ({ id: i + 1, n })), all = Object.fromEntries(m.map((x) => [x.id, 1])); return { v: 1, share: 1500, start: 8, m, order: [3, 7, 1, 9, 5, 2, 10, 4, 6, 8], now: 3, paid: { 0: { ...all }, 1: { ...all }, 2: { ...all }, 3: { 1: 1, 2: 1, 3: 1, 4: 1, 6: 1, 7: 1, 8: 1 } }, log: [{ i: 0, id: 3, sum: 15000 }, { i: 1, id: 7, sum: 15000 }, { i: 2, id: 1, sum: 15000 }] }; };
