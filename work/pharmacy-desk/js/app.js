import {
  $, h, mount, svg, icon, num, fmtDate, toDate, iso, addDays, today, daysBetween,
  latinDigits, normPhone, fmtPhone, fold, uid, sum, rng, createStore, createRouter, toast, openDialog,
  field, setError, readForm, badge, empty, seg, demoBanner, barChart, debounce, plural, copyText, setTitle, monthName,
} from './core.js';
import { MARK, EMPTY, ALL_GOOD, I } from './art.js';

// ------------------------------------------------------------------ helpers
const RE_DATE = /^\d{4}-\d{2}-\d{2}$/;
const validDate = (s) => typeof s === 'string' && RE_DATE.test(s) && !Number.isNaN(toDate(s).getTime()) && iso(s) === s;
const tn = (text) => h('span', { class: 'tnum' }, text);
const nw = (text) => h('span', { class: 'nw' }, text);
const ltr = (text) => h('bdi', { class: 'ltr', dir: 'ltr' }, text);
// Latin codes (batch numbers, barcodes) and English drug names are marked as English for screen readers.
const code = (text) => h('bdi', { class: 'ltr', dir: 'ltr', lang: 'en' }, text);
const en = (text, cls = 'en') => h('bdi', { class: cls, dir: 'ltr', lang: 'en' }, text);

// counted nouns: core plural() for 1 and 2, the plural word for 3 to 10, the single word from 11 up
// (101 to 110 take the plural word again: 103 علب)
const counted = (one, two, many, single, zero) => (n) => {
  const k = Math.abs(Math.round(Number(n) || 0));
  if (k === 0) return zero || `${num(0)} ${single}`;
  if (k <= 2) return plural(k, [one, two, many]);
  const m = k % 100;
  return m >= 3 && m <= 10 ? `${num(k)} ${many}` : `${num(k)} ${single}`;
};
const nBatch = counted('تشغيلة واحدة', 'تشغيلتين', 'تشغيلات', 'تشغيلة', 'مفيش تشغيلات');
const nItem = counted('صنف واحد', 'صنفين', 'أصناف', 'صنف', 'مفيش أصناف');
const nInv = counted('فاتورة واحدة', 'فاتورتين', 'فواتير', 'فاتورة', 'مفيش فواتير');
const nDay = counted('يوم واحد', 'يومين', 'أيام', 'يوم');
const nBox = counted('علبة واحدة', 'علبتين', 'علب', 'علبة');
const nCust = counted('عميل واحد', 'عميلين', 'عملاء', 'عميل', 'مفيش عملاء');
const nSup = counted('مورد واحد', 'موردين', 'موردين', 'مورد');
const nMonth = counted('شهر واحد', 'شهرين', 'شهور', 'شهر');
// A bill or a supplier invoice may list one medicine twice (by box and by strip, or two batches):
// it is still one item.
const nItemsIn = (lines, idOf = (l) => l.item) => nItem(new Set(lines.map(idOf)).size);

// Forms of medicine and the unit each one is sold in when the box is opened.
const FORMS = {
  tab: { ar: 'أقراص', unit: 'strip' }, cap: { ar: 'كبسول', unit: 'strip' }, chew: { ar: 'أقراص مضغ', unit: 'strip' },
  syr: { ar: 'شراب', unit: 'bottle' }, susp: { ar: 'معلق', unit: 'bottle' }, drops: { ar: 'نقط بالفم', unit: 'bottle' },
  eye: { ar: 'نقط عين', unit: 'bottle' }, nasal: { ar: 'نقط أنف', unit: 'bottle' }, cream: { ar: 'كريم', unit: 'tube' },
  gel: { ar: 'جل', unit: 'tube' }, inh: { ar: 'بخاخة استنشاق', unit: 'inhaler' }, amp: { ar: 'أمبولات حقن', unit: 'amp' },
  sach: { ar: 'أكياس', unit: 'sachet' },
};
const UNITS = {
  strip: counted('شريط واحد', 'شريطين', 'شرايط', 'شريط'),
  bottle: counted('زجاجة واحدة', 'زجاجتين', 'زجاجات', 'زجاجة'),
  tube: counted('أنبوبة واحدة', 'أنبوبتين', 'أنابيب', 'أنبوبة'),
  inhaler: counted('بخاخة واحدة', 'بخاختين', 'بخاخات', 'بخاخة'),
  amp: counted('أمبول واحد', 'أمبولين', 'أمبولات', 'أمبول'),
  sachet: counted('كيس واحد', 'كيسين', 'أكياس', 'كيس'),
};
const UNIT_WORD = { strip: 'شريط', bottle: 'زجاجة', tube: 'أنبوبة', inhaler: 'بخاخة', amp: 'أمبول', sachet: 'كيس' };
const unitOf = (it) => (FORMS[it.form] || FORMS.tab).unit;
// When a box holds one sellable unit, the box itself is the unit (a syrup bottle, a cream tube, a single strip box).
const boxWord = (it) => (it.upb > 1 || unitOf(it) === 'strip' ? 'علبة' : UNIT_WORD[unitOf(it)]);
const nBoxOf = (it) => (it.upb > 1 || unitOf(it) === 'strip' ? nBox : UNITS[unitOf(it)]);
const nUnitOf = (it) => UNITS[unitOf(it)];
function qtyText(it, u, zero = 'مفيش') {
  u = Math.max(0, Math.round(Number(u) || 0));
  if (u === 0) return zero;
  if (it.upb === 1) return nBoxOf(it)(u);
  const b = Math.floor(u / it.upb); const r = u % it.upb;
  if (!b) return nUnitOf(it)(r);
  return r ? `${nBox(b)} و${nUnitOf(it)(r)}` : nBox(b);
}
const modeQtyText = (it, mode, n) => (mode === 'box' ? nBoxOf(it)(n) : nUnitOf(it)(n));

// Money is kept in piasters (whole numbers) so totals never drift.
const MF = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const egpNum = (p) => { const x = Math.round(Number(p) || 0); return x % 100 === 0 ? num(x / 100) : MF.format(x / 100); };
const egp = (p) => `${egpNum(p)} ج.م`;
const r25 = (p) => Math.round(p / 25) * 25;
const floor25 = (p) => Math.floor(p / 25) * 25;
// Aggregated values (stock value, losses, profit) are shown in whole pounds.
const egpR = (p) => egp(Math.round((Number(p) || 0) / 100) * 100);
function parseMoney(s) {
  let t = latinDigits(s).replace(/\s+/g, '').replace(/٫/g, '.').replace(/٬/g, ',');
  if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(t)) t = t.replace(/,/g, ''); // 1,000 or 1,250.50
  else if (/^\d+,\d{1,2}$/.test(t)) t = t.replace(',', '.'); // 150,50 written with a decimal comma
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(t)) return NaN;
  const [a, b = ''] = t.split('.');
  return Number(a) * 100 + Number((b + '00').slice(0, 2));
}
const parseIntSafe = (s) => { const t = latinDigits(s).trim(); return /^\d{1,6}$/.test(t) ? Number(t) : NaN; };
const moneyInputValue = (p) => (p % 100 === 0 ? String(p / 100) : (p / 100).toFixed(2));

// Expiry
const daysLeft = (exp) => daysBetween(today(), exp);
function expText(exp) {
  const d = daysLeft(exp);
  if (d < 0) return d === -1 ? 'انتهى امبارح' : `منتهي من ${nDay(-d)}`;
  if (d === 0) return 'بينتهي النهارده';
  if (d === 1) return 'بينتهي بكرة';
  return `فاضل ${nDay(d)}`;
}
function whenText(exp) {
  const d = daysLeft(exp);
  return d <= 0 ? 'النهارده' : d === 1 ? 'بكرة' : `بعد ${nDay(d)}`;
}
function soonSentence(exp) {
  const d = daysLeft(exp);
  if (d <= 0) return 'صلاحية التشغيلة دي بتخلص النهارده.';
  if (d === 1) return 'صلاحية التشغيلة دي بتخلص بكرة.';
  return `صلاحية التشغيلة دي بتخلص بعد ${nDay(d)} (${fmtExp(exp)}).`;
}
function bucket(exp) {
  const d = daysLeft(exp);
  if (d < 0) return 'expired';
  if (d <= 30) return 'soon';
  if (d <= 90) return 'near';
  return 'ok';
}
const BUCKET_TONE = { expired: 'bad', soon: 'warn', near: 'info', ok: 'ok' };
const expBadge = (exp) => badge(expText(exp), BUCKET_TONE[bucket(exp)]);
const fmtExp = (exp) => fmtDate(exp, { year: true });
// Packs print EXP as month and year: the batch is good to the last day of that month.
const eom = (d) => { const x = toDate(d); return iso(new Date(x.getFullYear(), x.getMonth() + 1, 0)); };
const eomOf = (y, m) => iso(new Date(y, m + 1, 0)); // m: 0 to 11

// Picking a day: a list of days written the Egyptian way ("امبارح · السبت 19 ديسمبر"), newest first,
// instead of the browser's date box, which shows 12/20/2026 on many machines.
function dayLabel(dd) {
  const T = today();
  const n = daysBetween(dd, T);
  const base = fmtDate(dd, { day: true, year: toDate(dd).getFullYear() !== toDate(T).getFullYear() });
  return n === 0 ? `النهارده · ${base}` : n === 1 ? `امبارح · ${base}` : base;
}
function dayOptions(fromDay, toDay) {
  const out = [];
  for (let dd = toDay; dd >= fromDay; dd = iso(addDays(dd, -1))) out.push([dd, dayLabel(dd)]);
  return out;
}

const timeOf = (ms) => { const d = new Date(ms); const H = d.getHours(); const M = d.getMinutes(); return `${((H + 11) % 12) + 1}:${String(M).padStart(2, '0')} ${H < 12 ? 'ص' : 'م'}`; };

// ------------------------------------------------------------------ catalog (sample data)
// Names are scientific names with strength and form, so no real brand appears. Two packs of the same
// medicine (local and imported) let the system offer a substitute when one runs out.
const CATS = {
  pain: 'مسكنات وخافض حرارة', abx: 'مضادات حيوية', gi: 'جهاز هضمي', dm: 'سكر', cv: 'ضغط وقلب',
  resp: 'تنفسي وحساسية', eye: 'عيون وأنف', vit: 'فيتامينات ومكملات', derm: 'جلدية', other: 'أخرى',
};
const CAT_SHELF = { pain: 'A', abx: 'B', gi: 'C', dm: 'D', cv: 'E', resp: 'F', eye: 'G', vit: 'H', derm: 'J', other: 'K' };
const CAT_SUP = { pain: 's1', abx: 's1', other: 's1', dm: 's2', cv: 's2', vit: 's2', gi: 's3', resp: 's3', eye: 's3', derm: 's3' };
const SUPPLIERS = [
  { id: 's1', name: 'مخزن النور للأدوية', phone: '01000000101', rep: 'أ. سامح' },
  { id: 's2', name: 'مخزن السلام للأدوية', phone: '01000000202', rep: 'أ. نادر' },
  { id: 's3', name: 'مخزن الفجر للأدوية', phone: '01000000303', rep: 'أ. عماد' },
];
// [English, Arabic, scientific, strength, form, pack, origin, units per box, price per box (EGP), category, min boxes, cover days, daily demand, plan]
// plan: x = has an expired batch, xo = only expired stock left, s = batch within 30 days, n = within 90 days, o = out of stock, l = low
const CATALOG = [
  ['Paracetamol 500mg Tablets', 'باراسيتامول', 'Paracetamol', '500mg', 'tab', 'شريطين × 10 أقراص', 'محلي', 2, 30, 'pain', 6, 10, 7, ''],
  ['Paracetamol 500mg Tablets', 'باراسيتامول', 'Paracetamol', '500mg', 'tab', 'شريطين × 12 قرص', 'مستورد', 2, 62, 'pain', 3, 14, 1.6, 'o'],
  ['Paracetamol 120mg/5ml Syrup', 'باراسيتامول شراب أطفال', 'Paracetamol', '120mg/5ml', 'syr', 'زجاجة 100 مل', 'محلي', 1, 28, 'pain', 5, 10, 2.4, 's'],
  ['Paracetamol 250mg/5ml Syrup', 'باراسيتامول شراب', 'Paracetamol', '250mg/5ml', 'syr', 'زجاجة 100 مل', 'محلي', 1, 34, 'pain', 4, 10, 1.4, ''],
  ['Ibuprofen 400mg Tablets', 'إيبوبروفين', 'Ibuprofen', '400mg', 'tab', 'شريطين × 10 أقراص', 'محلي', 2, 38, 'pain', 4, 10, 3.2, ''],
  ['Ibuprofen 100mg/5ml Suspension', 'إيبوبروفين معلق أطفال', 'Ibuprofen', '100mg/5ml', 'susp', 'زجاجة 100 مل', 'محلي', 1, 36, 'pain', 4, 10, 1.8, 'n'],
  ['Diclofenac Potassium 50mg Tablets', 'ديكلوفيناك بوتاسيوم', 'Diclofenac potassium', '50mg', 'tab', 'شريطين × 10 أقراص', 'محلي', 2, 44, 'pain', 4, 10, 3, ''],
  ['Diclofenac Sodium 75mg/3ml Ampoules', 'ديكلوفيناك صوديوم حقن', 'Diclofenac sodium', '75mg/3ml', 'amp', 'علبة 3 أمبولات', 'محلي', 3, 27, 'pain', 3, 10, 1.5, 'x'],
  ['Aspirin 75mg Tablets', 'أسبرين جرعة صغيرة', 'Acetylsalicylic acid', '75mg', 'tab', '3 شرايط × 10 أقراص', 'محلي', 3, 24, 'pain', 4, 14, 2, ''],
  ['Ketoprofen 2.5% Gel', 'كيتوبروفين جل', 'Ketoprofen', '2.5%', 'gel', 'أنبوبة 50 جم', 'محلي', 1, 45, 'pain', 3, 14, 0.6, 'l'],
  ['Amoxicillin 500mg Capsules', 'أموكسيسيللين', 'Amoxicillin', '500mg', 'cap', 'شريطين × 8 كبسولات', 'محلي', 2, 58, 'abx', 5, 10, 3.5, ''],
  ['Amoxicillin 500mg Capsules', 'أموكسيسيللين', 'Amoxicillin', '500mg', 'cap', 'شريطين × 6 كبسولات', 'مستورد', 2, 96, 'abx', 3, 14, 0.8, 's'],
  ['Amoxicillin/Clavulanate 1g Tablets', 'أموكسيسيللين + كلافولانيك', 'Amoxicillin/Clavulanic acid', '875/125mg', 'tab', 'شريطين × 7 أقراص', 'محلي', 2, 110, 'abx', 4, 10, 2.2, 'o'],
  ['Amoxicillin/Clavulanate 1g Tablets', 'أموكسيسيللين + كلافولانيك', 'Amoxicillin/Clavulanic acid', '875/125mg', 'tab', 'شريطين × 7 أقراص', 'مستورد', 2, 185, 'abx', 3, 14, 0.9, ''],
  ['Amoxicillin 250mg/5ml Suspension', 'أموكسيسيللين معلق', 'Amoxicillin', '250mg/5ml', 'susp', 'زجاجة 100 مل', 'محلي', 1, 40, 'abx', 4, 10, 1.6, ''],
  ['Azithromycin 500mg Tablets', 'أزيثرومايسين', 'Azithromycin', '500mg', 'tab', 'شريط 3 أقراص', 'محلي', 1, 72, 'abx', 4, 10, 1.6, 'n'],
  ['Azithromycin 200mg/5ml Suspension', 'أزيثرومايسين معلق', 'Azithromycin', '200mg/5ml', 'susp', 'زجاجة 15 مل', 'محلي', 1, 68, 'abx', 3, 10, 0.9, ''],
  ['Cefuroxime 500mg Tablets', 'سيفوروكسيم', 'Cefuroxime', '500mg', 'tab', 'شريطين × 5 أقراص', 'محلي', 2, 150, 'abx', 3, 14, 0.9, ''],
  ['Ciprofloxacin 500mg Tablets', 'سيبروفلوكساسين', 'Ciprofloxacin', '500mg', 'tab', 'شريط 10 أقراص', 'محلي', 1, 52, 'abx', 3, 14, 0.8, 'x'],
  ['Metronidazole 500mg Tablets', 'ميترونيدازول', 'Metronidazole', '500mg', 'tab', 'شريطين × 10 أقراص', 'محلي', 2, 35, 'abx', 3, 14, 1.2, ''],
  ['Clarithromycin 500mg Tablets', 'كلاريثرومايسين', 'Clarithromycin', '500mg', 'tab', 'شريطين × 7 أقراص', 'محلي', 2, 160, 'abx', 2, 14, 0.5, ''],
  ['Omeprazole 20mg Capsules', 'أوميبرازول', 'Omeprazole', '20mg', 'cap', 'شريطين × 7 كبسولات', 'محلي', 2, 48, 'gi', 5, 14, 3.4, ''],
  ['Omeprazole 20mg Capsules', 'أوميبرازول', 'Omeprazole', '20mg', 'cap', 'شريطين × 7 كبسولات', 'مستورد', 2, 120, 'gi', 3, 14, 0.7, 'n'],
  ['Esomeprazole 40mg Tablets', 'إيزوميبرازول', 'Esomeprazole', '40mg', 'tab', 'شريطين × 7 أقراص', 'محلي', 2, 98, 'gi', 4, 14, 1.8, 'l'],
  ['Pantoprazole 40mg Tablets', 'بانتوبرازول', 'Pantoprazole', '40mg', 'tab', 'شريطين × 7 أقراص', 'محلي', 2, 92, 'gi', 3, 14, 1, ''],
  ['Domperidone 10mg Tablets', 'دومبيريدون', 'Domperidone', '10mg', 'tab', 'شريطين × 10 أقراص', 'محلي', 2, 30, 'gi', 4, 10, 1.8, ''],
  ['Mebeverine 200mg Capsules', 'ميبيفيرين', 'Mebeverine', '200mg', 'cap', 'شريطين × 10 كبسولات', 'محلي', 2, 85, 'gi', 3, 14, 1.2, 's'],
  ['Hyoscine Butylbromide 10mg Tablets', 'هيوسين بيوتيل بروميد', 'Hyoscine butylbromide', '10mg', 'tab', 'شريطين × 10 أقراص', 'محلي', 2, 34, 'gi', 4, 10, 2, ''],
  ['Oral Rehydration Salts Sachets', 'أملاح تعويض الجفاف', 'Oral rehydration salts', '5.4g', 'sach', 'علبة 10 أكياس', 'محلي', 10, 40, 'gi', 2, 14, 4, ''],
  ['Loperamide 2mg Capsules', 'لوبيراميد', 'Loperamide', '2mg', 'cap', 'شريط 6 كبسولات', 'محلي', 1, 18, 'gi', 4, 10, 1.2, ''],
  ['Simethicone 40mg/0.6ml Drops', 'سيميثيكون نقط', 'Simethicone', '40mg/0.6ml', 'drops', 'زجاجة 30 مل', 'محلي', 1, 32, 'gi', 4, 14, 1.4, ''],
  ['Lactulose 3.3g/5ml Syrup', 'لاكتيولوز شراب', 'Lactulose', '3.3g/5ml', 'syr', 'زجاجة 200 مل', 'محلي', 1, 55, 'gi', 3, 14, 0.6, ''],
  ['Metformin 500mg Tablets', 'ميتفورمين', 'Metformin', '500mg', 'tab', '5 شرايط × 10 أقراص', 'محلي', 5, 40, 'dm', 4, 21, 2.6, ''],
  ['Metformin 850mg Tablets', 'ميتفورمين', 'Metformin', '850mg', 'tab', '3 شرايط × 10 أقراص', 'محلي', 3, 42, 'dm', 5, 21, 3.2, 'o'],
  ['Metformin 850mg Tablets', 'ميتفورمين', 'Metformin', '850mg', 'tab', '3 شرايط × 10 أقراص', 'مستورد', 3, 78, 'dm', 3, 21, 1, ''],
  ['Metformin 1000mg Tablets', 'ميتفورمين', 'Metformin', '1000mg', 'tab', '3 شرايط × 10 أقراص', 'محلي', 3, 55, 'dm', 4, 21, 2, ''],
  ['Gliclazide 60mg MR Tablets', 'جليكلازيد ممتد المفعول', 'Gliclazide', '60mg', 'tab', '3 شرايط × 10 أقراص', 'محلي', 3, 66, 'dm', 3, 21, 1.3, ''],
  ['Glimepiride 2mg Tablets', 'جليميبرايد', 'Glimepiride', '2mg', 'tab', '3 شرايط × 10 أقراص', 'محلي', 3, 58, 'dm', 3, 21, 1.2, 'n'],
  ['Sitagliptin 100mg Tablets', 'سيتاجليبتين', 'Sitagliptin', '100mg', 'tab', 'شريطين × 14 قرص', 'محلي', 2, 290, 'dm', 2, 21, 0.5, ''],
  ['Amlodipine 5mg Tablets', 'أملوديبين', 'Amlodipine', '5mg', 'tab', '3 شرايط × 10 أقراص', 'محلي', 3, 44, 'cv', 5, 21, 3, ''],
  ['Amlodipine 5mg Tablets', 'أملوديبين', 'Amlodipine', '5mg', 'tab', '3 شرايط × 10 أقراص', 'مستورد', 3, 92, 'cv', 3, 21, 0.8, ''],
  ['Bisoprolol 5mg Tablets', 'بيسوبرولول', 'Bisoprolol', '5mg', 'tab', '3 شرايط × 10 أقراص', 'محلي', 3, 60, 'cv', 3, 21, 1.5, 'l'],
  ['Valsartan 80mg Tablets', 'فالسارتان', 'Valsartan', '80mg', 'tab', 'شريطين × 14 قرص', 'محلي', 2, 105, 'cv', 3, 21, 1.2, ''],
  ['Lisinopril 10mg Tablets', 'ليزينوبريل', 'Lisinopril', '10mg', 'tab', 'شريطين × 14 قرص', 'محلي', 2, 54, 'cv', 3, 21, 0.9, 'x'],
  ['Atorvastatin 20mg Tablets', 'أتورفاستاتين', 'Atorvastatin', '20mg', 'tab', '3 شرايط × 10 أقراص', 'محلي', 3, 96, 'cv', 4, 21, 1.8, ''],
  ['Rosuvastatin 10mg Tablets', 'روزوفاستاتين', 'Rosuvastatin', '10mg', 'tab', '4 شرايط × 7 أقراص', 'محلي', 4, 120, 'cv', 3, 21, 1.6, ''],
  ['Clopidogrel 75mg Tablets', 'كلوبيدوجريل', 'Clopidogrel', '75mg', 'tab', 'شريطين × 14 قرص', 'محلي', 2, 118, 'cv', 3, 21, 1, 's'],
  ['Furosemide 40mg Tablets', 'فوروسيميد', 'Furosemide', '40mg', 'tab', 'شريطين × 10 أقراص', 'محلي', 2, 20, 'cv', 3, 14, 0.9, ''],
  ['Salbutamol 100mcg Inhaler', 'سالبيوتامول بخاخة', 'Salbutamol', '100mcg/dose', 'inh', 'بخاخة 200 بخة', 'محلي', 1, 85, 'resp', 3, 14, 0.9, ''],
  ['Budesonide/Formoterol 160/4.5 Inhaler', 'بوديزونيد + فورموتيرول بخاخة', 'Budesonide/Formoterol', '160/4.5mcg', 'inh', 'بخاخة 120 بخة', 'مستورد', 1, 420, 'resp', 2, 21, 0.3, 'xo'],
  ['Montelukast 10mg Tablets', 'مونتيلوكاست', 'Montelukast', '10mg', 'tab', 'شريطين × 7 أقراص', 'محلي', 2, 95, 'resp', 3, 14, 1.2, ''],
  ['Montelukast 5mg Chewable Tablets', 'مونتيلوكاست أقراص مضغ', 'Montelukast', '5mg', 'chew', 'شريطين × 7 أقراص', 'محلي', 2, 85, 'resp', 3, 14, 0.8, ''],
  ['Cetirizine 10mg Tablets', 'سيتريزين', 'Cetirizine', '10mg', 'tab', 'شريطين × 10 أقراص', 'محلي', 2, 26, 'resp', 4, 10, 2.2, ''],
  ['Loratadine 10mg Tablets', 'لوراتادين', 'Loratadine', '10mg', 'tab', 'شريط 10 أقراص', 'محلي', 1, 30, 'resp', 4, 10, 1.5, 'o'],
  ['Desloratadine 5mg Tablets', 'ديسلوراتادين', 'Desloratadine', '5mg', 'tab', 'شريطين × 10 أقراص', 'محلي', 2, 52, 'resp', 3, 14, 1.3, ''],
  ['Desloratadine 2.5mg/5ml Syrup', 'ديسلوراتادين شراب', 'Desloratadine', '2.5mg/5ml', 'syr', 'زجاجة 100 مل', 'محلي', 1, 45, 'resp', 3, 14, 0.9, 's'],
  ['Guaifenesin 100mg/5ml Syrup', 'جوايفينيسين شراب كحة', 'Guaifenesin', '100mg/5ml', 'syr', 'زجاجة 120 مل', 'محلي', 1, 32, 'resp', 4, 10, 1.8, ''],
  ['Dextromethorphan 15mg/5ml Syrup', 'ديكستروميثورفان شراب كحة ناشفة', 'Dextromethorphan', '15mg/5ml', 'syr', 'زجاجة 120 مل', 'محلي', 1, 35, 'resp', 3, 10, 1.2, ''],
  ['Xylometazoline 0.1% Nasal Drops', 'زايلوميتازولين نقط أنف', 'Xylometazoline', '0.1%', 'nasal', 'زجاجة 15 مل', 'محلي', 1, 22, 'eye', 4, 10, 1.6, ''],
  ['Sodium Chloride 0.9% Nasal Drops', 'محلول ملح نقط أنف', 'Sodium chloride', '0.9%', 'nasal', 'زجاجة 20 مل', 'محلي', 1, 15, 'eye', 4, 10, 1.6, 'n'],
  ['Tobramycin 0.3% Eye Drops', 'توبرامايسين نقط عين', 'Tobramycin', '0.3%', 'eye', 'زجاجة 5 مل', 'محلي', 1, 38, 'eye', 3, 14, 0.8, ''],
  ['Carboxymethylcellulose 0.5% Eye Drops', 'دموع صناعية نقط عين', 'Carboxymethylcellulose', '0.5%', 'eye', 'زجاجة 15 مل', 'محلي', 1, 55, 'eye', 3, 14, 0.8, ''],
  ['Vitamin D3 50,000 IU Capsules', 'فيتامين د3', 'Cholecalciferol', '50000 IU', 'cap', 'شريط 4 كبسولات', 'محلي', 1, 60, 'vit', 4, 14, 1.6, ''],
  ['Vitamin D3 400 IU Drops', 'فيتامين د3 نقط أطفال', 'Cholecalciferol', '400 IU', 'drops', 'زجاجة 15 مل', 'محلي', 1, 45, 'vit', 3, 14, 1, ''],
  ['Ferrous Sulfate + Folic Acid Capsules', 'حديد + فوليك أسيد', 'Ferrous sulfate/Folic acid', '150mg/0.5mg', 'cap', '3 شرايط × 10 كبسولات', 'محلي', 3, 42, 'vit', 4, 14, 1.8, ''],
  ['Folic Acid 5mg Tablets', 'فوليك أسيد', 'Folic acid', '5mg', 'tab', 'شريطين × 10 أقراص', 'محلي', 2, 14, 'vit', 3, 14, 1.2, ''],
  ['Calcium 600mg + Vitamin D3 Tablets', 'كالسيوم + فيتامين د3', 'Calcium carbonate/Cholecalciferol', '600mg/400 IU', 'tab', '3 شرايط × 10 أقراص', 'محلي', 3, 85, 'vit', 3, 21, 1.2, 'x'],
  ['Vitamin B1/B6/B12 Ampoules', 'فيتامين ب المركب حقن', 'Thiamine/Pyridoxine/Cyanocobalamin', '100/100/1mg', 'amp', 'علبة 3 أمبولات', 'محلي', 3, 36, 'vit', 3, 14, 1.2, ''],
  ['Zinc 20mg/5ml Syrup', 'زنك شراب', 'Zinc sulfate', '20mg/5ml', 'syr', 'زجاجة 100 مل', 'محلي', 1, 30, 'vit', 3, 14, 0.7, ''],
  ['Levothyroxine 100mcg Tablets', 'ليفوثيروكسين', 'Levothyroxine', '100mcg', 'tab', 'شريطين × 25 قرص', 'محلي', 2, 38, 'other', 3, 21, 0.8, ''],
  ['Fusidic Acid 2% Cream', 'فيوسيديك أسيد كريم', 'Fusidic acid', '2%', 'cream', 'أنبوبة 15 جم', 'محلي', 1, 45, 'derm', 4, 14, 1.4, ''],
  ['Mometasone 0.1% Cream', 'موميتازون كريم', 'Mometasone furoate', '0.1%', 'cream', 'أنبوبة 15 جم', 'محلي', 1, 55, 'derm', 3, 14, 0.9, ''],
  ['Clotrimazole 1% Cream', 'كلوتريمازول كريم', 'Clotrimazole', '1%', 'cream', 'أنبوبة 20 جم', 'محلي', 1, 22, 'derm', 3, 14, 1, 's'],
  ['Terbinafine 1% Cream', 'تيربينافين كريم', 'Terbinafine', '1%', 'cream', 'أنبوبة 15 جم', 'محلي', 1, 48, 'derm', 3, 14, 0.7, ''],
  ['Hydrocortisone 1% Cream', 'هيدروكورتيزون كريم', 'Hydrocortisone', '1%', 'cream', 'أنبوبة 15 جم', 'محلي', 1, 25, 'derm', 3, 14, 0.8, ''],
  ['Adapalene 0.1% Gel', 'أدابالين جل', 'Adapalene', '0.1%', 'gel', 'أنبوبة 30 جم', 'محلي', 1, 95, 'derm', 2, 21, 0.5, ''],
  ['Dexamethasone 8mg/2ml Ampoules', 'ديكساميثازون حقن', 'Dexamethasone', '8mg/2ml', 'amp', 'علبة 3 أمبولات', 'محلي', 3, 28, 'other', 3, 14, 1.2, ''],
  ['Ondansetron 8mg Tablets', 'أوندانسيترون', 'Ondansetron', '8mg', 'tab', 'شريط 10 أقراص', 'محلي', 1, 75, 'other', 2, 14, 0.5, 'n'],
];

