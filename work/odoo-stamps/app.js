import { h, num, mount } from '../_kit/kit.js';
import { casePage, step } from '../_kit/case.js?v=1';
import { NEED, ready, pay } from './logic.js';
import { STEPS, TESTS } from './page.js';
import CODE, { LINES as SIZE } from './code.js';
const s = { bal: 8, paid: 2, free: 0, last: '' };
const rule = (root) => { const go = mount(root, () => {
  const can = ready(s.bal, s.free) > 0, full = Math.min(s.bal, NEED), soon = Math.min(NEED - full, s.paid);
  return h('div.duo', h('div.stack', h('div.row.between', h('b', 'لاتيه مدفوع'), step('لاتيه', s.paid, 0, 12, (v) => { s.paid = v; go(); })), h('button.btn.w', { type: 'button', 'data-k': 'free', disabled: !can, onclick: () => { s.free++; go(); } }, can ? 'ضيف كوباية هدية' : s.free ? 'الهدية اتضافت' : 'الهدية محتاجة 10 أختام'), h('button.btn.p.w', { type: 'button', 'data-k': 'pay', disabled: !s.paid && !s.free, onclick: () => { const b = pay(s.bal, s.paid, s.free); s.last = `اتدفع. الكارت كان ${s.bal} وبقى ${b}`; Object.assign(s, { bal: b, paid: 1, free: 0 }); go(); } }, `ادفع ${num(s.paid * 65)} جنيه`), h('p.say', { role: 'status', class: s.last ? 'ok' : '' }, s.last || 'الأختام الفاتحة هتتحط بعد الدفع')),
    h('div.out.kraft', h('p', 'رصيد الكارت'), h('p.big', num(s.bal)), h('div.stamps', { role: 'img', 'aria-label': `${full} أختام من ${NEED}` }, Array.from({ length: NEED }, (_, i) => h('i', { class: i < full ? 'on' : i < full + soon ? 'soon' : '' }, i + 1)))));
}); go(); };
casePage(document.getElementById('app'), {
  bar: 'الشاشات دي لقطات حقيقية من Odoo 18 شغال على بيانات وهمية.', icon: h('img', { src: 'icon.png', alt: '', width: 128, height: 128 }), kicker: 'موديول لـ Odoo 18 Community',
  t: "كارت «اشتري 10 والـ11 هدية» جوه الكاشير نفسه", d: "الختم بيتحط لما الأوردر يتدفع، والكوباية المجانية بزرار، والسيرفر هو اللي بيعدّ عشان محدش يزوّد بإيده.",
  facts: [[num(SIZE), 'سطر كود'], ['كل الاختبارات', 'ناجحة'], ['عربي وإنجليزي', 'بالكامل']],
  steps: STEPS, rule: { t: "اعمل أوردر", d: "العميل معاه 8 أختام. زوّد كوبايات، وشوف الهدية بتيجي إمتى وبتكلف الكارت كام.", view: rule }, files: CODE, tests: TESTS,
  testRun: 'اتشغلت على Odoo 18 وقاعدة PostgreSQL حقيقية، وكلها نجحت. تقدر تشغلها عندك بنفس الأمر اللي تحت.',
  get: { zip: 'pos_stamps.zip', repo: 'https://github.com/androwgg/androw-portfolio/tree/main/odoo/pos_stamps', d: 'محتاج Odoo 18 شغال عندك. الملف فيه الموديول ومعاه androw_desk اللي بيدّيه الشكل ده.',
    steps: [['فك الملف في فولدر الإضافات بتاعك، وضيفه في addons_path.', 'unzip pos_stamps.zip -d /opt/odoo/custom'], ['ثبّت الموديول على قاعدة تجريبية الأول.', 'odoo-bin -d test -i pos_stamps --addons-path=addons,/opt/odoo/custom'], ['شغّل الاختبارات.', 'odoo-bin -d test -u pos_stamps --test-tags /pos_stamps --stop-after-init']] },
  note: ['Odoo برنامج بيشتغل على سيرفر، فمينفعش يشتغل جوه الصفحة دي. اللي فوق لقطات حقيقية منه، والجزء التفاعلي نسخة صغيرة من نفس القاعدة مكتوبة للمتصفح.', 'الموديول نموذج شغال ومتجرب، بس لسه متركبش عند شركة. قبل الاستخدام الحقيقي لازم يتجرب على نسخة من بياناتك.', 'Odoo علامة تجارية لشركة Odoo S.A، ومفيش علاقة بيني وبينها.'],
});
