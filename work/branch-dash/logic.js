// Branch sales against target. Numbers are generated once from a fixed seed. No DOM here.
export const BR = [['minya', 'المنيا', 21000, 1.08], ['mallawi', 'ملوي', 14500, 0.93], ['samalut', 'سمالوط', 11800, 1.02], ['beni', 'بني مزار', 9600, 0.84], ['maghagha', 'مغاغة', 8200, 0.99]].map(([k, n, t, f]) => ({ k, n, t, f }));
export const DAY = ['سبت', 'حد', 'اتنين', 'تلات', 'أربع', 'خميس', 'جمعة'], WK = [0.96, 0.88, 0.86, 0.92, 1, 1.32, 1.06];
export const DAYS = 56; // eight whole weeks, Saturday first
const DATA = (() => { let s = 4711; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; return Object.fromEntries(BR.map((b, i) => [b.k, Array.from({ length: DAYS }, (_, d) => { const trend = i === 3 ? 1.1 - d * 0.0052 : i === 0 ? 0.95 + d * 0.0024 : 1; return Math.round(b.t * b.f * WK[d % 7] * trend * (0.9 + r() * 0.2) / 10) * 10; })])); })();
export const days = (k, n) => DATA[k].slice(-n);
const sum = (a) => a.reduce((x, y) => x + y, 0);
export const target = (b, n) => sum(Array.from({ length: n }, (_, i) => Math.round(b.t * WK[(DAYS - n + i) % 7])));
export function stat(b, n) { const v = sum(days(b.k, n)), p = sum(DATA[b.k].slice(-2 * n, -n)), t = target(b, n); return { ...b, v, goal: t, pc: v / t * 100, ch: p ? (v / p - 1) * 100 : 0, gap: v - t }; }
export const board = (n) => BR.map((b) => stat(b, n)).sort((a, b) => b.v - a.v);
export const all = (n) => { const l = board(n), v = sum(l.map((x) => x.v)), g = sum(l.map((x) => x.goal)); return { v, g, pc: v / g * 100 }; };
/** The one to visit first: the biggest shortfall in pounds, not the smallest branch. */
export const worst = (n) => { const l = board(n).filter((x) => x.gap < 0).sort((a, b) => a.gap - b.gap); return l[0] || null; };
/** Average of each weekday against the branch's own average day. */
export function week(k) { const d = DATA[k], a = sum(d) / d.length; return DAY.map((n, i) => { const q = d.filter((_, j) => j % 7 === i); return { n, v: sum(q) / q.length / a }; }); }
export const seed = () => ({ v: 1, n: 28, sel: 'beni' });
