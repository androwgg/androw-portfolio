// Orders the stops of a delivery round. Nearest stop first, then 2-opt and moving single stops until nothing helps.
import { town, dijkstra } from '../_kit/town.js';
export const T = town({ w: 13, h: 8, seed: 12 }), SHOP = T.nodes[30], DROP = 4; export const SPEED = 24; // minutes per stop, km per hour
const cost = (e) => e.len / (e.big ? 32 : SPEED) * 60, memo = {}; export const from = (a) => memo[a] ||= dijkstra(T, a, cost);
export const min = (a, b) => from(a).D[b];
export const seed = () => ({ v: 1, S: [[3, 0], [88, 0], [61, 35], [14, 0], [75, 0], [97, 0], [46, 0], [25, 60]].map(([n, by]) => ({ n: T.nodes[n % T.nodes.length], by })), back: true });
/** Walks a round and returns the arrival at each stop and how late it is. */
export function walk(S, order, back = true) { let t = 0, at = SHOP, late = 0, km = 0; const A = order.map((i) => { t += min(at, S[i].n); km += len(at, S[i].n); at = S[i].n; const a = { i, t, late: S[i].by ? Math.max(0, t - S[i].by) : 0 }; late += a.late; t += DROP; return a; }); if (back) { t += min(at, SHOP); km += len(at, SHOP); } return { A, t, late, km, cost: t + late * 20 }; }
export function len(a, b) { const p = from(a).path(b); let k = 0; for (let i = 1; i < p.length; i++) k += T.N[p[i - 1]].find((x) => x[0] === p[i])[1]; return k; }
/** Tries every possible first stop, improves each round, and keeps the cheapest. */
export function solve(S, back = true) { let b = []; let c = Infinity; for (let f = 0; f < S.length; f++) { const o = improve(S, f, back), w = walk(S, o, back).cost; if (w < c - 1e-6) { b = o; c = w; } } return b; }
function improve(S, first, back) {
  const o0 = [first], left = S.map((_, i) => i).filter((i) => i !== first); let o = o0, at = S[first].n; while (left.length) { const j = left.reduce((b, x, q) => min(at, S[x].n) < min(at, S[left[b]].n) ? q : b, 0); o.push(left[j]); at = S[left[j]].n; left.splice(j, 1); }
  let c = walk(S, o, back).cost; for (let go = true; go;) { go = false; for (let i = 0; i < o.length; i++) for (let j = 0; j < o.length; j++) { if (i === j) continue; const tries = []; if (i < j) tries.push([...o.slice(0, i), ...o.slice(i, j + 1).reverse(), ...o.slice(j + 1)]); const m = o.filter((_, q) => q !== i); m.splice(j, 0, o[i]); tries.push(m); for (const t of tries) { const d = walk(S, t, back).cost; if (d < c - 1e-6) { o = t; c = d; go = true; } } } } return o;
}
export function best(S, back) { let b = null; const P = (o, rest) => { if (!rest.length) { const c = walk(S, o, back).cost; if (!b || c < b.c) b = { o, c }; return; } rest.forEach((x, i) => P([...o, x], rest.filter((_, j) => j !== i))); }; P([], S.map((_, i) => i)); return b.o; }
export function path(S, order, back = true) { const p = [SHOP]; let at = SHOP; for (const i of order) { p.push(...from(at).path(S[i].n).slice(1)); at = S[i].n; } if (back) p.push(...from(at).path(SHOP).slice(1)); return p; }
