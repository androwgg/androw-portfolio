import { h, s, ic, store, mount, demoBar, toast, pl } from '../_kit/kit.js';
import { FLAGS, SAMPLES, ASK, seed, check, pieces } from './logic.js';
const st = store('job-check', seed), by = (id) => FLAGS.find((x) => x.id === id); let go; const up = () => { st.save(); go(); };
const SAY = [['مفيش علامات خطر في الكلام', 'ده مش معناه إنها أكيد حقيقية. اسأل الأسئلة اللي تحت برضه.'], ['استنى، واتأكد الأول', 'فيها حاجات محتاجة إجابة قبل ما تبعت أي حاجة.'], ['متكمّلش', 'متبعتش فلوس ولا أوراق. بلّغ عن الرسالة من نفس المكان اللي جتلك منه.']];
const lens = (level) => s('svg', { viewBox: '0 0 260 260', class: 'ln', 'aria-hidden': 'true' }, s('path', { d: 'M172 172l62 62', class: 'hd' }), s('circle', { cx: 108, cy: 108, r: 88, class: 'gl' }), s('circle', { cx: 108, cy: 108, r: 88, class: 'rg' }), s('path', { class: 'mk', d: level === 2 ? 'M74 74l68 68M142 74l-68 68' : level === 1 ? 'M108 62v62M108 148v2' : 'M68 110l28 30 54-62' }));
go = mount(document.getElementById('app'), () => {
  const t = st.d.text, r = check(t), ids = [...new Set(r.hits.map((x) => x.id))], empty = !t.trim();
  return [demoBar(() => { st.reset(); up(); }, 'الرسايل أمثلة مكتوبة. الفحص على جهازك، والكلام مبيتبعتش لحد.'), h('main', { id: 'main', class: empty ? 'l0' : 'l' + r.level },
    h('section.tp', h('div.wrap', h('div', h('h1', 'الوظيفة دي حقيقية؟'), h('p', 'الصق الرسالة اللي جتلك زي ما هي.'), h('div.ex', { role: 'group', 'aria-label': 'أمثلة' }, SAMPLES.map(([n, x]) => h('button', { type: 'button', 'aria-pressed': String(t === x), 'data-k': n, onclick: () => { st.d.text = x; up(); } }, n)))),
      h('div.vd', { role: 'status' }, lens(empty ? 0 : r.level), h('div', h('strong', empty ? 'مستني الرسالة' : SAY[r.level][0]), h('p', empty ? 'أو جرّب مثال من اللي جنبك.' : SAY[r.level][1]))))),
    h('div.wrap.bd', h('section.ms', h('label', { for: 'msg' }, 'الرسالة'), h('textarea', { id: 'msg', 'data-k': 'msg', rows: 7, maxlength: 3000, value: t, oninput: (e) => { st.d.text = e.target.value; up(); } }),
      r.hits.length ? [h('h2', 'اللي لفت نظري فيها'), h('p.mk', pieces(t, r.hits).map(([x, id]) => id ? h('mark', { class: 'w' + by(id).w }, x) : x))] : null),
    h('section.fl', h('h2', ids.length ? pl(ids.length, ['علامة', 'علامتين', 'علامات'], true) : 'اسأل قبل ما تبعت أوراقك'), ids.length ? h('ol', ids.map((id) => h('li', { class: 'w' + by(id).w }, h('b', by(id).t), h('p', by(id).d)))) : null,
      h('div.qs', ids.length ? h('h3', 'اسألهم الأسئلة دي') : null, h('ul', ASK.map((q) => h('li', ic('chat'), q))), h('button.btn.p', { type: 'button', 'data-k': 'cp', onclick: async () => { try { await navigator.clipboard.writeText('قبل ما نكمّل، محتاج أعرف:\n' + ASK.map((q) => '- ' + q).join('\n')); toast('الأسئلة اتنسخت، الصقها في الرد'); } catch { toast('المتصفح منع النسخ. انسخها بإيدك.', true); } } }, ic('copy'), 'انسخ الأسئلة'))))),
    h('p.wrap.ft', 'الأداة بتقرا كلمات معروفة في رسايل النصب، فممكن يفوتها حاجة. رقم الـ 90% من بحث LinkedIn عن أمان التوظيف، مايو 2026.')];
});