const METHODS = { cash: 'كاش', card: 'فيزا', insta: 'إنستاباي', credit: 'آجل على الحساب' };
const METHOD_SHORT = { cash: 'كاش', card: 'فيزا', insta: 'إنستاباي', credit: 'آجل' };
const DISPOSE_REASONS = { expired: 'منتهي الصلاحية', damaged: 'تالف أو مكسور', recall: 'سحب تشغيلة بقرار رسمي', other: 'سبب تاني' };
const HISTORY_DAYS = 42;

// EAN-13 style code in the 200-299 range (store-internal numbers, never a real product).
function barcode(n) {
  const base = '20' + String(4100000000 + n * 7919).padStart(10, '0').slice(-10);
  let s = 0;
  for (let i = 0; i < 12; i++) s += Number(base[i]) * (i % 2 ? 3 : 1);
  return base + ((10 - (s % 10)) % 10);
}

// ------------------------------------------------------------------ seed
// Default expiry rules: the cashier won't hand out a batch with less than 30 days left unless the
// pharmacist confirms it, and receiving warns about stock with less than 6 months left.
const DEFAULT_SETTINGS = { minSellDays: 30, recvWarnMonths: 6 };

function seed() {
  const r = rng(20261);
  const ri = (a, b) => a + Math.floor(r() * (b - a + 1));
  const T = today();
  const day = (k) => iso(addDays(T, k)); // k = 0 today, negative = past
  const nowMs = Date.now();
  const MIN = DEFAULT_SETTINGS.minSellDays;
  const shelfN = {};
  const items = CATALOG.map((c, i) => {
    const [en, ar, sci, str, form, pack, origin, upb, price, cat, min, days, w, plan] = c;
    shelfN[cat] = (shelfN[cat] || 0) + 1;
    return {
      id: 'm' + (i + 1), code: barcode(i + 1), en, ar, sci, str, form, pack, origin, upb, price: price * 100, cat,
      min, days, sup: CAT_SUP[cat], shelf: `${CAT_SHELF[cat]}${shelfN[cat]}`, _w: w, _plan: plan,
    };
  });

  // 1) Demand: who bought what, day by day (before any stock exists). Every day is drawn in full,
  // today included, so the data is the same whatever the hour of the visit; only orders that are
  // already in the past get sold below (today's sales so far follow the clock).
  const wsum = sum(items, (x) => x._w);
  const pick = () => { let t = r() * wsum; for (const x of items) { t -= x._w; if (t <= 0) return x; } return items[items.length - 1]; };
  const orders = [];
  for (let k = -(HISTORY_DAYS - 1); k <= 0; k++) {
    const n = ri(24, 38) + (toDate(day(k)).getDay() === 5 ? -6 : 0); // Fridays are quieter
    const times = [];
    for (let j = 0; j < n; j++) {
      // Open from 8 in the morning to 2 after midnight; a few late customers come after 12.
      const mins = r() < 0.08 ? ri(0, 110) : ri(8 * 60, 23 * 60 + 55);
      const d = toDate(day(k)); d.setHours(Math.floor(mins / 60), mins % 60, ri(0, 59), 0);
      times.push(d.getTime());
    }
    times.sort((a, b) => a - b);
    for (const at of times) {
      const nl = r() < 0.55 ? 1 : r() < 0.75 ? 2 : 3;
      const lines = [];
      for (let q = 0; q < nl; q++) {
        const it = pick();
        if (lines.some((l) => l.item === it)) continue;
        let mode = 'box'; let qty = r() < 0.12 ? 2 : 1;
        if (it.upb > 1) {
          if (it.form === 'sach') { if (r() < 0.75) { mode = 'unit'; qty = ri(2, 6); } }
          else if (r() < 0.55) { mode = 'unit'; qty = ri(1, Math.min(3, it.upb - 1)); }
        }
        lines.push({ item: it, mode, qty, units: qty * (mode === 'box' ? it.upb : 1) });
      }
      const mr = r();
      orders.push({ at, k, lines, method: mr < 0.62 ? 'cash' : mr < 0.8 ? 'card' : mr < 0.94 ? 'insta' : 'credit', custRoll: r(), recvRoll: r() });
    }
  }
  const demandIdx = (it, fromK, toK) => sum(orders.filter((o) => o.k >= fromK && o.k <= toK), (o) => sum(o.lines.filter((l) => l.item === it), (l) => l.units));

  // 2) Stock: batches built from each item's plan so the history is consistent with FEFO selling
  // and with the 30-day rule (a batch stops selling once it has less than 30 days left).
  const batches = [];
  const purchasesByKey = new Map();
  const RECEIVE_DAYS = [-33, -26, -19, -12, -5];
  const used = new Set();
  const batchNo = () => { let s; do { s = String.fromCharCode(65 + ri(0, 25), 65 + ri(0, 25)) + ri(1000, 9899); } while (used.has(s)); used.add(s); return s; };
  const first = -(HISTORY_DAYS - 1);
  const mk = (it, o) => {
    const cost = r25(it.price * (0.74 + r() * 0.08));
    const b = { id: 'b' + (batches.length + 1), item: it.id, no: batchNo(), exp: o.exp, qty: Math.max(0, Math.round(o.qty)), cost, price: o.price ?? it.price, shelf: it.shelf, recv: o.recv, pur: '', disc: 0, _start: Math.max(0, Math.round(o.qty)) };
    batches.push(b); return b;
  };
  const dl = (exp) => daysBetween(T, exp);
  const prevMonthEnd = () => { const x = toDate(T); return iso(new Date(x.getFullYear(), x.getMonth(), 0)); };
  items.forEach((it, i) => {
    const total = demandIdx(it, first, 0);
    const avg = total / HISTORY_DAYS;
    const minU = it.min * it.upb;
    const healthy = Math.max(minU + it.upb, Math.ceil(minU + avg * ri(10, 30)));
    const longExp = (a, b) => eom(day(ri(a, b)));
    const oldPrice = i % 5 === 2 ? r25(it.price * 0.9) : it.price; // older stock may carry the old printed price
    const plan = it._plan;
    if (plan === 'x' || plan === 'xo') {
      let e = eom(day(-ri(3, 30)));
      if (e >= T) e = prevMonthEnd();
      const kEnd = dl(e) - MIN; // last day this batch could still be sold
      const left = it.upb > 1 ? ri(2, it.upb * 2 + 1) : ri(2, 6);
      mk(it, { exp: e, qty: demandIdx(it, first, kEnd) + left, recv: day(first - ri(90, 200)), price: oldPrice });
      if (plan === 'x') mk(it, { exp: longExp(240, 820), qty: demandIdx(it, Math.max(first, kEnd + 1), 0) + healthy, recv: day(first - ri(10, 40)) });
    } else if (plan === 's' || plan === 'n') {
      let e;
      if (plan === 's') { e = eom(T); if (dl(e) < 4) e = eom(day(dl(e) + 1)); if (dl(e) > 30) e = eom(T); }
      else e = eom(day(ri(35, 60)));
      const kEnd = dl(e) - MIN;
      const left = it.upb > 1 ? ri(3, it.upb * 4) : ri(3, 12);
      mk(it, { exp: e, qty: demandIdx(it, first, Math.min(0, kEnd)) + left, recv: day(first - ri(120, 260)), price: oldPrice });
      mk(it, { exp: longExp(300, 820), qty: healthy + (kEnd < 0 ? demandIdx(it, Math.max(first, kEnd + 1), 0) : 0), recv: day(first - ri(5, 30)) });
    } else if (plan === 'o') {
      mk(it, { exp: longExp(200, 700), qty: Math.floor(demandIdx(it, first, -1) * (0.55 + r() * 0.3)), recv: day(first - ri(20, 60)) });
    } else if (plan === 'l') {
      mk(it, { exp: longExp(200, 700), qty: demandIdx(it, first, -1) + ri(1, Math.max(1, minU)), recv: day(first - ri(20, 60)) });
    } else {
      const R = RECEIVE_DAYS[i % RECEIVE_DAYS.length];
      const before = demandIdx(it, first, R - 1);
      const extra = Math.ceil(avg * ri(3, 8)) + 1;
      const b1 = mk(it, { exp: longExp(130, 400), qty: before + extra, recv: day(first - ri(20, 80)), price: oldPrice });
      const rest = Math.max(0, demandIdx(it, R, 0) - extra);
      const qty2 = Math.ceil((rest + healthy) / it.upb) * it.upb;
      const b2 = mk(it, { exp: longExp(450, 900), qty: qty2, recv: day(R) });
      if (b2.exp <= b1.exp) b2.exp = eom(addDays(b1.exp, 120));
      b2._recvd = true;
      const key = it.sup + '|' + R;
      if (!purchasesByKey.has(key)) purchasesByKey.set(key, { sup: it.sup, k: R, lines: [] });
      purchasesByKey.get(key).lines.push(b2);
    }
  });

  // Two small write-offs in the past, taken out before the history is sold: a syrup bottle that
  // cracked on the shelf, and a whole tablet box that got wet in delivery.
  const writeoffs = [];
  const bottles = batches.filter((b) => b._recvd && b._start >= 6 && ['syr', 'susp'].includes(items.find((x) => x.id === b.item).form));
  const boxes = batches.filter((b) => { const it = items.find((x) => x.id === b.item); return b._recvd && it.upb > 1 && it.form === 'tab' && b._start >= it.upb * 4; });
  [[bottles[1], 'الزجاجة اتشرخت وهي بتترص على الرف'], [boxes[3], 'الكرتونة اتبلّت في التوصيل والعلبة باظت']].forEach(([b, note], i) => {
    if (!b) return;
    const it = items.find((x) => x.id === b.item);
    const units = it.upb;
    const k = Math.min(-1, daysBetween(T, b.recv) + (i === 0 ? 2 : 4));
    b.qty -= units;
    writeoffs.push({ id: 'w' + (i + 1), kind: 'dispose', at: toDate(day(k)).getTime() + 15 * 3600000, day: day(k), b: b.id, item: b.item, units, value: b.cost, reason: 'damaged', note });
  });

  // 3) Selling the past orders with FEFO, exactly as the cashier does.
  const byItem = {};
  for (const b of batches) (byItem[b.item] ||= []).push(b);
  for (const list of Object.values(byItem)) list.sort((a, b) => a.exp.localeCompare(b.exp) || a.recv.localeCompare(b.recv));
  const sales = [];
  let invNo = 10001;
  const customers = [
    { id: 'c1', name: 'أم يوسف حسن', phone: '01000000011', note: 'علاج ضغط شهري' },
    { id: 'c2', name: 'عم صبحي عبد الله', phone: '01000000012', note: 'سكر وضغط' },
    { id: 'c3', name: 'مدام نادية جرجس', phone: '01000000013', note: '' },
    { id: 'c4', name: 'أ. محمود رمضان', phone: '01000000014', note: 'بيحاسب أول الشهر' },
    { id: 'c5', name: 'أستاذة هبة سمير', phone: '01000000015', note: '' },
  ];
  for (const o of orders) {
    if (o.at >= nowMs - 60000) continue; // still in the future today
    const d = day(o.k);
    const lines = [];
    for (const l of o.lines) {
      const it = l.item;
      const avail = (byItem[it.id] || []).filter((b) => b.qty > 0 && daysBetween(d, b.exp) >= MIN && b.recv <= d);
      const have = sum(avail, (b) => b.qty);
      let { mode, qty } = l;
      let units = l.units;
      if (have < units) {
        if (mode === 'box' && it.upb > 1 && have >= 1) { mode = 'unit'; qty = Math.min(have, Math.max(1, Math.min(2, it.upb - 1))); units = qty; }
        else continue;
      }
      let need = units;
      const parts = [];
      for (const b of avail) {
        if (!need) break;
        const u = Math.min(need, b.qty);
        b.qty -= u; need -= u;
        parts.push({ b, u });
      }
      const pr = priceParts(it, mode, parts);
      lines.push({ item: it.id, mode, qty, amt: pr.amt, parts: parts.map((p) => ({ b: p.b.id, u: p.u, amt: p.amt, full: p.full, cost: Math.round((p.u * p.b.cost) / it.upb) })) });
    }
    if (!lines.length) continue;
    const s = { id: 'v' + invNo, no: invNo++, at: o.at, day: d, method: o.method, cust: '', lines, total: sum(lines, (x) => x.amt), recv: 0 };
    if (s.method === 'credit') s.cust = customers[Math.floor(o.custRoll * customers.length)].id;
    else if (s.method === 'cash' && o.recvRoll < 0.5) s.recv = Math.ceil(s.total / 5000) * 5000;
    sales.push(s);
  }

  // Customer payments: settle part of what each one owed, a few times over the period.
  const payments = [];
  for (const c of customers) {
    const credit = sales.filter((s) => s.cust === c.id);
    let owed = 0; let idx = 0;
    for (let k = first + 7; k <= -1; k += ri(8, 13)) {
      const d = day(k);
      while (idx < credit.length && credit[idx].day <= d) { owed += credit[idx].total; idx++; }
      if (owed < 5000) continue;
      const amt = Math.min(owed, Math.round((owed * (0.5 + r() * 0.4)) / 1000) * 1000);
      if (amt <= 0) continue;
      const at = toDate(d); at.setHours(ri(10, 21), ri(0, 59), 0, 0);
      payments.push({ id: 'p' + (payments.length + 1), cust: c.id, at: at.getTime(), day: d, amt });
      owed -= amt;
    }
  }

  // Purchases that brought in the newer batches.
  const purchases = [];
  let pno = 501;
  for (const p of [...purchasesByKey.values()].sort((a, b) => a.k - b.k)) {
    const id = 'r' + pno;
    for (const b of p.lines) b.pur = id;
    purchases.push({
      id, no: pno++, sup: p.sup, inv: String(ri(70000, 79999)), day: day(p.k), at: toDate(day(p.k)).getTime() + ri(10, 13) * 3600000,
      lines: p.lines.map((b) => ({ b: b.id, item: b.item, boxes: b._start / items.find((x) => x.id === b.item).upb, cost: b.cost, price: b.price })),
      total: sum(p.lines, (b) => (b._start / items.find((x) => x.id === b.item).upb) * b.cost),
    });
  }

  for (const it of items) { delete it._w; delete it._plan; }
  for (const b of batches) { delete b._start; delete b._recvd; }
  return {
    seedDay: T,
    pharmacy: { name: 'صيدلية رَواء', address: 'شارع رئيسي، المدينة (عنوان وهمي)', phone: '01000000000', pharmacist: 'د. منى فوزي' },
    settings: { ...DEFAULT_SETTINGS },
    suppliers: SUPPLIERS.map((s) => ({ ...s })), items, batches, sales, purchases, writeoffs, customers, payments,
    nextInv: invNo, nextPur: pno,
  };
}

// ------------------------------------------------------------------ prices
// Every amount a customer pays sits on a 25-piaster step, like Egyptian cash.
// A batch sells at its printed box price, minus its discount (rounded to 25 piasters).
const boxPriceOf = (b) => (b.disc ? r25((b.price * (100 - b.disc)) / 100) : b.price);
// An opened box sells per strip (or sachet...) at the box price split over its units, rounded DOWN
// to 25 piasters, so buying the strips one by one never costs more than the whole box.
const unitPriceOf = (it, b, full = false) => { const p = full ? b.price : boxPriceOf(b); return it.upb > 1 ? floor25(p / it.upb) : p; };
// Prices a line's parts ([{b, u}]) in place: p.amt is what is charged, p.full the same before any discount.
function priceParts(it, mode, parts) {
  if (mode === 'unit' && it.upb > 1) {
    for (const p of parts) { p.amt = p.u * unitPriceOf(it, p.b); p.full = p.u * unitPriceOf(it, p.b, true); }
  } else {
    // Whole boxes cost the box price. A box split over two batches costs its share of each, and the
    // line is rounded to 25 piasters (the last part takes the rounding).
    for (const key of ['amt', 'full']) {
      const price = (b) => (key === 'amt' ? boxPriceOf(b) : b.price);
      let exact = 0; let given = 0;
      for (const p of parts) { const v = (p.u * price(p.b)) / it.upb; exact += v; p[key] = Math.round(v); given += p[key]; }
      if (parts.length) parts[parts.length - 1][key] += r25(exact) - given;
    }
  }
  return { amt: sum(parts, (p) => p.amt), full: sum(parts, (p) => p.full) };
}

