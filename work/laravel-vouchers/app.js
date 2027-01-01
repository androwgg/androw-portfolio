import { h, num } from '../_kit/kit.js';
import { casePage } from '../_kit/case.js?v=2';
import { calls, race, say } from '../_kit/api.js?v=1';
import { ICON, TESTS } from './page.js';
import CALLS from './calls.js';
import CODE from './code.js';
const V = CALLS[0].res, LEFT = [500, 320, 320, 320, null, null];
const card = (left, cls) => h('div.gc', { class: cls }, h('div.gc-l', h('span', 'كارت هدية'), h('strong', V.buyer), h('bdi', { dir: 'ltr' }, V.code), h('small', `لحد ${V.expires_on}`)), h('div.gc-r', left == null ? h('b', '••••') : h('b', num(left)), h('small', 'جنيه')));
const scene = (i, c) => i === 4 ? race(c.n, c.res.answers[201], 'دفعوا 100 جنيه', 'اترفضوا') : h('div.gs', card(LEFT[i], i === 5 ? 'lock' : ''), h('div.bar', h('i', { css: { '--w': (LEFT[i] || 0) / 500 } })),
  [say('ok', 'الكارت جاهز. هدى تقدر تبعت الكود لأي حد.'), say('ok', 'اتدفع 180 جنيه من الأوردر A-2071. الباقي 320.'), say('ok', 'نفس الأوردر، فنفس الإيصال. الباقي لسه 320.'), say('no', 'الأوردر ده اتدفع قبل كده بمبلغ تاني.'), null, say('no', 'مفيش مفتاح المحل، فمفيش أي بيانات بتخرج.')][i]);
casePage(document.getElementById('app'), {
  bar: 'كارت وعملاء وهميين. الردود متسجلة من السيرفر الحقيقي.', icon: ICON(), kicker: 'API بـ Laravel 13 وPHP 8.3',
  t: 'كارت الهدية ميتصرفش مرتين، حتى لو 20 كاشير داسوا مع بعض', d: 'المحل بيبيع كروت هدايا، والكاشير بيخصم منها في كل فرع. المشكلة بتبدأ لما النت يقطع أو اتنين يدفعوا في نفس الثانية.',
  facts: [[num(TESTS.length), 'اختبارات ناجحة'], ['PostgreSQL', 'قاعدة البيانات'], ['20', 'كاشير في نفس اللحظة']],
  stage: () => calls(CALLS, scene), codeD: 'الملفات اللي فيها القاعدة نفسها، زي ما هي في المشروع.', files: CODE, tests: TESTS, testRun: 'اتشغلت كلها ونجحت.',
  note: ['ده سيرفر، ومينفعش يشتغل جوه صفحة ثابتة زي دي. اللي فوق طلبات حقيقية اتبعتت للسيرفر وهو شغال، وردودها زي ما رجعت.', 'المشروع نموذج، مش شغال عند عميل. ناقصه للتشغيل الفعلي: لوحة للإدارة، ومفتاح لكل فرع بدل مفتاح واحد للمحل.'] });
