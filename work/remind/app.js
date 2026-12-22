import { h, ic, store, mount, toast, btn, seg, badge, demoBar, pl, num, t12 } from '../_kit/kit.js';
import { seed, tick, STEPS, stats, setAnswer, fill } from './logic.js';
const st = store('remind', seed); let go, timer = 0; const up = () => { st.save(); go(); };
const S = { wait: ['لسه متبعتش', ''], sent: ['مستني رده', 'warn'], yes: ['مأكد', 'ok'], no: ['المكان فاضي', 'bad'], filled: ['اتملى من الانتظار', 'fill'], call: ['محتاج مكالمة', 'warn'] };
const fix = (t) => t.replace(/\b(\d{2}:\d{2})\b/g, (x) => t12(x));
const stop = () => { clearInterval(timer); timer = 0; };
function step() { if (!tick(st.d)) stop(); if (st.d.step >= STEPS.length - 1) stop(); up(); }
function play() { if (timer) { stop(); go(); return; } if (st.d.step >= STEPS.length - 1) { st.reset(); } step(); timer = setInterval(step, 1500); go(); }
function clock() {
  const d = st.d; return h('section.clock', { 'aria-label': 'ساعة العرض' }, h('ol', STEPS.map((x, i) => h('li', { class: i < d.step ? 'past' : i === d.step ? 'now' : '', 'aria-current': i === d.step ? 'step' : null }, h('i'), h('span', x)))),
    h('div.row', btn(timer ? 'وقّف' : d.step >= STEPS.length - 1 ? 'شغّل من الأول' : 'شغّل اليوم', play, { c: 'p', i: timer ? 'clock' : 'bolt', k: 'play' }), btn('خطوة واحدة', step, { off: d.step >= STEPS.length - 1 || !!timer, k: 'step' }), h('label.chk', h('input', { type: 'checkbox', checked: d.auto, 'data-k': 'auto', onchange: () => { d.auto = !d.auto; up(); } }), 'املى المكان الفاضي لوحده')));
}
function row(a) {
  const d = st.d, on = d.sel === a.id; return h('li.ap', { class: a.st }, h('button', { type: 'button', 'aria-expanded': String(on), 'data-k': a.id, onclick: () => { d.sel = on ? '' : a.id; up(); } }, h('b.tm.n', t12(a.t)), h('span.grow', a.st === 'filled' ? [h('s', a.old), ' ', h('b', a.name)] : h('b', a.name), h('small', a.why)), badge(S[a.st][0], S[a.st][1])),
    on ? h('div.more', a.log.length ? h('ol', a.log.map((x) => h('li', fix(x)))) : h('p.sm', 'لسه مفيش رسايل. شغّل اليوم أو سجّل رده بنفسك.'), h('div.row', ['wait', 'sent', 'call'].includes(a.st) ? [btn('هيحضر', () => { setAnswer(d, a, 'yes'); up(); }, { k: 'y' + a.id }), btn('اعتذر', () => { setAnswer(d, a, 'no'); toast(a.st === 'filled' ? 'المكان اتملى من قايمة الانتظار' : 'المكان بقى فاضي', a.st !== 'filled'); up(); }, { k: 'n' + a.id })] : null, a.st === 'no' ? btn('اعرضه على الانتظار', () => { toast(fill(d, a) ? 'المكان اتملى' : 'محدش مناسب للميعاد ده', a.st === 'no'); up(); }, { c: 'p', k: 'f' + a.id }) : null)) : null);
}
go = mount(document.getElementById('app'), () => { const d = st.d, s = stats(d); return [demoBar(() => { stop(); st.reset(); up(); toast('رجعنا لأول اليوم'); }),
  h('main.wrap', { id: 'main' }, h('header.head', h('div', h('p.brand', ic('bell'), 'دورك'), h('h1', 'مريض اعتذر؟ مكانه يتملى قبل ما الدكتور يوصل'), h('p.mut', 'شغّل اليوم وشوف التذكير والردود وقايمة الانتظار وهي بتتحرك.')), h('div.score', h('b.n', s.sure), h('span', `من ${d.appts.length} مواعيد مضمونة`), s.filled ? h('em', `${pl(s.filled, ['مكان اتملى', 'مكانين اتملوا', 'أماكن اتملت']).replace(' واحد', '')} من الانتظار`) : null)),
    clock(), h('div.cols', h('section', h('h2', 'عيادة د. مجدي، النهارده'), h('div.track', { role: 'img', 'aria-label': `${s.sure} مواعيد مؤكدة، ${s.empty} فاضية، ${s.open} لسه` }, d.appts.map((a) => h('i', { class: a.st }))), h('ul.aps', d.appts.map(row))),
      h('div.side', h('section', h('h2', 'الرسايل'), h('ul.feed', { 'data-scroll': 'fd', 'data-stick': '', tabindex: '0', 'aria-label': 'الرسايل', 'aria-live': 'polite' }, d.feed.length ? d.feed.slice(-40).map((f) => h('li', { class: f.k }, h('small', f.k === 'out' ? 'إلى ' + f.who : f.who), h('p', fix(f.t)))) : h('li.none', 'أول رسالة هتطلع لما تشغّل اليوم.'))),
        h('section', h('h2', 'قايمة الانتظار'), h('ul.wl', d.waitlist.map((w) => h('li', h('span.grow', h('b', w.name), h('small', `يناسبه من ${t12(w.from)} لـ ${t12(w.to)}`)), w.got ? badge('أخد ميعاد', 'ok') : badge('مستني'))))))),
    h('p.foot', 'الردود هنا متحضّرة للعرض. في التنفيذ التذكير بيتبعت على واتساب أو SMS، والرد بيرجع للجدول لوحده.'))]; });
