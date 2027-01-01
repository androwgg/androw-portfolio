import { h, ic, num } from '../_kit/kit.js';
import { casePage } from '../_kit/case.js?v=2';
import { calls } from '../_kit/api.js?v=1';
import { ICON, TESTS } from './page.js';
import CALLS from './calls.js';
import CODE from './code.js';
const ALL = TESTS.map(([id]) => id), AR = Object.fromEntries(TESTS);
const scene = (i, c) => h('div.pw', i ? h('div.bug', h('span', 'الغلطة'), h('strong', c.d)) : h('div.shs', [['1', 'بيختار الوزن'], ['2', 'الكيس والحساب'], ['3', 'الطلب اتسجل']].map(([n, t]) => h('figure', h('img', { src: `shots/${n}.webp`, alt: t, width: 412, height: 839, loading: 'lazy', decoding: 'async' })))),
  h('ul.gr', ALL.map((id) => { const hit = c.by.includes(id); return h('li', { class: hit ? 'hit' : '' }, ic(hit ? 'alert' : 'check'), AR[id]); })));
casePage(document.getElementById('app'), {
  bar: 'الاختبارات اتشغلت على متجر العطارة اللي في الموقع ده.', icon: ICON(), kicker: 'اختبارات متصفح بـ Playwright وTypeScript',
  t: 'زرعت 8 غلطات في المتجر، والاختبارات مسكت الـ 8', d: 'الاختبارات بتفتح المتجر في متصفح حقيقي وتشتري زي العميل، على كمبيوتر وموبايل. وعشان أتأكد إنها بتشوف فعلًا، خرّبت المتجر بإيدي.',
  facts: [['19', 'اختبار ناجح على المتجر السليم'], ['8 من 8', 'غلطات اتمسكت'], ['7 ثواني', 'للمجموعة كلها']],
  cta: 'شوف الغلطات', stage: () => calls(CALLS, scene, { ask: 'اللي اتغير في المتجر', reply: 'النتيجة', label: 'المتجر السليم والغلطات المزروعة', real: 'النتايج متسجلة من تشغيل الاختبارات فعلًا.' }),
  codeD: 'الملفات زي ما هي في المشروع.', files: CODE, tests: TESTS, testRun: 'كل اختبار بيشتغل على شاشة كمبيوتر وشاشة موبايل، ما عدا الكيبورد لأن الموبايل معندوش زرار Tab.',
  note: ['الاختبارات اتشغلت على Chromium بس. سفاري وفايرفوكس محتاجين يتضافوا في الإعدادات، والكود جاهز لهم.', 'الغلطات بتتزرع في نسخة بتوصل للمتصفح وقت الاختبار. المتجر اللي في الموقع متغيرش فيه حاجة.'] });
