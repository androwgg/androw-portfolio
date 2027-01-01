import { h, num, mount } from '../_kit/kit.js';
import { casePage, slide } from '../_kit/case.js?v=1';
import { split } from './logic.js';
import { STEPS, TESTS } from './page.js';
import CODE, { LINES as SIZE } from './code.js';
const s = { total: 20000, down: 3000, months: 7 };
const rule = (root) => { const go = mount(root, () => {
  const l = split(s.total, s.down, s.months), set = (k) => (v) => { s[k] = v; if (s.down >= s.total) s.down = s.total - 500; go(); };
  return h('div.duo', h('div.stack', slide('المبلغ', s.total, 1000, 60000, 500, set('total')), slide('المقدم', s.down, 0, 20000, 500, set('down')), slide('عدد الشهور', s.months, 1, 24, 1, set('months'))),
    h('div.out', h('p', 'القسط في الشهر'), h('p.big', num(l[0])), h('ol.pots', { 'aria-hidden': 'true' }, l.map((x) => h('li', { css: { '--h': x / Math.max(...l) } }))), h('div.ln', h('span', 'آخر قسط'), h('b.n', num(l.at(-1)))), h('div.ln', h('span', 'المقدم + الأقساط'), h('b.n', { role: 'status' }, num(s.down + l.reduce((a, b) => a + b, 0))))));
}); go(); };
casePage(document.getElementById('app'), {
  bar: 'الشاشات دي لقطات حقيقية من Odoo 18 شغال على بيانات وهمية.', icon: h('img', { src: 'icon.png', alt: '', width: 128, height: 128 }), kicker: 'موديول لـ Odoo 18 Community',
  t: "البيع بالقسط جوه Odoo، وكل شهر معروف مين هيدفع", d: "أوردر المبيعات بيتقسم على شهور في خطوة واحدة، والتحصيل الجزئي محسوب، واللي اتأخر ظاهر أول القايمة.",
  facts: [[num(SIZE), 'سطر كود'], ['كل الاختبارات', 'ناجحة'], ['عربي وإنجليزي', 'بالكامل']],
  steps: STEPS, rule: { t: "قسّم مبلغ", d: "أقساط صحيحة من غير كسور، والأخير بياخد الباقي. جرّب رقم مش بيقبل القسمة.", view: rule }, files: CODE, tests: TESTS,
  testRun: 'اتشغلت على Odoo 18 وقاعدة PostgreSQL حقيقية، وكلها نجحت. تقدر تشغلها عندك بنفس الأمر اللي تحت.',
  get: { zip: 'sale_installments.zip', repo: 'https://github.com/androwgg/androw-portfolio/tree/main/odoo/sale_installments', d: 'محتاج Odoo 18 شغال عندك. الملف فيه الموديول ومعاه androw_desk اللي بيدّيه الشكل ده.',
    steps: [['فك الملف في فولدر الإضافات بتاعك، وضيفه في addons_path.', 'unzip sale_installments.zip -d /opt/odoo/custom'], ['ثبّت الموديول على قاعدة تجريبية الأول.', 'odoo-bin -d test -i sale_installments --addons-path=addons,/opt/odoo/custom'], ['شغّل الاختبارات.', 'odoo-bin -d test -u sale_installments --test-tags /sale_installments --stop-after-init']] },
  note: ['Odoo برنامج بيشتغل على سيرفر، فمينفعش يشتغل جوه الصفحة دي. اللي فوق لقطات حقيقية منه، والجزء التفاعلي نسخة صغيرة من نفس القاعدة مكتوبة للمتصفح.', 'الموديول نموذج شغال ومتجرب، بس لسه متركبش عند شركة. قبل الاستخدام الحقيقي لازم يتجرب على نسخة من بياناتك.', 'Odoo علامة تجارية لشركة Odoo S.A، ومفيش علاقة بيني وبينها.'],
});
