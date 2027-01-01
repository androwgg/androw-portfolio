import { h, num, mount } from '../_kit/kit.js';
import { casePage, slide } from '../_kit/case.js?v=1';
import { seed, due, settle } from './logic.js';
import { STEPS, TESTS } from './page.js';
import CODE, { LINES as SIZE } from './code.js';
let l = seed(), cash = 1800, why = '';
const rule = (root) => { const go = mount(root, () => {
  const r = settle(l, cash, why), d = due(l), b = (x, v, t) => h('button.btn', { type: 'button', 'aria-pressed': String(x.st === v), 'data-k': v + x.n, onclick: () => { x.st = x.st === v ? 'out' : v; go(); } }, t);
  return h('div.duo', h('div', l.map((x) => h('div.ln.pc', h('span', h('b', x.n), h('small.mut', x.card ? 'مدفوع أونلاين' : num(x.amt) + ' كاش')), h('span.row', b(x, 'ok', 'اتسلّم'), b(x, 'no', 'رجع'))))),
    h('div.out', h('p', 'المفروض يسلّم'), h('p.big', num(d)), slide('سلّم كام', cash, 0, 3000, 10, (v) => { cash = v; go(); }), !r.open && r.diff ? h('label.field', h('span', r.diff < 0 ? `ناقص ${num(-r.diff)}. ليه؟` : `زايد ${num(r.diff)}. ليه؟`), h('input', { type: 'text', value: why, maxlength: 60, 'data-k': 'why', oninput: (e) => { why = e.target.value; go(); } })) : null,
      h('p.say', { role: 'status', class: r.ok ? 'ok' : 'bad' }, r.open ? `لسه ${num(r.open)} من غير نتيجة` : r.ok ? 'المحاسبة تتقفل' : 'اكتب سبب الفرق الأول')));
}); go(); };
casePage(document.getElementById('app'), {
  bar: 'الشاشات دي لقطات حقيقية من Odoo 18 شغال على بيانات وهمية.', icon: h('img', { src: 'icon.png', alt: '', width: 128, height: 128 }), kicker: 'موديول لـ Odoo 18 Community',
  t: "كل مندوب معاه كام دلوقت، وبيسلّم كام آخر اليوم", d: "المندوب يعلّم على كل أوردر من موبايله، والكاش المطلوب بيتحسب لوحده، والفرق مبيعديش من غير سبب.",
  facts: [[num(SIZE), 'سطر كود'], ['كل الاختبارات', 'ناجحة'], ['عربي وإنجليزي', 'بالكامل']],
  steps: STEPS, rule: { t: "حاسب مندوب", d: "علّم نتيجة كل أوردر، وبعدين استلم الفلوس.", view: rule }, files: CODE, tests: TESTS,
  testRun: 'اتشغلت على Odoo 18 وقاعدة PostgreSQL حقيقية، وكلها نجحت. تقدر تشغلها عندك بنفس الأمر اللي تحت.',
  note: ['Odoo برنامج بيشتغل على سيرفر، فمينفعش يشتغل جوه الصفحة دي. اللي فوق لقطات حقيقية منه، والجزء التفاعلي نسخة صغيرة من نفس القاعدة مكتوبة للمتصفح.', 'الموديول نموذج شغال ومتجرب، بس لسه متركبش عند شركة. قبل الاستخدام الحقيقي لازم يتجرب على نسخة من بياناتك.', 'Odoo علامة تجارية لشركة Odoo S.A، ومفيش علاقة بيني وبينها.'],
});
