// Writes one sample as a standalone project: node tools/export.mjs <out-dir> <slug>...
// Bundles the shared kit, only the fonts the sample uses, its tests, a screenshot and a README.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), [out, ...slugs] = process.argv.slice(2), R = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const P = JSON.parse(R('tools/projects.json')), HOME = 'https://androwgg.github.io/androw-portfolio/#work', T = R('tools/test.mjs').split('\n');
const TYPE = { auto: 'أتمتة', app: 'تطبيق أو منصة', store: 'متجر', screen: 'شاشة أو جهاز', tool: 'أداة تصميم وحساب', learn: 'تعليم', game: 'لعبة', doc: 'مستند جاهز للطباعة', dash: 'لوحة متابعة', calc: 'حاسبة', media: 'أداة صوت وصورة', system: 'سيستم', site: 'موقع', db: 'قاعدة بيانات', sec: 'أمن سيبراني', ai: 'ذكاء اصطناعي على الجهاز', agri: 'زراعة', map: 'خرايط ومشاوير', three: 'عرض 3D', access: 'سهولة الوصول', widget: 'إضافة لموقع', iot: 'أجهزة ذكية', sim: 'محاكاة', tour: 'سياحة وتراث', hr: 'توظيف وموظفين', dev: 'أداة مبرمجين', art: 'فن وزخرفة', odoo: 'موديول Odoo', stack: 'مشروع بتقنية من إعلانات الوظايف' };
const LIVE = {
  auto: 'الرسايل هنا محاكاة جوه الصفحة. النسخة الحقيقية محتاجة سيرفر وقاعدة بيانات، ولو فيها واتساب فمحتاجة حساب WhatsApp Business API مفعّل.',
  app: 'الشاشات كلها شغالة على بيانات المتصفح. النسخة الحقيقية محتاجة سيرفر وقاعدة بيانات وتسجيل دخول بصلاحيات لكل دور، وبوابة دفع لو فيها دفع.',
  store: 'الطلب مبيتبعتش لحد. النسخة الحقيقية محتاجة سيرفر للطلبات والمخزون، والسعر النهائي يتحسب عليه مش في المتصفح، وبوابة دفع.',
  screen: 'الشاشات هنا في صفحة واحدة. النسخة الحقيقية محتاجة سيرفر يربط الأجهزة ببعض لحظة بلحظة، وتابلت أو تلفزيون، وتوصيل الأجهزة (طابعة، حساس، ماكينة كارت) حسب المكان.',
  tool: 'الحسبة شغالة في المتصفح والأسعار أمثلة. النسخة الحقيقية محتاجة أسعار ومقاسات المحل نفسه، وسيرفر لو الطلبات هتتبعت أو تتحفظ عندك.',
  learn: 'التقدم محفوظ في المتصفح ده بس. النسخة الحقيقية محتاجة محتوى كامل متراجع، وحسابات لو التقدم هيتنقل بين الأجهزة.',
  game: 'اللعبة كاملة وشغالة من غير سيرفر، والنتيجة محفوظة في المتصفح ده بس. لوحة متصدرين بين الناس محتاجة سيرفر.',
  doc: 'الورقة بتتطبع أو تتحفظ PDF من المتصفح. النسخة الحقيقية محتاجة بيانات نشاطك وشكله، وسيرفر لو الأرقام لازم تتسلسل بين كذا جهاز، ومراجعة محامي للعقود.',
  dash: 'الأرقام هنا أمثلة ثابتة. النسخة الحقيقية محتاجة مصدر البيانات (شيت أو سيستم أو حساس) وسيرفر يقراها، وتسجيل دخول.',
  calc: 'الحسبة شغالة في المتصفح والأسعار أمثلة. النسخة الحقيقية محتاجة أسعارك ومعدلاتك انت، والنتيجة تقديرية مش بديل عن مختص.',
  media: 'الشغل كله بيتم في المتصفح والملفات مبتترفعش. النسخة الحقيقية محتاجة سيرفر بس لو عايز تحفظ الشغل أو تشاركه.',
  system: 'البيانات محفوظة في المتصفح ده بس. النسخة الحقيقية محتاجة سيرفر وقاعدة بيانات ونسخ احتياطي وتسجيل دخول بصلاحيات.',
  site: 'النماذج والحاسبات شغالة في المتصفح والطلب مبيتبعتش. قبل النشر: بيانات النشاط الحقيقية، ربط استقبال الطلبات، وصفحة خصوصية.',
  db: 'قاعدة البيانات هنا SQLite حقيقية شغالة جوه المتصفح على بيانات وهمية. النسخة الحقيقية محتاجة قاعدة بيانات على سيرفر ونسخ احتياطي وتسجيل دخول بصلاحيات.',
  sec: 'للتوعية والفحص الدفاعي بس، وكل الأمثلة وهمية. الأداة مش بديل عن مراجعة أمنية كاملة، ومتتستخدمش غير على حاجة بتاعتك أو معاك إذن تفحصها.',
  ai: 'النموذج بيتدرب ويشتغل في المتصفح على بيانات وهمية. النسخة الحقيقية محتاجة بيانات نشاطك، وقياس دقة عليها قبل أي قرار.',
  agri: 'الحسبة تقديرية والأسعار أمثلة. النسخة الحقيقية محتاجة تحليل التربة والمية وأسعار المنطقة، ورأي مهندس زراعي.',
  map: 'الخريطة هنا مدينة مرسومة مش خريطة حقيقية. النسخة الحقيقية محتاجة خدمة خرايط وعناوين العملاء، وGPS من موبايل السواق لو فيه تتبع.',
  three: 'المجسم مرسوم بالمتصفح من غير مكتبات. النسخة الحقيقية محتاجة مقاسات منتجاتك وألوانها وأسعارها.',
  access: 'الأداة شغالة في المتصفح ده بس. النسخة الحقيقية محتاجة تجربة مع ناس هتستخدمها فعلًا، ومش بديل عن مختص.',
  widget: 'الإضافة شغالة لوحدها في الصفحة دي. التركيب على موقعك محتاج ربط بأسعارك ومواعيدك ورقمك الحقيقي.',
  iot: 'القراءات هنا محاكاة. النسخة الحقيقية محتاجة حساسات أو أجهزة فعلية وسيرفر يستقبل قراءاتها، وأي توصيل كهربا يعمله فني.',
  sim: 'نموذج مبسّط للفهم والتجربة. قبل أي قرار حقيقي لازم يتظبط على أرقام مكانك ويتراجع مع مختص.',
  tour: 'الأسعار والمواعيد أمثلة. النسخة الحقيقية محتاجة بيانات النشاط وربط الحجز، ومراجعة المعلومات التاريخية مع مرشد.',
  hr: 'الأسماء والمرتبات وهمية. النسخة الحقيقية محتاجة سيرفر بصلاحيات، ومراجعة لايحة الشركة ومحامي عمالي.',
  dev: 'الأداة كاملة وشغالة في المتصفح، ومفيش بيانات بتتبعت لأي مكان.',
  art: 'الرسم بيتولد في المتصفح، والملف اللي بتحمّله بتاعك. للتصنيع أو الطباعة الكبيرة اعمل عينة الأول.',
  odoo: 'الصفحة دي شرح ولقطات. الموديول نفسه محتاج Odoo 18 شغال، ولازم يتجرب على نسخة من بياناتك الأول.',
  stack: 'مشروع صغير كامل للتقنية. قبل الاستخدام الحقيقي محتاج تسجيل دخول ومراقبة ونسخ احتياطي حسب المكان.' };
