// Delivery zones as hand-drawn polygons. The first zone that holds the point wins; outside them all, no delivery.
import { town, dijkstra } from '../_kit/town.js';
export const T = town({ w: 13, h: 8, seed: 33 }), SHOP = T.nodes[41], DIST = dijkstra(T, SHOP); export const COL = ['#e07a5f', '#3d9a8b', '#e9b44c', '#5b7db1', '#b56576'];
const [sx, sy] = T.P[SHOP], ring = (r, k) => Array.from({ length: k }, (_, i) => { const a = i / k * Math.PI * 2, q = r * (1 + .16 * Math.sin(i * 2.3)); return [Math.round(Math.max(6, Math.min(T.W - 6, sx + Math.cos(a) * q))), Math.round(Math.max(6, Math.min(T.H - 6, sy + Math.sin(a) * q * .86)))]; });
export const seed = () => ({ v: 1, Z: [{ id: 1, n: 'جنب المحل', p: 15, min: 0, c: 0, g: ring(130, 9) }, { id: 2, n: 'وسط البلد', p: 25, min: 100, c: 1, g: ring(245, 11) }, { id: 3, n: 'الأطراف', p: 45, min: 250, c: 2, g: ring(395, 13) }], O: [[250, 170, 90], [520, 420, 60], [880, 120, 310], [90, 540, 400]] });
export function inside(g, x, y) { let c = false; for (let i = 0, j = g.length - 1; i < g.length; j = i++) { const [xi, yi] = g[i], [xj, yj] = g[j]; if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
export function quote(Z, x, y, total = 0) { const z = Z.find((k) => inside(k.g, x, y)); return z ? { z, ok: total >= z.min, miss: Math.max(0, z.min - total), fee: z.p } : null; }
/** Drops points that barely bend the line, so a hand-drawn loop keeps its shape with few corners (Douglas-Peucker). */
export function slim(p, e = 9) { if (p.length < 3) return p; const [a, b] = [p[0], p.at(-1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let m = 0, k = 0; p.forEach((q, i) => { const d = L < 2 ? Math.hypot(q[0] - a[0], q[1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / L; if (d > m) { m = d; k = i; } }); return m > e ? [...slim(p.slice(0, k + 1), e).slice(0, -1), ...slim(p.slice(k), e)] : [a, b]; }
export const area = (g) => Math.abs(g.reduce((a, [x, y], i) => { const [X, Y] = g[(i + 1) % g.length]; return a + x * Y - X * y; }, 0)) / 2;
export const cover = (Z) => T.nodes.filter((i) => Z.some((z) => inside(z.g, ...T.P[i]))).length / T.nodes.length;
