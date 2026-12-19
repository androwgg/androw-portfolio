import {
  $, h, mount, clear, svg, icon, num, fmtDate, fmtTime, toDate, iso, addDays, today, daysBetween,
  latinDigits, fmtPhone, matches, fold, uid, sum, rng, createStore, createRouter, toast, openDialog,
  confirmBox, field, setError, badge, empty, seg, demoBanner, copyText, nowHHMM, plural,
} from './core.js';
import { PRODUCT_ART, ART_BY_CAT, MARK, AWNING, BASKET, BOX, ROLL, SHELF, CRATE, I } from './art.js';

// ------------------------------------------------------------------ money and numbers
// Amounts with piasters always show two decimals ("38.40"); whole amounts show none ("38").
const NF0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const NF2 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const r2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const fmtN = (n) => { const v = r2(n); return Number.isInteger(v) ? NF0.format(v) : NF2.format(v); };
const egp = (n) => `${fmtN(n)} ج.م`;
const egp0 = (n) => `${NF0.format(Math.round(Number(n) || 0))} ج.م`; // whole pounds for big summary totals
const fx2 = (n) => NF2.format(r2(n)); // receipt columns: always 2 decimals
const pctOf = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const avg1 = (n) => (Math.round(n * 10) / 10).toFixed(1).replace(/\.0$/, '');
// an average count of pieces: "3.4 قطعة", but a whole number agrees like any count ("3 قطع", "قطعتين")
const avgPcs = (n) => { const a = avg1(n); return a.includes('.') ? `${a} قطعة` : cnt(Number(a), PCS); };

// Counted nouns: [one, two, 3..10, "one" spelled out for a single item]
const PCS = ['قطعة', 'قطعتين', 'قطع', 'قطعة واحدة'];
const ITEMS = ['صنف', 'صنفين', 'أصناف', 'صنف واحد'];
const INVS = ['فاتورة', 'فاتورتين', 'فواتير', 'فاتورة واحدة'];
const DAYS = ['يوم', 'يومين', 'أيام', 'يوم واحد'];
const CARTONS = ['كرتونة', 'كرتونتين', 'كراتين', 'كرتونة واحدة'];
const cnt = (n, forms, zero) => (Math.round(n) === 1 ? forms[3] : plural(n, forms, zero));

// A debounced call that can be cancelled or run right away.
function deferred(fn, ms) {
  let t = 0;
  const run = () => { clearTimeout(t); t = 0; fn(); };
  const call = () => { clearTimeout(t); t = setTimeout(run, ms); };
  call.cancel = () => { clearTimeout(t); t = 0; };
  return call;
}

// The shop opens 7 AM and closes 2 AM: anything before 3 AM belongs to the previous night's business day.
const prevDayMemo = new Map();
function prevDay(d) { let v = prevDayMemo.get(d); if (!v) { v = iso(addDays(d, -1)); prevDayMemo.set(d, v); } return v; }
const bizDay = (d, t) => (t < '03:00' ? prevDay(d) : d);
const curBiz = () => bizDay(today(), nowHHMM());
// minutes since the business day started (07:00 is 420, 01:30 next night is 1530)
const bizMin = (t) => { const [a, b] = t.split(':').map(Number); return (a < 3 ? a + 24 : a) * 60 + b; };
const finePointer = window.matchMedia('(pointer:fine)');
// Reads a typed amount: Arabic or Latin digits, optional 2 decimals. Returns NaN when invalid.
function parseNum(s, { int = false } = {}) {
  const v = latinDigits(String(s ?? '')).replace(/٫/g, '.').replace(/[,،\s]/g, '');
  if (!(int ? /^\d{1,7}$/ : /^\d{1,7}(\.\d{1,2})?$/).test(v)) return NaN;
  return Number(v);
}
const hm = (t) => { const [a, b] = t.split(':').map(Number); return a * 60 + b; };
const pad2 = (n) => String(n).padStart(2, '0');

// EAN-13: 12 digits + check digit.
function eanCheck(d12) { let s = 0; for (let i = 0; i < 12; i++) s += Number(d12[i]) * (i % 2 ? 3 : 1); return (10 - (s % 10)) % 10; }
const withCheck = (d12) => d12 + eanCheck(d12);
const validEan = (c) => /^\d{13}$/.test(c) && Number(c[12]) === eanCheck(c.slice(0, 12));

// ------------------------------------------------------------------ catalog (all names generic, no brands)
const CATS = [
  { k: 'dairy', l: 'ألبان', tone: '#2f80c5' },
  { k: 'bakery', l: 'مخبوزات', tone: '#d99a55' },
  { k: 'drinks', l: 'مشروبات', tone: '#2f80c5' },
  { k: 'grocery', l: 'بقالة', tone: '#1d7a40' },
  { k: 'clean', l: 'منظفات', tone: '#2f6fae' },
  { k: 'snacks', l: 'سناكس', tone: '#e08a2e' },
  { k: 'produce', l: 'خضار وفاكهة', tone: '#e0442f' },
];
const CAT = Object.fromEntries(CATS.map((c) => [c.k, c]));
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);

const METHODS = { cash: { l: 'كاش', ic: I.cash }, visa: { l: 'كارت', ic: I.card }, insta: { l: 'إنستاباي', ic: I.phone } };
const METHOD_KEYS = Object.keys(METHODS);

// Suppliers: when they visit (0 = Sunday) and at what time they deliver.
const SUPPLIERS = [
  { id: 'sd', name: 'ألبان الوادي (موزع)', phone: '01005550311', days: [0, 1, 2, 3, 4, 5, 6], at: '07:30', code: '1043' },
  { id: 'sb', name: 'مخبز البركة', phone: '01005550427', days: [0, 1, 2, 3, 4, 5, 6], at: '06:45', code: '2208' },
  { id: 'sw', name: 'مندوب المشروبات: حسن', phone: '01005550534', days: [0, 3], at: '11:00', code: '3117' },
  { id: 'sg', name: 'جملة الصفا للمواد الغذائية', phone: '01005550648', days: [1, 4], at: '12:00', code: '4062' },
  { id: 'sc', name: 'مخزن النظافة الحديثة', phone: '01005550752', days: [2, 6], at: '13:00', code: '5091' },
  { id: 'ss', name: 'موزع السناكس: كريم', phone: '01005550869', days: [2, 6], at: '10:30', code: '6135' },
  { id: 'sv', name: 'تاجر الخضار: عم رجب', phone: '01005550973', days: [0, 1, 2, 3, 4, 6], at: '07:00', code: '7024' },
];
const SUP_OF_CAT = { dairy: 'sd', bakery: 'sb', drinks: 'sw', grocery: 'sg', clean: 'sc', snacks: 'ss', produce: 'sv' };

// [name, category, drawing, tone, tone2, price, popularity, goes low at the end]
const CATALOG = [
  ['لبن كامل الدسم 1 لتر', 'dairy', 'carton', '#2f80c5', '', 52, 10],
  ['لبن خالي الدسم 1 لتر', 'dairy', 'carton', '#3aa0a0', '', 54, 4],
  ['لبن كامل الدسم نص لتر', 'dairy', 'carton', '#1d7a40', '', 28, 6],
  ['لبن رايب 1 لتر', 'dairy', 'carton', '#e08a2e', '', 46, 3],
  ['زبادي طبيعي 105 جم', 'dairy', 'cup', '#2f80c5', '#cfe3f5', 9, 9],
  ['زبادي بالفراولة 105 جم', 'dairy', 'cup', '#e0566b', '#f6c1c9', 11, 5],
  ['قشطة 200 جم', 'dairy', 'cup', '#c9a227', '#f5e6b3', 38, 3, 1],
  ['جبنة بيضا فيتا 500 جم', 'dairy', 'cheese', '#f3efe2', '', 78, 6],
  ['جبنة رومي 250 جم', 'dairy', 'cheese', '#f2c14e', '', 95, 3, 1],
  ['جبنة مثلثات 8 قطع', 'dairy', 'tub', '#2f80c5', '#e8f1fb', 52, 4],
  ['جبنة شيدر شرايح 200 جم', 'dairy', 'block', '#e8a33d', '', 88, 2],
  ['زبدة 200 جم', 'dairy', 'block', '#f5d76e', '', 92, 3],
  ['بيض أبيض 30 بيضة', 'dairy', 'eggs', '#fbf8f1', '', 215, 4],
  ['بيض بلدي 10 بيضات', 'dairy', 'eggs', '#e3b98a', '', 85, 2],

  ['عيش فينو 5 قطع', 'bakery', 'loaf', '', '', 15, 12],
  ['عيش شامي 5 أرغفة', 'bakery', 'pita', '', '', 12, 9],
  ['عيش توست أبيض 500 جم', 'bakery', 'toast', '#d99a55', '', 42, 4],
  ['عيش توست سن 500 جم', 'bakery', 'toast', '#a8692f', '', 46, 3],
  ['كرواسون سادة 3 قطع', 'bakery', 'croissant', '#e8b06a', '', 33, 4],
  ['كرواسون بالشوكولاتة 3 قطع', 'bakery', 'croissant', '#c98a4b', '', 42, 3, 1],
  ['بقسماط سادة 350 جم', 'bakery', 'toast', '#c98a4b', '', 35, 2],
  ['كيك بالشوكولاتة 6 قطع', 'bakery', 'cake', '#6b3f26', '', 40, 3],
  ['كيك فانيليا 6 قطع', 'bakery', 'cake', '#f1d79a', '', 38, 2],
  ['كعك بالسمسم 400 جم', 'bakery', 'biscuit', '#d9a066', '', 55, 2],

  ['مياه معدنية 1.5 لتر', 'drinks', 'bottle', '#2f80c5', '', 12, 12],
  ['مياه معدنية 600 مل', 'drinks', 'bottle', '#3aa0c8', '', 7, 9],
  ['مياه معدنية 6 زجاجات 1.5 لتر', 'drinks', 'bottle', '#1d5c9a', '', 68, 3],
  ['مشروب كولا 1 لتر', 'drinks', 'soda', '#4a2418', '#d6372f', 30, 6],
  ['مشروب ليمون 1 لتر', 'drinks', 'soda', '#3f9b3a', '#f2d64b', 30, 3],
  ['مشروب كولا كانز 330 مل', 'drinks', 'can', '#c62f2a', '#ffffff', 20, 6],
  ['مشروب برتقال كانز 330 مل', 'drinks', 'can', '#f08a24', '#ffd76a', 20, 4],
  ['مشروب طاقة كانز 250 مل', 'drinks', 'can', '#26332a', '#9bd14b', 35, 2],
  ['عصير مانجو 1 لتر', 'drinks', 'juicebox', '#f2a62e', '#f7c948', 48, 4],
  ['عصير برتقال 235 مل', 'drinks', 'juicebox', '#f08a24', '#ffb347', 15, 5],
  ['عصير جوافة 1 لتر', 'drinks', 'juicebox', '#e86c7a', '#9bd14b', 46, 2, 1],
  ['شاي فتلة 100 كيس', 'drinks', 'teabox', '#c62f2a', '', 95, 4],
  ['شاي ناعم 250 جم', 'drinks', 'teabox', '#1d7a40', '', 82, 3],
  ['قهوة تركي محوجة 200 جم', 'drinks', 'coffeepack', '#5a3420', '', 145, 2],
  ['قهوة 3 في 1، 12 كيس', 'drinks', 'coffeepack', '#b8312f', '', 110, 2],

  ['أرز مصري 1 كجم', 'grocery', 'sack', '#1d7a40', '', 42, 7],
  ['سكر أبيض 1 كجم', 'grocery', 'sack', '#2f80c5', '', 38, 7],
  ['دقيق فاخر 1 كجم', 'grocery', 'sack', '#e08a2e', '', 32, 3],
  ['عدس أصفر 500 جم', 'grocery', 'sack', '#e8a33d', '', 48, 3],
  ['ملح طعام 700 جم', 'grocery', 'sack', '#7d8e9a', '', 10, 3],
  ['زيت عباد الشمس 1 لتر', 'grocery', 'oil', '#f4c430', '#1d7a40', 98, 5],
  ['زيت خليط 800 مل', 'grocery', 'oil', '#e8b43a', '#c62f2a', 72, 4, 1],
  ['خل أبيض 1 لتر', 'grocery', 'oil', '#dfe9ef', '#2f80c5', 18, 2],
  ['سمنة نباتي 800 جم', 'grocery', 'tub', '#f2b632', '#fbe7a6', 165, 3],
  ['حلاوة طحينية 500 جم', 'grocery', 'tub', '#8a5a2b', '#e8cfa3', 85, 2],
  ['مكرونة اسباجتي 400 جم', 'grocery', 'pasta', '#2f6fae', '', 20, 6],
  ['مكرونة قلم 400 جم', 'grocery', 'pasta', '#c62f2a', '', 20, 5],
  ['شعرية 350 جم', 'grocery', 'pasta', '#e8a33d', '', 18, 2],
  ['فول مدمس 400 جم', 'grocery', 'tin', '#7a5a2b', '#e8a33d', 22, 5],
  ['تونة قطعة واحدة 160 جم', 'grocery', 'tin', '#2f6fae', '#f2b632', 72, 3],
  ['صلصة طماطم 360 جم', 'grocery', 'tin', '#c62f2a', '#3f9b3a', 26, 4],
  ['عسل أسود 700 جم', 'grocery', 'jar', '#4a2418', '#e8a33d', 55, 2, 1],
  ['مربى فراولة 450 جم', 'grocery', 'jar', '#c62f2a', '#f5f1e6', 58, 2],

  ['مسحوق غسيل أوتوماتيك 2.5 كجم', 'clean', 'powder', '#2f6fae', '#f2b632', 235, 2],
  ['مسحوق غسيل يدوي 1 كجم', 'clean', 'powder', '#1d7a40', '#9bd14b', 78, 2],
  ['سائل غسيل أطباق 1 لتر', 'clean', 'pump', '#7fbf3f', '#f2d64b', 55, 3],
  ['شامبو 400 مل', 'clean', 'pump', '#2f80c5', '#cfe3f5', 120, 2, 1],
  ['كلور 1 لتر', 'clean', 'jug', '#dfe9ef', '#2f80c5', 25, 3],
  ['منظف أرضيات ليمون 1 لتر', 'clean', 'jug', '#f2d64b', '#1d7a40', 48, 2],
  ['مناديل وش 500 منديل', 'clean', 'tissue', '#2f80c5', '', 45, 3],
  ['مناديل مطبخ رول 2 قطعة', 'clean', 'roll', '#1d7a40', '', 48, 2, 1],
  ['ورق تواليت 6 رولات', 'clean', 'roll', '#2f80c5', '', 85, 3],
  ['صابون إيد 125 جم', 'clean', 'soap', '#e86c7a', '', 22, 3],
  ['إسفنج مطبخ 3 قطع', 'clean', 'sponge', '#3f9b3a', '', 25, 2],
  ['أكياس زبالة 30 كيس', 'clean', 'roll', '#26332a', '', 40, 2],

  ['شيبس ملح 40 جم', 'snacks', 'chips', '#f2b632', '', 10, 9],
  ['شيبس جبنة 75 جم', 'snacks', 'chips', '#e08a2e', '', 20, 5],
  ['شيبس بابريكا 40 جم', 'snacks', 'chips', '#c62f2a', '', 10, 6],
  ['فشار بالزبدة 50 جم', 'snacks', 'chips', '#2f80c5', '', 15, 3],
  ['بسكويت شاي 200 جم', 'snacks', 'biscuit', '#e3b06c', '', 22, 4],
  ['بسكويت بالشوكولاتة 24 جم', 'snacks', 'biscuit', '#6b3f26', '', 8, 7],
  ['ويفر بالشوكولاتة 30 جم', 'snacks', 'bar', '#c62f2a', '', 10, 7],
  ['شوكولاتة باللبن 35 جم', 'snacks', 'bar', '#5a3420', '', 25, 5],
  ['شوكولاتة بالبندق 100 جم', 'snacks', 'bar', '#1d7a40', '', 75, 2, 1],
  ['لب سوري 250 جم', 'snacks', 'pouch', '#e8a33d', '', 65, 3],
  ['فول سوداني محمص 250 جم', 'snacks', 'pouch', '#c62f2a', '', 55, 3],
  ['كيك جاهز 60 جم', 'snacks', 'cake', '#e8b06a', '', 10, 6],
  ['لبان نعناع 10 قطع', 'snacks', 'bar', '#3aa0a0', '', 15, 3],

  ['طماطم 1 كجم', 'produce', 'round', '#e0442f', '#3f9b3a', 22, 8],
  ['بطاطس 1 كجم', 'produce', 'oval', '#d4ab6e', '', 20, 6],
  ['بصل أحمر 1 كجم', 'produce', 'onion', '#a8443f', '', 24, 5],
  ['توم بلدي 250 جم', 'produce', 'onion', '#f1ece0', '', 30, 2],
  ['خيار 1 كجم', 'produce', 'long', '#3f8f3a', '', 25, 4],
  ['جزر 1 كجم', 'produce', 'carrot', '#f08a24', '#3f9b3a', 22, 3],
  ['فلفل رومي 1 كجم', 'produce', 'round', '#3f9b3a', '#2f7d4a', 35, 2, 1],
  ['ليمون بلدي 1 كجم', 'produce', 'round', '#e3d23f', '#3f9b3a', 40, 3],
  ['موز 1 كجم', 'produce', 'banana', '#f2d04b', '', 38, 4],
  ['تفاح أحمر 1 كجم', 'produce', 'round', '#c62f2a', '#3f9b3a', 95, 2],
  ['برتقال بلدي 1 كجم', 'produce', 'round', '#f08a24', '#3f9b3a', 30, 4],
  ['جوافة 1 كجم', 'produce', 'round', '#9bc94b', '#3f8f3a', 40, 2],
];
const MARGIN = { dairy: 0.11, bakery: 0.17, drinks: 0.18, grocery: 0.12, clean: 0.17, snacks: 0.22, produce: 0.26 };
const PACK = { dairy: 12, bakery: 10, drinks: 12, grocery: 10, clean: 6, snacks: 12, produce: 10 };
const REFUND_REASONS = ['الزبون رجّعها', 'صنف بايظ أو منتهي', 'غلطة في الفاتورة', 'سبب تاني'];
const ADJ_REASONS = ['جرد دوري', 'هالك أو تالف', 'انتهت الصلاحية', 'غلطة في الاستلام'];
const DAMAGED = 'مرتجع تالف';
// What each drawing shows, for screen readers and tooltips in the product form.
const ART_NAMES = {
  carton: 'كرتونة لبن', cup: 'كوباية زبادي', cheese: 'قطعة جبنة', block: 'قالب', eggs: 'طبق بيض', tub: 'علبة بغطا',
  loaf: 'عيش فينو', pita: 'رغيف شامي', toast: 'عيش توست', croissant: 'كرواسون', cake: 'كيك', biscuit: 'بسكويت',
  bottle: 'زجاجة مياه', soda: 'زجاجة حاجة ساقعة', can: 'كانز', juicebox: 'علبة عصير', teabox: 'علبة شاي', coffeepack: 'كيس قهوة',
  sack: 'كيس بقالة', oil: 'إزازة زيت', pasta: 'كيس مكرونة', tin: 'علبة صفيح', jar: 'برطمان',
  powder: 'علبة مسحوق', jug: 'جركن', pump: 'إزازة ببامب', tissue: 'علبة مناديل', roll: 'رولات', soap: 'صابونة', sponge: 'إسفنجة',
  chips: 'كيس شيبس', bar: 'لوح شوكولاتة', pouch: 'كيس مكسرات',
  round: 'فاكهة مدورة', oval: 'بطاطس', onion: 'بصلة', long: 'خيارة', carrot: 'جزرة', banana: 'سباطة موز',
};

// Customers per hour of the business day (7 AM to 2 AM the next night).
const HOUR_W = { 0: 0.4, 1: 0.18, 7: 0.6, 8: 1.1, 9: 1.0, 10: 0.8, 11: 0.75, 12: 0.8, 13: 0.9, 14: 0.85, 15: 0.8, 16: 0.9, 17: 1.1, 18: 1.35, 19: 1.6, 20: 1.75, 21: 1.7, 22: 1.35, 23: 0.95 };
const OPEN_HOURS = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 0, 1];
const DOW_F = [1, 0.95, 0.95, 1, 1.15, 1.32, 1.05]; // Sunday..Saturday, Friday busiest

const shiftOf = (t) => { const H = Number(t.slice(0, 2)); return H >= 15 || H < 3 ? 'محمود' : 'منى'; };