// ------------------------------------------------------------------ store + validation
const STORE_KEY = 'rawaa-pharmacy-demo';
const VERSION = 2;
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const str = (x, max = 400) => typeof x === 'string' && x.length <= max;
const intIn = (x, a, b) => Number.isSafeInteger(x) && x >= a && x <= b;
// Ids are used as keys in lookups, so names that every object already has (constructor, toString...) are refused.
const idOk = (x) => typeof x === 'string' && /^[a-z0-9]{1,40}$/i.test(x) && !(x in Object.prototype) && x !== 'prototype';
const MAXP = 100000000; // one million pounds in piasters
// The limits the stored-data check enforces. Every form checks against the same numbers, so nothing
// the screens accept can be refused later (store.save() also re-checks and refuses before writing).
const LIM = { money: MAXP, batchQty: 1e6, saleLines: 60, lineQty: 9999, lineParts: 20, purLines: 200, purBoxes: 9999, str: 40, pack: 80, name: 120 };
const dict = () => Object.create(null); // lookup tables keyed by ids

// Everything read back from localStorage is checked deeply. Anything off means a fresh seed.
// The demo starts fresh every day so the dates stay meaningful. The pharmacy works until 2 at night,
// so yesterday's data is kept until 3 in the morning.
function seedStillFresh(day) {
  const T = today();
  if (day === T) return true;
  return new Date().getHours() < 3 && day === iso(addDays(T, -1));
}
// On save the same checks run before anything is written (the date check only on load: a page left
// open past 3 at night still saves, and the next load starts the new day fresh).
function validData(d, { saving = false } = {}) {
  if (!saving && !seedStillFresh(d.seedDay)) return false;
  if (!validDate(d.seedDay)) return false;
  const ph = d.pharmacy;
  if (!isObj(ph) || !str(ph.name, 60) || !ph.name || !str(ph.address, 120) || !str(ph.phone, 20) || !str(ph.pharmacist, 60)) return false;
  const st = d.settings;
  if (!isObj(st) || !intIn(st.minSellDays, 1, 180) || !intIn(st.recvWarnMonths, 1, 24)) return false;
  for (const k of ['suppliers', 'items', 'batches', 'sales', 'purchases', 'writeoffs', 'customers', 'payments']) if (!Array.isArray(d[k])) return false;
  if (!intIn(d.nextInv, 1, 1e9) || !intIn(d.nextPur, 1, 1e9)) return false;
  if (d.items.length < 1 || d.items.length > 3000 || d.batches.length > 30000 || d.sales.length > 60000 || d.purchases.length > 10000) return false;
  const sup = new Set();
  for (const s of d.suppliers) {
    if (!isObj(s) || !idOk(s.id) || sup.has(s.id) || !str(s.name, 80) || !s.name || !str(s.phone, 16) || !str(s.rep, 60)) return false;
    sup.add(s.id);
  }
  const items = new Map();
  for (const it of d.items) {
    if (!isObj(it) || !idOk(it.id) || items.has(it.id)) return false;
    if (!str(it.code, 20) || !/^\d{0,14}$/.test(it.code) || !str(it.en, 120) || !it.en || !str(it.ar, 120) || !str(it.sci, 120) || !it.sci || !str(it.str, 40) || !str(it.pack, 80) || !str(it.origin, 20)) return false;
    if (!own(FORMS, it.form) || !own(CATS, it.cat) || !sup.has(it.sup) || !str(it.shelf, 12)) return false;
    if (!intIn(it.upb, 1, 100) || !intIn(it.price, 1, MAXP) || !intIn(it.min, 0, 999) || !intIn(it.days, 1, 120)) return false;
    items.set(it.id, it);
  }
  const bat = new Map();
  for (const b of d.batches) {
    if (!isObj(b) || !idOk(b.id) || bat.has(b.id) || !items.has(b.item)) return false;
    if (!str(b.no, 24) || !b.no || !validDate(b.exp) || !validDate(b.recv) || !str(b.shelf, 12) || !(b.pur === '' || idOk(b.pur))) return false;
    if (!intIn(b.qty, 0, 1e6) || !intIn(b.cost, 0, MAXP) || !intIn(b.price, 1, MAXP) || !intIn(b.disc, 0, 50)) return false;
    bat.set(b.id, b);
  }
  const custs = new Set();
  for (const c of d.customers) {
    if (!isObj(c) || !idOk(c.id) || custs.has(c.id) || !str(c.name, 80) || !c.name || !str(c.phone, 16) || !str(c.note, 200)) return false;
    custs.add(c.id);
  }
  const ids = new Set();
  for (const s of d.sales) {
    if (!isObj(s) || !idOk(s.id) || ids.has(s.id) || !intIn(s.no, 1, 1e9) || !intIn(s.at, 0, 9e15) || !validDate(s.day)) return false;
    ids.add(s.id);
    if (!own(METHODS, s.method) || !(s.method === 'credit' ? custs.has(s.cust) : s.cust === '')) return false;
    if (!intIn(s.total, 0, MAXP) || !intIn(s.recv, 0, MAXP) || !Array.isArray(s.lines) || !s.lines.length || s.lines.length > 60) return false;
    for (const l of s.lines) {
      if (!isObj(l) || !items.has(l.item) || !['box', 'unit'].includes(l.mode) || !intIn(l.qty, 1, 9999) || !intIn(l.amt, 0, MAXP) || !Array.isArray(l.parts) || !l.parts.length || l.parts.length > 20) return false;
      for (const p of l.parts) if (!isObj(p) || !bat.has(p.b) || !intIn(p.u, 1, 1e6) || !intIn(p.amt, 0, MAXP) || !intIn(p.full, 0, MAXP) || p.full < p.amt || !intIn(p.cost, 0, MAXP)) return false;
    }
  }
  for (const p of d.purchases) {
    if (!isObj(p) || !idOk(p.id) || ids.has(p.id) || !intIn(p.no, 1, 1e9) || !sup.has(p.sup) || !str(p.inv, 30) || !validDate(p.day) || !intIn(p.at, 0, 9e15) || !intIn(p.total, 0, MAXP)) return false;
    ids.add(p.id);
    if (!Array.isArray(p.lines) || !p.lines.length || p.lines.length > 200) return false;
    for (const l of p.lines) if (!isObj(l) || !bat.has(l.b) || !items.has(l.item) || !intIn(l.boxes, 1, 1e5) || !intIn(l.cost, 0, MAXP) || !intIn(l.price, 1, MAXP)) return false;
  }
  for (const w of d.writeoffs) {
    if (!isObj(w) || !idOk(w.id) || ids.has(w.id) || !['dispose', 'return'].includes(w.kind) || !intIn(w.at, 0, 9e15) || !validDate(w.day)) return false;
    ids.add(w.id);
    if (!bat.has(w.b) || !items.has(w.item) || !intIn(w.units, 1, 1e6) || !intIn(w.value, 0, MAXP) || !str(w.note, 200)) return false;
    if (w.kind === 'dispose' && !own(DISPOSE_REASONS, w.reason)) return false;
    if (w.kind === 'return' && w.reason !== '') return false;
  }
  for (const p of d.payments) {
    if (!isObj(p) || !idOk(p.id) || ids.has(p.id) || !custs.has(p.cust) || !intIn(p.at, 0, 9e15) || !validDate(p.day) || !intIn(p.amt, 1, MAXP)) return false;
    ids.add(p.id);
  }
  return true;
}

const store = createStore(STORE_KEY, VERSION, seed, validData);
const db = () => store.data;
const GHOST_ITEM = { id: '', code: '', en: 'صنف غير معروف', ar: '', sci: '', str: '', form: 'tab', pack: '', origin: '', upb: 1, price: 0, cat: 'other', min: 0, days: 14, sup: '', shelf: '' };
const findItem = (id) => db().items.find((x) => x.id === id) || null;
const item = (id) => findItem(id) || GHOST_ITEM;
const findBatch = (id) => db().batches.find((x) => x.id === id) || null;
const supName = (id) => (db().suppliers.find((s) => s.id === id) || { name: 'مورد غير معروف' }).name;
const custName = (id) => (db().customers.find((c) => c.id === id) || { name: 'عميل غير معروف' }).name;

// ------------------------------------------------------------------ derived numbers (cached per save)
const minSell = () => db().settings.minSellDays;
// A batch is sold without asking only while it has at least minSell days left.
const sellOk = (b, T = today()) => b.exp >= T && daysBetween(T, b.exp) >= minSell();
// A discount only makes sense on a batch the cashier hands out without asking and that is within 90 days.
const discOk = (b) => sellOk(b) && daysLeft(b.exp) <= 90;
let cache = null;
function S() {
  const d = db();
  const T = today();
  if (cache && cache.data === d && cache.rev === d.__rev && cache.day === T) return cache;
  const MIN = d.settings.minSellDays;
  const from30 = iso(addDays(T, -29));
  const days30 = []; for (let k = 29; k >= 0; k--) days30.push(iso(addDays(T, -k)));
  const sold30 = dict();
  const soldAmt30 = dict(); // money taken per item, used to rank the best sellers
  const soldDays = dict(); // item -> Set of days it sold
  const outByBatch = dict(); // batch -> {day: units} for sales and write-offs in the last 30 days
  const addOut = (bid, day, u) => { const m = (outByBatch[bid] ||= dict()); m[day] = (m[day] || 0) + u; };
  for (const s of d.sales) {
    if (s.day < from30 || s.day > T) continue;
    for (const l of s.lines) {
      sold30[l.item] = (sold30[l.item] || 0) + sum(l.parts, (p) => p.u);
      soldAmt30[l.item] = (soldAmt30[l.item] || 0) + l.amt;
      (soldDays[l.item] ||= new Set()).add(s.day);
      for (const p of l.parts) addOut(p.b, s.day, p.u);
    }
  }
  for (const w of d.writeoffs) if (w.day >= from30 && w.day <= T) addOut(w.b, w.day, w.units);
  const inByBatch = dict(); // later receipts into an existing batch
  for (const p of d.purchases) if (p.day >= from30 && p.day <= T) for (const l of p.lines) { const m = (inByBatch[l.b] ||= dict()); m[p.day] = (m[p.day] || 0) + l.boxes; }
  const byItem = dict();
  for (const b of d.batches) (byItem[b.item] ||= []).push(b);
  for (const list of Object.values(byItem)) list.sort((a, b) => a.exp.localeCompare(b.exp) || a.recv.localeCompare(b.recv) || a.id.localeCompare(b.id));
  const info = dict();
  for (const it of d.items) {
    const all = byItem[it.id] || [];
    const list = all.filter((b) => b.qty > 0);
    const good = list.filter((b) => b.exp >= T);
    const sellable = good.filter((b) => daysBetween(T, b.exp) >= MIN);
    const stock = sum(good, (b) => b.qty);
    const sellStock = sum(sellable, (b) => b.qty);
    const expiredUnits = sum(list.filter((b) => b.exp < T), (b) => b.qty);
    const minU = it.min * it.upb;
    // Days of the last 30 when the item could be sold: some batch had stock and enough shelf life
    // (or it actually sold that day). Days it was out don't pull the average down.
    let daysIn = 0;
    for (const dd of days30) {
      if (soldDays[it.id] && soldDays[it.id].has(dd)) { daysIn++; continue; }
      let units = 0;
      for (const b of all) {
        if (b.recv > dd || daysBetween(dd, b.exp) < MIN) continue;
        const out = outByBatch[b.id] || dict(); const inn = inByBatch[b.id] || dict();
        let q = b.qty;
        for (const [k, v] of Object.entries(out)) if (k >= dd) q += v;
        for (const [k, v] of Object.entries(inn)) if (k > dd && b.recv < k) q -= v * it.upb;
        units += Math.max(0, q);
        if (units > 0) break;
      }
      if (units > 0) daysIn++;
    }
    const sold = sold30[it.id] || 0;
    const avg = daysIn ? sold / daysIn : 0;
    // Stock that will really sell in the cover period: a batch counts in full only if it stays
    // sellable for the whole period, otherwise only what sells before it hits the 30-day line.
    let usable = 0;
    for (const b of good) {
      const window = daysBetween(T, b.exp) - MIN;
      usable += window >= it.days ? b.qty : Math.min(b.qty, Math.ceil(avg * Math.max(0, window)));
    }
    const status = stock === 0 ? 'out' : usable <= minU ? 'low' : 'ok';
    // Suggested order: average daily sales (on days it was in stock) x cover days, minus the stock
    // that will sell in that time. Slow movers are topped up to twice the minimum.
    const want = Math.max(Math.ceil(avg * it.days), minU * 2);
    const sugBoxes = status === 'ok' ? 0 : Math.max(1, Math.ceil((want - usable) / it.upb));
    const sellFirst = sellable[0] || good[0] || null;
    info[it.id] = { list, good, sellable, stock, sellStock, usable, expiredUnits, minU, avg, daysIn, status, sugBoxes, want, sellFirst, nextExp: good.length ? good[0].exp : '', sold30: sold, soldAmt30: soldAmt30[it.id] || 0 };
  }
  cache = { data: d, rev: d.__rev, day: T, info, byItem };
  return cache;
}
const inf = (id) => S().info[id] || { list: [], good: [], sellable: [], stock: 0, sellStock: 0, usable: 0, expiredUnits: 0, minU: 0, avg: 0, daysIn: 0, status: 'out', sugBoxes: 0, want: 0, sellFirst: null, nextExp: '', sold30: 0, soldAmt30: 0 };
// The price on every list is the price the cashier charges now: the batch that sells first.
const curBoxPrice = (it) => { const b = inf(it.id).sellFirst; return b ? boxPriceOf(b) : it.price; };
const curUnitPrice = (it) => { const b = inf(it.id).sellFirst; return b ? unitPriceOf(it, b) : (it.upb > 1 ? floor25(it.price / it.upb) : it.price); };

function expiryRows() {
  const rows = [];
  for (const b of db().batches) {
    if (b.qty <= 0) continue;
    const it = findItem(b.item); if (!it) continue;
    const bk = bucket(b.exp);
    if (bk === 'ok') continue;
    rows.push({ b, it, bk, value: Math.round((b.qty * b.cost) / it.upb) });
  }
  rows.sort((a, b) => a.b.exp.localeCompare(b.b.exp) || a.it.en.localeCompare(b.it.en));
  return rows;
}
const alternatives = (it) => db().items.filter((x) => x.id !== it.id && x.sci === it.sci && x.str === it.str);

const statusBadge = (st) => (st === 'out' ? badge('ناقص', 'bad') : st === 'low' ? badge('قرب يخلص', 'warn') : badge('متوفر', 'ok'));

// ------------------------------------------------------------------ shell
const NAV = [
  ['home', 'النهارده', I.home],
  ['sell', 'الكاشير', I.cart],
  ['expiry', 'الصلاحية', I.hourglass],
  ['shortage', 'النواقص والطلبيات', I.alert],
  ['stock', 'الأدوية والمخزن', I.pill],
  ['receive', 'المشتريات والاستلام', I.truck],
  ['customers', 'حسابات الآجل', I.users],
  ['reports', 'التقارير', I.chart],
];
const TABS = [['home', 'النهارده', I.home], ['sell', 'الكاشير', I.cart], ['expiry', 'الصلاحية', I.hourglass], ['shortage', 'النواقص', I.alert], ['more', 'المزيد', I.grid]];

const app = $('#app');
const content = h('main', { id: 'main', class: 'content', tabindex: '-1' });
const titleEl = h('span', { class: 'top-title' });
const navLinks = {}; const tabLinks = {};
const navBadges = {};
let shiftEl = null; let newSaleBtn = null;
// The pharmacy opens 8 in the morning to 2 at night: morning shift until 4 in the afternoon.
const shiftName = () => { const H = new Date().getHours(); return H >= 8 && H < 16 ? 'الوردية الصباحية' : 'الوردية المسائية'; };

function brand() {
  return h('a', { class: 'brand', href: '#/home' },
    h('span', { class: 'brand-mark' }, svg(MARK)),
    h('span', { class: 'brand-name' }, h('span', { class: 'brand-title' }, 'صيدلية رَواء'), h('span', { class: 'brand-sub' }, 'الكاشير والمخزن والصلاحية')));
}

function buildShell() {
  navBadges.expiry = h('span', { class: 'nav-n n-bad', hidden: true });
  navBadges.shortage = h('span', { class: 'nav-n n-warn', hidden: true });
  const side = h('aside', { class: 'side', 'aria-label': 'القائمة' },
    brand(),
    h('nav', { 'aria-label': 'أقسام النظام' }, h('ul', { class: 'nav' }, NAV.map(([k, l, ic]) => {
      navLinks[k] = h('a', { href: '#/' + k }, icon(ic), h('span', { class: 'nav-l' }, l), navBadges[k] || null);
      return h('li', null, navLinks[k]);
    }))),
    h('div', { class: 'side-foot' },
      h('span', null, 'دخلت باسم: ', db().pharmacy.pharmacist),
      (shiftEl = h('span', null, shiftName())),
      h('a', { class: 'back-link', href: '../../' }, icon(I.back, 'ic-sm'), 'رجوع للبورتفوليو')));
  const clock = h('span', { class: 'clock' }, fmtDate(today(), { day: true, year: true }));
  newSaleBtn = h('a', { class: 'btn btn-primary btn-sm', href: '#/sell' }, icon(I.plus), 'بيع جديد');
  const top = h('header', { class: 'topbar' }, brand(), titleEl, h('div', { class: 'top-tools' }, clock, newSaleBtn));
  const tabbar = h('nav', { class: 'tabbar', 'aria-label': 'أقسام النظام' }, TABS.map(([k, l, ic]) => (tabLinks[k] = h('a', { href: '#/' + k }, icon(ic), l))));
  mount(app, h('div', { class: 'bg', 'aria-hidden': 'true' }), demoBanner(store, 'كل الأصناف والأسماء والأرقام هنا وهمية، وأي تعديل بتعمله بيتحفظ في متصفحك بس.'), h('div', { class: 'shell' }, side, h('div', { class: 'main' }, top, content)), tabbar);
}

// title is a string, or { text, node } when the heading needs markup (an English drug name marked lang=en).
function setActive(key, title) {
  const text = typeof title === 'string' ? title : title.text;
  const tabKey = TABS.some(([k]) => k === key) ? key : 'more';
  for (const [k, a] of Object.entries(navLinks)) { if (k === key) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
  for (const [k, a] of Object.entries(tabLinks)) { if (k === tabKey) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
  // mount() strips bidi controls from text, so a tampered name cannot reorder the heading.
  mount(titleEl, typeof title === 'string' ? title : title.node);
  setTitle(`${text} | ${db().pharmacy.name} (نسخة تجريبية)`);
  // The cashier and the receipt already have their own way to start a sale.
  if (newSaleBtn) newSaleBtn.hidden = key === 'sell';
  if (shiftEl) shiftEl.textContent = shiftName();
  const expired = expiryRows().filter((x) => x.bk === 'expired').length;
  const out = db().items.filter((it) => inf(it.id).status === 'out').length;
  setNavBadge(navBadges.expiry, expired, `${num(expired)} منتهي`);
  setNavBadge(navBadges.shortage, out, `${num(out)} ناقص`);
}
function setNavBadge(el, n, srText) {
  el.hidden = !n;
  mount(el, h('span', { 'aria-hidden': 'true' }, num(n)), h('span', { class: 'sr' }, ` (${srText})`));
}

// ---- keeping keyboard focus across re-renders (same approach as the other demo systems)
let focusMemo = null;
document.addEventListener('focusin', (e) => {
  if (!content.contains(e.target) || e.target === content) return;
  const el = e.target.closest('[data-k]');
  focusMemo = el ? { k: el.dataset.k } : null;
});
const shown = (el) => el.getClientRects().length > 0 && !el.disabled && (!el.checkVisibility || el.checkVisibility());
function byKey(root, k) { return [...root.querySelectorAll('[data-k]')].find((x) => x.dataset.k === k && shown(x)) || null; }
function restoreFocus(root = content) {
  if (!focusMemo) return false;
  let el = byKey(root, focusMemo.k);
  if (!el && focusMemo.k.includes('|')) {
    const pre = focusMemo.k.slice(0, focusMemo.k.lastIndexOf('|') + 1);
    el = [...root.querySelectorAll('[data-k]')].find((x) => x.dataset.k.startsWith(pre) && shown(x)) || null;
  }
  if (!el) return false;
  el.focus({ preventScroll: true });
  return document.activeElement === el;
}
document.addEventListener('close', (e) => {
  if (!(e.target instanceof HTMLDialogElement)) return;
  setTimeout(() => {
    if (document.querySelector('dialog[open]')) return;
    const ae = document.activeElement;
    if (!ae || ae === document.body || !document.contains(ae)) { if (!restoreFocus()) content.focus({ preventScroll: true }); }
  }, 0);
}, true);

let lastRoute = '';
function page(key, title, ...kids) {
  setActive(key, title);
  const y = window.scrollY;
  const route = location.hash;
  const same = route === lastRoute;
  const ae = document.activeElement;
  const hadFocus = same && content.contains(ae) && ae !== content;
  mount(content, ...kids);
  if (!same) {
    const first = lastRoute === '';
    lastRoute = route; focusMemo = null;
    window.scrollTo(0, 0);
    // After moving between screens focus goes to the new content; on the very first load the skip link stays first.
    if (!first && !document.querySelector('dialog[open]')) content.focus({ preventScroll: true });
  } else {
    window.scrollTo(0, y);
    if (hadFocus && !restoreFocus()) content.focus({ preventScroll: true });
  }
}
// Redraw only one part of a screen, keeping focus on the same control.
function redrawPart(el, ...kids) {
  const ae = document.activeElement;
  const k = ae && el.contains(ae) ? ae.closest('[data-k]')?.dataset.k : null;
  mount(el, ...kids);
  if (k) { focusMemo = { k }; if (!restoreFocus(el)) el.closest('.card')?.querySelector('h2')?.focus?.(); }
}

function pageHead(title, sub, actions, kicker) {
  return h('div', { class: 'phead' }, h('div', null, kicker ? h('span', { class: 'kicker' }, kicker) : null, h('h1', null, title), sub ? h('p', null, sub) : null), actions ? h('div', { class: 'actions' }, actions) : null);
}
function kseg(name, options, value, onChange, label) {
  const box = seg(name, options, value, onChange, label);
  box.querySelectorAll('input').forEach((i) => { i.dataset.k = `seg|${name}|${i.value}`; });
  return box;
}
function formDialog({ title, size, body, okLabel, okIcon, onOk, formClass = 'form cols' }) {
  const id = uid('fm');
  const form = h('form', { id, class: formClass, novalidate: true, onsubmit: (e) => e.preventDefault() }, body);
  return openDialog({ title, size, body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: okLabel, kind: 'primary', icon: okIcon, submit: true, form: id, onClick: onOk }] });
}
const card = (title, sub, kids, opts = {}) => h('section', { class: ['card', opts.class], 'aria-labelledby': opts.id }, title ? h('div', { class: 'card-head' }, h('div', null, h('h2', { id: opts.id }, title), sub ? h('span', { class: 'muted' }, sub) : null), opts.action || null) : null, kids);
// Arabic name with its form, unless the name already says it (شراب، كريم، نقط...).
function arName(it) {
  const f = FORMS[it.form].ar;
  const words = fold(f).split(' ').filter((w) => w.length > 2);
  return words.some((w) => fold(it.ar).includes(w)) ? it.ar : `${it.ar} · ${f}`;
}
const itemName = (it) => h('span', { class: 'iname' }, en(it.en), h('span', { class: 'sub' }, `${arName(it)} · ${it.origin}`));
const itemLink = (it) => h('a', { class: 'row-link iname', href: '#/item/' + it.id }, en(it.en), h('span', { class: 'sub' }, `${it.ar} · ${it.origin} · ${it.pack}`));

