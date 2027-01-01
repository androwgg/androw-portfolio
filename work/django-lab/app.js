import { h, ic, num } from '../_kit/kit.js';
import { casePage } from '../_kit/case.js?v=2';
import { calls, say } from '../_kit/api.js?v=1';
import { ICON, TESTS } from './page.js';
import CALLS from './calls.js';
import CODE from './code.js';
const WORD = { high: 'أعلى من الطبيعي', low: 'أقل من الطبيعي', normal: 'طبيعي' };
const range = (v) => { const [lo, hi] = v.normal.split(' - ').map(Number), w = hi - lo, a = lo - w, at = Math.max(2, Math.min(98, (v.amount - a) / (3 * w) * 100)); return h('li', { class: v.flag }, h('div', h('strong', v.test), h('b', num(v.amount, 1), ' ', h('small', h('bdi', { dir: 'ltr' }, v.unit)))), h('div.rg', { role: 'img', 'aria-label': `الطبيعي من ${lo} لـ ${hi}` }, h('i', { css: { '--x': at + '%' } })), h('small', h('bdi', { dir: 'ltr' }, `${lo} - ${hi}`), ' الطبيعي، ', h('span', WORD[v.flag]))); };
const sheet = (r, signed) => h('div.sh', h('header', h('strong', r.patient), h('span', `تحليل رقم ${r.id}`)), h('ul', r.values.map(range)), h('footer', { class: signed ? 'on' : '' }, signed ? ['وقّع عليه ', h('em', r.signed_by)] : 'مستني توقيع الدكتور'));
const shut = (icon, t, d) => h('div.sht', ic(icon), h('strong', t), h('p', d)), R = CALLS[1].res;
const S = [() => shut('clock', 'لسه مفيش نتايج', 'التحليل موجود في المعمل، بس مش هيظهر لمنى غير لما دكتور يوقّع.'), () => sheet(R, true), () => h('div', sheet(R, true), say('ok', 'الرقم لوحده مش بيفهّم حد، فمعاه حدّه الطبيعي.')), () => shut('lock', 'مفيش تحليل بالرقم ده', 'مش بنقوله "ممنوع"، لأن دي لوحدها معلومة عن مريض تاني.'),
  () => shut('link', 'الرابط جاهز لـ 48 ساعة', 'منى بس اللي تقدر تعمله. المعمل نفسه ميقدرش يبعت نتيجتها لحد.'), () => h('div', sheet(CALLS[5].res, true), say('ok', 'نفس النتيجة، ومن غير ما الدكتور التاني يعمل حساب.'))];
casePage(document.getElementById('app'), {
  bar: 'مرضى ونتايج وهمية. الردود متسجلة من السيرفر الحقيقي.', icon: ICON(), kicker: 'API بـ Django 6.1',
  t: 'نتيجة التحليل توصل لصاحبها بس، وبعد توقيع الدكتور', d: 'معمل بيبعت النتايج على الموبايل بدل الورق. أصعب حاجة هنا مش عرض الرقم، أصعب حاجة إن محدش تاني يشوفه.',
  facts: [[num(TESTS.length), 'اختبارات ناجحة'], ['48 ساعة', 'عمر رابط المشاركة'], ['4 استعلامات', 'لقايمة فيها 20 تحليل']],
  stage: () => calls(CALLS, (i) => S[i]()), codeD: 'الملفات اللي فيها القاعدة نفسها، زي ما هي في المشروع.', files: CODE, tests: TESTS, testRun: 'اتشغلت كلها ونجحت على قاعدة PostgreSQL حقيقية.',
  note: ['ده سيرفر، ومينفعش يشتغل جوه صفحة ثابتة زي دي. اللي فوق طلبات حقيقية اتبعتت له وهو شغال، وردودها زي ما رجعت. الرموز السرية متغطية.', 'المشروع نموذج. قبل ما يشيل بيانات مرضى حقيقية محتاج مراجعة قانون حماية البيانات، وتسجيل مين فتح إيه ومتى.'] });
