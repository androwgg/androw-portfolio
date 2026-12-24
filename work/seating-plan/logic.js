// Seating rules. No DOM here.
export const SIDE = { b: 'أهل العروسة', g: 'أهل العريس', f: 'أصحاب', w: 'الشغل' };
export const at = (d, t) => d.guests.filter((g) => g.t === t).sort((a, b) => a.seat - b.seat);
export const room = (d, t) => d.tables.find((x) => x.n === t).cap - at(d, t).length;
const freeSeat = (d, t) => { const u = new Set(at(d, t).map((g) => g.seat)); let i = 0; while (u.has(i)) i++; return i; };
export const foes = (d, id) => d.apart.filter((p) => p.includes(id)).map((p) => p[0] === id ? p[1] : p[0]);
export const G = (d, id) => d.guests.find((g) => g.id === id);
export function seat(d, id, t) { const g = G(d, id); if (g.t === t) return null; if (t && room(d, t) < 1) return 'الترابيزة كملت'; g.t = null; if (t) { g.seat = freeSeat(d, t); g.t = t; } return null; }
/** Everything the family would want to know before the night. */
export function issues(d) {
  const o = [];
  for (const [a, b] of d.apart) { const x = G(d, a), y = G(d, b); if (x.t && x.t === y.t) o.push({ k: 'foe', t: x.t, m: `${x.n} و${y.n} على ترابيزة ${x.t}، والاتنين متخاصمين` }); }
  const fam = {}; for (const g of d.guests) if (g.fam && g.t) (fam[g.fam] ??= new Set()).add(g.t); for (const [f, s] of Object.entries(fam)) if (s.size > 1) o.push({ k: 'fam', t: [...s][0], m: `${f} متفرقين على ترابيزات ${[...s].sort((a, b) => a - b).join(' و')}` });
  for (const g of d.guests) if (g.old && g.t && d.tables.find((x) => x.n === g.t).loud) o.push({ k: 'loud', t: g.t, m: `${g.n} جنب السماعات، ينفع ترابيزة أهدى` });
  return o;
}
/** Seats whoever is still standing. Families stay whole, sides stay together, feuds stay apart. */
export function auto(d) {
  const left = d.guests.filter((g) => !g.t), units = Object.values(Object.groupBy ? Object.groupBy(left, (g) => g.fam || g.id) : left.reduce((a, g) => ((a[g.fam || g.id] ??= []).push(g), a), {})).sort((a, b) => b.length - a.length); let n = 0;
  for (const u of units) {
    const score = (t) => { const now = at(d, t.n); if (room(d, t.n) < u.length) return -1; if (u.some((g) => foes(d, g.id).some((f) => now.some((x) => x.id === f)))) return -1; let s = 10; for (const x of now) s += x.side === u[0].side ? 4 : -3; if (u.some((g) => g.old) && t.loud) s -= 60; if (u.some((g) => now.some((x) => x.fam && x.fam === g.fam))) s += 50; return s + 60; };
    const best = d.tables.map((t) => [score(t), t]).sort((a, b) => b[0] - a[0])[0]; if (best[0] < 0) continue; for (const g of u) { seat(d, g.id, best[1].n); n++; }
  }
  return n;
}
export function seed() {
  const L = [['تيتا سعاد', 'b', 'أسرة العروسة', 1], ['عم فؤاد', 'b', 'أسرة العروسة', 1], ['طنط نادية', 'b', 'أسرة العروسة'], ['رنا', 'b', 'أسرة العروسة'], ['خالو سمير', 'b'], ['طنط ماجدة', 'b'], ['د. هالة', 'b', 'أسرة د. هالة'], ['م. عادل', 'b', 'أسرة د. هالة'], ['ياسين', 'b', 'أسرة د. هالة'],
    ['جدو لطفي', 'g', 'أسرة العريس', 1], ['طنط إيمان', 'g', 'أسرة العريس'], ['عم رؤوف', 'g', 'أسرة العريس'], ['شيرين', 'g', 'أسرة العريس'], ['عم صلاح', 'g'], ['عم جمال', 'g'], ['أ. نبيل', 'g', 'أسرة أ. نبيل'], ['طنط سهير', 'g', 'أسرة أ. نبيل'],
    ['كريم', 'f'], ['عمر', 'f'], ['دينا', 'f'], ['سلمى', 'f'], ['بيشوي', 'f'], ['نور', 'f'], ['حازم', 'f'], ['مي', 'f'], ['م. شريف', 'w'], ['أ. منى', 'w'], ['تامر', 'w'], ['لبنى', 'w'], ['وليد', 'w']];
  const T = { 'تيتا سعاد': 1, 'عم فؤاد': 1, 'طنط نادية': 1, 'رنا': 1, 'جدو لطفي': 2, 'طنط إيمان': 2, 'عم رؤوف': 2, 'شيرين': 2, 'عم صلاح': 3, 'عم جمال': 3, 'كريم': 5, 'عمر': 5, 'دينا': 5, 'م. شريف': 4, 'أ. منى': 4 };
  const d = { v: 1, guests: L.map(([n, side, fam, old], i) => ({ id: 'g' + i, n, side, fam: fam || null, old: !!old, t: null, seat: 0 })), tables: [[1, 8], [2, 8], [3, 8], [4, 8], [5, 8, 1], [6, 8, 1]].map(([n, cap, loud]) => ({ n, cap, loud: !!loud })), apart: [] };
  const id = (n) => d.guests.find((g) => g.n === n).id; d.apart = [[id('عم صلاح'), id('عم جمال')], [id('دينا'), id('حازم')], [id('خالو سمير'), id('طنط ماجدة')]]; for (const [n, t] of Object.entries(T)) seat(d, id(n), t); return d;
}
