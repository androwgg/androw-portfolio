// A drawing repeated around the centre, mirrored every other slice. Strokes are kept as points so the page can redraw at any size.
export const INK = ['#ff7a59', '#ffd166', '#5ce0c6', '#7fb7ff', '#ff9ac6', '#f7f3ea'], BG = { night: ['ليل', '#101010'], paper: ['ورق', '#f7f0e0'], sea: ['بحر', '#0c2f3a'] };
/** Ready drawing so the first view is never empty. */
export function first() { const S = [], petal = (r0, r1, a, c, w, n = 24) => { const p = []; for (let i = 0; i <= n; i++) { const q = i / n, r = r0 + (r1 - r0) * q, b = a * Math.sin(Math.PI * q ** .8); p.push([r * Math.cos(b), r * Math.sin(b)].map((v) => Math.round(v * 1e3) / 1e3)); } S.push({ c, w, p }); }, dot = (r, b, c, w) => S.push({ c, w, p: [[r * Math.cos(b), r * Math.sin(b)].map((v) => Math.round(v * 1e3) / 1e3)] }); petal(.3, .97, .39, 0, 12); petal(.36, .86, .27, 1, 8); petal(.42, .74, .15, 5, 5); petal(.1, .5, .39, 2, 10); petal(.1, .34, .24, 4, 7); petal(.02, .2, .36, 1, 6); dot(.9, .39, 3, 26); dot(.78, .39, 2, 16); dot(.69, .39, 1, 10); dot(.57, 0, 0, 18); return S; }
export const seed = () => ({ v: 1, n: 8, mir: 1, c: 0, w: 8, bg: 'night', S: first() });
/** All copies of a point: n turns, plus their mirror images. */
export function copies(x, y, n, mir) { const o = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); o.push([x * c - y * s, x * s + y * c]); if (mir) o.push([x * c + y * s, x * s - y * c]); } return o; }
/** Drop points that add nothing, so long strokes stay light. */
export function thin(p, e = .004) { if (p.length < 3) return p; const o = [p[0]]; for (let i = 1; i < p.length - 1; i++) { const a = o.at(-1); if (Math.hypot(p[i][0] - a[0], p[i][1] - a[1]) > e * 2) o.push(p[i]); } o.push(p.at(-1)); return o; }
export const ok = (S) => Array.isArray(S) && S.every((s) => INK[s.c] && s.w > 0 && Array.isArray(s.p));
export const add = (d, p) => { const t = thin(p).map((q) => q.map((v) => Math.round(v * 1e3) / 1e3)); if (!t.length) return false; d.S.push({ c: d.c, w: d.w, p: t }); if (d.S.length > 200) d.S.shift(); return true; };
