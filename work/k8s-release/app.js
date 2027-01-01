import { h, s, num } from '../_kit/kit.js';
import { casePage } from '../_kit/case.js?v=2';
import { calls } from '../_kit/api.js?v=1';
import { ICON, TESTS } from './page.js';
import CALLS from './calls.js';
import CODE from './code.js';
const KEY = [['v1', 'النسخة القديمة'], ['v2', 'النسخة الجديدة'], ['f', 'طلبات وقعت']];
function chart(run) { // one column a second, 100 requests each
  const n = 30, W = 600, H = 210, w = W / n;
  const sum = (k) => run.reduce((a, x) => a + (k === 'f' ? x.failed : x.ok?.[k] || 0), 0), bad = sum('f');
  return h('div.kc', h('p.kt', { class: bad ? 'lost' : '' }, h('b', num(bad)), h('span', bad ? `طلب وقعوا من ${num(sum('v1') + sum('v2') + bad)}` : `طلب وقعوا، و${num(sum('v1') + sum('v2'))} وصلوا`)),
    s('svg', { viewBox: `0 0 ${W} ${H + 4}`, role: 'img', 'aria-label': `الطلبات في كل ثانية. وقع ${bad} طلب.` }, run.slice(0, n).map((x, i) => { let y = H; return KEY.map(([k]) => { const v = k === 'f' ? x.failed : x.ok?.[k] || 0, a = Math.min(H, v / 101 * H); if (!a) return null; y -= a; return s('rect', { class: k, x: i * w + 1.5, y, width: w - 3, height: a }); }); })),
    h('ul.kl', KEY.filter(([k]) => sum(k)).map(([k, t]) => h('li', h('i', { class: k }), t)), h('li.ax', '100 طلب في الثانية، 30 ثانية')));
}
const pods = (list, ...t) => h('div', h('ul.pd', list.map(([v, ok]) => h('li', { class: ok ? v : 'wait' }, h('b', v), h('small', ok ? 'شغالة' : 'مش جاهزة')))), h('p.ap-say', t));
casePage(document.getElementById('app'), {
  bar: 'اتجرّب على كلاستر Kubernetes حقيقي شغال على جهاز واحد.', icon: ICON(), kicker: 'Kubernetes وDocker وTerraform',
  t: 'نزّل نسخة جديدة والناس بتشتري، ومحدش يحس', d: 'نفس البرنامج ونفس التحديث مرتين، و100 طلب في الثانية شغالين طول الوقت. الفرق في كام سطر إعدادات بس.',
  facts: [['251 طلب', 'وقعوا بالإعداد المهمل'], ['0', 'وقعوا بالإعداد المظبوط'], ['8.4 ميجا', 'حجم الصورة كلها']],
  cta: 'شوف الفرق', stage: () => calls(CALLS, (i, c) => c.run ? chart(c.run) : pods([['v2', 1], ['v2', 1], ['v2', 1], ['v3', 0]], 'النسخة المعطوبة اتفتحت جنبهم، بس محدش اتبعت لها.'), { ask: 'الأمر', reply: 'اللي حصل', label: 'تجارب التحديث', none: '# من غير محتوى', real: 'الأرقام متقاسة من برنامج بيبعت طلبات حقيقية وقت التحديث.' }),
  codeT: 'الإعدادات نفسها', codeD: 'الملفات زي ما هي في المشروع.', files: CODE, tests: TESTS, testRun: 'كل نقطة دي اتجربت على الكلاستر وشغالة.',
  note: ['الكلاستر كان على جهاز واحد مش على سحابة، فالأرقام بتثبت إن الإعداد صح، مش بتقيس سرعة شركة كبيرة.', 'النسخة "المهملة" معمولة للمقارنة: من غير فحص جاهزية، وبتقفل أول ما يتقالها اقفلي. ده شكل أول نشر عند ناس كتير.'] });
