// What an hour has to cost so the year works out. No DOM here.
export const PARTS = [['want', 'اللي عايزه في جيبك', 2000, 100000, 500], ['tools', 'اشتراكات وأدوات', 0, 20000, 100], ['net', 'نت وكهربا ومكان', 0, 20000, 100], ['save', 'للأعطال والطوارئ', 0, 20000, 100]];
export function calc(d) { const weeks = Math.max(1, 52 - d.off), all = weeks * d.days * d.hrs, paid = all * d.bill / 100, need = PARTS.reduce((a, [k]) => a + d[k], 0) * 12, rate = paid ? need / paid / (1 - d.cut / 100) : 0; return { weeks, all, paid, need, rate, day: rate * d.hrs * d.bill / 100, week: paid / weeks }; }
export const job = (d, h, rev = 0) => { const r = calc(d).rate, base = h * r, risk = base * 0.15, extra = rev * h * 0.12 * r; return { base, risk, extra, sum: Math.ceil((base + risk + extra) / 50) * 50 }; };
/** Reads a price already offered: what does the hour come to, and what does the year look like at that rate? */
export function check(d, price, h) { const c = calc(d), r = h ? price * (1 - d.cut / 100) / h : 0, net = c.rate * (1 - d.cut / 100); return { r, pct: net ? r / net * 100 : 0, month: r * c.paid / 12 - (c.need / 12 - d.want) }; }
export const seed = () => ({ v: 1, want: 18000, tools: 900, net: 1400, save: 1500, days: 5, hrs: 7, bill: 60, off: 5, cut: 10, h: 30, rev: 2, price: 5000 });
