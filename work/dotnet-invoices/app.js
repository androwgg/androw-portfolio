import { h, num } from '../_kit/kit.js';
import { casePage } from '../_kit/case.js?v=2';
import { calls, say } from '../_kit/api.js?v=1';
import { ICON, TESTS } from './page.js';
import CALLS from './calls.js';
import CODE from './code.js';
const m = (n) => h('bdi', { dir: 'ltr' }, Number(n).toLocaleString('en-US', { minimumFractionDigits: 2 }));
const paper = (v) => h('div.pp', { class: v.corrects ? 'cn' : '' }, h('header', h('strong', v.corrects ? 'إشعار خصم' : 'فاتورة ضريبية'), h('bdi', { dir: 'ltr' }, v.number)), h('p', v.customer, v.corrects ? [' ، بيلغي ', h('bdi', { dir: 'ltr' }, v.corrects)] : null),
  h('table', h('thead', h('tr', ['الصنف', 'الكمية', 'الصافي', 'الضريبة'].map((t) => h('th', { scope: 'col' }, t)))), h('tbody', v.lines.map((l) => h('tr', h('td', l.item), h('td', h('bdi', { dir: 'ltr' }, num(l.quantity))), h('td', m(l.net)), h('td', m(l.tax)))))), h('footer', h('span', 'الإجمالي'), h('b', m(v.total))));
const S = [(c) => paper(c.res), () => h('div.pp.wrong', h('header', h('strong', 'فاتورة ضريبية'), h('span', 'لسه ماخدتش رقم')), h('p.er', 'اسم العميل فاضي'), h('table', h('tbody', h('tr', h('td', 'قلم'), h('td.er', 'الكمية 0'), h('td', '5.00')))), h('footer', h('span', 'مفيش رقم اتحرق على فاتورة مرفوضة'))),
  (c) => h('div', h('ol.nbs', Array.from({ length: c.n }, (_, i) => h('li', { css: { '--i': i } }, num(i + 2)))), say('ok', `${c.res.after.different} فاتورة، من ${c.res.after.first.slice(5)} لـ ${c.res.after.last.slice(5)}، من غير رقم ناقص ولا مكرر.`)), (c) => paper(c.res), () => h('div', paper(CALLS[3].res), say('no', 'الفاتورة دي اتلغت قبل كده.'))];
casePage(document.getElementById('app'), {
  bar: 'عملاء وأصناف وهمية. الردود متسجلة من السيرفر الحقيقي.', icon: ICON(), kicker: 'API بـ C# و.NET 8',
  t: 'أرقام الفواتير ورا بعض، حتى لو 25 واحد طلّعوا فاتورة مع بعض', d: 'الضرايب مبتقبلش رقم ناقص في النص، ولا فاتورة اتمسحت. فهنا الرقم بيتحجز مع الفاتورة نفسها، والغلط بيتصلح بإشعار خصم.',
  facts: [['9', 'حالات اختبار ناجحة'], ['إشعار خصم', 'بدل المسح'], ['بتوقيت القاهرة', 'السلسلة بتبدأ من جديد كل سنة']],
  stage: () => calls(CALLS, (i, c) => S[i](c)), codeD: 'الملفات اللي فيها القاعدة نفسها، زي ما هي في المشروع.', files: CODE, tests: TESTS, testRun: 'اتشغلت كلها ونجحت. اختبار التقريب بيتكرر على أكتر من رقم، فالعدد 9 حالات.',
  note: ['ده سيرفر، ومينفعش يشتغل جوه صفحة ثابتة زي دي. اللي فوق طلبات حقيقية اتبعتت له وهو شغال، وردودها زي ما رجعت.', 'المشروع نموذج ومش مربوط بمنظومة الفاتورة الإلكترونية لمصلحة الضرايب. الربط محتاج تسجيل الشركة وتوقيع إلكتروني.'] });
