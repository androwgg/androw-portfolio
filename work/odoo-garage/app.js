import { h, num, mount } from '../_kit/kit.js';
import { casePage } from '../_kit/case.js?v=1';
import { LINES, answer } from './logic.js';
import { STEPS, TESTS } from './page.js';
import CODE, { LINES as SIZE } from './code.js';
const yes = new Set([1, 2]);
const rule = (root) => { const go = mount(root, () => {
  const r = answer(yes);
  return h('div.duo', h('div.stack', LINES.map((x) => h('label.chk.bit', { class: yes.has(x.id) ? 'on' : '' }, h('input', { type: 'checkbox', checked: yes.has(x.id), 'data-k': 'l' + x.id, onchange: (e) => { yes[e.target.checked ? 'add' : 'delete'](x.id); go(); } }), h('span.grow', h('b', x.t), h('small', x.must ? 'مينفعش يستنى' : 'ممكن يستنى')), h('b.n', num(x.p))))),
    h('div.out', h('span.plate', h('small', 'مصر'), 'س ر ج 4821'), h('p', 'هتدفع'), h('p.big', { role: 'status' }, num(r.pay)), h('p.say', { class: r.risky.length ? 'bad' : 'ok' }, r.risky.length ? 'أجّلت بند خطر: ' + r.risky.map((x) => x.t).join('، ') : 'البنود المهمة كلها متوافق عليها'), r.later.length ? h('p.mut', 'متأجل: ' + r.later.map((x) => x.t).join('، ')) : null));
}); go(); };
casePage(document.getElementById('app'), {
  bar: 'الشاشات دي لقطات حقيقية من Odoo 18 شغال على بيانات وهمية.', icon: h('img', { src: 'icon.png', alt: '', width: 128, height: 128 }), kicker: 'موديول لـ Odoo 18 Community',
  t: "العربية دخلت بخدوشها متعلّمة، ومفيش شغل من غير موافقة", d: "ارسم علامة على الخدش وانت بتستلم، ابعت عرض السعر برابط، وصاحب العربية يوافق على كل بند لوحده.",
  facts: [[num(SIZE), 'سطر كود'], ['كل الاختبارات', 'ناجحة'], ['عربي وإنجليزي', 'بالكامل']],
  steps: STEPS, rule: { t: "انت صاحب العربية", d: "البنود اللي مينفعش تستنى متعلّم عليها. وافق على اللي يناسبك، والورشة تشتغل في اللي وافقت عليه بس.", view: rule }, files: CODE, tests: TESTS,
  testRun: 'اتشغلت على Odoo 18 وقاعدة PostgreSQL حقيقية، وكلها نجحت. تقدر تشغلها عندك بنفس الأمر اللي تحت.',
  note: ['Odoo برنامج بيشتغل على سيرفر، فمينفعش يشتغل جوه الصفحة دي. اللي فوق لقطات حقيقية منه، والجزء التفاعلي نسخة صغيرة من نفس القاعدة مكتوبة للمتصفح.', 'الموديول نموذج شغال ومتجرب، بس لسه متركبش عند شركة. قبل الاستخدام الحقيقي لازم يتجرب على نسخة من بياناتك.', 'Odoo علامة تجارية لشركة Odoo S.A، ومفيش علاقة بيني وبينها.'],
});
