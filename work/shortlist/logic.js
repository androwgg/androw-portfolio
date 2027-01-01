// 300 applications, no names. People are drawn from a fixed seed, so the same settings always give the same list.
const rnd = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const AREA = [['work', 'شغل شبه المطلوب', 'وريناه في رابط أو ملف'], ['task', 'حل السؤال العملي', 'سؤال واحد بـ 20 دقيقة'], ['write', 'رسالة مكتوبة لينا', 'مش نفس الكلام لكل الشركات'], ['years', 'سنين الخبرة', 'الأقل أهمية في العادة']];
export const MUST = [['legal', 'متاح يبدأ خلال شهر'], ['pay', 'المرتب المعلن يناسبه'], ['task', 'حل السؤال العملي']];
export const people = Array.from({ length: 300 }, (_, i) => { const r = rnd(i * 977 + 11), k = r(), bulk = r() < 0.42; return { no: 1001 + i, work: bulk ? Math.round(r() * 4) : Math.round(2 + k * 8), task: bulk && r() < 0.8 ? 0 : Math.round(2 + r() * 8), write: bulk ? Math.round(r() * 2) : Math.round(3 + r() * 7), years: Math.round(r() * 10), legal: r() < 0.86, pay: r() < 0.82 }; });
export function rank(w, must, seats) {
  const all = AREA.reduce((a, [k]) => a + w[k], 0) || 1, out = [], ok = [];
  for (const p of people) { const why = MUST.filter(([k]) => must[k] && !p[k]).map((x) => x[1]); if (why.length) out.push({ ...p, why }); else ok.push({ ...p, s: Math.round(AREA.reduce((a, [k]) => a + w[k] * p[k], 0) / all * 10) }); }
  ok.sort((a, b) => b.s - a.s || b.task - a.task || a.no - b.no); return { top: ok.slice(0, seats), rest: ok.slice(seats), out };
}
/** hours to read everyone against only the short list, two minutes a page */
export const hours = (n, min) => Math.round(n * min / 60 * 10) / 10;
export const reply = (kind, why) => kind === 'top' ? 'أهلاً، طلبك من اللي عجبونا. نحب نكلمك 30 دقيقة الأسبوع ده. يناسبك إمتى؟' : kind === 'out' ? `أهلاً، شكرًا إنك قدّمت. مش هنقدر نكمّل المرة دي لأن الوظيفة شرطها: ${why}.\nلو ده اتغيّر، قدّم تاني ونرجع نبص على طلبك.` : 'أهلاً، شكرًا على وقتك. طلبك كان مستوفي الشروط، بس كان فيه ناس شغلهم أقرب للوظيفة دي.\nلو تحب، نحتفظ بطلبك 3 شهور ونكلمك لو فتحنا حاجة شبهها.';
export const seed = () => ({ v: 1, w: { work: 4, task: 4, write: 2, years: 1 }, must: { legal: true, pay: true, task: false }, seats: 12, sent: false, tab: 'top' });
