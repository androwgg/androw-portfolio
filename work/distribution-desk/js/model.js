// Data, seed and money logic for the distribution demo. No DOM here, so the ledger math can be tested alone.
// All names, phone numbers, plates, areas and records are invented for the demo.
import { toDate, iso, addDays, today, daysBetween, rng, sum } from './core.js';

export const STORE_KEY = 'sanad-distribution-demo';
export const VERSION = 6; // 6: orders, payments and day closes are stored as compact rows
export const HISTORY_DAYS = 33; // days of sample history behind today

// ------------------------------------------------------------------ calendar
export const DAY_NAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
export const DAY_ORDER = [6, 0, 1, 2, 3, 4, 5]; // the week starts on Saturday
export const FRIDAY = 5;
export const isWorkDay = (d) => toDate(d).getDay() !== FRIDAY;
export function nextWorkDay(d) { let x = iso(addDays(d, 1)); while (!isWorkDay(x)) x = iso(addDays(x, 1)); return x; }
export function prevWorkDay(d) { let x = iso(addDays(d, -1)); while (!isWorkDay(x)) x = iso(addDays(x, -1)); return x; }
// Banks in Egypt work Sunday to Thursday: a cheque dated on Friday or Saturday clears on the next Sunday.
export const isBankDay = (d) => { const w = toDate(d).getDay(); return w !== 5 && w !== 6; };
export function bankDay(d) { let x = iso(d); while (!isBankDay(x)) x = iso(addDays(x, 1)); return x; }

export const RE_DATE = /^\d{4}-\d{2}-\d{2}$/;
export const RE_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
export const validDate = (s) => typeof s === 'string' && RE_DATE.test(s) && !Number.isNaN(toDate(s).getTime()) && iso(s) === s;
export const validTime = (s) => typeof s === 'string' && RE_TIME.test(s);
export const pad2 = (n) => String(n).padStart(2, '0');
export const toMin = (t) => { const [hh, mm] = String(t).split(':').map(Number); return hh * 60 + mm; };
export const fromMin = (m) => `${pad2(Math.floor(m / 60) % 24)}:${pad2(m % 60)}`;
export const minutesNow = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };

// ------------------------------------------------------------------ fixed lists
export const METHODS = { cash: 'كاش', transfer: 'تحويل', cheque: 'شيك' };
export const TIERS = { std: 'سعر عادي', vip: 'كبار العملاء' };
export const RET_REASONS = ['تالف أو مكسور', 'قرب انتهاء الصلاحية', 'زيادة عن الطلب', 'العميل غيّر رأيه', 'صنف غلط'];
export const REJECT_REASONS = ['مفيش سيولة مع صاحب المحل', 'صاحب المحل مش عايز البضاعة النهارده', 'الطلب اتعمل بالغلط', 'خلاف على السعر'];
export const STATUS = {
  pending: ['لسه', 'neutral'],
  delivered: ['اتسلم', 'ok'],
  partial: ['اتسلم جزئي', 'warn'],
  rejected: ['مرفوض', 'bad'],
  closed: ['مقفول', 'info'],
};
export const DONE = ['delivered', 'partial'];
export const CHQ = { pending: ['تحت التحصيل', 'warn'], cleared: ['اتصرف', 'ok'], bounced: ['اترفض', 'bad'] };
export const BUCKETS = [
  { key: 'b0', label: 'من 0 لـ 15 يوم', short: '0 إلى 15', max: 15 },
  { key: 'b1', label: 'من 16 لـ 30 يوم', short: '16 إلى 30', max: 30 },
  { key: 'b2', label: 'من 31 لـ 60 يوم', short: '31 إلى 60', max: 60 },
  { key: 'b3', label: 'أكتر من 60 يوم', short: 'أكتر من 60', max: Infinity },
];

const ITEMS = [
  ['زيت عباد الشمس 800 مل', 'كرتونة 12 زجاجة', 980, 'زيوت وسمن'],
  ['زيت خليط 1.8 لتر', 'كرتونة 6 زجاجات', 920, 'زيوت وسمن'],
  ['سمن نباتي 1.5 كجم', 'كرتونة 6 علب', 1140, 'زيوت وسمن'],
  ['سكر أبيض 1 كجم', 'شوال 10 أكياس', 360, 'سكر وأرز ومكرونة'],
  ['أرز مصري 1 كجم', 'شوال 10 أكياس', 380, 'سكر وأرز ومكرونة'],
  ['مكرونة قصيرة 400 جم', 'كرتونة 20 كيس', 290, 'سكر وأرز ومكرونة'],
  ['مكرونة اسباجتي 400 جم', 'كرتونة 20 كيس', 300, 'سكر وأرز ومكرونة'],
  ['دقيق فاخر 1 كجم', 'شوال 10 أكياس', 270, 'سكر وأرز ومكرونة'],
  ['عدس أصفر 500 جم', 'كرتونة 20 كيس', 760, 'بقوليات ومعلبات'],
  ['فول مدمس 400 جم', 'كرتونة 24 علبة', 430, 'بقوليات ومعلبات'],
  ['تونة قطع 160 جم', 'كرتونة 48 علبة', 2350, 'بقوليات ومعلبات'],
  ['صلصة طماطم 360 جم', 'كرتونة 24 علبة', 470, 'بقوليات ومعلبات'],
  ['شاي ناعم 250 جم', 'كرتونة 24 كيس', 1650, 'شاي وبن'],
  ['شاي فتلة 100 فتلة', 'كرتونة 12 علبة', 1020, 'شاي وبن'],
  ['بن محوج 200 جم', 'كرتونة 20 كيس', 3200, 'شاي وبن'],
  ['لبن كامل الدسم 1 لتر', 'كرتونة 12 علبة', 540, 'ألبان'],
  ['جبنة بيضاء 500 جم', 'كرتونة 12 علبة', 660, 'ألبان'],
  ['مسحوق غسيل أوتوماتيك 2.5 كجم', 'كرتونة 6 أكياس', 1320, 'منظفات'],
  ['مسحوق غسيل يدوي 1 كجم', 'كرتونة 12 كيس', 900, 'منظفات'],
  ['سائل أطباق 1 لتر', 'كرتونة 12 زجاجة', 480, 'منظفات'],
  ['كلور 1 لتر', 'كرتونة 12 زجاجة', 220, 'منظفات'],
  ['صابون تواليت 125 جم', 'كرتونة 48 قطعة', 960, 'منظفات'],
  ['مناديل ورق 500 منديل', 'كرتونة 20 علبة', 640, 'منظفات'],
  ['مياه معدنية 1.5 لتر', 'كرتونة 12 زجاجة', 110, 'مشروبات'],
  ['مشروب غازي 1 لتر', 'شرينك 6 زجاجات', 150, 'مشروبات'],
  ['مشروب غازي كانز 330 مل', 'كرتونة 24 كانز', 360, 'مشروبات'],
  ['عصير برتقال 1 لتر', 'كرتونة 12 علبة', 480, 'مشروبات'],
  ['بسكويت شاي 70 جم', 'كرتونة 48 كيس', 360, 'سناكس'],
  ['رقائق بطاطس 40 جم', 'كرتونة 30 كيس', 300, 'سناكس'],
  ['ملح طعام 700 جم', 'شوال 25 كيس', 200, 'سكر وأرز ومكرونة'],
];

