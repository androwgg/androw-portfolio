// A shop fridge over 24 hours, minute by minute: the motor cools, a cut warms it, and time above 5 degrees adds up for the food.
export const SAFE = 5, FOOD = { milk: ['لبن وزبادي', 4], meat: ['لحوم وفراخ', 2], cheese: ['جبنة مطبوخة', 6], juice: ['عصير معلّب', 12] }; // hours above 5 before throwing away (shop rule, editable in a real system)
export const seed = () => ({ v: 1, cut: 13, len: 3, room: 32, set: 3, alarm: 6, wait: 10, full: 60, at: 16 });
export function run(d) {
  let t = d.set, over = 0, warm = null, alert = null; const S = [];
  for (let m = 0; m < 1440; m++) {
    const h = m / 60, off = h >= d.cut && h < d.cut + d.len, mass = 200 + d.full * 5; // fuller fridge warms slower
    if (off) t += (d.room - t) / mass; else if (t > d.set) t -= Math.min(t - d.set, .03 * (1 - d.full / 250));
    const x = t + (off ? 0 : .35 * Math.sin(m / 9)); if (x > SAFE) over++;
    if (x > d.alarm) { warm ??= m; if (alert === null && m - warm >= d.wait) alert = m; } else warm = null;
    S.push({ h, t: x, off, over });
  }
  return { S, over: over / 60, alert, max: Math.max(...S.map((x) => x.t)) };
}
/** What to do with each kind of food at a given minute. */
export const verdict = (r, m) => { const o = r.S[Math.min(1439, m)].over / 60; return Object.entries(FOOD).map(([k, [t, lim]]) => ({ k, t, lim, left: lim - o, s: o >= lim ? 'bin' : o >= lim * .6 ? 'soon' : 'ok' })); };
