// Tile layout in centimetres. No DOM here.
export const SIZES = [{ id: '60', w: 60, l: 60, box: 4 }, { id: '40', w: 40, l: 40, box: 9 }, { id: '20', w: 20, l: 20, box: 25 }, { id: '120', w: 120, l: 60, box: 2 }, { id: 'w', w: 90, l: 15, box: 8 }];
const E = 0.01;
/** Widths of the pieces along one wall. "center" shares the cut between both ends. */
export function spans(W, T, center, half) {
  const rem = W % T; let first = T;
  if (center && rem > E) first = rem / 2 >= T / 4 ? rem / 2 : (rem + T) / 2;
  if (half) first = first > T / 2 + E ? first - T / 2 : first + T / 2;
  const o = []; let x = 0, w = first; while (x < W - E) { const c = Math.min(w, W - x); o.push(Math.round(c * 100) / 100); x += c; w = T; } return o;
}
export function layout({ w, l, size, center, brick }) {
  const z = SIZES.find((x) => x.id === size), o = []; let y = 0;
  spans(l, z.l, center).forEach((ph, i) => { let x = 0; for (const pw of spans(w, z.w, center, brick && i % 2 === 1)) { o.push({ x, y, w: pw, h: ph, cut: pw < z.w - E || ph < z.l - E }); x += pw; } y += ph; });
  return o;
}
/** How many whole tiles the offcuts come from: longest first, into the first tile with room. */
export function pack(list, T) { const bins = []; for (const p of [...list].sort((a, b) => b - a)) { const i = bins.findIndex((b) => b + p <= T + E); if (i < 0) bins.push(p); else bins[i] += p; } return bins.length; }
export function count(d) {
  const z = SIZES.find((x) => x.id === d.size), p = layout(d), cut = p.filter((x) => x.cut), side = cut.filter((x) => x.h >= z.l - E), end = cut.filter((x) => x.w >= z.w - E), corner = cut.length - side.length - end.length;
  const full = p.length - cut.length, tiles = full + pack(side.map((x) => x.w), z.w) + pack(end.map((x) => x.h), z.l) + corner, spare = Math.max(1, Math.ceil(tiles * 0.05)), boxes = Math.ceil((tiles + spare) / z.box), m2 = boxes * z.box * z.w * z.l / 1e4;
  const thin = cut.length ? Math.min(...cut.flatMap((x) => [x.w < z.w - E ? x.w : Infinity, x.h < z.l - E ? x.h : Infinity])) : null;
  return { z, p, full, cut: cut.length, tiles, spare, boxes, over: boxes * z.box - tiles, area: d.w * d.l / 1e4, m2, thin, bad: thin !== null && thin < Math.min(z.w, z.l) / 5, cost: m2 * d.price };
}
export const seed = () => ({ v: 1, w: 410, l: 365, size: '60', center: false, brick: false, look: 'baladi', price: 320 });
