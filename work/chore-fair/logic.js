// Remembering a chore is work too. Each task has minutes of doing and minutes of thinking, and each can belong to a different person.
export const WHO = ['a', 'b'];
export function load(l) { const o = { a: { do: 0, think: 0 }, b: { do: 0, think: 0 } }; for (const t of l) { o[t.do].do += t.m; o[t.think].think += t.k; } for (const w of WHO) o[w].all = o[w].do + o[w].think; const all = o.a.all + o.b.all; return { ...o, all, share: all ? o.a.all / all : 0.5, think: o.a.think + o.b.think ? o.a.think / (o.a.think + o.b.think) : 0.5 }; }
/** the one change that brings the two closest: hand over a whole task, remembering included */
export function best(l) {
  const now = load(l), gap = Math.abs(now.a.all - now.b.all), to = now.a.all > now.b.all ? 'b' : 'a'; let out = null;
  for (const t of l) { if (t.do === to && t.think === to) continue; const g = load(l.map((x) => x === t ? { ...x, do: to, think: to } : x)), ng = Math.abs(g.a.all - g.b.all); if (ng < gap - 5 && (!out || ng < out.gap)) out = { id: t.id, t: t.t, to, gap: ng }; }
  return out;
}
export const seed = () => ({ v: 1, n: { a: 'نهى', b: 'كريم' }, id: 9, l: [
  { id: 1, t: 'الأكل: التفكير والطبخ', m: 420, k: 90, do: 'a', think: 'a' }, { id: 2, t: 'الغسيل والمكواة', m: 180, k: 20, do: 'a', think: 'a' }, { id: 3, t: 'طلبات السوبر ماركت', m: 90, k: 45, do: 'b', think: 'a' }, { id: 4, t: 'مذاكرة الولاد ومتابعة المدرسة', m: 300, k: 80, do: 'a', think: 'a' },
  { id: 5, t: 'توصيل المدرسة', m: 200, k: 10, do: 'b', think: 'b' }, { id: 6, t: 'الفواتير والأقساط', m: 40, k: 30, do: 'b', think: 'b' }, { id: 7, t: 'مواعيد الدكاترة والتطعيم', m: 45, k: 50, do: 'a', think: 'a' }, { id: 8, t: 'المواعين والمطبخ', m: 210, k: 5, do: 'b', think: 'a' }] });
