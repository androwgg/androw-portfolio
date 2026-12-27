// Pipe puzzle: grow a random tree of pipes over the whole bed, then twist every piece. No DOM here.
// a piece is four bits: 1 up, 2 right, 4 down, 8 left
export const DIR = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]];
export const turn = (m, n = 1) => { for (let i = 0; i < n; i++) m = ((m << 1) & 15) | (m >> 3); return m; };
export const ends = (m) => (m & 1) + (m >> 1 & 1) + (m >> 2 & 1) + (m >> 3 & 1);
const rng = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const size = (lv) => Math.min(7, 4 + Math.floor((lv - 1) / 2));
/** Same level number, same garden. The answer is kept so a hint is always right. */
export function make(lv) {
  const n = size(lv), r = rng(lv * 7919 + 13), sol = Array(n * n).fill(0), src = Math.floor(n / 2), seen = new Set([src]), open = [src];
  while (seen.size < n * n) { const i = r() < 0.72 ? open.length - 1 : Math.floor(r() * open.length), c = open[i], x = c % n, y = (c - x) / n, go = DIR.filter(([a, b]) => x + a >= 0 && x + a < n && y + b >= 0 && y + b < n && !seen.has((y + b) * n + x + a) && (ends(sol[c]) < 3)); if (!go.length) { open.splice(i, 1); if (!open.length) for (const q of seen) open.push(q); if (open.every((q) => ends(sol[q]) >= 3)) break; continue; } const [a, b, out, inn] = go[Math.floor(r() * go.length)], t = (y + b) * n + x + a; sol[c] |= out; sol[t] |= inn; seen.add(t); open.push(t); }
  sol[src] |= 1; // the tap comes in from the top
  const p = sol.map((m) => turn(m, Math.floor(r() * 4))); if (p.every((m, i) => m === sol[i])) p[0] = turn(p[0]);
  return { n, src, sol, p };
}
/** Every cell the water reaches, and how far it travelled. */
export function flow(g) { const { n, p, src } = g, at = new Map(); if (!(p[src] & 1)) return at; at.set(src, 0); const q = [src]; while (q.length) { const c = q.shift(), x = c % n, y = (c - x) / n; for (const [a, b, out, inn] of DIR) { const X = x + a, Y = y + b, t = Y * n + X; if (X < 0 || Y < 0 || X >= n || Y >= n || !(p[c] & out) || !(p[t] & inn) || at.has(t)) continue; at.set(t, at.get(c) + 1); q.push(t); } } return at; }
export const pots = (g) => g.sol.map((m, i) => (ends(m) === 1 && i !== g.src ? i : -1)).filter((i) => i >= 0);
export const won = (g) => { const f = flow(g); return pots(g).every((i) => f.has(i)); };
export const hint = (g) => { const f = flow(g); const bad = g.p.map((m, i) => (m === g.sol[i] ? -1 : i)).filter((i) => i >= 0); return bad.sort((a, b) => (f.has(b) ? 1 : 0) - (f.has(a) ? 1 : 0))[0] ?? -1; };
export const seed = () => ({ v: 1, lv: 3, best: 3, moves: 0, done: false, g: make(3) });