// ------------------------------------------------------------------ seed
function seed() {
  const r = rng(2026);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const T = today();
  const BT = curBiz(); // today's business day
  const nowB = bizMin(nowHHMM());
  const supById = Object.fromEntries(SUPPLIERS.map((s) => [s.id, s]));
  const sumPop = sum(CATALOG, (c) => c[6]);
  const products = CATALOG.map((c, i) => {
    const [name, cat, art, tone, tone2, price, pop, low] = c;
    const m = MARGIN[cat] + (r() - 0.5) * 0.04;
    const cost = Math.round(price * (1 - m) * 4) / 4;
    const daily = (85 * 2.8 * pop) / sumPop;
    const min = Math.max(4, Math.ceil(daily * 2.2 / 2) * 2);
    const sup = SUP_OF_CAT[cat];
    const barcode = withCheck('622' + supById[sup].code + String(10031 + i * 37).padStart(5, '0'));
    const multi = art === 'bottle' || cat === 'produce' || (cat === 'bakery' && price < 20) ? 1.7 : 1.1;
    return { id: 'p' + (i + 1), name, cat, art, tone, tone2, price, cost, stock: Math.round(min * (2 + r() * 1.4)), min, sup, barcode, active: true, pop, low: !!low, baseCost: cost, daily: daily * multi };
  });
  // Weighted pickers: morning favours bread and dairy, evening favours drinks and snacks.
  const weightFor = (p, H) => {
    let w = p.pop;
    if (H >= 7 && H <= 10 && (p.cat === 'bakery' || p.cat === 'dairy')) w *= 2.3;
    if ((H >= 18 || H <= 1) && (p.cat === 'snacks' || p.cat === 'drinks')) w *= 1.4;
    return w;
  };
  const pickProduct = (H) => {
    const tot = sum(products, (p) => weightFor(p, H));
    let x = r() * tot;
    for (const p of products) { x -= weightFor(p, H); if (x <= 0) return p; }
    return products[products.length - 1];
  };
  const pickHour = (dow) => {
    const w = OPEN_HOURS.map((H) => HOUR_W[H] * (dow === 5 && (H === 12 || H === 13) ? 0.45 : 1) * (dow === 5 && H >= 18 ? 1.12 : 1));
    let x = r() * sum(w);
    for (let i = 0; i < w.length; i++) { x -= w[i]; if (x <= 0) return OPEN_HOURS[i]; }
    return 20;
  };

  const sales = []; const moves = [];
  const at = (date, tm) => (tm >= 1440 ? [iso(addDays(date, 1)), `${pad2(Math.floor((tm - 1440) / 60))}:${pad2(tm % 60)}`] : [date, `${pad2(Math.floor(tm / 60))}:${pad2(tm % 60)}`]);
  let no = 24101;
  for (let off = -29; off <= 0; off++) {
    const date = iso(addDays(BT, off)); // business day; after-midnight sales are stored with the next calendar date
    const dow = toDate(date).getDay();
    if (off === -12) products.filter((p) => p.cat === 'grocery').forEach((p) => { p.baseCost = Math.round(p.baseCost * 1.05 * 4) / 4; });
    const events = [];
    for (const p of products) { const s = supById[p.sup]; if (s.days.includes(dow)) events.push({ tm: hm(s.at), kind: 'in', p }); }
    // a little spoilage now and then
    if (r() < 0.22) events.push({ tm: 9 * 60 + Math.floor(r() * 50), kind: 'waste', p: pick(products.filter((p) => p.cat === 'dairy' || p.cat === 'produce')) });
    const n = Math.round(84 * DOW_F[dow] * (0.88 + r() * 0.24));
    for (let i = 0; i < n; i++) { const H = pickHour(dow); events.push({ tm: (H < 3 ? H + 24 : H) * 60 + Math.floor(r() * 60), kind: 'sale', H }); }
    events.sort((a, b) => a.tm - b.tm);
    for (const e of events) {
      if (off === 0 && e.tm >= nowB) continue;
      const [d, t] = at(date, e.tm);
      if (e.kind === 'in') {
        const p = e.p;
        const days = supById[p.sup].days;
        let gap = 1; while (!days.includes((dow + gap) % 7) && gap < 7) gap++;
        const reorder = p.min + p.daily * gap;
        if (p.stock > reorder) continue;
        if (p.low && off > -7 + (Number(p.id.slice(1)) % 4)) continue;
        const pack = PACK[p.cat];
        const qty = Math.max(pack, Math.ceil((reorder + p.daily * 2.5 + p.min - p.stock) / pack) * pack);
        const unit = p.baseCost;
        p.cost = r2((p.stock * p.cost + qty * unit) / (p.stock + qty));
        p.stock += qty;
        moves.push({ id: uid('m'), pid: p.id, type: 'in', qty, cost: unit, sup: p.sup, note: 'فاتورة مورد ' + (3000 + moves.length), d, t });
      } else if (e.kind === 'waste') {
        const p = e.p;
        if (p.stock < 2) continue;
        const q = 1 + Math.floor(r() * 2);
        p.stock -= q;
        moves.push({ id: uid('m'), pid: p.id, type: 'adj', qty: -q, cost: p.cost, sup: '', note: pick(['انتهت الصلاحية', 'هالك أو تالف']), d, t });
      } else {
        const k = 1 + Math.floor(Math.pow(r(), 1.7) * 6);
        const items = [];
        for (let j = 0; j < k; j++) {
          const p = pickProduct(e.H);
          if (items.some((x) => x.pid === p.id)) continue;
          let q = 1;
          if (p.art === 'bottle' && p.price < 20) q = 1 + Math.floor(r() * 3);
          else if (p.cat === 'bakery' && p.price < 20) q = 1 + Math.floor(r() * 2);
          else if (p.cat === 'produce') q = 1 + (r() < 0.35 ? 1 : 0);
          else if (r() < 0.12) q = 2;
          q = Math.min(q, p.stock);
          if (q <= 0) continue;
          p.stock -= q;
          items.push({ pid: p.id, n: p.name, qty: q, price: p.price, cost: p.cost });
        }
        if (!items.length) continue;
        const sub = r2(sum(items, (x) => x.price * x.qty));
        let disc = null; let discAmt = 0;
        const dr = r();
        if (sub >= 400 && dr < 0.04) { disc = { type: 'pct', value: 5 }; discAmt = r2((sub * 5) / 100); }
        else if (sub >= 150 && dr < 0.07) { disc = { type: 'amt', value: dr < 0.05 ? 5 : 10 }; discAmt = disc.value; }
        const total = r2(sub - discAmt);
        const mr = r();
        const method = mr < (total > 300 ? 0.55 : 0.74) ? 'cash' : mr < (total > 300 ? 0.8 : 0.88) ? 'visa' : 'insta';
        let paid = total;
        if (method === 'cash' && r() > 0.33) { const unit = total > 180 ? pick([50, 100, 200]) : pick([10, 20, 50, 100]); paid = Math.ceil(total / unit) * unit; }
        const s = { no, d, t, items, total, method, paid, by: shiftOf(t) };
        if (disc) { s.disc = disc; s.discAmt = discAmt; }
        if (method !== 'cash') s.ref = String(100000 + Math.floor(r() * 899999));
        s.bm = e.tm; s.bd = date; // seed only, removed below
        sales.push(s);
        no++;
      }
    }
  }
  // A few refunds: most whole invoices returned to stock, one partial, one damaged (written off, not restocked).
  const cands = sales.filter((s) => s.bd < BT && s.bd >= iso(addDays(BT, -26)) && s.total >= 40 && s.total <= 420);
  const chosen = new Set();
  while (chosen.size < 6 && cands.length) chosen.add(cands[Math.floor(r() * cands.length)]);
  const todays = sales.filter((s) => s.bd === BT && s.bm < nowB - 90 && s.total >= 30);
  if (todays.length) chosen.add(todays[Math.floor(r() * todays.length)]);
  const multi = sales.filter((s) => s.bd < iso(addDays(BT, -1)) && s.bd >= iso(addDays(BT, -20)) && s.items.length >= 3 && !chosen.has(s));
  const partial = multi.length ? multi[Math.floor(r() * multi.length)] : null;
  if (partial) chosen.add(partial);
  let k = 0;
  for (const s of chosen) {
    let bm = s.bm + 25 + Math.floor(r() * 120); let bd = s.bd;
    if (bm >= 26 * 60) { bd = iso(addDays(bd, 1)); bm = 10 * 60 + Math.floor(r() * 120); }
    // never in the future: a same-day refund lands just before now, a next-morning one stays on the sale's night
    if (bd === BT && bm >= nowB) { if (s.bd === BT) bm = Math.max(s.bm + 1, nowB - 5); else { bd = s.bd; bm = s.bm + 1; } }
    const [d, t] = at(bd, bm);
    const isPartial = s === partial;
    const reason = k === 2 ? REFUND_REASONS[1] : pick([REFUND_REASONS[0], REFUND_REASONS[0], REFUND_REASONS[2]]);
    const restock = reason !== REFUND_REASONS[1];
    const lines = isPartial ? [s.items[s.items.length - 1]] : s.items;
    const items = lines.map((it) => ({ pid: it.pid, qty: isPartial ? 1 : it.qty }));
    const amt = isPartial ? r2(sum(items, (x) => s.items.find((it) => it.pid === x.pid).price * x.qty) * (s.total / subOf(s))) : s.total;
    s.refunds = [{ d, t, reason, restock, items, amt }];
    for (const x of items) {
      const p = products.find((y) => y.id === x.pid);
      if (restock) p.stock += x.qty;
      else moves.push({ id: uid('m'), pid: p.id, type: 'adj', qty: -x.qty, cost: s.items.find((it) => it.pid === x.pid).cost, sup: '', note: `${DAMAGED}: فاتورة ${s.no}`, d, t });
    }
    k++;
  }
  sales.forEach((s) => { delete s.bm; delete s.bd; });
  products.forEach((p) => { delete p.pop; delete p.low; delete p.baseCost; delete p.daily; });
  return {
    seedDay: T,
    shop: { name: 'ماركت الرُّكن', address: 'ناصية شارع النصر وشارع المدارس (عنوان وهمي)', phone: '0100 555 0182', float: 500 },
    suppliers: SUPPLIERS.map(({ code, ...s }) => ({ ...s })),
    products, sales, moves, nextNo: no,
  };
}

// ------------------------------------------------------------------ store (everything read back is validated)
// v2: sale items keep the product name they were sold under; subtotal and change are derived; refunds can be partial.
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/; const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/; const HEX = /^#[0-9a-fA-F]{6}$/;
const realDateMemo = new Map();
const isDate = (s) => { if (typeof s !== 'string' || !DATE_RE.test(s)) return false; let v = realDateMemo.get(s); if (v === undefined) { v = iso(s) === s; realDateMemo.set(s, v); } return v; };
const isTime = (s) => typeof s === 'string' && TIME_RE.test(s);
const isNum = (n, a, b) => typeof n === 'number' && Number.isFinite(n) && n >= a && n <= b;
const isInt = (n, a, b) => Number.isInteger(n) && n >= a && n <= b;
const isStr = (s, max) => typeof s === 'string' && s.length <= max;
const okProduct = (p) => p && isStr(p.id, 40) && p.id && isStr(p.name, 80) && p.name && has(CAT, p.cat) && has(PRODUCT_ART, p.art)
  && typeof p.barcode === 'string' && /^\d{8,13}$/.test(p.barcode) && isNum(p.cost, 0, 1e6) && isNum(p.price, 0, 1e6) && isInt(p.stock, 0, 1e6) && isInt(p.min, 0, 1e5)
  && (p.tone === '' || HEX.test(p.tone)) && (p.tone2 === '' || HEX.test(p.tone2)) && typeof p.active === 'boolean' && isStr(p.sup, 40);
const okItem = (it) => it && isStr(it.pid, 40) && it.pid && isStr(it.n, 80) && it.n && isInt(it.qty, 1, 9999) && isNum(it.price, 0, 1e6) && isNum(it.cost, 0, 1e6);
function okRefunds(s) {
  if (s.refunds === undefined) return true;
  if (!Array.isArray(s.refunds) || !s.refunds.length || s.refunds.length > 30) return false;
  const sold = new Map(s.items.map((it) => [it.pid, it.qty]));
  const back = new Map(); let amt = 0;
  for (const r of s.refunds) {
    if (!r || !isDate(r.d) || !isTime(r.t) || !isStr(r.reason, 80) || typeof r.restock !== 'boolean' || !isNum(r.amt, 0, 1e9)) return false;
    if (!Array.isArray(r.items) || !r.items.length || r.items.length > 300) return false;
    for (const x of r.items) {
      if (!x || typeof x.pid !== 'string' || !sold.has(x.pid) || !isInt(x.qty, 1, 9999)) return false;
      back.set(x.pid, (back.get(x.pid) || 0) + x.qty);
      if (back.get(x.pid) > sold.get(x.pid)) return false;
    }
    amt += r.amt;
  }
  return amt <= s.total + 0.011;
}
function okSale(s) {
  if (!s || !isInt(s.no, 1, 1e9) || !isDate(s.d) || !isTime(s.t) || !Array.isArray(s.items) || !s.items.length || s.items.length > 300 || !s.items.every(okItem)) return false;
  if (new Set(s.items.map((it) => it.pid)).size !== s.items.length) return false;
  const sub = subOf(s);
  const da = s.discAmt === undefined ? 0 : s.discAmt;
  if (!isNum(da, 0, sub) || !isNum(s.total, 0.01, 1e9) || Math.abs(r2(sub - da) - s.total) > 0.011) return false;
  if (s.disc !== undefined && !(s.disc && (s.disc.type === 'amt' || s.disc.type === 'pct') && isNum(s.disc.value, 0, 1e6))) return false;
  return has(METHODS, s.method) && isNum(s.paid, s.total, 1e9) && (s.ref === undefined || isStr(s.ref, 40)) && isStr(s.by, 40) && okRefunds(s);
}
const okMove = (m) => m && isStr(m.id, 40) && isStr(m.pid, 40) && (m.type === 'in' || m.type === 'adj') && isInt(m.qty, -1e6, 1e6) && isNum(m.cost, 0, 1e6) && isStr(m.sup, 40) && isStr(m.note, 120) && isDate(m.d) && isTime(m.t);
const okSup = (s) => s && isStr(s.id, 40) && isStr(s.name, 80) && isStr(s.phone, 20) && Array.isArray(s.days) && s.days.length <= 7 && s.days.every((x) => isInt(x, 0, 6)) && isTime(s.at);
function validData(d) {
  try {
    return d.seedDay === today() && d.shop && isStr(d.shop.name, 40) && isStr(d.shop.address, 90) && isStr(d.shop.phone, 20) && isNum(d.shop.float, 0, 1e6)
      && Array.isArray(d.suppliers) && d.suppliers.length <= 50 && d.suppliers.every(okSup)
      && Array.isArray(d.products) && d.products.length > 0 && d.products.length <= 3000 && d.products.every(okProduct)
      && Array.isArray(d.sales) && d.sales.length <= 50000 && d.sales.every(okSale) && Array.isArray(d.moves) && d.moves.length <= 50000 && d.moves.every(okMove)
      && isInt(d.nextNo, 1, 1e9) && d.sales.every((s) => s.no < d.nextNo)
      && new Set(d.products.map((p) => p.id)).size === d.products.length && new Set(d.sales.map((s) => s.no)).size === d.sales.length;
  } catch (e) { return false; }
}

const store = createStore('rukn-market-demo', 2, seed, validData);
const db = () => store.data;
const prod = (id) => db().products.find((p) => p.id === id);
const saleByNo = (no) => db().sales.find((s) => s.no === no);
const supOf = (id) => db().suppliers.find((s) => s.id === id);
const pname = (id) => prod(id)?.name || 'صنف اتمسح';
const isLow = (p) => p.stock <= p.min;
const marginPct = (p) => (p.price > 0 ? ((p.price - p.cost) / p.price) * 100 : 0);
const cashierNow = () => shiftOf(nowHHMM());
const shiftName = () => (cashierNow() === 'محمود' ? 'وردية بالليل' : 'وردية الصبح');

// ---- sale math (one place, so the register, receipts, the drawer and reports always agree)
function subOf(s) { return r2(sum(s.items, (x) => x.price * x.qty)); }
const changeOf = (s) => r2(s.paid - s.total);
const discOf = (s) => s.discAmt || 0;
const refundsOf = (s) => s.refunds || [];
function backQty(s) { const m = new Map(); for (const r of refundsOf(s)) for (const x of r.items) m.set(x.pid, (m.get(x.pid) || 0) + x.qty); return m; }
const refundedAmt = (s) => r2(sum(refundsOf(s), (r) => r.amt));
const netTotal = (s) => r2(s.total - refundedAmt(s));
// each line with what is left of it after refunds
function netLines(s) { const b = backQty(s); return s.items.map((it) => ({ it, q: it.qty - (b.get(it.pid) || 0) })); }
function saleState(s) {
  if (!s.refunds) return 'ok';
  return netLines(s).every((x) => x.q === 0) ? 'full' : 'part';
}
const STATE_BADGE = { part: ['مرتجع جزئي', 'warn'], full: ['مرتجع', 'bad'] };

// Product picture: the drawing on a tinted square, coloured with the product's own tones.
function pic(p, cls = 'pic') {
  return h('span', { class: `${cls} cat-${p.cat}`, style: { '--tone': p.tone || CAT[p.cat].tone, '--tone2': p.tone2 || '#f2b632' } }, svg(PRODUCT_ART[p.art], 'pi'));
}

// Barcode drawn as real EAN-13 bars (always left to right).
const EAN_L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const EAN_G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
const EAN_R = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100'];
const EAN_P = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
function barcodeSvg(code, label) {
  const NS = 'http://www.w3.org/2000/svg';
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('class', 'bc');
  s.setAttribute('aria-hidden', 'true');
  s.setAttribute('focusable', 'false');
  if (!validEan(code)) return h('span', { class: 'num' }, code);
  const d = code.split('').map(Number);
  let bits = '101';
  for (let i = 1; i <= 6; i++) bits += (EAN_P[d[0]][i - 1] === 'L' ? EAN_L : EAN_G)[d[i]];
  bits += '01010';
  for (let i = 7; i <= 12; i++) bits += EAN_R[d[i]];
  bits += '101';
  s.setAttribute('viewBox', '0 0 103 34');
  for (let i = 0; i < bits.length; i++) {
    if (bits[i] !== '1') continue;
    const guard = i < 3 || (i >= 45 && i < 50) || i >= 92;
    const rc = document.createElementNS(NS, 'rect');
    rc.setAttribute('x', String(i + 4)); rc.setAttribute('y', '0'); rc.setAttribute('width', '1'); rc.setAttribute('height', guard ? '30' : '26');
    s.appendChild(rc);
  }
  return h('span', { class: 'bc-wrap' }, s, h('span', { class: 'bc-n num' }, label || code));
}

// ------------------------------------------------------------------ shell
const NAV = [['pos', 'البيع', I.pos], ['stock', 'المخزن', I.box], ['sales', 'المبيعات', I.receipt], ['reports', 'التقارير', I.chart]];
const app = $('#app');
const content = h('main', { id: 'main', class: 'content', tabindex: '-1' });
const titleEl = h('span', { class: 'top-title' });
const clockEl = h('span', { class: 'clock' });
const shiftEl = h('span', { class: 'top-shift' });
const todayEl = h('a', { class: 'top-today', href: '#/sales' });
const navLinks = {}; const tabLinks = {};
let lowBadge;

function brand() {
  return h('a', { class: 'brand', href: '#/pos' },
    h('span', { class: 'brand-mark' }, svg(MARK)),
    h('span', { class: 'brand-name' }, db().shop.name, h('span', { class: 'brand-sub' }, 'البيع والمخزن')));
}
function tickClock() {
  clockEl.textContent = `${fmtDate(today(), { day: true })} · ${fmtTime(nowHHMM())}`;
  mount(shiftEl, icon(I.user, 'ic-sm'), h('span', null, 'الكاشير ', h('b', null, cashierNow())), h('span', { class: 'top-dim' }, ` · ${shiftName()}`));
}
function tickToday() {
  const B = curBiz();
  const list = db().sales.filter((s) => bizDay(s.d, s.t) === B && saleState(s) !== 'full');
  mount(todayEl, h('span', { class: 'top-dim' }, 'النهارده '), h('b', { class: 'tnum' }, egp0(sum(list, netTotal))), h('span', { class: 'top-dim' }, ` · ${cnt(list.length, INVS, 'مفيش فواتير')}`));
  todayEl.setAttribute('aria-label', `مبيعات النهارده ${egp0(sum(list, netTotal))} من ${cnt(list.length, INVS, 'مفيش فواتير')}، افتح سجل المبيعات`);
}

