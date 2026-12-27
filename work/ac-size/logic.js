// Cooling load for one room, the nearest unit on the market, and what a month costs. Rules of thumb, no DOM here.
export const UNIT = [[1.5, 12000, 24500], [2.25, 18000, 32000], [3, 24000, 41000], [4, 30000, 54000], [5, 36000, 63000]]; // horsepower, BTU/h, example price
export const SUN = { no: ['ضل', 1], am: ['شمس الصبح', 1.06], pm: ['شمس العصر', 1.14] };
export function load(d) { const base = d.a * 600 * (d.h / 2.8), roof = d.top ? 0.15 : 0, people = Math.max(0, d.p - 2) * 600, kit = d.kit ? 3000 : 0; const walls = base * (SUN[d.sun][1] - 1), up = base * roof; return { base, walls, up, people, kit, sum: base + walls + up + people + kit }; }
export function pick(b) { const u = UNIT.find((x) => x[1] >= b * 0.97); if (u) return { n: 1, hp: u[0], btu: u[1], price: u[2] }; const h = UNIT.find((x) => x[1] * 2 >= b * 0.97) || UNIT[4]; const n = Math.max(2, Math.ceil(b / h[1])); return { n, hp: h[0], btu: h[1], price: h[2] * n }; }
/** Monthly kWh: heat to move over the hours it runs, divided by how well the unit moves it. */
export const kwh = (d, b, inv) => b * 0.62 * d.hr * 30 / (inv ? 13.5 : 9.8) / 1000;
export function plan(d) { const l = load(d), u = pick(l.sum), a = kwh(d, l.sum, false), b = kwh(d, l.sum, true), extra = u.price * 0.22, save = (a - b) * d.kw * 6; return { l, u, plain: a * d.kw, inv: b * d.kw, extra, years: save > 0 ? extra / save : Infinity }; }
export const seed = () => ({ v: 1, a: 20, h: 2.8, sun: 'pm', top: true, p: 3, kit: false, hr: 9, kw: 1.95 });
