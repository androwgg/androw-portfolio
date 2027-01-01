// A shop floor as squares. Breadth-first distances between shelves, then the shortest order; cold food goes last.
import { norm } from '../_kit/kit.js';
export const W = 24, H = 15, IN = 14 * W + 3, OUT = 14 * W + 16;
/** shelf block: name, column, rows from/to, colour; items sit along its walking side */
export const A = [['مخبوزات', 2, 2, 11, '#d9a441', 'عيش فينو توست بقسماط كيك قرص'], ['حبوب', 5, 2, 11, '#a8763e', 'رز مكرونة عدس فول لوبيا دقيق شعرية'], ['زيوت وصلصة', 8, 2, 11, '#c8553d', 'زيت سمنة صلصة خل كاتشب تونة'], ['شاي وسكر', 11, 2, 11, '#6b4f3a', 'شاي سكر قهوة نسكافيه عسل مربى'], ['حلويات', 14, 2, 11, '#c65b7c', 'شيكولاتة بسكويت شيبسي لبان حلاوة'], ['نضافة', 17, 2, 11, '#3a7ca5', 'صابون مسحوق كلور شامبو مناديل معجون'], ['تلاجات', 20, 2, 11, '#5fb0c9', 'لبن جبنة زبادي زبدة بيض لانشون فراخ لحمة']];
export const ITEMS = A.flatMap(([a, x, y0, y1, c, l], k) => l.split(' ').map((n, i, L) => { const y = y0 + 1 + Math.round(i * (y1 - y0 - 2) / (L.length - 1)), right = i % 2; return { n, a, k, c, cold: a === 'تلاجات', x: x + (right ? 1 : 0), y, at: y * W + x + (right ? 2 : -1) }; }));
export const wall = Array.from({ length: W * H }, (_, i) => { const x = i % W, y = Math.floor(i / W); return A.some(([, X, a, b]) => (x === X || x === X + 1) && y >= a && y <= b); });
const memo = {}; export function bfs(from) { if (memo[from]) return memo[from]; const D = Array(W * H).fill(Infinity), P = Array(W * H).fill(-1), Q = [from]; D[from] = 0; for (let q = 0; q < Q.length; q++) { const k = Q[q], x = k % W; for (const [n, ok] of [[k + W, k < W * (H - 1)], [k - W, k >= W], [k - 1, x > 0], [k + 1, x < W - 1]]) if (ok && !wall[n] && D[n] === Infinity) { D[n] = D[k] + 1; P[n] = k; Q.push(n); } } return memo[from] = { D, P }; }
export const leg = (a, b) => { const { P } = bfs(a), p = [b]; while (p[0] !== a) p.unshift(P[p[0]]); return p; };
/** Finds items in free text, "نص كيلو جبنه و2 زيت", in the order they were written. */
export function find(text) { const out = []; for (const w of norm(text).split(/[ ،,\n]+/)) { const i = ITEMS.find((i) => [norm(i.n), 'ال' + norm(i.n), 'و' + norm(i.n)].includes(w)); if (i && !out.includes(i)) out.push(i); } return out; }
export const unknown = (text) => text.split(/[،,\n]+/).map((x) => x.trim()).filter((x) => x && !find(x).length);
/** Two groups, normal then cold. Each is ordered by swapping until the walk stops shrinking. */
export function order(L) {
  const len = (o) => { let at = IN, d = 0; for (const i of o) { d += bfs(at).D[i.at]; at = i.at; } return d + bfs(at).D[OUT]; }; let o = [...L].sort((a, b) => a.cold - b.cold || a.k - b.k || a.y - b.y), c = len(o);
  for (let go = true; go;) { go = false; for (let i = 0; i < o.length; i++) for (let j = i + 1; j < o.length; j++) for (const t of [[...o.slice(0, i), ...o.slice(i, j + 1).reverse(), ...o.slice(j + 1)], (() => { const m = [...o]; m.splice(j, 0, m.splice(i, 1)[0]); return m; })(), (() => { const m = [...o]; m.splice(i, 0, m.splice(j, 1)[0]); return m; })()]) { if (t.some((x, q) => q && t[q - 1].cold && !x.cold)) continue; const d = len(t); if (d < c) { o = t; c = d; go = true; } } } return { o, steps: c, typed: len(L) };
}
export function path(o) { let at = IN; const L = []; for (const i of o) { L.push(leg(at, i.at)); at = i.at; } L.push(leg(at, OUT)); return L; }