// ------------------------------------------------------------------ home
function tile({ href, tone, ic, label, value, sub }) {
  return h('a', { class: ['stat', 'stat-link', tone && 'st-' + tone], href }, h('span', { class: 'l' }, icon(ic, 'ic-sm'), label), h('span', { class: 'v' }, value), sub ? h('span', { class: 's' }, sub) : null);
}
const lowText = (n) => (n === 1 ? 'صنف واحد قرب يخلص' : `${nItem(n)} قربوا يخلصوا`);
function alertTiles() {
  const rows = expiryRows();
  const g = (k) => rows.filter((x) => x.bk === k);
  const ex = g('expired'); const soon = g('soon'); const near = g('near');
  const out = db().items.filter((it) => inf(it.id).status === 'out');
  const low = db().items.filter((it) => inf(it.id).status === 'low');
  return h('div', { class: 'stats' },
    tile({ href: '#/expiry/expired', tone: ex.length ? 'bad' : '', ic: I.alert, label: 'منتهي ولازم يتشال', value: nBatch(ex.length), sub: ex.length ? `بقيمة ${egpR(sum(ex, (x) => x.value))} بسعر الشرا` : 'الرفوف نضيفة من المنتهي' }),
    tile({ href: '#/expiry/soon', tone: soon.length ? 'warn' : '', ic: I.hourglass, label: 'بينتهي خلال 30 يوم', value: nBatch(soon.length), sub: soon.length ? `بقيمة ${egpR(sum(soon, (x) => x.value))} بسعر الشرا` : 'مفيش حاجة قريبة' }),
    tile({ href: '#/expiry/near', tone: near.length ? 'info' : '', ic: I.clock, label: 'بينتهي من 31 لـ 90 يوم', value: nBatch(near.length), sub: near.length ? `بقيمة ${egpR(sum(near, (x) => x.value))} بسعر الشرا` : 'مفيش حاجة في الفترة دي' }),
    tile({ href: '#/shortage', tone: out.length ? 'bad' : low.length ? 'warn' : '', ic: I.box, label: 'النواقص', value: out.length ? `${num(out.length)} ناقص` : 'مفيش ناقص', sub: low.length ? `و${lowText(low.length)}` : 'كل الأصناف فوق الحد الأدنى' }));
}

function viewHome() {
  const T = today();
  const rows = expiryRows().filter((x) => x.bk === 'expired');
  const out = db().items.filter((it) => inf(it.id).status === 'out');
  const sales = db().sales.filter((s) => s.day === T).sort((a, b) => b.at - a.at);
  const total = sum(sales, (s) => s.total);
  const byM = Object.keys(METHODS).map((m) => [m, sum(sales.filter((s) => s.method === m), (s) => s.total)]);
  const pullList = rows.length ? h('ul', { class: 'list' }, rows.slice(0, 6).map(({ b, it, value }) => h('li', null,
    h('span', { class: 'shelf-tag' }, code(b.shelf)),
    h('div', { class: 'grow' }, itemLink(it), h('div', { class: 'meta' }, h('span', null, 'تشغيلة ', code(b.no)), h('span', null, qtyText(it, b.qty)), h('span', { class: 'nw' }, `بقيمة ${egpR(value)}`), expBadge(b.exp)))))) : empty(ALL_GOOD, 'مفيش أدوية منتهية على الرفوف', 'أول ما تشغيلة تعدّي تاريخها هتظهر هنا مع مكانها على الرف.');
  const outList = out.length ? h('ul', { class: 'list' }, out.slice(0, 6).map((it) => {
    const alt = alternatives(it).filter((x) => inf(x.id).stock > 0);
    return h('li', null, h('div', { class: 'grow' }, itemLink(it), h('div', { class: 'meta' },
      inf(it.id).expiredUnits ? badge('الرصيد الموجود كله منتهي', 'bad') : badge('ناقص', 'bad'),
      alt.length ? h('span', { class: 'ok-text' }, alt[0].origin === 'مستورد' ? 'البديل المستورد متوفر' : 'البديل المحلي متوفر') : h('span', { class: 'muted' }, 'مفيش بديل بنفس المادة'))));
  })) : empty(EMPTY, 'مفيش أصناف ناقصة', 'الأصناف اللي رصيدها يخلص هتظهر هنا.');
  page('home', 'النهارده',
    pageHead('صلاحية ونواقص النهارده', 'أهم حاجتين في الصيدلية: مفيش دوا منتهي يتباع، ومفيش صنف مطلوب يخلص من غير ما تاخد بالك.', [
      h('a', { class: 'btn btn-primary', href: '#/sell' }, icon(I.cart), 'افتح الكاشير'),
      h('a', { class: 'btn', href: '#/receive' }, icon(I.truck), 'استلام فاتورة')], fmtDate(T, { day: true, year: true })),
    alertTiles(),
    h('div', { class: 'grid g2' },
      card('اسحب من الرف النهارده', rows.length ? `${nBatch(rows.length)} منتهية عليها رصيد` : 'مفيش منتهي', [pullList, rows.length ? h('div', { class: 'card-foot' }, h('a', { class: 'btn btn-sm', href: '#/expiry/expired' }, 'مرتجع أو إعدام', icon(I.next, 'ic-sm'))) : null], { id: 'h-pull' }),
      card('ناقص دلوقتي', out.length ? (out.length === 1 ? 'صنف واحد رصيده الصالح خلص' : `${nItem(out.length)} رصيدهم الصالح خلص`) : 'كله متوفر', [outList, out.length ? h('div', { class: 'card-foot' }, h('a', { class: 'btn btn-sm', href: '#/shortage' }, 'الطلبيات المقترحة', icon(I.next, 'ic-sm'))) : null], { id: 'h-out' })),
    h('div', { class: 'grid g-side-l top-gap' },
      card('آخر فواتير النهارده', sales.length ? nInv(sales.length) : '', sales.length ? h('ul', { class: 'list' }, sales.slice(0, 6).map((s) => h('li', null,
        h('a', { class: 'row-link grow', href: '#/receipt/' + s.id }, 'فاتورة ', tn(String(s.no)), h('span', { class: 'sub block' }, `${timeOf(s.at)} · ${nItemsIn(s.lines)} · ${METHOD_SHORT[s.method]}`)),
        h('span', { class: 'amt' }, egp(s.total))))) : empty(null, 'لسه مفيش بيع النهارده', 'أول فاتورة من الكاشير هتظهر هنا.'), { id: 'h-sales' }),
      card('مبيعات النهارده', null, h('div', { class: 'card-pad' },
        h('div', { class: 'big-num' }, egp(total)),
        h('p', { class: 'muted' }, sales.length ? `من ${nInv(sales.length)}` : 'لسه مفيش فواتير'),
        h('ul', { class: 'mlist' }, byM.map(([m, v]) => h('li', null, h('span', null, METHODS[m]), h('span', { class: 'amt' }, egp(v))))),
        h('a', { class: 'btn btn-block top-gap', href: '#/reports' }, icon(I.chart), 'تقرير اليوم بالتفصيل')), { id: 'h-total' })),
    h('p', { class: 'mobile-only foot-link' }, h('a', { href: '../../' }, 'رجوع للبورتفوليو')));
}

// ------------------------------------------------------------------ cashier
let cart = []; // {item, mode, qty, short: true once the pharmacist allowed a short-dated batch}
let sellQuery = '';
let payMethod = 'cash';
let payCust = '';
let payRecv = '';
let recvShowErr = false; // the "less than the total" error waits until the cashier leaves the field
let credTried = false; // the "choose the customer" error waits for a pay attempt
let resultsEl = null; let jumpEl = null; let posUI = null;

function computeCart() {
  const reserved = dict();
  const lines = [];
  const MIN = minSell();
  for (const l of cart) {
    const it = findItem(l.item); if (!it) continue;
    const per = l.mode === 'box' ? it.upb : 1;
    const units = l.qty * per;
    const st = inf(it.id);
    let need = units;
    const parts = [];
    const freeOf = (b) => Math.max(0, b.qty - (reserved[b.id] || 0));
    const take = (b, want) => { const u = Math.min(want, freeOf(b)); if (u <= 0) return 0; reserved[b.id] = (reserved[b.id] || 0) + u; parts.push({ b, u }); return u; };
    // Batches with a safe shelf life go first (earliest expiry first). A batch under the shelf-life
    // rule is used only after the pharmacist confirms, and then only for what the safe ones can't cover.
    const safe = st.good.filter((b) => daysLeft(b.exp) >= MIN);
    const shortList = st.good.filter((b) => daysLeft(b.exp) < MIN);
    const safeFree = sum(safe, freeOf);
    for (const b of safe) need -= take(b, need);
    const gap = need; // what the safe batches can't cover
    const shortFree = sum(shortList, freeOf);
    // The confirmation lasts only while it is needed: once the safe stock covers the line again, it is dropped.
    if (l.short && need === 0) l.short = false;
    let shortUsed = 0;
    if (l.short) for (const b of shortList) { const u = take(b, need); need -= u; shortUsed += u; }
    const pr = priceParts(it, l.mode, parts);
    const others = sum(cart.filter((x) => x !== l && x.item === l.item), (x) => x.qty * (x.mode === 'box' ? it.upb : 1));
    const pool = l.short ? st.stock : st.sellStock;
    const maxQty = Math.min(LIM.lineQty, Math.floor(Math.max(0, pool - others) / per));
    // Not enough stock with a safe shelf life, but the short-dated batch would cover it: ask first.
    const askShort = need > 0 && !l.short && shortFree >= need;
    const shortB = askShort ? shortList.find((b) => freeOf(b) > 0) || shortList[0] : null;
    lines.push({ l, it, units, parts, amt: pr.amt, full: pr.full, short: need > 0, askShort, shortB, safeFree, shortFree, shortUsed, gap, maxQty });
  }
  return { lines, total: sum(lines, (x) => x.amt), bad: lines.some((x) => x.short) };
}

function addToCart(it, mode = 'box') {
  if (mode === 'unit' && it.upb === 1) mode = 'box';
  const st = inf(it.id);
  if (st.stock <= 0) { toast(st.expiredUnits ? 'الرصيد الموجود من الصنف ده كله منتهي ومينفعش يتباع' : 'الصنف ده ناقص، شوف البدائل', 'bad'); return false; }
  const per = mode === 'box' ? it.upb : 1;
  const ex = cart.find((x) => x.item === it.id && x.mode === mode);
  const inCart = sum(cart.filter((x) => x.item === it.id), (x) => x.qty * (x.mode === 'box' ? it.upb : 1));
  if (inCart + per > st.stock) { toast(`مينفعش تزود: الرصيد الصالح ${qtyText(it, st.stock)} بس`, 'bad'); return false; }
  if (ex && ex.qty >= LIM.lineQty) { toast(`أكبر كمية في السطر الواحد ${num(LIM.lineQty)}`, 'bad'); return false; }
  if (!ex && cart.length >= LIM.saleLines) { toast(`الفاتورة الواحدة فيها ${num(LIM.saleLines)} سطر بالكتير. سجّلها وابدأ فاتورة جديدة.`, 'bad'); return false; }
  if (ex) ex.qty += 1; else cart.push({ item: it.id, mode, qty: 1, short: false });
  drawCart();
  return true;
}

function viewSell() {
  const search = h('input', { type: 'search', placeholder: 'اسم الدوا، المادة الفعالة، أو الباركود', 'aria-label': 'بحث عن صنف', value: sellQuery, autocomplete: 'off', 'data-k': 'pos|q', class: 'pos-q', enterkeyhint: 'search' });
  resultsEl = h('div', { class: 'pos-results' });
  const resStatus = h('p', { class: 'sr', role: 'status', 'aria-live': 'polite' });
  search.addEventListener('input', debounce(() => { sellQuery = search.value; drawResults(); }, 120));
  search.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    sellQuery = search.value;
    const q = fold(latinDigits(sellQuery));
    const exact = db().items.find((it) => it.code && it.code === q);
    const list = exact ? [exact] : searchItems(sellQuery);
    if (list.length === 1 && addToCart(list[0])) { toast(['اتضاف ', en(list[0].en, '')]); search.select(); }
    drawResults();
  });
  posUI = buildCartPanel();
  posUI.resStatus = resStatus;
  page('sell', 'الكاشير',
    pageHead('الكاشير', `البيع بيسحب تلقائي من التشغيلة اللي صلاحيتها أقرب. المنتهي ميتباعش خالص، واللي فاضل على صلاحيته أقل من ${nDay(minSell())} مبيتباعش غير بتأكيد منك.`),
    h('div', { class: 'pos' },
      h('section', { class: 'card pos-search', 'aria-labelledby': 'pos-h' },
        h('div', { class: 'card-head' }, h('h2', { id: 'pos-h' }, 'دوّر على الصنف'), h('span', { class: 'muted hide-sm' }, 'Enter بيضيف لو فيه نتيجة واحدة')),
        h('div', { class: 'card-pad pos-search-in' }, h('div', { class: 'search search-lg' }, icon(I.search), search), resStatus, resultsEl)),
      h('aside', { class: 'card pos-cart', id: 'pos-cart', 'aria-labelledby': 'cart-h' }, posUI.root)),
    (jumpEl = h('button', { type: 'button', class: 'cart-jump', hidden: true, onclick: () => { $('#pos-cart').scrollIntoView({ block: 'start' }); $('#cart-h')?.focus({ preventScroll: true }); } })));
  drawResults();
  drawCart();
}

function searchItems(q) {
  const f = fold(latinDigits(q));
  if (!f) return [];
  return db().items.filter((it) => fold(it.en).includes(f) || fold(it.ar).includes(f) || fold(it.sci).includes(f) || (it.code && it.code.includes(f)))
    .sort((a, b) => (inf(b.id).stock > 0) - (inf(a.id).stock > 0) || a.en.localeCompare(b.en));
}

function drawResults() {
  if (!resultsEl) return;
  const q = sellQuery.trim();
  let list; let title;
  if (!q) {
    // Ranked by money taken, so a sachet or a strip does not count as much as a whole box.
    title = 'الأكتر بيعا آخر 30 يوم (بالقيمة)';
    list = db().items.filter((it) => inf(it.id).stock > 0).sort((a, b) => inf(b.id).soldAmt30 - inf(a.id).soldAmt30 || a.en.localeCompare(b.en)).slice(0, 8);
  } else {
    list = searchItems(q);
    title = list.length ? `النتايج: ${nItem(list.length)}` : '';
  }
  const shownList = list.slice(0, 12);
  // Screen readers hear only the count, not every result on each key press.
  if (posUI && posUI.resStatus) posUI.resStatus.textContent = q ? (list.length ? `النتايج: ${nItem(list.length)}` : 'مفيش صنف بالاسم ده') : '';
  redrawPart(resultsEl,
    title ? h('h3', { class: 'res-title' }, title) : null,
    !list.length ? h('div', { class: 'res-none' }, h('p', null, 'مفيش صنف بالاسم ده.'), h('p', { class: 'muted' }, 'جرّب اسم المادة الفعالة بالإنجليزي أو بالعربي، أو امسح الباركود.')) : null,
    shownList.length ? h('ul', { class: 'hits' }, shownList.map(hitRow)) : null,
    list.length > shownList.length ? h('p', { class: 'more-note' }, `وفيه ${nItem(list.length - shownList.length)} كمان، كمّل كتابة الاسم.`) : null);
}

function hitRow(it) {
  const st = inf(it.id);
  const bk = st.nextExp ? bucket(st.nextExp) : 'ok';
  // The price shown is the price the cashier charges: the batch that sells first (its printed price and any discount).
  const fb = st.sellFirst;
  const unitPrice = it.upb > 1 ? ` · ال${UNIT_WORD[unitOf(it)]} ${egp(curUnitPrice(it))}` : '';
  let acts;
  if (st.stock > 0) {
    acts = [h('button', { type: 'button', class: 'btn btn-sm btn-primary', 'data-k': `add|${it.id}|box`, onclick: () => addToCart(it, 'box') }, icon(I.plus, 'ic-sm'), boxWord(it)),
      it.upb > 1 ? h('button', { type: 'button', class: 'btn btn-sm', 'data-k': `add|${it.id}|unit`, onclick: () => addToCart(it, 'unit') }, icon(I.plus, 'ic-sm'), UNIT_WORD[unitOf(it)]) : null];
  } else {
    acts = [h('button', { type: 'button', class: 'btn btn-sm', 'data-k': `alt|${it.id}|`, onclick: () => altDialog(it, true) }, icon(I.swap, 'ic-sm'), 'البدائل')];
  }
  return h('li', { class: ['hit', st.stock <= 0 && 'hit-out'] },
    h('div', { class: 'grow' }, itemName(it),
      h('div', { class: 'meta' },
        st.stock > 0 ? h('span', null, 'الرصيد: ', qtyText(it, st.stock)) : (st.expiredUnits ? badge('الرصيد كله منتهي، مينفعش يتباع', 'bad') : badge('ناقص', 'bad')),
        h('span', { class: 'nw' }, `ال${boxWord(it)} ${egp(curBoxPrice(it))}${unitPrice}`),
        fb && fb.disc ? h('span', { class: 'disc' }, `خصم ${num(fb.disc)}%`) : null,
        st.stock > 0 && bk !== 'ok' ? badge(`أقرب صلاحية: ${expText(st.nextExp)}`, BUCKET_TONE[bk]) : null)),
    h('div', { class: 'hit-acts' }, acts));
}

// The invoice panel. Its pay section is built once per visit to the cashier and only patched after
// that, so a click on the pay button is never lost to a redraw (typing the amount, then clicking).
function buildCartPanel() {
  const ui = {};
  ui.head = h('div', { class: 'card-head' });
  ui.body = h('div', { class: 'cart-body' });
  ui.status = h('p', { class: 'sr', role: 'status', 'aria-live': 'polite' });
  ui.totalB = h('b', { class: 'tnum' });
  ui.seg = kseg('pm', Object.entries(METHOD_SHORT).map(([k, v]) => [k, v]), payMethod, (v) => { payMethod = v; credTried = false; updatePay(); }, 'طريقة الدفع');
  ui.custSel = h('select', { id: 'pay-cust', 'data-k': 'pay|cust', onchange: (e) => { payCust = e.target.value; updatePay(); } },
    h('option', { value: '' }, 'اختار العميل'), db().customers.map((cu) => h('option', { value: cu.id, selected: cu.id === payCust }, cu.name)));
  ui.custMsg = h('small', { id: 'pay-cust-m' });
  ui.custSel.setAttribute('aria-describedby', 'pay-cust-m');
  ui.credField = h('div', { class: 'field' }, h('label', { for: 'pay-cust' }, 'على حساب مين؟'), ui.custSel, ui.custMsg);
  ui.recvIn = h('input', { id: 'pay-recv', type: 'text', inputmode: 'decimal', dir: 'ltr', value: payRecv, placeholder: '0', 'data-k': 'pay|recv', 'aria-describedby': 'pay-recv-m' });
  ui.recvIn.addEventListener('input', () => { payRecv = ui.recvIn.value; recvShowErr = false; updatePay(); });
  ui.recvIn.addEventListener('change', () => { payRecv = ui.recvIn.value; recvShowErr = true; updatePay(); });
  ui.recvMsg = h('small', { id: 'pay-recv-m' });
  ui.cashField = h('div', { class: 'field' }, h('label', { for: 'pay-recv' }, 'استلمت من العميل (اختياري)'), ui.recvIn, ui.recvMsg);
  ui.payBtnText = h('span');
  ui.payBtn = h('button', { type: 'button', class: 'btn btn-primary btn-lg btn-block', 'data-k': 'pay|go', onclick: checkout }, icon(I.check), ui.payBtnText);
  ui.note = h('p', { class: 'pay-note bad-text' });
  ui.pay = h('div', { class: 'pay' },
    h('div', { class: 'pay-total' }, h('span', null, 'الإجمالي'), ui.totalB),
    h('div', { class: 'field' }, h('span', { class: 'field-title' }, 'طريقة الدفع'), ui.seg),
    ui.credField, ui.cashField, ui.payBtn, ui.note);
  ui.root = h('div', { class: 'pos-cart-in' }, ui.head, ui.body, ui.pay, ui.status);
  return ui;
}

function drawCart() {
  if (!posUI) return;
  const c = computeCart();
  const lineEls = c.lines.map((x, i) => {
    const { l, it } = x;
    const per = l.mode === 'box' ? it.upb : 1;
    const qtyIn = h('input', { type: 'text', inputmode: 'numeric', dir: 'ltr', class: 'qty-in', value: String(l.qty), 'aria-label': `الكمية من ${it.en}`, 'data-k': `cl|${i}|qty` });
    qtyIn.addEventListener('change', () => {
      const n = parseIntSafe(qtyIn.value);
      if (!Number.isFinite(n) || n < 1 || n > LIM.lineQty) { qtyIn.value = String(l.qty); toast(`الكمية لازم تكون رقم صحيح من 1 لـ ${num(LIM.lineQty)}`, 'warn'); return; }
      l.qty = n; drawCart();
    });
    const modeSel = it.upb > 1 ? h('select', { class: 'mode-sel', 'aria-label': `البيع بالعلبة ولا بال${UNIT_WORD[unitOf(it)]}: ${it.en}`, 'data-k': `cl|${i}|mode`, onchange: (e) => {
      const m = e.target.value;
      const twin = cart.find((y) => y !== l && y.item === l.item && y.mode === m);
      if (twin) { twin.qty += l.qty; twin.short = twin.short || l.short; cart = cart.filter((y) => y !== l); } else l.mode = m;
      drawCart();
    } }, h('option', { value: 'box', selected: l.mode === 'box' }, 'بالعلبة'), h('option', { value: 'unit', selected: l.mode === 'unit' }, 'بال' + UNIT_WORD[unitOf(it)])) : h('span', { class: 'mode-fixed' }, 'بال' + boxWord(it));
    const warnSoon = x.parts.filter((p) => bucket(p.b.exp) === 'soon');
    let msg = null;
    if (x.askShort) {
      const when = `${whenText(x.shortB.exp)} (${fmtExp(x.shortB.exp)})، وده أقل من ${nDay(minSell())}، الحد المسموح للبيع من غير تأكيد.`;
      // Say how much is fine and how much is short-dated, instead of making all the stock sound short.
      const text = x.safeFree > 0
        ? `المتاح بصلاحية كويسة ${qtyText(it, x.safeFree)} بس. الباقي (${qtyText(it, x.shortFree)}) صلاحيته بتخلص ${when} لو أكدت، هيتسحب منه ${qtyText(it, x.gap)} بس.`
        : `صلاحية المتاح من الصنف ده بتخلص ${when}`;
      msg = h('div', { class: 'cl-ask' },
        h('p', null, icon(I.hourglass, 'ic-sm'), h('span', null, text)),
        h('button', { type: 'button', class: 'btn btn-sm', 'data-k': `cl|${i}|short`, onclick: () => { l.short = true; drawCart(); } }, 'بيع منها بعد ما نبّهت العميل'));
    } else if (x.short) {
      msg = h('p', { class: 'cl-err' }, icon(I.alert, 'ic-sm'), `الكمية أكتر من الرصيد. المتاح ${x.maxQty > 0 ? modeQtyText(it, l.mode, x.maxQty) : 'مفيش'}${per > 1 && x.maxQty === 0 && inf(it.id).stock > 0 ? ` (فيه ${qtyText(it, inf(it.id).stock)} بس، بيعها بال${UNIT_WORD[unitOf(it)]})` : ''}.`);
    } else {
      msg = h('ul', { class: 'parts' }, x.parts.map((p) => h('li', null, 'من تشغيلة ', code(p.b.no), ` · صلاحية ${fmtExp(p.b.exp)} · ${qtyText(it, p.u)}`, p.b.disc ? h('span', { class: 'disc' }, ` · خصم ${num(p.b.disc)}%`) : null)));
    }
    return h('li', { class: ['cl', x.short && 'cl-bad'] },
      h('div', { class: 'cl-top' },
        h('div', { class: 'grow' }, en(it.en), h('span', { class: 'sub block' }, `${it.ar} · ${it.origin}`)),
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': `شيل ${it.en} من الفاتورة`, 'data-k': `cl|${i}|rm`, onclick: () => { cart = cart.filter((y) => y !== l); drawCart(); } }, icon(I.x))),
      h('div', { class: 'cl-ctl' }, modeSel,
        h('div', { class: 'stepper' },
          h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'قلّل الكمية', disabled: l.qty <= 1, 'data-k': `cl|${i}|dec`, onclick: () => { l.qty = Math.max(1, l.qty - 1); drawCart(); } }, icon(I.minus)),
          qtyIn,
          h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'زوّد الكمية', disabled: l.qty >= x.maxQty, 'data-k': `cl|${i}|inc`, onclick: () => { if (l.qty < x.maxQty) { l.qty += 1; drawCart(); } } }, icon(I.plus))),
        h('span', { class: 'cl-amt' }, x.short ? '' : egp(x.amt))),
      msg,
      !x.short && warnSoon.length ? h('p', { class: 'cl-warn' }, icon(I.hourglass, 'ic-sm'), `${soonSentence(warnSoon[0].b.exp)} نبّه العميل يستخدمها قبل التاريخ.`) : null);
  });
  if (jumpEl) {
    jumpEl.hidden = !c.lines.length;
    mount(jumpEl, icon(I.receipt), h('span', { class: 'grow' }, `الفاتورة: ${nItemsIn(c.lines, (x) => x.it.id)}`), h('b', { class: 'tnum' }, c.bad ? 'راجع الكميات' : egp(c.total)), icon(I.next, 'ic-sm'));
  }
  redrawPart(posUI.head, h('div', null, h('h2', { id: 'cart-h', tabindex: '-1' }, 'الفاتورة'), h('span', { class: 'muted' }, c.lines.length ? nItemsIn(c.lines, (x) => x.it.id) : 'فاضية')),
    c.lines.length ? h('button', { type: 'button', class: 'btn btn-sm btn-ghost', 'data-k': 'pay|clear', onclick: () => { cart = []; payRecv = ''; posUI.recvIn.value = ''; recvShowErr = false; credTried = false; drawCart(); } }, 'امسح الفاتورة') : null);
  redrawPart(posUI.body, c.lines.length ? h('ul', { class: 'cart-lines' }, lineEls) : h('div', { class: 'cart-empty' }, h('p', null, 'الفاتورة فاضية.'), h('p', { class: 'muted' }, 'دوّر على الصنف واضغط على العلبة أو الشريط عشان يتضاف هنا.')));
  // One announcement when a problem appears, instead of an alert that repeats on every redraw.
  const problem = c.lines.find((x) => x.short);
  const say = problem ? (problem.askShort ? `${problem.it.en}: صلاحية المتاح أقل من المسموح، محتاج تأكيد` : `${problem.it.en}: الكمية أكتر من الرصيد`) : '';
  if (posUI.status.textContent !== say) posUI.status.textContent = say;
  updatePay(c);
}

