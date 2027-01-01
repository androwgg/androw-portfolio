// A job ad against what someone can do. Every line of the ad is asked or nice to have, and every skill needs a proof to count in full.
const clean = (t) => t.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[\u064b-\u0652]/g, '');
export const SKILLS = { JavaScript: 'javascript|جافاسكريبت|\\bjs\\b', TypeScript: 'typescript|تايب ?سكريبت', React: 'react(?! native)|رياكت', 'Next.js': 'next\\.?js', Vue: '\\bvue', 'Node.js': 'node\\.?js|نود', SQL: '\\bsql\\b|قواعد بيانات|postgres|mysql', Git: '\\bgit\\b|github|جيت', Docker: 'docker|دوكر', 'اختبارات': 'testing|unit test|اختبارات|playwright|jest', 'REST API': '\\bapis?\\b|rest', Figma: 'figma|فيجما', 'الإنجليزي': 'english|انجليزي', 'العمل مع فريق': 'scrum|agile|team|فريق', 'سهولة الوصول': 'accessibility|wcag|سهوله الوصول', Tailwind: 'tailwind', Python: 'python|بايثون', AWS: '\\baws\\b|cloud|سحاب' };
const RX = Object.entries(SKILLS).map(([k, v]) => [k, new RegExp(v)]);
const NICE = /(ميزه|يفضل|ويا ريت|ياريت|مش شرط|nice to have|plus|bonus|preferred)/;
/** [{ skill, must }] in the order of the ad. A heading such as "يفضل:" covers the lines under it. */
export function read(ad) {
  const out = new Map(); let nice = false;
  for (const raw of ad.split('\n')) { const l = clean(raw); if (!l.trim()) { nice = false; continue; } const here = NICE.test(l); if (here && /[:：]\s*$/.test(l)) nice = true; else if (/[:：]\s*$/.test(l)) nice = false;
    for (const [k, rx] of RX) if (rx.test(l)) { const must = !(here || nice); out.set(k, out.get(k) || must); } }
  return [...out].map(([skill, must]) => ({ skill, must }));
}
export const LV = ['معرفوش', 'بتعلّمه', 'عملت بيه حاجة'], PT = [0, 0.4, 1];
export function fit(need, me) {
  const rows = need.map((x) => ({ ...x, lv: me[x.skill] ?? 0 })), w = (x) => (x.must ? 3 : 1), all = rows.reduce((a, x) => a + w(x), 0), got = rows.reduce((a, x) => a + w(x) * PT[x.lv], 0), p = all ? Math.round(got / all * 100) : 0, gap = rows.filter((x) => x.must && !x.lv);
  return { rows, p, gap, must: rows.filter((x) => x.must).length, say: !rows.length ? 'wait' : p >= 70 && gap.length <= 1 ? 'go' : p >= 45 ? 'try' : 'no' };
}
export const SAMPLES = [['مطوّر واجهات', 'محتاجين مطوّر واجهات React\n\nالمطلوب:\n- خبرة في JavaScript وTypeScript\n- شغل حقيقي بـ React\n- التعامل مع REST API\n- Git والعمل مع فريق\n\nيفضل:\n- Next.js أو Tailwind\n- اختبارات بـ Playwright\n- إنجليزي كويس'], ['باك إند', 'Backend developer\n\nRequirements:\n- Node.js and SQL databases\n- Docker and AWS\n- Unit tests for every feature\n- English for daily meetings\n\nNice to have:\n- Python\n- TypeScript']];
export const seed = () => ({ v: 1, ad: SAMPLES[0][1], me: { JavaScript: 2, TypeScript: 1, React: 2, 'REST API': 2, Git: 2, Tailwind: 2, Figma: 1, 'الإنجليزي': 1, SQL: 1 } });