const REPS = [
  { id: 'r1', name: 'محمود عبد الفتاح', phone: '01005550142', plate: 'ق ر ن 4182', vehicle: 'ربع نقل مقفول', color: '#ff8c42' },
  { id: 'r2', name: 'سامح جرجس', phone: '01115550318', plate: 'ب ط م 7305', vehicle: 'ربع نقل مقفول', color: '#5ad1e6' },
  { id: 'r3', name: 'حسين رمضان', phone: '01225550476', plate: 'س ع د 2961', vehicle: 'نص نقل', color: '#d6c25f' },
  { id: 'r4', name: 'كيرلس نبيل', phone: '01005550891', plate: 'ل ه و 5530', vehicle: 'ربع نقل مقفول', color: '#7fd48a' },
];
const GROUP_A = [6, 1, 3]; // Saturday, Monday, Wednesday
const GROUP_B = [0, 2, 4]; // Sunday, Tuesday, Thursday
const AREAS = ['المنطقة الشمالية', 'الحي الأول', 'المنطقة الشرقية', 'الحي التالت', 'المنطقة الغربية', 'حي المخازن', 'المنطقة الجنوبية', 'الامتداد الجديد'];
const SHOP_KIND = ['بقالة', 'سوبر ماركت', 'ماركت', 'بقالة', 'سوبر ماركت', 'ميني ماركت'];
const SHOP_NAME = ['الأمانة', 'البركة', 'الهدى', 'النور', 'الفردوس', 'الرحمة', 'الخير', 'السلام', 'الإخلاص', 'التوفيق', 'الأسرة', 'الشروق', 'الوفاء', 'الحمد', 'النجمة', 'الأصدقاء', 'العائلة', 'الزهراء', 'اليسر', 'الريان', 'الجوهرة', 'العمدة', 'أولاد عادل', 'أبو يوسف', 'الحاج سيد', 'أم مينا', 'الفتح', 'الصفوة', 'الندى', 'الكرم', 'المحبة', 'الأمل', 'الصباح', 'الربيع', 'الهناء', 'السعادة', 'الرضا', 'النخبة', 'الواحة', 'الفجر', 'الضياء', 'الشمس', 'الهلال', 'الياسمين', 'الزيتون', 'الكوثر', 'البستان', 'الدار', 'التيسير', 'المنار', 'الأنوار', 'الفيروز', 'المستقبل', 'السنابل', 'أبو علي', 'أولاد سمير', 'الحاج حسن', 'أم كريم', 'الرحاب', 'الصداقة', 'الوادي', 'الجزيرة', 'السلطان', 'الأفراح', 'الإيمان', 'البشاير', 'النصر', 'الملكة', 'الأمير', 'الصفا', 'عم صابر', 'أولاد رجب', 'الحاج محمود', 'أبو مريم', 'أم هاني', 'السعد', 'الهدية', 'الكرنك', 'الشلال', 'المدينة', 'الشهد', 'الأندلس', 'الفتوح', 'الحديقة'];
const FIRST = ['محمد', 'أحمد', 'مصطفى', 'عادل', 'جمال', 'مينا', 'رامي', 'سيد', 'هاني', 'إبراهيم', 'عماد', 'ماجد', 'أشرف', 'وائل', 'جورج', 'خالد', 'ناصر', 'شريف', 'طارق', 'صبري', 'فادي', 'عاطف', 'منى', 'سعاد', 'نجلاء'];
const LAST = ['عبد الله', 'السيد', 'فوزي', 'حنا', 'إبراهيم', 'سمير', 'عادل', 'جرجس', 'منصور', 'رمضان', 'نبيل', 'شحاتة', 'لطفي', 'عزت', 'زكي', 'عبد الرحمن', 'وهبة', 'بطرس', 'حسنين', 'الشافعي'];
// Invented bank names for the sample cheques, marked as such so nobody takes them for a real bank.
const BANKS = ['بنك السنابل (اسم وهمي)', 'بنك المروج (اسم وهمي)', 'بنك الضفاف (اسم وهمي)'];

