// A small generator: each machine needs more power at the moment it starts than while it runs. Order decides whether the breaker trips.
export const L = { fridge: ['تلاجة عرض', 400, 1200], freeze: ['ديب فريزر', 300, 1000], ac: ['تكييف 1.5 حصان', 1300, 3200], light: ['إضاءة', 250, 250], pos: ['كاشير وراوتر', 120, 120], cam: ['كاميرات', 60, 60], pump: ['موتور مية', 750, 2200], oven: ['ميكروويف', 1100, 1300] };
export const seed = () => ({ v: 1, cap: 3500, order: ['light', 'pos', 'cam', 'fridge', 'freeze', 'pump', 'ac', 'oven'], off: ['oven'], fuel: 12 });
/** Start the list one by one; a machine that would trip the breaker is left out. */
export function start(d) {
  let run = 0, peak = 0; const S = []; for (const k of d.order) { if (d.off.includes(k)) { S.push({ k, s: 'off', run }); continue; } const at = run + L[k][2]; if (at > d.cap) { S.push({ k, s: 'trip', at, run, over: at - d.cap }); continue; } run += L[k][1]; peak = Math.max(peak, at); S.push({ k, s: 'on', at, run }); }
  return { S, run, peak, ok: S.every((x) => x.s !== 'trip') };
}
/** Largest jump first keeps the peak lowest (jump = starting minus running). */
export const best = (d) => [...d.order].sort((a, b) => (d.off.includes(a) - d.off.includes(b)) || (L[b][2] - L[b][1]) - (L[a][2] - L[a][1]));
export const litres = (d, r = start(d)) => .5 + r.run / 1000 * .45; // petrol per hour, a rough figure for a small generator
