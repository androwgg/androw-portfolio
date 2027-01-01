// A job search as a list of applications. Days are counted from a fixed "today" kept in the state, so the demo reads the same every day.
export const WAIT = 7, GONE = 21, MAXCHASE = 2;
export const ST = { sent: 'مستني رد', talk: 'فيه كلام', no: 'اترفضت', yes: 'عرض' };
/** what to do with one application: chase, wait, leave it, or nothing */
export function next(a) {
  if (a.st !== 'sent') return { k: a.st };
  const quiet = a.age - (a.last ?? 0);
  if (a.chase >= MAXCHASE && quiet >= WAIT) return { k: 'leave' };
  if (a.age >= GONE && a.chase) return { k: 'leave' };
  return quiet >= WAIT ? { k: 'chase' } : { k: 'wait', days: WAIT - quiet };
}
export const ghost = (a) => a.st === 'sent' && a.age >= GONE;
export function stats(l) {
  const ans = l.filter((a) => a.st !== 'sent').length, src = {};
  for (const a of l) { const x = (src[a.src] ??= { n: 0, r: 0 }); x.n++; if (a.st !== 'sent') x.r++; }
  return { n: l.length, ans, quiet: l.filter(ghost).length, rate: l.length ? Math.round(ans / l.length * 100) : 0, src: Object.entries(src).map(([k, v]) => ({ k, ...v, p: Math.round(v.r / v.n * 100) })).sort((x, y) => y.p - x.p || y.n - x.n) };
}
export const letter = (a) => a.chase ? `أهلاً، بعت لحضراتكم من ${a.age} يوم على وظيفة ${a.job} ولسه مهتم بيها.\nلو الوظيفة اتقفلت، كلمة واحدة منكم تكفيني وأشكركم عليها.` : `أهلاً فريق ${a.co}،\nقدّمت على وظيفة ${a.job} من ${a.age} يوم، وحابب أعرف وصلتوا لفين.\nلو محتاجين أي حاجة تانية مني، أنا جاهز. شكرًا لوقتكم.`;
export const chase = (a) => { a.chase++; a.last = a.age; };
const A = (id, co, job, src, age, st, chase = 0, last) => ({ id, co, job, src, age, st, chase, ...(last ? { last } : {}) });
export const seed = () => ({ v: 1, sel: 3, l: [A(1, 'نيل سوفت', 'مطوّر واجهات', 'ترشيح من حد', 4, 'talk'), A(2, 'مدار', 'مطوّر ويب', 'LinkedIn', 9, 'sent'), A(3, 'كوبري', 'مطوّر React', 'LinkedIn', 15, 'sent', 1, 8), A(4, 'سماء', 'مصمم واجهات', 'موقع الشركة', 5, 'sent'), A(5, 'خطوة', 'مطوّر ويب', 'LinkedIn', 26, 'sent', 2, 17), A(6, 'بيت الكود', 'مطوّر مبتدئ', 'موقع الشركة', 12, 'no'), A(7, 'أفق', 'مطوّر واجهات', 'LinkedIn', 33, 'sent'), A(8, 'درب', 'مطوّر ويب', 'ترشيح من حد', 11, 'talk'), A(9, 'لمسة', 'مطوّر React', 'LinkedIn', 2, 'sent'), A(10, 'رواق', 'مطوّر ويب', 'LinkedIn', 24, 'no')] });
