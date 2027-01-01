// Devices on network zones. An infection spreads inside a zone, and across zones only where a rule lets it.
export const ZONES = { work: 'شبكة الشغل', guest: 'واي فاي الزباين', things: 'الكاميرات والأجهزة' };
export const seed = () => ({ v: 1, start: 'guest1', rules: { guest: false, things: false }, dev: [
  { id: 'pos', n: 'الكاشير', z: 'work', val: 5, weak: 0 }, { id: 'srv', n: 'الحسابات', z: 'work', val: 5, weak: 0 }, { id: 'laptop', n: 'لابتوب المدير', z: 'work', val: 3, weak: 1 }, { id: 'print', n: 'الطابعة', z: 'work', val: 1, weak: 2 }, { id: 'cam', n: 'الكاميرات', z: 'work', val: 2, weak: 3 }, { id: 'tv', n: 'الشاشة', z: 'work', val: 1, weak: 3 }, { id: 'guest1', n: 'موبايل زبون', z: 'work', val: 0, weak: 2 }, { id: 'guest2', n: 'لابتوب زبون', z: 'work', val: 0, weak: 2 }] });
/** Zones a zone may open connections to: itself, and the work zone if its rule is on. */
const reach = (d, a, b) => a === b || (b === 'work' && a !== 'work' && d.rules[a]) || (a === 'work' && b === 'things');
/** Weak devices fall at once; updated ones need the attack to come from two places. Returns rounds of spread. */
export function spread(d) { const hit = new Map([[d.start, 0]]); for (let r = 1; r < 8; r++) { const add = d.dev.filter((x) => { if (hit.has(x.id)) return false; const from = d.dev.filter((y) => hit.has(y.id) && hit.get(y.id) < r && reach(d, y.z, x.z)).length; return from >= (x.weak ? 1 : 2); }); if (!add.length) break; add.forEach((x) => hit.set(x.id, r)); } return hit; }
export const damage = (d) => { const h = spread(d); return d.dev.filter((x) => h.has(x.id)).reduce((a, x) => a + x.val, 0); };
export const worst = (d) => Math.max(...d.dev.map((x) => damage({ ...d, start: x.id })));
export const best = (d) => { const m = { guest1: 'guest', guest2: 'guest', cam: 'things', tv: 'things', print: 'things' }; d.dev.forEach((x) => { x.z = m[x.id] || 'work'; }); d.rules = { guest: false, things: false }; };
