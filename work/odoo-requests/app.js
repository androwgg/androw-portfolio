import { h, num, mount } from '../_kit/kit.js';
import { casePage, step } from '../_kit/case.js?v=1';
import { approve } from './logic.js';
import { STEPS, TESTS } from './page.js';
import CODE, { LINES as SIZE } from './code.js';
const s = { a: 12, b: 15 };
const rule = (root) => { const go = mount(root, () => {
  const r = approve(20, [s.a, s.b]), one = (k, n, x) => h('div.br', h('div.row.between', h('b', n), step('طلب ' + n, s[k], 1, 25, (v) => { s[k] = v; go(); })), h('div.sacks', { 'aria-hidden': 'true' }, Array.from({ length: x.asked }, (_, i) => h('i', { class: i < x.give ? 'on' : '' }))), h('p.say', { class: x.short ? 'warn' : 'ok' }, x.short ? `المتاح ${num(x.free)} بس، وطالب ${num(x.asked)}` : `هيوصله ${num(x.give)} كامل`));
  return h('div.duo', h('div.stack', one('a', 'فرع الجامعة', r[0]), one('b', 'فرع الكورنيش', r[1])), h('div.out', h('p', 'الباقي في المخزن'), h('p.big', { role: 'status' }, num(20 - r[0].give - r[1].give)), h('div.ln', h('span', 'كان موجود'), h('b.n', '20')), h('div.ln', h('span', 'محجوز للجامعة'), h('b.n', num(r[0].give))), h('div.ln', h('span', 'محجوز للكورنيش'), h('b.n', num(r[1].give)))));
}); go(); };
casePage(document.getElementById('app'), {
  bar: 'الشاشات دي لقطات حقيقية من Odoo 18 شغال على بيانات وهمية.', icon: h('img', { src: 'icon.png', alt: '', width: 128, height: 128 }), kicker: 'موديول لـ Odoo 18 Community',
  t: "الفرع يطلب، والمخزن يبعت اللي عنده فعلًا", d: "طلب الفرع بيبان جنبه المتاح بعد الحجوزات، والموافقة بتعمل تحويل مخزون حقيقي، ولما يوصل الطلب بيتقفل لوحده.",
  facts: [[num(SIZE), 'سطر كود'], ['كل الاختبارات', 'ناجحة'], ['عربي وإنجليزي', 'بالكامل']],
  steps: STEPS, rule: { t: "وافق على طلبين ورا بعض", d: "الفرعين عايزين بن، والمخزن فيه 20 بس. المحجوز للأول مش هيتعرض على التاني.", view: rule }, files: CODE, tests: TESTS,
  testRun: 'اتشغلت على Odoo 18 وقاعدة PostgreSQL حقيقية، وكلها نجحت. تقدر تشغلها عندك بنفس الأمر اللي تحت.',
  get: { zip: 'branch_request.zip', repo: 'https://github.com/androwgg/androw-portfolio/tree/main/odoo/branch_request', d: 'محتاج Odoo 18 شغال عندك. الملف فيه الموديول ومعاه androw_desk اللي بيدّيه الشكل ده.',
    steps: [['فك الملف في فولدر الإضافات بتاعك، وضيفه في addons_path.', 'unzip branch_request.zip -d /opt/odoo/custom'], ['ثبّت الموديول على قاعدة تجريبية الأول.', 'odoo-bin -d test -i branch_request --addons-path=addons,/opt/odoo/custom'], ['شغّل الاختبارات.', 'odoo-bin -d test -u branch_request --test-tags /branch_request --stop-after-init']] },
  note: ['Odoo برنامج بيشتغل على سيرفر، فمينفعش يشتغل جوه الصفحة دي. اللي فوق لقطات حقيقية منه، والجزء التفاعلي نسخة صغيرة من نفس القاعدة مكتوبة للمتصفح.', 'الموديول نموذج شغال ومتجرب، بس لسه متركبش عند شركة. قبل الاستخدام الحقيقي لازم يتجرب على نسخة من بياناتك.', 'Odoo علامة تجارية لشركة Odoo S.A، ومفيش علاقة بيني وبينها.'],
});
