// Sheet maths for ID photos: how many fit, where each one goes, and what part of the picture shows. No DOM here.
export const KIND = { c46: ['\u20664×6\u2069', 4, 6], pass: ['باسبور \u20663.5×4.5\u2069', 3.5, 4.5], us: ['5×5', 5, 5], mini: ['كارنيه \u20662.5×3\u2069', 2.5, 3] }; // cm
export const SHEET = { s1015: ['\u206610×15\u2069', 10, 15], s1318: ['\u206613×18\u2069', 13, 18], a4: ['A4', 21, 29.7] }, DPI = 300;
export const px = (cm) => Math.round(cm / 2.54 * DPI);
/** Best way to fill the sheet: try it upright and turned, keep the one that holds more. */
export function layout(d) {
  const [, w, h] = KIND[d.k], [, A, B] = SHEET[d.s], g = 0.2, m = 0.3;
  const tryIt = (W, H) => { const c = Math.floor((W - 2 * m + g) / (w + g)), r = Math.floor((H - 2 * m + g) / (h + g)); return { W, H, c, r, n: c * r, x0: (W - c * w - (c - 1) * g) / 2, y0: (H - r * h - (r - 1) * g) / 2 }; };
  const a = tryIt(A, B), b = tryIt(B, A), o = b.n > a.n ? b : a;
  return { ...o, w, h, at: Array.from({ length: o.n }, (_, i) => ({ x: o.x0 + (i % o.c) * (w + g), y: o.y0 + Math.floor(i / o.c) * (h + g) })) };
}
/** Source rectangle that fills a w by h frame. zoom 1 = just covers, fx and fy slide it between the edges. */
export function crop(iw, ih, w, h, zoom, fx, fy) { const k = Math.max(w / iw, h / ih) * zoom, sw = w / k, sh = h / k; return { sx: (iw - sw) * fx, sy: (ih - sh) * fy, sw, sh }; }
/** A print needs about 200 dots an inch before it looks soft. */
export const sharpness = (c, wcm) => { const dpi = c.sw / (wcm / 2.54); return { dpi: Math.round(dpi), ok: dpi >= 200 }; };
export const seed = () => ({ v: 1, k: 'c46', s: 's1015', z: 1.15, fx: 0.5, fy: 0.2, bw: false });
