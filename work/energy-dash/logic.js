// A factory day in kilowatts: when each machine runs decides the peak. No DOM here.
export const M = [['oven', 'فرن', 85], ['press', 'مكابس', 60], ['comp', 'كومبروسور', 45], ['chill', 'تبريد', 35]].map(([k, n, kw]) => ({ k, n, kw }));
export const BASE = 18, FIX = 65, RATE = 2.2; // lights and offices; pounds per kW of peak per month; pounds per kWh
export const on = (r, h) => (h - r.at + 24) % 24 < r.len;
/** One row per hour: the base load, then each machine. */
export const hours = (d) => Array.from({ length: 24 }, (_, h) => { const p = M.map((m) => on(d.run[m.k], h) ? m.kw : 0); return { h, base: BASE, p, t: BASE + p.reduce((a, b) => a + b, 0) }; });
export const peak = (d) => Math.max(...hours(d).map((x) => x.t));
export const kwh = (d) => hours(d).reduce((a, x) => a + x.t, 0);
export const over = (d) => hours(d).filter((x) => x.t > d.cap);
export const bill = (d) => ({ use: Math.round(kwh(d) * 26 * RATE), cap: Math.round(peak(d) * FIX) });
/** Tries every start hour for one machine at a time until nothing lowers the peak; hours stay inside opening time. */
export function best(d) { const c = structuredClone(d); for (let go = true; go;) { go = false; for (const m of M) { const r = c.run[m.k], was = [peak(c), over(c).length, r.at]; let top = was; for (let at = c.open; at + r.len <= c.close; at++) { r.at = at; const q = [peak(c), over(c).length, at]; if (q[0] < top[0] || (q[0] === top[0] && q[1] < top[1])) top = q; } r.at = top[2]; if (top[0] < was[0] || (top[0] === was[0] && top[1] < was[1])) go = true; } } return c; }
export const hr = (h) => { h = (h + 24) % 24; return `${h % 12 || 12} ${h < 12 ? 'ص' : 'م'}`; };
export const seed = () => ({ v: 1, cap: 200, open: 6, close: 24, run: { oven: { at: 8, len: 7 }, press: { at: 9, len: 6 }, comp: { at: 8, len: 9 }, chill: { at: 10, len: 8 } } });
