import { h, ic, num } from '../_kit/kit.js';
import { casePage } from '../_kit/case.js?v=2';
import { calls } from '../_kit/api.js?v=1';
import { ICON, TESTS } from './page.js';
import CALLS from './calls.js';
import CODE from './code.js';
const chat = (c) => h('div.ch', h('p.me', c.body.question), h('div.bo', { class: c.res.refused ? 'no' : '' }, h('p', c.res.answer.replace(/\s*\[\d+\]/g, '')), c.res.sources.map((x) => h('blockquote', h('cite', ic('file'), x.title), x.text)), c.res.refused ? h('small', ic('user'), 'اتحوّل لموظف') : null));
casePage(document.getElementById('app'), {
  bar: 'متجر وسياسات وهمية. الإجابات متسجلة من المساعد وهو شغال.', icon: ICON(), kicker: 'RAG بـ Python وFastAPI',
  t: 'مساعد بيجاوب من سياسة المتجر، ولو مش عارف بيقول مش عارف', d: 'العميل بيسأل بالعامية، والمساعد بيدوّر في ملفات المتجر ويجاوب ومعاه الفقرة اللي خد منها. إجابة من غير مصدر مبتوصلش للعميل.',
  facts: [['16 من 16', 'سؤال رجعوا بالمصدر الصح'], [num(TESTS.length), 'اختبار ناجح'], ['موديل مفتوح', 'شغال على الجهاز من غير API مدفوع']],
  cta: 'شوف الإجابات', stage: () => calls(CALLS, (i, c) => chat(c), { reply: 'رد المساعد', label: 'أسئلة حقيقية وإجاباتها', real: 'الإجابات متسجلة من المساعد زي ما كتبها.' }), codeD: 'الملفات اللي فيها الفكرة، زي ما هي في المشروع.', files: CODE, tests: TESTS, testRun: 'اتشغلت كلها ونجحت.',
  note: ['المساعد محتاج سيرفر وموديل، فمينفعش يشتغل جوه الصفحة دي. الإجابات فوق اتسجلت منه وهو شغال على معالج عادي من غير كارت شاشة، وكل إجابة خدت من 8 لـ 26 ثانية.', 'الـ 16 سؤال اتكتبوا بعيد عن تطوير البحث. أول مرة رجع 15 صح، والسؤال الغلط كشف إن ملف الشحن مش كاتب إن أسوان من الصعيد، فاتضاف السطر.', 'الموديل صغير، فالمصدر صح بس الصياغة ساعات بتبقى غريبة، زي "مش يغطي" فوق. موديل أكبر بيحلها من غير ما يتغير سطر في الكود.'] });
