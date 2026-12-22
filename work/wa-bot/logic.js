import { norm, iso, day, t12, dlong } from '../_kit/kit.js';
// Rule-based understanding of Egyptian Arabic: service, day, time, and what the customer wants.
const has = (t, list) => list.some((k) => { k = norm(k); return k && (k.length < 4 ? (' ' + t.replace(/[؟?!.,،]/g, ' ') + ' ').includes(' ' + k + ' ') : t.includes(k)); });
const WD = ['احد', 'اتنين', 'تلات', 'اربع', 'خميس', 'جمعه', 'سبت'], WD2 = ['الاحد', 'الاثنين', 'الثلاثاء', 'الاربعاء', 'الخميس', 'الجمعه', 'السبت'];
export function findDay(text, now = new Date()) {
  const t = norm(text);
  if (/بعد بكر[هاة]/.test(t)) return iso(day(2, now)); if (/بكر[هاة]/.test(t)) return iso(day(1, now)); if (/النهارد[هاة]|انهارد[هاة]|اليوم/.test(t)) return iso(day(0, now));
  for (let i = 0; i < 7; i++) if (new RegExp('(^|\\s)(ال|يوم )?' + WD[i] + '(\\s|$)').test(t) || t.includes(WD2[i])) { let k = (i - now.getDay() + 7) % 7; return iso(day(k || 7, now)); }
  return null;
}
const HW = { واحده: 1, اتنين: 2, تلاته: 3, اربعه: 4, خمسه: 5, سته: 6, سبعه: 7, تمانيه: 8, تسعه: 9, عشره: 10, حداشر: 11, اتناشر: 12 };
export function findTime(text) {
  const t = norm(text); let hr, mi = 0;
  let m = t.match(/(\d{1,2}):(\d{2})/) || t.match(/(?:الساعه|ساعه|علي)\s*(\d{1,2})(?!\d)/) || t.match(/(?:^|\s)(\d{1,2})\s*(?:م|ص|العصر|بالليل|الصبح|الظهر|مساء|صباحا|ونص|وربع)(?=\s|$)/) || t.match(/^(\d{1,2})$/);
  if (m) { hr = +m[1]; mi = +(m[2] || 0); }
  else { const w = Object.keys(HW).find((k) => new RegExp('(الساعه|ساعه|علي)\\s*' + k).test(t)); if (!w) return null; hr = HW[w]; }
  if (/ونص/.test(t)) mi = 30; if (/وربع/.test(t)) mi = 15;
  if (hr > 23 || mi > 59) return null;
  const am = /(^|\s)(ص|الصبح|صباحا)(\s|$)/.test(t); if (hr < 12 && !am && hr < 10) hr += 12; if (hr < 12 && /(^|\s)(م|بالليل|مساء)(\s|$)/.test(t)) hr += 12; if (hr === 12 && am) hr = 0;
  return `${String(hr).padStart(2, '0')}:${String(mi).padStart(2, '0')}`;
}
export const findService = (text, services) => { const t = norm(text); return services.find((x) => has(t, [x.name, ...x.keys])) || null; };
export function intent(text, rules) {
  const t = norm(text);
  if (has(t, ['الغي', 'إلغاء', 'الغاء', 'كنسل', 'مش هاجي', 'مش هقدر'])) return 'cancel';
  if (has(t, ['موظف', 'حد يكلمني', 'مشكلة', 'شكوى', 'زعلانة', 'المديرة', 'اكلم حد'])) return 'human';
  if (has(t, ['احجز', 'حجز', 'ميعاد', 'معاد', 'موعد', 'فاضيين', 'فاضي'])) return 'book';
  const r = rules.find((x) => x.on && has(t, x.keys)); return r ? 'rule:' + r.id : null;
}
const mins = (hm) => { const [a, b] = hm.split(':').map(Number); return a * 60 + b; }; const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
/** free start times for a service on a date: one booking at a time per chair, inside working hours */
export function slots(date, dur, d, now = new Date()) {
  const wd = new Date(date + 'T12:00').getDay(); if (wd === d.hours.off) return [];
  const out = [], from = mins(d.hours.from), to = mins(d.hours.to), cur = date === iso(now) ? now.getHours() * 60 + now.getMinutes() + 30 : -1;
  for (let m = from; m + dur <= to; m += 30) {
    if (m < cur) continue;
    const busy = d.bookings.filter((b) => b.date === date && b.st !== 'cancel' && mins(b.time) < m + dur && m < mins(b.time) + b.dur).length;
    if (busy < d.chairs) out.push(hm(m));
  } return out;
}
/** One customer message in, bot messages out. `chat.flow` holds the unfinished booking. */
export function reply(text, chat, d, { closed = false, now = new Date() } = {}) {
  const out = [], say = (t, opts) => out.push({ t, opts }); let f = chat.flow;
  const it = intent(text, d.rules), sv = findService(text, d.services), dy = findDay(text, now), tm = findTime(text);
  if (it === 'human') { chat.status = 'human'; chat.flow = null; say(closed ? 'حاضر، وصلت رسالتك لنورا مديرة الصالون. إحنا قافلين دلوقتي، وهتكلمك أول ما نفتح الساعة ' + t12(d.hours.from) + '.' : 'حاضر، حوّلتك لنورا مديرة الصالون وهتكمل معاكي هنا حالاً.'); return out; }
  if (it === 'cancel') {
    if (f) { chat.flow = null; say('تمام، وقفت الحجز. لو احتجتي حاجة تانية ابعتيلي.'); return out; }
    const b = d.bookings.filter((x) => x.chat === chat.id && x.st === 'ok' && x.date >= iso(now)).pop();
    if (b) { b.st = 'cancel'; say(`اتلغى حجز ${b.service} يوم ${dlong(b.date + 'T12:00')} الساعة ${t12(b.time)}. الميعاد رجع متاح لغيرك.`, ['احجز ميعاد تاني']); } else say('مش لاقية حجز باسمك على الرقم ده. تحبي أحوّلك لموظف؟', ['عايزة موظف', 'احجز ميعاد']);
    return out;
  }
  if (f || it === 'book' || (sv && (dy || tm))) {
    f = chat.flow = f || { step: 'service' }; let warned = false;
    if (sv) f.sid = sv.id; if (dy && f.date !== dy) { f.date = dy; if (!tm) f.time = null; } if (tm) f.time = tm;
    if (f.step === 'name' && !sv && !dy && !tm && !it) { const nm = text.trim().replace(/^(انا|أنا|اسمي|إسمي)\s+/, '').slice(0, 40); if (/\p{L}{2,}/u.test(nm)) f.name = nm; }
    if (f.step === 'confirm') {
      if (has(norm(text), ['تمام', 'اكدي', 'أكدي', 'ايوه', 'اه', 'موافقة', 'اوك', 'ok', 'تأكيد'])) {
        const s = d.services.find((x) => x.id === f.sid);
        if (!slots(f.date, s.dur, d, now).includes(f.time)) { f.time = null; say('الميعاد ده اتحجز حالاً.'); }
        else { d.bookings.push({ id: 'b' + (++d.seq), chat: chat.id, name: f.name, service: s.name, sid: s.id, dur: s.dur, price: s.price, date: f.date, time: f.time, st: 'ok', by: 'bot' }); chat.name = f.name; chat.flow = null; say(`اتأكد الحجز يا ${f.name.split(' ')[0]}.\n${s.name}، ${dlong(f.date + 'T12:00')} الساعة ${t12(f.time)}\nالسعر ${s.price} ج.م\nهفكرك قبلها بيوم. لو حصل ظرف ابعتي «إلغاء».`); return out; }
      } else if (!sv && !dy && !tm) { say('تحبي أأكد الميعاد؟', ['أكدي', 'غيري الميعاد', 'إلغاء']); if (/غير/.test(norm(text))) { out.pop(); f.date = f.time = null; } else return out; }
    }
    const s = d.services.find((x) => x.id === f.sid);
    if (!s) { f.step = 'service'; say('أكيد، تحبي تحجزي إيه؟', d.services.map((x) => x.name)); return out; }
    if (f.date) { const free = slots(f.date, s.dur, d, now); if (!free.length) { const off = new Date(f.date + 'T12:00').getDay() === d.hours.off; say(off ? 'يوم الجمعة إجازة.' : `${dlong(f.date + 'T12:00')} مفيش فيه مواعيد فاضية لـ${s.name}.`); f.date = null; } else if (f.time && !free.includes(f.time)) { const near = [...free].sort((a, b) => Math.abs(mins(a) - mins(f.time)) - Math.abs(mins(b) - mins(f.time))).slice(0, 4).sort(); say(`الساعة ${t12(f.time)} مش متاحة. أقرب مواعيد فاضية:`, near.map(t12)); f.time = null; f.step = 'time'; warned = true; } }
    if (warned) return out;
    if (!f.date) { f.step = 'date'; f.time = null; const ds = []; for (let i = 0; ds.length < 4 && i < 12; i++) { const x = iso(day(i, now)); if (slots(x, s.dur, d, now).length) ds.push(i === 0 ? 'النهارده' : i === 1 ? 'بكرة' : 'يوم ' + dlong(x + 'T12:00').split(' ')[0]); } say(`${s.name} بـ${s.price} ج.م وبتاخد حوالي ${s.dur} دقيقة. تحبي يوم إيه؟`, [...new Set(ds)]); return out; }
    if (!f.time) { f.step = 'time'; const fr = slots(f.date, s.dur, d, now); const pick = fr.length > 5 ? [0, 1, 2, 3, 4].map((i) => fr[Math.floor(i * (fr.length - 1) / 4)]) : fr; say(`المواعيد الفاضية ${dlong(f.date + 'T12:00')}:`, [...new Set(pick)].map(t12)); return out; }
    if (!f.name && chat.known) f.name = chat.name;
    if (!f.name) { f.step = 'name'; say(`الساعة ${t12(f.time)} فاضية. الحجز باسم مين؟`); return out; }
    f.step = 'confirm'; say(`أراجع معاكي:\n${s.name}\n${dlong(f.date + 'T12:00')}، الساعة ${t12(f.time)}\nباسم ${f.name}\nأأكد؟`, ['أكدي', 'غيري الميعاد', 'إلغاء']); return out;
  }
  if (sv) { say(`${sv.name}: ${sv.price} ج.م، وبتاخد حوالي ${sv.dur} دقيقة.`, ['احجز ' + sv.name, 'باقي الأسعار']); chat.miss = 0; return out; }
  if (it?.startsWith('rule:')) { const r = d.rules.find((x) => x.id === it.slice(5)); r.hits = (r.hits || 0) + 1; chat.miss = 0; say(r.id === 'price' ? r.reply + '\n' + d.services.map((x) => `${x.name}: ${x.price} ج.م`).join('\n') : r.reply + (r.id === 'hi' && closed ? `\nإحنا قافلين دلوقتي وبنفتح ${t12(d.hours.from)}، بس أقدر أحجزلك حالاً.` : ''), r.id === 'thanks' ? null : ['احجز ميعاد', 'الأسعار', 'العنوان', 'عايزة موظف'].filter((x) => !(r.id === 'price' && x === 'الأسعار') && !(r.id === 'place' && x === 'العنوان'))); return out; }
  chat.miss = (chat.miss || 0) + 1;
  if (chat.miss >= 2) { chat.miss = 0; chat.status = 'human'; say('مش عايزة أرد عليكي غلط، فحوّلت سؤالك لنورا وهترد عليكي هنا.'); } else say('مش متأكدة إني فهمت. ممكن تختاري من دول أو تكتبيها بطريقة تانية؟', ['احجز ميعاد', 'الأسعار', 'العنوان', 'عايزة موظف']);
  return out;
}
export function seed() {
  const wk = (n) => { let x = day(n); if (x.getDay() === 5) x = day(n + 1); return iso(x); };
  return { v: 3, seq: 20, chairs: 2, hours: { from: '11:00', to: '21:00', off: 5 }, closed: true, tab: 'inbox', cur: 'me',
    services: [{ id: 'cut', name: 'قص وتصفيف', keys: ['قص', 'سشوار', 'استشوار'], price: 250, dur: 60 }, { id: 'color', name: 'صبغة شعر', keys: ['صبغه', 'صبغة', 'لون', 'هاي لايت'], price: 900, dur: 120 }, { id: 'nails', name: 'مانيكير وباديكير', keys: ['مانيكير', 'باديكير', 'ضوافر', 'اظافر'], price: 300, dur: 60 }, { id: 'facial', name: 'تنضيف بشرة', keys: ['بشره', 'بشرة', 'ماسك'], price: 400, dur: 60 }],
    rules: [{ id: 'hi', name: 'الترحيب', keys: ['سلام عليكم', 'السلام', 'صباح', 'مساء', 'اهلا', 'هاي', 'ازيك', 'الو', 'مرحبا'], reply: 'أهلاً بيكي في صالون لمسة. أنا المساعد الآلي، أقدر أقولك الأسعار وأحجزلك ميعاد.', on: true, hits: 41 }, { id: 'price', name: 'الأسعار', keys: ['بكام', 'سعر', 'اسعار', 'الأسعار', 'كام'], reply: 'أسعارنا:', on: true, hits: 63 }, { id: 'place', name: 'العنوان', keys: ['فين', 'عنوان', 'العنوان', 'مكان', 'لوكيشن', 'اوصل'], reply: 'إحنا في شارع المثال الرئيسي، الدور الأول، فوق الصيدلية.', on: true, hits: 28 }, { id: 'hours', name: 'ساعات الشغل', keys: ['بتفتحوا', 'بتقفلوا', 'مواعيد العمل', 'شغالين', 'فاتحين', 'امتى'], reply: 'بنفتح كل يوم من 11:00 ص لـ 9:00 م، والجمعة إجازة.', on: true, hits: 19 }, { id: 'pay', name: 'طرق الدفع', keys: ['فيزا', 'فودافون كاش', 'انستاباي', 'الدفع', 'كاش'], reply: 'بنقبل كاش وفيزا وإنستاباي.', on: true, hits: 9 }, { id: 'thanks', name: 'الشكر', keys: ['شكرا', 'ميرسي', 'تسلمي', 'متشكره'], reply: 'العفو، تحت أمرك.', on: true, hits: 22 }],
    bookings: [{ id: 'b1', name: 'سارة ع.', service: 'صبغة شعر', dur: 120, price: 900, date: wk(1), time: '13:00', st: 'ok', by: 'bot', chat: 'c2' }, { id: 'b2', name: 'منى ك.', service: 'قص وتصفيف', dur: 60, price: 250, date: wk(1), time: '13:30', st: 'ok', by: 'staff' }, { id: 'b3', name: 'هبة س.', service: 'تنضيف بشرة', dur: 60, price: 400, date: wk(1), time: '18:00', st: 'ok', by: 'bot' }, { id: 'b4', name: 'دينا م.', service: 'مانيكير وباديكير', dur: 60, price: 300, date: wk(2), time: '12:00', st: 'ok', by: 'bot' }],
    chats: [{ id: 'me', name: 'زبونة جديدة', phone: '010 0000 0001', status: 'bot', msgs: [], flow: null }, { id: 'c1', name: 'رانيا ف.', phone: '010 0000 0002', status: 'human', unread: true, msgs: [{ w: 'c', t: 'عملت صبغة عندكم من أسبوع واللون بهت', at: '10:42 م' }, { w: 'b', t: 'مش عايزة أرد عليكي غلط، فحوّلت سؤالك لنورا وهترد عليكي هنا.', at: '10:42 م' }] }, { id: 'c2', name: 'سارة ع.', phone: '010 0000 0003', status: 'bot', known: true, msgs: [{ w: 'c', t: 'عايزة احجز صبغة بكرة الساعة 1', at: '11:15 م' }, { w: 'b', t: 'اتأكد الحجز يا سارة. صبغة شعر الساعة 1:00 م، السعر 900 ج.م', at: '11:16 م' }, { w: 'c', t: 'شكرا', at: '11:16 م' }, { w: 'b', t: 'العفو، تحت أمرك.', at: '11:16 م' }] }] };
}
