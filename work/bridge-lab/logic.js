// A pin-jointed truss solved by stiffness: joints, members, a truck, and the pull or push in every member.
export const COLS = 9, ROWS = 4, U = 1; // grid of joints, road on row 0 (bottom), spans 8 units of 4 metres
export const key = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]) ? `${a}|${b}` : `${b}|${a}`;
export const parse = (k) => k.split('|').map((p) => p.split(',').map(Number));
const road = Array.from({ length: COLS - 1 }, (_, i) => key([i, 0], [i + 1, 0]));
export const SAMPLES = { warren: ['مثلثات', [[1, 1, 3, 1], [3, 1, 5, 1], [5, 1, 7, 1], [0, 0, 1, 1], [1, 1, 2, 0], [2, 0, 3, 1], [3, 1, 4, 0], [4, 0, 5, 1], [5, 1, 6, 0], [6, 0, 7, 1], [7, 1, 8, 0], [1, 0, 1, 1], [3, 0, 3, 1], [5, 0, 5, 1], [7, 0, 7, 1]]], arch: ['قوس', [[0, 0, 1, 1], [1, 1, 2, 2], [2, 2, 3, 2], [3, 2, 4, 2], [4, 2, 5, 2], [5, 2, 6, 2], [6, 2, 7, 1], [7, 1, 8, 0], [1, 0, 1, 1], [2, 0, 2, 2], [3, 0, 3, 2], [4, 0, 4, 2], [5, 0, 5, 2], [6, 0, 6, 2], [7, 0, 7, 1], [2, 0, 1, 1], [2, 2, 3, 0], [3, 2, 4, 0], [5, 2, 4, 0], [6, 2, 5, 0], [6, 0, 7, 1]]], bare: ['الطريق بس', []] };
export const from = (L) => L.map(([a, b, c, e]) => key([a, b], [c, e]));
export const seed = () => ({ v: 1, M: from(SAMPLES.warren[1]), load: 20, at: 4, steel: 1 });
export const len = (k) => { const [a, b] = parse(k); return Math.hypot(a[0] - b[0], a[1] - b[1]) * 4; };
export const cost = (d) => Math.round(d.M.reduce((a, k) => a + len(k), 0) * 900 * d.steel);
export function solve(d, at = d.at) {
  const M = [...road, ...d.M], J = new Map(); for (const k of M) for (const p of parse(k)) if (!J.has(String(p))) J.set(String(p), J.size); const n = J.size * 2, K = Array.from({ length: n }, () => new Float64Array(n + 1));
  const E = M.map((k) => { const [a, b] = parse(k), i = J.get(String(a)), j = J.get(String(b)), dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), c = dx / L, s = dy / L, v = [-c, -s, c, s], D = [2 * i, 2 * i + 1, 2 * j, 2 * j + 1]; for (let p = 0; p < 4; p++) for (let q = 0; q < 4; q++) K[D[p]][D[q]] += v[p] * v[q] / L; return { k, v, D, L }; });
  const F = (x, w) => { const a = Math.max(0, Math.min(8, x)), i = Math.min(7, Math.floor(a)), f = a - i; K[2 * J.get(`${i},0`) + 1][n] -= w * (1 - f); K[2 * J.get(`${i + 1},0`) + 1][n] -= w * f; };
  F(at - .5, d.load / 2); F(at + .5, d.load / 2); for (let i = 1; i < 8; i++) F(i, .6);
  for (const q of [2 * J.get('0,0'), 2 * J.get('0,0') + 1, 2 * J.get('8,0') + 1]) { K[q].fill(0); for (let r = 0; r < n; r++) K[r][q] = 0; K[q][q] = 1; }
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(K[r][c]) > Math.abs(K[p][c])) p = r; if (Math.abs(K[p][c]) < 1e-7) return { ok: false, loose: [...J.keys()][Math.floor(c / 2)], J, E: [], U: null }; [K[c], K[p]] = [K[p], K[c]]; for (let r = 0; r < n; r++) if (r !== c && K[r][c]) { const f = K[r][c] / K[c][c]; for (let q = c; q <= n; q++) K[r][q] -= f * K[c][q]; } }
  const X = K.map((r, i) => r[n] / r[i]), cap = 80 * d.steel; for (const e of E) { e.f = e.D.reduce((a, q, i) => a + e.v[i] * X[q], 0) / e.L; const lim = e.f < 0 ? cap / Math.max(1, e.L * .8) : cap; e.use = Math.abs(e.f) / lim; }
  const w = E.reduce((a, e) => e.use > a.use ? e : a); return { ok: true, J, E, U: X, worst: w, fail: w.use > 1 };
}
/** Drive the whole way across and keep the worst moment. */
export function cross(d) { let b = null; for (let x = 0; x <= 8.001; x += .5) { const r = solve(d, x); if (!r.ok) return { ok: false, loose: r.loose }; if (!b || r.worst.use > b.use) b = { use: r.worst.use, k: r.worst.k, x, f: r.worst.f }; } return { ok: true, ...b, hold: Math.floor(d.load / b.use) }; }