// Patches the pay section in place (text, hidden, disabled); never replaces its nodes.
function updatePay(c = computeCart()) {
  const ui = posUI; if (!ui) return;
  const recvP = payRecv.trim() ? parseMoney(payRecv) : NaN;
  const recvBad = !!payRecv.trim() && (!Number.isFinite(recvP) || recvP < c.total || recvP % 25 !== 0);
  const credBad = payMethod === 'credit' && !payCust;
  ui.totalB.textContent = c.bad ? 'راجع الكميات' : egp(c.total);
  ui.totalB.classList.toggle('pay-check', c.bad); // a quiet warning, not the big total figure
  ui.credField.hidden = payMethod !== 'credit';
  ui.cashField.hidden = payMethod !== 'cash';
  const credErr = credBad && credTried && c.lines.length;
  ui.credField.classList.toggle('has-err', !!credErr);
  ui.custSel.setAttribute('aria-invalid', credErr ? 'true' : 'false');
  ui.custMsg.className = credErr ? 'err' : 'hint';
  ui.custMsg.textContent = credErr ? 'اختار العميل اللي الفاتورة هتتسجل على حسابه' : 'العملاء الجداد بيتضافوا من حسابات الآجل';
  const recvErr = recvBad && recvShowErr;
  ui.cashField.classList.toggle('has-err', !!recvErr);
  ui.recvIn.setAttribute('aria-invalid', recvErr ? 'true' : 'false');
  if (recvErr) { ui.recvMsg.className = 'err'; ui.recvMsg.textContent = !Number.isFinite(recvP) ? 'اكتب المبلغ بالأرقام، زي 200 أو 150.50' : recvP < c.total ? 'المبلغ أقل من الإجمالي' : 'الفلوس بمضاعفات ربع جنيه، زي 150.25 أو 150.50'; }
  else if (payRecv.trim() && !recvBad && c.total && !c.bad) { ui.recvMsg.className = 'change'; mount(ui.recvMsg, 'الباقي للعميل: ', h('b', null, egp(recvP - c.total))); }
  else { ui.recvMsg.className = 'hint'; ui.recvMsg.textContent = ''; }
  ui.payBtn.disabled = !c.lines.length || c.bad || (payMethod === 'cash' && recvBad);
  ui.payBtnText.textContent = c.lines.length && !c.bad ? `سجّل الفاتورة · ${egp(c.total)}` : 'سجّل الفاتورة';
  ui.note.hidden = !c.bad;
  ui.note.textContent = c.bad ? (c.lines.some((x) => x.askShort) && !c.lines.some((x) => x.short && !x.askShort) ? 'أكّد البيع من التشغيلة القريبة الأول أو شيل الصنف.' : 'صلّح الكميات اللي باللون الأحمر الأول.') : '';
}

function checkout() {
  const c = computeCart();
  if (!c.lines.length) return;
  if (c.bad) { toast('فيه صنف الكمية المطلوبة منه أكتر من الرصيد الصالح', 'bad'); return; }
  if (payMethod === 'credit' && !db().customers.some((x) => x.id === payCust)) { credTried = true; updatePay(c); posUI.custSel.focus(); return; }
  let recv = 0;
  if (payMethod === 'cash' && payRecv.trim()) {
    recv = parseMoney(payRecv);
    if (!Number.isFinite(recv) || recv < c.total || recv % 25 !== 0) { recvShowErr = true; updatePay(c); posUI.recvIn.focus(); return; }
  }
  // The same limits the stored data is checked against.
  if (c.total > LIM.money) { toast(`إجمالي الفاتورة الواحدة مينفعش يزيد عن ${egp(LIM.money)}. قسّمها على فاتورتين.`, 'bad'); return; }
  if (c.lines.length > LIM.saleLines) { toast(`الفاتورة الواحدة فيها ${num(LIM.saleLines)} سطر بالكتير.`, 'bad'); return; }
  if (c.lines.some((x) => x.parts.length > LIM.lineParts || x.l.qty > LIM.lineQty)) { toast('سطر في الفاتورة بيسحب من تشغيلات كتير قوي، قلّل الكمية وسجّلها على فاتورتين.', 'bad'); return; }
  for (const x of c.lines) for (const p of x.parts) if (p.b.qty < p.u || p.b.exp < today()) { toast('الرصيد اتغير، راجع الفاتورة تاني', 'bad'); drawCart(); return; }
  const d = db();
  const lines = c.lines.map((x) => ({
    item: x.it.id, mode: x.l.mode, qty: x.l.qty, amt: x.amt,
    parts: x.parts.map((p) => ({ b: p.b.id, u: p.u, amt: p.amt, full: p.full, cost: Math.round((p.u * p.b.cost) / x.it.upb) })),
  }));
  for (const x of c.lines) for (const p of x.parts) p.b.qty -= p.u;
  const s = { id: 'v' + d.nextInv, no: d.nextInv, at: Date.now(), day: today(), method: payMethod, cust: payMethod === 'credit' ? payCust : '', lines, total: c.total, recv };
  d.nextInv += 1;
  d.sales.push(s);
  if (store.save()) {
    cart = []; payRecv = ''; payCust = ''; payMethod = 'cash'; sellQuery = ''; recvShowErr = false; credTried = false;
    toast(`اتسجلت الفاتورة رقم ${s.no}`);
    router.go('receipt', s.id);
  }
}

function altDialog(it, fromPos) {
  const alts = alternatives(it);
  const avail = alts.filter((x) => inf(x.id).stock > 0);
  const dlg = openDialog({
    title: 'بدائل بنفس المادة الفعالة', size: 'md',
    body: [
      h('p', { class: 'alt-for' }, en(it.en), h('span', { class: 'sub block' }, en(`${it.sci} ${it.str}`, ''), ` · ${it.origin}`)),
      !alts.length ? h('p', { class: 'muted' }, 'مفيش صنف تاني متسجل بنفس المادة الفعالة والتركيز.', inf(it.id).status !== 'ok' ? ' الصنف نفسه هتلاقيه في الطلبيات المقترحة في صفحة النواقص.' : '') :
        h('ul', { class: 'list alt-list' }, alts.map((x) => {
          const st = inf(x.id);
          return h('li', null, h('div', { class: 'grow' }, en(x.en), h('span', { class: 'sub block' }, `${x.origin} · ${x.pack} · ال${boxWord(x)} ${egp(curBoxPrice(x))}`),
            h('div', { class: 'meta' }, st.stock > 0 ? h('span', { class: 'ok-text' }, 'متوفر: ', qtyText(x, st.stock)) : badge('ناقص هو كمان', 'bad'))),
          st.stock > 0 && fromPos ? h('button', { type: 'button', class: 'btn btn-sm btn-primary', onclick: () => { if (addToCart(x, 'box')) { toast(['اتضاف ', en(x.en, '')]); dlg.close('ok'); } } }, icon(I.plus, 'ic-sm'), 'أضف للفاتورة') :
            h('a', { class: 'btn btn-sm', href: '#/item/' + x.id }, 'تفاصيل الصنف'));
        })),
      alts.length && !avail.length ? h('p', { class: 'muted top-gap' }, 'البدائل ناقصة كمان، وهتلاقيهم في الطلبيات المقترحة.') : null,
    ],
    actions: [{ label: 'تمام', kind: 'ghost' }],
  });
}

// ------------------------------------------------------------------ receipt
function viewReceipt(id) {
  const s = db().sales.find((x) => x.id === id);
  if (!s) return notFound();
  const ph = db().pharmacy;
  page('sell', `فاتورة رقم ${s.no}`,
    h('div', { class: 'phead no-print' }, h('div', null, h('span', { class: 'kicker' }, 'الكاشير'), h('h1', null, 'فاتورة رقم ', tn(String(s.no)))),
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn btn-primary', onclick: () => window.print() }, icon(I.print), 'اطبع الفاتورة'),
        h('a', { class: 'btn', href: '#/sell' }, icon(I.cart), 'بيع جديد'))),
    h('article', { class: 'rcpt' },
      h('header', null, h('h2', null, ph.name), h('p', null, ph.address), h('p', null, 'تليفون ', ltr(fmtPhone(ph.phone))), h('p', null, `الصيدلي: ${ph.pharmacist}`)),
      h('div', { class: 'rcpt-meta' },
        h('span', null, 'فاتورة رقم ', tn(String(s.no))),
        h('span', null, `${fmtDate(s.day, { year: true })} · ${timeOf(s.at)}`)),
      h('table', { class: 'rcpt-tbl' },
        h('thead', null, h('tr', null, h('th', null, 'الصنف'), h('th', { class: 't-end' }, 'المبلغ'))),
        h('tbody', null, s.lines.map((l) => {
          const it = item(l.item);
          const full = sum(l.parts, (p) => p.full);
          const each = full % l.qty === 0 ? full / l.qty : null; // the price of one box or strip, before any discount
          return h('tr', null, h('td', null, en(it.en),
            h('span', { class: 'sub block' }, modeQtyText(it, l.mode, l.qty), each !== null ? ` × ${egp(each)}` : ''),
            full > l.amt ? h('span', { class: 'sub block' }, `خصم تشغيلة قريبة الصلاحية: ${egp(full - l.amt)}`) : null,
            l.parts.map((p) => { const b = findBatch(p.b); return h('span', { class: 'sub block' }, 'تشغيلة ', code(b ? b.no : '؟'), b ? ` · صلاحية ${fmtExp(b.exp)}` : ''); })),
          h('td', { class: 't-end nw' }, egp(l.amt)));
        }))),
      h('div', { class: 'rcpt-sum' },
        sum(s.lines, (l) => sum(l.parts, (p) => p.full)) > s.total ? h('div', null, h('span', null, 'الخصم'), h('span', null, egp(sum(s.lines, (l) => sum(l.parts, (p) => p.full)) - s.total))) : null,
        h('div', null, h('span', null, 'الإجمالي'), h('b', null, egp(s.total))),
        h('div', null, h('span', null, 'الدفع'), h('span', null, METHODS[s.method])),
        s.method === 'credit' ? h('div', null, h('span', null, 'العميل'), h('span', null, custName(s.cust))) : null,
        s.recv ? h('div', null, h('span', null, 'المستلم'), h('span', null, egp(s.recv))) : null,
        s.recv ? h('div', null, h('span', null, 'الباقي'), h('span', null, egp(s.recv - s.total))) : null),
      h('footer', null, 'مع تمنياتنا بالشفاء العاجل')));
}

// ------------------------------------------------------------------ expiry
let expQuery = '';
// A discount is offered only where it changes what the cashier charges: a batch within 90 days that
// still sells without asking (from the shelf-life rule up to 90 days). One already set can always be changed.
function batchActions(b) {
  const bk = bucket(b.exp);
  const canDisc = bk !== 'expired' && (discOk(b) || b.disc > 0);
  return h('div', { class: 'row-acts' },
    canDisc ? h('button', { type: 'button', class: 'btn btn-sm', 'data-k': `bat|${b.id}|disc`, onclick: () => discountDialog(b), 'aria-label': `خصم على تشغيلة ${b.no}` }, icon(I.tag, 'ic-sm'), b.disc ? `خصم ${num(b.disc)}%` : 'خصم') : null,
    h('button', { type: 'button', class: 'btn btn-sm', 'data-k': `bat|${b.id}|ret`, onclick: () => writeoffDialog(b, 'return'), 'aria-label': `مرتجع للمورد من تشغيلة ${b.no}` }, icon(I.undo, 'ic-sm'), 'مرتجع'),
    h('button', { type: 'button', class: 'btn btn-sm btn-quiet-bad', 'data-k': `bat|${b.id}|dis`, onclick: () => writeoffDialog(b, 'dispose'), 'aria-label': `إعدام من تشغيلة ${b.no}` }, icon(I.trash, 'ic-sm'), 'إعدام'));
}

function viewExpiry(filter) {
  const all = expiryRows();
  const f = ['expired', 'soon', 'near'].includes(filter) ? filter : 'all';
  const cnt = (k) => all.filter((x) => x.bk === k).length;
  const val = (k) => sum(all.filter((x) => k === 'all' || x.bk === k), (x) => x.value);
  const body = h('div', { class: 'exp-body' });
  const draw = () => {
    const rows = all.filter((x) => (f === 'all' || x.bk === f) && (!expQuery.trim() || fold(x.it.en + ' ' + x.it.ar + ' ' + x.it.sci + ' ' + x.b.no).includes(fold(expQuery))));
    redrawPart(body, rows.length ? h('div', { class: 'card tbl-wrap cq' }, h('table', { class: 'tbl tbl-cards tbl-exp' },
      h('caption', { class: 'sr' }, 'التشغيلات المنتهية والقريبة من الانتهاء'),
      h('thead', null, h('tr', null, ['الصنف', 'التشغيلة', 'الصلاحية', 'الكمية', 'القيمة بسعر الشرا', 'الرف', 'الإجراء'].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', null, rows.map(({ b, it, bk, value }) => h('tr', { class: 'r-' + bk },
        h('td', { class: 't-main', 'data-l': 'الصنف' }, itemLink(it)),
        h('td', { 'data-l': 'التشغيلة' }, code(b.no), b.disc ? h('span', { class: 'disc' }, ` خصم ${num(b.disc)}%`) : null),
        h('td', { 'data-l': 'الصلاحية' }, h('span', { class: 'exp-cell' }, h('span', { class: 'nw' }, fmtExp(b.exp)), expBadge(b.exp))),
        h('td', { 'data-l': 'الكمية', class: 'nw' }, qtyText(it, b.qty)),
        h('td', { 'data-l': 'القيمة بسعر الشرا', class: 'nw' }, egpR(value)),
        h('td', { 'data-l': 'الرف' }, h('span', { class: 'shelf-tag' }, code(b.shelf))),
        h('td', { class: 't-act', 'data-l': 'الإجراء' }, batchActions(b))))))) :
      h('div', { class: 'card' }, empty(ALL_GOOD, expQuery.trim() ? 'مفيش نتيجة للبحث ده' : f === 'expired' ? 'مفيش أدوية منتهية عليها رصيد' : 'مفيش تشغيلات في الفترة دي', expQuery.trim() ? 'امسح البحث أو جرّب اسم تاني.' : 'لما تشغيلة تقرب من تاريخها هتظهر هنا قبلها بـ 90 يوم.')));
  };
  const q = h('input', { type: 'search', placeholder: 'دوّر باسم الصنف أو رقم التشغيلة', 'aria-label': 'بحث في التشغيلات', value: expQuery, 'data-k': 'exp|q' });
  q.addEventListener('input', debounce(() => { expQuery = q.value; draw(); }, 140));
  page('expiry', 'الصلاحية',
    pageHead('تنبيهات الصلاحية', `كل تشغيلة عليها رصيد وصلاحيتها خلصت أو هتخلص خلال 90 يوم. الكاشير بيمنع بيع المنتهي تلقائي، واللي فاضل عليه أقل من ${nDay(minSell())} مبيتباعش غير بتأكيد. وانت تقرر: ترجّعه للمورد${minSell() < 90 ? '، تعدمه' : ' أو تعدمه'}${minSell() < 90 ? `، أو تعمل خصم على التشغيلة اللي فاضل عليها من ${num(minSell())} لـ 90 يوم عشان تتباع قبل ما توصل للحد ده` : ''}.`, [
      h('button', { type: 'button', class: 'btn', onclick: rulesDialog }, icon(I.edit), 'قواعد الصلاحية')]),
    h('div', { class: 'stats' },
      tile({ href: '#/expiry/expired', tone: cnt('expired') ? 'bad' : '', ic: I.alert, label: 'منتهي', value: nBatch(cnt('expired')), sub: egpR(val('expired')) }),
      tile({ href: '#/expiry/soon', tone: cnt('soon') ? 'warn' : '', ic: I.hourglass, label: 'خلال 30 يوم', value: nBatch(cnt('soon')), sub: egpR(val('soon')) }),
      tile({ href: '#/expiry/near', tone: cnt('near') ? 'info' : '', ic: I.clock, label: 'من 31 لـ 90 يوم', value: nBatch(cnt('near')), sub: egpR(val('near')) }),
      tile({ href: '#/expiry', tone: '', ic: I.wallet, label: 'القيمة المعرضة للخسارة', value: egpR(val('all')), sub: ['بسعر الشرا، ', nw('لكل التشغيلات دي')] })),
    h('div', { class: 'toolbar' },
      kseg('ef', [['all', 'الكل', all.length], ['expired', 'منتهي', cnt('expired')], ['soon', '30 يوم', cnt('soon')], ['near', '90 يوم', cnt('near')]], f, (v) => router.go('expiry', v), 'عرض التشغيلات'),
      h('div', { class: 'search' }, icon(I.search), q)),
    body);
  draw();
}

function qtyFieldFor(it, b, label) {
  const unitLabel = it.upb > 1 ? UNIT_WORD[unitOf(it)] : boxWord(it);
  return field({ label: `${label} (بال${unitLabel})`, name: 'qty', value: String(b.qty), required: true, attrs: { inputmode: 'numeric', dir: 'ltr' }, hint: `الموجود في التشغيلة: ${qtyText(it, b.qty)}${it.upb > 1 ? ` (${nUnitOf(it)(b.qty)})` : ''}` });
}

function writeoffDialog(b, kind) {
  const it = item(b.item);
  if (b.qty <= 0) { toast('التشغيلة دي مفيهاش رصيد', 'warn'); return; }
  const ex = bucket(b.exp) === 'expired';
  const fQty = qtyFieldFor(it, b, kind === 'return' ? 'الكمية اللي هترجع' : 'الكمية اللي هتتعدم');
  const fReason = kind === 'dispose' ? field({ label: 'السبب', name: 'reason', type: 'select', required: true, value: ex ? 'expired' : '', options: [['', 'اختار السبب'], ...Object.entries(DISPOSE_REASONS)] }) : null;
  const fNote = field({ label: kind === 'dispose' ? 'ملاحظة (لازم لو السبب "سبب تاني")' : 'ملاحظة (اختياري)', name: 'note', type: 'textarea', rows: 2, attrs: { maxlength: 200 } });
  const valueEl = h('b', null, egpR(Math.round((b.qty * b.cost) / it.upb)));
  fQty.input.addEventListener('input', () => { const n = parseIntSafe(fQty.input.value); valueEl.textContent = Number.isFinite(n) && n > 0 && n <= b.qty ? egpR(Math.round((n * b.cost) / it.upb)) : 'غير محددة'; });
  formDialog({
    title: kind === 'return' ? 'مرتجع للمورد' : 'إعدام كمية من التشغيلة',
    okLabel: kind === 'return' ? 'سجّل المرتجع' : 'سجّل الإعدام', okIcon: kind === 'return' ? I.undo : I.trash,
    formClass: 'form',
    body: [
      h('div', { class: 'dlg-item' }, en(it.en), h('span', { class: 'sub block' }, 'تشغيلة ', code(b.no), ` · صلاحية ${fmtExp(b.exp)} · `, expText(b.exp))),
      fQty, fReason, fNote,
      h('p', { class: 'dlg-note' }, kind === 'return' ? ['هترجع لـ ', supName(it.sup), '، بقيمة ', valueEl, ' بسعر الشرا. الكمية هتتشال من المخزن.'] : ['قيمة الخسارة ', valueEl, ' بسعر الشرا. الكمية هتتشال من المخزن وتتسجل في تقرير الهالك.']),
    ],
    onOk: () => {
      const n = parseIntSafe(fQty.input.value);
      let ok = true;
      if (!Number.isFinite(n) || n < 1) { setError(fQty, 'اكتب الكمية رقم صحيح من 1 وطالع'); ok = false; }
      else if (n > b.qty) { setError(fQty, `الكمية أكتر من الموجود في التشغيلة (${qtyText(it, b.qty)})`); ok = false; } else setError(fQty, '');
      const fv = readForm(fNote.closest('form'), 200);
      if (fReason) {
        if (!own(DISPOSE_REASONS, fv.reason)) { setError(fReason, 'اختار سبب الإعدام'); ok = false; } else setError(fReason, '');
        if (fv.reason === 'other' && !fv.note) { setError(fNote, 'اكتب السبب في الملاحظة'); ok = false; } else setError(fNote, '');
      }
      if (!ok) { fNote.closest('form').querySelector('[aria-invalid=true]')?.focus(); return false; }
      const cur = findBatch(b.id);
      if (!cur || cur.qty < n) { toast('الرصيد اتغير، افتح الشاشة تاني', 'bad'); return true; }
      cur.qty -= n;
      const value = Math.round((n * cur.cost) / it.upb);
      db().writeoffs.push({ id: uid('w'), kind, at: Date.now(), day: today(), b: cur.id, item: it.id, units: n, value, reason: kind === 'dispose' ? fv.reason : '', note: fv.note || '' });
      if (store.save()) toast(kind === 'return' ? `اتسجل مرتجع ${qtyText(it, n)} لـ ${supName(it.sup)}` : `اتسجل إعدام ${qtyText(it, n)} بخسارة ${egpR(value)}`);
      return true;
    },
  });
}

