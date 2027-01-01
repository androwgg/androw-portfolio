import { h, ic, num } from '../_kit/kit.js';
import { casePage } from '../_kit/case.js?v=2';
import { calls, race, say } from '../_kit/api.js?v=1';
import { ICON, TESTS } from './page.js';
import CALLS from './calls.js';
import CODE from './code.js';
const acc = (who, no, bal, dir) => h('div.ac', { class: dir }, h('span', who), h('b', num(bal)), h('small', h('bdi', { dir: 'ltr' }, no), '، جنيه'));
const pair = (a, b, amount, state, ...line) => h('div', h('div.tr', acc('منى عادل', 'EG-1001', a, 'from'), h('div.go', { class: state }, h('b', amount), ic(state === 'no' ? 'x' : 'next')), acc('كريم سامي', 'EG-1002', b, 'to')), say(state === 'no' ? 'no' : 'ok', line));
const S = [() => pair(4250, 950, '750', '', 'الفلوس خرجت من هنا ودخلت هنا في خطوة واحدة.'), () => pair(4250, 950, 'نفس الإيصال', '', 'التطبيق بعت تاني لأن النت قطع. محصلش تحويل جديد.'), () => pair(4250, 950, '900', 'no', 'المفتاح ده بتاع تحويل تاني، فاترفض.'), null,
  () => pair(5150, 50, '2,500', 'no', 'منى حوّلت 750 النهارده، و2,500 كمان يعدّوا حد الـ 3,000.'), () => pair(5150, 50, '0', 'no', 'ناقص الحساب اللي هيتخصم منه، والمبلغ لازم يكون جنيه على الأقل.')];
casePage(document.getElementById('app'), {
  bar: 'حسابات وهمية. الردود متسجلة من السيرفر الحقيقي.', icon: ICON(), kicker: 'API بـ Java 21 وSpring Boot',
  t: '30 تحويل في نفس اللحظة، والرصيد عمره ما نزل تحت الصفر', d: 'تحويل فلوس بين حسابات: لا جنيه يضيع، ولا تحويل يتكرر، ولا اتنين بيحوّلوا لبعض يوقفوا بعض.',
  facts: [[num(TESTS.length), 'اختبارات ناجحة'], ['PostgreSQL', 'قاعدة البيانات'], ['3,000 جنيه', 'حد اليوم في المثال']],
  stage: () => calls(CALLS, (i, c) => i === 3 ? race(c.n, c.res.answers[201], 'تحويلات عدّت', 'اترفضوا') : S[i]()), codeD: 'الملفات اللي فيها القاعدة نفسها، زي ما هي في المشروع.', files: CODE, tests: TESTS, testRun: 'اتشغلت كلها ونجحت على قاعدة PostgreSQL حقيقية.',
  note: ['ده سيرفر، ومينفعش يشتغل جوه صفحة ثابتة زي دي. اللي فوق طلبات حقيقية اتبعتت له وهو شغال، وردودها زي ما رجعت.', 'المشروع نموذج بيوضح إزاي الفلوس بتتحرك صح. مش بنك ومش مرتبط ببنك، وناقصه تسجيل الدخول والصلاحيات قبل أي استخدام فعلي.'] });
