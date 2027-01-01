// Sunrise light in the Great Temple of Abu Simbel. Axis 100.55 degrees from north (Shaltout and Belmonte 2005), sanctuary about 56 m behind the door.
import { Mesh } from '../_kit/gl.js';
export const LAT = 22.337, AXIS = 100.55, DEPTH = 56, R = Math.PI / 180;
export const seed = () => ({ v: 1, day: 53, min: 2 });
/** Sun declination in degrees (Spencer 1971). */
export function decl(day) { const g = 2 * Math.PI * (day - 1) / 365; return (.006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2 * g) + .000907 * Math.sin(2 * g) - .002697 * Math.cos(3 * g) + .00148 * Math.sin(3 * g)) / R; }
/** Height and bearing of the sun, minutes after it shows over the eastern hills (0.75 degrees up, 0.35 before the air bends the light). */
export function sun(day, min) { const d = decl(day) * R, l = LAT * R, H0 = -Math.acos((Math.sin(.35 * R) - Math.sin(l) * Math.sin(d)) / (Math.cos(l) * Math.cos(d))), H = H0 + min / 4 * R, sa = Math.sin(l) * Math.sin(d) + Math.cos(l) * Math.cos(d) * Math.cos(H), alt = Math.asin(sa), az = Math.acos((Math.sin(d) - sa * Math.sin(l)) / (Math.cos(alt) * Math.cos(l))); return { alt: alt / R, az: H > 0 ? 360 - az / R : az / R }; }
// Doorways on the way in: distance from the front, half width, height of the opening above the sanctuary floor.
export const DOOR = [[0, 1.5, 5.2], [19, 1.6, 4.6], [31, 1.65, 4.2], [42, 1.9, 4], [50, 2.4, 3.8]];
export const HALL = [[0, 19, 8, 7.5], [19, 31, 5.5, 6], [31, 42, 6.5, 5], [42, DEPTH + 1, 3.2, 4.4]]; // from, to, half width, height
export const GOD = [['بتاح', -1.95], ['آمون رع', -.62], ['رمسيس التاني', .62], ['رع حور آختي', 1.75]];
/** How far the beam gets, where it lands across the back wall (north is plus), and who it touches. */
export function beam(day, min) {
  const s = sun(day, min), t = Math.tan((s.az - AXIS) * R), fall = Math.tan(s.alt * R); let lo = -DOOR[0][1], hi = DOOR[0][1], deep = DEPTH, top = DOOR[0][2];
  for (const [x, w, h] of DOOR.slice(1)) { const a = Math.max(lo, -w - t * x), b = Math.min(hi, w - t * x); const hh = Math.min(top, h + fall * x); if (a >= b || hh - fall * x <= 0) { deep = x; lo = hi = 0; break; } lo = a; hi = b; top = hh; }
  const end = deep < DEPTH ? Math.min(deep, top / fall) : Math.min(DEPTH, top / fall), at = [lo + t * DEPTH, hi + t * DEPTH], in_ = end >= DEPTH;
  return { ...s, end, in: in_, at, lit: in_ ? GOD.map(([n, x]) => Math.min(at[1], x + .5) - Math.max(at[0], x - .5) > .25 ? n : null).filter(Boolean) : [], t, fall };
}
export const reach = (day) => { let n = 0; for (let m = 0; m < 60; m++) if (beam(day, m).lit.length > 1) n++; return n; };
export function build(d) {
  const m = new Mesh(), b = beam(d.day, d.min), rock = '#c48a52', dark = '#9a6336', fl = '#b67c46', X = (x) => 20 - x, c = 'x';
  m.quad([-60, -.02, -50], [-60, -.02, 50], [90, -.02, 50], [90, -.02, -50], '#d9a869'); // cliff kept low behind, cut away above the halls
  m.box([X(0) - 31, 0, -24], [62, 11, 28], rock).box([X(0) - 31, 0, 24], [62, 11, 28], rock).box([X(DEPTH) - 7, 0, 0], [8, 11, 22], rock);
  for (const [a, z, w, h] of HALL) { m.box([X((a + z) / 2), 0, 0], [z - a, .12, w * 2], fl); for (const q of [-1, 1]) m.box([X((a + z) / 2), 0, q * (w + (10 - w) / 2)], [z - a, h + 1.6, 10 - w], dark); }
  for (const [x, w, h] of DOOR) for (const q of [-1, 1]) { const H = HALL.find(([a, z]) => x >= a && x < z), W = H[2]; if (W > w) m.box([X(x), 0, q * (w + (W - w) / 2)], [.9, h + 1.4, W - w], '#dda566'); }
  for (let i = 0; i < 4; i++) for (const q of [-1, 1]) { const x = X(4.4 + i * 3.7); m.box([x, 0, q * 3], [1.5, 7, 1.5], '#dda566').box([x, 0, q * 2.2], [.9, 5.2, .6], '#edc08a').ball([x, 5.5, q * 2.2], .5, '#edc08a', undefined, 10); }
  for (let i = 0; i < 2; i++) for (const q of [-1, 1]) m.box([X(23 + i * 4), 0, q * 2.5], [1.3, 5.6, 1.3], '#dda566');
  GOD.forEach(([n, z], i) => { const on = b.lit.includes(n), C = on ? '#ffe9a6' : '#7d5230', x = X(DEPTH) + .9; m.box([x - .4, 0, -z], [1.5, 1, .95], C).box([x - .65, 1, -z], [.7, 1.3, .85], C).ball([x - .6, 2.65, -z], .36, C, undefined, 12); if (i === 3) m.ball([x - .6, 3.25, -z], .3, C, undefined, 12); else m.box([x - .6, 2.9, -z], [.35, .7, .35], C); });
  for (const [i, z] of [-15, -7.6, 7.6, 15].entries()) { const x = X(0) + 3.4, C = '#e0a765'; m.box([x - 1.6, 0, z], [2.6, 15, 6.6], rock).box([x, 0, z], [4.6, 1.6, 5.8], C).box([x - .3, 1.6, z], [2.6, 4, 4.6], C).box([x - 1, 5.6, z], [2, i === 1 ? 1.2 : 5, 4.8], C); if (i !== 1) m.ball([x - .7, 12, z], 1.55, C, undefined, 14).box([x - .9, 12.8, z], [1.7, 2.2, 2.2], C); }
  for (const q of [-1, 1]) m.box([X(0) + 1.6, 0, q * 3], [1.6, 9, 2.2], rock); m.box([X(0) + .6, 9, 0], [2, 6, 8.2], rock).ball([X(0) + 2, 11.4, 0], 1.1, '#edc08a', undefined, 14);
  const g = [1, .82, .25], e = b.end, L = (x, w, h) => [X(x), Math.max(.16, h - b.fall * x), -(w + b.t * x)], lo = -DOOR[0][1], hi = DOOR[0][1], T = Math.min(DOOR[0][2], 3.4), A = L(-46, lo, T), B = L(-46, hi, T), E = L(e, lo, T), F = L(e, hi, T); if (d.min >= 0) { m.quad([A[0], .2, A[2]], [B[0], .2, B[2]], [F[0], .2, F[2]], [E[0], .2, E[2]], '#ffcf3d'); for (let i = 0; i < 3; i++) { const w = lo + (hi - lo) * (i + .5) / 3, a = L(-46, w, T), z = L(e, w, T); m.tube(a, z, .1, '#ffd84a', undefined, .1, 8); } }
  return m;
}