function discountDialog(b) {
  const it = item(b.item);
  if (bucket(b.exp) === 'expired') { toast('المنتهي مينفعش يتباع حتى بخصم', 'bad'); return; }
  const opts = [[0, 'من غير خصم'], ...[10, 15, 20, 25, 30, 40, 50].map((p) => [p, `${p}%`])];
  const f = field({ label: 'نسبة الخصم على التشغيلة دي', name: 'disc', type: 'select', value: String(b.disc), options: opts.map(([v, l]) => [String(v), l]) });
  const prev = h('b', null);
  const upd = () => { const p = Number(f.input.value) || 0; prev.textContent = egp(boxPriceOf({ price: b.price, disc: p })); };
  f.input.addEventListener('change', upd); upd();
  // Where this batch stands in the cashier's real order: batches with a safe shelf life first (earliest
  // expiry first); one under the shelf-life rule sells only after the pharmacist confirms.
  const safe = inf(it.id).sellable;
  const idx = safe.findIndex((x) => x.id === b.id);
  const before = idx > 0 ? sum(safe.slice(0, idx), (x) => x.qty) : 0;
  const order = idx < 0
    ? `والتشغيلة دي فاضل عليها أقل من ${nDay(minSell())}، فالكاشير مش هيبيع منها غير لما تأكد، والخصم هيتطبق ساعتها.`
    : idx === 0 ? 'والتشغيلة دي هي اللي بتتباع دلوقتي.' : `والتشغيلة دي هتتباع بعد ما يخلص ${qtyText(it, before)} من التشغيلات اللي قبلها.`;
  formDialog({
    title: 'خصم على تشغيلة قربت تنتهي', okLabel: 'احفظ الخصم', okIcon: I.tag, formClass: 'form',
    body: [
      h('div', { class: 'dlg-item' }, en(it.en), h('span', { class: 'sub block' }, 'تشغيلة ', code(b.no), ` · ${expText(b.exp)} · ${qtyText(it, b.qty)}`)),
      f,
      h('p', { class: 'dlg-note' }, `سعر ال${boxWord(it)} بعد الخصم: `, prev, ` (بدل ${egp(b.price)}). الخصم بيتطبق في الكاشير على التشغيلة دي بس، ${order}`),
    ],
    onOk: () => {
      const p = Number(f.input.value);
      if (![0, 10, 15, 20, 25, 30, 40, 50].includes(p)) { setError(f, 'اختار نسبة من القايمة'); return false; }
      const cur = findBatch(b.id); if (!cur) return true;
      cur.disc = p;
      if (store.save()) toast(p ? `اتعمل خصم ${p}% على تشغيلة ${cur.no}` : `اتشال الخصم من تشغيلة ${cur.no}`);
      return true;
    },
  });
}

// The two expiry rules this pharmacy works by; the pharmacist can change them.
function rulesDialog() {
  const st = db().settings;
  const fSell = field({ label: 'أقل صلاحية مسموحة للبيع من غير تأكيد (بالأيام)', name: 'sell', required: true, value: String(st.minSellDays), attrs: { inputmode: 'numeric', dir: 'ltr' }, hint: 'الكاشير مبيسحبش من تشغيلة فاضل عليها أقل من كده إلا لما تأكد إنك نبّهت العميل. من 1 لـ 180 يوم.' });
  const fRecv = field({ label: 'تنبيه الاستلام لو الصلاحية أقل من (بالشهور)', name: 'recv', required: true, value: String(st.recvWarnMonths), attrs: { inputmode: 'numeric', dir: 'ltr' }, hint: 'وانت بتستلم فاتورة، التشغيلة اللي صلاحيتها أقل من كده محتاجة تأكيد. من 1 لـ 24 شهر.' });
  formDialog({
    title: 'قواعد الصلاحية', okLabel: 'احفظ', okIcon: I.check, formClass: 'form', body: [fSell, fRecv],
    onOk: () => {
      const a = parseIntSafe(fSell.input.value); const m = parseIntSafe(fRecv.input.value);
      let ok = true;
      if (!Number.isFinite(a) || a < 1 || a > 180) { setError(fSell, 'رقم من 1 لـ 180'); ok = false; } else setError(fSell, '');
      if (!Number.isFinite(m) || m < 1 || m > 24) { setError(fRecv, 'رقم من 1 لـ 24'); ok = false; } else setError(fRecv, '');
      if (!ok) { fSell.closest('form').querySelector('[aria-invalid=true]')?.focus(); return false; }
      db().settings.minSellDays = a; db().settings.recvWarnMonths = m;
      if (store.save()) toast('اتحفظت قواعد الصلاحية');
      return true;
    },
  });
}

// ------------------------------------------------------------------ shortages and orders
const f1 = (x) => { const v = Math.round(x * 10) / 10; return Number.isInteger(v) ? num(v) : v.toFixed(1); };
function avgText(it, avg) {
  if (avg < 0.05) return 'مفيش بيع آخر 30 يوم';
  return `${f1(avg)} ${it.upb > 1 ? UNIT_WORD[unitOf(it)] : boxWord(it)} في اليوم`;
}
// Under the average: how many of the last 30 days it could actually be sold.
function avgNote(st) {
  if (st.daysIn >= 30) return '';
  if (st.daysIn === 0) return 'مكانش فيه رصيد يتباع آخر 30 يوم';
  return `محسوب على ${nDay(st.daysIn)} كان فيهم رصيد`;
}
// Why the suggested quantity is what it is.
function sugReason(it, st) {
  const parts = [];
  if (Math.ceil(st.avg * it.days) >= st.minU * 2) parts.push(`بيع ${nDay(it.days)} بالمعدل ده`);
  else parts.push('البيع قليل، فبتكمّل لضعف الحد الأدنى');
  const excluded = st.stock - st.usable;
  if (excluded > 0) parts.push(`مش محسوب ${qtyText(it, excluded)} صلاحيته قريبة`);
  return parts.join('، ');
}
function orderGroups() {
  const groups = new Map();
  for (const it of db().items) {
    const st = inf(it.id);
    if (st.status === 'ok') continue;
    if (!groups.has(it.sup)) groups.set(it.sup, []);
    groups.get(it.sup).push({ it, st });
  }
  for (const list of groups.values()) list.sort((a, b) => (a.st.status === 'out' ? 0 : 1) - (b.st.status === 'out' ? 0 : 1) || a.it.en.localeCompare(b.it.en));
  return [...groups.entries()].map(([sup, lines]) => ({ sup, lines })).sort((a, b) => a.sup.localeCompare(b.sup));
}
function orderText(g) {
  const ph = db().pharmacy;
  const out = [`طلبية ${ph.name}`, `تليفون الصيدلية: ${fmtPhone(ph.phone)}`, `إلى: ${supName(g.sup)}`, `التاريخ: ${fmtDate(today(), { year: true })}`, ''];
  g.lines.forEach(({ it, st }, i) => out.push(`${i + 1}) ${it.en} (${it.origin}، ${it.pack}): ${nBox(st.sugBoxes)}`));
  out.push('', `عدد الأصناف: ${nItem(g.lines.length)}`);
  return out.join('\n');
}

function viewShortage() {
  const items = db().items.map((it) => ({ it, st: inf(it.id) })).filter((x) => x.st.status !== 'ok')
    .sort((a, b) => (a.st.status === 'out' ? 0 : 1) - (b.st.status === 'out' ? 0 : 1) || a.it.en.localeCompare(b.it.en));
  const out = items.filter((x) => x.st.status === 'out'); const low = items.filter((x) => x.st.status === 'low');
  const groups = orderGroups();
  page('shortage', 'النواقص والطلبيات',
    pageHead('النواقص والطلبيات', 'الصنف بيبقى "ناقص" لما رصيده الصالح يخلص (المنتهي مش محسوب)، و"قرب يخلص" لما الرصيد اللي هيتباع يوصل للحد الأدنى. الكمية المقترحة = متوسط البيع اليومي (على الأيام اللي كان فيها رصيد) × أيام التغطية، ناقص الرصيد اللي هيلحق يتباع قبل ما صلاحيته تقرب، ولو البيع قليل بتكمّل لضعف الحد الأدنى.'),
    h('div', { class: 'stats stats-3' },
      tile({ href: '#/shortage', tone: out.length ? 'bad' : '', ic: I.alert, label: 'ناقص', value: nItem(out.length), sub: 'رصيدهم الصالح صفر' }),
      tile({ href: '#/shortage', tone: low.length ? 'warn' : '', ic: I.box, label: 'قرب يخلص', value: nItem(low.length), sub: 'وصلوا للحد الأدنى أو أقل' }),
      tile({ href: '#/shortage', tone: '', ic: I.truck, label: 'طلبيات جاهزة', value: groups.length ? nSup(groups.length) : 'مفيش', sub: 'متقسمة حسب المورد تحت' })),
    items.length ? h('div', { class: 'card tbl-wrap cq' }, h('table', { class: 'tbl tbl-cards tbl-short' },
      h('caption', { class: 'sr' }, 'الأصناف الناقصة واللي قربت تخلص'),
      h('thead', null, h('tr', null, ['الصنف', 'الحالة', 'الرصيد الصالح', 'الحد الأدنى', 'متوسط البيع', 'المقترح', ''].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', null, items.map(({ it, st }) => h('tr', null,
        h('td', { class: 't-main', 'data-l': 'الصنف' }, itemLink(it)),
        h('td', { 'data-l': 'الحالة' }, h('span', { class: 'cellstack' }, statusBadge(st.status), st.expiredUnits ? h('span', { class: 'sub' }, `وفيه ${qtyText(it, st.expiredUnits)} منتهي`) : null)),
        h('td', { 'data-l': 'الرصيد الصالح' }, qtyText(it, st.stock)),
        h('td', { 'data-l': 'الحد الأدنى' }, nBoxOf(it)(it.min)),
        h('td', { 'data-l': 'متوسط البيع' }, h('span', { class: 'cellstack' }, h('span', null, avgText(it, st.avg)), avgNote(st) ? h('span', { class: 'sub' }, avgNote(st)) : null)),
        h('td', { 'data-l': 'المقترح' }, h('span', { class: 'cellstack' }, h('b', null, nBoxOf(it)(st.sugBoxes)), h('span', { class: 'sub' }, sugReason(it, st)))),
        h('td', { class: 't-act', 'data-l': '' }, h('button', { type: 'button', class: 'btn btn-sm', 'data-k': `alt|${it.id}|`, onclick: () => altDialog(it, false) }, icon(I.swap, 'ic-sm'), 'البدائل'))))))) :
      h('div', { class: 'card' }, empty(EMPTY, 'مفيش نواقص', 'كل الأصناف رصيدها فوق الحد الأدنى.')),
    groups.length ? h('h2', { class: 'sec-h' }, 'الطلبيات المقترحة حسب المورد') : null,
    h('div', { class: 'orders' }, groups.map((g) => {
      const s = db().suppliers.find((x) => x.id === g.sup);
      return card(supName(g.sup), `${nItem(g.lines.length)} · المندوب ${s ? s.rep : ''}`, [
        h('ul', { class: 'list order-lines' }, g.lines.map(({ it, st }) => h('li', null, h('div', { class: 'grow' }, en(it.en), h('span', { class: 'sub block' }, `${it.origin} · ${it.pack}`)),
          h('span', { class: 'order-q' }, nBoxOf(it)(st.sugBoxes))))),
        h('div', { class: 'card-foot' },
          h('button', { type: 'button', class: 'btn btn-sm', 'data-k': `ord|${g.sup}|copy`, onclick: async () => { const ok = await copyText(orderText(g)); toast(ok ? 'اتنسخت الطلبية، الصقها في واتساب المورد' : 'المتصفح منع النسخ، استخدم صفحة الطباعة', ok ? 'ok' : 'warn'); } }, icon(I.copy, 'ic-sm'), 'انسخ الطلبية'),
          h('a', { class: 'btn btn-sm', href: '#/order/' + g.sup }, icon(I.print, 'ic-sm'), 'صفحة الطباعة')),
      ], { id: 'og-' + g.sup });
    })));
}

function viewOrder(sid) {
  const g = orderGroups().find((x) => x.sup === sid);
  const s = db().suppliers.find((x) => x.id === sid);
  if (!s) return notFound();
  const ph = db().pharmacy;
  page('shortage', `طلبية ${s.name}`,
    h('div', { class: 'phead no-print' }, h('div', null, h('span', { class: 'kicker' }, 'النواقص والطلبيات'), h('h1', null, 'طلبية ', s.name)),
      h('div', { class: 'actions' }, g ? h('button', { type: 'button', class: 'btn btn-primary', onclick: () => window.print() }, icon(I.print), 'اطبع') : null,
        h('a', { class: 'btn', href: '#/shortage' }, icon(I.back, 'ic-sm'), 'رجوع للنواقص'))),
    !g ? h('div', { class: 'card' }, empty(EMPTY, 'مفيش أصناف محتاجة طلب من المورد ده', 'كل أصنافه رصيدها فوق الحد الأدنى.')) :
      h('article', { class: 'sheet' },
        h('header', null, h('div', null, h('h2', null, `طلبية ${ph.name}`), h('p', null, ph.address), h('p', null, 'تليفون الصيدلية: ', ltr(fmtPhone(ph.phone)))), h('div', { class: 'sheet-to' }, h('p', null, 'إلى: ', h('b', null, s.name)), h('p', null, 'المندوب: ', s.rep, ' · ', ltr(fmtPhone(s.phone))), h('p', null, fmtDate(today(), { day: true, year: true })))),
        h('table', { class: 'tbl tbl-stack sheet-tbl' },
          h('thead', null, h('tr', null, ['#', 'الصنف', 'العبوة', 'الرصيد عندنا', 'الكمية المطلوبة'].map((t) => h('th', { scope: 'col' }, t)))),
          h('tbody', null, g.lines.map(({ it, st }, i) => h('tr', null, h('td', { 'data-l': '#', class: 'm-hide' }, tn(String(i + 1))), h('td', { class: 't-main', 'data-l': 'الصنف' }, en(it.en), h('span', { class: 'sub block' }, it.origin)), h('td', { 'data-l': 'العبوة' }, it.pack), h('td', { 'data-l': 'الرصيد عندنا' }, qtyText(it, st.stock)), h('td', { 'data-l': 'الكمية المطلوبة' }, h('b', null, nBoxOf(it)(st.sugBoxes))))))),
        h('footer', null, `عدد الأصناف: ${nItem(g.lines.length)}`, h('span', null, `توقيع الصيدلي (${ph.pharmacist}): ............`))));
}

// ------------------------------------------------------------------ stock list
let stockQ = ''; let stockF = 'all'; let stockCat = 'all';
function viewStock() {
  const body = h('div');
  const all = db().items;
  const has = (it, f) => {
    const st = inf(it.id);
    if (f === 'out') return st.status === 'out';
    if (f === 'low') return st.status === 'low';
    if (f === 'expired') return st.expiredUnits > 0;
    if (f === 'soon') return st.list.some((b) => ['soon', 'near'].includes(bucket(b.exp)));
    return true;
  };
  const draw = () => {
    const f = fold(latinDigits(stockQ));
    const rows = all.filter((it) => has(it, stockF) && (stockCat === 'all' || it.cat === stockCat) && (!f || fold(`${it.en} ${it.ar} ${it.sci}`).includes(f) || it.code.includes(f)))
      .sort((a, b) => a.en.localeCompare(b.en) || a.origin.localeCompare(b.origin));
    redrawPart(body,
      h('p', { class: 'count-line', 'aria-live': 'polite' }, rows.length ? `معروض ${nItem(rows.length)} من ${num(all.length)}` : ''),
      rows.length ? h('div', { class: 'card tbl-wrap cq' }, h('table', { class: 'tbl tbl-cards tbl-stock' },
        h('caption', { class: 'sr' }, 'الأدوية والرصيد'),
        h('thead', null, h('tr', null, ['الصنف', 'الرصيد الصالح', 'أقرب صلاحية', 'سعر البيع دلوقتي', 'الرف', 'الحالة'].map((t) => h('th', { scope: 'col' }, t)))),
        h('tbody', null, rows.map((it) => {
          const st = inf(it.id);
          return h('tr', null,
            h('td', { class: 't-main', 'data-l': 'الصنف' }, itemLink(it)),
            h('td', { 'data-l': 'الرصيد الصالح' }, qtyText(it, st.stock), st.expiredUnits ? h('span', { class: 'sub block bad-text' }, `+ ${qtyText(it, st.expiredUnits)} منتهي`) : null),
            h('td', { 'data-l': 'أقرب صلاحية' }, st.nextExp ? h('span', { class: 'exp-cell' }, h('span', { class: 'nw' }, fmtExp(st.nextExp)), bucket(st.nextExp) !== 'ok' ? expBadge(st.nextExp) : null) : h('span', { class: 'muted' }, 'مفيش رصيد')),
            h('td', { 'data-l': 'سعر البيع دلوقتي', class: 'nw' }, `ال${boxWord(it)} ${egp(curBoxPrice(it))}`),
            h('td', { 'data-l': 'الرف' }, h('span', { class: 'shelf-tag' }, code(it.shelf))),
            h('td', { 'data-l': 'الحالة' }, statusBadge(st.status)));
        })))) : h('div', { class: 'card' }, empty(EMPTY, 'مفيش أصناف بالبحث ده', 'غيّر الفلتر أو امسح البحث.')));
  };
  const q = h('input', { type: 'search', placeholder: 'اسم، مادة فعالة، أو باركود', 'aria-label': 'بحث في الأدوية', value: stockQ, 'data-k': 'stk|q' });
  q.addEventListener('input', debounce(() => { stockQ = q.value; draw(); }, 140));
  const cat = h('select', { 'aria-label': 'القسم', 'data-k': 'stk|cat', class: 'sel-auto', onchange: (e) => { stockCat = e.target.value; draw(); } },
    h('option', { value: 'all' }, 'كل الأقسام'), Object.entries(CATS).map(([k, v]) => h('option', { value: k, selected: k === stockCat }, v)));
  const cnt = (f) => all.filter((it) => has(it, f)).length;
  page('stock', 'الأدوية والمخزن',
    pageHead('الأدوية والمخزن', 'الرصيد محسوب من التشغيلات الصالحة بس. افتح أي صنف تشوف تشغيلاته بالترتيب اللي هتتباع بيه.', [
      h('button', { type: 'button', class: 'btn', onclick: () => itemDialog(null) }, icon(I.plus), 'صنف جديد'),
      h('a', { class: 'btn btn-primary', href: '#/receive' }, icon(I.truck), 'استلام فاتورة')]),
    h('div', { class: 'toolbar' },
      h('div', { class: 'search' }, icon(I.search), q),
      cat,
      kseg('sf', [['all', 'الكل', all.length], ['out', 'ناقص', cnt('out')], ['low', 'قرب يخلص', cnt('low')], ['expired', 'فيه منتهي', cnt('expired')], ['soon', 'صلاحية قريبة', cnt('soon')]], stockF, (v) => { stockF = v; draw(); }, 'فلتر الأصناف')),
    body);
  draw();
}

