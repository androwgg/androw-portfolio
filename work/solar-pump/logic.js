// Hydraulic power, then the panels that deliver it in the sun hours available.
export const seed = () => ({ v: 1, level: 42, drop: 8, tank: 3, pipe: 110, m3: 120, sun: 6, panel: 550, cost: 9, pump: 60000, litre: 20 });
/** Friction in the pipe, Hazen-Williams with C = 140 (plastic). q in m3 per hour, d in mm, l in metres. */
export const friction = (q, dmm, l) => 10.67 * l * (q / 3600) ** 1.852 / (140 ** 1.852 * (dmm / 1000 * .94) ** 4.87);
export const SIZES = [1.1, 1.5, 2.2, 3, 4, 5.5, 7.5, 11, 15, 18.5, 22, 30, 37, 45, 55, 75, 90, 110];
export function design(d) {
  const q = d.m3 / d.sun, fr = friction(q, d.pipe, d.level + d.drop + 20), head = d.level + d.drop + d.tank + fr, hyd = q * head * 9.81 / 3600, shaft = hyd / .6, elec = shaft / .88, kw = SIZES.find((x) => x >= shaft * 1.1) || Math.ceil(shaft * 1.1), pv = elec / .75, n = Math.ceil(pv * 1000 / d.panel), v = q / 3600 / (Math.PI * (d.pipe / 1000 * .94) ** 2 / 4);
  const kwh = elec * d.sun, diesel = hyd * d.sun / (.6 * .3 * 10), money = n * d.panel * d.cost + d.pump, day = diesel * d.litre; return { q, fr, head, hyd, shaft, elec, kw, pv: n * d.panel / 1000, n, v, kwh, diesel, money, day, back: money / (day * 300 || 1) };
}
export const notes = (d, r) => [r.v > 2 ? `المية بتجري ${r.v.toFixed(1)} متر في الثانية، وده سريع على الماسورة. كبّر القطر.` : null, r.fr > r.head * .15 ? `الماسورة بتاكل ${r.fr.toFixed(1)} متر من الرفع لوحدها.` : null, r.kw >= 45 ? 'قدرة كبيرة. ممكن تقسمها على بيرين أو تزوّد ساعات التشغيل بحوض تخزين.' : null].filter(Boolean);
/** Share of the day's water at each hour, following a simple sine of the sun from 6 to 18. */
export const hours = (d) => { const w = Array.from({ length: 13 }, (_, i) => Math.max(0, Math.sin(Math.PI * i / 12)) ** 1.3), t = w.reduce((a, b) => a + b); return w.map((x) => x / t * d.m3); };
