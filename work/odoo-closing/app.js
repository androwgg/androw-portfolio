import { h, num, mount } from '../_kit/kit.js';
import { casePage, step } from '../_kit/case.js?v=1';
import { NOTES, close } from './logic.js';
import { STEPS, TESTS } from './page.js';
import CODE, { LINES as SIZE } from './code.js';
const s = { c: { 200: 6, 100: 2, 50: 1, 10: 2 }, why: '' };
const rule = (root) => { const go = mount(root, () => {
  const r = close(s.c, 1500, 10, s.why);
  return h('div.duo', h('div', NOTES.map((n) => h('div.note', h('span.bill', { class: 'b' + n }, num(n)), h('span.n.mut', num(n * (s.c[n] || 0))), step('فئة ' + n, s.c[n] || 0, 0, 40, (v) => { s.c[n] = v; go(); })))),
    h('div.out', h('p', 'المعدود'), h('p.big', num(r.total)), h('div.ln', h('span', 'المفروض'), h('b.n', '1,500')), h('div.ln', h('span', 'الفرق'), h('b.n', { dir: 'ltr' }, (r.diff > 0 ? '+' : '') + num(r.diff))),
      r.need ? h('label.field', h('span', r.diff < 0 ? 'الدرج ناقص. ليه؟' : 'الدرج زايد. ليه؟'), h('input', { type: 'text', value: s.why, maxlength: 60, 'data-k': 'why', oninput: (e) => { s.why = e.target.value; go(); } })) : null,
      h('p.say', { role: 'status', class: r.ok ? 'ok' : 'bad' }, r.ok ? 'ينفع يتقدّم للمدير' : 'مش هيتقدّم غير لما السبب يتكتب')));
}); go(); };
casePage(document.getElementById('app'), {
  bar: 'الشاشات دي لقطات حقيقية من Odoo 18 شغال على بيانات وهمية.', icon: h('img', { src: 'icon.png', alt: '', width: 128, height: 128 }), kicker: 'موديول لـ Odoo 18 Community',
  t: "درج كل فرع متقفّل آخر اليوم، والعجز له سبب مكتوب", d: "الكاشير يعدّ الفلوس بالفئات، السيستم يقارنها بالمفروض، والمدير يعتمد. لو فيه فرق كبير مفيش تقديم من غير سبب.",
  facts: [[num(SIZE), 'سطر كود'], ['كل الاختبارات', 'ناجحة'], ['عربي وإنجليزي', 'بالكامل']],
  steps: STEPS, rule: { t: "عدّ الدرج بإيدك", d: "دي نفس القاعدة اللي في الموديول: المفروض 1,500 جنيه، والمسموح فرق 10.", view: rule }, files: CODE, tests: TESTS,
  testRun: 'اتشغلت على Odoo 18 وقاعدة PostgreSQL حقيقية، وكلها نجحت. تقدر تشغلها عندك بنفس الأمر اللي تحت.',
  get: { zip: 'branch_closing.zip', repo: 'https://github.com/androwgg/androw-portfolio/tree/main/odoo/branch_closing', d: 'محتاج Odoo 18 شغال عندك. الملف فيه الموديول ومعاه androw_desk اللي بيدّيه الشكل ده.',
    steps: [['فك الملف في فولدر الإضافات بتاعك، وضيفه في addons_path.', 'unzip branch_closing.zip -d /opt/odoo/custom'], ['ثبّت الموديول على قاعدة تجريبية الأول.', 'odoo-bin -d test -i branch_closing --addons-path=addons,/opt/odoo/custom'], ['شغّل الاختبارات.', 'odoo-bin -d test -u branch_closing --test-tags /branch_closing --stop-after-init']] },
  note: ['Odoo برنامج بيشتغل على سيرفر، فمينفعش يشتغل جوه الصفحة دي. اللي فوق لقطات حقيقية منه، والجزء التفاعلي نسخة صغيرة من نفس القاعدة مكتوبة للمتصفح.', 'الموديول نموذج شغال ومتجرب، بس لسه متركبش عند شركة. قبل الاستخدام الحقيقي لازم يتجرب على نسخة من بياناتك.', 'Odoo علامة تجارية لشركة Odoo S.A، ومفيش علاقة بيني وبينها.'],
});
