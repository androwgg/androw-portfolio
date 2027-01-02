// Turns scattered worries into what can be said in the first minute of a visit. It gives no medical opinion.
export const MAXQ = 3, WPM = 130;
export const FLAGS = [/ألم.{0,14}صدر|وجع.{0,14}صدر/, /مش (قادر|عارف).{0,8}(اتنفس|أتنفس|ياخد نفس|آخد نفس)|ضيق.{0,6}نفس شديد/, /(تنميل|ضعف).{0,16}(نص|ناحية)/, /(أغمي|اغمي|فقد الوعي)/, /نزيف/];
export const urgent = (t) => FLAGS.some((r) => r.test(t));
export const sorted = (l) => [...l].sort((a, b) => b.hurt - a.hurt || b.days - a.days);
export const since = (n) => n <= 0 ? 'من النهارده' : n === 1 ? 'من امبارح' : n === 2 ? 'من يومين' : n <= 10 ? `من ${n} أيام` : n < 30 ? `من ${n} يوم` : n < 60 ? 'من شهر' : `من حوالي ${Math.round(n / 30)} شهور`;
export function speech(d) {
  const [a, ...rest] = sorted(d.l); if (!a) return '';
  let t = `جاي عشان ${a.t} ${since(a.days)}${a.more ? `، وبيزيد ${a.more}` : ''}${a.less ? `، وبيقل ${a.less}` : ''}.`;
  if (rest.length) t += ` وكمان ${rest.slice(0, 2).map((x) => `${x.t} ${since(x.days)}`).join('، و')}.`;
  if (d.meds.trim()) t += ` باخد ${d.meds.trim()}.`; if (d.al.trim()) t += ` عندي حساسية من ${d.al.trim()}.`;
  const q = d.q.filter((x) => x.on).map((x) => x.t); if (q.length) t += ` وعايز أعرف: ${q.join(' ')}`;
  return t;
}
export const secs = (t) => Math.round(t.split(/\s+/).filter(Boolean).length / WPM * 60);
export function pick(d, i) { const x = d.q[i]; if (!x.on && d.q.filter((y) => y.on).length >= MAXQ) return false; x.on = !x.on; return true; }
export const seed = () => ({ v: 1, id: 4, l: [{ id: 1, t: 'صداع ناحية الشمال', days: 12, hurt: 7, more: 'بعد الشغل', less: 'لما أنام' }, { id: 2, t: 'زغللة في العين', days: 5, hurt: 4, more: '', less: '' }, { id: 3, t: 'تعب من أقل مجهود', days: 45, hurt: 3, more: '', less: '' }], meds: 'دوا ضغط مرة الصبح', al: 'البنسلين', q: [{ t: 'محتاج تحاليل أو أشعة؟', on: true }, { t: 'الدوا ده يمشي مع دوا الضغط؟', on: true }, { t: 'أرجع إمتى لو متحسنتش؟', on: true }, { t: 'فيه حاجة أبطل آكلها؟', on: false }, { t: 'إيه الأعراض اللي تخليني أجي فورًا؟', on: false }], got: '' });
