// Pour sort: each glass holds four; pour only onto the same colour or into an empty glass. No DOM here.
export const CAP = 4, NAME = ['برتقال', 'فراولة', 'جوافة', 'قصب', 'كركديه', 'مانجو', 'عنب', 'تمر'], COL = ['#f28c28', '#e0364a', '#f3b7a6', '#9cc53b', '#7d1337', '#ffc72c', '#4a4f8c', '#6b3d20'];
export const top = (g) => g[g.length - 1];
export const run = (g) => { let n = 0; while (n < g.length && g[g.length - 1 - n] === top(g)) n++; return n; };
export const can = (t, a, b) => a !== b && t[a].length > 0 && t[b].length < CAP && (!t[b].length || top(t[b]) === top(t[a]));
export function pour(t, a, b) { const c = t.map((g) => [...g]); let n = Math.min(run(c[a]), CAP - c[b].length); while (n--) c[b].push(c[a].pop()); return c; }
export const pure = (g) => g.length === CAP && run(g) === CAP;
export const won = (t) => t.every((g) => !g.length || pure(g));
const key = (t) => t.map((g) => g.join('')).sort().join('|');
/** Depth-first with the most promising pours first. Returns the list of pours, or null if stuck. */
export function solve(t, limit = 20000) { const seen = new Set(); let left = limit; const go = (s) => { if (won(s)) return []; if (left-- <= 0) return null; const k = key(s); if (seen.has(k)) return null; seen.add(k); const m = []; for (let a = 0; a < s.length; a++) { if (!s[a].length || pure(s[a])) continue; let empty = false; for (let b = 0; b < s.length; b++) { if (!can(s, a, b)) continue; if (!s[b].length) { if (empty || run(s[a]) === s[a].length) continue; empty = true; } m.push([a, b, s[b].length ? s[b].length + (CAP - s[b].length >= run(s[a]) ? 5 : 0) : 0]); } } m.sort((x, y) => y[2] - x[2]); for (const [a, b] of m) { const r = go(pour(s, a, b)); if (r) return [[a, b], ...r]; } return null; }; return go(t); }
export const colors = (lv) => Math.min(8, 3 + Math.ceil(lv / 2));
export function level(lv) { let s = lv * 7919 + 13; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, n = colors(lv); for (;;) { const a = Array.from({ length: n * CAP }, (_, i) => i / CAP | 0); for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } const t = [...Array.from({ length: n }, (_, i) => a.slice(i * CAP, i * CAP + CAP)), [], []]; if (!t.some(pure) && solve(t)) return t; } }
export const start = (d, lv) => Object.assign(d, { lv, t: level(lv), past: [], n: 0 });
export const seed = () => start({ v: 1, top: 3 }, 3);
