// Islamic star patterns by polygons in contact: two rays leave the middle of every tile edge and stop where they meet.
const PI = Math.PI;
export const GRID = { sq: ['مربعات', 4], hex: ['مسدسات', 6], oct: ['مثمنات ومربعات', 8] }, PAL = { nile: ['فيروزي', '#0e5a5e', '#f3d9a0', '#d8703a', '#15787c'], fes: ['أزرق', '#f4ead2', '#173f7a', '#c9952c', '#dfd0aa'], brick: ['طوب', '#8c3420', '#f6dfb8', '#173b3f', '#a8452c'], ink: ['حبر', '#16150f', '#e9dcc0', '#b3402e', '#2a281f'] };
export const seed = () => ({ v: 1, grid: 'oct', ang: 67, size: 120, w: 9, pal: 'nile', weave: 1, show: 0 });
export const poly = (n, cx, cy, r, a = 0) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(a + i / n * 2 * PI), cy + r * Math.sin(a + i / n * 2 * PI)]);
/** Tiles covering a w by h area, every edge of length `e`. */
export function tiles(g, e, w, h) {
  const o = []; if (g === 'sq') { const r = e / Math.SQRT2; for (let y = e / 2; y < h + e; y += e) for (let x = e / 2; x < w + e; x += e) o.push(poly(4, x, y, r, PI / 4)); }
  if (g === 'hex') { const dx = e * Math.sqrt(3), dy = e * 1.5; for (let j = 0, y = 0; y < h + e * 2; y += dy, j++) for (let x = j % 2 ? dx / 2 : 0; x < w + dx; x += dx) o.push(poly(6, x, y, e, PI / 6)); }
  if (g === 'oct') { const s = e * (1 + Math.SQRT2), R = e / 2 / Math.sin(PI / 8); for (let y = s / 2; y < h + s; y += s) for (let x = s / 2; x < w + s; x += s) { o.push(poly(8, x, y, R, PI / 8)); o.push(poly(4, x + s / 2, y + s / 2, e / Math.SQRT2, 0)); } }
  return o;
}
export function hit(p, a, q, b) { const d = Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b); if (Math.abs(d) < 1e-9) return null; const t = ((q[0] - p[0]) * Math.sin(b) - (q[1] - p[1]) * Math.cos(b)) / d, u = ((q[0] - p[0]) * Math.sin(a) - (q[1] - p[1]) * Math.cos(a)) / d; return t > 1e-6 && u > 1e-6 ? [p[0] + t * Math.cos(a), p[1] + t * Math.sin(a), t + u] : null; }
/** Star of one tile. `ang` is the contact angle in degrees, measured from the edge. */
export function star(P, ang) {
  const n = P.length, cx = P.reduce((a, p) => a + p[0], 0) / n, cy = P.reduce((a, p) => a + p[1], 0) / n, A = ang * PI / 180, M = P.map((p, i) => { const q = P[(i + 1) % n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], e = Math.atan2(q[1] - p[1], q[0] - p[0]); const inn = Math.atan2(cy - m[1], cx - m[0]), s = Math.sin(inn - e) > 0 ? 1 : -1; return { m, r: [e + s * A, e + PI - s * A] }; });
  return M.map((a, i) => { const b = M[(i + 1) % n], h = hit(a.m, a.r[0], b.m, b.r[1]); return h ? [a.m, [h[0], h[1]], b.m] : null; }).filter(Boolean);
}
export const points = (P, ang) => star(P, ang).flatMap(([a, b]) => [a, b]);
export const names = (g, ang) => `${GRID[g][1]} روس${ang < 45 ? '، مفرودة' : ang < 62 ? '، متوازنة' : '، مدببة'}`;
