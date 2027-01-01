// What was agreed, what is asked now, and the answer: inside the deal, a small favour, or an addition with a price and days.
const clean = (t) => t.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^\u0600-\u06ffa-z0-9 ]/g, ' ');
export const words = (t) => clean(t).split(/\s+/).map((w) => w.replace(/^(وال|بال|لل|ال|و|ب|ل)(?=.{3})/, '')).filter((w) => w.length > 2 && !/^(عايز|محتاج|ممكن|كمان|بسيط|سريع|حاجه|نضيف|نعمل|على|من|في|مع)$/.test(w));
/** the agreed line a request looks like, or null */
export function like(req, deal) { const a = words(req); let best = null, n = 0; for (const x of deal) { const b = words(x.t), k = a.filter((w) => b.some((v) => v === w || (w.length > 3 && v.length > 3 && (v.startsWith(w) || w.startsWith(v))))).length; if (k > n) { n = k; best = x; } } return best; }
export const SIZE = { s: ['ساعة أو أقل', 1], m: ['نص يوم', 4], l: ['يومين', 16], x: ['أسبوع', 40] };
export function total(d) { const add = d.req.filter((r) => r.say === 'add'), h = add.reduce((a, r) => a + SIZE[r.size][1], 0), fav = d.req.filter((r) => r.say === 'free'), fh = fav.reduce((a, r) => a + SIZE[r.size][1], 0); return { extra: h * d.rate, hours: h, days: Math.ceil(h / 6), all: d.price + h * d.rate, fav: fav.length, gift: fh * d.rate }; }
export function answer(d, money) {
  const by = (k) => d.req.filter((r) => r.say === k), t = total(d), L = ['أهلاً، راجعت الطلبات الجديدة:'];
  if (by('in').length) L.push('', 'ضمن اتفاقنا وهتخلص في ميعادها:', ...by('in').map((r) => '- ' + r.t));
  if (by('free').length) L.push('', 'هعملها هدية المرة دي:', ...by('free').map((r) => '- ' + r.t));
  if (by('add').length) L.push('', 'برّه اتفاقنا، وتكلفتها:', ...by('add').map((r) => `- ${r.t}: ${money(SIZE[r.size][1] * d.rate)}`), '', `الإجمالي الزيادة ${money(t.extra)}، والتسليم هيتأخر ${t.days} ${t.days > 2 && t.days < 11 ? 'أيام' : 'يوم'}.`, 'تحب نضيفهم دلوقتي، ولا نسلّم المتفق عليه ونعملهم مرحلة تانية؟');
  return L.join('\n');
}
export const seed = () => ({ v: 1, price: 12000, rate: 250, id: 6, deal: [{ t: 'صفحة رئيسية وصفحة خدمات' }, { t: 'نموذج حجز بيوصل على واتساب' }, { t: 'شكل الموبايل' }, { t: 'تعديلين على التصميم' }], req: [{ id: 1, t: 'تعديل لون التصميم', size: 's', say: 'in' }, { id: 2, t: 'لوجو جديد', size: 'l', say: 'add' }, { id: 3, t: 'نسخة إنجليزي', size: 'l', say: 'add' }, { id: 4, t: 'أيقونة تيك توك تحت', size: 's', say: 'free' }, { id: 5, t: 'لوحة أشوف منها الحجوزات', size: 'x', say: 'add' }] });