export const STOP_START = 9 * 60; // reps leave the warehouse at 9:00
export const STOP_EVERY = 21; // about 20 minutes a stop with 15 to 25 stops a day

// ------------------------------------------------------------------ money helpers (all amounts are whole pounds)
export const lineGross = (l) => l.qty * l.price;
export const lineRet = (l) => (l.ret || 0) * l.price;
export const orderGross = (o) => sum(o.lines, lineGross);
export const orderRet = (o) => sum(o.lines, lineRet);
export const orderNet = (o) => orderGross(o) - orderRet(o);
export const isDone = (o) => DONE.includes(o.st);
export const priceFor = (item, shop) => (shop && shop.tier === 'vip' ? item.price2 : item.price);
// A payment lowers what a shop owes only once the money is real: cash and transfers on their day,
// a cheque on the day it clears. A cheque still waiting (تحت التحصيل) or bounced does not count.
export const isCheque = (p) => p.method === 'cheque';
export const paidNow = (p) => !isCheque(p) || p.chq.st === 'cleared';
export const chqPending = (p) => isCheque(p) && p.chq.st === 'pending';
// The day a payment counts as collected (cheques: the day they cleared).
export const paidOn = (p) => (isCheque(p) ? p.chq.on : p.date);

export function nextRouteDates(route, from, n = 4, max = 60) {
  const out = [];
  if (!route || !Array.isArray(route.days)) return out;
  for (let k = 0; k < max && out.length < n; k++) {
    const d = iso(addDays(from, k));
    if (route.days.includes(toDate(d).getDay())) out.push(d);
  }
  return out;
}