// Reset also throws away the sale that is open on the register.
const resetter = { reset: () => { cart = []; cartDisc = null; discNote = ''; posPane = 'items'; store.reset(); } };

function buildShell() {
  lowBadge = h('span', { class: 'nav-n nav-low', hidden: true });
  const side = h('aside', { class: 'side', 'aria-label': 'القائمة' },
    svg(AWNING, 'side-awning'),
    brand(),
    h('nav', { 'aria-label': 'أقسام النظام' }, h('ul', { class: 'nav' }, NAV.map(([k, l, ic]) => {
      navLinks[k] = h('a', { href: '#/' + k }, icon(ic), l, k === 'stock' ? lowBadge : null);
      return h('li', null, navLinks[k]);
    }))),
    h('div', { class: 'side-foot' }, h('span', null, 'فاتحين من 7 الصبح لـ 2 بالليل'), h('span', null, 'اليوم بيتقفل الساعة 3 الفجر')));
  tickClock();
  const top = h('header', { class: 'topbar' }, brand(), titleEl, h('div', { class: 'top-tools' }, todayEl, shiftEl, clockEl));
  const tabbar = h('nav', { class: 'tabbar', 'aria-label': 'أقسام النظام' }, NAV.map(([k, l, ic]) => (tabLinks[k] = h('a', { href: '#/' + k }, icon(ic), l))));
  mount(app, demoBanner(resetter), h('div', { class: 'shell' }, side, h('div', { class: 'main' }, top, content)), tabbar);
}

function setActive(key, title) {
  for (const [k, a] of [...Object.entries(navLinks), ...Object.entries(tabLinks)]) {
    if (k === key) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  titleEl.textContent = title;
  document.title = `${title} | ${db().shop.name} (نسخة تجريبية)`;
  const low = db().products.filter((p) => p.active && isLow(p)).length;
  lowBadge.hidden = !low; lowBadge.textContent = num(low);
  lowBadge.setAttribute('aria-label', low === 1 ? 'صنف واحد قرب يخلص' : `${cnt(low, ITEMS)} قربت تخلص`);
  tickClock(); tickToday();
}

// ---- keeping keyboard focus across re-renders
// Controls that survive a redraw carry data-k ("kind|id|action"). After a redraw the element with the same key
// gets focus back; if it is gone, another control of the same record ("kind|id|"), then the page heading.
let focusMemo = null;
document.addEventListener('focusin', (e) => {
  if (!content.contains(e.target) || e.target === content) return;
  const el = e.target.closest('[data-k]');
  focusMemo = el ? el.dataset.k : null;
});
const shown = (el) => el.getClientRects().length > 0 && !el.disabled && (!el.checkVisibility || el.checkVisibility());
function byKey(k, root = content) { return [...root.querySelectorAll('[data-k]')].find((x) => x.dataset.k === k && shown(x)) || null; }
function focusFallback() {
  if (router.current?.name === 'pos' && finePointer.matches && scanInput && document.contains(scanInput)) { scanInput.focus({ preventScroll: true }); return; }
  const h1 = content.querySelector('h1');
  if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); } else content.focus({ preventScroll: true });
}
function restoreFocus(k = focusMemo) {
  let el = k ? byKey(k) : null;
  if (!el && k && k.includes('|')) {
    const pre = k.slice(0, k.lastIndexOf('|') + 1);
    const same = [...content.querySelectorAll('[data-k]')].filter((x) => x.dataset.k.startsWith(pre) && shown(x));
    el = same.find((x) => x.tagName === 'BUTTON') || same[0] || null; // prefer the record's next action
  }
  if (!el) { focusFallback(); return false; }
  el.focus({ preventScroll: true });
  return document.activeElement === el;
}
const lostFocus = () => { const ae = document.activeElement; return !ae || ae === document.body || !document.contains(ae); };
// When a dialog closes and the control that opened it was redrawn meanwhile, send focus to its new copy.
document.addEventListener('close', (e) => {
  if (!(e.target instanceof HTMLDialogElement)) return;
  setTimeout(() => { if (!document.querySelector('dialog[open]') && lostFocus()) restoreFocus(); }, 0);
}, true);

let lastRoute = '';
function page(key, title, cls, ...kids) {
  setActive(key, title);
  content.className = `content ${cls || ''}`;
  const y = window.scrollY;
  const route = location.hash;
  const same = route === lastRoute;
  const ae = document.activeElement;
  const hadFocus = same && content.contains(ae) && ae !== content;
  mount(content, ...kids);
  if (!same) {
    lastRoute = route; focusMemo = null;
    window.scrollTo(0, 0);
    if (!document.querySelector('dialog[open]') && (lostFocus() || !content.contains(document.activeElement))) content.focus({ preventScroll: true });
  } else {
    window.scrollTo(0, y);
    if (hadFocus && !document.querySelector('dialog[open]')) restoreFocus();
  }
}
function pageHead(title, sub, actions, kicker) {
  return h('div', { class: 'phead' }, h('div', null, kicker ? h('span', { class: 'kicker' }, kicker) : null, h('h1', { tabindex: '-1' }, title), sub ? h('p', null, sub) : null), actions ? h('div', { class: 'actions' }, actions) : null);
}
// Segmented control whose radios carry focus keys, so a redraw puts focus back on the chosen option.
function kseg(name, options, value, onChange, label) {
  const box = seg(name, options, value, onChange, label);
  box.querySelectorAll('input').forEach((i) => { i.dataset.k = `seg|${name}|${i.value}`; });
  return box;
}
function stat(l, v, s, ic, tone) {
  return h('div', { class: ['stat', tone && 'stat-' + tone] }, h('div', { class: 'l' }, icon(ic, 'ic-sm'), l), h('div', { class: 'v tnum' }, v), s ? h('div', { class: 's' }, s) : null);
}
// Enter in a text field submits its form (forms here have no visible submit button, the dialog footer has it).
function enterSubmits(form) {
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('input:not([type=checkbox]):not([type=radio])')) { e.preventDefault(); form.requestSubmit(); }
  });
  // editing a field clears its error right away
  form.addEventListener('input', (e) => { const f = e.target.closest('.field.has-err'); if (f && f.input === e.target) setError(f, ''); });
  return form;
}
// A status line inside a dialog: toasts are hidden behind an open modal, so dialogs speak here instead.
function dlgMsg() {
  const el = h('p', { class: 'dlg-msg', role: 'status', 'aria-live': 'polite', hidden: true });
  el.say = (text, tone = 'bad') => { el.className = `dlg-msg dlg-msg-${tone}`; el.textContent = text; el.hidden = !text; };
  return el;
}
const CROSS_TAB = 'البيانات اتغيرت من صفحة تانية مفتوحة، فالتعديل ده متحفظش. راجع البيانات وأكّد تاني.';
// Save and report: false means another tab saved first (nothing was stored) or the browser refused.
// When the browser refuses to store (private mode, full storage) the change still lives in this page, so it counts
// as done (the store already warns); only a newer copy from another tab means nothing happened.
function commit(msgEl) {
  if (store.save()) return true;
  if (!store.persistent) return true;
  if (msgEl) msgEl.say(CROSS_TAB, 'bad');
  return false;
}
// A copy button that says "اتنسخ" on itself for 2 seconds.
function copyBtn(label, getText, msgEl) {
  const txt = h('span', null, label);
  const b = h('button', { type: 'button', class: 'btn btn-sm', onclick: async () => {
    const tx = getText();
    if (!tx) { msgEl.say('كل الكميات صفر، مفيش حاجة تتنسخ', 'warn'); return; }
    const ok = await copyText(tx);
    msgEl.say(ok ? '' : 'المتصفح منع النسخ. علّم النص وانسخه بإيدك.', 'bad');
    if (ok) { txt.textContent = 'اتنسخ'; b.classList.add('is-done'); setTimeout(() => { txt.textContent = label; b.classList.remove('is-done'); }, 2000); }
  } }, icon(I.copy, 'ic-sm'), txt);
  return b;
}
const cardHead = (id, title, extra) => h('div', { class: 'card-head' }, h('h2', { id }, title), extra || null);

// ------------------------------------------------------------------ register (POS)
let cart = []; // [{pid, qty}]
let cartDisc = null; // {type: 'amt'|'pct', value}
let discNote = ''; // said on the receipt when a discount had to be dropped
let posCat = 'all'; let posPane = 'items'; let flashPid = null; let rovePid = null;
let scanInput = null; let gridEl = null; let receiptEl = null; let cartbarEl = null; let liveEl = null; let chipsEl = null;
const narrowMq = window.matchMedia('(max-width: 719px)');
narrowMq.addEventListener('change', () => { if (router.current?.name === 'pos') viewPos(); });
const EMPTY_SALE = 'الفاتورة فاضية. امسح باركود أو اختار صنف الأول';
// On phones and tablets the scan field is only focused when asked, so the keyboard does not jump up.
const focusScan = () => { if (scanInput && document.contains(scanInput) && finePointer.matches) { scanInput.focus({ preventScroll: true }); return true; } return false; };

const inCart = (pid) => cart.find((l) => l.pid === pid)?.qty || 0;
function totals() {
  const sub = r2(sum(cart, (l) => (prod(l.pid)?.price || 0) * l.qty));
  let da = 0;
  if (cartDisc && sub > 0) da = cartDisc.type === 'pct' ? r2((sub * cartDisc.value) / 100) : cartDisc.value;
  return { sub, da: r2(da), total: r2(sub - da), pieces: sum(cart, (l) => l.qty) };
}
// A fixed discount that is no longer smaller than the bill is dropped (the bill can never become free).
function checkDisc() {
  if (!cart.length) { cartDisc = null; discNote = ''; return; }
  if (cartDisc && cartDisc.type === 'amt') {
    const { sub } = totals();
    if (cartDisc.value >= sub) { discNote = `اتشال خصم ${egp(cartDisc.value)} لأن المجموع بقى ${egp(sub)} بس. اعمل خصم أصغر لو محتاج.`; cartDisc = null; announce(discNote); }
  }
}
// Keep the open sale in step with the data (after a refund, an edit elsewhere or another tab).
function syncCart() {
  cart = cart.filter((l) => { const p = prod(l.pid); return p && p.active && p.stock > 0; });
  cart.forEach((l) => { l.qty = Math.min(l.qty, prod(l.pid).stock); });
  checkDisc();
}

// Best sellers of the last 14 days first. Worked out once per saved change, not on every key press.
let popCache = { data: null, rev: -1, order: new Map() };
function popularity() {
  const d = db();
  if (popCache.data !== d || popCache.rev !== d.__rev) {
    const from = iso(addDays(today(), -13)); const order = new Map();
    for (const s of d.sales) { if (s.d >= from) for (const it of s.items) order.set(it.pid, (order.get(it.pid) || 0) + it.qty); }
    popCache = { data: d, rev: d.__rev, order };
  }
  return popCache.order;
}
function posProducts() {
  const q = scanInput ? scanInput.value : '';
  const code = latinDigits(q).replace(/^\s*\d{1,3}\s*[*×xX]\s*/, '').trim();
  const order = popularity();
  return db().products.filter((p) => p.active && (posCat === 'all' || p.cat === posCat) && (!code || matches(code, p.name, p.barcode)))
    .sort((a, b) => (order.get(b.id) || 0) - (order.get(a.id) || 0));
}

function addToCart(p, qty = 1) {
  if (!p.active) { toast(`${p.name} متوقف عن البيع`, 'warn'); return false; }
  const left = p.stock - inCart(p.id);
  if (left <= 0) { toast(p.stock ? `كل الكمية اللي في المخزن من ${p.name} في الفاتورة خلاص (${num(p.stock)})` : `${p.name} خلص من المخزن`, 'bad'); return false; }
  let q = qty;
  if (q > left) { q = left; toast(`مفيش في المخزن غير ${num(left)} بس من ${p.name}، اتضاف ${num(left)}`, 'warn'); }
  const line = cart.find((l) => l.pid === p.id);
  if (line) line.qty += q; else cart.push({ pid: p.id, qty: q });
  flashPid = p.id; discNote = '';
  refreshCart();
  announce(`اتضاف ${p.name}${q > 1 ? ` ${cnt(q, PCS)}` : ''}. الإجمالي ${egp(totals().total)}`);
  return true;
}
function setQty(pid, q) {
  const p = prod(pid); const line = cart.find((l) => l.pid === pid);
  if (!p || !line) return;
  if (!Number.isInteger(q) || q < 0) { toast('اكتب عدد صحيح', 'warn'); refreshCart(); return; }
  if (q === 0) { removeLine(pid); return; }
  if (q > p.stock) { toast(`مفيش في المخزن غير ${num(p.stock)} من ${p.name}`, 'warn'); q = p.stock; }
  line.qty = q; flashPid = null;
  refreshCart();
}
function removeLine(pid) {
  const i = cart.findIndex((l) => l.pid === pid);
  if (i < 0) return;
  cart.splice(i, 1);
  const next = cart[i] || cart[i - 1];
  refreshCart(); announce(`اتشال ${pname(pid)} من الفاتورة`);
  // focus the neighbouring line's delete button, or go back to scanning
  const el = next && byKey(`rc|${next.pid}|del`, receiptEl);
  if (el) el.focus({ preventScroll: true });
  else if (!focusScan()) receiptEl?.querySelector('.rc-head h2')?.focus({ preventScroll: true });
}
function announce(msg) { if (liveEl) { liveEl.textContent = ''; setTimeout(() => { liveEl.textContent = msg; }, 30); } }
function refreshCart() { checkDisc(); drawReceipt(); updateTiles(); drawCartbar(); }
function emptySale() { toast(EMPTY_SALE, 'warn'); announce(EMPTY_SALE); }

function handleScan() {
  const raw = latinDigits(scanInput.value).trim();
  if (!raw) { if (cart.length) openPay(); else emptySale(); return; }
  let qty = 1; let code = raw;
  const m = raw.match(/^(\d{1,4})\s*[*×xX]\s*(.*)$/);
  if (m) { qty = Number(m[1]); code = m[2].trim(); }
  if (!code) { toast('اكتب الباركود أو اسم الصنف بعد العلامة *', 'warn'); return; }
  if (qty < 1 || qty > 999) { toast('العدد لازم يكون من 1 لـ 999', 'warn'); return; }
  let p = null;
  if (/^\d{8,13}$/.test(code)) {
    // a 12-digit UPC is the same code as an EAN-13 that starts with 0
    p = db().products.find((x) => x.barcode === code) || (code.length === 12 ? db().products.find((x) => x.barcode === '0' + code) : null);
    if (!p) { toast(`الباركود ${code} مش متسجل. سجّله من المخزن`, 'bad'); scanInput.select(); return; }
  } else {
    const found = db().products.filter((x) => x.active && matches(code, x.name, x.barcode));
    const starts = found.filter((x) => fold(x.name).startsWith(fold(code)));
    if (found.length === 1) p = found[0];
    else if (starts.length === 1) p = starts[0];
    else if (!found.length) { toast('مفيش صنف بالاسم ده', 'warn'); scanInput.select(); return; }
    else {
      gridDraw.cancel(); drawGrid(); // the list must match the typed words before a tile takes focus
      announce(`فيه ${cnt(found.length, ITEMS)} بالاسم ده، اختار منهم بالأسهم`);
      toast(`فيه ${cnt(found.length, ITEMS)} بالاسم ده، اختار منهم بالأسهم`, 'warn');
      const first = gridEl.querySelector('.tile');
      if (first) { setRove(first); first.focus(); }
      return;
    }
  }
  if (addToCart(p, qty)) { scanInput.value = ''; gridDraw.cancel(); drawGrid(); }
}

let tileMap = new Map();
function setRove(tile) {
  rovePid = tile.dataset.pid;
  gridEl.querySelectorAll('.tile[tabindex="0"]').forEach((t) => { if (t !== tile) t.tabIndex = -1; });
  tile.tabIndex = 0;
}
function drawGrid() {
  if (!gridEl) return;
  const list = posProducts();
  const ae = document.activeElement;
  const hadTile = gridEl.contains(ae) && ae.classList.contains('tile') ? ae.dataset.pid : null;
  tileMap = new Map();
  if (!list.length) {
    mount(gridEl, h('div', { class: 'grid-empty' }, empty(BOX, 'مفيش أصناف بالكلام ده', 'جرّب جزء من الاسم، أو امسح الباركود، أو اختار قسم تاني.')));
    return;
  }
  const roving = list.some((p) => p.id === rovePid) ? rovePid : list[0].id;
  mount(gridEl, list.map((p) => {
    const left = h('span', { class: 'tile-left' });
    const qtyB = h('span', { class: 'tile-q num', 'aria-hidden': 'true' });
    const el = h('button', { type: 'button', class: 'tile', tabindex: p.id === roving ? '0' : '-1', dataset: { pid: p.id, k: `tile|${p.id}` }, onclick: () => { addToCart(p, 1); }, onfocus: (e) => setRove(e.currentTarget) },
      pic(p, 'tile-pic'), qtyB,
      h('span', { class: 'tile-name' }, p.name),
      h('span', { class: 'tile-foot' }, h('span', { class: 'ptag' }, h('b', { class: 'num' }, fmtN(p.price)), h('small', null, 'ج.م')), left));
    tileMap.set(p.id, { el, left, qtyB, p });
    return el;
  }));
  updateTiles();
  if (hadTile) { const t = tileMap.get(hadTile); if (t) t.el.focus({ preventScroll: true }); else gridEl.querySelector('.tile[tabindex="0"]')?.focus({ preventScroll: true }); }
}
const gridDraw = deferred(() => drawGrid(), 90);
function updateTiles() {
  for (const { el, left, qtyB, p } of tileMap.values()) {
    const q = inCart(p.id); const rest = p.stock - q;
    el.classList.toggle('is-out', rest <= 0);
    el.classList.toggle('is-low', rest > 0 && p.stock <= p.min);
    el.setAttribute('aria-disabled', rest <= 0 ? 'true' : 'false');
    left.textContent = p.stock === 0 ? 'خلص' : rest <= 0 ? 'كله في الفاتورة' : `باقي ${num(rest)}`;
    qtyB.textContent = q ? `×${num(q)}` : '';
    qtyB.hidden = !q;
    el.setAttribute('aria-label', `${p.name}، ${egp(p.price)}، ${left.textContent}${q ? `، في الفاتورة ${num(q)}` : ''}`);
  }
}
function gridKeys(e) {
  const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
  if (!keys.includes(e.key) || !e.target.classList.contains('tile')) return;
  const tiles = [...gridEl.querySelectorAll('.tile')];
  const i = tiles.indexOf(e.target);
  const top0 = tiles[0].offsetTop;
  let cols = tiles.findIndex((t) => t.offsetTop !== top0); if (cols < 1) cols = tiles.length;
  let j = i;
  if (e.key === 'ArrowLeft') j = i + 1; else if (e.key === 'ArrowRight') j = i - 1;
  else if (e.key === 'ArrowDown') j = i + cols; else if (e.key === 'ArrowUp') j = i - cols;
  else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = tiles.length - 1;
  e.preventDefault();
  if (j < 0) { scanInput.focus(); return; }
  const t = tiles[Math.min(j, tiles.length - 1)];
  setRove(t); t.focus();
}