// ------------------------------------------------------------------ item file
function viewItem(id) {
  const it = findItem(id);
  if (!it) return notFound();
  const st = inf(it.id);
  const T = today();
  const all = (S().byItem[it.id] || []).filter((b) => b.qty > 0);
  const good = all.filter((b) => b.exp >= T);
  const cover = st.avg > 0.05 ? Math.floor(st.usable / st.avg) : null;
  const alts = alternatives(it);
  const recent = [];
  for (let i = db().sales.length - 1; i >= 0 && recent.length < 8; i--) {
    const s = db().sales[i];
    for (const l of s.lines) if (l.item === it.id) recent.push({ s, l });
  }
  const sf = st.sellFirst;
  const turn = (b) => {
    if (b.exp < T) return badge('ممنوع البيع', 'bad');
    if (daysLeft(b.exp) < minSell()) return badge('محتاج تأكيد للبيع', 'warn');
    if (sf && b.id === sf.id) return badge('بيتباع دلوقتي', 'acc');
    return tn(`رقم ${num(good.filter((x) => daysLeft(x.exp) >= minSell()).indexOf(b) + 1)}`);
  };
  page('stock', { text: it.en, node: en(it.en, '') },
    h('div', { class: 'phead' }, h('div', null, h('span', { class: 'kicker' }, h('a', { href: '#/stock' }, 'الأدوية والمخزن'), ` / ${CATS[it.cat]}`),
      h('h1', null, en(it.en, '')), h('p', null, `${arName(it)} · ${it.pack} · ${it.origin}`)),
    h('div', { class: 'actions' },
      st.stock > 0 ? h('button', { type: 'button', class: 'btn btn-primary', onclick: () => { if (addToCart(it, 'box')) router.go('sell'); } }, icon(I.cart), 'بيع ' + boxWord(it)) : h('button', { type: 'button', class: 'btn', onclick: () => altDialog(it, false) }, icon(I.swap), 'البدائل'),
      h('button', { type: 'button', class: 'btn', onclick: () => itemDialog(it) }, icon(I.edit), 'تعديل'))),
    h('div', { class: 'stats' },
      h('div', { class: ['stat', st.status !== 'ok' && 'st-' + (st.status === 'out' ? 'bad' : 'warn')] }, h('span', { class: 'l' }, icon(I.box, 'ic-sm'), 'الرصيد الصالح'), h('span', { class: 'v' }, qtyText(it, st.stock)), h('span', { class: 's' }, st.status === 'ok' ? `الحد الأدنى ${nBoxOf(it)(it.min)}` : st.status === 'out' ? 'ناقص' : `تحت الحد الأدنى (${nBoxOf(it)(it.min)})`)),
      h('div', { class: 'stat' }, h('span', { class: 'l' }, icon(I.chart, 'ic-sm'), 'بيع آخر 30 يوم'), h('span', { class: 'v' }, qtyText(it, st.sold30, 'مفيش')), h('span', { class: 's' }, [avgText(it, st.avg), avgNote(st)].filter(Boolean).join('، '))),
      h('div', { class: 'stat' }, h('span', { class: 'l' }, icon(I.clock, 'ic-sm'), 'الرصيد يكفي'), h('span', { class: 'v' }, cover === null ? 'غير محسوب' : st.stock === 0 ? 'خلص' : cover < 1 ? 'أقل من يوم' : `حوالي ${nDay(cover)}`), h('span', { class: 's' }, cover === null ? 'البيع قليل' : ['أيام التغطية المطلوبة ', nw(nDay(it.days))])),
      h('div', { class: 'stat' }, h('span', { class: 'l' }, icon(I.truck, 'ic-sm'), 'الطلب المقترح'), h('span', { class: 'v' }, st.sugBoxes ? nBoxOf(it)(st.sugBoxes) : 'مش محتاج'), h('span', { class: 's' }, supName(it.sup)))),
    card('التشغيلات', good.length ? 'بالترتيب اللي هتتباع بيه: الأقرب في الصلاحية الأول' : 'مفيش تشغيلات صالحة', all.length ? h('div', { class: 'tbl-wrap cq' }, h('table', { class: 'tbl tbl-cards tbl-bat' },
      h('caption', { class: 'sr' }, 'تشغيلات الصنف'),
      h('thead', null, h('tr', null, ['الدور', 'التشغيلة', 'الصلاحية', 'الكمية', `شرا / بيع لل${boxWord(it)}`, 'الرف', 'الإجراء'].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', null, all.map((b) => h('tr', { class: 'r-' + bucket(b.exp) },
        h('td', { 'data-l': 'الدور' }, turn(b)),
        h('td', { class: 't-main', 'data-l': 'التشغيلة' }, code(b.no), h('span', { class: 'sub block nw' }, `استلام ${fmtDate(b.recv, { year: true })}`)),
        h('td', { 'data-l': 'الصلاحية' }, h('span', { class: 'exp-cell' }, h('span', { class: 'nw' }, fmtExp(b.exp)), expBadge(b.exp))),
        h('td', { 'data-l': 'الكمية', class: 'nw' }, qtyText(it, b.qty)),
        h('td', { 'data-l': `شرا / بيع لل${boxWord(it)}`, class: 'nw' }, `${egp(b.cost)} / ${egp(b.price)}`, b.disc ? h('span', { class: 'disc block' }, `بعد خصم ${num(b.disc)}%: ${egp(boxPriceOf(b))}`) : null),
        h('td', { 'data-l': 'الرف' }, h('span', { class: 'shelf-tag' }, code(b.shelf))),
        h('td', { class: 't-act', 'data-l': 'الإجراء' }, batchActions(b))))))) : empty(EMPTY, 'مفيش تشغيلات عليها رصيد', 'استلم تشغيلة جديدة من صفحة المشتريات.', h('a', { class: 'btn btn-primary', href: '#/receive' }, 'استلام فاتورة')), { id: 'it-b' }),
    h('div', { class: 'grid g-item top-gap' },
      h('div', { class: 'g-item-col' },
      card('بيانات الصنف', null, h('dl', { class: 'facts' },
        h('dt', null, 'المادة الفعالة'), h('dd', null, en(`${it.sci} ${it.str}`, '')),
        h('dt', null, 'الباركود'), h('dd', null, it.code ? code(it.code) : 'مش متسجل'),
        h('dt', null, `سعر ال${boxWord(it)} دلوقتي`), h('dd', null, egp(curBoxPrice(it)), sf && sf.disc ? h('span', { class: 'disc' }, ` (خصم ${num(sf.disc)}%)`) : null),
        it.upb > 1 ? [h('dt', null, `سعر ال${UNIT_WORD[unitOf(it)]} دلوقتي`), h('dd', null, egp(curUnitPrice(it)))] : null,
        it.price !== curBoxPrice(it) ? [h('dt', null, 'سعر آخر استلام'), h('dd', null, egp(it.price), h('span', { class: 'sub block' }, 'بيطبّق لما التشغيلات الأقدم تخلص'))] : null,
        h('dt', null, 'العبوة'), h('dd', null, it.pack),
        h('dt', null, 'المورد'), h('dd', null, supName(it.sup)),
        h('dt', null, 'الرف'), h('dd', null, code(it.shelf)),
        h('dt', null, 'الحد الأدنى'), h('dd', null, nBoxOf(it)(it.min)),
        h('dt', null, 'أيام التغطية'), h('dd', null, nDay(it.days))), { id: 'it-f' }),
      card('بدائل بنفس المادة', alts.length ? null : 'مفيش', alts.length ? h('ul', { class: 'list' }, alts.map((x) => h('li', null, h('div', { class: 'grow' }, itemLink(x)), statusBadge(inf(x.id).status)))) : h('p', { class: 'card-pad muted' }, 'مفيش صنف تاني متسجل بنفس المادة الفعالة والتركيز.'), { id: 'it-a' })),
      card('آخر مبيعات', recent.length ? null : 'مفيش', recent.length ? h('ul', { class: 'list' }, recent.map(({ s, l }) => h('li', null,
        h('a', { class: 'row-link grow', href: '#/receipt/' + s.id }, 'فاتورة ', tn(String(s.no)), h('span', { class: 'sub block' }, `${relDayShort(s.day)} · ${timeOf(s.at)}`)),
        h('span', null, modeQtyText(it, l.mode, l.qty)), h('span', { class: 'amt' }, egp(l.amt))))) : h('p', { class: 'card-pad muted' }, 'الصنف ده ماتباعش قريب.'), { id: 'it-s' })));
}
function relDayShort(d) {
  const n = daysBetween(today(), d);
  if (n === 0) return 'النهارده';
  if (n === -1) return 'امبارح';
  return fmtDate(d);
}

function itemDialog(it) {
  const isNew = !it;
  const v = it || { en: '', ar: '', sci: '', str: '', form: 'tab', pack: '', origin: 'محلي', upb: 1, price: 0, cat: 'pain', min: 3, days: 14, sup: 's1', shelf: '', code: '' };
  const F = {};
  const sups = db().suppliers.map((s) => [s.id, s.name]);
  const body = [];
  if (isNew) {
    F.en = field({ label: 'الاسم بالإنجليزي', name: 'en', required: true, value: v.en, dir: 'ltr', attrs: { maxlength: 120, placeholder: 'Paracetamol 500mg Tablets' }, wide: true });
    F.ar = field({ label: 'الاسم بالعربي', name: 'ar', required: true, value: v.ar, attrs: { maxlength: 120 } });
    F.sci = field({ label: 'المادة الفعالة (بالإنجليزي)', name: 'sci', required: true, value: v.sci, dir: 'ltr', attrs: { maxlength: 120 }, hint: 'البدائل بتتطابق بالمادة الفعالة والتركيز' });
    F.str = field({ label: 'التركيز', name: 'str', required: true, value: v.str, dir: 'ltr', attrs: { maxlength: 40, placeholder: '500mg' } });
    F.form = field({ label: 'الشكل', name: 'form', type: 'select', value: v.form, options: Object.entries(FORMS).map(([k, x]) => [k, x.ar]) });
    F.pack = field({ label: 'العبوة', name: 'pack', required: true, value: v.pack, attrs: { maxlength: 80, placeholder: 'شريطين × 10 أقراص' } });
    F.upb = field({ label: 'عدد الشرايط أو الوحدات في العلبة', name: 'upb', required: true, value: String(v.upb), attrs: { inputmode: 'numeric', dir: 'ltr' }, hint: 'اكتب 1 لو العلبة بتتباع كاملة بس (شراب، كريم...)' });
    F.origin = field({ label: 'محلي ولا مستورد', name: 'origin', type: 'select', value: v.origin, options: ['محلي', 'مستورد'] });
    F.cat = field({ label: 'القسم', name: 'cat', type: 'select', value: v.cat, options: Object.entries(CATS) });
    F.code = field({ label: 'الباركود (اختياري)', name: 'code', value: v.code, dir: 'ltr', attrs: { inputmode: 'numeric', maxlength: 14 } });
  }
  // The selling price belongs to each batch (it is printed on the pack) and is set when receiving.
  // A new item gets a starting price that fills the first receipt.
  if (isNew) F.price = field({ label: 'سعر العلبة للجمهور (ج.م)', name: 'price', required: true, value: '', attrs: { inputmode: 'decimal', dir: 'ltr' }, hint: 'السعر المبدئي لأول استلام، بمضاعفات ربع جنيه' });
  F.min = field({ label: 'الحد الأدنى (بالعلبة)', name: 'min', required: true, value: String(v.min), attrs: { inputmode: 'numeric', dir: 'ltr' } });
  F.days = field({ label: 'أيام التغطية للطلبية', name: 'days', required: true, value: String(v.days), attrs: { inputmode: 'numeric', dir: 'ltr' }, hint: 'الطلبية المقترحة بتكفي البيع المتوقع للمدة دي' });
  F.sup = field({ label: 'المورد', name: 'sup', type: 'select', value: v.sup, options: sups });
  F.shelf = field({ label: 'مكان الرف', name: 'shelf', required: true, value: v.shelf, dir: 'ltr', attrs: { maxlength: 8, placeholder: 'A3' } });
  body.push(...Object.values(F));
  if (!isNew) body.push(h('p', { class: 'dlg-note wide' }, 'السعر مش هنا: كل تشغيلة بتتباع بسعرها المطبوع اللي اتسجل وقت الاستلام، والسعر الجديد بييجي مع أول استلام بيه.'));
  formDialog({
    title: isNew ? 'صنف جديد' : `تعديل ${it.en}`, size: 'lg', okLabel: isNew ? 'أضف الصنف' : 'احفظ', okIcon: I.check, body,
    onOk: () => {
      const form = F.min.closest('form');
      const x = readForm(form, 120);
      let ok = true;
      const err = (k, m) => { setError(F[k], m); if (m) ok = false; };
      const price = isNew ? parseMoney(x.price) : it.price;
      if (isNew) err('price', !Number.isFinite(price) || price < 25 ? 'اكتب السعر بالأرقام، زي 45 أو 32.50' : price % 25 ? 'السعر لازم يكون بمضاعفات ربع جنيه، زي 19.75 أو 32.50' : '');
      const min = parseIntSafe(x.min); err('min', !Number.isFinite(min) || min > 999 ? 'رقم صحيح من 0 لـ 999' : '');
      const days = parseIntSafe(x.days); err('days', !Number.isFinite(days) || days < 1 || days > 120 ? 'رقم من 1 لـ 120 يوم' : '');
      err('shelf', !/^[A-Za-z0-9-]{1,8}$/.test(x.shelf) ? 'حروف إنجليزي وأرقام بس، زي A3' : '');
      let upb = v.upb;
      if (isNew) {
        err('en', x.en.length < 3 ? 'اكتب الاسم بالإنجليزي' : '');
        err('ar', x.ar.length < 2 ? 'اكتب الاسم بالعربي' : '');
        err('sci', x.sci.length < 3 ? 'اكتب المادة الفعالة' : '');
        err('str', !x.str ? 'اكتب التركيز' : x.str.length > LIM.str ? `التركيز ${num(LIM.str)} حرف بالكتير` : '');
        err('pack', !x.pack ? 'اكتب وصف العبوة' : x.pack.length > LIM.pack ? `وصف العبوة ${num(LIM.pack)} حرف بالكتير` : '');
        upb = parseIntSafe(x.upb); err('upb', !Number.isFinite(upb) || upb < 1 || upb > 100 ? 'رقم من 1 لـ 100' : '');
        const code = latinDigits(x.code);
        err('code', code && !/^\d{8,14}$/.test(code) ? 'الباركود أرقام بس من 8 لـ 14 رقم' : code && db().items.some((y) => y.code === code) ? 'الباركود ده متسجل لصنف تاني' : '');
        if (ok && db().items.some((y) => fold(y.en) === fold(x.en) && y.origin === x.origin && fold(y.pack) === fold(x.pack))) { err('en', 'الصنف ده متسجل قبل كده بنفس العبوة'); }
      }
      if (!ok) { form.querySelector('[aria-invalid=true]')?.focus(); return false; }
      if (isNew) {
        const nid = uid('m');
        db().items.push({ id: nid, code: latinDigits(x.code), en: x.en, ar: x.ar, sci: x.sci, str: x.str, form: own(FORMS, x.form) ? x.form : 'tab', pack: x.pack, origin: x.origin === 'مستورد' ? 'مستورد' : 'محلي', upb, price, cat: own(CATS, x.cat) ? x.cat : 'other', min, days, sup: x.sup, shelf: x.shelf.toUpperCase() });
        if (store.save()) { toast('اتضاف الصنف. استلم أول تشغيلة ليه من المشتريات'); router.go('item', nid); }
      } else {
        const cur = findItem(it.id); if (!cur) return true;
        Object.assign(cur, { min, days, sup: db().suppliers.some((s) => s.id === x.sup) ? x.sup : cur.sup, shelf: x.shelf.toUpperCase() });
        if (store.save()) toast('اتحفظت بيانات الصنف');
      }
      return true;
    },
  });
}

// ------------------------------------------------------------------ purchases and receiving
function viewReceive() {
  const d = db();
  const T = today();
  const from30 = iso(addDays(T, -29));
  const list = [...d.purchases].sort((a, b) => b.at - a.at);
  const last30 = list.filter((p) => p.day >= from30);
  page('receive', 'المشتريات والاستلام',
    pageHead('المشتريات والاستلام', `سجّل فاتورة المورد وانت بتستلم: كل صنف بيدخل تشغيلة جديدة برقمها وشهر وسنة صلاحيتها زي المطبوع على العلبة. المنتهي مبيتستلمش، واللي صلاحيته أقل من ${nMonth(db().settings.recvWarnMonths)} محتاج تأكيد.`, [
      h('button', { type: 'button', class: 'btn btn-primary', onclick: receiveDialog }, icon(I.plus), 'استلام فاتورة جديدة')]),
    h('div', { class: 'stats stats-3' },
      h('div', { class: 'stat' }, h('span', { class: 'l' }, icon(I.receipt, 'ic-sm'), 'فواتير آخر 30 يوم'), h('span', { class: 'v' }, nInv(last30.length)), h('span', { class: 's' }, last30.length ? `من ${nSup(new Set(last30.map((p) => p.sup)).size)}` : 'مفيش استلام')),
      h('div', { class: 'stat' }, h('span', { class: 'l' }, icon(I.wallet, 'ic-sm'), 'قيمة المشتريات آخر 30 يوم'), h('span', { class: 'v' }, egp(sum(last30, (p) => p.total))), h('span', { class: 's' }, 'بسعر الشرا')),
      h('div', { class: 'stat' }, h('span', { class: 'l' }, icon(I.undo, 'ic-sm'), 'مرتجعات للموردين آخر 30 يوم'), h('span', { class: 'v' }, egp(sum(d.writeoffs.filter((w) => w.kind === 'return' && w.day >= from30), (w) => w.value))), h('span', { class: 's' }, 'بسعر الشرا'))),
    list.length ? h('div', { class: 'card tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
      h('caption', { class: 'sr' }, 'فواتير المشتريات'),
      h('thead', null, h('tr', null, ['رقم الاستلام', 'المورد', 'فاتورة المورد', 'التاريخ', 'الأصناف', 'الإجمالي', ''].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', null, list.map((p) => h('tr', null,
        h('td', { class: 't-main', 'data-l': 'رقم الاستلام' }, h('span', { class: 'tnum' }, `استلام ${p.no}`)),
        h('td', { 'data-l': 'المورد' }, supName(p.sup)),
        h('td', { 'data-l': 'فاتورة المورد' }, ltr(p.inv)),
        h('td', { 'data-l': 'التاريخ' }, fmtDate(p.day, { year: true })),
        h('td', { 'data-l': 'الأصناف' }, nItemsIn(p.lines)),
        h('td', { 'data-l': 'الإجمالي', class: 'nw' }, egp(p.total)),
        h('td', { class: 't-act', 'data-l': '' }, h('button', { type: 'button', class: 'btn btn-sm', 'data-k': `pur|${p.id}|v`, onclick: () => purchaseDialog(p) }, 'التفاصيل'))))))) :
      h('div', { class: 'card' }, empty(EMPTY, 'لسه مفيش فواتير مشتريات', 'أول فاتورة تستلمها هتظهر هنا.')));
}

function purchaseDialog(p) {
  openDialog({
    title: `استلام ${p.no} من ${supName(p.sup)}`, size: 'lg',
    body: [
      h('p', { class: 'muted' }, 'فاتورة المورد رقم ', code(p.inv), ` · ${fmtDate(p.day, { day: true, year: true })}`),
      h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
        h('thead', null, h('tr', null, ['الصنف', 'التشغيلة', 'الصلاحية', 'الكمية', 'شرا العلبة', 'الإجمالي'].map((t) => h('th', { scope: 'col' }, t)))),
        h('tbody', null, p.lines.map((l) => {
          const it = item(l.item); const b = findBatch(l.b);
          return h('tr', null, h('td', { class: 't-main', 'data-l': 'الصنف' }, en(it.en), h('span', { class: 'sub block' }, it.origin)),
            h('td', { 'data-l': 'التشغيلة' }, code(b ? b.no : '؟')),
            h('td', { 'data-l': 'الصلاحية' }, b ? fmtExp(b.exp) : ''),
            h('td', { 'data-l': 'الكمية' }, nBoxOf(it)(l.boxes)),
            h('td', { 'data-l': 'شرا العلبة', class: 'nw' }, egp(l.cost)),
            h('td', { 'data-l': 'الإجمالي', class: 'nw' }, egp(l.cost * l.boxes)));
        })))),
      h('p', { class: 'total-line' }, 'إجمالي الفاتورة: ', h('b', null, egp(p.total))),
    ],
    actions: [{ label: 'تمام', kind: 'ghost' }],
  });
}

function itemSelect(value) {
  const sel = h('select', { name: 'item', required: true });
  sel.append(h('option', { value: '' }, 'اختار الصنف'));
  for (const [k, label] of Object.entries(CATS)) {
    const list = db().items.filter((x) => x.cat === k).sort((a, b) => a.en.localeCompare(b.en));
    if (!list.length) continue;
    sel.append(h('optgroup', { label }, list.map((x) => h('option', { value: x.id, selected: x.id === value }, `${x.en} (${x.origin}، ${x.pack})`))));
  }
  return sel;
}

