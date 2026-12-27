// Days of cover against the supplier's lead time: what to order, how much, and by when. No DOM here.
export const seedItems = () => [['شاحن 20 وات', 34, 6.2, 7, 145, 20], ['كابل تايب سي', 210, 11, 5, 38, 50], ['سماعة بلوتوث', 18, 1.6, 14, 420, 10], ['جراب سيليكون', 95, 4.1, 10, 55, 40], ['باور بانك', 9, 1.9, 12, 610, 10], ['شاشة حماية', 480, 8.5, 6, 22, 100], ['حامل موبايل', 64, 0.7, 9, 90, 12], ['ميموري 64', 26, 2.4, 8, 230, 20]].map(([n, q, s, lead, c, pack], i) => ({ id: i + 1, n, q, s, lead, c, pack, way: 0 }));
export const rate = (d, x) => x.s * (1 + d.grow / 100);
export function look(d, x) { const r = rate(d, x), have = x.q + x.way, cover = r ? have / r : 999, slack = cover - x.lead - d.safe, need = Math.max(0, r * (x.lead + d.safe + d.span) - have), order = slack < d.span / 3 ? Math.ceil(need / x.pack) * x.pack : 0; return { ...x, r, cover, slack, order, cost: order * x.c, k: cover < x.lead ? 'late' : slack <= 0 ? 'now' : slack < 7 ? 'soon' : cover > 90 ? 'dead' : 'ok' }; }
const RANK = { late: 0, now: 1, soon: 2, ok: 3, dead: 4 };
export const list = (d) => d.i.map((x) => look(d, x)).sort((a, b) => RANK[a.k] - RANK[b.k] || a.slack - b.slack);
export const SAY = { late: 'هيخلص قبل ما الطلب يوصل', now: 'اطلب النهارده', soon: 'اطلب الأسبوع ده', ok: 'مكفّي', dead: 'راكد، فكّر في عرض' };
export const cart = (d) => { const l = list(d).filter((x) => x.order); return { n: l.length, sum: l.reduce((a, x) => a + x.cost, 0), l }; };
export const frozen = (d) => list(d).filter((x) => x.k === 'dead').reduce((a, x) => a + (x.q - x.r * 60) * x.c, 0);
export function buy(d, id) { const x = d.i.find((y) => y.id === id), o = look(d, x).order; if (!o) return 0; x.way += o; return o; }
export const receive = (d, id) => { const x = d.i.find((y) => y.id === id); x.q += x.way; x.way = 0; };
export const seed = () => ({ v: 1, grow: 0, safe: 3, span: 21, i: seedItems() });
