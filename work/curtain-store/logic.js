// Curtains from the window size. Centimetres. No DOM here.
export const FB = { linen: ['كتان', 280, 320, '#d8ccb2', '#b8a987', 0.45], velvet: ['قطيفة', 140, 260, '#5b2333', '#431524', 0.06], voile: ['شيفون', 300, 140, '#f6f2ea', '#d9d2c4', 0.8], black: ['بلاك أوت', 280, 380, '#4a5a56', '#37443f', 0], stripe: ['قطن مقلّم', 160, 190, '#cfd9d2', '#6c8b86', 0.3] }; // name, roll width, price per metre, colours, light through
export const FULL = [[1.5, 'خفيفة'], [2, 'وسط'], [2.5, 'كشكشة تقيلة']], TO = { sill: ['لحد الشباك', 10], below: ['تحت الشباك', 25], floor: ['لحد الأرض', 0] };
const SIDE = 20, ABOVE = 15, HEM = 25, SEW = 60;
export const rod = (d) => d.w + 2 * SIDE;
export const drop = (d) => d.to === 'floor' ? d.h + d.up + ABOVE - 1 : d.h + ABOVE + TO[d.to][1];
/** Wide rolls are turned on their side when the height fits; otherwise the cloth is joined from full drops. */
export function cloth(d) { const [, roll, price] = FB[d.fb], flat = rod(d) * d.full + 40, cut = drop(d) + HEM; if (cut <= roll) return { how: 'turn', m: Math.ceil(flat / 10) / 10, n: 0, cost: Math.ceil(flat / 10) / 10 * price }; const n = Math.ceil(flat / roll), m = Math.ceil(n * cut / 10) / 10; return { how: 'join', m, n, cost: m * price }; }
export function price(d) { const c = cloth(d), sew = rod(d) / 100 * d.full * SEW, r = d.rod ? 180 + rod(d) / 100 * 140 : 0, fit = d.fit ? 200 : 0; return { ...c, cost: Math.round(c.cost), sew: Math.round(sew), rod: Math.round(r), fit, sum: Math.round(c.cost) + Math.round(sew) + Math.round(r) + fit }; }
/** Share of daylight left in the room, from how far the curtain is drawn. */
export const light = (d) => { const t = FB[d.fb][5] ** (d.full / 2 || 1), cover = Math.min(1, (1 - d.open) * 1.02); return Math.round(100 * (1 - cover * (1 - t))); };
export const seed = () => ({ v: 1, w: 160, h: 130, up: 90, fb: 'linen', full: 2, to: 'floor', open: 0.45, rod: true, fit: true });
