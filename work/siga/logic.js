// Siga on nine points: three stones each, slide along a line, make three in a row away from home. No DOM here.
export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
export const NEXT = [[1, 3, 4], [0, 2, 4], [1, 4, 5], [0, 4, 6], [0, 1, 2, 3, 5, 6, 7, 8], [2, 4, 8], [3, 4, 7], [4, 6, 8], [4, 5, 7]];
const HOME = { 1: 2, 2: 0 }; // index in LINES of each side's starting row
export const winner = (b) => { for (let i = 0; i < 8; i++) { const [x, y, z] = LINES[i]; if (b[x] && b[x] === b[y] && b[y] === b[z] && HOME[b[x]] !== i) return { p: b[x], line: LINES[i] }; } return null; };
export const moves = (b, p) => b.flatMap((v, i) => v === p ? NEXT[i].filter((j) => !b[j]).map((j) => [i, j]) : []);
export const play = (b, [i, j]) => { const c = [...b]; c[j] = c[i]; c[i] = 0; return c; };
function score(b, p, turn, depth, a, z) { const w = winner(b); if (w) return w.p === p ? 100 + depth : -100 - depth; if (!depth) return (b[4] === p ? 2 : b[4] ? -2 : 0) + moves(b, p).length * 0.1 - moves(b, 3 - p).length * 0.1; const m = moves(b, turn); if (!m.length) return turn === p ? -50 : 50; const mine = turn === p; let v = mine ? -999 : 999; for (const x of m) { const q = score(play(b, x), p, 3 - turn, depth - 1, a, z); if (mine) { v = Math.max(v, q); a = Math.max(a, v); } else { v = Math.min(v, q); z = Math.min(z, v); } if (a >= z) break; } return v; }
export function think(b, p, depth, avoid = []) { const l = moves(b, p).map((m) => { const n = play(b, m); return { m, s: score(n, p, 3 - p, depth - 1, -999, 999) - (avoid.includes(n.join('')) ? 0.7 : 0) }; }).sort((a, b) => b.s - a.s); return l[0]?.m || null; }
export const START = [2, 2, 2, 0, 0, 0, 1, 1, 1];
export function move(d, m) { d.past.push(d.b.join('')); d.past = d.past.slice(-12); d.b = play(d.b, m); d.last = m; d.n++; const w = winner(d.b), stuck = !moves(d.b, 3 - d.turn).length; if (w || stuck) { d.over = w ? w.p : d.turn; d[d.over === 1 ? 'w' : 'l']++; } else d.turn = 3 - d.turn; }
export const fresh = (d) => Object.assign(d, { b: [...START], turn: 1, over: 0, n: 0, past: [], last: null });
export const seed = () => ({ v: 1, b: [...START], turn: 1, over: 0, n: 0, past: [], last: null, w: 0, l: 0, lv: 3 });
