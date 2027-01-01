import { h, num, s as g, mount } from '../_kit/kit.js';
import { casePage, slide } from '../_kit/case.js?v=1';
import { burger } from './logic.js';
import { STEPS, TESTS } from './page.js';
import CODE, { LINES as SIZE } from './code.js';
const s = { kilo: 430, waste: 8, price: 270 }, C = ['#ef6f55', '#efb43f', '#7db46c', '#5aa7c7', '#c9a78d'];
const rule = (root) => { const go = mount(root, () => {
  const r = burger(s.kilo, s.waste, s.price, 35), set = (k) => (v) => { s[k] = v; go(); }; let at = 0;
  return h('div.duo', h('div.stack', slide('سعر كيلو اللحمة', s.kilo, 250, 800, 10, set('kilo')), slide('الهالك', s.waste, 0, 40, 1, set('waste'), (v) => v + '%'), slide('سعر البيع', s.price, 60, 450, 5, set('price')), h('ul.key', r.parts.map(([n, c], i) => h('li', h('i', { css: { background: C[i] } }), n, h('b.n', num(c, 1)))))),
    h('div.out.dish', g('svg', { viewBox: '0 0 42 42', role: 'img', 'aria-label': 'تكلفة ' + num(r.share, 1) + '%' }, g('circle', { cx: 21, cy: 21, r: 20.500, fill: '#fff' }), r.parts.map(([, c], i) => { const v = c / r.cost * 100, x = g('circle', { cx: 21, cy: 21, r: 15.915, fill: 'none', stroke: C[i], 'stroke-width': 5, 'stroke-dasharray': `${Math.max(0, v - .8)} ${100 - Math.max(0, v - .8)}`, 'stroke-dashoffset': 25 - at }); at += v; return x; })), h('p.big', { role: 'status' }, num(r.share, 1) + '%'), h('p', `بيتكلف ${num(r.cost, 1)} ويسيب ${num(r.left, 1)}`), h('p.say', { class: { good: 'ok', tight: 'warn', loss: 'bad' }[r.status] }, { good: 'في المستهدف', tight: `فوق المستهدف. السعر المناسب ${num(r.suggested)}`, loss: `بتبيع بخسارة. السعر المناسب ${num(r.suggested)}` }[r.status])));
}); go(); };
casePage(document.getElementById('app'), {
  bar: 'الشاشات دي لقطات حقيقية من Odoo 18 شغال على بيانات وهمية.', icon: h('img', { src: 'icon.png', alt: '', width: 128, height: 128 }), kicker: 'موديول لـ Odoo 18 Community',
  t: "الطبق ده بيتكلف كام بجد بعد ما اللحمة غليت", d: "المكونات بأسعارها والهالك منها، والصوصات محسوبة جوه الأطباق، وأي سعر يتغير يوصل للمنيو كله في ساعتها.",
  facts: [[num(SIZE), 'سطر كود'], ['كل الاختبارات', 'ناجحة'], ['عربي وإنجليزي', 'بالكامل']],
  steps: STEPS, rule: { t: "برجر لحمة على الميزان", d: "غيّر سعر كيلو اللحمة والهالك، وشوف الطبق لسه بيكسب ولا لأ.", view: rule }, files: CODE, tests: TESTS,
  testRun: 'اتشغلت على Odoo 18 وقاعدة PostgreSQL حقيقية، وكلها نجحت. تقدر تشغلها عندك بنفس الأمر اللي تحت.',
  get: { zip: 'dish_cost.zip', repo: 'https://github.com/androwgg/androw-portfolio/tree/main/odoo/dish_cost', d: 'محتاج Odoo 18 شغال عندك. الملف فيه الموديول ومعاه androw_desk اللي بيدّيه الشكل ده.',
    steps: [['فك الملف في فولدر الإضافات بتاعك، وضيفه في addons_path.', 'unzip dish_cost.zip -d /opt/odoo/custom'], ['ثبّت الموديول على قاعدة تجريبية الأول.', 'odoo-bin -d test -i dish_cost --addons-path=addons,/opt/odoo/custom'], ['شغّل الاختبارات.', 'odoo-bin -d test -u dish_cost --test-tags /dish_cost --stop-after-init']] },
  note: ['Odoo برنامج بيشتغل على سيرفر، فمينفعش يشتغل جوه الصفحة دي. اللي فوق لقطات حقيقية منه، والجزء التفاعلي نسخة صغيرة من نفس القاعدة مكتوبة للمتصفح.', 'الموديول نموذج شغال ومتجرب، بس لسه متركبش عند شركة. قبل الاستخدام الحقيقي لازم يتجرب على نسخة من بياناتك.', 'Odoo علامة تجارية لشركة Odoo S.A، ومفيش علاقة بيني وبينها.'],
});
