// Turns a small drawing into a chart: rows, stitches per colour and how much yarn each one needs.
export const YARN = [['كريمي', '#f6ece0', '4'], ['نبيتي', '#a62639', 'x'], ['زيتي', '#5d7a3a', 'o'], ['كحلي', '#27406e', 'v'], ['خردلي', '#d99a22', '/'], ['بمبي', '#e58fa3', '+']];
export const KIND = { sc: ['كروشيه حشو', 4.2, 1, 1], dc: ['كروشيه عمود', 6.4, 1, .55], cross: ['تطريز كانفاه', 1.25, 1, 1], knit: ['تريكو', 2.4, 1, 1.3] }; // cm of yarn in one stitch, width, rows-per-width ratio
export const PIC = { rose: ['وردة', 15, `...............
.....55555.....
...551155155...
..5511155115...
..5115551115...
..5115115515...
...511155115...
...55111155....
.....5555......
......22.......
..22..22..22...
.2222.22.2222..
..222222222....
......22.......
......22.......`], cat: ['قطة', 15, `...............
..3.........3..
..33.......33..
..333333333333.
..333333333333.
..334433334433.
..334433334433.
..333333333333.
..333335533333.
..33333553333..
...333333333...
....33333333...
...3333333333..
...3333333333..
...............`], tile: ['بلاطة', 12, `344444444443
413333333314
431144441134
431411114134
434115511434
434151151434
434151151434
434115511434
431411114134
431144441134
413333333314
344444444443`] };
export const parse = (t, w) => t.split('\n').map((r) => [...r.padEnd(w, '.').slice(0, w)].map((c) => c === '.' ? 0 : +c));
export const seed = () => ({ v: 1, G: parse(PIC.rose[2], 15), c: 1, kind: 'sc', gauge: 20, rep: 1, row: 0 });
export const blank = (w, hh) => Array.from({ length: hh }, () => Array(w).fill(0));
export function size(d, w) { const W = Math.max(6, Math.min(30, w)); d.G = Array.from({ length: W }, (_, y) => Array.from({ length: W }, (_, x) => d.G[y]?.[x] ?? 0)); d.row = Math.min(d.row, W - 1); }
export function fill(G, x, y, c) { const o = G[y][x]; if (o === c) return 0; let n = 0; const S = [[x, y]]; while (S.length) { const [a, b] = S.pop(); if (G[b]?.[a] !== o) continue; G[b][a] = c; n++; S.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); } return n; }
export const mirror = (G) => G.map((r) => r.map((c, x) => x < r.length / 2 ? c : r[r.length - 1 - x]));
/** Stitches per colour for all repeats, and the yarn in metres with a tenth extra. */
export function need(d) { const k = KIND[d.kind], n = YARN.map(() => 0); d.G.flat().forEach((c) => { n[c]++; }); const s = d.rep ** 2, per = k[1] * 20 / d.gauge; return n.map((q, i) => ({ i, n: q * s, m: Math.ceil(q * s * per * 1.1 / 100 * 10) / 10 })).filter((x) => x.n); }
export const dims = (d) => { const st = d.G[0].length * d.rep, r = d.G.length * d.rep; return [st / d.gauge * 10, r / d.gauge / KIND[d.kind][3] * 10].map((x) => Math.round(x * 10) / 10); };
/** One row read the way it is worked: odd rows from the right, even rows from the left. Row 0 is the bottom. */
export function read(d, i) { const r = [...d.G[d.G.length - 1 - i]]; if (i % 2 === 0) r.reverse(); const o = []; for (const c of r) { if (o.length && o.at(-1)[0] === c) o.at(-1)[1]++; else o.push([c, 1]); } return o; }
