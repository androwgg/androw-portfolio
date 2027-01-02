// Seven days, three parts each. Nobody is asked for a part they said they cannot do, and the load is shared by weight.
export const DAYS = ['السبت', 'الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة'], PARTS = [['m', 'الصبح', 1], ['n', 'العصر', 1], ['e', 'بالليل', 2]];
export const weight = (p) => PARTS[p][2];
export const can = (p, d, k) => !p.no.includes(`${d}-${k}`) && !p.no.includes(`*-${k}`);
export function loads(d) { const o = Object.fromEntries(d.p.map((x) => [x.id, 0])); for (const [s, id] of Object.entries(d.s)) if (id in o) o[id] += weight(+s.split('-')[1]); return o; }
export function gaps(d) { const o = []; for (let i = 0; i < 7; i++) for (let k = 0; k < 3; k++) if (!d.s[`${i}-${k}`]) o.push(`${i}-${k}`); return o; }
/** keeps what people already took and gives each empty part to the least loaded person who can, hardest to fill first */
export function fill(d) {
  const s = { ...d.s }, free = gaps(d).map((x) => { const [a, b] = x.split('-').map(Number); return { x, a, b, who: d.p.filter((p) => can(p, a, b)) }; }).sort((m, n) => m.who.length - n.who.length || weight(n.b) - weight(m.b) || m.a - n.a);
  for (const f of free) { const l = loads({ p: d.p, s }), near = (p) => [`${f.a}-${f.b - 1}`, `${f.a}-${f.b + 1}`].filter((y) => s[y] === p.id).length; const w = f.who.sort((p, q) => l[p.id] - l[q.id] || near(p) - near(q))[0]; if (w) s[f.x] = w.id; }
  return s;
}
/** tapping a part moves it to the next person who can, then empties it */
export function cycle(d, a, b) { const ok = d.p.filter((p) => can(p, a, b)).map((p) => p.id), i = ok.indexOf(d.s[`${a}-${b}`]); return i + 1 < ok.length ? ok[i + 1] : null; }
export const seed = () => ({ v: 1, now: 0, p: [{ id: 'a', t: 'هالة', c: '#f26a4b', no: [0, 1, 2, 3, 4].map((x) => `${x}-0`) }, { id: 'b', t: 'محمود', c: '#2f8f83', no: ['*-1'] }, { id: 'c', t: 'سلمى', c: '#e5a91a', no: ['6-0', '6-1', '6-2'] }, { id: 'd', t: 'عم صبحي', c: '#4a78c9', no: ['*-2'] }],
  s: { '0-0': 'd', '0-1': 'a', '0-2': 'b', '1-0': 'b', '1-1': 'a', '1-2': 'a', '2-0': 'd', '3-2': 'a', '5-2': 'a' }, log: [{ who: 'd', at: 'السبت الصبح', x: 'فطرت كويس وأخدت دوا الضغط. اشتكت من ركبتها.' }] });