// the in-memory database helpers of test.mjs, pointed at the exported kit
const line = T.find((l) => l.startsWith('const SQL = ')), CLOSE = 'const close = ' + line.slice(line.indexOf('close = ') + 8) + '\n', SQLMEM = "import fs from 'node:fs';\nimport { createRequire } from 'node:module';\nimport { wrap } from '../kit/db.js';\n\n" + T.find((l) => l.startsWith('const SQLDIR')).replace('../work/_kit/sql/', '../kit/sql/') + "\nconst SQL = await box.exports({ locateFile: (f) => SQLDIR + f }), mem = (build) => { const q = wrap(new SQL.Database()); q.tx(() => build(q)); return q; };\n";
for (const slug of slugs) {
  const p = P.find((x) => x.slug === slug); if (!p) throw new Error('unknown sample ' + slug); if (!TYPE[p.type] || !LIVE[p.type]) throw new Error('no README text for type ' + p.type);
  const src = path.join(root, 'work', slug), dst = path.join(out, slug), w = (f, d) => { fs.mkdirSync(path.dirname(path.join(dst, f)), { recursive: true }); fs.writeFileSync(path.join(dst, f), d); }, cp = (a, b) => { fs.mkdirSync(path.dirname(path.join(dst, b)), { recursive: true }); fs.copyFileSync(path.join(root, a), path.join(dst, b)); };
  const fix = (t) => t.replaceAll('../_kit/', './kit/').replaceAll('../../#work', HOME);
  for (const f of fs.readdirSync(src)) { if (fs.statSync(path.join(src, f)).isDirectory()) throw new Error(slug + ' has a folder: ' + f); /\.(js|css|html)$/.test(f) ? w(f, fix(fs.readFileSync(path.join(src, f), 'utf8'))) : cp(`work/${slug}/${f}`, f); }
  // shared extras (database, town map, 3D) only where the sample imports them
  const code = fs.readdirSync(src).filter((f) => /\.(js|html)$/.test(f)).map((f) => fs.readFileSync(path.join(src, f), 'utf8')).join('\n'), db = /_kit\/(db|sql)/.test(code);
  for (const f of ['db', 'town', 'gl']) if (code.includes(`_kit/${f}.js`)) cp(`work/_kit/${f}.js`, `kit/${f}.js`);
  if (db) for (const f of fs.readdirSync(path.join(root, 'work/_kit/sql'))) cp('work/_kit/sql/' + f, 'kit/sql/' + f);
  w('kit/kit.js', fix(R('work/_kit/kit.js'))); w('kit/kit.css', R('work/_kit/kit.css'));
  const use = fs.readFileSync(path.join(src, 'style.css'), 'utf8') + fs.readFileSync(path.join(src, 'app.js'), 'utf8') + R('work/_kit/kit.css');
  const css = R('work/_kit/fonts.css').split('\n').filter((l) => { const m = l.match(/font-family:'([^']+)'/); return !m || use.includes(m[1]); });
  const fonts = css.map((l) => l.match(/url\(([^)]+)\)/)?.[1]).filter(Boolean);
  for (const f of fonts) cp(path.join('work/_kit', f), 'kit/fonts/' + path.basename(f));
  w('kit/fonts.css', css.join('\n').replaceAll('../../assets/fonts/', 'fonts/'));
  for (const f of fs.readdirSync(path.join(root, 'work/_kit/fonts'))) if (f.startsWith('OFL-') && fonts.some((x) => path.basename(x).startsWith(f.slice(4, -4)))) cp('work/_kit/fonts/' + f, 'kit/fonts/' + f);
  const i = T.findIndex((l) => l.includes(`load('${slug}/logic.js')`)), a = T.lastIndexOf('{', i), b = T.indexOf('}', i), one = /^\{ .* \}$/.test(T[i]), body = (one ? T[i].slice(2, -2).split(/(?<=; )(?=t\('[a-z])/) : T.slice(a + 1, b)).map((l) => l.replace(/^ {2}/, '').replaceAll(`await load('${slug}/logic.js')`, `await import('../logic.js')`).replace(/^t\(/, 'test('));
  const has = (re) => re.test(body.join()), data = has(/digits\.json/), help = (data && !has(/\bmem\(/) ? "import fs from 'node:fs';\n" : '') + (has(/\bmem\(/) ? SQLMEM : '') + (has(/\bTODAY\b/) ? "const TODAY = k.iso(new Date());\n" : '') + (has(/\bclose\(/) ? CLOSE : '');
  if (data) cp('tools/digits.json', 'test/digits.json');
  w('test/logic.test.mjs', `import test from 'node:test';\nimport assert from 'node:assert/strict';\nimport * as k from '../kit/kit.js';\n${help}\n${body.join('\n')}\n`);
  w('package.json', JSON.stringify({ name: slug, version: '1.0.0', private: true, type: 'module', scripts: { start: 'python3 -m http.server 8080', test: 'node --test' } }, null, 2) + '\n');
  cp(`assets/full/${slug}-d.webp`, 'docs/desktop.webp'); cp(`assets/full/${slug}-m.webp`, 'docs/phone.webp');
  const meta = R(`work/${slug}/index.html`).match(/name="description" content="([^"]*)/)[1].replace(/\s*نسخة تجريبية ببيانات وهمية\.?/, '');
  w('README.md', `# ${p.t[0]}\n\n${p.t[1]}. ${p.d[1]}.\n\n**النوع:** ${TYPE[p.type]} · **لمين:** ${p.tag[0]}\n\n${meta}\n\n![الشاشة على الكمبيوتر](docs/desktop.webp)\n\n<img src="docs/phone.webp" alt="الشاشة على الموبايل" width="260">\n\n## التشغيل\n\nمفيش خطوة build ولا مكتبات. محتاج سيرفر ملفات بس، لأن المتصفح مبيفتحش الموديولز من \`file://\`:\n\n\`\`\`bash\nnpm start\n\`\`\`\n\nوافتح http://localhost:8080\n\nاختبارات الحسابات (محتاجة Node 22 أو أحدث):\n\n\`\`\`bash\nnpm test\n\`\`\`\n\n## الملفات\n\n| الملف | فيه إيه |\n|---|---|\n| \`logic.js\` | القواعد والحسابات والبيانات التجريبية، من غير أي DOM |\n| \`app.js\` | الشاشات |\n| \`style.css\` | الألوان والتخطيط |\n| \`kit/\` | أدوات مشتركة صغيرة وخطوط محلية |\n| \`test/\` | اختبارات \`logic.js\` |\n\n## الحالة\n\nنسخة تجريبية ببيانات وهمية، وكل حاجة بتتحفظ في المتصفح (localStorage). ${LIVE[p.type]}\n\nالخطوط تحت رخصة SIL Open Font License.\n`);
  console.log(slug, fs.readdirSync(dst).length, 'entries,', fonts.length, 'fonts');
}
