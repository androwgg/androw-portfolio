// Where copies live and which accident reaches them. A copy survives only if nothing in the accident touches it.
export const K = {
  pc: ['جهاز الشغل', { place: 'shop', on: true, every: 0 }], disk: ['هارد موصول بالجهاز', { place: 'shop', on: true, every: 1 }], usb: ['فلاشة في الدرج', { place: 'shop', on: false, every: 7 }], home: ['هارد في البيت', { place: 'home', on: false, every: 7 }], sync: ['مجلد متزامن أونلاين', { place: 'cloud', on: true, every: 0, mirror: true }], cloud: ['نسخة أونلاين بتاريخ كل يوم', { place: 'cloud', on: false, every: 1, locked: true }] };
export const H = { fire: ['حريق في المحل', (k) => k.place === 'shop'], theft: ['سرقة الجهاز واللي جنبه', (k) => k.place === 'shop'], virus: ['فيروس فدية', (k) => k.on], oops: ['موظف مسح الملف من 3 أيام', (k) => k.on || k.mirror], spoil: ['الهارد تلف', (k, id) => id === 'pc' || id === 'disk'], net: ['حساب الأونلاين اتسرق', (k) => k.place === 'cloud' && !k.locked] };
export const seed = () => ({ v: 1, have: ['pc', 'disk', 'sync'], hit: null });
/** Days of work lost: the newest surviving copy decides. A file deleted days ago needs a copy older than the mistake. */
export function run(have, hit) {
  const f = H[hit][1], left = have.filter((id) => !f(K[id][1], id)); if (!left.length) return { left, lost: null }; const age = Math.min(...left.map((id) => hit === 'oops' ? Math.max(3, K[id][1].every) : K[id][1].every)); return { left, lost: left.includes('pc') && hit !== 'oops' ? 0 : age };
}
export const all = (have) => Object.fromEntries(Object.keys(H).map((h) => [h, run(have, h)]));
/** 3 copies, 2 places, 1 offline or locked. */
export const rule = (have) => ({ three: have.length >= 3, two: new Set(have.map((h) => K[h][1].place)).size >= 2, one: have.some((h) => !K[h][1].on && K[h][1].place !== 'shop') });
/** The cheapest single addition that leaves no accident fatal. */
export const advise = (have) => { const bad = (h) => Object.values(all(h)).filter((x) => x.lost === null).length, now = bad(have); if (!now) return null; return ['usb', 'home', 'cloud'].filter((x) => !have.includes(x)).map((x) => [x, bad([...have, x])]).sort((a, b) => a[1] - b[1]).find((x) => x[1] < now)?.[0] || null; };
