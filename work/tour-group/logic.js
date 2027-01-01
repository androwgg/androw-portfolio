// A tour leader's count: who is on the bus, who is missing, how long is left.
const NM = ['Anna', 'Luca', 'Sofia', 'Jonas', 'Mei', 'Pierre', 'Clara', 'Ivan', 'Emma', 'Hugo', 'Yuki', 'Marta', 'Liam', 'Nora', 'Otto', 'Elena', 'Kenji', 'Rosa', 'Felix', 'Ines', 'Peter', 'Lucia', 'Erik', 'Chloe', 'Tomas', 'Alma'], FL = ['IT', 'DE', 'FR', 'JP', 'ES'];
export const STOPS = [['الأهرامات', 90], ['المتحف الكبير', 150], ['خان الخليلي', 60]];
export const seed = () => ({ v: 1, P: NM.map((n, i) => ({ i, n, lang: FL[(i * 3 + Math.floor(i / 7)) % 5], room: 301 + Math.floor(i / 2), fam: Math.floor(i / 2), on: ![4, 5, 11, 17].includes(i), note: i === 14 ? 'كرسي متحرك' : i === 8 ? 'حساسية مكسرات' : '' })), stop: 0, left: 12, log: [] });
export const missing = (d) => d.P.filter((p) => !p.on);
export const tap = (d, i) => { const p = d.P[i]; p.on = !p.on; return p; };
/** Half a couple on board means the other half is close by. */
export const hint = (d) => missing(d).filter((p) => d.P.some((q) => q.fam === p.fam && q.i !== p.i && q.on));
export const ready = (d) => !missing(d).length;
export function leave(d) { if (!ready(d)) return false; d.log.push({ t: STOPS[d.stop][0], n: d.P.length, late: d.left < 0 ? -d.left : 0 }); d.stop = (d.stop + 1) % STOPS.length; d.left = STOPS[d.stop][1]; for (const p of d.P) p.on = false; return true; }
export const message = (d) => { const n = missing(d).length; return `Hello! The bus at ${['the Pyramids', 'the Grand Museum', 'Khan el-Khalili'][d.stop]} leaves ${d.left > 0 ? `in ${d.left} minutes` : 'now'}. We are waiting for ${n} ${n === 1 ? 'person' : 'people'}.`; };