// ------------------------------------------------------------------ seed
export function seed() {
  // Everything here comes from fixed seeds, so two visits on the same day see the same data.
  // Only how far today's routes have got follows the clock (see settleToday at the end).
  const r = rng(20261);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const between = (a, b) => a + Math.floor(r() * (b - a + 1));
  const T = today();
  const name2 = () => `${pick(FIRST)} ${pick(LAST)}`;

  const items = ITEMS.map(([name, unit, price, cat], i) => ({
    id: 'i' + (i + 1), name, unit, cat, price, price2: Math.round((price * 0.97) / 5) * 5,
  }));

  const reps = REPS.map((x) => ({ ...x }));
  const routes = AREAS.map((area, i) => ({ id: 't' + (i + 1), name: `خط ${i + 1}`, area, rep: reps[i >> 1].id, days: i % 2 ? [...GROUP_B] : [...GROUP_A], stops: [] }));

  // 18 to 22 shops a route: with collection visits a rep makes about 15 to 25 stops a day.
  const counts = [20, 18, 22, 19, 21, 18, 20, 22];
  const shops = []; const names = new Set(); const phones = new Set();
  const sim = new Map(); // shop id -> running balance while simulating
  routes.forEach((rt, ri) => {
    for (let k = 0; k < counts[ri]; k++) {
      let nm; do { nm = `${pick(SHOP_KIND)} ${pick(SHOP_NAME)}`; } while (names.has(nm));
      names.add(nm);
      let ph; do { ph = pick(['0100', '0111', '0122', '0101']) + '555' + String(between(1000, 9999)); } while (phones.has(ph));
      phones.add(ph);
      const size = r() < 0.25 ? 'l' : r() < 0.55 ? 'm' : 's';
      const tier = size === 'l' && r() < 0.8 ? 'vip' : 'std';
      const z = r();
      const habit = z < 0.5 ? 'good' : z < 0.86 ? 'slow' : 'bad';
      const limitBase = size === 'l' ? between(40, 60) : size === 'm' ? between(20, 32) : between(10, 16);
      const limit = (habit === 'bad' ? Math.round(limitBase * 0.7) : limitBase) * 1000;
      const sh = {
        id: 's' + (shops.length + 1), code: 'C-' + (101 + shops.length), name: nm, owner: name2(), phone: ph,
        route: rt.id, address: `${rt.area}، بلوك ${between(2, 48)}`, tier, limit, terms: tier === 'vip' ? 30 : pick([15, 15, 30]),
        opening: 0, openingDate: '', size, habit, notes: '', created: iso(addDays(T, -between(120, 700))),
      };
      if (habit === 'bad') { sh.opening = Math.round((limit * (0.5 + r() * 0.3)) / 10) * 10; sh.openingDate = iso(addDays(T, -between(64, 88))); }
      else if (habit === 'slow' && r() < 0.45) { sh.opening = Math.round((limit * (0.15 + r() * 0.2)) / 10) * 10; sh.openingDate = iso(addDays(T, -between(51, 58))); }
      sim.set(sh.id, sh.opening);
      shops.push(sh); rt.stops.push(sh.id);
    }
  });
  const shopOf = new Map(shops.map((x) => [x.id, x]));

  const orders = []; const payments = []; let no = 24100; let payN = 0;
  const firstFuture = nextWorkDay(T);
  // `sim` follows the ledger: a cheque lowers it only once it has cleared, the same rule the credit check uses.
  // `chqPend` holds cheques in hand that have not cleared yet. The shop counts them as paid, so the cash it
  // still pays is based on owes() = balance minus those cheques.
  const chqPend = new Map();
  const owes = (sid) => sim.get(sid) - (chqPend.get(sid) || 0);
  const chqEvents = []; // the day each cheque cleared or bounced
  let bounced = false;
  const addPay = (shop, date, at, amount, method, rep, order, extra = {}) => {
    if (amount <= 0) return null;
    const p = { id: 'p' + (++payN), shop: shop.id, date, at, amount, method, rep: rep || '', order: order || '', ref: '', chq: null, note: '', ...extra };
    payments.push(p);
    if (method === 'cheque') {
      chqPend.set(shop.id, (chqPend.get(shop.id) || 0) + amount);
      if (p.chq.st !== 'pending') chqEvents.push({ date: p.chq.on, shop: shop.id, amount, clears: p.chq.st === 'cleared', done: false });
    } else sim.set(shop.id, sim.get(shop.id) - amount);
    return p;
  };
  // Cheques that cleared or bounced before `day` leave the pile in hand; cleared ones lower the balance.
  // They count from the day after, so a cheque that clears at noon never lets a morning order through.
  const applyCheques = (day) => {
    for (const e of chqEvents) {
      if (e.done || e.date >= day) continue;
      e.done = true;
      chqPend.set(e.shop, chqPend.get(e.shop) - e.amount);
      if (e.clears) sim.set(e.shop, sim.get(e.shop) - e.amount);
    }
  };
  const r10 = (n) => Math.floor(n / 10) * 10;
  const r50 = (n) => Math.floor(n / 50) * 50;
  const pendMap = new Map(); // shop id -> value of its orders not delivered yet
  const pendingGross = (sid) => pendMap.get(sid) || 0;

  // What happened to one delivered order. `rr` is a random source; `sh` the shop.
  function settle(o, sh, rr) {
    pendMap.set(o.shop, pendingGross(o.shop) - orderGross(o));
    const pk = (a) => a[Math.floor(rr() * a.length)];
    const bt = (a, b) => a + Math.floor(rr() * (b - a + 1));
    o.at = fromMin(Math.min(o.slot, 21 * 60));
    const z = rr();
    if (z < 0.035) { o.st = 'rejected'; o.why = pk(REJECT_REASONS); return; }
    if (z < 0.07) { o.st = 'closed'; o.why = 'المحل كان مقفول'; return; }
    if (z < 0.17) {
      const l = pk(o.lines); l.ret = Math.max(1, Math.min(l.qty - (l.qty > 1 ? 1 : 0), bt(1, Math.ceil(l.qty / 2))));
      l.reason = pk(RET_REASONS);
      if (l.ret >= l.qty && o.lines.length === 1) { l.ret = 0; l.reason = ''; }
    }
    o.st = o.lines.some((l) => l.ret > 0) ? 'partial' : 'delivered';
    o.rcv = rr() < 0.6 ? sh.owner : `${pk(FIRST)} ${pk(LAST)}`;
    const net = orderNet(o);
    sim.set(sh.id, sim.get(sh.id) + net);
    const bal = owes(sh.id);
    let pay = 0;
    if (sh.habit === 'good') pay = rr() < 0.85 ? bal : rr() < 0.5 ? Math.min(bal, r10(net * 0.5)) : 0;
    else if (sh.habit === 'slow') pay = rr() < 0.75 ? Math.max(0, bal - r50(net * (0.3 + rr() * 0.5))) : 0;
    else pay = rr() < 0.3 ? Math.min(bal, r50(net * (0.2 + rr() * 0.2))) : 0;
    const method = rr() < 0.1 ? 'transfer' : 'cash';
    if (pay > 0) addPay(sh, o.date, o.at, pay, method, method === 'cash' ? o.rep : '', o.id, method === 'transfer' ? { ref: 'TRX' + bt(100000, 999999) } : {});
  }

  const todays = []; // today's orders, settled at the end so the clock never changes the rest of the data
  for (let off = -HISTORY_DAYS; off <= daysBetween(T, firstFuture); off++) {
    const date = iso(addDays(T, off));
    applyCheques(date);
    if (!isWorkDay(date)) continue;
    const dow = toDate(date).getDay();
    for (const rt of routes) {
      if (!rt.days.includes(dow)) continue;
      const pOrder = off < 0 ? 0.6 : off === 0 ? 0.8 : 0.55;
      const dayOrders = [];
      let minute = STOP_START + between(0, 10);
      for (const sid of rt.stops) {
        const sh = shopOf.get(sid);
        if (r() >= pOrder) {
          // no order: a collection-only visit on past days
          if (off < 0 && owes(sid) > 0) {
            const bal = owes(sid); const at = fromMin(minute); minute += 10;
            if (sh.habit === 'good' && r() < 0.5) addPay(sh, date, at, bal, 'cash', rt.rep);
            else if (sh.habit === 'slow' && r() < 0.3) addPay(sh, date, at, Math.min(bal, Math.max(200, r50(bal * (0.3 + r() * 0.3)))), 'cash', rt.rep);
            else if (sh.habit === 'bad' && r() < 0.12) addPay(sh, date, at, Math.min(bal, Math.max(200, r50(bal * 0.1))), 'cash', rt.rep);
          }
          continue;
        }
        const nLines = sh.size === 'l' ? between(5, 8) : sh.size === 'm' ? between(3, 6) : between(2, 4);
        const used = new Set(); const lines = [];
        while (lines.length < nLines) {
          const it = pick(items); if (used.has(it.id)) continue; used.add(it.id);
          const cheap = it.price < 400;
          const q = sh.size === 'l' ? between(cheap ? 3 : 1, cheap ? 10 : 4) : sh.size === 'm' ? between(cheap ? 2 : 1, cheap ? 6 : 3) : between(1, cheap ? 4 : 2);
          lines.push({ item: it.id, qty: q, price: sh.tier === 'vip' ? it.price2 : it.price, ret: 0, reason: '' });
        }
        // the office stops supplying a shop that would go past its credit limit (a few get a manager's approval)
        let over = '';
        if (sim.get(sid) + pendingGross(sid) + sum(lines, (l) => l.qty * l.price) > sh.limit) {
          if (r() < 0.95) continue;
          over = pick(['المدير وافق، المحل هيسدد آخر الأسبوع', 'عميل قديم ومنتظم، موافقة استثنائية']);
        }
        const o = {
          id: 'o' + no, no: no++, shop: sid, route: rt.id, rep: rt.rep, date, lines, st: 'pending', at: '', rcv: '', why: '', note: '',
          created: off > 0 ? T : iso(addDays(date, -between(0, 1))), over,
        };
        o.slot = minute; minute += STOP_EVERY + between(-5, 6);
        orders.push(o); dayOrders.push(o); pendMap.set(sid, pendingGross(sid) + orderGross(o));
      }
      if (off < 0) for (const o of dayOrders) settle(o, shopOf.get(o.shop), r);
      else if (off === 0) todays.push(...dayOrders);
      if (off !== 0) for (const o of dayOrders) delete o.slot;
    }
    // office payments: transfers and post-dated cheques from bigger shops
    if (off < 0) {
      for (const sh of shops) {
        const bal = owes(sh.id);
        if (bal < 3000) continue;
        if (sh.size === 'l' && sh.habit !== 'bad' && r() < 0.05) {
          const amount = r50(bal * (0.5 + r() * 0.4));
          const due = bankDay(addDays(date, between(10, 30)));
          let st = 'pending'; let on = '';
          // The first cheque that fell due bounced (so the flow shows up in a ledger); the rest cleared on their day.
          if (due < T && !bounced) { bounced = true; st = 'bounced'; const nb = bankDay(addDays(due, 1)); on = nb < T ? nb : due; }
          else if (due < T) { st = 'cleared'; on = due; }
          addPay(sh, date, fromMin(between(11 * 60, 16 * 60)), amount, 'cheque', '', '', { chq: { no: String(between(100000, 999999)), bank: pick(BANKS), due, st, on } });
        } else if (sh.habit === 'slow' && r() < 0.03) {
          addPay(sh, date, fromMin(between(10 * 60, 17 * 60)), r50(bal * (0.3 + r() * 0.3)), 'transfer', '', '', { ref: 'TRX' + between(100000, 999999) });
        }
      }
    }
  }

  // End-of-day cash handovers for past days. Most match, a few are short or over.
  const closures = [];
  for (let off = -HISTORY_DAYS; off < 0; off++) {
    const date = iso(addDays(T, off));
    if (!isWorkDay(date)) continue;
    for (const rp of reps) {
      if (!routes.some((rt) => rt.rep === rp.id && rt.days.includes(toDate(date).getDay()))) continue;
      const expected = expectedCashIn(payments, rp.id, date);
      const z = r();
      const diff = z < 0.07 ? -between(1, 15) * 10 : z < 0.1 ? between(1, 4) * 5 : 0;
      const handed = Math.max(0, expected + diff);
      closures.push({ id: 'c' + (closures.length + 1), rep: rp.id, date, expected, handed, at: fromMin(between(17 * 60, 19 * 60)), note: diff < 0 ? 'عجز اتسجل على المندوب' : diff > 0 ? 'زيادة، اتسجلت في الخزنة' : '', moved: 0 });
    }
  }

  // Today: each route has got as far as the clock says (two stops are always left to try).
  // Each order draws from its own seed, so an order's outcome does not depend on the time of the visit.
  const nowM = minutesNow();
  for (const rt of routes) {
    const day = todays.filter((o) => o.route === rt.id);
    const doneN = nowM < STOP_START ? 0 : Math.max(0, Math.min(day.length - 2, Math.floor((nowM - STOP_START) / STOP_EVERY)));
    day.slice(0, doneN).forEach((o) => settle(o, shopOf.get(o.shop), rng(o.no * 7919 + 17)));
  }
  for (const o of todays) delete o.slot;

  return {
    seedDay: T,
    company: { name: 'سَنَد للتوزيع', address: 'مخزن 4، المنطقة الصناعية (عنوان وهمي)', phone: '0100 555 0000' },
    reps, routes, shops, items, orders, payments, closures, nextNo: no, ui: { tips: true },
  };
}

