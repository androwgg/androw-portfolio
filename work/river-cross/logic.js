// The wolf, the goat and the clover. State: side of each (0 near, 1 far) and what is in the boat. No DOM here.
export const T = { wolf: 'الديب', goat: 'المعزة', clover: 'البرسيم' }, K = Object.keys(T);
export const danger = (d, side = 1 - d.me) => { const on = K.filter((k) => d.at[k] === side && d.boat !== k); return on.includes('goat') && on.includes('wolf') ? 'الديب أكل المعزة' : on.includes('goat') && on.includes('clover') ? 'المعزة أكلت البرسيم' : null; };
export function load(d, k) { if (d.lost || won(d)) return null; if (d.boat === k) { d.boat = null; return null; } if (d.at[k] !== d.me) return `${T[k]} على البر التاني`; d.boat = k; return null; }
export function cross(d) { if (d.lost || won(d)) return; d.past.push([d.me, { ...d.at }, d.boat, d.n]); const k = d.boat; d.me = 1 - d.me; if (k) d.at[k] = d.me; d.boat = null; d.n++; d.lost = danger(d, 1 - d.me); if (won(d)) d.best = Math.min(d.best || 99, d.n); }
export const won = (d) => d.me === 1 && K.every((k) => d.at[k] === 1);
export function undo(d) { const p = d.past.pop(); if (!p) return; [d.me, d.at, d.boat, d.n] = p; d.boat = null; d.lost = null; }
/** Shortest way out from here: breadth-first over at most 16 states. */
export function hint(d) { const start = [d.me, ...K.map((k) => d.at[k])], q = [[start, []]], seen = new Set([start.join('')]); while (q.length) { const [s, path] = q.shift(); if (s.every((x) => x === 1)) return path; for (const k of [null, ...K]) { const i = k ? K.indexOf(k) + 1 : 0; if (k && s[i] !== s[0]) continue; const n = [...s]; n[0] = 1 - s[0]; if (k) n[i] = n[0]; const at = Object.fromEntries(K.map((x, j) => [x, n[j + 1]])); if (seen.has(n.join('')) || danger({ me: n[0], at, boat: null })) continue; seen.add(n.join('')); q.push([n, [...path, k]]); } } return null; }
export const fresh = (d) => Object.assign(d, { me: 0, at: { wolf: 0, goat: 0, clover: 0 }, boat: null, n: 0, lost: null, past: [] });
export const seed = () => fresh({ v: 1, best: 0 });