function drawReceipt() {
  if (!receiptEl) return;
  const ae = document.activeElement;
  const keep = receiptEl.contains(ae) ? ae.closest('[data-k]')?.dataset.k : null;
  const t = totals();
  const no = db().nextNo;
  const lines = cart.length ? h('ol', { class: 'rc-lines', 'aria-label': 'أصناف الفاتورة' }, cart.map((l) => {
    const p = prod(l.pid);
    const qIn = h('input', { class: 'rc-qty tnum', type: 'text', inputmode: 'numeric', value: String(l.qty), 'aria-label': `عدد ${p.name}`, maxlength: 4, autocomplete: 'off', dataset: { k: `rc|${p.id}|qty` },
      // deferred: a change can fire while this input is being removed by a redraw
      onchange: (e) => { const v = parseNum(e.target.value, { int: true }); setTimeout(() => setQty(p.id, v), 0); },
      onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); if (!focusScan()) e.target.focus(); } },
      onfocus: (e) => e.target.select() });
    return h('li', { class: ['rc-line', flashPid === p.id && 'flash'], dataset: { pid: p.id } },
      h('div', { class: 'rc-name' }, h('span', null, p.name), h('span', { class: 'rc-unit tnum' }, h('bdi', null, `${fx2(p.price)} × ${l.qty}`))),
      h('div', { class: 'rc-ctl' },
        h('div', { class: 'stepper' },
          h('button', { type: 'button', class: 'st-btn', 'aria-label': `زوّد واحد ${p.name}`, dataset: { k: `rc|${p.id}|inc` }, onclick: () => setQty(p.id, l.qty + 1), disabled: l.qty >= p.stock }, icon(I.plus, 'ic-sm')),
          qIn,
          h('button', { type: 'button', class: 'st-btn', 'aria-label': `قلّل واحد ${p.name}`, dataset: { k: `rc|${p.id}|dec` }, onclick: () => setQty(p.id, l.qty - 1) }, icon(I.minus, 'ic-sm'))),
        h('span', { class: 'rc-amt tnum' }, fx2(p.price * l.qty)),
        h('button', { type: 'button', class: 'icon-btn rc-del', 'aria-label': `شيل ${p.name} من الفاتورة`, dataset: { k: `rc|${p.id}|del` }, onclick: () => removeLine(p.id) }, icon(I.trash, 'ic-sm'))));
  })) : h('div', { class: 'rc-empty' }, svg(BASKET, 'rc-empty-art'), h('p', null, h('b', null, 'الفاتورة لسه فاضية')), h('p', { class: 'muted' }, 'امسح باركود الصنف أو دوس عليه من الرفوف.'));

  const rows = [
    h('div', { class: 'rc-row' }, h('span', null, 'عدد القطع'), h('span', { class: 'tnum' }, num(t.pieces))),
    h('div', { class: 'rc-row' }, h('span', null, 'المجموع'), h('span', { class: 'tnum' }, fx2(t.sub))),
  ];
  if (cartDisc) rows.push(h('div', { class: 'rc-row rc-disc' }, h('span', null, 'خصم', cartDisc.type === 'pct' ? [' ', h('span', { class: 'num' }, `${num(cartDisc.value)}%`)] : null),
    h('span', { class: 'tnum' }, h('bdi', null, `- ${fx2(t.da)}`))));
  mount(receiptEl,
    h('div', { class: 'receipt' },
      h('header', { class: 'rc-head' },
        h('div', { class: 'rc-brand' }, svg(MARK, 'rc-mark'), h('div', null, h('h2', { tabindex: '-1' }, 'الفاتورة الحالية'), h('p', null, 'رقم ', h('span', { class: 'tnum' }, String(no)), ` · الكاشير ${cashierNow()}`))),
        cart.length ? h('button', { type: 'button', class: 'btn btn-ghost btn-sm rc-clear', dataset: { k: 'rc||clear' }, onclick: clearSale }, 'إلغاء') : null),
      h('div', { class: 'rc-sep', 'aria-hidden': 'true' }),
      h('div', { class: 'rc-scroll' }, lines),
      h('div', { class: 'rc-sep', 'aria-hidden': 'true' }),
      discNote ? h('p', { class: 'rc-note', role: 'status' }, icon(I.alert, 'ic-sm'), h('span', null, discNote)) : null,
      h('div', { class: 'rc-totals' }, rows,
        h('div', { class: 'rc-row rc-grand' }, h('span', null, 'المطلوب'), h('span', { class: 'rc-gv' }, h('span', { class: 'tnum' }, fx2(t.total)), h('small', null, ' ج.م')))),
      h('div', { class: 'rc-acts' },
        h('button', { type: 'button', class: 'btn btn-sm', dataset: { k: 'rc||disc' }, onclick: discountDialog, disabled: !cart.length }, icon(I.percent, 'ic-sm'), cartDisc ? 'عدّل الخصم' : 'خصم', h('kbd', null, 'F4')),
        h('button', { type: 'button', class: 'btn btn-primary btn-pay', dataset: { k: 'rc||pay' }, onclick: openPay, disabled: !cart.length }, icon(I.cash), 'ادفع', h('kbd', null, 'F9')))));
  const fl = flashPid && receiptEl.querySelector(`.rc-line[data-pid="${CSS.escape(flashPid)}"]`);
  if (fl) fl.scrollIntoView({ block: 'nearest' });
  if (keep && lostFocus()) {
    const el = byKey(keep, receiptEl) || (keep.includes('|') && [...receiptEl.querySelectorAll('[data-k]')].find((x) => x.dataset.k.startsWith(keep.slice(0, keep.lastIndexOf('|') + 1)) && shown(x)));
    if (el) el.focus({ preventScroll: true }); else if (!focusScan()) receiptEl.querySelector('.rc-head h2')?.focus({ preventScroll: true });
  }
}

function drawCartbar() {
  if (!cartbarEl) return;
  const t = totals();
  if (!narrowMq.matches) { clear(cartbarEl); return; }
  if (posPane === 'cart') {
    mount(cartbarEl, h('button', { type: 'button', class: 'btn btn-block', onclick: () => { posPane = 'items'; viewPos(); } }, icon(I.back, 'ic-sm'), 'رجوع للأصناف'));
    return;
  }
  mount(cartbarEl, h('div', { class: 'cb-sum' }, h('b', { class: 'tnum' }, egp(t.total)), h('span', null, cart.length ? `${cnt(t.pieces, PCS)} في الفاتورة` : 'الفاتورة فاضية')),
    h('button', { type: 'button', class: 'btn btn-primary', onclick: () => { posPane = 'cart'; viewPos(); }, 'aria-label': cart.length ? `افتح الفاتورة، فيها ${cnt(t.pieces, PCS)}` : 'افتح الفاتورة' },
      icon(I.receipt, 'ic-sm'), 'الفاتورة', cart.length ? h('span', { class: 'cb-n num', 'aria-hidden': 'true' }, num(t.pieces)) : null));
}

function clearSale() {
  const lines = cart.length;
  confirmBox('إلغاء الفاتورة الحالية', `${lines === 1 ? 'الصنف اللي في الفاتورة هيتشال' : `هيتشال ${cnt(lines, ITEMS)} من الفاتورة`} ومش هيتسجل بيع.`, { ok: 'ألغي الفاتورة', danger: true }).then((ok) => {
    if (!ok) return;
    cart = []; cartDisc = null; discNote = ''; refreshCart(); toast('اتلغت الفاتورة');
    setTimeout(() => { if (!focusScan()) receiptEl?.querySelector('.rc-head h2')?.focus({ preventScroll: true }); }, 0);
  });
}

function chipCounts() {
  const n = { all: 0 };
  for (const p of db().products) if (p.active) { n.all++; n[p.cat] = (n[p.cat] || 0) + 1; }
  return n;
}
function drawChips() {
  const n = chipCounts();
  mount(chipsEl, [['all', 'الكل'], ...CATS.map((c) => [c.k, c.l])].map(([k, l]) =>
    h('button', { type: 'button', class: ['chip', k !== 'all' && 'cat-' + k], 'aria-pressed': String(posCat === k), dataset: { k: `chip|${k}` }, onclick: (e) => {
      posCat = k; chipsEl.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === e.currentTarget))); drawGrid();
    } },
    k !== 'all' ? h('span', { class: 'chip-dot', 'aria-hidden': 'true' }) : null, l, h('span', { class: 'chip-n num' }, num(n[k] || 0)))));
  fadeChips();
}
// a soft fade on the side where more categories are hidden
function fadeChips() {
  if (!chipsEl) return;
  const over = chipsEl.scrollWidth - chipsEl.clientWidth;
  const left = Math.abs(chipsEl.scrollLeft);
  chipsEl.classList.toggle('fade-end', over > 2 && left < over - 2);
  chipsEl.classList.toggle('fade-start', over > 2 && left > 2);
}
window.addEventListener('resize', () => fadeChips());

// After a save while the register is open: redraw only what depends on the data.
function refreshPos() {
  if (!content.classList.contains('pane-' + (narrowMq.matches ? posPane : 'both'))) { viewPos(); return; }
  setActive('pos', 'البيع');
  drawChips(); drawGrid(); drawReceipt(); drawCartbar();
}

function viewPos() {
  syncCart();
  const narrow = narrowMq.matches;
  if (!narrow) posPane = 'items';
  scanInput = h('input', { id: 'scan', type: 'search', class: 'scan-in', placeholder: 'امسح الباركود أو اكتب الاسم', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'enter', 'aria-describedby': 'scan-hint', maxlength: 60,
    oninput: () => gridDraw(),
    onkeydown: (e) => {
      if (e.key === 'Enter') { e.preventDefault(); handleScan(); }
      else if (e.key === 'Escape' && scanInput.value) { e.preventDefault(); scanInput.value = ''; gridDraw.cancel(); drawGrid(); }
      else if (e.key === 'ArrowDown') { gridDraw.cancel(); drawGrid(); const f = gridEl.querySelector('.tile[tabindex="0"]') || gridEl.querySelector('.tile'); if (f) { e.preventDefault(); setRove(f); f.focus(); } }
    } });
  chipsEl = h('div', { class: 'chips', role: 'group', 'aria-label': 'الأقسام', onscroll: fadeChips });
  gridEl = h('div', { class: 'pgrid', onkeydown: gridKeys, role: 'group', 'aria-label': 'الأصناف على الرفوف، اتنقل بالأسهم' });
  receiptEl = h('div', { class: 'rc-wrap' });
  cartbarEl = h('div', { class: 'cartbar', role: 'region', 'aria-label': 'ملخص الفاتورة' });
  liveEl = h('div', { class: 'sr', role: 'status', 'aria-live': 'polite' });

  const left = h('section', { class: 'pos-items', 'aria-labelledby': 'pos-h' },
    h('h1', { id: 'pos-h', class: 'sr', tabindex: '-1' }, 'البيع'),
    h('div', { class: 'scanbar' },
      h('label', { class: 'scan', for: 'scan' }, icon(I.scan, 'ic scan-ic'), h('span', { class: 'sr' }, 'الباركود أو اسم الصنف'), scanInput, h('kbd', { class: 'scan-kbd' }, 'F2')),
      h('button', { type: 'button', class: 'btn btn-ghost keys-btn', onclick: keysDialog, 'aria-label': 'اختصارات الكيبورد' }, icon(I.keys), h('span', null, 'الاختصارات'))),
    h('p', { id: 'scan-hint', class: 'scan-hint' }, 'اكتب ', h('b', { class: 'num' }, '3*'), ' قبل الباركود عشان تضيف 3 قطع مرة واحدة. ', h('b', null, 'Enter'), ' والخانة فاضية بيفتح الدفع.'),
    chipsEl, gridEl);
  const right = h('aside', { class: 'pos-receipt', 'aria-label': 'الفاتورة' }, receiptEl);
  page('pos', 'البيع', `is-pos pane-${narrow ? posPane : 'both'}`, h('div', { class: 'pos' }, left, right), cartbarEl, liveEl);
  drawChips(); drawGrid(); drawReceipt(); drawCartbar();
  if (!narrow || posPane === 'items') { if (!document.querySelector('dialog[open]') && (document.activeElement === content || lostFocus())) focusScan(); }
  if (narrow && posPane === 'cart' && lostFocus()) receiptEl.querySelector('.rc-head h2')?.focus({ preventScroll: true });
}

function keysDialog() {
  const K = (k) => h('kbd', null, k);
  const rows = [
    [[K('F2'), ' أو ', K('/')], 'يروح لخانة الباركود'],
    [[K('Enter'), ' في الخانة'], 'يضيف الصنف اللي اتمسح أو اتكتب'],
    [[K('3*'), ' قبل الباركود'], 'يضيف 3 قطع مرة واحدة'],
    [['الأسهم'], 'تتنقل بين الأصناف على الرفوف'],
    [[K('F9'), ' أو ', K('Enter'), ' والخانة فاضية'], 'يفتح الدفع'],
    [[K('F4')], 'خصم على الفاتورة'],
    [[K('Esc')], 'يمسح الخانة أو يقفل الشاشة'],
  ];
  openDialog({ title: 'اختصارات الكيبورد', size: 'sm', body: h('dl', { class: 'keys' }, rows.map(([k, v]) => [h('dt', null, k), h('dd', null, v)])), actions: [{ label: 'تمام', kind: 'primary' }] });
}

function discountDialog() {
  if (!cart.length) { emptySale(); return; }
  if (document.querySelector('dialog[open]')) return;
  const t = totals();
  let type = cartDisc?.type || 'amt';
  const f = field({ label: 'قيمة الخصم', name: 'v', value: cartDisc ? String(cartDisc.value) : '', dir: 'ltr', attrs: { inputmode: 'decimal', maxlength: 9, autocomplete: 'off' } });
  const prev = h('p', { class: 'disc-prev', 'aria-live': 'polite' });
  const daOf = (v) => (type === 'pct' ? r2((t.sub * Math.min(v, 100)) / 100) : Math.min(v, t.sub));
  const upd = () => {
    const v = parseNum(f.input.value);
    if (!Number.isFinite(v) || v <= 0) { prev.textContent = `المجموع ${egp(t.sub)}`; return; }
    prev.textContent = `هيبقى المطلوب ${egp(t.sub - daOf(v))} بدل ${egp(t.sub)}`;
  };
  const setLabel = () => { f.querySelector('label').textContent = type === 'pct' ? 'النسبة (من 1 لـ 50)' : 'المبلغ بالجنيه'; };
  f.input.addEventListener('input', () => { setError(f, ''); upd(); });
  const typeSeg = seg('dtype', [['amt', 'مبلغ بالجنيه'], ['pct', 'نسبة %']], type, (v) => { type = v; setLabel(); setError(f, ''); upd(); }, 'نوع الخصم');
  setLabel(); upd();
  const apply = () => {
    const v = parseNum(f.input.value);
    if (type === 'pct') { if (!Number.isFinite(v) || v < 1 || v > 50 || !Number.isInteger(v)) { setError(f, 'النسبة رقم صحيح من 1 لـ 50'); f.input.focus(); return false; } }
    else if (!Number.isFinite(v) || v <= 0 || v >= t.sub) { setError(f, `المبلغ لازم يكون أكبر من صفر وأقل من ${egp(t.sub)}`); f.input.focus(); return false; }
    cartDisc = { type, value: r2(v) }; discNote = ''; refreshCart(); toast('اتطبق الخصم'); return true;
  };
  const dlg = openDialog({
    title: 'خصم على الفاتورة', size: 'sm',
    body: enterSubmits(h('form', { class: 'form', novalidate: true, onsubmit: (e) => { e.preventDefault(); if (apply()) dlg.close(); } }, typeSeg, f, prev)),
    actions: [
      cartDisc ? { label: 'شيل الخصم', kind: 'ghost', onClick: () => { cartDisc = null; discNote = ''; refreshCart(); toast('اتشال الخصم'); } } : { label: 'رجوع', kind: 'ghost' },
      { label: 'طبّق الخصم', kind: 'primary', icon: I.check, onClick: apply },
    ],
    onClose: () => setTimeout(() => { if (!focusScan() && lostFocus()) restoreFocus('rc||disc'); }, 0),
  });
}

function openPay() {
  if (document.querySelector('dialog[open]')) return;
  if (!cart.length) { emptySale(); return; }
  let t = totals();
  let method = 'cash'; let doneSale = null;
  const body = h('div', { class: 'pay' });
  const msg = dlgMsg();
  const fGot = field({ label: 'المبلغ اللي استلمته من الزبون', name: 'got', value: '', dir: 'ltr', hint: 'لو سبتها فاضية يبقى الزبون دفع المطلوب بالظبط.', attrs: { inputmode: 'decimal', maxlength: 9, autocomplete: 'off', placeholder: fmtN(t.total) } });
  const fRef = field({ label: 'رقم العملية (اختياري)', name: 'ref', value: '', dir: 'ltr', hint: 'من إيصال الماكينة أو رسالة التحويل: أرقام وحروف إنجليزي بس', attrs: { maxlength: 24, autocomplete: 'off' } });
  const change = h('div', { class: 'change', 'aria-live': 'polite' });
  const quick = h('div', { class: 'quick', role: 'group', 'aria-label': 'مبالغ سريعة' });
  const totalBox = h('div', { class: 'pay-total' });
  const drawTotal = () => mount(totalBox, h('span', null, 'المطلوب'), h('b', { class: 'tnum' }, egp(t.total)), h('span', { class: 'sub' }, `${cnt(t.pieces, PCS)}${t.da ? ` · بعد خصم ${egp(t.da)}` : ''}`));
  const updChange = () => {
    const v = fGot.input.value.trim() ? parseNum(fGot.input.value) : t.total;
    change.className = 'change';
    if (!Number.isFinite(v)) { change.textContent = 'اكتب المبلغ بالأرقام'; change.classList.add('is-bad'); return; }
    if (v < t.total) { change.textContent = `ناقص ${egp(t.total - v)}`; change.classList.add('is-bad'); return; }
    mount(change, h('span', null, 'الباقي للزبون'), h('b', { class: 'tnum' }, egp(v - t.total)));
    change.classList.add('is-ok');
  };
  const drawQuick = () => mount(quick, [['مظبوط', t.total], ...[50, 100, 200, 500].map((v) => [String(v), v])].map(([l, v]) => h('button', { type: 'button', class: 'btn btn-sm q-btn', disabled: v < t.total, onclick: () => { fGot.input.value = String(v); setError(fGot, ''); updChange(); fGot.input.focus(); } }, l === 'مظبوط' ? l : h('span', { class: 'num' }, l))));
  fGot.input.addEventListener('input', () => { setError(fGot, ''); updChange(); });
  fRef.input.addEventListener('input', () => setError(fRef, ''));
  const cashBox = h('div', { class: 'pay-cash' }, fGot, quick, change);
  const refBox = h('div', { class: 'pay-ref' }, fRef);
  const methodBox = h('div', { class: 'methods', role: 'radiogroup', 'aria-label': 'طريقة الدفع' }, METHOD_KEYS.map((k) => {
    const id = uid('pm');
    return [h('input', { type: 'radio', name: 'pm', id, value: k, checked: k === method, onchange: () => { method = k; drawMethod(); } }),
      h('label', { for: id, class: 'm-opt' }, icon(METHODS[k].ic), METHODS[k].l)];
  }));
  function drawMethod() {
    cashBox.hidden = method !== 'cash'; refBox.hidden = method === 'cash';
    (method === 'cash' ? fGot.input : fRef.input).focus();
  }
  function confirmPay() {
    msg.say('');
    syncCart();
    if (!cart.length) { msg.say('الفاتورة بقت فاضية. ارجع واختار الأصناف تاني.'); return false; }
    const fresh = totals();
    if (fresh.total !== t.total || fresh.pieces !== t.pieces) { t = fresh; drawTotal(); drawQuick(); updChange(); msg.say(`المطلوب اتغير وبقى ${egp(t.total)}. راجعه وأكّد تاني.`, 'warn'); return false; }
    if (t.total <= 0) { msg.say('المطلوب لازم يكون أكبر من صفر. شيل الخصم أو عدّله.'); return false; }
    let paid = t.total; let ref;
    if (method === 'cash') {
      const v = fGot.input.value.trim() ? parseNum(fGot.input.value) : t.total;
      if (!Number.isFinite(v) || v > 1000000) { setError(fGot, 'اكتب المبلغ بالأرقام'); fGot.input.focus(); return false; }
      if (v < t.total) { setError(fGot, `المبلغ أقل من المطلوب بـ ${egp(t.total - v)}`); fGot.input.focus(); return false; }
      paid = r2(v);
    } else {
      const raw = latinDigits(fRef.input.value).trim();
      if (raw && !/^[0-9A-Za-z-]{1,24}$/.test(raw)) { setError(fRef, 'رقم العملية أرقام وحروف إنجليزي وشَرطة بس، من غير مسافات'); fRef.input.focus(); return false; }
      ref = raw || undefined;
    }
    for (const l of cart) {
      const p = prod(l.pid);
      if (!p || !p.active || p.stock < l.qty) { msg.say(`الكمية المطلوبة من ${pname(l.pid)} مش موجودة في المخزن دلوقتي (الموجود ${num(p ? p.stock : 0)}).`); return false; }
    }
    const now = nowHHMM();
    const sale = {
      no: db().nextNo, d: today(), t: now,
      items: cart.map((l) => { const p = prod(l.pid); return { pid: p.id, n: p.name, qty: l.qty, price: p.price, cost: p.cost }; }),
      total: t.total, method, paid, by: cashierNow(),
    };
    if (cartDisc) { sale.disc = { ...cartDisc }; sale.discAmt = t.da; }
    if (ref) sale.ref = ref;
    sale.items.forEach((it) => { prod(it.pid).stock -= it.qty; });
    db().sales.push(sale); db().nextNo += 1;
    const keep = { cart: cart.map((l) => ({ ...l })), disc: cartDisc };
    cart = []; cartDisc = null; discNote = ''; posPane = 'items';
    if (!commit(msg)) { // another tab saved first: nothing was stored, the open sale comes back as it was
      cart = keep.cart; cartDisc = keep.disc; syncCart(); refreshCart();
      t = totals(); drawTotal(); drawQuick(); updChange(); return false;
    }
    doneSale = sale;
    return true;
  }
  drawTotal(); drawQuick();
  mount(body, totalBox, msg, methodBox,
    enterSubmits(h('form', { class: 'form', novalidate: true, onsubmit: (e) => { e.preventDefault(); if (confirmPay()) dlg.close('ok'); } }, cashBox, refBox)));
  updChange();
  const dlg = openDialog({
    title: 'الدفع', size: 'sm', body,
    actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'أكّد الدفع', kind: 'primary', icon: I.check, onClick: confirmPay }],
    onClose: () => setTimeout(() => { if (doneSale) showReceipt(doneSale, { fresh: true }); else if (!focusScan() && lostFocus()) restoreFocus('rc||pay'); }, 0),
  });
  drawMethod();
}

