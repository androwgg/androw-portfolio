// A rider moves along real streets; the page turns distance into an honest time range and messages.
import { town, dijkstra } from '../_kit/town.js';
export const T = town({ w: 13, h: 8, seed: 50 }), SHOP = T.nodes[45]; const D = dijkstra(T, SHOP, (e) => e.len / (e.big ? 30 : 18));
export const R = [['كريم', 97, 0, 'شاورما وبطاطس'], ['هيثم', 8, 4, 'بيتزا وسط'], ['مينا', 70, 9, 'كريب']].map(([n, t, start, what], i) => { const to = T.nodes[t % T.nodes.length], path = D.path(to), P = path.map((k) => T.P[k]), L = [0], M = [0]; for (let j = 1; j < path.length; j++) { const e = T.N[path[j - 1]].find((x) => x[0] === path[j]); L.push(L[j - 1] + e[1]); M.push(M[j - 1] + e[1] / (T.E[e[2]].big ? 30 : 18) * 60); } return { id: i, n, what, to, path, P, L, M, start, code: 4821 + i * 137, total: M.at(-1), km: L.at(-1) }; });
/** Position m minutes after leaving the shop, between two corners. */
export function pos(r, m) { const t = Math.max(0, Math.min(r.total, m)); let j = 1; while (j < r.M.length - 1 && r.M[j] < t) j++; const k = (t - r.M[j - 1]) / (r.M[j] - r.M[j - 1] || 1), [a, b] = [r.P[j - 1], r.P[j]]; return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, km: r.km - (r.L[j - 1] + (r.L[j] - r.L[j - 1]) * k), j }; }
export const PREP = 8;
/** now: minutes since the order. Gives the stage and a range that narrows as the rider gets closer. */
export function track(r, now, stop = 0) { const out = r.start + PREP, m = now - out - stop, left = r.total - Math.max(0, m); if (now < r.start) return { s: 0, lo: Math.ceil(out - now + r.total), hi: Math.ceil((out - now + r.total) * 1.25), m: 0 }; if (m < 0) return { s: 1, lo: Math.ceil(out - now + r.total), hi: Math.ceil((out - now + r.total) * 1.25), m: 0 }; if (left <= 0) return { s: 4, lo: 0, hi: 0, m: r.total }; return { s: left < 2 ? 3 : 2, lo: Math.max(1, Math.round(left * .9)), hi: Math.max(1, Math.ceil(left * 1.15)), m }; }
export const STAGE = ['اتأكد', 'بيتحضّر', 'في السكة', 'قدام البيت', 'وصل'];
