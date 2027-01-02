import { h, ic, store, mount, demoBar, toast, field, btn, seg, pl } from '../_kit/kit.js';
import { KINDS, PAPERS, seed, check, letter } from './logic.js';
const st = store('return-right', seed); let go; const up = () => { st.save(); go(); }, DAY = ['يوم', 'يومين', 'أيام'];
go = mount(document.getElementById('app'), () => {
  const d = st.d, r = check(d), set = (k) => (v) => { d[k] = v; up(); }, text = r.ok || r.left >= 0 && d.why === 'bad' ? letter(d, r) : null;
  return [demoBar(() => { st.reset(); up(); }, 'دي معلومات عامة مش استشارة قانونية، ومفيش حاجة بتتبعت.'), h('main.wrap', { id: 'main' },
    h('section.q', h('h1', 'ترجّعها ولا فات الأوان؟'), field('اشتريت إيه؟', h('input', { value: d.item, maxlength: 40, 'data-k': 'item', oninput: (e) => set('item')(e.target.value) })),
      h('div', h('p.lb', 'ليه عايز ترجّعها؟'), seg('سبب الرجوع', [['bad', 'فيها عيب'], ['mind', 'غيّرت رأيي']], d.why, set('why'), 'w')),
      d.why === 'bad' ? field('إيه العيب؟', h('input', { value: d.fault, maxlength: 80, 'data-k': 'fault', oninput: (e) => set('fault')(e.target.value) })) : h('label.chk', h('input', { type: 'checkbox', checked: d.used, 'data-k': 'used', onchange: (e) => set('used')(e.target.checked) }), 'استعملتها خلاص'),
      field('نوعها', h('select', { 'data-k': 'kind', onchange: (e) => set('kind')(e.target.value) }, KINDS.map(([v, t]) => h('option', { value: v, selected: v === d.kind }, t)))),
      h('div', h('p.lb', 'عايز إيه؟'), seg('المطلوب', [['money', 'فلوسي'], ['swap', 'واحدة بدلها']], d.want, set('want'), 'm'))),
    h('section.slip', { class: r.ok ? 'yes' : 'no' }, h('div.top', h('span', 'إيصال حقك'), h('strong', r.ok ? (r.left ? `قدامك ${pl(r.left, DAY)}` : 'النهارده آخر يوم') : 'مش من حقك ترجّعها كده'), h('p', r.why)),
      h('p.lb', { id: 'dl' }, 'وصلتلك من كام يوم؟ دوس على اليوم'), h('div.days', { role: 'group', 'aria-labelledby': 'dl' }, Array.from({ length: 35 }, (_, i) => h('button', { type: 'button', 'data-k': 'd' + i, 'aria-pressed': String(i === d.age), 'aria-label': i ? `من ${pl(i, DAY)}` : 'النهارده', class: i > r.limit ? 'out' : i <= d.age ? 'gone' : '', onclick: () => set('age')(i) }, i))),
      text ? h('div.msg', h('h2', 'ابعت دي للبايع'), h('p', text), btn('انسخ الرسالة', () => navigator.clipboard.writeText(text).then(() => toast('اتنسخت'), () => toast('المتصفح منع النسخ', true)), { c: 'p', i: 'copy', k: 'cp' })) : null,
      h('div.msg', h('h2', 'لو رفض'), h('p', 'قدّم شكوى لجهاز حماية المستهلك: 19588 من أي خط أرضي، أو من موقعهم. جهّز دول الأول:'), h('ul', PAPERS.map((t, i) => h('li', h('label.chk', h('input', { type: 'checkbox', checked: d.got.includes(i), 'data-k': 'p' + i, onchange: () => set('got')(d.got.includes(i) ? d.got.filter((x) => x !== i) : [...d.got, i]) }), t)))), h('p.cnt', d.got.length === PAPERS.length ? [ic('check'), ' ورقك كامل'] : `ناقصك ${PAPERS.length - d.got.length} من ${PAPERS.length}`))),
    h('p.ft', 'المدد من صفحة الاستبدال والاسترجاع على cpa.gov.eg. في نوفمبر 2026 الجهاز استقبل 21,944 شكوى، منها 9,158 عن البيع أونلاين والعروض المضللة وقواعد الرجوع (الأهرام أونلاين).'))];
});
