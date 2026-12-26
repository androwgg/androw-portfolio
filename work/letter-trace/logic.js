// Tracing letters. Every letter is a list of strokes on a 100 x 100 board, drawn right to left like handwriting. No DOM here.
const P = (d) => d.split(' ').map((x) => x.split(',').map(Number));
export const L = [
  { c: 'ا', n: 'ألف', w: 'أرنب', s: [P('50,16 50,84')], dots: [] },
  { c: 'ب', n: 'باء', w: 'بطة', s: [P('84,38 85,52 78,62 62,66 38,66 22,62 15,52 16,38')], dots: [[50, 84]] },
  { c: 'ت', n: 'تاء', w: 'تفاحة', s: [P('84,42 85,56 78,66 62,70 38,70 22,66 15,56 16,42')], dots: [[58, 30], [42, 30]] },
  { c: 'ث', n: 'ثاء', w: 'ثعلب', s: [P('84,46 85,60 78,70 62,74 38,74 22,70 15,60 16,46')], dots: [[60, 34], [40, 34], [50, 20]] },
  { c: 'ح', n: 'حاء', w: 'حصان', s: [P('28,32 38,24 52,25 66,31 77,30 58,34 40,44 29,58 30,74 42,86 60,88 76,82')], dots: [] },
  { c: 'ج', n: 'جيم', w: 'جمل', s: [P('28,32 38,24 52,25 66,31 77,30 58,34 40,44 29,58 30,74 42,86 60,88 76,82')], dots: [[55, 64]] },
  { c: 'د', n: 'دال', w: 'دب', s: [P('42,24 56,34 66,48 68,62 60,72 46,75 30,72')], dots: [] },
  { c: 'ر', n: 'راء', w: 'رمان', s: [P('60,32 64,46 62,60 54,72 42,81 28,86')], dots: [] },
  { c: 'س', n: 'سين', w: 'سمكة', s: [P('88,38 88,50 80,55 73,50 73,40 73,50 65,55 58,50 58,38 59,56 54,72 40,80 24,77 15,64 17,50')], dots: [] },
  { c: 'ن', n: 'نون', w: 'نحلة', s: [P('78,34 81,50 76,66 62,77 44,78 28,70 20,56 22,40')], dots: [[50, 34]] },
  { c: 'و', n: 'واو', w: 'وردة', s: [P('62,46 52,50 44,43 47,32 57,28 65,35 66,50 61,66 48,78 32,83')], dots: [] },
  { c: 'ل', n: 'لام', w: 'ليمون', s: [P('70,12 70,56 66,72 54,82 38,81 27,70 27,56')], dots: [] }];
export const NEAR = 9;
/** Evenly spaced points along a stroke, so "how much is covered" does not depend on where the corners are. */
export function walk(p, step = 3) { const o = [p[0]]; let left = step; for (let i = 1; i < p.length; i++) { let [ax, ay] = p[i - 1]; const [bx, by] = p[i]; let len = Math.hypot(bx - ax, by - ay); while (len >= left) { const t = left / len; ax += (bx - ax) * t; ay += (by - ay) * t; o.push([ax, ay]); len = Math.hypot(bx - ax, by - ay); left = step; } left -= len; } const e = p.at(-1), z = o.at(-1); if (Math.hypot(e[0] - z[0], e[1] - z[1]) > 0.5) o.push(e); return o; }
/** The finger may move on only along the path: it must be near one of the next few points. Returns the new place. */
export function follow(path, at, [x, y]) { let to = at; for (let i = at; i < Math.min(path.length, at + 6); i++) if (Math.hypot(path[i][0] - x, path[i][1] - y) <= NEAR) to = i + 1; return to; }
export const off = (path, at, [x, y]) => Math.min(...path.slice(Math.max(0, at - 4), at + 6).map(([a, b]) => Math.hypot(a - x, b - y))) > NEAR * 1.7;
export const dotHit = (l, got, [x, y]) => l.dots.findIndex(([a, b], i) => !got.includes(i) && Math.hypot(a - x, b - y) <= NEAR * 1.2);
/** 3 stars without slipping, 2 with one or two slips, 1 after that. */
export const stars = (slips) => slips === 0 ? 3 : slips <= 2 ? 2 : 1;
export function finish(d) { const c = L[d.i].c, n = stars(d.slip); d.best[c] = Math.max(d.best[c] || 0, n); d.done = n; return n; }
export function open(d, i) { d.i = (i + L.length) % L.length; d.at = 0; d.got = []; d.slip = 0; d.done = 0; }
export const seed = () => ({ v: 1, i: 1, at: 0, got: [], slip: 0, done: 0, best: {} });