function receiveDialog() {
  const T0 = toDate(today());
  const warnDays = () => db().settings.recvWarnMonths * 30;
  const fSup = field({ label: 'المورد', name: 'sup', type: 'select', required: true, value: '', options: [['', 'اختار المورد'], ...db().suppliers.map((s) => [s.id, s.name])] });
  const fInv = field({ label: 'رقم فاتورة المورد', name: 'inv', required: true, dir: 'ltr', attrs: { maxlength: 30 } });
  const fDay = field({ label: 'تاريخ الاستلام', name: 'day', type: 'select', required: true, value: today(), options: dayOptions(iso(addDays(today(), -60)), today()), hint: 'من النهارده لحد 60 يوم فاتوا' });
  const lines = [];
  const linesEl = h('div', { class: 'rl-list' });
  const totalEl = h('b', null, egp(0));
  const totalErr = h('small', { class: 'err-line', 'aria-live': 'polite' });
  const updTotal = () => {
    let t = 0;
    for (const L of lines) { const c = parseMoney(L.f.cost.input.value); const n = parseIntSafe(L.f.boxes.input.value); if (Number.isFinite(c) && Number.isFinite(n)) t += c * n; }
    totalEl.textContent = egp(t);
    if (t <= LIM.money) totalErr.textContent = '';
  };
  const addLine = () => {
    if (lines.length >= LIM.purLines) { toast(`الاستلام الواحد فيه ${num(LIM.purLines)} صنف بالكتير، سجّل الباقي في استلام تاني`, 'warn'); return null; }
    const f = {};
    const selWrap = field({ label: 'الصنف', name: 'item', type: 'select', required: true, options: [], wide: true });
    const sel = itemSelect('');
    sel.id = selWrap.input.id; sel.setAttribute('aria-describedby', selWrap.input.getAttribute('aria-describedby'));
    selWrap.input.replaceWith(sel); selWrap.input = sel;
    f.item = selWrap;
    f.no = field({ label: 'رقم التشغيلة', name: 'no', required: true, dir: 'ltr', attrs: { maxlength: 20, placeholder: 'AB1234' } });
    // Expiry as month + year, like the EXP printed on the pack; stored as the last day of that month.
    f.exp = field({ label: 'الصلاحية (الشهر والسنة)', name: 'expm', type: 'select', required: true, value: '', options: [['', 'الشهر'], ...Array.from({ length: 12 }, (_, m) => [String(m + 1), `${String(m + 1).padStart(2, '0')} · ${monthName(m)}`])], hint: 'زي المطبوع على العلبة (EXP)، وبتتحسب لآخر يوم في الشهر', attrs: { 'aria-label': 'شهر الصلاحية' } });
    const ySel = h('select', { name: 'expy', required: true, 'aria-label': 'سنة الصلاحية', 'aria-describedby': f.exp.input.getAttribute('aria-describedby') },
      h('option', { value: '' }, 'السنة'), Array.from({ length: 7 }, (_, k) => h('option', { value: String(T0.getFullYear() + k) }, String(T0.getFullYear() + k))));
    const mSel = f.exp.input;
    const pair = h('div', { class: 'pair' });
    mSel.replaceWith(pair); pair.append(mSel, ySel);
    f.exp.year = ySel;
    const shortOk = h('input', { type: 'checkbox', name: 'shortok' });
    const shortNote = h('span');
    f.exp.tick = h('label', { class: 'tick', hidden: true }, shortOk, shortNote);
    f.exp.append(f.exp.tick);
    f.exp.shortOk = shortOk;
    f.boxes = field({ label: 'عدد العلب', name: 'boxes', required: true, dir: 'ltr', attrs: { inputmode: 'numeric' } });
    f.cost = field({ label: 'سعر الشرا للعلبة', name: 'cost', required: true, dir: 'ltr', attrs: { inputmode: 'decimal' } });
    f.price = field({ label: 'سعر البيع للعلبة', name: 'price', required: true, dir: 'ltr', attrs: { inputmode: 'decimal' } });
    f.shelf = field({ label: 'الرف', name: 'shelf', required: true, dir: 'ltr', attrs: { maxlength: 8 } });
    const expOf = () => { const m = Number(mSel.value); const y = Number(ySel.value); return m >= 1 && m <= 12 && y ? eomOf(y, m - 1) : ''; };
    f.exp.value = expOf;
    // Short-dated stock: say it right away and ask for a tick before it can be received.
    const checkShort = () => {
      const exp = expOf();
      const dleft = exp ? daysLeft(exp) : null;
      const show = dleft !== null && dleft > 0 && dleft < warnDays();
      f.exp.tick.hidden = !show;
      if (!show) { shortOk.checked = false; return; }
      shortNote.textContent = ` صلاحيتها قصيرة (فاضل ${nDay(dleft)})${dleft < minSell() ? `، ومش هتتباع من الكاشير غير بتأكيد لأنها أقل من ${nDay(minSell())}` : ''}. هستلمها وأنا عارف.`;
    };
    mSel.addEventListener('change', checkShort); ySel.addEventListener('change', checkShort);
    sel.addEventListener('change', () => {
      const it = findItem(sel.value); if (!it) return;
      if (!f.price.input.value) f.price.input.value = moneyInputValue(it.price);
      if (!f.shelf.input.value) f.shelf.input.value = it.shelf;
      const last = (S().byItem[it.id] || []).slice().sort((a, b) => b.recv.localeCompare(a.recv))[0];
      if (!f.cost.input.value && last) f.cost.input.value = moneyInputValue(last.cost);
      updTotal();
    });
    f.boxes.input.addEventListener('input', updTotal); f.cost.input.addEventListener('input', updTotal);
    const L = { f };
    const rm = h('button', { type: 'button', class: 'btn btn-sm btn-ghost', onclick: () => { if (lines.length === 1) { toast('الفاتورة لازم يكون فيها صنف واحد على الأقل', 'warn'); return; } lines.splice(lines.indexOf(L), 1); L.el.remove(); renum(); updTotal(); } }, icon(I.trash, 'ic-sm'), 'شيل الصنف');
    L.title = h('h3', { class: 'rl-h' });
    L.legend = h('legend', { class: 'sr' });
    L.el = h('fieldset', { class: 'rl' }, L.legend, h('div', { class: 'rl-top' }, L.title, rm), h('div', { class: 'form cols rl-grid' }, Object.values(f)));
    lines.push(L); linesEl.append(L.el); renum();
    return L;
  };
  const renum = () => lines.forEach((L, i) => { L.title.textContent = `الصنف ${num(i + 1)}`; L.legend.textContent = `الصنف رقم ${num(i + 1)}`; });
  addLine();
  const dlg = formDialog({
    title: 'استلام فاتورة مورد', size: 'lg', okLabel: 'سجّل الاستلام', okIcon: I.check, formClass: 'form',
    body: [
      h('div', { class: 'form cols' }, fSup, fInv, fDay),
      h('h3', { class: 'sec-h sm' }, 'الأصناف'),
      linesEl,
      h('button', { type: 'button', class: 'btn btn-sm start', onclick: () => { const L = addLine(); if (L) L.f.item.input.focus(); } }, icon(I.plus, 'ic-sm'), 'صنف تاني'),
      h('p', { class: 'total-line' }, 'إجمالي الفاتورة بسعر الشرا: ', totalEl, totalErr),
    ],
    onOk: () => {
      let ok = true;
      const err = (f, m) => { setError(f, m); if (m) ok = false; };
      const T = today();
      err(fSup, db().suppliers.some((s) => s.id === fSup.input.value) ? '' : 'اختار المورد');
      const inv = fInv.input.value.trim();
      err(fInv, !inv ? 'اكتب رقم فاتورة المورد' : !/^[A-Za-z0-9\-/]{1,30}$/.test(latinDigits(inv)) ? 'أرقام وحروف إنجليزي بس' : '');
      const dayV = fDay.input.value;
      err(fDay, !validDate(dayV) ? 'اختار تاريخ الاستلام' : dayV > T ? 'تاريخ الاستلام مينفعش يكون في المستقبل' : daysBetween(dayV, T) > 60 ? 'التاريخ أقدم من 60 يوم' : '');
      if (ok && db().purchases.some((p) => p.sup === fSup.input.value && p.inv === latinDigits(inv))) err(fInv, 'الفاتورة دي متسجلة قبل كده من نفس المورد');
      const parsed = [];
      const seen = new Set();
      for (const L of lines) {
        const f = L.f;
        const it = findItem(f.item.input.value);
        err(f.item, it ? '' : 'اختار الصنف');
        const no = latinDigits(f.no.input.value.trim()).toUpperCase();
        err(f.no, !no ? 'اكتب رقم التشغيلة' : !/^[A-Z0-9-]{2,20}$/.test(no) ? 'حروف إنجليزي وأرقام بس (من 2 لـ 20)' : '');
        const exp = f.exp.value();
        const dleft = exp ? daysLeft(exp) : 0;
        err(f.exp, !f.exp.input.value || !f.exp.year.value || !validDate(exp) ? 'اختار شهر وسنة الصلاحية' : exp <= T ? 'الصلاحية خلصت أو بتخلص النهارده، مينفعش تستلمها' : dleft < warnDays() && !f.exp.shortOk.checked ? 'الصلاحية قصيرة: علّم على التأكيد تحت لو هتستلمها' : '');
        if (f.exp.year.value) f.exp.year.setAttribute('aria-invalid', f.exp.classList.contains('has-err') ? 'true' : 'false');
        const boxes = parseIntSafe(f.boxes.input.value);
        // Receiving more of a batch that is already in stock adds to it: the batch total has the same limit as the stored data.
        const same = it && no && validDate(exp) ? db().batches.find((b) => b.item === it.id && b.no === no && b.exp === exp) : null;
        const roomBoxes = it ? Math.floor((LIM.batchQty - (same ? same.qty : 0)) / it.upb) : LIM.purBoxes;
        err(f.boxes, !Number.isFinite(boxes) || boxes < 1 || boxes > LIM.purBoxes ? `عدد العلب رقم صحيح من 1 لـ ${num(LIM.purBoxes)}` : boxes > roomBoxes ? `رصيد التشغيلة دي هيعدّي الحد المسموح. أقصى عدد تقدر تستلمه ${nBox(Math.max(0, roomBoxes))}` : '');
        const cost = parseMoney(f.cost.input.value);
        err(f.cost, !Number.isFinite(cost) || cost < 1 ? 'اكتب سعر الشرا بالأرقام' : '');
        const price = parseMoney(f.price.input.value);
        err(f.price, !Number.isFinite(price) || price < 25 ? 'اكتب سعر البيع بالأرقام' : price % 25 ? 'السعر المطبوع بيبقى بمضاعفات ربع جنيه، زي 19.75' : Number.isFinite(cost) && price < cost ? 'سعر البيع أقل من سعر الشرا' : '');
        const shelf = f.shelf.input.value.trim().toUpperCase();
        err(f.shelf, !/^[A-Z0-9-]{1,8}$/.test(shelf) ? 'حروف إنجليزي وأرقام بس، زي A3' : '');
        if (it && no) {
          const key = it.id + '|' + no;
          if (seen.has(key)) err(f.no, 'نفس التشغيلة مكتوبة مرتين في الفاتورة');
          seen.add(key);
          const prev = db().batches.find((b) => b.item === it.id && b.no === no);
          if (prev && validDate(exp) && prev.exp !== exp) err(f.exp, `التشغيلة دي متسجلة قبل كده بصلاحية ${fmtExp(prev.exp)}، راجع التاريخ`);
        }
        parsed.push({ it, no, exp, boxes, cost, price, shelf });
      }
      // The invoice total has the same limit as the stored data (one million pounds).
      const grand = sum(parsed, (x) => (Number.isFinite(x.cost) && Number.isFinite(x.boxes) ? x.cost * x.boxes : 0));
      totalErr.textContent = grand > LIM.money ? `إجمالي الفاتورة مينفعش يزيد عن ${egp(LIM.money)}. قسّمها على استلامين.` : '';
      if (grand > LIM.money) { ok = false; if (!dlg.el.querySelector('[aria-invalid=true]')) { lines[0].f.boxes.input.focus(); return false; } }
      if (!ok) { dlg.el.querySelector('[aria-invalid=true]')?.focus(); return false; }
      const d = db();
      const pid = 'r' + d.nextPur;
      const pl = [];
      for (const x of parsed) {
        const units = x.boxes * x.it.upb;
        let b = d.batches.find((y) => y.item === x.it.id && y.no === x.no && y.exp === x.exp);
        if (b) { b.qty += units; b.cost = x.cost; b.price = x.price; b.shelf = x.shelf; }
        else { b = { id: uid('b'), item: x.it.id, no: x.no, exp: x.exp, qty: units, cost: x.cost, price: x.price, shelf: x.shelf, recv: dayV, pur: pid, disc: 0 }; d.batches.push(b); }
        if (x.price !== x.it.price) x.it.price = x.price; // the newest received price becomes the shelf price
        pl.push({ b: b.id, item: x.it.id, boxes: x.boxes, cost: x.cost, price: x.price });
      }
      const p = { id: pid, no: d.nextPur, sup: fSup.input.value, inv: latinDigits(inv), day: dayV, at: Date.now(), lines: pl, total: sum(pl, (l) => l.cost * l.boxes) };
      d.nextPur += 1;
      d.purchases.push(p);
      if (store.save()) toast(`اتسجل الاستلام: ${nItemsIn(pl)} بإجمالي ${egp(p.total)}`);
      return true;
    },
  });
}

// ------------------------------------------------------------------ customers on account
function balanceOf(cid) {
  const d = db();
  return sum(d.sales.filter((s) => s.cust === cid), (s) => s.total) - sum(d.payments.filter((p) => p.cust === cid), (p) => p.amt);
}
function viewCustomers() {
  const d = db();
  const rows = d.customers.map((c) => {
    const moves = [...d.sales.filter((s) => s.cust === c.id).map((s) => s.at), ...d.payments.filter((p) => p.cust === c.id).map((p) => p.at)];
    return { c, bal: balanceOf(c.id), last: moves.length ? Math.max(...moves) : 0 };
  }).sort((a, b) => b.bal - a.bal);
  const totalBal = sum(rows, (r) => r.bal);
  page('customers', 'حسابات الآجل',
    pageHead('حسابات الآجل', 'عملاء بياخدوا علاجهم الشهري على الحساب ويدفعوا بعدين. الفاتورة الآجل بتتسجل من الكاشير، والدفعات من هنا.', [
      h('button', { type: 'button', class: 'btn btn-primary', onclick: customerDialog }, icon(I.plus), 'عميل جديد')]),
    h('div', { class: 'stats stats-3' },
      h('div', { class: 'stat' }, h('span', { class: 'l' }, icon(I.wallet, 'ic-sm'), 'إجمالي الفلوس اللي برّه'), h('span', { class: 'v' }, egp(totalBal)), h('span', { class: 's' }, rows.some((r) => r.bal > 0) ? `على ${nCust(rows.filter((r) => r.bal > 0).length)}` : 'مفيش حد عليه فلوس')),
      h('div', { class: 'stat' }, h('span', { class: 'l' }, icon(I.users, 'ic-sm'), 'عملاء الآجل'), h('span', { class: 'v' }, nCust(rows.length)), h('span', { class: 's' }, 'متسجلين في الصيدلية')),
      h('div', { class: 'stat' }, h('span', { class: 'l' }, icon(I.check, 'ic-sm'), 'دفعات آخر 30 يوم'), h('span', { class: 'v' }, egp(sum(d.payments.filter((p) => p.day >= iso(addDays(today(), -29))), (p) => p.amt))), h('span', { class: 's' }, 'اتحصّلت'))),
    rows.length ? h('div', { class: 'card tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
      h('caption', { class: 'sr' }, 'عملاء الآجل'),
      h('thead', null, h('tr', null, ['العميل', 'الموبايل', 'الرصيد عليه', 'آخر حركة', ''].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', null, rows.map(({ c, bal, last }) => h('tr', null,
        h('td', { class: 't-main', 'data-l': 'العميل' }, h('span', { class: 'iname' }, h('b', null, c.name), c.note ? h('span', { class: 'sub' }, c.note) : null)),
        h('td', { 'data-l': 'الموبايل', class: 'nw' }, ltr(fmtPhone(c.phone))),
        h('td', { 'data-l': 'الرصيد عليه', class: 'nw' }, bal > 0 ? h('b', { class: 'warn-text' }, egp(bal)) : h('span', { class: 'muted' }, 'مفيش')),
        h('td', { 'data-l': 'آخر حركة', class: 'nw' }, last ? relDayShort(iso(new Date(last))) : 'مفيش'),
        h('td', { class: 't-act', 'data-l': '' }, h('div', { class: 'row-acts' },
          h('button', { type: 'button', class: 'btn btn-sm', disabled: bal <= 0, 'data-k': `cu|${c.id}|pay`, onclick: () => paymentDialog(c) }, icon(I.wallet, 'ic-sm'), 'سجّل دفعة'),
          h('button', { type: 'button', class: 'btn btn-sm btn-ghost', 'data-k': `cu|${c.id}|det`, onclick: () => customerHistory(c) }, 'الحساب')))))))) :
      h('div', { class: 'card' }, empty(EMPTY, 'مفيش عملاء آجل', 'ضيف أول عميل عشان تقدر تسجل عليه فواتير من الكاشير.')));
}
function customerDialog() {
  const fName = field({ label: 'اسم العميل', name: 'name', required: true, attrs: { maxlength: 80 } });
  const fPhone = field({ label: 'الموبايل', name: 'phone', type: 'tel', required: true, attrs: { inputmode: 'tel', placeholder: '01xxxxxxxxx', maxlength: 16 } });
  const fNote = field({ label: 'ملاحظة (اختياري)', name: 'note', attrs: { maxlength: 200 }, wide: true });
  formDialog({
    title: 'عميل آجل جديد', okLabel: 'أضف العميل', okIcon: I.check, body: [fName, fPhone, fNote],
    onOk: () => {
      const x = readForm(fName.closest('form'), 200);
      let ok = true;
      if (x.name.length < 3) { setError(fName, 'اكتب اسم العميل'); ok = false; } else setError(fName, '');
      const ph = normPhone(x.phone);
      if (!ph) { setError(fPhone, 'رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015'); ok = false; }
      else if (db().customers.some((c) => c.phone === ph)) { setError(fPhone, 'الرقم ده متسجل لعميل تاني'); ok = false; } else setError(fPhone, '');
      if (!ok) { fName.closest('form').querySelector('[aria-invalid=true]')?.focus(); return false; }
      db().customers.push({ id: uid('c'), name: x.name.slice(0, 80), phone: ph, note: x.note || '' });
      if (store.save()) toast(`اتضاف ${x.name}`);
      return true;
    },
  });
}
function paymentDialog(c) {
  const bal = balanceOf(c.id);
  const f = field({ label: 'المبلغ (ج.م)', name: 'amt', required: true, dir: 'ltr', value: moneyInputValue(bal), attrs: { inputmode: 'decimal' }, hint: `الرصيد عليه ${egp(bal)}` });
  formDialog({
    title: `دفعة من ${c.name}`, okLabel: 'سجّل الدفعة', okIcon: I.check, formClass: 'form', body: [f],
    onOk: () => {
      const a = parseMoney(f.input.value);
      const cur = balanceOf(c.id);
      if (!Number.isFinite(a)) { setError(f, 'اكتب المبلغ بالأرقام، زي 200 أو 150.50'); f.input.focus(); return false; }
      if (a < 100 && a < cur) { setError(f, 'أقل دفعة جنيه واحد'); f.input.focus(); return false; }
      if (a < 25) { setError(f, 'اكتب مبلغ أكبر من صفر'); f.input.focus(); return false; }
      if (a % 25 !== 0) { setError(f, 'الفلوس بمضاعفات ربع جنيه، زي 150.25 أو 150.50'); f.input.focus(); return false; }
      if (a > cur) { setError(f, `المبلغ أكبر من الرصيد اللي عليه (${egp(cur)})`); f.input.focus(); return false; }
      db().payments.push({ id: uid('p'), cust: c.id, at: Date.now(), day: today(), amt: a });
      if (store.save()) toast(`اتسجلت دفعة ${egp(a)} من ${c.name}`);
      return true;
    },
  });
}
function customerHistory(c) {
  const d = db();
  const moves = [
    ...d.sales.filter((s) => s.cust === c.id).map((s) => ({ at: s.at, day: s.day, label: `فاتورة ${s.no}`, amt: s.total, href: '#/receipt/' + s.id })),
    ...d.payments.filter((p) => p.cust === c.id).map((p) => ({ at: p.at, day: p.day, label: 'دفعة', amt: -p.amt })),
  ].sort((a, b) => b.at - a.at);
  openDialog({
    title: `حساب ${c.name}`, size: 'md',
    body: [
      h('p', { class: 'total-line' }, 'الرصيد عليه دلوقتي: ', h('b', null, egp(balanceOf(c.id)))),
      moves.length ? h('ul', { class: 'list hist' }, moves.slice(0, 40).map((m) => h('li', null,
        h('div', { class: 'grow' }, m.href ? h('a', { class: 'row-link', href: m.href }, m.label) : h('span', null, m.label), h('span', { class: 'sub block' }, `${fmtDate(m.day, { year: true })} · ${timeOf(m.at)}`)),
        h('span', { class: ['amt', m.amt < 0 ? 'ok-text' : ''] }, m.amt < 0 ? `دفع ${egp(-m.amt)}` : `+ ${egp(m.amt)}`)))) : h('p', { class: 'muted' }, 'مفيش حركات على الحساب.'),
      moves.length > 40 ? h('p', { class: 'more-note' }, 'معروض آخر 40 حركة.') : null,
    ],
    actions: [{ label: 'تمام', kind: 'ghost' }],
  });
}

// ------------------------------------------------------------------ reports
function viewReports(dayArg) {
  const T = today();
  const minDay = iso(addDays(T, -(HISTORY_DAYS - 1)));
  const D = validDate(dayArg) && dayArg <= T && dayArg >= iso(addDays(T, -365)) ? dayArg : T;
  const d = db();
  const sales = d.sales.filter((s) => s.day === D);
  const total = sum(sales, (s) => s.total);
  const cost = sum(sales, (s) => sum(s.lines, (l) => sum(l.parts, (p) => p.cost)));
  const byM = Object.keys(METHODS).map((m) => { const l = sales.filter((s) => s.method === m); return { m, n: l.length, v: sum(l, (s) => s.total) }; });
  const items = dict();
  for (const s of sales) for (const l of s.lines) { const x = (items[l.item] ||= { units: 0, amt: 0 }); x.units += sum(l.parts, (p) => p.u); x.amt += l.amt; }
  const top = Object.entries(items).sort((a, b) => b[1].amt - a[1].amt).slice(0, 6);
  const days = []; for (let k = 13; k >= 0; k--) days.push(iso(addDays(T, -k)));
  const chart = barChart(days.map((dd) => ({ label: fmtDate(dd), short: String(toDate(dd).getDate()), value: Math.round(sum(d.sales.filter((s) => s.day === dd), (s) => s.total) / 100), hi: dd === D })), { unit: ' ج.م' });
  const from30 = iso(addDays(T, -29));
  const wo = d.writeoffs.filter((w) => w.day >= from30).sort((a, b) => b.at - a.at);
  const dayOpts = dayOptions(minDay, T);
  if (D < minDay) dayOpts.push([D, dayLabel(D)]); // an older day opened from a link stays selectable
  const dateIn = h('select', { id: 'rep-day', 'data-k': 'rep|day', class: 'date-in' }, dayOpts.map(([v, l]) => h('option', { value: v, selected: v === D }, l)));
  dateIn.addEventListener('change', () => { if (validDate(dateIn.value) && dateIn.value <= T) router.go('reports', dateIn.value); else dateIn.value = D; });
  const prev = iso(addDays(D, -1)); const next = iso(addDays(D, 1));
  const maxM = Math.max(1, ...byM.map((x) => x.v));
  page('reports', 'التقارير',
    pageHead(`تقرير ${D === T ? 'النهارده' : fmtDate(D, { day: true, year: true })}`, 'أرقام محسوبة من الفواتير المسجلة فعلا: المبيعات، طرق الدفع، الأصناف الأكتر بيعا، والهالك.', [
      h('a', { class: 'btn btn-sm', href: '#/reports/' + prev, 'aria-label': 'اليوم اللي قبله', hidden: prev < minDay }, icon(I.back, 'ic-sm'), 'قبله'),
      h('span', { class: 'date-pick' }, h('label', { for: 'rep-day' }, 'روح ليوم:'), dateIn),
      h('a', { class: 'btn btn-sm', href: '#/reports/' + next, 'aria-label': 'اليوم اللي بعده', hidden: next > T }, 'بعده', icon(I.next, 'ic-sm'))]),
    h('div', { class: 'stats' },
      h('div', { class: 'stat' }, h('span', { class: 'l' }, icon(I.wallet, 'ic-sm'), 'المبيعات'), h('span', { class: 'v' }, egp(total)), h('span', { class: 's' }, sales.length ? `من ${nInv(sales.length)}` : 'مفيش فواتير')),
      h('div', { class: 'stat' }, h('span', { class: 'l' }, icon(I.receipt, 'ic-sm'), 'متوسط الفاتورة'), h('span', { class: 'v' }, sales.length ? egpR(total / sales.length) : 'مفيش'), h('span', { class: 's' }, 'الإجمالي على عدد الفواتير')),
      h('div', { class: 'stat' }, h('span', { class: 'l' }, icon(I.chart, 'ic-sm'), 'مكسب تقريبي'), h('span', { class: 'v' }, egpR(total - cost)), h('span', { class: 's' }, 'المبيعات ناقص سعر شرا التشغيلات اللي اتباعت')),
      h('div', { class: 'stat' }, h('span', { class: 'l' }, icon(I.users, 'ic-sm'), 'آجل اليوم ده'), h('span', { class: 'v' }, egp(byM.find((x) => x.m === 'credit').v)), h('span', { class: 's' }, 'اتضاف على حسابات العملاء'))),
    h('div', { class: 'grid g2' },
      card('طرق الدفع', null, h('ul', { class: 'mbars' }, byM.map((x) => h('li', null,
        h('div', { class: 'mbar-top' }, h('span', null, METHODS[x.m], h('span', { class: 'sub' }, ` · ${nInv(x.n)}`)), h('b', null, egp(x.v))),
        h('div', { class: 'mbar' }, h('span', { style: { width: `${Math.round((x.v / maxM) * 100)}%` } }))))), { id: 'r-m' }),
      card('الأكتر بيعا', 'بالقيمة', top.length ? h('ol', { class: 'list top-list' }, top.map(([iid, x], i) => {
        const it = item(iid);
        return h('li', null, h('span', { class: 'rank' }, tn(String(i + 1))), h('div', { class: 'grow' }, en(it.en), h('span', { class: 'sub block' }, `${it.origin} · ${qtyText(it, x.units)}`)), h('span', { class: 'amt' }, egp(x.amt)));
      })) : empty(null, 'مفيش بيع في اليوم ده', null), { id: 'r-t' })),
    h('div', { class: 'grid g-side-l top-gap' },
      card('المبيعات آخر 14 يوم', 'بالجنيه، اليوم المختار متعلّم', h('div', { class: 'card-pad' }, chart), { id: 'r-c' }),
      card('الهالك والمرتجعات آخر 30 يوم', wo.length ? `إجمالي ${egpR(sum(wo, (w) => w.value))} بسعر الشرا` : null, wo.length ? h('ul', { class: 'list' }, wo.slice(0, 8).map((w) => {
        const it = item(w.item); const b = findBatch(w.b);
        return h('li', null, h('div', { class: 'grow' }, en(it.en), h('span', { class: 'sub block' }, `${w.kind === 'return' ? 'مرتجع للمورد' : 'إعدام: ' + DISPOSE_REASONS[w.reason]} · ${qtyText(it, w.units)} · `, 'تشغيلة ', code(b ? b.no : '؟'), ` · ${fmtDate(w.day)}`), w.note ? h('span', { class: 'sub block' }, w.note) : null), h('span', { class: 'amt' }, egpR(w.value)));
      })) : empty(null, 'مفيش هالك آخر 30 يوم', null), { id: 'r-w' })));
}

// ------------------------------------------------------------------ more (phone menu)
function viewMore() {
  const links = [
    ['#/stock', 'الأدوية والمخزن', 'كل الأصناف والتشغيلات والرصيد', I.pill],
    ['#/receive', 'المشتريات والاستلام', 'استلام فواتير الموردين', I.truck],
    ['#/customers', 'حسابات الآجل', 'العملاء والدفعات', I.users],
    ['#/reports', 'التقارير', 'مبيعات اليوم والهالك', I.chart],
    ['../../', 'رجوع للبورتفوليو', 'باقي الشغل والأنظمة', I.exit],
  ];
  page('more', 'المزيد',
    pageHead('باقي الأقسام', null),
    h('ul', { class: 'more-list' }, links.map(([href, t, s, ic]) => h('li', null, h('a', { class: 'more-link', href }, h('span', { class: 'more-ic' }, icon(ic)), h('span', { class: 'grow' }, h('b', null, t), h('span', { class: 'sub block' }, s)), icon(I.next, 'ic-sm'))))));
}

function notFound() {
  page('home', 'مش موجود', h('div', { class: 'card' }, empty(EMPTY, 'الصفحة دي مش موجودة', 'ممكن تكون البيانات اترجعت للأصل. ارجع للرئيسية.', h('a', { class: 'btn btn-primary', href: '#/home' }, 'الرئيسية'))));
}

// ------------------------------------------------------------------ start
const router = createRouter({
  home: viewHome, sell: viewSell, receipt: viewReceipt, expiry: viewExpiry, shortage: viewShortage, order: viewOrder,
  stock: viewStock, item: viewItem, receive: viewReceive, customers: viewCustomers, reports: viewReports, more: viewMore,
}, 'home');
buildShell();
store.onChange(() => {
  // A cart line whose item vanished (data reset) is dropped.
  cart = cart.filter((l) => findItem(l.item));
  router.refresh();
});
router.start();
