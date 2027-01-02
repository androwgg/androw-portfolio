// Rebuilds a working day from the traces it left: calendar, messages and saved files. Times are minutes since midnight.
export const JOIN = 25, GAP = 20;
/** traces close together and for the same project become one block */
export function build(tr) {
  const out = [];
  for (const t of [...tr].sort((a, b) => a.at - b.at)) { const end = t.at + (t.len || 5), l = out.at(-1); if (l && l.p === t.p && t.at - l.b <= JOIN) { l.b = Math.max(l.b, end); l.n++; } else out.push({ a: l ? Math.max(l.b, t.at) : t.at, b: end, p: t.p, n: 1 }); }
  return out.filter((x) => x.b > x.a);
}
export function holes(bl, from, to) { const o = []; let c = from; for (const b of bl) { if (b.a - c >= GAP) o.push({ a: c, b: b.a }); c = Math.max(c, b.b); } if (to - c >= GAP) o.push({ a: c, b: to }); return o; }
export function sum(d) {
  const bl = build(d.tr), ho = holes(bl, d.from, d.to), o = {}; const add = (p, m) => { o[p] = (o[p] || 0) + m; };
  for (const b of bl) add(b.p, b.b - b.a); let open = 0; for (const x of ho) { const p = d.fill[x.a]; if (p) add(p, x.b - x.a); else open += x.b - x.a; }
  const bill = d.ps.filter((p) => p.rate).reduce((n, p) => n + round(o[p.id] || 0) / 60 * p.rate, 0);
  return { bl, ho, o, open, bill };
}
export const round = (m) => Math.round(m / 15) * 15;
export const seed = () => ({ v: 1, from: 540, to: 1080, fill: {}, ps: [{ id: 'k', t: 'موقع المطعم', c: '#ff7043', rate: 300 }, { id: 'a', t: 'تطبيق العيادة', c: '#4dd0c0', rate: 350 }, { id: 'x', t: 'راحة وشخصي', c: '#8b93a7', rate: 0 }, { id: 'm', t: 'إدارة وفواتير', c: '#f3c94b', rate: 0 }],
  tr: [[545, 'm', 'msg', 'رد على 4 رسايل', 15], [575, 'k', 'file', 'menu.css'], [590, 'k', 'file', 'menu.css'], [612, 'k', 'file', 'index.html'], [633, 'k', 'msg', 'العميل: "كبّر الصور"'], [660, 'a', 'cal', 'مكالمة مع العيادة', 45], [712, 'a', 'file', 'booking.js'], [735, 'a', 'file', 'booking.js'], [840, 'k', 'file', 'gallery.js'], [858, 'k', 'file', 'gallery.js'], [880, 'k', 'file', 'gallery.js', 10], [955, 'a', 'msg', 'الدكتورة بعتت المواعيد'], [975, 'a', 'file', 'slots.js'], [996, 'a', 'file', 'slots.js', 15]].map(([at, p, k, t, len]) => ({ at, p, k, t, len })) });
