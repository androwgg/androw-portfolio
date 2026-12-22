// A scripted day: the clock moves in steps, messages go out, people answer, empty slots get filled.
export const STEPS = ['امبارح 6:00 م', 'امبارح 9:00 م', 'النهارده 8:00 ص', 'النهارده 10:00 ص', 'النهارده 12:00 م'];
const A = (id, t, name, why, ans) => ({ id, t, name, why, ans, st: 'wait', log: [] });
export const seed = () => ({ v: 2, step: 0, auto: true, feed: [], seq: 0, sel: 'a3',
  appts: [A('a1', '12:00', 'هالة شوقي', 'متابعة سكر', { at: 1, r: 'yes' }), A('a2', '12:30', 'محمود جلال', 'كشف جديد', { at: 1, r: 'yes' }), A('a3', '13:00', 'ندى فاروق', 'كشف جديد', { at: 1, r: 'no' }), A('a4', '13:30', 'عزت رمزي', 'متابعة ضغط', { at: 3, r: 'yes' }), A('a5', '14:00', 'شيرين وليد', 'كشف جديد', { at: 2, r: 'no' }), A('a6', '14:30', 'باسم نعيم', 'متابعة سكر', { at: 1, r: 'yes' }), A('a7', '15:00', 'فاتن حسن', 'كشف جديد', { at: 9, r: 'none' }), A('a8', '15:30', 'رامي صبري', 'نتيجة تحاليل', { at: 1, r: 'yes' })],
  waitlist: [{ id: 'w1', name: 'إيمان لطفي', from: '12:00', to: '14:00', yes: true }, { id: 'w2', name: 'سامح يونس', from: '13:30', to: '16:00', yes: false }, { id: 'w3', name: 'ليلى عماد', from: '12:00', to: '16:00', yes: true }] });
export const fits = (w, t) => t >= w.from && t < w.to;
const feed = (d, k, who, t) => d.feed.push({ id: ++d.seq, step: d.step, k, who, t });
/** offer a freed slot to the first person whose hours fit; keeps going until someone says yes */
export function fill(d, a) {
  for (const w of d.waitlist.filter((x) => !x.got && !(x.no || []).includes(a.id) && fits(x, a.t))) {
    feed(d, 'out', w.name, `فضي ميعاد الساعة ${a.t}. يناسبك؟`);
    if (w.yes) { w.got = a.id; feed(d, 'yes', w.name, 'أيوه، احجزهولي'); a.old = a.name; a.name = w.name; a.why = 'من قايمة الانتظار'; a.st = 'filled'; a.log.push(`${w.name} أخد المكان من قايمة الانتظار`); return true; }
    w.no = [...(w.no || []), a.id]; feed(d, 'no', w.name, 'لا شكراً، الميعاد ده مش هينفع');
  } a.log.push('محدش في قايمة الانتظار يناسبه الميعاد'); return false;
}
export function setAnswer(d, a, r) {
  if (r === 'yes') { a.st = 'yes'; a.log.push('أكد الحضور'); feed(d, 'yes', a.name, 'جاي إن شاء الله'); }
  if (r === 'no') { a.st = 'no'; a.log.push('اعتذر عن الميعاد'); feed(d, 'no', a.name, 'معلش مش هقدر أجي'); if (d.auto) fill(d, a); }
}
export function tick(d) {
  if (d.step >= STEPS.length - 1) return false; if (d.step === 0) for (const a of d.appts) if (a.st === 'wait') { a.st = 'sent'; a.log.push('اتبعت تذكير قبلها بيوم'); feed(d, 'out', a.name, `ميعادك بكرة الساعة ${a.t} مع د. مجدي. هتقدر تيجي؟`); }
  d.step++;
  if (d.step === 2 || d.step === 3) for (const a of d.appts) if (a.st === 'sent' && a.ans.at > d.step - (d.step === 2 ? 0 : 0)) { a.log.push('اتبعت تذكير تاني'); feed(d, 'out', a.name, 'لسه مستنيين تأكيدك لميعاد النهارده.'); }
  for (const a of d.appts) if (a.st === 'sent' && a.ans.at <= d.step) setAnswer(d, a, a.ans.r);
  if (d.step === STEPS.length - 1) for (const a of d.appts) if (a.st === 'sent') { a.st = 'call'; a.log.push('مردش على تذكيرين، السكرتارية تكلمه'); }
  return true;
}
export const stats = (d) => { const c = (s) => d.appts.filter((a) => s.includes(a.st)).length; return { sure: c(['yes', 'filled']), filled: c(['filled']), empty: c(['no']), open: c(['wait', 'sent', 'call']) }; };