// ------------------------------------------------------------------ printed receipt (thermal, 80mm)
function receiptDoc(s) {
  const shop = db().shop;
  const pieces = sum(s.items, (x) => x.qty);
  const saleCode = withCheck('20' + String(s.no).padStart(10, '0'));
  const state = saleState(s); const back = backQty(s); const rf = refundsOf(s);
  const N = (v) => h('span', { class: 'num' }, v);
  return h('article', { class: ['rcpt', state === 'full' && 'is-refunded'], 'aria-label': `فاتورة رقم ${s.no}` },
    h('header', { class: 'rcpt-head' }, svg(MARK, 'rcpt-mark'), h('h3', null, shop.name), h('p', null, shop.address), h('p', { class: 'num' }, shop.phone)),
    h('div', { class: 'rcpt-meta' },
      h('span', null, 'فاتورة رقم ', h('b', { class: 'num' }, String(s.no))),
      h('span', null, fmtDate(s.d, { year: true }), ' · ', fmtTime(s.t)),
      h('span', null, `الكاشير: ${s.by}`)),
    state === 'full' ? h('p', { class: 'rcpt-stamp' }, `مرتجع ${fmtDate(rf[rf.length - 1].d)} · ${rf[rf.length - 1].reason}`)
      : state === 'part' ? h('p', { class: 'rcpt-stamp rcpt-stamp-part' }, `مرتجع جزئي · ${cnt(sum([...back.values()]), PCS)}`) : null,
    h('div', { class: 'rc-sep', 'aria-hidden': 'true' }),
    h('table', { class: 'rcpt-items' },
      h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'الصنف'), h('th', { scope: 'col' }, 'العدد'), h('th', { scope: 'col' }, 'السعر'), h('th', { scope: 'col' }, 'القيمة'))),
      h('tbody', null, s.items.map((it) => h('tr', null,
        h('td', null, h('bdi', null, it.n), back.get(it.pid) && state === 'part' ? h('span', { class: 'rcpt-back' }, `رجع منه ${cnt(back.get(it.pid), PCS)}`) : null),
        h('td', null, N(num(it.qty))), h('td', null, N(fx2(it.price))), h('td', null, N(fx2(it.price * it.qty))))))),
    h('div', { class: 'rc-sep', 'aria-hidden': 'true' }),
    h('div', { class: 'rcpt-tot' },
      h('div', null, h('span', null, `المجموع (${cnt(pieces, PCS)})`), N(fx2(subOf(s)))),
      discOf(s) ? h('div', null, h('span', null, 'خصم', s.disc?.type === 'pct' ? [' ', N(`${num(s.disc.value)}%`)] : null), N(`- ${fx2(discOf(s))}`)) : null,
      h('div', { class: 'rcpt-grand' }, h('span', null, 'الإجمالي'), h('span', { class: 'rc-gv' }, h('span', { class: 'num' }, fx2(s.total)), ' ج.م')),
      h('div', null, h('span', null, `الدفع: ${METHODS[s.method].l}`), N(fx2(s.paid))),
      s.method === 'cash' ? h('div', null, h('span', null, 'الباقي'), N(fx2(changeOf(s)))) : null,
      s.ref ? h('div', null, h('span', null, 'رقم العملية'), N(s.ref)) : null,
      rf.length ? [
        ...rf.map((r) => h('div', { class: 'rcpt-ref' }, h('span', null, `مرتجع ${fmtDate(r.d)}${r.restock ? '' : ' (تالف)'}`), N(`- ${fx2(r.amt)}`))),
        h('div', { class: 'rcpt-net' }, h('span', null, 'الصافي بعد المرتجع'), h('span', { class: 'rc-gv' }, N(fx2(netTotal(s))), ' ج.م')),
      ] : null),
    h('div', { class: 'rc-sep', 'aria-hidden': 'true' }),
    barcodeSvg(saleCode),
    h('p', { class: 'rcpt-vat' }, 'الأسعار شاملة ضريبة القيمة المضافة'),
    h('p', { class: 'rcpt-foot' }, 'شكرا لزيارتكم. الاستبدال خلال 14 يوم بالفاتورة والمنتج بحالته.'),
    h('p', { class: 'rcpt-demo' }, 'فاتورة من نظام تجريبي، البيانات وهمية'));
}

function printReceipt(s) {
  const root = h('div', { id: 'print-root' }, receiptDoc(s));
  document.body.appendChild(root);
  document.documentElement.classList.add('print-receipt');
  let done = false;
  const cleanup = () => { if (done) return; done = true; root.remove(); document.documentElement.classList.remove('print-receipt'); window.removeEventListener('afterprint', cleanup); };
  window.addEventListener('afterprint', cleanup);
  try { window.print(); } finally { setTimeout(cleanup, 500); }
}

function showReceipt(sale, { fresh = false } = {}) {
  const s = saleByNo(sale.no) || sale;
  const state = saleState(s);
  const actions = [{ label: 'اطبع', kind: fresh ? '' : 'ghost', icon: I.print, close: false, onClick: () => printReceipt(s) }];
  if (fresh) actions.push({ label: 'فاتورة جديدة', kind: 'primary', icon: I.plus });
  else {
    if (state !== 'full') actions.push({ label: state === 'part' ? 'مرتجع تاني' : 'مرتجع', kind: 'danger', icon: I.undo, onClick: () => { setTimeout(() => refundDialog(s.no)); } });
    actions.push({ label: 'رجوع', kind: state === 'full' ? 'primary' : 'ghost' });
  }
  openDialog({
    title: fresh ? 'اتدفعت الفاتورة' : `فاتورة رقم ${s.no}`, size: 'sm',
    body: [fresh ? h('div', { class: 'paid-note', role: 'status' }, icon(I.check), h('span', null, s.method === 'cash' && changeOf(s) ? `ادّي الزبون الباقي: ${egp(changeOf(s))}` : `اتسجل الدفع ${METHODS[s.method].l}`)) : null, h('div', { class: 'rcpt-frame' }, receiptDoc(s))],
    actions,
    onClose: () => { if (fresh) setTimeout(() => { if (router.current?.name === 'pos' && !focusScan() && lostFocus()) focusFallback(); }, 0); },
  });
}

// What goes back to the customer: the invoice discount is shared over the lines; the last refund gets the exact remainder.
function refundAmount(s, picked) {
  const left = refundedAmt(s);
  const completes = netLines(s).every((x) => x.q === (picked.get(x.it.pid) || 0));
  if (completes) return r2(s.total - left);
  const val = sum(s.items, (it) => it.price * (picked.get(it.pid) || 0));
  return Math.min(r2((val * s.total) / subOf(s)), r2(s.total - left));
}

function refundDialog(no) {
  const s0 = saleByNo(no);
  if (!s0 || saleState(s0) === 'full') return;
  const open = netLines(s0).filter((x) => x.q > 0);
  const many = open.length > 1 || open[0].q > 1;
  let mode = 'all';
  const msg = dlgMsg();
  const fReason = field({ label: 'سبب المرتجع', name: 'reason', type: 'select', options: REFUND_REASONS, value: REFUND_REASONS[0] });
  const chk = h('input', { type: 'checkbox', id: uid('rst'), checked: true });
  const chkText = h('span');
  const preview = h('p', { class: 'refund-prev', 'aria-live': 'polite' });
  const age = daysBetween(s0.d, today());
  const qtyIn = new Map();
  const linesBox = h('ul', { class: 'refund-lines', 'aria-label': 'الأصناف اللي هترجع' }, open.map(({ it, q }) => {
    const id = uid('rq');
    const inp = h('input', { id, type: 'text', inputmode: 'numeric', class: 'rq tnum', value: '0', maxlength: 4, autocomplete: 'off', 'aria-describedby': id + 'h', onfocus: (e) => e.target.select(),
      oninput: () => { inp.setAttribute('aria-invalid', 'false'); msg.say(''); upd(); } });
    qtyIn.set(it.pid, { inp, max: q, it });
    return h('li', null, h('label', { for: id, class: 'grow' }, h('span', { class: 'ellip' }, it.n), h('span', { class: 'sub', id: id + 'h' }, `${q < it.qty ? `اتباع ${num(it.qty)} وفاضل ${num(q)}` : `اتباع ${num(q)}`} · ${egp(it.price)} للقطعة · اكتب من 0 لـ ${num(q)}`)), inp);
  }));
  const picked = () => {
    const m = new Map(); let bad = null;
    if (mode === 'all') { for (const x of open) m.set(x.it.pid, x.q); return { m, bad }; }
    for (const [pid, { inp, max, it }] of qtyIn) {
      const v = inp.value.trim() === '' ? 0 : parseNum(inp.value, { int: true });
      if (!Number.isInteger(v) || v < 0 || v > max) { bad = bad || { inp, text: `عدد ${it.n} لازم يكون من 0 لـ ${num(max)}` }; continue; }
      if (v) m.set(pid, v);
    }
    return { m, bad };
  };
  function upd() {
    const { m, bad } = picked();
    const pcs = sum([...m.values()]);
    chkText.textContent = `رجّع الأصناف للمخزن${pcs ? ` (${cnt(pcs, PCS)})` : ''}. شيل العلامة لو البضاعة بايظة، وهتتسجل كهالك.`;
    if (bad) { preview.textContent = bad.text; preview.className = 'refund-prev is-bad'; return; }
    if (!m.size) { preview.textContent = 'اكتب عدد القطع اللي راجعة من كل صنف.'; preview.className = 'refund-prev'; return; }
    const amt = refundAmount(s0, m);
    preview.className = 'refund-prev is-ok';
    preview.textContent = `هيرجع للزبون ${egp(amt)} ${s0.method === 'cash' ? 'كاش من الدرج' : `على ${METHODS[s0.method].l}`} (${cnt(pcs, PCS)}).`;
  }
  fReason.input.addEventListener('change', () => { chk.checked = fReason.input.value !== REFUND_REASONS[1]; });
  const modeSeg = many ? seg('rmode', [['all', s0.refunds ? 'كل الباقي' : 'الفاتورة كلها'], ['some', 'أصناف معينة']], mode, (v) => {
    mode = v; linesBox.hidden = v !== 'some'; okBtnLabel(); upd();
    if (v === 'some') linesBox.querySelector('input')?.focus();
  }, 'نوع المرتجع') : null;
  linesBox.hidden = true;
  const form = enterSubmits(h('form', { class: 'form', novalidate: true, onsubmit: (e) => { e.preventDefault(); if (confirm()) dlg.close('ok'); } },
    msg,
    s0.refunds ? h('p', { class: 'note-info' }, icon(I.history, 'ic-sm'), `اتعمل مرتجع قبل كده بـ ${egp(refundedAmt(s0))}. الباقي في الفاتورة ${egp(netTotal(s0))}.`) : null,
    age > 14 ? h('p', { class: 'note-warn' }, icon(I.alert, 'ic-sm'), `الفاتورة دي من ${cnt(age, DAYS)}، يعني بعد مدة الاستبدال (14 يوم).`) : null,
    modeSeg, many ? linesBox : null, preview, fReason,
    h('label', { class: 'check', for: chk.id }, chk, chkText)));
  function confirm() {
    msg.say('');
    const s = saleByNo(no);
    if (!s || saleState(s) === 'full') { msg.say('الفاتورة دي اترجعت خلاص من صفحة تانية.'); return false; }
    const { m, bad } = picked();
    if (bad) { bad.inp.setAttribute('aria-invalid', 'true'); bad.inp.focus(); msg.say(bad.text); return false; }
    if (!m.size) { msg.say('اختار صنف واحد على الأقل وعدد القطع اللي راجعة.'); linesBox.querySelector('input')?.focus(); return false; }
    const left = new Map(netLines(s).map((x) => [x.it.pid, x.q]));
    for (const [pid, q] of m) if (q > (left.get(pid) || 0)) { msg.say('الكميات اتغيرت من صفحة تانية. اقفل الشاشة وافتحها تاني.'); return false; }
    const reason = REFUND_REASONS.includes(fReason.input.value) ? fReason.input.value : REFUND_REASONS[3];
    const d = today(); const t = nowHHMM();
    const rec = { d, t, reason, restock: chk.checked, items: [...m].map(([pid, qty]) => ({ pid, qty })), amt: refundAmount(s, m) };
    (s.refunds ||= []).push(rec);
    for (const x of rec.items) {
      const p = prod(x.pid); const it = s.items.find((y) => y.pid === x.pid);
      if (!p) continue;
      if (rec.restock) p.stock += x.qty;
      else db().moves.push({ id: uid('m'), pid: p.id, type: 'adj', qty: -x.qty, cost: it.cost, sup: '', note: `${DAMAGED}: فاتورة ${s.no}`, d, t });
    }
    if (!commit(msg)) return false;
    toast(saleState(s) === 'full' ? `اتعمل مرتجع للفاتورة ${s.no}، ورجع للزبون ${egp(rec.amt)}` : `اتعمل مرتجع جزئي من الفاتورة ${s.no}، ورجع للزبون ${egp(rec.amt)}`);
    return true;
  }
  const dlg = openDialog({
    title: `مرتجع فاتورة ${no}`, size: 'md', body: form,
    actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'أكّد المرتجع', kind: 'danger', icon: I.undo, onClick: confirm }],
  });
  const okBtn = [...dlg.el.querySelectorAll('.dlg-foot .btn')].pop();
  function okBtnLabel() { okBtn.lastChild.textContent = mode === 'all' ? (s0.refunds ? 'رجّع الباقي كله' : 'رجّع الفاتورة كلها') : 'رجّع الأصناف دي'; }
  okBtnLabel(); upd();
}

// ------------------------------------------------------------------ stock
let stQuery = ''; let stCat = 'all'; let stFilter = 'all'; let stSort = 'name'; let stLimit = 0;
const stPage = () => (narrowMq.matches ? 30 : 120);
function viewStock(param) {
  if (param === 'low') { stFilter = 'low'; stCat = 'all'; stQuery = ''; stLimit = 0; history.replaceState(null, '', '#/stock'); }
  if (!stLimit) stLimit = stPage();
  const P = db().products;
  const active = P.filter((p) => p.active);
  const low = active.filter(isLow);
  const out = active.filter((p) => p.stock === 0);
  const valCost = sum(active, (p) => p.cost * p.stock);
  const valPrice = sum(active, (p) => p.price * p.stock);

  const q = h('input', { type: 'search', value: stQuery, placeholder: 'دوّر بالاسم أو الباركود', 'aria-label': 'دوّر على صنف', autocomplete: 'off', maxlength: 60, dataset: { k: 'st|q' } });
  const fCat = h('select', { 'aria-label': 'القسم', class: 'sel-sm', dataset: { k: 'st|cat' }, onchange: (e) => { stCat = has(CAT, e.target.value) ? e.target.value : 'all'; stLimit = stPage(); draw(); } },
    h('option', { value: 'all', selected: stCat === 'all' }, 'كل الأقسام'), CATS.map((c) => h('option', { value: c.k, selected: stCat === c.k }, c.l)));
  const fSort = h('select', { 'aria-label': 'رتّب حسب', class: 'sel-sm', dataset: { k: 'st|sort' }, onchange: (e) => { stSort = e.target.value; draw(); } },
    [['name', 'رتّب بالاسم'], ['stock', 'الأقل رصيد الأول'], ['margin', 'الأعلى هامش الأول'], ['value', 'الأعلى قيمة في المخزن']].map(([v, l]) => h('option', { value: v, selected: stSort === v }, l)));
  const tbody = h('tbody');
  const foot = h('div', { class: 'tbl-foot' });
  const countEl = h('span', { class: 'sub', 'aria-live': 'polite' });
  function draw() {
    stQuery = q.value;
    let rows = P.filter((p) => (stFilter === 'off' ? !p.active : p.active) && (stCat === 'all' || p.cat === stCat) && matches(stQuery, p.name, p.barcode)
      && (stFilter !== 'low' || isLow(p)) && (stFilter !== 'out' || p.stock === 0));
    const cmp = { name: (a, b) => a.name.localeCompare(b.name, 'ar'), stock: (a, b) => a.stock / Math.max(1, a.min) - b.stock / Math.max(1, b.min), margin: (a, b) => marginPct(b) - marginPct(a), value: (a, b) => b.cost * b.stock - a.cost * a.stock };
    rows = rows.sort(has(cmp, stSort) ? cmp[stSort] : cmp.name);
    countEl.textContent = cnt(rows.length, ITEMS, 'مفيش أصناف');
    mount(tbody, rows.length ? rows.slice(0, stLimit).map((p) => {
      const m = marginPct(p);
      const ratio = Math.min(1, p.stock / Math.max(1, p.min * 3));
      return h('tr', { class: ['clickable', !p.active && 'is-off'], onclick: (e) => { if (!e.target.closest('button')) productDialog(p.id); } },
        h('td', { class: 't-main' }, h('div', { class: 'prow' }, pic(p, 'pic pic-sm'), h('div', { class: 'grow' },
          h('button', { type: 'button', class: 'row-link linkbtn', dataset: { k: `p|${p.id}|open` }, onclick: () => productDialog(p.id) }, h('bdi', null, p.name)),
          h('div', { class: 'sub' }, CAT[p.cat].l, !p.active ? h('span', null, ' ', badge('موقوف', 'neutral')) : null)))),
        h('td', { 'data-l': 'الباركود', class: 'col-bc' }, h('span', { class: 'num bc-txt' }, p.barcode)),
        h('td', { 'data-l': 'التكلفة', class: 't-end col-cost' }, h('span', { class: 'num' }, fmtN(p.cost))),
        h('td', { 'data-l': 'السعر', class: 't-end' }, h('span', { class: 'ptag ptag-sm' }, h('b', { class: 'num' }, fmtN(p.price)))),
        h('td', { 'data-l': 'الهامش', class: 't-end col-margin' }, h('span', { class: ['num', m < 0 ? 'txt-bad' : m < 8 ? 'txt-warn' : null] }, `${Math.round(m)}%`)),
        h('td', { 'data-l': 'الرصيد', class: 'col-stock' }, h('div', { class: 'meter-cell' },
          h('span', { class: ['meter', p.stock === 0 ? 'm-out' : isLow(p) ? 'm-low' : 'm-ok'], 'aria-hidden': 'true' }, h('i', { style: { inlineSize: `${Math.max(p.stock ? 6 : 0, ratio * 100)}%` } })),
          h('b', { class: 'num' }, num(p.stock)), p.stock === 0 ? badge('خلص', 'bad') : isLow(p) ? badge('قرب يخلص', 'warn') : null)),
        h('td', { 'data-l': 'الحد الأدنى', class: 't-end col-min' }, h('span', { class: 'num' }, num(p.min))),
        h('td', { 'data-l': '', class: 't-act' }, p.active
          ? h('button', { type: 'button', class: 'btn btn-sm', dataset: { k: `p|${p.id}|recv` }, onclick: () => receiveDialog(p.id), 'aria-label': `استلام بضاعة ${p.name}` }, icon(I.truck, 'ic-sm'), 'استلام')
          : h('button', { type: 'button', class: 'btn btn-sm', dataset: { k: `p|${p.id}|on` }, onclick: () => reactivate(p.id) }, icon(I.undo, 'ic-sm'), 'رجّعه للبيع')));
    }) : h('tr', null, h('td', { colspan: 8 }, empty(BOX, 'مفيش أصناف هنا', stFilter === 'off' ? 'مفيش أصناف موقوفة.' : 'جرّب كلمة تانية أو شيل الفلتر.'))));
    mount(foot, rows.length > stLimit ? h('button', { type: 'button', class: 'btn btn-sm', dataset: { k: 'st|more' }, onclick: () => { stLimit += stPage(); draw(); } }, `اعرض ${cnt(Math.min(stPage(), rows.length - stLimit), ITEMS)} كمان`) : null);
  }
  q.addEventListener('input', deferred(() => { stLimit = stPage(); draw(); }, 120));
  const filters = kseg('stf', [['all', 'الكل', active.length], ['low', 'قرب يخلص', low.length], ['out', 'خلص', out.length], ['off', 'موقوف', P.length - active.length]], stFilter, (v) => { stFilter = v; stLimit = stPage(); draw(); }, 'فلتر الرصيد');
  draw();
  page('stock', 'المخزن', '',
    h('section', { class: 'card hero' },
      h('div', { class: 'hero-txt' },
        h('span', { class: 'kicker' }, `${cnt(active.length, ITEMS)} على الرفوف`),
        h('h1', { tabindex: '-1' }, 'المخزن'),
        h('p', null, 'الرصيد بيتخصم لوحده مع كل فاتورة. سجّل البضاعة اللي بتوصل من الموردين، واعمل جرد لما العدد على الرف يختلف.'),
        h('div', { class: 'actions' },
          h('button', { class: 'btn btn-primary', type: 'button', dataset: { k: 'st|recv' }, onclick: () => receiveDialog() }, icon(I.truck), 'استلام بضاعة'),
          h('button', { class: 'btn', type: 'button', dataset: { k: 'st|new' }, onclick: () => productForm(null) }, icon(I.plus), 'صنف جديد'))),
      svg(SHELF, 'hero-art')),
    h('div', { class: 'stats' },
      stat('قيمة المخزون بالتكلفة', egp0(valCost), 'فلوسك اللي على الرفوف', I.box),
      stat('لو اتباع كله', egp0(valPrice), `ربح متوقع ${egp0(valPrice - valCost)}`, I.tag),
      stat('قرب يخلص', num(low.length), 'الرصيد وصل للحد الأدنى أو أقل', I.alert, 'warn'),
      stat('خلص خالص', num(out.length), out.length ? 'بيظهر للكاشير إنه خلص' : 'كل الأصناف موجودة', I.basket, out.length ? 'bad' : null)),
    low.length ? h('div', { class: 'strip' }, icon(I.alert), h('span', { class: 'grow' }, low.length === 1 ? 'فيه صنف واحد محتاج طلب توريد.' : `فيه ${cnt(low.length, ITEMS)} محتاجين طلب توريد.`),
      h('button', { type: 'button', class: 'btn btn-sm', dataset: { k: 'st|order' }, onclick: orderDialog }, icon(I.clip, 'ic-sm'), 'اعمل طلب توريد')) : null,
    h('div', { class: 'toolbar' }, h('div', { class: 'search' }, icon(I.search), q), fCat, fSort, filters, countEl),
    h('div', { class: 'card tbl-wrap' }, h('table', { class: 'tbl tbl-stack stock-tbl' },
      h('thead', null, h('tr', null, [['الصنف'], ['الباركود', 0, 0, 'col-bc'], ['التكلفة', 1, 0, 'col-cost'], ['السعر', 1], ['الهامش', 1, 0, 'col-margin'], ['الرصيد', 0, 0, 'col-stock'], ['الحد الأدنى', 1, 0, 'col-min'], ['', 0, 'إجراءات']].map(([t, e, sr, c]) => h('th', { scope: 'col', class: [e && 't-end', c] }, sr ? h('span', { class: 'sr' }, sr) : t)))), tbody), foot));
  if (stQuery && lostFocus()) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
}
async function reactivate(pid) {
  const p = prod(pid);
  if (!p || p.active) return;
  p.active = true;
  if (commit()) toast(`${p.name} رجع للبيع`);
}

