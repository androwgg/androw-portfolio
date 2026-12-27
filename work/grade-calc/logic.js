// GPA now, and what the rest of the degree has to average. Uses one common 4-point table; universities differ. No DOM here.
export const G = [['A+', 4], ['A', 4], ['A-', 3.7], ['B+', 3.3], ['B', 3], ['B-', 2.7], ['C+', 2.3], ['C', 2], ['D', 1], ['F', 0]], V = Object.fromEntries(G);
export const term = (l) => { const h = l.reduce((a, x) => a + x.h, 0); return { h, p: l.reduce((a, x) => a + V[x.g] * x.h, 0), gpa: h ? l.reduce((a, x) => a + V[x.g] * x.h, 0) / h : 0 }; };
export function total(d) { const t = term(d.l), h = d.oh + t.h; return { t, h, gpa: h ? (d.og * d.oh + t.p) / h : 0 }; }
/** Average needed over the hours that remain to end on the goal; more than 4 cannot be done. */
export function need(d) { const x = total(d), left = Math.max(0, d.all - x.h), n = left ? (d.goal * d.all - x.gpa * x.h) / left : null; return { left, n, max: (x.gpa * x.h + 4 * left) / Math.max(d.all, x.h) }; }
/** Which single course is worth pushing up one grade first: more hours, bigger step. */
export function push(d) { const now = total(d).gpa; return d.l.map((x) => { const i = G.findIndex((g) => g[0] === x.g), up = i > 1 ? G[i - 1][0] : null; return up && { x, up, by: total({ ...d, l: d.l.map((y) => y === x ? { ...y, g: up } : y) }).gpa - now }; }).filter(Boolean).sort((a, b) => b.by - a.by)[0] || null; }
export const word = (g) => g >= 3.5 ? 'ممتاز' : g >= 3 ? 'جيد جدًا' : g >= 2.4 ? 'جيد' : g >= 2 ? 'مقبول' : 'تحت الحد';
export const seed = () => ({ v: 1, og: 2.92, oh: 54, all: 136, goal: 3.2, l: [{ id: 1, n: 'هياكل بيانات', h: 3, g: 'A-' }, { id: 2, n: 'نظم تشغيل', h: 3, g: 'B' }, { id: 3, n: 'إحصاء', h: 3, g: 'C+' }, { id: 4, n: 'قواعد بيانات', h: 4, g: 'B+' }, { id: 5, n: 'لغة إنجليزية', h: 2, g: 'A' }] });
