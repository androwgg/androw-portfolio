import { mobile } from '../_kit/kit.js';
// Every rule is visible to the shop owner: points plus the reason, never a hidden score.
export const RULES = [
  { id: 'phone', p: 45, t: 'رقم الموبايل مش مظبوط', on: (o) => !mobile(o.phone) },
  { id: 'refused', p: 40, t: 'رفض استلام قبل كده', on: (o) => o.refused > 0 },
  { id: 'addr', p: 25, t: 'العنوان ناقص (مفيش عمارة أو دور)', on: (o) => !/عمار|عقار|برج|فيلا|دور|شق/.test(o.addr) || o.addr.length < 18 },
  { id: 'dup', p: 25, t: 'نفس الرقم طلب نفس المنتج مرتين', on: (o, all) => all.some((x) => x !== o && x.item === o.item && !['cancel'].includes(x.st) && mobile(x.phone) && mobile(x.phone) === mobile(o.phone)) },
  { id: 'big', p: 15, t: 'المبلغ أعلى من 2,000 ج.م', on: (o) => o.total > 2000 },
  { id: 'new', p: 10, t: 'أول أوردر للعميل', on: (o) => !o.prev }
];
export const risk = (o, all) => { const why = RULES.filter((r) => r.on(o, all)); return { score: Math.min(100, why.reduce((a, r) => a + r.p, 0)), why }; };
export const level = (n) => n >= 60 ? 'high' : n >= 30 ? 'mid' : 'low';
/** monthly cost of refused parcels: outbound + return shipping + packing, before and after */
export const loss = (c) => { const per = c.ship + c.back + c.pack, now = c.orders * c.rate / 100 * per, after = c.orders * c.goal / 100 * per; return { per, now, after, save: Math.max(0, now - after), parcels: Math.round(c.orders * c.rate / 100) }; };
const O = (id, name, phone, item, total, city, addr, prev, refused, min) => ({ id, name, phone, item, total, city, addr, prev, refused, min, st: 'new', dep: false, log: [] });
export const seed = () => ({ v: 2, sel: '1048', calc: { orders: 400, rate: 25, goal: 15, ship: 70, back: 45, pack: 12 }, dep: 60, orders: [
  O('1048', 'كريم عادل', '01000000011', 'ساعة رياضية', 2450, 'الجيزة', 'شارع المثال', 0, 1, 6), O('1047', 'هاجر سامي', '٠١٠ ٠٠٠٠ ٠٠١٢', 'طقم مفارش', 890, 'المنيا', 'شارع المثال، عمارة 12، الدور 3، شقة 6', 3, 0, 14), O('1046', 'محمد فتحي', '0100000001', 'سماعة بلوتوث', 640, 'القاهرة', 'ميدان المثال، برج النور، الدور 5', 0, 0, 22),
  O('1045', 'نورهان أشرف', '01000000014', 'شنطة ظهر', 720, 'الإسكندرية', 'شارع المثال البحري، عمارة 4، شقة 11', 1, 0, 35), O('1044', 'نورهان أشرف', '01000000014', 'شنطة ظهر', 720, 'الإسكندرية', 'شارع المثال البحري، عمارة 4، شقة 11', 1, 0, 37), O('1043', 'عمرو حلمي', '01000000015', 'مكنسة لاسلكية', 3150, 'أسيوط', 'حي المثال، عمارة 9، الدور 2', 5, 0, 48),
  { ...O('1042', 'سلمى رضا', '01000000016', 'طقم أكواب', 430, 'طنطا', 'شارع المثال، عمارة 2، شقة 1', 2, 0, 70), st: 'ok' }, { ...O('1041', 'بيتر نبيل', '01000000017', 'لمبة مكتب', 380, 'المنيا', 'شارع المثال، عمارة 7، الدور 1', 1, 0, 95), st: 'ship' }, { ...O('1040', 'إسراء ماهر', '01000000018', 'خلاط يد', 1150, 'سوهاج', 'جنب المدرسة', 0, 0, 120), st: 'call' }] });
