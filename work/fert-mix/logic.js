// Cheapest blend that covers nitrogen, phosphate and potash. Small linear program solved by checking every corner.
/** name, N, P2O5, K2O percent, bag kg, sample price */
export const F = { urea: ['يوريا 46', 46, 0, 0, 50], an: ['نترات 33.5', 33.5, 0, 0, 50], as: ['سلفات نشادر', 20.6, 0, 0, 50], ssp: ['سوبر فوسفات', 0, 15, 0, 50], tsp: ['تربل فوسفات', 0, 46, 0, 50], dap: ['داب', 18, 46, 0, 50], sop: ['سلفات بوتاسيوم', 0, 0, 50, 50], npk: ['مركب 20-20-20', 20, 20, 20, 25] };
export const seed = () => ({ v: 1, need: [90, 30, 48], fed: 3, off: [], price: { urea: 1100, an: 980, as: 620, ssp: 480, tsp: 1750, dap: 1900, sop: 2300, npk: 1450 } });
const solve = (A, b) => { const n = b.length, M = A.map((r, i) => [...r, b[i]]); for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; if (Math.abs(M[p][c]) < 1e-9) return null; [M[c], M[p]] = [M[p], M[c]]; for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; } } return M.map((r, i) => r[n] / r[i]); };
/** Columns are fertilisers plus three "extra" variables, so covering more than needed is allowed. Any best answer uses at most three of them. */
export function best(need, price, off = []) {
  const K = Object.keys(F).filter((k) => !off.includes(k)), col = [...K.map((k) => ({ k, a: F[k].slice(1, 4).map((x) => x / 100), c: price[k] / F[k][4] })), ...[0, 1, 2].map((i) => ({ k: null, a: [0, 1, 2].map((j) => j === i ? -1 : 0), c: 0 }))]; let b = null;
  for (let i = 0; i < col.length; i++) for (let j = i + 1; j < col.length; j++) for (let l = j + 1; l < col.length; l++) { const S = [col[i], col[j], col[l]], x = solve([0, 1, 2].map((r) => S.map((s) => s.a[r])), need); if (!x || x.some((v) => v < -1e-7)) continue; const c = x.reduce((a, v, q) => a + v * S[q].c, 0); if (!b || c < b.cost - 1e-9) b = { cost: c, mix: S.map((s, q) => ({ k: s.k, kg: x[q] })).filter((m) => m.k && m.kg > .01) }; } return b;
}
export const gives = (mix) => [1, 2, 3].map((i) => mix.reduce((a, m) => a + m.kg * F[m.k][i] / 100, 0));
/** What you actually buy: whole bags for the whole land. */
export const bags = (mix, fed, price) => mix.map((m) => { const n = Math.ceil(m.kg * fed / F[m.k][4] - 1e-6); return { ...m, n, cost: n * price[m.k] }; }).sort((a, b) => b.cost - a.cost);
/** Price of one kilo of pure nutrient in each bag, which is the fair way to compare them. */
export const pure = (k, price, i) => F[k][i + 1] ? price[k] / (F[k][4] * F[k][i + 1] / 100) : null;
