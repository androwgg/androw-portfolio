// A tiny neural network reader: split the ink into digits, centre each one the way the training pictures were, then classify.
import model from './model.js';
const b64 = (s) => Int8Array.from(atob(s), (c) => c.charCodeAt(0)), W = model.w.map(([k, s]) => Float32Array.from(b64(s), (v) => v * k)), H = model.h;
export const ACC = model.acc, TESTED = model.n;
/** x: 196 values from 0 to 1. Returns the ten probabilities and the hidden layer. */
export function classify(x) { const h = new Float32Array(H), z = new Float32Array(10); for (let j = 0; j < H; j++) { let s = W[1][j]; for (let i = 0; i < 196; i++) s += x[i] * W[0][i * H + j]; h[j] = Math.max(0, s); } for (let k = 0; k < 10; k++) { let s = W[3][k]; for (let j = 0; j < H; j++) s += h[j] * W[2][j * 10 + k]; z[k] = s; } const m = Math.max(...z), e = Array.from(z, (v) => Math.exp(v - m)), t = e.reduce((a, b) => a + b); return { p: e.map((v) => v / t), h: Array.from(h) }; }
/** Groups ink that touches, joins parts stacked above each other, and returns boxes from left to right. */
export function split(a, w, h) {
  const lab = new Int32Array(w * h), B = []; let n = 0; const st = [];
  for (let i = 0; i < w * h; i++) { if (a[i] < 40 || lab[i]) continue; n++; const b = { x0: w, x1: 0, y0: h, y1: 0, n: 0, id: [n] }; st.push(i); lab[i] = n; while (st.length) { const q = st.pop(), x = q % w, y = (q - x) / w; b.n++; if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy, k = Y * w + X; if (X >= 0 && Y >= 0 && X < w && Y < h && a[k] >= 40 && !lab[k]) { lab[k] = n; st.push(k); } } } B.push(b); }
  const big = Math.max(0, ...B.map((b) => b.y1 - b.y0)); let L = B.filter((b) => b.n > 12 && Math.max(b.y1 - b.y0, b.x1 - b.x0) > big * .12).sort((p, q) => p.x0 - q.x0); const out = [];
  for (const b of L) { const l = out[out.length - 1], ov = l ? Math.min(l.x1, b.x1) - Math.max(l.x0, b.x0) : -1; if (l && ov > Math.min(l.x1 - l.x0, b.x1 - b.x0) * .45) { l.x0 = Math.min(l.x0, b.x0); l.x1 = Math.max(l.x1, b.x1); l.y0 = Math.min(l.y0, b.y0); l.y1 = Math.max(l.y1, b.y1); l.id.push(...b.id); } else out.push({ ...b, id: [...b.id] }); }
  return { boxes: out, lab };
}
/** Scales one digit into a 20 by 20 box, centres its weight in 28 by 28, then averages down to 14 by 14. */
export function shrink(a, w, b, lab) {
  const bw = b.x1 - b.x0 + 1, bh = b.y1 - b.y0 + 1, k = 20 / Math.max(bw, bh), g = new Float32Array(784), ow = Math.max(1, Math.round(bw * k)), oh = Math.max(1, Math.round(bh * k)), t = new Float32Array(400); let sx = 0, sy = 0, sum = 0;
  for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) { let s = 0, n = 0; const x0 = b.x0 + x / k, x1 = b.x0 + (x + 1) / k, y0 = b.y0 + y / k, y1 = b.y0 + (y + 1) / k; for (let Y = Math.floor(y0); Y < Math.max(Math.floor(y0) + 1, y1); Y++) for (let X = Math.floor(x0); X < Math.max(Math.floor(x0) + 1, x1); X++) { n++; const i = Y * w + X; if (X <= b.x1 && Y <= b.y1 && (!lab || b.id.includes(lab[i]))) s += a[i]; } const v = s / n / 255; t[y * 20 + x] = v; sx += x * v; sy += y * v; sum += v; }
  const ox = Math.round(13.5 - sx / sum), oy = Math.round(13.5 - sy / sum); for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) { const X = x + ox, Y = y + oy; if (X >= 0 && Y >= 0 && X < 28 && Y < 28) g[Y * 28 + X] = t[y * 20 + x]; }
  const o = new Float32Array(196); for (let y = 0; y < 28; y++) for (let x = 0; x < 28; x++) o[(y >> 1) * 14 + (x >> 1)] += g[y * 28 + x] / 4; return o;
}
export function read(a, w, h) { const { boxes, lab } = split(a, w, h); return boxes.map((b) => { const x = shrink(a, w, b, lab), r = classify(x), d = r.p.indexOf(Math.max(...r.p)); return { box: b, x, d, c: r.p[d], ...r }; }); }
