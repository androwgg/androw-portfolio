import { h, num, mount } from '../_kit/kit.js';
import { casePage } from '../_kit/case.js?v=1';
import { seed, arrive, next, call } from './logic.js';
import { STEPS, TESTS } from './page.js';
import CODE, { LINES as SIZE } from './code.js';
let l = seed(); const ST = { waiting: 'مستني', in: 'عند الدكتور', done: 'خلص' };
const rule = (root) => { const go = mount(root, () => {
  const now = l.find((x) => x.st === 'in'), nx = next(l);
  return h('div.duo', h('div', l.map((x, i) => h('div.ln.pt', h('span', h('b', x.n), h('small.mut', ' حاجز ' + x.at)), x.st === 'booked' ? h('button.btn', { type: 'button', 'data-k': 'a' + i, onclick: () => { arrive(l, i); go(); } }, 'وصل') : h('span.badge', `رقم ${x.no}، ${ST[x.st]}`)))),
    h('div.out.door', h('p', 'جوه دلوقت'), h('p.big', { role: 'status', class: now ? '' : 'word' }, now ? num(now.no) : 'فاضي'), h('button.btn.p.w', { type: 'button', 'data-k': 'call', disabled: !nx, onclick: () => { call(l); go(); } }, nx ? 'نداء رقم ' + nx.no : 'محدش مستني'), h('button.btn.g', { type: 'button', 'data-k': 'again', onclick: () => { l = seed(); go(); } }, 'ابدأ اليوم من الأول')));
}); go(); };
casePage(document.getElementById('app'), {
  bar: 'الشاشات دي لقطات حقيقية من Odoo 18 شغال على بيانات وهمية.', icon: h('img', { src: 'icon.png', alt: '', width: 128, height: 128 }), kicker: 'موديول لـ Odoo 18 Community',
  t: "دور العيادة ماشي لوحده، والمريض شايف رقمه", d: "حجز من غير تعارض، رقم لكل مريض يوم ما يوصل، وشاشة في الانتظار بتقول مين جوه ومين اللي بعده.",
  facts: [[num(SIZE), 'سطر كود'], ['كل الاختبارات', 'ناجحة'], ['عربي وإنجليزي', 'بالكامل']],
  steps: STEPS, rule: { t: "شغّل الاستقبال دقيقة", d: "دوس على اللي وصل، وشوف الرقم بيتاخد بترتيب الوصول مش بترتيب الحجز.", view: rule }, files: CODE, tests: TESTS,
  testRun: 'اتشغلت على Odoo 18 وقاعدة PostgreSQL حقيقية، وكلها نجحت. تقدر تشغلها عندك بنفس الأمر اللي تحت.',
  get: { zip: 'clinic_queue.zip', repo: 'https://github.com/androwgg/androw-portfolio/tree/main/odoo/clinic_queue', d: 'محتاج Odoo 18 شغال عندك. الملف فيه الموديول ومعاه androw_desk اللي بيدّيه الشكل ده.',
    steps: [['فك الملف في فولدر الإضافات بتاعك، وضيفه في addons_path.', 'unzip clinic_queue.zip -d /opt/odoo/custom'], ['ثبّت الموديول على قاعدة تجريبية الأول.', 'odoo-bin -d test -i clinic_queue --addons-path=addons,/opt/odoo/custom'], ['شغّل الاختبارات.', 'odoo-bin -d test -u clinic_queue --test-tags /clinic_queue --stop-after-init']] },
  note: ['Odoo برنامج بيشتغل على سيرفر، فمينفعش يشتغل جوه الصفحة دي. اللي فوق لقطات حقيقية منه، والجزء التفاعلي نسخة صغيرة من نفس القاعدة مكتوبة للمتصفح.', 'الموديول نموذج شغال ومتجرب، بس لسه متركبش عند شركة. قبل الاستخدام الحقيقي لازم يتجرب على نسخة من بياناتك.', 'Odoo علامة تجارية لشركة Odoo S.A، ومفيش علاقة بيني وبينها.'],
});
