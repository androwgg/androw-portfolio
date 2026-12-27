// Turns pasted multiple-choice questions into shuffled versions with a key, then marks papers. No DOM here.
export const AB = ['أ', 'ب', 'ج', 'د', 'هـ'];
const OPT = /^\s*(\*|✓)?\s*(?:[أإابجدهـa-eA-E]{1,2})\s*[).\-:]\s*(.+)$/, LAST = /(كل|جميع) (ما سبق|اللي فات)|(لا شيء|ولا حاجة) مما سبق|ما سبق صحيح|^[أا] و ?ب( |$)/;
/** Blocks split by an empty line. First line(s) the question, then "أ) ..." options, the right one marked with *. */
export function parse(text) {
  const qs = [], er = [];
  String(text).replace(/\r/g, '').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean).forEach((b, i) => {
    const q = { q: [], o: [], a: -1 };
    for (const l of b.split('\n')) { const m = l.match(OPT); if (m) { if (m[1]) { if (q.a >= 0) er.push(`السؤال ${i + 1} عليه علامتين *`); q.a = q.o.length; } q.o.push(m[2].trim()); } else if (l.trim()) q.q.push(l.trim()); }
    const t = q.q.join(' ').replace(/^\s*(س\s*)?\d*\s*[).\-:]\s*/, '');
    if (!t) er.push(`السؤال ${i + 1} مالوش نص`); else if (q.o.length < 2) er.push(`السؤال ${i + 1} محتاج اختيارين على الأقل`); else if (q.o.length > 5) er.push(`السؤال ${i + 1} فيه أكتر من 5 اختيارات`); else if (q.a < 0) er.push(`السؤال ${i + 1} مفيش قدام إجابته *`); else qs.push({ q: t, o: q.o, a: q.a });
  });
  return { qs, er };
}
export function rng(n) { let a = n >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const mix = (l, r) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
/** One version: [{ i: original question, o: original option order }]. "All of the above" keeps its place at the end. */
export function version(qs, v, seed) {
  if (v === 0) return qs.map((q, i) => ({ i, o: q.o.map((_, j) => j) }));
  const r = rng(seed * 97 + v * 7919), used = AB.map(() => 0);
  return mix(qs.map((_, i) => i), r).map((i) => {
    const q = qs[i], fix = q.o.map((x, j) => LAST.test(x) ? j : -1).filter((j) => j >= 0), free = q.o.map((_, j) => j).filter((j) => !fix.includes(j));
    let best = null; for (let k = 0; k < 6; k++) { const o = [...mix(free, r), ...fix], p = o.indexOf(q.a), s = used[p]; if (!best || s < best.s) best = { o, p, s }; } used[best.p]++; return { i, o: best.o };
  });
}
export const versions = (d, qs) => Array.from({ length: d.n }, (_, v) => version(qs, v, d.seed));
export const key = (qs, ver) => ver.map((x) => x.o.indexOf(qs[x.i].a));
/** Questions sitting in the same place with the same right letter in two versions: what a neighbour could copy. */
export const same = (qs, a, b) => { const x = key(qs, a), y = key(qs, b); return a.filter((q, i) => q.i === b[i].i && x[i] === y[i]).length; };
export const score = (qs, ver, ans) => key(qs, ver).reduce((a, k, i) => a + (ans[i] === k ? 1 : 0), 0);
/** How many got each ORIGINAL question wrong, over every marked paper. */
export function hard(d, qs) { const vs = versions(d, qs), w = qs.map(() => 0); for (const p of d.papers) vs[p.v]?.forEach((x, i) => { if (p.a[i] !== x.o.indexOf(qs[x.i].a)) w[x.i]++; }); return w.map((n, i) => ({ i, n })).filter((x) => x.n).sort((a, b) => b.n - a.n); }
export const TEXT = `أصغر وحدة في بناء الكائن الحي هي
أ) النسيج
*ب) الخلية
ج) العضو
د) الجهاز

أي عضية مسؤولة عن إنتاج الطاقة في الخلية؟
أ) النواة
ب) الريبوسوم
*ج) الميتوكوندريا
د) الفجوة

تحصل النباتات على غذائها عن طريق
*أ) البناء الضوئي
ب) الهضم
ج) الافتراس
د) الترشيح

الدم الغني بالأكسجين يخرج من القلب عبر
أ) الوريد الرئوي
ب) الوريد الأجوف
*ج) الشريان الأورطي
د) الشريان الرئوي

من وظائف الجذر
أ) تثبيت النبات
ب) امتصاص الماء
ج) امتصاص الأملاح
*د) كل ما سبق

عدد حجرات قلب الإنسان
أ) حجرتان
ب) ثلاث
*ج) أربع
د) خمس

الغاز الذي نستهلكه في التنفس هو
أ) النيتروجين
*ب) الأكسجين
ج) ثاني أكسيد الكربون
د) الهيدروجين

المادة التي تعطي النبات لونه الأخضر
*أ) الكلوروفيل
ب) الهيموجلوبين
ج) الميلانين
د) النشا`;
export function seed() {
  const d = { v: 1, text: TEXT, title: 'امتحان شهر علوم', n: 3, seed: 4, at: 1, tab: 'paper', papers: [], cur: { n: '', a: [] } }, qs = parse(TEXT).qs, vs = versions(d, qs);
  [['حازم', 0, [3]], ['ميرنا', 1, [3, 1]], ['آدم', 2, [3, 5, 1]], ['لوجين', 1, [6]]].forEach(([n, v, wrong]) => d.papers.push({ n, v, a: vs[v].map((x, i) => { const k = x.o.indexOf(qs[x.i].a); return wrong.includes(x.i) ? (k + 1) % qs[x.i].o.length : k; }) })); return d;
}
