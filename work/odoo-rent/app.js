import { h, num, mount } from '../_kit/kit.js';
import { casePage, slide } from '../_kit/case.js?v=1';
import { years, total } from './logic.js';
import { STEPS, TESTS } from './page.js';
import CODE, { LINES as SIZE } from './code.js';
const s = { rent: 9000, up: 15, n: 5 };
const rule = (root) => { const go = mount(root, () => {
  const l = years(s.rent, s.up, s.n), flat = s.rent * 12 * s.n, set = (k) => (v) => { s[k] = v; go(); };
  return h('div.duo', h('div.stack', slide('إيجار أول سنة', s.rent, 1000, 30000, 500, set('rent')), slide('الزيادة السنوية', s.up, 0, 25, 1, set('up'), (v) => v + '%'), slide('عدد السنين', s.n, 1, 10, 1, set('n')), h('p.say.warn', { role: 'status' }, s.up && s.n > 1 ? `الزيادة بتفرق ${num(total(l) - flat)} جنيه على المدة كلها` : 'من غير زيادة الإيجار ثابت')),
    h('div.out', h('p', 'إيجار آخر سنة في الشهر'), h('p.big', num(l.at(-1))), h('ol.tower', l.map((x, i) => h('li', { css: { '--w': x / l.at(-1) } }, h('span', 'سنة ' + (i + 1)), h('b.n', num(x)))))));
}); go(); };
casePage(document.getElementById('app'), {
  bar: 'الشاشات دي لقطات حقيقية من Odoo 18 شغال على بيانات وهمية.', icon: h('img', { src: 'icon.png', alt: '', width: 128, height: 128 }), kicker: 'موديول لـ Odoo 18 Community',
  t: "عماراتك كلها في صورة، والشباك الأحمر عليه إيجار", d: "عقد بزيادة سنوية، استحقاقات كل شهر لحد آخر العقد، وفاتورة بتتعمل في ميعادها من غير ما حد يفتكر.",
  facts: [[num(SIZE), 'سطر كود'], ['كل الاختبارات', 'ناجحة'], ['عربي وإنجليزي', 'بالكامل']],
  steps: STEPS, rule: { t: "الزيادة السنوية بتعمل إيه", d: "الزيادة بتتحسب على إيجار السنة اللي قبلها، مش على أول سنة.", view: rule }, files: CODE, tests: TESTS,
  testRun: 'اتشغلت على Odoo 18 وقاعدة PostgreSQL حقيقية، وكلها نجحت. تقدر تشغلها عندك بنفس الأمر اللي تحت.',
  get: { zip: 'rent_contracts.zip', repo: 'https://github.com/androwgg/androw-portfolio/tree/main/odoo/rent_contracts', d: 'محتاج Odoo 18 شغال عندك. الملف فيه الموديول ومعاه androw_desk اللي بيدّيه الشكل ده.',
    steps: [['فك الملف في فولدر الإضافات بتاعك، وضيفه في addons_path.', 'unzip rent_contracts.zip -d /opt/odoo/custom'], ['ثبّت الموديول على قاعدة تجريبية الأول.', 'odoo-bin -d test -i rent_contracts --addons-path=addons,/opt/odoo/custom'], ['شغّل الاختبارات.', 'odoo-bin -d test -u rent_contracts --test-tags /rent_contracts --stop-after-init']] },
  note: ['Odoo برنامج بيشتغل على سيرفر، فمينفعش يشتغل جوه الصفحة دي. اللي فوق لقطات حقيقية منه، والجزء التفاعلي نسخة صغيرة من نفس القاعدة مكتوبة للمتصفح.', 'الموديول نموذج شغال ومتجرب، بس لسه متركبش عند شركة. قبل الاستخدام الحقيقي لازم يتجرب على نسخة من بياناتك.', 'Odoo علامة تجارية لشركة Odoo S.A، ومفيش علاقة بيني وبينها.'],
});
