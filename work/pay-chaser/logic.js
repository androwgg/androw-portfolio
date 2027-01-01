// What to send, and when, for an invoice that was not paid. The tone goes up one step at a time and never jumps.
export const STEP = [
  { at: -3, t: 'تذكير قبل الميعاد', k: 'kind', m: (x) => `أهلاً ${x.who}، بفكّر حضرتك إن فاتورة ${x.no} بمبلغ ${x.sum} ميعادها ${x.when}.\nلو اتدفعت خلاص، تجاهل الرسالة. شكرًا لحضرتك.` },
  { at: 1, t: 'فات الميعاد', k: 'kind', m: (x) => `أهلاً ${x.who}، فاتورة ${x.no} بمبلغ ${x.sum} كان ميعادها ${x.when} ولسه موصلتنيش.\nممكن تقولي هتتحول إمتى؟` },
  { at: 7, t: 'أسبوع', k: 'firm', m: (x) => `أهلاً ${x.who}، فات أسبوع على ميعاد فاتورة ${x.no} (${x.sum}).\nمحتاج منك يوم محدد للدفع. ولو فيه مشكلة في الشغل نفسه قولي عليها النهارده ونحلها.` },
  { at: 14, t: 'أسبوعين', k: 'firm', m: (x) => `${x.who}، فاتورة ${x.no} بمبلغ ${x.sum} متأخرة أسبوعين.\nهوقف أي شغل جديد من بكرة لحد ما تتدفع. لو محتاج تقسمها على مرتين، رد عليا النهارده.` },
  { at: 30, t: 'شهر', k: 'last', m: (x) => `${x.who}، دي آخر رسالة مني على فاتورة ${x.no} بمبلغ ${x.sum} المتأخرة من ${x.when}.\nقدامنا 7 أيام. بعدها هرجع للعقد وآخد خطوة رسمية، وأتمنى منوصلش لكده.` }];
/** late is days after the due date, minus before it. Gives the message due now and the day of the next one. */
export function plan(x) {
  if (x.paid) return { now: null, next: null };
  const i = STEP.findLastIndex((s) => x.late >= s.at), now = i >= 0 && !(x.sent || []).includes(i) ? i : null, n = STEP[i + 1];
  return { now, next: n ? n.at - x.late : null };
}
export function money(l) { const open = l.filter((x) => !x.paid), sum = (a) => a.reduce((s, x) => s + x.sum, 0); return { open: sum(open), late: sum(open.filter((x) => x.late > 0)), old: sum(open.filter((x) => x.late >= 30)), got: sum(l.filter((x) => x.paid)) }; }
export const seed = () => ({ v: 1, sel: 2, l: [{ id: 1, no: 'F-104', who: 'مدام نهى', job: 'تصميم منيو', sum: 2400, late: 34, sent: [0, 1, 2, 3] }, { id: 2, no: 'F-109', who: 'أستاذ كريم', job: 'موقع شركة شحن', sum: 9500, late: 8, sent: [0, 1] }, { id: 3, no: 'F-111', who: 'دكتورة سلمى', job: 'صفحة حجز عيادة', sum: 6000, late: -2, sent: [] }, { id: 4, no: 'F-112', who: 'محل بسمة', job: 'تعديلات متجر', sum: 1800, late: 3, sent: [0, 1] }, { id: 5, no: 'F-098', who: 'أستاذ رامي', job: 'لوحة متابعة', sum: 7200, late: 0, paid: true, sent: [0] }, { id: 6, no: 'F-115', who: 'كافيه ركن', job: 'شاشة أسعار', sum: 3500, late: -12, sent: [] }] });
