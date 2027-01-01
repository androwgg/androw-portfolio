import { h, ic, num } from '../_kit/kit.js';
import { casePage } from '../_kit/case.js?v=2';
import { calls, race, say } from '../_kit/api.js?v=1';
import { ICON, TESTS } from './page.js';
import CALLS from './calls.js';
import CODE from './code.js';
const till = (who, n) => h('li', h('span', who), h('b', num(n)), h('small', 'سماعة في المعادي'));
const tills = (n, ...t) => h('div', h('ul.tl', ['كاشير 1', 'كاشير 2', 'الموقع'].map((w) => till(w, n))), t);
const S = [() => tills(40, say('ok', 'الـ 3 شاشات اتغيروا لوحدهم.')), () => tills(37, say('ok', 'اتباعوا 3 من كاشير 1، والموقع عرف في نفس اللحظة.')), () => tills(37, say('no', 'حد طلب 90. الموجود 37، فمتباعش حاجة.')), (c) => race(c.n, c.res.answers[201], 'اشتروا', 'اتقالهم خلص'),
  () => h('div.ev', h('ol', CALLS[4].res.match(/\{.*\}/g).map((x) => JSON.parse(x)).map((e) => h('li', h('b', num(e.seq)), h('span', e.delta > 0 ? `دخل ${num(e.delta)}` : `اتباع ${num(-e.delta)}`), h('strong', num(e.stock))))), say('ok', 'لو الشاشة فصلت عند رقم 2، بترجع تكمّل من رقم 3.'))];
casePage(document.getElementById('app'), {
  bar: 'فرع وصنف وهميين. الردود متسجلة من السيرفر الحقيقي.', icon: ICON(), kicker: 'خدمة بـ Go، من غير أي مكتبة خارجية',
  t: '200 مشتري على 37 سماعة، فاتباع 37 بالظبط', d: 'المخزون رقم واحد بيتغير على كل شاشات الفروع والموقع في نفس اللحظة. مفيش بيعة زيادة، ومفيش زرار "تحديث".',
  facts: [[num(TESTS.length), 'اختبارات ناجحة'], ['200', 'بيعة في نفس اللحظة'], ['بث مباشر', 'بيكمّل لو النت قطع']],
  stage: () => calls(CALLS, (i, c) => S[i](c)), codeD: 'الملفات اللي فيها الفكرة، زي ما هي في المشروع.', files: CODE, tests: TESTS, testRun: 'اتشغلت كلها ونجحت مع كاشف تعارض الخيوط بتاع Go.',
  note: ['ده سيرفر، ومينفعش يشتغل جوه صفحة ثابتة زي دي. اللي فوق طلبات حقيقية اتبعتت له وهو شغال، وردودها زي ما رجعت. من البث المباشر ظاهر أول 4 تغييرات بس.', 'الأرقام في النموذج ده في الذاكرة. للتشغيل الفعلي لازم تتحفظ في قاعدة بيانات عشان متضيعش لو السيرفر وقف.'] });
