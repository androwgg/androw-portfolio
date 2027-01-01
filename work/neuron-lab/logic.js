// A small multi-layer network with its own backpropagation (Adam, tanh, logistic loss). Nothing imported.
export const rng = (s) => () => (s = (s * 48271) % 2147483647) / 2147483647;
export function net(sizes, seed = 7) { const R = rng(seed), g = () => Math.sqrt(-2 * Math.log(R() || 1e-9)) * Math.cos(2 * Math.PI * R()); return { s: sizes, t: 0, W: sizes.slice(1).map((n, l) => Array.from({ length: n }, () => Array.from({ length: sizes[l] + 1 }, (_, i) => i === sizes[l] ? 0 : g() / Math.sqrt(sizes[l])))), M: null, V: null }; }
export function run(N, x) { const A = [x]; N.W.forEach((L, l) => { const a = A[l]; A.push(L.map((w) => { let z = w[a.length]; for (let i = 0; i < a.length; i++) z += w[i] * a[i]; return l === N.W.length - 1 ? 1 / (1 + Math.exp(-z)) : Math.tanh(z); })); }); return A; }
export const ask = (N, x, y) => run(N, [x, y]).at(-1)[0];
/** One pass over every point. Returns the average loss before the step. */
export function step(N, P, lr = 0.03) {
  const z = () => N.W.map((L) => L.map((w) => w.map(() => 0))); N.M ||= z(); N.V ||= z(); const G = z(); let loss = 0;
  for (const [x, y, c] of P) { const A = run(N, [x, y]), o = A.at(-1)[0]; loss -= Math.log(Math.max(1e-9, c ? o : 1 - o)); let d = [o - c]; for (let l = N.W.length - 1; l >= 0; l--) { const a = A[l]; N.W[l].forEach((w, j) => { for (let i = 0; i < a.length; i++) G[l][j][i] += d[j] * a[i] / P.length; G[l][j][a.length] += d[j] / P.length; }); if (l) d = a.map((v, i) => (1 - v * v) * N.W[l].reduce((s, w, j) => s + w[i] * d[j], 0)); } }
  N.t++; N.W.forEach((L, l) => L.forEach((w, j) => w.forEach((_, i) => { const g = G[l][j][i], m = N.M[l][j][i] = .9 * N.M[l][j][i] + .1 * g, v = N.V[l][j][i] = .999 * N.V[l][j][i] + .001 * g * g; w[i] -= lr * (m / (1 - .9 ** N.t)) / (Math.sqrt(v / (1 - .999 ** N.t)) + 1e-8); }))); return loss / P.length;
}
export const right = (N, P) => P.filter(([x, y, c]) => (ask(N, x, y) > .5) === !!c).length;
export const SHAPES = { ring: 'دايرة جوه دايرة', two: 'كومتين', xor: 'مربعات شطرنج', swirl: 'حلزون' };
export function make(k, seed = 3, n = 90) { const R = rng(seed + 11), j = () => (R() + R() - 1); return Array.from({ length: n }, (_, i) => { const c = i % 2; if (k === 'two') return [(c ? .45 : -.45) + j() * .3, (c ? .4 : -.4) + j() * .3, c]; if (k === 'xor') { const a = R() * 1.8 - .9, b = R() * 1.8 - .9; return [a + Math.sign(a) * .05, b + Math.sign(b) * .05, a * b > 0 ? 1 : 0]; } if (k === 'swirl') { const t = (i / n) * 3.1 + .35, a = t * 2.6 + c * Math.PI; return [Math.cos(a) * t * .27 + j() * .035, Math.sin(a) * t * .27 + j() * .035, c]; } const a = R() * 6.283, r = c ? .3 * Math.sqrt(R()) : .68 + j() * .14; return [Math.cos(a) * r, Math.sin(a) * r, c]; }); }
