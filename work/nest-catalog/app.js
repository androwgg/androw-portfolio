import { h, num } from '../_kit/kit.js';
import { casePage } from '../_kit/case.js?v=2';
import { calls, say } from '../_kit/api.js?v=1';
import { ICON, TESTS } from './page.js';
import CALLS from './calls.js';
import CODE from './code.js';
const AR = { Notebook: 'كشكول', Pen: 'قلم', Ruler: 'مسطرة', Stapler: 'دباسة', Folder: 'ملف' }, NAME = (t) => t.replace(/^\w+/, (w) => AR[w] || w), pic = (t) => h('i.pi', { class: t.split(' ')[0].toLowerCase(), 'aria-hidden': 'true' });
const shelf = (c, row) => h('ul.sf', c.res.data.products.edges.map(({ node: x }) => h('li', pic(x.name), h('strong', NAME(x.name)), row(x))));
const one = (n, ...t) => h('div', h('ul.sf.one', h('li', pic('Stapler'), h('strong', 'دباسة 1'), h('b', num(n), h('small', ' في المخزن')))), t);
const S = [(c) => h('div', shelf(c, (x) => h('b', num(x.price), h('small', ' جنيه'))), say('ok', '3 من 60 منتج. الشاشة خدت اللي هتعرضه بس.')), (c) => h('div', shelf(c, (x) => h('b', num(x.stock), h('small', ' قطعة'))), say('ok', 'كمّل من بعد آخر منتج شافه.')), () => one(19, say('ok', 'كان 21 واتسحب 2.')), () => one(19, say('no', 'طلب 9,999. الموجود 19، فمتخصمش حاجة.')), () => h('div', h('div.stk', { 'aria-hidden': 'true' }, Array.from({ length: 10 }, (_, i) => h('i', { class: i < 1 ? 'y' : '' }))), say('no', 'طلب 500 مرة واحدة. السيرفر بيدي 50 في المرة بالكتير.'))];
casePage(document.getElementById('app'), {
  bar: 'منتجات وهمية. الردود متسجلة من السيرفر الحقيقي.', icon: ICON(), kicker: 'GraphQL بـ NestJS وTypeScript',
  t: 'التطبيق يطلب اللي هيعرضه بس، والسيرفر ميتعبش', d: 'كتالوج منتجات للموبايل والموقع من نفس المكان. 50 منتج بمورّديهم كانوا ممكن يبقوا 51 سؤال لقاعدة البيانات، هنا سؤالين.',
  facts: [[num(TESTS.length), 'اختبارات ناجحة'], ['2', 'سؤال لقاعدة البيانات بدل 51'], ['50', 'منتج بالكتير في الطلب']],
  stage: () => calls(CALLS, (i, c) => S[i](c)), codeD: 'الملفات اللي فيها الفكرة، زي ما هي في المشروع.', files: CODE, tests: TESTS, testRun: 'اتشغلت كلها ونجحت.',
  note: ['ده سيرفر، ومينفعش يشتغل جوه صفحة ثابتة زي دي. اللي فوق طلبات حقيقية اتبعتت له وهو شغال، وردودها زي ما رجعت.', 'البيانات في النموذج ده في الذاكرة، مش في قاعدة بيانات، والمخزن بيعدّ كام مرة اتسأل عشان الاختبار يثبت الرقم.'] });
