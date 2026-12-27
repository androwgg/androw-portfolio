// Slide and merge with banknotes: two equal notes become the next one up. No DOM here.
export const NOTES = ['25 قرش', '50 قرش', '1', '5', '10', '20', '50', '100', '200'], WORTH = [0.25, 0.5, 1, 5, 10, 20, 50, 100, 200], N = 4;
const line = (i, dir) => Array.from({ length: N }, (_, j) => dir === 'left' ? i * N + j : dir === 'right' ? i * N + N - 1 - j : dir === 'up' ? j * N + i : (N - 1 - j) * N + i);
/** Cells hold note index + 1, 0 is empty. Each note merges once per move. */
export function slide(b, dir) { const o = Array(N * N).fill(0); let gain = 0; const hit = []; for (let i = 0; i < N; i++) { const c = line(i, dir), v = c.map((k) => b[k]).filter(Boolean); let p = 0; for (let j = 0; j < v.length; j++, p++) if (v[j] === v[j + 1] && v[j] < NOTES.length) { o[c[p]] = v[j] + 1; gain += WORTH[v[j]]; hit.push(c[p]); j++; } else o[c[p]] = v[j]; } return { b: o, gain, hit, moved: o.some((x, i) => x !== b[i]) }; }
export const stuck = (b) => ['left', 'right', 'up', 'down'].every((d) => !slide(b, d).moved);
export function drop(d, r = Math.random) { const e = d.b.flatMap((v, i) => v ? [] : [i]); if (!e.length) return; const i = e[r() * e.length | 0]; d.b[i] = r() < 0.88 ? 1 : 2; d.neu = i; }
export function move(d, dir, r) { const s = slide(d.b, dir); if (!s.moved) return false; d.past = { b: d.b, sum: d.sum }; d.b = s.b; d.sum += s.gain; d.hit = s.hit; d.best = Math.max(d.best, d.sum); drop(d, r); if (!d.won && d.b.includes(NOTES.length)) d.won = true; return true; }
export function undo(d) { if (d.past) { d.b = d.past.b; d.sum = d.past.sum; d.past = null; d.hit = []; d.neu = -1; } }
export const fresh = (d) => { Object.assign(d, { b: Array(16).fill(0), sum: 0, won: false, past: null, hit: [], neu: -1 }); drop(d); drop(d); return d; };
export const seed = () => ({ v: 1, best: 0, b: [1, 0, 0, 0, 2, 3, 0, 0, 3, 4, 1, 0, 5, 6, 4, 2], sum: 38, won: false, past: null, hit: [], neu: -1 });
