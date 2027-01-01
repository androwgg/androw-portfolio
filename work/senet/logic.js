// Senet. The real rules are lost; these follow a common modern reconstruction (after Kendall), with five pieces a side.
export const HOUSE = { 15: 'بيت البعث', 26: 'بيت الجمال', 27: 'بيت المية', 28: 'التلات حقايق', 29: 'رع أتوم', 30: 'بيت حورس' };
export const seed = () => ({ v: 1, B: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [i + 1, i % 2 ? 1 : 0])), out: [0, 0], turn: 0, roll: null, log: 'ارمي العصيان وابدأ', win: null });
export const toss = (r = Math.random) => { const s = [0, 1, 2, 3].map(() => +(r() < .5)), n = s.reduce((a, b) => a + b, 0); return { s, n: n || 5, again: n === 1 || n === 4 || n === 0 }; };
const safe = (B, p, who) => p >= 28 && p !== 30 ? true : p === 27 ? false : B[p - 1] === who || B[p + 1] === who;
/** Where a piece on p lands with n, or null. 31 means it leaves the board. */
export function land(B, who, p, n) {
  const t = p + n, foe = 1 - who; if (p === 28) return n === 3 ? 31 : null; if (p === 29) return n === 2 ? 31 : null; if (p === 30) return 31; if (p === 26 && n === 5) return 31; if (p === 27) return n === 4 ? 31 : null;
  if (p < 26 && t > 26) return null; if (t > 30 || B[t] === who) return null; if (B[t] === foe && safe(B, t, foe)) return null;
  for (let q = p + 1; q < t - 1; q++) if (q < 26 && B[q] === foe && B[q + 1] === foe && B[q + 2] === foe && q + 2 < t) return null; return t;
}
export const moves = (d, who = d.turn, n = d.roll?.n) => !n ? [] : Object.keys(d.B).map(Number).filter((p) => d.B[p] === who).map((p) => ({ p, t: land(d.B, who, p, n) })).filter((m) => m.t !== null);
const rebirth = (B) => { let q = 15; while (B[q] !== undefined) q--; return q; };
export function play(d, m) {
  const who = d.turn, foe = B(d, m.t); delete d.B[m.p]; let say = '';
  if (m.t === 31) { d.out[who]++; say = who ? 'الكمبيوتر خرّج قطعة' : 'خرّجت قطعة'; } else { if (foe !== undefined) { d.B[m.p >= 26 ? rebirth(d.B) : m.p] = foe; say = 'اتبادلوا الأماكن'; } d.B[m.t] = who; if (m.t === 27) { delete d.B[27]; d.B[rebirth(d.B)] = who; say = 'وقع في المية ورجع لبيت البعث'; } }
  if (d.out[who] === 5) { d.win = who; d.log = who ? 'الكمبيوتر كسب' : 'كسبت، ورحلتك كملت'; d.roll = null; return d; } const again = d.roll.again; d.roll = null; if (!again) d.turn = 1 - who; d.log = (say ? say + '. ' : '') + (d.turn ? 'دور الكمبيوتر' : again && !who ? 'ليك رمية كمان' : 'دورك'); return d;
}
const B = (d, t) => d.B[t];
export function skip(d) { const again = d.roll?.again; d.roll = null; if (!again) d.turn = 1 - d.turn; d.log = 'مفيش حركة. ' + (d.turn ? 'دور الكمبيوتر' : 'دورك'); return d; }
/** Computer: leave the board, then swap a piece that is far along, then stop on 26, stay paired, never step into the water by choice. */
export function think(d) { const M = moves(d); if (!M.length) return null; const val = ({ p, t }) => { if (t === 31) return 100; let v = t * .5; if (d.B[t] === 0) v += 12 + t * .5; if (t === 26) v += 18; if (t === 27) v -= 60; if (t >= 28) v += 4; if (d.B[t - 1] === 1 || d.B[t + 1] === 1) v += 6; if (d.B[p - 1] === 1 || d.B[p + 1] === 1) v -= 3; return v; }; return M.sort((a, b) => val(b) - val(a))[0]; }
/** Squares run along the first row, back along the second, and along the third. */
export const cell = (n) => { const r = Math.floor((n - 1) / 10), c = (n - 1) % 10; return [r, r === 1 ? 9 - c : c]; };
