import { h, ic, store, mount, toast, modal, field, btn, seg, badge, demoBar, duoTabs, pl, egp, num, t12, dlong, iso, day, ltr } from '../_kit/kit.js';
import { seed, reply, slots } from './logic.js';
const st = store('wa-bot', seed); let view = 'a', typing = false, draft = '', staff = '', filt = 'all';
const now = () => t12(st.d.closed ? '23:47' : '16:05'); const chat = (id) => st.d.chats.find((c) => c.id === id);
let go; const up = () => { st.save(); go(); };
const HINTS = ['السلام عليكم', 'الصبغة بكام؟', 'عايزة احجز قص بكرة الساعة 5', 'انتو فين؟', 'عندي مشكلة وعايزة حد يكلمني'];
function send(text) {
  text = text.trim(); if (!text || typing) return; const c = chat('me'), d = st.d; draft = ''; c.msgs.forEach((m) => delete m.opts);
  c.msgs.push({ w: 'c', t: text.slice(0, 400), at: now() });
  if (c.status === 'human') { c.unread = true; up(); return; }
  typing = true; up();
  setTimeout(() => { typing = false; const before = d.bookings.length; if (st.d !== d) return go(); reply(text, c, d, { closed: d.closed }).forEach((m) => c.msgs.push({ w: 'b', t: m.t, opts: m.opts, at: now() })); if (d.bookings.length > before) toast('حجز جديد نزل في جدول الصالون'); if (c.status === 'human') { c.unread = true; toast('المحادثة اتحولت لموظف'); } up(); }, 650);
}
const bubble = (m, last) => [h('div.msg', { class: m.w }, m.w === 's' ? h('small.who', 'نورا') : null, h('p', m.t), h('time', m.at, m.w === 'c' ? ic('checks') : null)), last && m.opts?.length ? h('div.opts', m.opts.map((o) => h('button', { type: 'button', onclick: () => send(o) }, o))) : null];
function phone() {
  const c = chat('me'), d = st.d;
  return h('div.phone', h('div.scr',
    h('header.wa-h', h('span.ava', ic('bot')), h('div.grow', h('b', 'صالون لمسة'), h('small', typing ? 'بيكتب…' : c.status === 'human' ? 'نورا معاكي' : 'رد آلي، متاح دايماً')), h('button.icb', { type: 'button', 'aria-label': 'ابدأ محادثة جديدة', title: 'ابدأ من الأول', onclick: () => { Object.assign(c, { msgs: [], flow: null, status: 'bot', miss: 0, known: false, name: 'زبونة جديدة', unread: false }); up(); } }, ic('reset'))),
    h('div.body.wa-b', { 'data-scroll': 'wa', 'data-stick': '', tabindex: '0', role: 'log', 'aria-label': 'المحادثة' },
      h('p.sys', d.closed ? `الساعة دلوقتي ${now()} والصالون قافل` : `الساعة دلوقتي ${now()} والصالون فاتح`),
      c.msgs.length ? c.msgs.map((m, i) => bubble(m, i === c.msgs.length - 1)) : h('div.start', h('b', 'جرّب تكلم البوت كأنك زبونة'), h('p', 'اكتب أي حاجة بالعامية، أو ابدأ بواحدة من دول:'), h('div.opts', HINTS.map((x) => h('button', { type: 'button', onclick: () => send(x) }, x)))),
      typing ? h('div.msg.b.dots', { 'aria-hidden': 'true' }, h('i'), h('i'), h('i')) : null),
    h('form.wa-f', { onsubmit: (e) => { e.preventDefault(); send(draft); } }, h('input', { value: draft, 'data-k': 'msg', 'aria-label': 'اكتب رسالة', placeholder: 'اكتب رسالة', maxlength: 400, autocomplete: 'off', enterkeyhint: 'send', oninput: (e) => { draft = e.target.value; } }), h('button', { type: 'submit', 'aria-label': 'ابعت' }, ic('send')))));
}
function inbox() {
  const d = st.d, list = d.chats.filter((c) => c.msgs.length && (filt === 'all' || c.status === filt)), c = chat(d.cur) && chat(d.cur).msgs.length && list.includes(chat(d.cur)) ? chat(d.cur) : list[0];
  if (c?.unread && d.cur === c.id && view === 'b') c.unread = false;
  return h('div.inbox', h('div.stack', seg('حالة المحادثات', [['all', 'الكل'], ['human', 'محتاجة موظف', d.chats.filter((x) => x.status === 'human').length], ['bot', 'مع البوت']], filt, (v) => { filt = v; go(); }, 'fl'),
    h('ul.list', list.length ? list.map((x) => h('li', h('button', { type: 'button', 'aria-pressed': String(x === c), 'data-k': 'c' + x.id, onclick: () => { d.cur = x.id; x.unread = false; up(); } }, h('span.grow', h('b', x.name), h('small', x.msgs.at(-1).t.split('\n')[0])), x.unread ? h('span.dot', h('span.vh', 'رسالة جديدة')) : null, badge(x.status === 'human' ? 'موظف' : 'البوت', x.status === 'human' ? 'warn' : 'ok')))) : h('li.empty', 'مفيش محادثات هنا. ابعت رسالة من الموبايل.'))),
  c ? h('div.thread', h('div.row.between', h('div', h('b', c.name), ' ', ltr(c.phone, 'mut sm')), c.status === 'human' ? btn('رجّعها للبوت', () => { c.status = 'bot'; toast('البوت هيكمل مع ' + c.name); up(); }, { i: 'bot', k: 'tobot' }) : btn('امسكها أنا', () => { c.status = 'human'; c.flow = null; up(); }, { i: 'user', k: 'tome' })),
    h('div.tmsgs', { 'data-scroll': 'th' + c.id, 'data-stick': '', tabindex: '0', role: 'log', 'aria-label': 'رسائل ' + c.name }, c.msgs.map((m) => bubble(m, false))),
    c.status === 'human' ? h('form.row.nw', { onsubmit: (e) => { e.preventDefault(); if (!staff.trim()) return; c.msgs.push({ w: 's', t: staff.trim(), at: now() }); staff = ''; up(); } }, h('input', { value: staff, 'data-k': 'staff', 'aria-label': 'رد الموظف', placeholder: 'اكتب ردك…', maxlength: 400, oninput: (e) => { staff = e.target.value; } }), h('button.btn.p', { type: 'submit' }, 'ابعت')) : h('p.mut.sm', 'البوت ماسك المحادثة. اضغط «امسكها أنا» لو عايز ترد بنفسك.')) : null);
}
function books() {
  const d = st.d, B = d.bookings.filter((b) => b.st === 'ok').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)), ds = [...new Set(B.map((b) => b.date))];
  return h('div.stack', h('p.mut.sm', `الصالون فيه ${pl(d.chairs, ['كرسي', 'كرسيين', 'كراسي'])}، والبوت مش بيعرض ميعاد مشغول.`), ds.length ? ds.map((x) => h('section', h('h3', dlong(x + 'T12:00')), h('ul.bk', B.filter((b) => b.date === x).map((b) => h('li', h('b.n', t12(b.time)), h('span.grow', b.name, h('small.mut', b.service + '، ' + b.dur + ' دقيقة')), h('span.n.hide-m', egp(b.price)), badge(b.by === 'bot' ? 'من البوت' : 'من الصالون', b.by === 'bot' ? 'ok' : ''), h('button.icb', { type: 'button', 'aria-label': 'الغي حجز ' + b.name, onclick: () => { b.st = 'cancel'; toast('اتلغى والميعاد رجع متاح'); up(); } }, ic('trash'))))))) : h('p.empty', 'مفيش حجوزات. جرّب تحجز من الموبايل.'));
}
function ruleDlg(r) {
  const isNew = !r; r = r || { id: 'r' + Date.now(), name: '', keys: [], reply: '', on: true, hits: 0 };
  modal(isNew ? 'رد جديد' : 'تعديل رد: ' + r.name, (close) => { const a = h('input', { value: r.name, maxlength: 40, required: true }), k = h('input', { value: r.keys.join('، '), maxlength: 200, required: true }), t = h('textarea', { value: r.reply, maxlength: 500, required: true });
    return h('form.stack', { onsubmit: (e) => { e.preventDefault(); const keys = k.value.split(/[،,]/).map((x) => x.trim()).filter(Boolean); if (!a.value.trim() || !keys.length || !t.value.trim()) return toast('كمّل الاسم والكلمات والرد', true); Object.assign(r, { name: a.value.trim(), keys, reply: t.value.trim() }); if (isNew) st.d.rules.push(r); toast('الرد اتحفظ. جرّبه من الموبايل'); close(); up(); } }, field('اسم الرد', a), field('الكلمات اللي بتشغّله', k, 'افصل بينهم بفاصلة، مثلاً: توصيل، ديلفري'), field('نص الرد', t), h('button.btn.p', { type: 'submit' }, 'احفظ')); });
}
const rules = () => h('div.stack', h('div.row.between', h('p.mut.sm.grow', 'عدّل أي رد هنا وجربه فوراً في الموبايل.'), btn('رد جديد', () => ruleDlg(), { i: 'plus', c: 'p', k: 'newrule' })), h('ul.rules', st.d.rules.map((r) => h('li', { class: r.on ? '' : 'off' }, h('label.chk', h('input', { type: 'checkbox', checked: r.on, 'data-k': 'on' + r.id, onchange: () => { r.on = !r.on; up(); } }), h('b', r.name)), h('p', r.reply), h('div.row.between', h('span.keys', r.keys.slice(0, 5).map((k) => h('span', k))), h('div.row', h('small.mut', 'اتستخدم ' + pl(r.hits || 0, ['مرة', 'مرتين', 'مرات'], true)), btn('عدّل', () => ruleDlg(r), { i: 'edit', c: 'g', k: 'ed' + r.id })))))));
function panel() {
  const d = st.d, bot = d.bookings.filter((b) => b.st === 'ok' && b.by === 'bot');
  return h('section.panel', { 'aria-label': 'لوحة الصالون' }, h('div.facts', h('div', h('b.n', num(bot.length)), h('span', 'حجوزات عملها البوت')), h('div', h('b.n', egp(bot.reduce((a, b) => a + b.price, 0))), h('span', 'قيمة الحجوزات دي')), h('div', h('b.n', num(d.chats.filter((c) => c.status === 'human').length)), h('span', 'مستنيين موظف'))),
    seg('أقسام اللوحة', [['inbox', 'المحادثات'], ['books', 'المواعيد'], ['rules', 'الردود']], d.tab, (v) => { d.tab = v; up(); }, 'tb'), d.tab === 'inbox' ? inbox() : d.tab === 'books' ? books() : rules());
}
go = mount(document.getElementById('app'), () => [demoBar(() => { st.reset(); draft = staff = ''; up(); toast('رجعنا للبيانات الأصلية'); }),
  h('main.wrap', { id: 'main' }, h('div.head', h('div', h('p.brand', ic('chat'), 'ردّك'), h('h1', 'الزبونة بتبعت بالليل، والحجز بيتسجل لوحده'), h('p.mut', 'كلّم البوت من الموبايل، وشوف اللي بيحصل عند صاحبة الصالون في نفس اللحظة.')), seg('الوقت', [['1', 'بعد ما قفلنا'], ['0', 'وقت الشغل']], st.d.closed ? '1' : '0', (v) => { st.d.closed = v === '1'; up(); }, 'tm')),
    duoTabs('اختار الشاشة', [['a', 'موبايل الزبونة'], ['b', 'لوحة الصالون', st.d.chats.filter((c) => c.unread).length || null]], view, (v) => { view = v; go(); }),
    h('div.duo', { 'data-v': view }, h('div.pa', phone()), h('div.pb', panel())),
    h('p.foot', 'النموذج بيشتغل بقواعد فهم جوه المتصفح ومش بيبعت رسايل فعلية. في التنفيذ بيتربط بواتساب الرسمي للأعمال، ولو محتاج فهم أوسع بيتضاف نموذج ذكاء اصطناعي.'))]);
