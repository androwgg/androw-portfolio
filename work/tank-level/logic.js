// A roof tank over one day, in ten-minute steps: people use water, the street supply goes off, the pump tops the tank up.
export const seed = () => ({ v: 1, cap: 1000, people: 5, each: 140, offFrom: 9, offFor: 9, low: 40, auto: true, pump: 25, at: 12 });
// How a home spreads its water over the day (share of each hour).
const USE = [1, .5, .5, .5, 1.5, 4, 8, 8, 6, 4, 4, 4, 5, 5, 5, 4, 4, 5, 6, 7, 6, 5, 3, 2]; const SUM = USE.reduce((a, b) => a + b, 0);
export const supply = (d, h) => { const a = d.offFrom, b = a + d.offFor; return !((h >= a && h < b) || (h + 24 >= a && h + 24 < b)); };
export function day(d) {
  let l = d.cap * .9, on = false, short = 0, used = 0, runs = 0, empty = null; const S = [];
  for (let i = 0; i < 288; i++) { // one day to settle, one day to report
    const h = (i / 6) % 24, u = d.people * d.each * USE[Math.floor(h)] / SUM / 6, w = supply(d, h);
    if (d.auto) { if (!w) on = false; else if (l < d.cap * d.low / 100) on = true; else if (l >= d.cap * .98) on = false; if (w && !on && within(d, h) && l < d.cap * .95) on = true; } else on = w && h >= 7 && h < 8;
    if (on) l = Math.min(d.cap, l + d.pump * 10); const give = Math.min(l, u); l -= give;
    if (i >= 144) { used += u; short += u - give; if (u - give > .01 && empty === null) empty = h; if (on && !S.at(-1)?.on) runs++; S.push({ h, l, on, w }); }
  }
  return { S, short, used, empty, runs, low: S.reduce((a, x) => (x.l < a.l ? x : a)) };
}
/** Two hours before the cut: fill up now, even if the tank is not low yet. */
export const within = (d, h) => { const k = (d.offFrom - h + 24) % 24; return d.offFor > 0 && k > 0 && k <= 2; };
/** Smallest tank that gets the home through this cut. */
export const need = (d) => { for (let c = 250; c <= 5000; c += 250) if (!day({ ...d, cap: c }).short) return c; return null; };
