// Pairs game with drawn tiles. No DOM here.
export const SIZE = { s: [4, 3, 'سهل'], m: [4, 4, 'وسط'], l: [6, 4, 'صعب'] }, KINDS = 12;
function rnd(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
export function deal(d, seed) { const [c, r] = SIZE[d.sz], n = c * r / 2, q = rnd(seed % 2147483646 + 1), sh = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = q() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }; const k = sh(Array.from({ length: KINDS }, (_, i) => i)).slice(0, n); Object.assign(d, { t: sh([...k, ...k]), open: [], got: [], n: 0 }); return d; }
/** Returns 'one', 'pair', 'miss' or null when the tap does nothing. A miss stays open until clear(). */
export function flip(d, i) { if (d.open.length === 2 || d.open.includes(i) || d.got.includes(i)) return null; d.open.push(i); if (d.open.length < 2) return 'one'; d.n++; const [a, b] = d.open; if (d.t[a] !== d.t[b]) return 'miss'; d.got.push(a, b); d.open = []; if (done(d)) d.best[d.sz] = Math.min(d.best[d.sz] || 999, d.n); return 'pair'; }
export const clear = (d) => { if (d.open.length === 2) d.open = []; };
export const done = (d) => d.got.length === d.t.length;
export const seed = () => { const d = deal({ v: 1, sz: 'm', best: {} }, 77); for (const k of [d.t[0], d.t[5], d.t[10]]) d.got.push(...d.t.flatMap((x, i) => x === k && !d.got.includes(i) ? [i] : [])); d.n = 5; return d; };
