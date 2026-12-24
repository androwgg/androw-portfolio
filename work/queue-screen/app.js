import { h, ic, store, mount, toast, btn, badge, demoBar, seg, num, pl, t12 } from '../_kit/kit.js';
import { SVC, seed, wait, cur, eta, issue, call, again, toggle, stats } from './logic.js';
const st = store('queue', seed); let go, view = 'tv', pri = false, slip = null, sound = false, flash = null, ax; const up = () => { st.save(); go(); };
const clock = (m) => t12(`${Math.floor(m / 60)}:${m % 60}`), MIN = ['دقيقة', 'دقيقتين', 'دقايق'];
// two short notes, only after the visitor turns the sound on
function ding() { if (!sound) return; try { ax ??= new AudioContext(); [660, 520].forEach((f, i) => { const o = ax.createOscillator(), g = ax.createGain(), t = ax.currentTime + i * .28; o.frequency.value = f; g.gain.setValueAtTime(.18, t); g.gain.exponentialRampToValueAtTime(.001, t + .5); o.connect(g).connect(ax.destination); o.start(t); o.stop(t + .5); }); } catch { /* no audio device */ } }
const said = (r) => { if (r.er) toast(r.er, true); else if (r.gone) toast(`${r.t.no} ماجاش بعد 3 نداءات، والدور كمّل`); else { flash = r.t.no; ding(); } up(); };
function tv() {
  const d = st.d, t = d.tk.find((x) => x.no === d.last[0]);
  return h('section.tv', { 'aria-label': 'شاشة الانتظار' }, h('div.bez', h('header', h('b', 'مركز خدمات المثال'), h('span.n', clock(d.now)), h('button.snd', { type: 'button', 'aria-pressed': String(sound), 'data-k': 'snd', onclick: () => { sound = !sound; ding(); go(); } }, ic('bell'), sound ? 'الصوت شغال' : 'شغّل الصوت')),
    h('div.now', { class: flash === t?.no ? 'hit' : '', role: 'status' }, h('div', h('small', 'الرقم'), h('strong', { dir: 'ltr' }, t?.no || '---')), h('span.to', { 'aria-hidden': 'true' }, ic('next')), h('div', h('small', 'شباك'), h('strong.win', num(t?.desk || 0)))),
    h('div.under', h('ol.prev', { 'aria-label': 'آخر نداءات' }, d.last.slice(1, 5).map((no) => { const x = d.tk.find((y) => y.no === no); return h('li', h('b', { dir: 'ltr' }, no), h('span', 'شباك ' + (x?.desk || ''))); })),
      h('ul.load', Object.entries(SVC).map(([k, s]) => { const n = wait(d, k).length, e = eta(d, k); return h('li', h('span', s.n), h('b.n', n ? pl(n, ['منتظر', 'اتنين', 'منتظرين']) : 'فاضي'), h('span.n', e === null ? 'الشباك مقفول' : e ? `حوالي ${pl(e, MIN, 1)}` : 'ادخل على طول')); })))), h('p.tick', 'خليك قاعد مرتاح، رقمك هيظهر هنا وهتسمع النداء.'));
}
function kiosk() {
  const d = st.d;
  return h('section.kiosk', { 'aria-label': 'جهاز الأرقام' }, h('div.face', h('h2', 'أهلاً بيك، محتاج إيه؟'), h('div.pick', Object.entries(SVC).map(([k, s]) => { const e = eta(d, k); return h('button', { type: 'button', 'data-k': 's' + k, disabled: e === null, onclick: () => { slip = issue(d, k, pri); pri = false; toast('خد رقمك ' + slip.no); up(); } }, ic(s.i), h('span', h('b', s.n), h('small', e === null ? 'مقفول دلوقتي' : e ? `قدامك ${num(wait(d, k).length)}، حوالي ${pl(e, MIN, 1)}` : 'مفيش زحمة'))); })),
    h('label.chk', h('input', { type: 'checkbox', checked: pri, 'data-k': 'pri', onchange: (e) => { pri = e.target.checked; go(); } }), 'كبار السن وذوي الهمم والحوامل'),
    h('div.slot', { 'aria-hidden': 'true' })), slip ? h('div.slip', { role: 'status' }, h('small', 'مركز خدمات المثال'), h('strong', { dir: 'ltr' }, slip.no), h('p', SVC[slip.svc].n), h('p.n', slip.ahead ? `قدامك ${num(slip.ahead)}، حوالي ${pl(slip.eta, MIN, 1)}` : 'دورك بعد اللي على الشباك'), slip.pri ? badge('أولوية', 'ok') : null, h('small.n', clock(slip.at))) : h('p.hint', 'اختار خدمة، والورقة تطلع من هنا.'));
}
function desks() {
  const d = st.d, s = stats(d);
  return h('section.desks', { 'aria-label': 'شبابيك الموظفين' }, h('div.row.between', h('h2', 'الشبابيك'), h('p.mut.sm.n', `اتخدم ${num(s.served)}، متوسط الانتظار ${pl(s.avg, MIN, 1)}، وأطول واحد مستني بقاله ${pl(s.max, MIN, 1)}`)),
    h('div.dg', d.desks.map((k) => { const c = cur(d, k); return h('article.card', { class: k.open ? '' : 'shut' }, h('div.row.between', h('h3', 'شباك ' + k.n), h('button.sw', { type: 'button', role: 'switch', 'aria-checked': String(k.open), 'aria-label': `شباك ${k.n} مفتوح`, 'data-k': 'o' + k.n, onclick: () => { const e = toggle(d, k.n); if (e) toast(e, true); up(); } }, k.open ? 'مفتوح' : 'مقفول')), h('p.sm.mut', k.svc.map((x) => SVC[x].n).join('، ')),
      h('p.cur', { dir: 'ltr', class: c ? '' : 'none' }, c ? c.no : '---'), h('p.sm', c ? (c.tries > 1 ? `اتنادى ${c.tries} مرات من 3` : c.pri ? 'عنده أولوية' : `استنى ${pl(c.called - c.at, MIN, 1)}`) : k.open ? 'فاضي' : 'خارج الخدمة'),
      h('div.row.nw', btn('اللي بعده', () => said(call(d, k.n)), { c: 'p w', off: !k.open, k: 'n' + k.n }), btn('', () => said(again(d, k.n)), { i: 'bell', off: !c, k: 'r' + k.n, aria: `نادي تاني على رقم شباك ${k.n}`, c: 'sq' }))); })));
}
go = mount(document.getElementById('app'), () => [demoBar(() => { st.reset(); slip = flash = null; up(); toast('رجعنا للبيانات الأصلية'); }), h('main.wrap', { id: 'main' }, h('header.head', h('h1', 'خد رقم، اقعد، والشاشة تناديك'), h('p.mut', 'خد رقم من الجهاز، ونادي عليه من أي شباك، وبص على الشاشة.')), h('div.vtabs', seg('العرض', [['tv', 'الشاشة'], ['k', 'جهاز الأرقام'], ['d', 'الموظف', wait(st.d).length]], view, (v) => { view = v; go(); })), h('div.floor', { 'data-v': view }, tv(), kiosk(), desks()), h('p.foot', 'الأولوية لكبار السن وذوي الهمم، بس مش أكتر من اتنين ورا بعض عشان الباقي ما يستناش كتير. في النسخة الحقيقية الجهاز بيطبع ورقة، والشاشة بتتفتح على أي تلفزيون.'))]);
