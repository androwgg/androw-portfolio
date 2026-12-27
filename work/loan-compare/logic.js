// The same money three ways: flat interest, reducing interest, or a shop's price list. No DOM here.
export const pmt = (p, r, n) => r ? p * r / (1 - (1 + r) ** -n) : p / n;
/** Monthly rate that makes the payments worth exactly what was handed over. Bisection, so it cannot run away. */
export function rate(got, pay, n) { if (pay * n <= got + 1e-6) return 0; let lo = 0, hi = 1; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; (1 - (1 + m) ** -n) / m * pay > got ? lo = m : hi = m; } return (lo + hi) / 2; }
export function offer(d, o) { const fee = d.sum * o.fee / 100, m = o.k === 'flat' ? d.sum * (1 + o.r / 100 * d.n / 12) / d.n : o.k === 'red' ? pmt(d.sum, o.r / 1200, d.n) : o.pay, total = m * d.n + fee, t = rate(d.sum - fee, m, d.n); return { ...o, m, fee, total, extra: total - d.sum, true: t * 1200, apr: ((1 + t) ** 12 - 1) * 100 }; }
export const all = (d) => d.o.map((o) => offer(d, o)).sort((a, b) => a.total - b.total);
/** Year by year: how much of what you paid went on interest. */
export function years(d, o) { const r = o.true / 1200, out = []; let left = d.sum - o.fee; for (let i = 0; i < d.n; i++) { const int = left * r, y = i / 12 | 0; out[y] ??= { i: 0, p: 0 }; out[y].i += int; out[y].p += o.m - int; left -= o.m - int; } return out; }
export const burden = (d, o) => d.pay ? o.m / d.pay * 100 : 0;
export const KIND = { flat: 'فايدة ثابتة', red: 'فايدة متناقصة', list: 'قسط محدد' };
export const seed = () => ({ v: 1, sum: 60000, n: 24, pay: 14000, sel: 1, o: [{ id: 1, n: 'عرض البنك', k: 'red', r: 27, fee: 2, pay: 3300 }, { id: 2, n: 'شركة التقسيط', k: 'flat', r: 18, fee: 3, pay: 3500 }, { id: 3, n: 'المعرض نفسه', k: 'list', r: 20, fee: 0, pay: 3650 }] });