// Every product movement: sales, refunds, receipts and counts, newest first, with the balance after each.
// A refund always brings the pieces back; damaged ones leave again at once as a write-off ("مرتجع تالف").
function movementsOf(p) {
  const list = [];
  for (const s of db().sales) {
    for (const it of s.items) {
      if (it.pid !== p.id) continue;
      list.push({ d: s.d, t: s.t, type: 'sale', qty: -it.qty, ref: `فاتورة ${s.no}`, sale: s, rank: 1, ord: s.no });
      for (const r of refundsOf(s)) for (const x of r.items) if (x.pid === p.id) list.push({ d: r.d, t: r.t, type: 'refund', qty: x.qty, ref: `فاتورة ${s.no}`, sale: s, rank: 1, ord: s.no + 0.5 });
    }
  }
  db().moves.forEach((m, i) => {
    if (m.pid !== p.id) return;
    list.push({ ord: i, rank: m.note.startsWith(DAMAGED) ? 2 : 0, d: m.d, t: m.t, type: m.type, qty: m.qty, sup: m.type === 'in' ? supOf(m.sup)?.name || '' : '', note: m.note, cost: m.cost });
  });
  list.sort((a, b) => (b.d + b.t).localeCompare(a.d + a.t) || b.rank - a.rank || b.ord - a.ord);
  let bal = p.stock;
  for (const x of list) { x.after = bal; bal -= x.qty; }
  return list;
}
const MOVE_T = { sale: ['بيع', 'neutral'], refund: ['مرتجع', 'info'], in: ['استلام', 'ok'], adj: ['جرد', 'warn'] };

function productDialog(pid) {
  const p = prod(pid);
  if (!p) return null;
  const moves = movementsOf(p);
  const from30 = iso(addDays(today(), -29));
  const sold30 = sum(moves.filter((x) => x.d >= from30 && (x.type === 'sale' || x.type === 'refund')), (x) => -x.qty);
  const daily = sold30 / 30;
  const cover = daily > 0 ? Math.floor(p.stock / daily) : null;
  let shown = 30;
  const list = h('ol', { class: 'moves' });
  const more = h('button', { type: 'button', class: 'btn btn-sm', onclick: () => { shown += 40; drawMoves(); } }, 'اعرض أقدم');
  function drawMoves() {
    mount(list, moves.length ? moves.slice(0, shown).map((x) => h('li', null,
      badge(x.type === 'adj' && x.note.startsWith(DAMAGED) ? 'هالك' : MOVE_T[x.type][0], x.type === 'adj' && x.note.startsWith(DAMAGED) ? 'bad' : MOVE_T[x.type][1]),
      h('div', { class: 'grow' }, h('div', { class: 'ellip' },
        x.sale ? [x.ref, h('button', { type: 'button', class: 'linkbtn mv-open', onclick: () => showReceipt(x.sale), 'aria-label': `افتح ${x.ref}` }, 'افتح')]
          : [x.sup ? h('span', { dir: 'auto' }, x.sup) : null, x.sup && x.note ? ' · ' : null, x.note ? h('span', { dir: 'auto' }, x.note) : null]),
        h('div', { class: 'sub' }, `${fmtDate(x.d)} · `, fmtTime(x.t))),
      h('b', { class: ['num', 'mv-q', x.qty > 0 ? 'txt-ok' : null] }, `${x.qty > 0 ? '+' : ''}${num(x.qty)}`),
      h('span', { class: 'mv-bal' }, h('span', { class: 'sr' }, 'الرصيد بعدها '), h('span', { class: 'num' }, num(x.after)))))
      : h('li', { class: 'muted' }, 'لسه مفيش حركة على الصنف ده.'));
    more.hidden = shown >= moves.length;
  }
  drawMoves();
  const later = (fn) => () => { setTimeout(() => fn(p.id)); };
  return openDialog({
    title: p.name, size: 'lg',
    body: h('div', { class: 'pd' },
      h('div', { class: 'pd-top' }, pic(p, 'pic pic-lg'),
        h('div', { class: 'grow' },
          h('p', { class: 'sub' }, `${CAT[p.cat].l} · المورد: `, h('span', { dir: 'auto' }, supOf(p.sup)?.name || 'مش محدد')),
          h('div', { class: 'pd-price' }, h('span', { class: 'ptag' }, h('b', { class: 'num' }, fmtN(p.price)), h('small', null, 'ج.م')), h('span', { class: 'sub' }, `التكلفة ${egp(p.cost)} · الهامش `, h('span', { class: 'num' }, `${Math.round(marginPct(p))}%`))),
          barcodeSvg(p.barcode)),
        h('dl', { class: 'pd-facts' },
          h('div', null, h('dt', null, 'الرصيد'), h('dd', { class: 'tnum' }, num(p.stock), isLow(p) ? badge(p.stock ? 'قرب يخلص' : 'خلص', p.stock ? 'warn' : 'bad') : null)),
          h('div', null, h('dt', null, 'الحد الأدنى'), h('dd', { class: 'tnum' }, num(p.min))),
          h('div', null, h('dt', null, 'اتباع آخر 30 يوم'), h('dd', { class: 'tnum' }, num(sold30))),
          h('div', null, h('dt', null, 'يكفي حوالي'), h('dd', null, cover === null ? 'مفيش بيع' : cover === 0 ? 'أقل من يوم' : cnt(cover, DAYS))))),
      h('h3', { class: 'pd-h' }, 'حركة الصنف', h('span', { class: 'sub' }, 'العمود الأخير هو الرصيد بعد كل حركة')),
      list, h('div', { class: 'pd-more' }, more)),
    actions: p.active ? [
      { label: 'تعديل', kind: 'ghost', icon: I.edit, onClick: later(productForm) },
      { label: 'جرد', kind: 'ghost', icon: I.clip, onClick: later(countDialog) },
      { label: 'استلام بضاعة', kind: 'primary', icon: I.truck, onClick: later(receiveDialog) },
    ] : [{ label: 'رجوع', kind: 'ghost' }, { label: 'رجّعه للبيع', kind: 'primary', icon: I.undo, onClick: () => { reactivate(p.id); } }],
  });
}

function productForm(pid) {
  const p0 = pid ? prod(pid) : null;
  const isNew = !p0;
  const v = p0 || { name: '', cat: 'grocery', art: 'sack', tone: '', tone2: '', price: '', cost: '', stock: 0, min: 6, sup: SUP_OF_CAT.grocery, barcode: '' };
  let art = v.art; let cat = v.cat;
  const msg = dlgMsg();
  const fName = field({ label: 'اسم الصنف', name: 'name', value: v.name, required: true, wide: true, hint: 'اكتب الحجم أو الوزن في الاسم، زي: زيت 1 لتر', attrs: { maxlength: 60, autocomplete: 'off' } });
  const fCat = field({ label: 'القسم', name: 'cat', type: 'select', options: CATS.map((c) => [c.k, c.l]), value: cat });
  const fSup = field({ label: 'المورد', name: 'sup', type: 'select', options: db().suppliers.map((s) => [s.id, s.name]), value: v.sup });
  const fBar = field({ label: 'الباركود', name: 'barcode', value: v.barcode, required: true, wide: true, dir: 'ltr', hint: '13 رقم زي المطبوع على العبوة. لو الصنف مالوش باركود دوس «اعمل باركود».', attrs: { inputmode: 'numeric', maxlength: 13, autocomplete: 'off' } });
  const genBtn = h('button', { type: 'button', class: 'btn btn-sm', onclick: () => { fBar.input.value = newBarcode(); setError(fBar, ''); } }, icon(I.scan, 'ic-sm'), 'اعمل باركود');
  fBar.insertBefore(h('div', { class: 'inline-row' }, fBar.input, genBtn), fBar.querySelector('.hint'));
  const fCost = field({ label: 'سعر التكلفة (جنيه)', name: 'cost', value: v.cost === '' ? '' : String(v.cost), required: true, dir: 'ltr', attrs: { inputmode: 'decimal', maxlength: 9, autocomplete: 'off' } });
  const fPrice = field({ label: 'سعر البيع (جنيه)', name: 'price', value: v.price === '' ? '' : String(v.price), required: true, dir: 'ltr', attrs: { inputmode: 'decimal', maxlength: 9, autocomplete: 'off' } });
  const fStock = isNew ? field({ label: 'الرصيد الحالي', name: 'stock', value: '0', dir: 'ltr', hint: 'العدد الموجود على الرف دلوقتي', attrs: { inputmode: 'numeric', maxlength: 6 } })
    : h('div', { class: 'field' }, h('span', { class: 'flabel' }, 'الرصيد الحالي'), h('p', { class: 'ro-val' }, h('b', { class: 'tnum' }, num(v.stock)), h('span', { class: 'sub' }, ' بيتغير من الاستلام والجرد بس')));
  const fMin = field({ label: 'الحد الأدنى', name: 'min', value: String(v.min), dir: 'ltr', hint: 'لما الرصيد يوصله يظهر في «قرب يخلص»', attrs: { inputmode: 'numeric', maxlength: 5 } });
  const marginLine = h('p', { class: 'margin-line wide', 'aria-live': 'polite' });
  const updMargin = () => {
    const c = parseNum(fCost.input.value); const pr = parseNum(fPrice.input.value);
    marginLine.className = 'margin-line wide';
    if (!Number.isFinite(c) || !Number.isFinite(pr) || pr <= 0) { marginLine.textContent = 'اكتب التكلفة وسعر البيع وهنحسبلك الهامش.'; return; }
    const m = ((pr - c) / pr) * 100;
    if (pr < c) { marginLine.classList.add('is-warn'); mount(marginLine, icon(I.alert, 'ic-sm'), `سعر البيع أقل من التكلفة، هتخسر ${egp(c - pr)} في كل قطعة. تقدر تحفظ عادي لو ده مقصود (عرض مثلا).`); }
    else if (pr === c) { marginLine.classList.add('is-warn'); mount(marginLine, icon(I.alert, 'ic-sm'), 'سعر البيع زي التكلفة بالظبط، مفيش ربح.'); }
    else mount(marginLine, `الهامش ${Math.round(m)}% · ربح ${egp(pr - c)} في القطعة`);
  };
  fCost.input.addEventListener('input', updMargin); fPrice.input.addEventListener('input', updMargin); updMargin();
  const artBox = h('div', { class: 'art-pick', role: 'radiogroup', 'aria-labelledby': 'art-l' });
  const drawArts = () => {
    const opts = ART_BY_CAT[cat];
    if (!opts.includes(art)) art = opts[0];
    mount(artBox, opts.map((a) => {
      const id = uid('ap');
      return [h('input', { type: 'radio', name: 'art', id, value: a, checked: a === art, onchange: () => { art = a; } }),
        h('label', { for: id, title: ART_NAMES[a] || 'رسمة' }, pic({ cat, art: a, tone: a === v.art ? v.tone : '', tone2: a === v.art ? v.tone2 : '' }, 'pic pic-sm'), h('span', { class: 'sr' }, ART_NAMES[a] || 'رسمة'))];
    }));
  };
  fCat.input.addEventListener('change', () => { cat = has(CAT, fCat.input.value) ? fCat.input.value : 'grocery'; fSup.input.value = SUP_OF_CAT[cat]; drawArts(); });
  drawArts();
  const form = enterSubmits(h('form', { class: 'form cols', novalidate: true, onsubmit: (e) => { e.preventDefault(); if (save()) dlg.close(); } },
    h('div', { class: 'wide' }, msg), fName, fCat, fSup, h('div', { class: 'field wide' }, h('span', { class: 'flabel', id: 'art-l' }, 'شكل الصنف على شاشة البيع'), artBox), fBar, fCost, fPrice, marginLine, fStock, fMin));

  function save() {
    msg.say('');
    const p = pid ? prod(pid) : null;
    if (pid && !p) { msg.say('الصنف ده اتمسح من صفحة تانية.'); return false; }
    const name = fName.input.value.trim().replace(/\s+/g, ' ').slice(0, 60);
    const barcode = latinDigits(fBar.input.value).replace(/\s/g, '');
    const cost = parseNum(fCost.input.value); const price = parseNum(fPrice.input.value);
    const min = parseNum(fMin.input.value, { int: true });
    const stock = isNew ? parseNum(fStock.input.value, { int: true }) : p.stock;
    setError(fName, name.length >= 3 ? '' : 'اكتب اسم الصنف (3 حروف على الأقل)');
    if (name.length >= 3 && db().products.some((x) => x !== p && x.name === name)) setError(fName, 'فيه صنف بنفس الاسم ده');
    let bErr = '';
    if (!/^\d{13}$/.test(barcode)) bErr = 'الباركود لازم يكون 13 رقم';
    else if (!validEan(barcode)) bErr = 'الباركود ده فيه رقم غلط (رقم التحقق الأخير مش مظبوط). راجعه من على العبوة';
    else if (db().products.some((x) => x.barcode === barcode && x !== p)) bErr = 'الباركود ده متسجل لصنف تاني';
    setError(fBar, bErr);
    setError(fCost, Number.isFinite(cost) && cost > 0 && cost <= 100000 ? '' : 'اكتب تكلفة من 0.01 لـ 100,000');
    setError(fPrice, Number.isFinite(price) && price > 0 && price <= 100000 ? '' : 'اكتب سعر من 0.01 لـ 100,000');
    setError(fMin, Number.isInteger(min) && min >= 0 && min <= 10000 ? '' : 'رقم صحيح من 0 لـ 10,000');
    if (isNew) setError(fStock, Number.isInteger(stock) && stock >= 0 && stock <= 100000 ? '' : 'رقم صحيح من 0 لـ 100,000');
    const bad = form.querySelector('.has-err');
    if (bad) { bad.querySelector('input,select')?.focus(); return false; }
    const sup = db().suppliers.some((s) => s.id === fSup.input.value) ? fSup.input.value : SUP_OF_CAT[cat];
    const keepTone = p && p.art === art;
    const vals = { name, cat, art, barcode, cost: r2(cost), price: r2(price), min, sup, tone: keepTone ? p.tone : '', tone2: keepTone ? p.tone2 : '' };
    if (isNew) {
      const np = { id: uid('p'), ...vals, stock, active: true };
      db().products.push(np);
      if (stock > 0) db().moves.push({ id: uid('m'), pid: np.id, type: 'in', qty: stock, cost: np.cost, sup: '', note: 'رصيد أول ما اتسجل الصنف', d: today(), t: nowHHMM() });
      if (!commit(msg)) return false;
      toast(`اتسجل ${name}`);
    } else {
      Object.assign(p, vals);
      if (!commit(msg)) return false;
      toast('اتحفظت بيانات الصنف');
    }
    return true;
  }
  const actions = [{ label: 'رجوع', kind: 'ghost' }, { label: isNew ? 'سجّل الصنف' : 'احفظ', kind: 'primary', icon: I.check, onClick: save }];
  if (!isNew) actions.unshift({ label: 'امسح الصنف', kind: 'ghost', icon: I.trash, onClick: () => { setTimeout(() => deleteProduct(pid)); } });
  const dlg = openDialog({ title: isNew ? 'صنف جديد' : `تعديل ${v.name}`, size: 'lg', body: form, actions });
}
function newBarcode() {
  const b = new Uint32Array(2);
  for (let i = 0; i < 50; i++) {
    crypto.getRandomValues(b);
    const c = withCheck('6229' + String(b[0] % 1e8).padStart(8, '0'));
    if (!db().products.some((p) => p.barcode === c)) return c;
  }
  return withCheck('622900000001');
}
async function deleteProduct(pid) {
  const p = prod(pid);
  if (!p) return;
  const used = db().sales.some((s) => s.items.some((it) => it.pid === p.id)) || db().moves.some((m) => m.pid === p.id);
  if (used) {
    if (await confirmBox('الصنف عليه حركات', `${p.name} اتباع أو اتسجل له استلام قبل كده، فمش هينفع يتمسح عشان الفواتير القديمة تفضل مظبوطة. هنوقفه عن البيع بدل كده ويختفي من شاشة الكاشير، وتقدر ترجّعه وقت ما تحب.`, { ok: 'أوقف الصنف', danger: true })) {
      const q = prod(pid); if (!q) return;
      q.active = false; if (commit()) toast(`${q.name} اتوقف عن البيع`);
    }
  } else if (await confirmBox('مسح الصنف', `هيتمسح ${p.name} نهائي.`, { ok: 'امسح', danger: true })) {
    db().products = db().products.filter((x) => x.id !== pid);
    if (commit()) toast('اتمسح الصنف');
  }
}

// Product search list used inside dialogs (receive goods).
function productPicker(onPick, preset) {
  const q = h('input', { type: 'search', placeholder: 'اكتب اسم الصنف أو الباركود', 'aria-label': 'دوّر على الصنف', autocomplete: 'off', maxlength: 60 });
  const results = h('ul', { class: 'list picker', 'aria-label': 'نتايج البحث' });
  const draw = () => {
    const found = db().products.filter((p) => p.active && matches(latinDigits(q.value), p.name, p.barcode))
      .sort((a, b) => (isLow(b) - isLow(a)) || a.name.localeCompare(b.name, 'ar')).slice(0, 7);
    mount(results, found.length ? found.map((p) => h('li', null, pic(p, 'pic pic-sm'),
      h('div', { class: 'grow' }, h('div', { class: 'ellip' }, h('bdi', null, p.name)), h('div', { class: 'sub' }, `الرصيد ${num(p.stock)}`, isLow(p) ? h('span', null, ' ', badge('قرب يخلص', 'warn')) : null)),
      h('button', { class: 'btn btn-sm', type: 'button', onclick: () => onPick(p), 'aria-label': `اختار ${p.name}` }, 'اختار'))) : h('li', { class: 'muted' }, 'مفيش صنف بالاسم ده.'));
  };
  q.addEventListener('input', deferred(draw, 100));
  q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); draw(); results.querySelector('button')?.click(); } });
  if (preset) q.value = preset;
  draw();
  return h('div', { class: 'picker-box' }, h('div', { class: 'search' }, icon(I.search), q), results);
}

