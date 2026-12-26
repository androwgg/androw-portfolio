// Five-a-side match and league table. The clock is kept as a start time, so it stays right in a sleeping tab. No DOM here.
export const HALF = 20 * 60;
export const TEAMS = [{ id: 1, n: 'شبرا', c: '#e23b2e' }, { id: 2, n: 'الجيزة', c: '#2f7de1' }, { id: 3, n: 'حلوان', c: '#f2b705' }, { id: 4, n: 'المنيا', c: '#18a35b' }];
export const el = (m, now) => Math.min(HALF, m.el + (m.at ? (now - m.at) / 1000 : 0));
export const left = (m, now) => Math.max(0, HALF - el(m, now));
export const clock = (s) => { s = Math.ceil(s); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
export function toggle(m, now) { if (m.over) return; if (m.at) { m.el = el(m, now); m.at = null; } else if (left(m, now) > 0) m.at = now; }
export function half(m, now) { if (m.over) return false; m.el = 0; m.at = null; if (m.h === 1) { m.h = 2; m.fouls = [0, 0]; return true; } m.over = true; return true; }
export const minute = (m, now) => Math.floor(el(m, now) / 60) + 1 + (m.h - 1) * (HALF / 60);
export function goal(m, i, now) { if (m.over) return false; m.g[i]++; m.ev.push({ k: 'g', i, m: minute(m, now) }); return true; }
export function foul(m, i, now) { if (m.over) return 0; m.fouls[i]++; m.ev.push({ k: 'f', i, m: minute(m, now) }); return m.fouls[i]; }
/** Takes back the last goal or foul. A foul from the first half does not touch the second half count. */
export function undo(m) { const e = m.ev.pop(); if (!e) return null; if (e.k === 'g') m.g[e.i]--; else m.fouls[e.i] = Math.max(0, m.fouls[e.i] - 1); return e; }
/** Points, then goal difference, then goals for, then the match between the two. */
export function table(res) {
  const r = TEAMS.map((t) => ({ t, p: 0, w: 0, d: 0, l: 0, f: 0, a: 0, pts: 0 })), by = (id) => r.find((x) => x.t.id === id); for (const m of res) { const A = by(m.a), B = by(m.b), [x, y] = m.g; A.p++; B.p++; A.f += x; A.a += y; B.f += y; B.a += x; if (x === y) { A.d++; B.d++; A.pts++; B.pts++; } else { const [W, L] = x > y ? [A, B] : [B, A]; W.w++; W.pts += 3; L.l++; } }
  const face = (x, y) => { const m = res.find((z) => (z.a === x && z.b === y) || (z.a === y && z.b === x)); return m ? (m.a === x ? m.g[0] - m.g[1] : m.g[1] - m.g[0]) : 0; }; return r.sort((x, y) => y.pts - x.pts || (y.f - y.a) - (x.f - x.a) || y.f - x.f || face(y.t.id, x.t.id) || x.t.id - y.t.id);
}
export const match = (a, b) => ({ a, b, g: [0, 0], fouls: [0, 0], h: 1, el: 0, at: null, over: false, ev: [] });
export function close(d) { if (!d.m.over) return false; d.res.push({ a: d.m.a, b: d.m.b, g: d.m.g }); const n = d.fix.shift(); d.m = n ? match(...n) : null; return true; }
export const seed = () => ({ v: 1, view: 'match', res: [{ a: 1, b: 3, g: [4, 2] }, { a: 2, b: 4, g: [1, 1] }, { a: 1, b: 4, g: [2, 3] }], fix: [[3, 2], [3, 4]], m: { ...match(1, 2), g: [3, 2], fouls: [2, 4], h: 2, el: 742, ev: [{ k: 'g', i: 0, m: 6 }, { k: 'g', i: 1, m: 11 }, { k: 'g', i: 0, m: 19 }, { k: 'g', i: 1, m: 24 }, { k: 'g', i: 0, m: 31 }] } });
