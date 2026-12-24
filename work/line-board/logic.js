// Production line rules. No DOM here. Time is in minutes from the start of an 8-hour shift.
export const SHIFT = 480, IDEAL = 5, GOAL = 4; // boxes a minute: what the machine can do, and what the plan asks for
export const WHY = { jam: 'كرتون محشور', mat: 'خامة خلصت', change: 'تغيير مقاس', mech: 'عطل ميكانيكي', clean: 'تنضيف' };
/** Runs the line minute by minute. Nothing is made while it is stopped. */
export function tick(d, mins = 1) { for (let i = 0; i < mins && d.t < SHIFT; i++) { const hr = Math.floor(d.t / 60), x = (d.hours[hr] ??= { made: 0, bad: 0 }); if (!d.stop) { const m = d.t % 5 < 2 ? 5 : 4; x.made += m; if (d.t % 11 === 3) x.bad += 1; } d.t++; } return d; }
export function stop(d, why) { if (d.stop || d.t >= SHIFT) return false; d.stop = { why, from: d.t }; return true; }
export function start(d) { if (!d.stop) return null; const s = { ...d.stop, to: d.t }; d.stops.push(s); d.stop = null; return s; }
const len = (s, t) => (s.to ?? t) - s.from;
export function figures(d) {
  const made = d.hours.reduce((a, h) => a + h.made, 0), bad = d.hours.reduce((a, h) => a + h.bad, 0), all = [...d.stops, ...(d.stop ? [d.stop] : [])], down = all.reduce((a, s) => a + len(s, d.t), 0), run = d.t - down;
  const avail = d.t ? run / d.t : 0, speed = run ? made / (run * IDEAL) : 0, good = made ? (made - bad) / made : 0, due = d.t * GOAL;
  return { made, bad, down, run, avail, speed, good, oee: avail * speed * good, due, diff: made - due, goal: SHIFT * GOAL, end: d.t ? Math.round(made + (made / d.t) * (SHIFT - d.t)) : 0 };
}
/** Stop reasons, longest total first. */
export function reasons(d) { const m = {}; for (const s of [...d.stops, ...(d.stop ? [d.stop] : [])]) { m[s.why] ??= { why: s.why, min: 0, n: 0 }; m[s.why].min += len(s, d.t); m[s.why].n++; } return Object.values(m).sort((a, b) => b.min - a.min); }
export function seed() {
  const d = { v: 1, t: 0, hours: [], stops: [], stop: null };
  for (const [why, from, to] of [['clean', 0, 6], ['jam', 71, 75], ['mat', 112, 131], ['jam', 168, 173], ['change', 215, 229], ['jam', 262, 266]]) { tick(d, from - d.t); stop(d, why); tick(d, to - d.t); start(d); }
  return tick(d, 318 - d.t);
}
