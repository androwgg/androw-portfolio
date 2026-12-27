// Snakes and ladders: the board, one throw, and whose turn is next. No DOM here.
export const UP = { 4: 25, 13: 46, 33: 49, 42: 63, 50: 69, 62: 81, 74: 92 }, DOWN = { 27: 5, 40: 3, 43: 18, 54: 31, 66: 45, 89: 53, 95: 77, 99: 41 };
/** Square number to board cell, the rows run back and forth. */
export const at = (n) => { const r = Math.floor((n - 1) / 10), c = (n - 1) % 10; return { x: r % 2 ? 9 - c : c, y: 9 - r }; };
/** One throw. You need the exact number to land on 100. */
export function move(from, roll) { const to = from + roll; if (to > 100) return { from, land: from, to: from, k: 'stay' }; const end = UP[to] ?? DOWN[to] ?? to; return { from, land: to, to: end, k: end > to ? 'up' : end < to ? 'down' : to === 100 ? 'win' : 'go' }; }
export function play(d, roll) { const m = move(d.p[d.t], roll); d.p[d.t] = m.to; d.n++; d.last = { who: d.t, roll, ...m }; if (m.to === 100) d.win = d.t; else if (roll !== 6) d.t = 1 - d.t; return m; }
export const seed = () => ({ v: 1, p: [38, 47], t: 0, n: 14, cpu: true, win: null, last: { who: 1, roll: 3, from: 44, land: 47, to: 47, k: 'go' } });
export const fresh = (cpu) => ({ v: 1, p: [0, 0], t: 0, n: 0, cpu, win: null, last: null });