function receiveDialog(pid) {
  let chosen = pid ? pid : null;
  const msg = dlgMsg();
  const body = h('div', { class: 'form' });
  let fQty; let fCost; let fSup; let fNote; let avgLine;
  function render() {
    const p = chosen ? prod(chosen) : null;
    if (!p) { chosen = null; mount(body, msg, h('p', { class: 'muted' }, 'اختار الصنف اللي وصل:'), productPicker((x) => { chosen = x.id; msg.say(''); render(); })); setTimeout(() => body.querySelector('input[type=search]')?.focus()); return; }
    fQty = field({ label: 'الكمية اللي وصلت', name: 'qty', value: '', required: true, dir: 'ltr', hint: `الكرتونة فيها ${num(PACK[p.cat])}`, attrs: { inputmode: 'numeric', maxlength: 6, autocomplete: 'off', placeholder: String(orderQty(p)) } });
    fCost = field({ label: 'تكلفة القطعة (جنيه)', name: 'cost', value: String(p.cost), required: true, dir: 'ltr', attrs: { inputmode: 'decimal', maxlength: 9, autocomplete: 'off' } });
    fSup = field({ label: 'المورد', name: 'sup', type: 'select', options: db().suppliers.map((s) => [s.id, s.name]), value: p.sup });
    fNote = field({ label: 'رقم فاتورة المورد أو ملاحظة', name: 'note', value: '', attrs: { maxlength: 60, autocomplete: 'off' } });
    avgLine = h('p', { class: 'margin-line wide', 'aria-live': 'polite' });
    const upd = () => {
      const q = parseNum(fQty.input.value, { int: true }); const c = parseNum(fCost.input.value);
      if (!Number.isInteger(q) || q <= 0 || !Number.isFinite(c)) { avgLine.textContent = `الرصيد دلوقتي ${num(p.stock)}، والتكلفة ${egp(p.cost)}.`; return; }
      const avg = r2((p.stock * p.cost + q * c) / (p.stock + q));
      avgLine.textContent = `الرصيد هيبقى ${num(p.stock + q)}، ومتوسط التكلفة ${egp(avg)}${avg > p.price ? '. خلي بالك: أعلى من سعر البيع' : ''}.`;
    };
    fQty.input.addEventListener('input', () => { setError(fQty, ''); upd(); }); fCost.input.addEventListener('input', () => { setError(fCost, ''); upd(); }); upd();
    mount(body, msg,
      h('div', { class: 'chosen' }, pic(p, 'pic pic-sm'), h('div', { class: 'grow' }, h('b', null, h('bdi', null, p.name)), h('div', { class: 'sub' }, `الرصيد ${num(p.stock)} · الحد الأدنى ${num(p.min)}`)),
        pid ? null : h('button', { type: 'button', class: 'btn btn-ghost btn-sm', onclick: () => { chosen = null; render(); }, 'aria-label': `غيّر الصنف، المختار ${p.name}` }, 'غيّر')),
      enterSubmits(h('form', { class: 'form cols', novalidate: true, onsubmit: (e) => { e.preventDefault(); if (save(false)) dlg.close(); } }, fQty, fCost, fSup, fNote, avgLine)));
    setTimeout(() => fQty.input.focus());
  }
  function save(again) {
    const p = chosen ? prod(chosen) : null;
    if (!p) { msg.say('اختار الصنف الأول من القايمة.', 'warn'); body.querySelector('input')?.focus(); return false; }
    const q = parseNum(fQty.input.value, { int: true }); const c = parseNum(fCost.input.value);
    setError(fQty, Number.isInteger(q) && q >= 1 && q <= 100000 ? '' : 'اكتب عدد صحيح من 1 لـ 100,000');
    setError(fCost, Number.isFinite(c) && c > 0 && c <= 100000 ? '' : 'اكتب تكلفة من 0.01 لـ 100,000');
    if (body.querySelector('.has-err')) { body.querySelector('.has-err input')?.focus(); return false; }
    const sup = db().suppliers.some((s) => s.id === fSup.input.value) ? fSup.input.value : p.sup;
    p.cost = r2((p.stock * p.cost + q * c) / (p.stock + q));
    p.stock += q;
    db().moves.push({ id: uid('m'), pid: p.id, type: 'in', qty: q, cost: r2(c), sup, note: fNote.input.value.trim().replace(/\s+/g, ' ').slice(0, 60), d: today(), t: nowHHMM() });
    if (!commit(msg)) return false;
    const done = `اتسجل استلام ${num(q)} من ${p.name}`;
    if (again) { chosen = null; render(); msg.say(`${done}. اختار الصنف اللي بعده.`, 'ok'); } else toast(done);
    return true;
  }
  render();
  const dlg = openDialog({
    title: 'استلام بضاعة', size: 'md', body,
    actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'احفظ واستلم صنف تاني', kind: 'ghost', close: false, onClick: () => save(true) }, { label: 'احفظ', kind: 'primary', icon: I.check, onClick: () => save(false) }],
  });
}

function countDialog(pid) {
  const p0 = prod(pid);
  if (!p0) return;
  const msg = dlgMsg();
  const fCnt = field({ label: 'العدد الفعلي على الرف', name: 'cnt', value: '', required: true, dir: 'ltr', hint: `الرصيد في السيستم ${num(p0.stock)}`, attrs: { inputmode: 'numeric', maxlength: 6, autocomplete: 'off' } });
  const fWhy = field({ label: 'السبب', name: 'why', type: 'select', options: ADJ_REASONS, value: ADJ_REASONS[0] });
  const diff = h('p', { class: 'margin-line', 'aria-live': 'polite' }, 'اكتب العدد اللي على الرف وهنقولك الفرق.');
  fCnt.input.addEventListener('input', () => {
    setError(fCnt, '');
    const c = parseNum(fCnt.input.value, { int: true });
    const d = c - p0.stock;
    diff.textContent = Number.isInteger(c) ? (d === 0 ? 'مفيش فرق.' : `الفرق ${d > 0 ? 'زيادة' : 'عجز'} ${cnt(Math.abs(d), PCS)} (${egp(Math.abs(d) * p0.cost)} بالتكلفة)`) : 'اكتب العدد بالأرقام.';
  });
  const save = () => {
    msg.say('');
    const p = prod(pid);
    if (!p) { msg.say('الصنف ده اتمسح من صفحة تانية.'); return false; }
    const c = parseNum(fCnt.input.value, { int: true });
    if (!Number.isInteger(c) || c < 0 || c > 100000) { setError(fCnt, 'اكتب عدد صحيح من 0 لـ 100,000'); fCnt.input.focus(); return false; }
    if (c === p.stock) { toast('الرصيد مظبوط، مفيش حاجة اتغيرت'); return true; }
    const why = ADJ_REASONS.includes(fWhy.input.value) ? fWhy.input.value : ADJ_REASONS[0];
    db().moves.push({ id: uid('m'), pid: p.id, type: 'adj', qty: c - p.stock, cost: p.cost, sup: '', note: `${why}: كان ${p.stock} وبقى ${c}`, d: today(), t: nowHHMM() });
    p.stock = c;
    if (!commit(msg)) return false;
    toast('اتسجل الجرد'); return true;
  };
  const dlg = openDialog({
    title: `جرد ${p0.name}`, size: 'sm',
    body: enterSubmits(h('form', { class: 'form', novalidate: true, onsubmit: (e) => { e.preventDefault(); if (save()) dlg.close(); } }, msg, fCnt, fWhy, diff)),
    actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'سجّل الجرد', kind: 'primary', icon: I.check, onClick: save }],
  });
}

// Suggested purchase: enough to reach twice the minimum, rounded up to whole cartons, grouped by supplier.
const orderQty = (p) => { const pack = PACK[p.cat]; return Math.max(1, Math.ceil(Math.max(1, p.min * 2 - p.stock) / pack)) * pack; };
const cartonsTxt = (q, pack) => (q % pack === 0 ? cnt(q / pack, CARTONS) : '');
function orderDialog() {
  const low = db().products.filter((p) => p.active && isLow(p));
  if (!low.length) { toast('مفيش أصناف محتاجة طلب دلوقتي'); return; }
  const msg = dlgMsg();
  const lines = low.map((p) => ({ p, q: orderQty(p), pack: PACK[p.cat] }));
  const groups = db().suppliers.map((s) => ({ s, items: lines.filter((l) => l.p.sup === s.id) })).filter((g) => g.items.length);
  const orphan = lines.filter((l) => !db().suppliers.some((s) => s.id === l.p.sup));
  if (orphan.length) groups.push({ s: { id: '', name: 'من غير مورد', phone: '' }, items: orphan });
  const totalEl = h('b', { class: 'tnum' });
  const textOf = (g) => {
    const its = g.items.filter((l) => l.q > 0);
    if (!its.length) return '';
    return [`طلب توريد من ${db().shop.name}`, `لـ: ${g.s.name}`, `التاريخ: ${fmtDate(today(), { year: true })}`, '',
      ...its.map((l) => { const c = cartonsTxt(l.q, l.pack); return `• ${l.p.name}: ${cnt(l.q, PCS)}${c ? ` (${c})` : ''}`; }), '', 'ياريت تأكدوا ميعاد التوصيل. شكرا.'].join('\n');
  };
  const recalc = () => { totalEl.textContent = egp(sum(lines, (l) => l.q * l.p.cost)); };
  const body = h('div', { class: 'order' },
    h('div', { class: 'order-top' }, svg(CRATE, 'order-art'), h('div', null,
      h('p', null, `${lines.length === 1 ? 'صنف واحد وصل' : `${cnt(lines.length, ITEMS)} وصلوا`} للحد الأدنى. الكمية المقترحة توصّل كل صنف لضعف الحد الأدنى بكراتين كاملة، وتقدر تعدّلها قبل ما تنسخ.`),
      h('p', { class: 'sub' }, 'التكلفة التقريبية: ', totalEl))),
    msg,
    groups.map((g) => h('section', { class: 'order-g', 'aria-label': g.s.name },
      h('div', { class: 'order-gh' }, h('div', { class: 'grow' }, h('h3', null, g.s.name), g.s.phone ? h('span', { class: 'sub num' }, fmtPhone(g.s.phone)) : null), copyBtn('انسخ الطلب', () => textOf(g), msg)),
      h('ul', { class: 'order-list' }, g.items.map((l) => {
        const id = uid('oq');
        const cart = h('span', { class: 'oq-c', id: id + 'c' });
        const showC = () => { cart.textContent = l.q ? (cartonsTxt(l.q, l.pack) || 'مش كرتونة كاملة') : 'مش هيتطلب'; };
        const inp = h('input', { id, type: 'text', inputmode: 'numeric', class: 'oq tnum', value: String(l.q), maxlength: 5, autocomplete: 'off', 'aria-describedby': id + 'h ' + id + 'c',
          oninput: (e) => { msg.say(''); const v = parseNum(e.target.value, { int: true }); const ok = Number.isInteger(v) && v >= 0 && v <= 99999; e.target.setAttribute('aria-invalid', ok ? 'false' : 'true'); if (ok) { l.q = v; recalc(); showC(); } else cart.textContent = 'رقم صحيح بس'; } });
        showC();
        return h('li', null, pic(l.p, 'pic pic-xs'), h('label', { for: id, class: 'grow' }, h('span', { class: 'ellip' }, h('bdi', null, l.p.name)), h('span', { class: 'sub', id: id + 'h' }, `كرتونة ${num(l.pack)} · عندك ${num(l.p.stock)} · الحد ${num(l.p.min)}`)), h('span', { class: 'oq-box' }, inp, cart));
      })))));
  recalc();
  const dlg = openDialog({
    title: 'طلب توريد مقترح', size: 'md', body,
    actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'انسخ الطلب كله', kind: 'primary', icon: I.copy, close: false, onClick: async (e) => {
      const btn = e.currentTarget; const tx = groups.map(textOf).filter(Boolean).join('\n\n------\n\n');
      if (!tx) { msg.say('كل الكميات صفر، مفيش حاجة تتنسخ', 'warn'); return; }
      const ok = await copyText(tx);
      msg.say(ok ? 'اتنسخ الطلب كله، ابعته للموردين.' : 'المتصفح منع النسخ. انسخ كل مورد لوحده أو جرّب تاني.', ok ? 'ok' : 'bad');
      if (ok) { const t = btn.lastChild; t.textContent = 'اتنسخ'; setTimeout(() => { t.textContent = 'انسخ الطلب كله'; }, 2000); }
    } }],
  });
  return dlg;
}

// ------------------------------------------------------------------ sales history
// All ranges are business days: a sale at 1 AM belongs to the night before.
let sRange = 'today'; let sFrom = null; let sTo = null; let sMethod = 'all'; let sStatus = 'all'; let sQuery = ''; let sLimit = 40;
const sBiz = (s) => bizDay(s.d, s.t);
function rangeDates(k) {
  const T = curBiz();
  if (k === 'today') return [T, T];
  if (k === 'yday') { const y = prevDay(T); return [y, y]; }
  if (k === 'week') return [iso(addDays(T, -6)), T];
  if (k === 'month') return [iso(addDays(T, -29)), T];
  return [sFrom || T, sTo || T];
}
function cashDrawer() {
  const B = curBiz();
  const cash = db().sales.filter((s) => s.method === 'cash');
  const cashIn = sum(cash.filter((s) => sBiz(s) === B), (s) => s.total);
  const outs = cash.flatMap((s) => refundsOf(s).filter((r) => bizDay(r.d, r.t) === B));
  const cashOut = sum(outs, (r) => r.amt);
  return { float: db().shop.float, cashIn: r2(cashIn), cashOut: r2(cashOut), nOut: outs.length, expect: r2(db().shop.float + cashIn - cashOut) };
}
function viewSales() {
  if (sRange !== 'custom') [sFrom, sTo] = rangeDates(sRange);
  const T = curBiz();
  const minD = iso(addDays(T, -60));
  const fFrom = h('input', { type: 'date', id: 'sd-from', value: sFrom, min: minD, max: T, class: 'date-sm', dataset: { k: 'sl|from' } });
  const fTo = h('input', { type: 'date', id: 'sd-to', value: sTo, min: minD, max: T, class: 'date-sm', dataset: { k: 'sl|to' } });
  const dateMsg = h('span', { class: 'date-msg', role: 'status', 'aria-live': 'polite' });
  const onDate = () => {
    const a = fFrom.value; const b = fTo.value;
    if (!isDate(a) || !isDate(b) || a > b || b > T || a < minD) { dateMsg.textContent = 'اختار فترة صحيحة: البداية قبل النهاية ومش بعد النهارده.'; dateMsg.classList.add('is-bad'); fFrom.value = sFrom; fTo.value = sTo; return; }
    sFrom = a; sTo = b; sRange = 'custom'; sLimit = 40; viewSales();
  };
  fFrom.addEventListener('change', onDate); fTo.addEventListener('change', onDate);
  const q = h('input', { type: 'search', value: sQuery, placeholder: 'رقم الفاتورة', 'aria-label': 'دوّر برقم الفاتورة', 'aria-describedby': 'sq-hint', inputmode: 'numeric', autocomplete: 'off', maxlength: 13, dataset: { k: 'sl|q' } });
  const qHint = h('span', { id: 'sq-hint', class: 'q-hint', 'aria-live': 'polite' });
  const inRange = db().sales.filter((s) => { const b = sBiz(s); return b >= sFrom && b <= sTo; });
  const list = inRange.filter((s) => (sMethod === 'all' || s.method === sMethod) && (sStatus === 'all' || (sStatus === 'refunded' ? s.refunds : !s.refunds)))
    .sort((a, b) => (b.d + b.t).localeCompare(a.d + a.t) || b.no - a.no);
  const kept = list.filter((s) => saleState(s) !== 'full');
  const withBack = list.filter((s) => s.refunds).length;
  const revenue = sum(kept, netTotal);
  // refunds made during the range (by refund date), the same way the cash drawer counts them
  const refundsIn = db().sales.filter((s) => sMethod === 'all' || s.method === sMethod).flatMap((s) => refundsOf(s).filter((r) => { const b = bizDay(r.d, r.t); return b >= sFrom && b <= sTo; }));
  const tbody = h('tbody');
  const foot = h('div', { class: 'tbl-foot' });
  const countEl = h('span', { class: 'sub', 'aria-live': 'polite' });
  function draw() {
    const raw = latinDigits(q.value);
    sQuery = raw.replace(/\D/g, '');
    qHint.textContent = /\D/.test(raw.trim()) ? (sQuery ? `بندوّر بالأرقام بس: ${sQuery}` : 'رقم الفاتورة أرقام بس') : '';
    // a scanned receipt barcode (20 + 10 digits + check) also finds its sale
    const want = sQuery.length === 13 && sQuery.startsWith('20') ? String(Number(sQuery.slice(2, 12))) : sQuery;
    const rows = want ? list.filter((s) => String(s.no).includes(want)) : list;
    countEl.textContent = cnt(rows.length, INVS, 'مفيش فواتير');
    mount(tbody, rows.length ? rows.slice(0, sLimit).map((s) => {
      const st = saleState(s);
      return h('tr', { class: ['clickable', st !== 'ok' && 'is-refunded'], onclick: (e) => { if (!e.target.closest('button')) showReceipt(s); } },
        h('td', { class: 't-main' }, h('button', { type: 'button', class: 'row-link linkbtn', dataset: { k: `s|${s.no}|open` }, onclick: () => showReceipt(s), 'aria-label': `افتح فاتورة ${s.no}` }, h('span', { class: 'num' }, String(s.no))),
          st !== 'ok' ? h('span', null, ' ', badge(...STATE_BADGE[st])) : null),
        h('td', { 'data-l': 'الوقت', class: 'nowrap' }, sFrom === sTo ? '' : `${fmtDate(sBiz(s))} · `, fmtTime(s.t)),
        h('td', { 'data-l': 'الأصناف', class: 'col-items' }, h('span', { class: 'ellip items-cell' }, s.items.map((it) => it.n).join('، '))),
        h('td', { 'data-l': 'القطع', class: 't-end' }, h('span', { class: 'num' }, num(sum(s.items, (x) => x.qty)))),
        h('td', { 'data-l': 'الدفع' }, h('span', { class: `mtag m-${s.method}` }, icon(METHODS[s.method].ic, 'ic-sm'), METHODS[s.method].l)),
        h('td', { 'data-l': 'الخصم', class: 't-end col-disc' }, discOf(s) ? h('span', { class: 'tnum nowrap' }, egp(discOf(s))) : h('span', { class: 'muted' }, 'مفيش')),
        h('td', { 'data-l': st === 'part' ? 'الصافي' : 'الإجمالي', class: 't-end' },
          st === 'part' ? h('span', { class: 'tot-part' }, h('b', { class: 'tnum nowrap' }, egp(netTotal(s))), h('s', { class: 'tnum nowrap muted' }, egp(s.total)))
            : h('b', { class: ['tnum', 'nowrap', st === 'full' && 'struck'] }, egp(s.total))));
    }) : h('tr', null, h('td', { colspan: 7 }, empty(ROLL, 'مفيش فواتير', 'غيّر الفترة أو الفلتر، أو دوّر برقم تاني.'))));
    mount(foot, rows.length > sLimit ? h('button', { type: 'button', class: 'btn btn-sm', dataset: { k: 'sl|more' }, onclick: () => { sLimit += 60; draw(); } }, `اعرض ${cnt(Math.min(60, rows.length - sLimit), INVS)} كمان`) : rows.length > 12 ? h('span', { class: 'sub' }, 'دي كل الفواتير في الفترة دي') : null);
  }
  q.addEventListener('input', deferred(() => { sLimit = 40; draw(); }, 120));
  draw();
  const dr = cashDrawer();
  const showDrawer = sTo === T;
  const onlyBack = sStatus === 'refunded';
  const pcsKept = sum(kept, (s) => sum(netLines(s), (x) => x.q));
  const statCards = [
    onlyBack ? null : stat('الإيراد', egp0(revenue), `${cnt(list.length, INVS, 'مفيش فواتير')}${withBack ? ` (منها ${num(withBack)} عليها مرتجع)` : ''}`, I.cash),
    onlyBack ? null : stat('متوسط الفاتورة', egp(kept.length ? revenue / kept.length : 0), kept.length ? `في المتوسط ${avgPcs(pcsKept / kept.length)} لكل فاتورة` : 'مفيش فواتير', I.basket),
    stat(sFrom === sTo && sTo === T ? 'مرتجعات النهارده' : 'مرتجعات اتعملت في الفترة', num(refundsIn.length), refundsIn.length ? `بقيمة ${egp(sum(refundsIn, (r) => r.amt))}` : 'مفيش مرتجع', I.undo, refundsIn.length ? 'bad' : null),
  ].filter(Boolean);
  page('sales', 'المبيعات', '',
    pageHead('سجل المبيعات', 'كل فاتورة اتدفعت، تفتحها وتطبعها أو تعمل لها مرتجع كله أو جزء منه. المرتجعات مش محسوبة في الإيراد.', null,
      sFrom === sTo ? fmtDate(sFrom, { day: true, year: true }) : `من ${fmtDate(sFrom)} لحد ${fmtDate(sTo, { year: true })}`),
    h('div', { class: 'toolbar' },
      kseg('sr', [['today', 'النهارده'], ['yday', 'امبارح'], ['week', 'آخر 7 أيام'], ['month', 'آخر 30 يوم']], sRange, (v) => { sRange = v; sLimit = 40; viewSales(); }, 'الفترة'),
      h('div', { class: ['dates', sRange === 'custom' && 'is-on'], role: 'group', 'aria-labelledby': 'sd-l' },
        h('span', { id: 'sd-l', class: 'dates-l' }, 'فترة تانية:'),
        h('label', { for: 'sd-from', class: 'sub' }, 'من'), fFrom, h('label', { for: 'sd-to', class: 'sub' }, 'لحد'), fTo,
        h('span', { class: 'dates-txt' }, sFrom === sTo ? fmtDate(sFrom, { day: true }) : `${fmtDate(sFrom)} لحد ${fmtDate(sTo)}`), dateMsg)),
    h('div', { class: 'grid sales-top' },
      h('div', { class: ['stats', 'stats-3', `stats-n${statCards.length}`] }, statCards),
      showDrawer ? h('section', { class: 'card drawer', 'aria-labelledby': 'drh' },
        h('div', { class: 'drawer-h' }, icon(I.drawer), h('h2', { id: 'drh' }, 'درج الكاش النهارده')),
        h('dl', null,
          h('div', null, h('dt', null, 'فكّة أول اليوم'), h('dd', { class: 'tnum' }, egp(dr.float))),
          h('div', null, h('dt', null, 'مبيعات كاش'), h('dd', { class: 'tnum' }, h('bdi', null, `+ ${egp(dr.cashIn)}`))),
          h('div', null, h('dt', null, dr.nOut ? `مرتجعات كاش (${num(dr.nOut)})` : 'مرتجعات كاش'), h('dd', { class: 'tnum' }, h('bdi', null, `- ${egp(dr.cashOut)}`))),
          h('div', { class: 'dr-total' }, h('dt', null, 'المفروض في الدرج'), h('dd', { class: 'tnum' }, egp(dr.expect)))),
        h('button', { type: 'button', class: 'btn btn-sm', dataset: { k: 'sl|drawer' }, onclick: drawerDialog }, icon(I.cash, 'ic-sm'), 'عدّ الدرج')) : null),
    h('div', { class: 'toolbar' },
      kseg('sm', [['all', 'كل طرق الدفع'], ...METHOD_KEYS.map((k) => [k, METHODS[k].l])], sMethod, (v) => { sMethod = v; sLimit = 40; viewSales(); }, 'طريقة الدفع'),
      kseg('ss', [['all', 'الكل'], ['ok', 'مدفوعة'], ['refunded', 'عليها مرتجع']], sStatus, (v) => { sStatus = v; sLimit = 40; viewSales(); }, 'الحالة'),
      h('div', { class: 'search search-sm' }, icon(I.search), q, qHint), countEl),
    h('div', { class: 'card tbl-wrap' }, h('table', { class: 'tbl tbl-stack sales-tbl' },
      h('thead', null, h('tr', null, [['رقم الفاتورة'], ['الوقت'], ['الأصناف', 0, 'col-items'], ['القطع', 1], ['الدفع'], ['الخصم', 1, 'col-disc'], ['الإجمالي', 1]].map(([t, e, c]) => h('th', { scope: 'col', class: [e && 't-end', c] }, t)))), tbody), foot));
  if (sQuery && lostFocus()) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
}

