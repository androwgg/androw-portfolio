import { h, num, mount } from '../_kit/kit.js';
import { casePage, slide } from '../_kit/case.js?v=1';
import { day, clock } from './logic.js';
import { STEPS, TESTS } from './page.js';
import CODE, { LINES as SIZE } from './code.js';
const s = { came: 556, no: false, ex: false }, T = { ok: ['ok', 'في ميعاده'], late: ['warn', 'متأخر'], absent: ['bad', 'غايب'], excused: ['', 'بعذر'] };
const rule = (root) => { const go = mount(root, () => {
  const r = day({ start: 540, grace: 10, came: s.no ? null : s.came, excuse: s.ex, now: 1020 }), pc = (m) => (m - 510) / 90 * 100;
  return h('div.duo', h('div.stack', slide('وصل الساعة', s.came, 520, 600, 1, (v) => { s.came = v; s.no = false; go(); }, clock), h('label.chk', h('input', { type: 'checkbox', checked: s.no, 'data-k': 'no', onchange: (e) => { s.no = e.target.checked; go(); } }), 'مجاش خالص'), h('label.chk', h('input', { type: 'checkbox', checked: s.ex, 'data-k': 'ex', onchange: (e) => { s.ex = e.target.checked; go(); } }), 'معاه عذر مكتوب')),
    h('div.out', h('p', 'دقايق محسوبة عليه'), h('p.big', { role: 'status' }, num(r.late)), h('div.lane', { 'aria-hidden': 'true' }, h('i.gr', { css: { 'inset-inline-start': pc(540) + '%', width: 10 / 90 * 100 + '%' } }), s.no ? null : h('i.in', { css: { 'inset-inline-start': pc(s.came) + '%' } }), h('span', '9:00'), h('span', '10:00')), h('p.say', { class: T[r.state][0] }, T[r.state][1])));
}); go(); };
casePage(document.getElementById('app'), {
  bar: 'الشاشات دي لقطات حقيقية من Odoo 18 شغال على بيانات وهمية.', icon: h('img', { src: 'icon.png', alt: '', width: 128, height: 128 }), kicker: 'موديول لـ Odoo 18 Community',
  t: "مين جه متأخر ومين مجاش، وكشف الشهر جاهز للمرتبات", d: "كل وردية بسماحها، والوردية اللي بتعدي نص الليل محسوبة ليومها، والعذر بيتسجل بسببه.",
  facts: [[num(SIZE), 'سطر كود'], ['كل الاختبارات', 'ناجحة'], ['عربي وإنجليزي', 'بالكامل']],
  steps: STEPS, rule: { t: "بصمة موظف", d: "الوردية من 9 الصبح بسماح 10 دقايق. حرّك وقت الوصول.", view: rule }, files: CODE, tests: TESTS,
  testRun: 'اتشغلت على Odoo 18 وقاعدة PostgreSQL حقيقية، وكلها نجحت. تقدر تشغلها عندك بنفس الأمر اللي تحت.',
  get: { zip: 'shift_clock.zip', repo: 'https://github.com/androwgg/androw-portfolio/tree/main/odoo/shift_clock', d: 'محتاج Odoo 18 شغال عندك. الملف فيه الموديول ومعاه androw_desk اللي بيدّيه الشكل ده.',
    steps: [['فك الملف في فولدر الإضافات بتاعك، وضيفه في addons_path.', 'unzip shift_clock.zip -d /opt/odoo/custom'], ['ثبّت الموديول على قاعدة تجريبية الأول.', 'odoo-bin -d test -i shift_clock --addons-path=addons,/opt/odoo/custom'], ['شغّل الاختبارات.', 'odoo-bin -d test -u shift_clock --test-tags /shift_clock --stop-after-init']] },
  note: ['Odoo برنامج بيشتغل على سيرفر، فمينفعش يشتغل جوه الصفحة دي. اللي فوق لقطات حقيقية منه، والجزء التفاعلي نسخة صغيرة من نفس القاعدة مكتوبة للمتصفح.', 'الموديول نموذج شغال ومتجرب، بس لسه متركبش عند شركة. قبل الاستخدام الحقيقي لازم يتجرب على نسخة من بياناتك.', 'Odoo علامة تجارية لشركة Odoo S.A، ومفيش علاقة بيني وبينها.'],
});
