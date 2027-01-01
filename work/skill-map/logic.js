// Who can do what (0 to 3), what breaks when somebody is away, and the cheapest person to train.
export const P = ['منى', 'طارق', 'جورج', 'سلمى', 'بيشوي', 'دعاء'], K = { oven: ['الفرن', 2], cake: ['التورت', 2], till: ['الكاشير', 2], order: ['الطلبيات', 1], fix: ['الصيانة', 1], books: ['الحسابات', 1] };
export const seed = () => ({ v: 1, M: [[3, 2, 0, 0, 0, 0], [3, 0, 1, 0, 1, 0], [1, 0, 3, 2, 0, 0], [0, 3, 2, 0, 0, 0], [1, 0, 2, 3, 0, 1], [0, 1, 1, 1, 0, 3]], away: [] });
export const KS = Object.keys(K), can = (d, j) => P.map((_, i) => i).filter((i) => !d.away.includes(i) && d.M[i][j] >= 2);
export function state(d, j) { const n = can(d, j).length, need = K[KS[j]][1]; return n === 0 ? 'none' : n < need ? 'thin' : n === 1 ? 'one' : 'ok'; }
/** Skills held by one person only, whoever is in today. */
export const single = (d) => KS.map((k, j) => ({ k, j, who: P.map((_, i) => i).filter((i) => d.M[i][j] >= 2) })).filter((x) => x.who.length <= 1);
/** Train somebody who already knows a little and is not carrying too much. */
export function train(d) { return single(d).map((x) => { const c = P.map((_, i) => ({ i, v: d.M[i][x.j], load: d.M[i].filter((v) => v >= 2).length })).filter((q) => !x.who.includes(q.i)).sort((a, b) => b.v - a.v || a.load - b.load)[0]; return { ...x, to: c.i, from: c.v }; }); }
export const cycle = (d, i, j) => { d.M[i][j] = (d.M[i][j] + 1) % 4; };