function drawerDialog() {
  const dr = cashDrawer();
  const f = field({ label: 'الفلوس اللي في الدرج فعلا', name: 'cnt', value: '', required: true, dir: 'ltr', attrs: { inputmode: 'decimal', maxlength: 9, autocomplete: 'off' } });
  const res = h('div', { class: 'change', 'aria-live': 'polite' });
  const upd = () => {
    const v = parseNum(f.input.value);
    res.className = 'change';
    if (!f.input.value.trim()) { res.textContent = `المفروض ${egp(dr.expect)}`; return; }
    if (!Number.isFinite(v)) { res.textContent = 'اكتب المبلغ بالأرقام'; res.classList.add('is-bad'); return; }
    const d = r2(v - dr.expect);
    if (d === 0) { res.textContent = 'الدرج مظبوط بالمليم'; res.classList.add('is-ok'); }
    else { mount(res, h('span', null, d > 0 ? 'زيادة' : 'عجز'), h('b', { class: 'tnum' }, egp(Math.abs(d)))); res.classList.add(d > 0 ? 'is-ok' : 'is-bad'); }
  };
  f.input.addEventListener('input', upd); upd();
  const dlg = openDialog({ title: 'عدّ درج الكاش', size: 'sm', body: enterSubmits(h('form', { class: 'form', novalidate: true, onsubmit: (e) => { e.preventDefault(); dlg.close(); } }, h('p', { class: 'muted' }, 'اكتب اللي عدّيته وهنقولك الدرج مظبوط ولا فيه فرق. العدّ ده مش بيتحفظ.'), f, res)), actions: [{ label: 'تمام', kind: 'primary' }] });
}

// ------------------------------------------------------------------ reports
let rRange = 'today';
// sales of business days a..b (optionally only up to a minute of the business day), fully refunded ones left out
function salesBetween(a, b, untilMin) {
  return db().sales.filter((s) => { const d = sBiz(s); return d >= a && d <= b && (untilMin === undefined || bizMin(s.t) <= untilMin) && saleState(s) !== 'full'; });
}
function kpis(list) {
  let revenue = 0; let cost = 0; let pieces = 0;
  for (const s of list) { revenue += netTotal(s); for (const { it, q } of netLines(s)) { cost += it.cost * q; pieces += q; } }
  return { revenue: r2(revenue), profit: r2(revenue - cost), n: list.length, avg: list.length ? revenue / list.length : 0, pieces };
}
function delta(cur, prev, label) {
  if (!prev) return label ? h('span', { class: 'muted' }, label) : null;
  const d = Math.round(((cur - prev) / prev) * 100);
  return h('span', { class: d >= 0 ? 'txt-ok' : 'txt-bad' }, h('span', { class: 'num' }, `${d >= 0 ? '+' : ''}${d}%`), ` ${label}`);
}
// Column chart in HTML, so labels keep their size on a phone. Right to left, like the hours of the day.
function colChart(items, { label, cls = '' }) {
  const top = Math.max(1, ...items.map((i) => i.value));
  return h('div', { class: `cols-chart ${cls}`, role: 'img', 'aria-label': label },
    items.map((it) => h('div', { class: ['cc-col', it.hi && 'is-hi', it.alt && 'is-alt'], title: `${it.title}: ${egp(it.value)}` },
      h('span', { class: 'cc-bar-box', 'aria-hidden': 'true' }, h('i', { class: 'cc-bar', style: { blockSize: `${Math.max(it.value > 0 ? 2 : 0, (it.value / top) * 100)}%` } })),
      h('span', { class: 'cc-l', 'aria-hidden': 'true' }, it.l1 || '', it.l2 ? h('small', null, it.l2) : null))));
}
const HOUR_LBL = { 9: '9ص', 12: '12ظ', 15: '3م', 18: '6م', 21: '9م', 0: 'نص الليل' };
const WD = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س']; // Sunday..Saturday initials
function viewReports() {
  const T = curBiz(); const nowT = nowHHMM();
  const days = rRange === 'today' ? 1 : rRange === 'week' ? 7 : 30;
  const from = iso(addDays(T, -(days - 1)));
  const list = salesBetween(from, T);
  const k = kpis(list);
  let prevK = null; let cmpLabel = '';
  if (rRange === 'today') { const y = prevDay(T); prevK = kpis(salesBetween(y, y, bizMin(nowT))); cmpLabel = 'عن امبارح لنفس الساعة'; }
  else if (rRange === 'week') { prevK = kpis(salesBetween(iso(addDays(T, -13)), iso(addDays(T, -7)))); cmpLabel = 'عن الأسبوع اللي قبله'; }
  const yesterday = rRange === 'today' ? kpis(salesBetween(prevDay(T), prevDay(T))) : null;
  // stock written off (damaged refunds, expiry, counts that came up short) at cost
  const waste = r2(sum(db().moves.filter((m) => m.type === 'adj' && m.qty < 0 && (() => { const b = bizDay(m.d, m.t); return b >= from && b <= T; })()), (m) => -m.qty * m.cost));

  // by hour of the business day
  // opening hours always show; a sale rung up outside them (say 5 AM) adds its own column in business-day order
  const hourSum = new Map(OPEN_HOURS.map((H) => [H, 0]));
  for (const s of list) { const H = Number(s.t.slice(0, 2)); hourSum.set(H, (hourSum.get(H) || 0) + netTotal(s)); }
  const hOrder = (H) => (H < 3 ? H + 24 : H);
  const byHour = [...hourSum.keys()].sort((a, b) => hOrder(a) - hOrder(b)).map((H) => ({ H, v: hourSum.get(H) / days }));
  const peak = byHour.reduce((a, b) => (b.v > a.v ? b : a), byHour[0]);
  const hourChart = colChart(byHour.map((x) => ({ title: fmtTime(pad2(x.H) + ':00'), l1: HOUR_LBL[x.H] || '', value: Math.round(x.v), hi: x.H === peak.H && x.v > 0 })),
    { label: `الإيراد حسب الساعة، أعلى ساعة ${fmtTime(pad2(peak.H) + ':00')} بـ ${egp0(peak.v)}`, cls: 'cc-hours' });
  // by day (last 14)
  const d14 = Array.from({ length: 14 }, (_, i) => iso(addDays(T, i - 13)));
  const dayTot = new Map(d14.map((d) => [d, 0]));
  for (const s of salesBetween(d14[0], T)) { const b = sBiz(s); dayTot.set(b, dayTot.get(b) + netTotal(s)); }
  const dayChart = colChart(d14.map((d) => ({ title: fmtDate(d, { day: true }), l1: WD[toDate(d).getDay()], l2: String(toDate(d).getDate()), value: Math.round(dayTot.get(d)), hi: d === T, alt: toDate(d).getDay() === 5 })),
    { label: `الإيراد في آخر 14 يوم: ${d14.map((d) => `${fmtDate(d, { day: true })} ${egp0(dayTot.get(d))}`).join('، ')}`, cls: 'cc-days' });
  // top products (net of refunds)
  const agg = new Map();
  for (const s of list) for (const { it, q } of netLines(s)) { if (!q) continue; const a = agg.get(it.pid) || { q: 0, v: 0, c: 0, n: it.n }; a.q += q; a.v += q * it.price; a.c += q * it.cost; agg.set(it.pid, a); }
  const top = [...agg.entries()].sort((a, b) => b[1].v - a[1].v).slice(0, 10);
  const topMax = top.length ? top[0][1].v : 1;
  // categories
  const catSum = new Map(CATS.map((c) => [c.k, 0]));
  for (const [pid, a] of agg) { const c = prod(pid)?.cat; if (c && catSum.has(c)) catSum.set(c, catSum.get(c) + a.v); }
  const catAgg = CATS.map((c) => ({ c, v: catSum.get(c.k) })).sort((a, b) => b.v - a.v);
  const catMax = Math.max(1, ...catAgg.map((x) => x.v));
  // payment split
  const pay = METHOD_KEYS.map((m) => { const ls = list.filter((s) => s.method === m); return { m, v: sum(ls, netTotal), n: ls.length }; });
  const payTot = Math.max(1, sum(pay, (x) => x.v));
  const low = db().products.filter((p) => p.active && isLow(p)).sort((a, b) => a.stock / Math.max(1, a.min) - b.stock / Math.max(1, b.min));

  page('reports', 'التقارير', '',
    pageHead('تقارير صاحب المحل', rRange === 'today' ? `لحد الساعة ${fmtTime(nowT)}. المرتجعات مش محسوبة، واليوم بيتقفل 3 الفجر.` : 'الإيراد بعد الخصم والمرتجعات، والربح هو الإيراد ناقص تكلفة البضاعة اللي اتباعت.',
      [kseg('rr', [['today', 'النهارده'], ['week', 'آخر 7 أيام'], ['month', 'آخر 30 يوم']], rRange, (v) => { rRange = v; viewReports(); }, 'الفترة')]),
    !k.n && rRange === 'today' ? h('div', { class: 'strip strip-info' }, icon(I.history), h('span', null, `لسه مفيش مبيعات النهارده. امبارح اتعمل ${egp0(yesterday.revenue)} من ${cnt(yesterday.n, INVS, 'مفيش فواتير')}.`)) : null,
    h('div', { class: 'stats' },
      stat('الإيراد', egp0(k.revenue), prevK ? delta(k.revenue, prevK.revenue, cmpLabel) : `متوسط اليوم ${egp0(k.revenue / days)}`, I.cash),
      stat('مجمل الربح', egp0(k.profit), h('span', null, 'هامش ', h('span', { class: 'num' }, `${pctOf(k.profit, k.revenue)}%`), waste ? ` · هالك ${egp0(waste)}` : '', prevK && !waste ? [' · ', delta(k.profit, prevK.profit, '')] : null), I.tag),
      stat('عدد الفواتير', num(k.n), prevK ? delta(k.n, prevK.n, cmpLabel) : `حوالي ${num(k.n / days)} في اليوم`, I.receipt),
      stat('متوسط السلة', egp(k.avg), k.n ? `في المتوسط ${avgPcs(k.pieces / k.n)} لكل فاتورة` : 'مفيش فواتير', I.basket)),
    h('div', { class: 'grid g2' },
      h('section', { class: 'card', 'aria-labelledby': 'hh' }, cardHead('hh', days === 1 ? 'الإيراد حسب الساعة' : 'متوسط الإيراد في كل ساعة', h('span', { class: 'muted' }, peak.v ? `الذروة ${fmtTime(pad2(peak.H) + ':00')}` : '')),
        h('div', { class: 'card-pad chart-pad' }, hourChart, h('p', { class: 'chart-note' }, 'من 7 الصبح (يمين) لـ 2 بالليل (شمال). ص الصبح، ظ الضهر، م بعد الضهر وبالليل.'))),
      h('section', { class: 'card', 'aria-labelledby': 'dh' }, cardHead('dh', 'الإيراد يوم بيوم', h('span', { class: 'muted' }, 'آخر 14 يوم')),
        h('div', { class: 'card-pad chart-pad' }, dayChart, h('p', { class: 'chart-note' }, h('span', { class: 'key key-hi', 'aria-hidden': 'true' }), ' النهارده ', h('span', { class: 'key key-alt', 'aria-hidden': 'true' }), ' الجمعة، وعادة أعلى يوم. الحروف أول اسم اليوم (ح الأحد، ج الجمعة).')))),
    h('div', { class: 'grid g-side-l mt16' },
      h('section', { class: 'card', 'aria-labelledby': 'th' }, cardHead('th', 'أكتر 10 أصناف بتجيب فلوس', h('span', { class: 'muted' }, 'قبل خصم الفاتورة')),
        top.length ? h('ol', { class: 'rank' }, top.map(([pid, a], i) => {
          const p = prod(pid);
          return h('li', null, h('span', { class: 'rank-n num' }, String(i + 1)), p ? pic(p, 'pic pic-xs') : null,
            h('div', { class: 'grow' }, h('div', { class: 'rank-top' }, h('span', { class: 'ellip' }, h('bdi', null, p ? p.name : a.n)), h('b', { class: 'tnum nowrap' }, egp(a.v))),
              h('div', { class: 'rank-bar', 'aria-hidden': 'true' }, h('i', { style: { inlineSize: `${(a.v / topMax) * 100}%` } })),
              h('div', { class: 'sub' }, `${cnt(a.q, PCS)} · ربح ${egp(a.v - a.c)}`)));
        })) : empty(ROLL, 'مفيش مبيعات في الفترة دي', 'أول فاتورة هتظهر هنا.')),
      h('div', { class: 'grid stack-start' },
        h('section', { class: 'card', 'aria-labelledby': 'ph' }, cardHead('ph', 'طرق الدفع'),
          h('div', { class: 'card-pad' },
            h('div', { class: 'split', role: 'img', 'aria-label': pay.map((x) => `${METHODS[x.m].l} ${pctOf(x.v, payTot)}%`).join('، ') }, pay.map((x) => h('i', { class: `sp-${x.m}`, style: { inlineSize: `${(x.v / payTot) * 100}%` } }))),
            h('ul', { class: 'legend' }, pay.map((x) => h('li', null, h('span', { class: `lg-dot sp-${x.m}`, 'aria-hidden': 'true' }), h('span', { class: 'grow' }, METHODS[x.m].l, h('span', { class: 'sub' }, ` · ${cnt(x.n, INVS, 'مفيش فواتير')}`)), h('b', { class: 'tnum nowrap' }, egp0(x.v)), h('span', { class: 'num lg-p' }, `${pctOf(x.v, payTot)}%`)))))),
        h('section', { class: 'card', 'aria-labelledby': 'ch' }, cardHead('ch', 'حسب القسم'),
          h('ul', { class: 'cats' }, catAgg.map((x) => h('li', { class: 'cat-' + x.c.k }, h('span', { class: 'chip-dot', 'aria-hidden': 'true' }), h('span', { class: 'cats-l' }, x.c.l),
            h('span', { class: 'cats-bar', 'aria-hidden': 'true' }, h('i', { style: { inlineSize: `${(x.v / catMax) * 100}%` } })), h('b', { class: 'tnum nowrap' }, egp0(x.v)))))))),
    h('section', { class: 'card mt16', 'aria-labelledby': 'lh' },
      cardHead('lh', 'أصناف قربت تخلص', low.length ? h('button', { type: 'button', class: 'btn btn-primary btn-sm', dataset: { k: 'rp|order' }, onclick: orderDialog }, icon(I.clip, 'ic-sm'), 'اعمل طلب توريد') : null),
      low.length ? h('ul', { class: 'lowlist' }, low.slice(0, 12).map((p) => h('li', null, pic(p, 'pic pic-xs'),
        h('div', { class: 'grow' }, h('div', { class: 'ellip' }, h('bdi', null, p.name)), h('div', { class: 'sub' }, supOf(p.sup)?.name || '')),
        h('span', { class: 'low-n' }, h('b', { class: 'num' }, num(p.stock)), h('span', { class: 'sub' }, ` من ${num(p.min)}`)),
        p.stock === 0 ? badge('خلص', 'bad') : badge('قرب يخلص', 'warn'))))
        : h('p', { class: 'card-pad muted' }, 'كل الأصناف فوق الحد الأدنى.'),
      low.length > 12 ? h('div', { class: 'card-pad' }, h('a', { class: 'btn btn-sm', href: '#/stock/low' }, `اعرض الـ ${cnt(low.length, ITEMS)} في المخزن`)) : null));
}

// ------------------------------------------------------------------ start
const router = createRouter({ pos: viewPos, stock: viewStock, sales: viewSales, reports: viewReports }, 'pos');
buildShell();
store.onChange(() => { syncCart(); if (router.current?.name === 'pos' && gridEl && document.contains(gridEl)) refreshPos(); else router.refresh(); });
document.addEventListener('keydown', (e) => {
  if (router.current?.name !== 'pos' || document.querySelector('dialog[open]')) return;
  const typing = e.target instanceof HTMLElement && (e.target.matches('input, textarea, select') || e.target.isContentEditable);
  if (e.key === 'F2' || (e.key === '/' && !typing)) { e.preventDefault(); if (narrowMq.matches && posPane === 'cart') { posPane = 'items'; viewPos(); } scanInput?.focus(); scanInput?.select(); }
  else if (e.key === 'F9') { e.preventDefault(); openPay(); }
  else if (e.key === 'F4') { e.preventDefault(); discountDialog(); }
});
router.start();
setInterval(() => { tickClock(); tickToday(); }, 30000);
