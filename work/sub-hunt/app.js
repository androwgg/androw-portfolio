import { h, s, ic, store, mount, demoBar, num, egp, field, btn, dshort } from '../_kit/kit.js';
import { seed, parse, find, totals } from './logic.js';
const st = store('sub-hunt', seed); let go; const up = () => { st.save(); go(); };
const TONE = ['#ff8a5c', '#ffd35c', '#7fe0c3', '#8fc7ff', '#ffa8c5', '#c9e26a'];
go = mount(document.getElementById('app'), () => {
  const d = st.d, rows = parse(d.text), subs = find(rows), t = totals(subs, d.cut), flip = (w) => { d.cut = d.cut.includes(w) ? d.cut.filter((x) => x !== w) : [...d.cut, w]; up(); };
  return [demoBar(() => { st.reset(); up(); }, 'كشف حساب وهمي. لو لزقت كشفك، بيفضل على جهازك ومش بيترفع.'), h('main', { id: 'main' },
    h('section.wrap.tp', h('h1', subs.length ? `${egp(t.all)} في السنة على اشتراكات` : 'مفيش اشتراكات متكررة هنا'), h('p', subs.length ? (t.saved ? ['لو لغيت اللي قصّيته هتوفّر ', h('b', egp(t.saved)), ' كل سنة.'] : 'قص أي خيط مش محتاجه وشوف هتوفّر كام.') : 'الزق كشف فيه شهرين على الأقل.')),
    subs.length ? h('ul.wrap.line', subs.map((x, i) => { const cut = d.cut.includes(x.who); return h('li', { class: cut ? 'cut' : '', css: { '--t': TONE[i % TONE.length], '--d': `${40 + (i * 37) % 70}px` } }, s('svg', { viewBox: '0 0 20 100', preserveAspectRatio: 'none', class: 'str', 'aria-hidden': 'true' }, s('path', { d: cut ? 'M10 0v34' : 'M10 0v100' })),
      h('div.tag', h('bdi', { dir: 'ltr' }, x.who), h('strong', egp(x.last)), h('span', x.every === 'month' ? `كل شهر، يعني ${egp(x.year)} في السنة` : 'كل سنة مرة'), x.up ? h('em', ic('up'), `زاد ${egp(x.up)} من غير ما تاخد بالك`) : null, h('small', cut ? 'ادخل الغيه من حسابك عندهم' : `الدفعة الجاية حوالي ${dshort(x.next)}`), h('button.btn', { type: 'button', 'aria-pressed': String(cut), 'data-k': 'c' + x.who, onclick: () => flip(x.who) }, cut ? 'اربطه تاني' : 'قص الخيط'))); })) : null,
    h('section.pa', h('div.wrap', h('div', h('h2', 'جرّب على كشفك'), h('p', 'كل سطر: التاريخ، بعده الاسم، بعده المبلغ.'), h('p.cn', `قرينا ${num(rows.length)} عملية، ${num(subs.length)} منهم بيتكرروا.`), btn('رجّع المثال', () => { st.reset(); up(); }, { k: 'ex', i: 'reset' })), field('كشف الحساب', h('textarea', { dir: 'ltr', rows: 9, spellcheck: 'false', value: d.text, 'data-k': 'tx', 'data-scroll': 'tx', oninput: (e) => { d.text = e.target.value; up(); } })))),
    h('p.wrap.ft', 'في استطلاع DealSeek لسنة 2026، 81% من المشتركين دفعوا في اشتراك ناسيينه أو مش بيستعملوه أو مكرر. وأكتر سبب كان تجربة مجانية اتنسي إلغاؤها.'))];
});