export function expectedCashIn(payments, repId, date) {
  return sum(payments.filter((p) => p.rep === repId && p.date === date && p.method === 'cash'), (p) => p.amount);
}

// ------------------------------------------------------------------ validation of stored data
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const str = (x, max = 400) => typeof x === 'string' && x.length <= max;
const int = (x, a, b) => Number.isSafeInteger(x) && x >= a && x <= b;
// Ids are short letters and digits, and never the name of a built-in object member, so no lookup keyed by an
// id can ever reach Object.prototype (tampered storage could otherwise plant an id like "constructor").
const PROTO_NAMES = new Set(['constructor', 'toString', 'toLocaleString', 'valueOf', 'hasOwnProperty', 'isPrototypeOf', 'propertyIsEnumerable', '__proto__', 'prototype', '__defineGetter__', '__defineSetter__', '__lookupGetter__', '__lookupSetter__']);
const idOk = (x) => typeof x === 'string' && /^[a-z0-9]{1,40}$/i.test(x) && !PROTO_NAMES.has(x);

export function validData(d) {
  if (d.seedDay !== today()) return false; // fresh sample data every day
  const c = d.company;
  if (!isObj(c) || !str(c.name, 40) || !c.name.trim() || !str(c.address, 90) || !str(c.phone, 20)) return false;
  if (!isObj(d.ui) || typeof d.ui.tips !== 'boolean') return false;
  if (!int(d.nextNo, 1, 1e9)) return false;
  if (![d.reps, d.routes, d.shops, d.items, d.orders, d.payments, d.closures].every(Array.isArray)) return false;
  if (!d.reps.length || d.reps.length > 30 || !d.routes.length || d.routes.length > 60 || d.shops.length > 3000 || !d.items.length || d.items.length > 500) return false;
  if (d.orders.length > 40000 || d.payments.length > 40000 || d.closures.length > 10000) return false;
  const repIds = new Set();
  for (const x of d.reps) {
    if (!isObj(x) || !idOk(x.id) || repIds.has(x.id)) return false;
    repIds.add(x.id);
    if (!str(x.name, 60) || !x.name || !str(x.phone, 16) || !str(x.plate, 20) || !str(x.vehicle, 40) || !/^#[0-9a-f]{6}$/i.test(x.color)) return false;
  }
  const routeIds = new Set(); const shopIds = new Set(); const itemIds = new Set();
  for (const s of d.shops) {
    if (!isObj(s) || !idOk(s.id) || shopIds.has(s.id)) return false;
    shopIds.add(s.id);
  }
  for (const x of d.routes) {
    if (!isObj(x) || !idOk(x.id) || routeIds.has(x.id)) return false;
    routeIds.add(x.id);
    if (!str(x.name, 40) || !x.name || !str(x.area, 60) || !repIds.has(x.rep)) return false;
    if (!Array.isArray(x.days) || !x.days.length || x.days.length > 6 || !x.days.every((n) => int(n, 0, 6) && n !== FRIDAY) || new Set(x.days).size !== x.days.length) return false;
    if (!Array.isArray(x.stops) || x.stops.length > 400 || !x.stops.every((s) => shopIds.has(s)) || new Set(x.stops).size !== x.stops.length) return false;
  }
  // a rep drives one route a day
  for (const rp of repIds) for (let dw = 0; dw < 7; dw++) if (d.routes.filter((x) => x.rep === rp && x.days.includes(dw)).length > 1) return false;
  const onRoute = new Map(); for (const x of d.routes) for (const s of x.stops) { if (onRoute.has(s)) return false; onRoute.set(s, x.id); }
  for (const s of d.shops) {
    if (!str(s.code, 20) || !str(s.name, 60) || !s.name || !str(s.owner, 60) || !str(s.phone, 16) || !str(s.address, 90) || !str(s.notes, 300)) return false;
    if (!routeIds.has(s.route) || onRoute.get(s.id) !== s.route) return false;
    if (!own(TIERS, s.tier) || !int(s.limit, 0, 5e6) || !int(s.terms, 0, 120) || !int(s.opening, 0, 5e6)) return false;
    if (s.opening > 0 ? !(validDate(s.openingDate) && s.openingDate <= d.seedDay) : s.openingDate !== '') return false;
    if (!validDate(s.created) || !['s', 'm', 'l'].includes(s.size) || !['good', 'slow', 'bad'].includes(s.habit)) return false;
  }
  for (const x of d.items) {
    if (!isObj(x) || !idOk(x.id) || itemIds.has(x.id)) return false;
    itemIds.add(x.id);
    if (!str(x.name, 80) || !x.name || !str(x.unit, 40) || !str(x.cat, 40) || !int(x.price, 1, 1e5) || !int(x.price2, 1, 1e5) || x.price2 > x.price) return false;
  }
  const orderIds = new Set(); const nos = new Set(); const shopDay = new Set();
  for (const o of d.orders) {
    if (!isObj(o) || !idOk(o.id) || orderIds.has(o.id) || !int(o.no, 1, 1e9) || nos.has(o.no) || o.no >= d.nextNo) return false;
    orderIds.add(o.id); nos.add(o.no);
    if (!shopIds.has(o.shop) || !routeIds.has(o.route) || !repIds.has(o.rep) || !validDate(o.date) || !validDate(o.created) || !own(STATUS, o.st)) return false;
    const key = o.shop + '|' + o.date;
    if (shopDay.has(key)) return false;
    shopDay.add(key);
    if (!str(o.rcv, 60) || !str(o.why, 120) || !str(o.note, 300) || !str(o.over, 200)) return false;
    if (o.st === 'pending' ? o.at !== '' : !validTime(o.at)) return false;
    if (isDone(o) && !o.rcv) return false;
    if (!Array.isArray(o.lines) || !o.lines.length || o.lines.length > 80) return false;
    const seen = new Set();
    for (const l of o.lines) {
      if (!isObj(l) || !itemIds.has(l.item) || seen.has(l.item) || !int(l.qty, 1, 5000) || !int(l.price, 1, 1e5) || !int(l.ret, 0, l.qty) || !str(l.reason, 60)) return false;
      seen.add(l.item);
      if (l.ret > 0 && (!isDone(o) || !l.reason)) return false;
      if (l.ret === 0 && l.reason !== '') return false;
    }
    if (o.st === 'partial' && !o.lines.some((l) => l.ret > 0)) return false;
    if (o.st === 'delivered' && o.lines.some((l) => l.ret > 0)) return false;
    if (isDone(o) && orderNet(o) <= 0) return false;
  }
  const payIds = new Set();
  for (const p of d.payments) {
    if (!isObj(p) || !idOk(p.id) || payIds.has(p.id)) return false;
    payIds.add(p.id);
    if (!shopIds.has(p.shop) || !validDate(p.date) || !validTime(p.at) || !int(p.amount, 1, 1e7) || !own(METHODS, p.method)) return false;
    if (p.rep !== '' && !repIds.has(p.rep)) return false;
    if (p.order !== '' && !orderIds.has(p.order)) return false;
    if (!str(p.ref, 40) || !str(p.note, 300)) return false;
    if (p.method === 'cheque') {
      const q = p.chq;
      if (!isObj(q) || !str(q.no, 20) || !q.no || !str(q.bank, 60) || !q.bank || !validDate(q.due) || !own(CHQ, q.st)) return false;
      if (q.st === 'pending' ? q.on !== '' : !(validDate(q.on) && q.on >= p.date)) return false;
    } else if (p.chq !== null) return false;
  }
  const closeKeys = new Set();
  for (const x of d.closures) {
    if (!isObj(x) || !idOk(x.id) || !repIds.has(x.rep) || !validDate(x.date) || !validTime(x.at)) return false;
    const key = x.rep + '|' + x.date;
    if (closeKeys.has(key)) return false;
    closeKeys.add(key);
    if (!int(x.expected, 0, 1e8) || !int(x.handed, 0, 1e8) || !str(x.note, 200) || !int(x.moved, 0, 1000)) return false;
  }
  return true;
}

// ------------------------------------------------------------------ compact storage
// Orders, payments and day closes are kept in storage as short rows instead of objects that repeat
// every key, which more than halves the stored size. unpack() rebuilds the objects. Anything malformed
// comes back in a shape the validator refuses, so a damaged copy is never half-loaded.
const packedRows = (x, fn) => (Array.isArray(x) ? x.map((a) => (Array.isArray(a) ? fn(a) : null)) : null);
export function pack(d) {
  return {
    ...d, __pk: 1,
    orders: d.orders.map((o) => [o.id === 'o' + o.no ? 0 : o.id, o.no, o.shop, o.route, o.rep, o.date, o.st, o.at, o.rcv, o.why, o.note, o.created === o.date ? 0 : o.created, o.over,
      o.lines.map((l) => (l.ret ? [l.item, l.qty, l.price, l.ret, l.reason] : [l.item, l.qty, l.price]))]),
    payments: d.payments.map((p) => [p.id, p.shop, p.date, p.at, p.amount, p.method, p.rep, p.order, p.ref, p.note, p.chq ? [p.chq.no, p.chq.bank, p.chq.due, p.chq.st, p.chq.on] : 0]),
    closures: d.closures.map((c) => [c.id, c.rep, c.date, c.expected, c.handed, c.at, c.note, c.moved]),
  };
}
export function unpack(x) {
  if (!x || typeof x !== 'object' || Array.isArray(x) || x.__pk !== 1) return null;
  const { __pk, ...d } = x;
  d.orders = packedRows(x.orders, (a) => ({
    id: a[0] === 0 ? 'o' + a[1] : a[0], no: a[1], shop: a[2], route: a[3], rep: a[4], date: a[5], st: a[6], at: a[7], rcv: a[8], why: a[9], note: a[10],
    created: a[11] === 0 ? a[5] : a[11], over: a[12],
    lines: packedRows(a[13], (l) => ({ item: l[0], qty: l[1], price: l[2], ret: l.length > 3 ? l[3] : 0, reason: l.length > 3 ? l[4] : '' })),
  }));
  d.payments = packedRows(x.payments, (a) => ({
    id: a[0], shop: a[1], date: a[2], at: a[3], amount: a[4], method: a[5], rep: a[6], order: a[7], ref: a[8], note: a[9],
    chq: Array.isArray(a[10]) ? { no: a[10][0], bank: a[10][1], due: a[10][2], st: a[10][3], on: a[10][4] } : a[10] === 0 ? null : undefined,
  }));
  d.closures = packedRows(x.closures, (a) => ({ id: a[0], rep: a[1], date: a[2], expected: a[3], handed: a[4], at: a[5], note: a[6], moved: a[7] }));
  return d;
}

// ------------------------------------------------------------------ derived views of the data
// Every number on screen comes from these functions, so the ledger, the balance and the aging always agree.
export function makeModel(getDb) {
  const db = getDb;
  // Orders and payments grouped by shop, rebuilt whenever the data changes (new revision, a row added
  // or removed, or a new copy loaded). Rows are kept by reference, so a status change shows at once.
  let cache = null;
  function index() {
    const d = db();
    if (cache && cache.d === d && cache.rev === d.__rev && cache.o === d.orders && cache.p === d.payments && cache.on === d.orders.length && cache.pn === d.payments.length) return cache;
    const byShopO = new Map(); const byShopP = new Map();
    for (const o of d.orders) { const a = byShopO.get(o.shop); if (a) a.push(o); else byShopO.set(o.shop, [o]); }
    for (const p of d.payments) { const a = byShopP.get(p.shop); if (a) a.push(p); else byShopP.set(p.shop, [p]); }
    cache = { d, rev: d.__rev, o: d.orders, p: d.payments, on: d.orders.length, pn: d.payments.length, byShopO, byShopP };
    return cache;
  }
  // Shops are looked up by id on every row of every list, so keep a map (rebuilt when the list changes).
  let shopIdx = null;
  const shopById = (id) => {
    const a = db().shops;
    if (!shopIdx || shopIdx.a !== a || shopIdx.n !== a.length) shopIdx = { a, n: a.length, m: new Map(a.map((x) => [x.id, x])) };
    return shopIdx.m.get(id) || null;
  };
  const itemById = (id) => db().items.find((x) => x.id === id) || null;
  const repById = (id) => db().reps.find((x) => x.id === id) || null;
  const routeById = (id) => db().routes.find((x) => x.id === id) || null;
  const ordersOf = (sid) => index().byShopO.get(sid) || [];
  const paymentsOf = (sid) => index().byShopP.get(sid) || [];

  // Ledger rows, oldest first, with a running balance (positive = the shop owes us).
  // Cheques: a cleared cheque is a credit on the day it cleared. A cheque still waiting or bounced
  // shows as a note row with no amount, so the running balance never counts money that is not in.
  function ledger(sid) {
    const sh = shopById(sid);
    if (!sh) return [];
    const rows = [];
    if (sh.opening > 0) rows.push({ date: sh.openingDate, at: '00:00', k: 0, kind: 'open', debit: sh.opening, credit: 0, ref: null });
    for (const o of ordersOf(sid)) {
      if (!isDone(o)) continue;
      rows.push({ date: o.date, at: o.at, k: 1, kind: 'inv', debit: orderGross(o), credit: 0, ref: o });
      const ret = orderRet(o);
      if (ret > 0) rows.push({ date: o.date, at: o.at, k: 2, kind: 'ret', debit: 0, credit: ret, ref: o });
    }
    for (const p of paymentsOf(sid)) {
      if (!isCheque(p)) rows.push({ date: p.date, at: p.at, k: 3, kind: 'pay', debit: 0, credit: p.amount, ref: p });
      else if (p.chq.st === 'cleared') rows.push({ date: p.chq.on, at: p.chq.on === p.date ? p.at : '12:00', k: 3, kind: 'chq', debit: 0, credit: p.amount, ref: p });
      else rows.push({ date: p.date, at: p.at, k: 3, kind: p.chq.st === 'pending' ? 'chqWait' : 'chqBad', debit: 0, credit: 0, ref: p });
    }
    rows.sort((a, b) => a.date.localeCompare(b.date) || a.at.localeCompare(b.at) || a.k - b.k);
    let run = 0;
    for (const x of rows) { run += x.debit - x.credit; x.balance = run; }
    return rows;
  }

  // Balance worked out separately from the ledger rows (used as a cross-check in tests).
  function balance(sid) {
    const sh = shopById(sid);
    if (!sh) return 0;
    const inv = sum(ordersOf(sid).filter(isDone), orderNet);
    const paid = sum(paymentsOf(sid).filter(paidNow), (p) => p.amount);
    return sh.opening + inv - paid;
  }
  // Cheques received from the shop that have not cleared yet. They are part of the balance until they clear.
  const pendingChequesOf = (sid) => paymentsOf(sid).filter(chqPending);
  const pendingCheques = (sid) => sum(pendingChequesOf(sid), (p) => p.amount);

  // Aging: payments settle the oldest debts first (FIFO). Each open debt is aged from its own date.
  function aging(sid, at = today()) {
    const sh = shopById(sid);
    const out = { b0: 0, b1: 0, b2: 0, b3: 0, total: 0, overdue: 0, oldest: 0, credit: 0 };
    if (!sh) return out;
    const debts = [];
    if (sh.opening > 0) debts.push({ date: sh.openingDate, amt: sh.opening });
    for (const o of ordersOf(sid)) if (isDone(o)) debts.push({ date: o.date, amt: orderNet(o) });
    debts.sort((a, b) => a.date.localeCompare(b.date));
    let credit = sum(paymentsOf(sid).filter(paidNow), (p) => p.amount);
    for (const dbt of debts) {
      const used = Math.min(credit, dbt.amt);
      credit -= used;
      const open = dbt.amt - used;
      if (open <= 0) continue;
      const age = Math.max(0, daysBetween(dbt.date, at));
      const b = BUCKETS.findIndex((x) => age <= x.max);
      out['b' + b] += open;
      out.total += open;
      if (age > sh.terms) out.overdue += open;
      if (age > out.oldest) out.oldest = age;
    }
    out.credit = credit; // money paid beyond what is owed
    return out;
  }

  const pendingOf = (sid, exceptId) => ordersOf(sid).filter((o) => o.st === 'pending' && o.id !== exceptId);
  // Credit check for a new or edited order. Uncleared cheques do not lower the exposure.
  function creditCheck(sid, amount, exceptId) {
    const sh = shopById(sid);
    const bal = balance(sid);
    const pend = sum(pendingOf(sid, exceptId), orderGross);
    const chq = pendingCheques(sid);
    const exposure = bal + pend + amount;
    return { limit: sh ? sh.limit : 0, bal, pend, chq, amount, exposure, over: sh ? exposure > sh.limit : true, room: sh ? sh.limit - bal - pend : 0 };
  }

  const routeOf = (repId, date) => db().routes.find((x) => x.rep === repId && x.days.includes(toDate(date).getDay())) || null;
  const ordersFor = (repId, date) => db().orders.filter((o) => o.rep === repId && o.date === date);
  const closureOf = (repId, date) => db().closures.find((x) => x.rep === repId && x.date === date) || null;
  const cashIn = (repId, date) => expectedCashIn(db().payments, repId, date);
  const repPayments = (repId, date) => db().payments.filter((p) => p.rep === repId && p.date === date);

  // Stops of a rep on a date: orders in route order, plus shops on the route that still owe money
  // not covered by a cheque (collection visits).
  function stopsFor(repId, date) {
    const rt = routeOf(repId, date);
    const os = ordersFor(repId, date);
    const pos = (sid) => { const i = rt ? rt.stops.indexOf(sid) : -1; return i < 0 ? 9999 : i; };
    const out = os.map((o) => ({ shop: o.shop, order: o, pos: pos(o.shop) }));
    if (rt) for (const sid of rt.stops) if (!os.some((o) => o.shop === sid) && balance(sid) - pendingCheques(sid) > 0) out.push({ shop: sid, order: null, pos: pos(sid) });
    out.sort((a, b) => a.pos - b.pos || (a.order ? a.order.no : 0) - (b.order ? b.order.no : 0));
    return { route: rt, stops: out };
  }

  return { shopById, itemById, repById, routeById, ordersOf, paymentsOf, ledger, balance, pendingCheques, pendingChequesOf, aging, creditCheck, pendingOf, routeOf, ordersFor, closureOf, cashIn, repPayments, stopsFor };
}
