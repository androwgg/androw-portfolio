// Habits as plants. A day is either watered or not; growth and wilting come only from those days. No DOM here.
export const PLANT = { mint: 'نعناع', rose: 'ورد', palm: 'نخلة', sun: 'عباد شمس' };
/** Days in a row up to today. Today not done yet does not break the chain. */
export function streak(x) { let n = x.log[0] ? 1 : 0; for (let i = 1; i < x.log.length && x.log[i]; i++) n++; return n; }
/** Missed days in a row, not counting today. */
export function dry(x) { let n = 0; for (let i = 1; i < x.log.length && !x.log[i]; i++) n++; return x.log.some(Boolean) ? n : 0; }
export const total = (x) => x.log.reduce((a, b) => a + b, 0) + x.old;
export const stage = (x) => { const t = total(x); return t >= 21 ? 4 : t >= 12 ? 3 : t >= 5 ? 2 : t >= 1 ? 1 : 0; }, NEXT = [1, 5, 12, 21, Infinity];
export const mood = (x) => (x.log[0] ? 'ok' : dry(x) >= 2 ? 'wilt' : 'thirsty');
export const water = (x) => { x.log[0] = x.log[0] ? 0 : 1; };
/** Midnight: shift the log one day. Days older than two weeks are kept only as a count. */
export function night(d, n = 1) { for (let k = 0; k < Math.min(n, 60); k++) for (const x of d.l) { x.log.unshift(0); if (x.log.length > 14) x.old += x.log.pop(); } }
export const seed = () => ({ v: 1, on: 0, id: 5, sel: 1, l: [{ id: 1, n: 'أصحى بدري', p: 'palm', log: [1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1], old: 14 }, { id: 2, n: 'أمشي نص ساعة', p: 'sun', log: [0, 1, 1, 1, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1], old: 3 }, { id: 3, n: 'أقرا 10 صفحات', p: 'rose', log: [0, 1, 1, 0, 1, 1, 0, 0, 1, 1, 0, 0, 0, 0], old: 0 }, { id: 4, n: 'أشرب 2 لتر مية', p: 'mint', log: [0, 0, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0, 0, 0], old: 0 }] });
