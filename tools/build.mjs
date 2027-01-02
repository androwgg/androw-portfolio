// Builds ../index.html from page.tpl + projects.json + hero.json.
// Run: node tools/build.mjs   (uses sharp for image sizes if installed, otherwise tools/sizes.json)
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import {fileURLToPath} from 'url';
const here=path.dirname(fileURLToPath(import.meta.url)), root=path.join(here,'..');
const P=JSON.parse(fs.readFileSync(path.join(here,'projects.json'),'utf8'));
let sharp=null;try{sharp=(await import(process.env.SHARP||'sharp')).default}catch(e){}
const sizesFile=path.join(here,'sizes.json');const sizes=fs.existsSync(sizesFile)?JSON.parse(fs.readFileSync(sizesFile,'utf8')):{};
async function size(rel){if(sharp&&fs.existsSync(path.join(root,rel))){const m=await sharp(path.join(root,rel)).metadata();sizes[rel]=[m.width,m.height]}if(!sizes[rel])throw new Error('missing image '+rel);return sizes[rel]}
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
// validation: everything that lands in attributes, URLs or the inline script must be plain
const COLOR=/^#[0-9a-f]{3,8}$/i, SLUG=/^[a-z0-9-]+$/, 
  TYPES={ // the branches, in page order: name, plural line, icon
  auto:['أتمتة','Automation',['شغل بيتكرر كل يوم، بيخلص لوحده.','Daily repeated work that finishes by itself.'],'<path d="M13 3 5 13h6l-1 8 8-10h-6z"/>'],
  app:['تطبيقات ومنصات','Apps and platforms',['شاشة لكل واحد في الحكاية، وكلهم على نفس البيانات.','A screen for each person involved, all on the same data.'],'<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>'],
  store:['متاجر','Shops',['الزبون يختار صح من أول مرة، فالمرتجع يقل.','Customers choose right the first time, so fewer returns.'],'<path d="M4 9h16l-1.5 11h-13zM8 9a4 4 0 0 1 8 0"/>'],
  screen:['شاشات وأجهزة','Screens and kiosks',['شاشة على الحيطة أو جهاز في المكان، شغال لوحده طول اليوم.','A screen on the wall or a kiosk on the floor that runs by itself all day.'],'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8"/>'],
  tool:['أدوات تصميم','Design tools',['الزبون يرسم طلبه ويشوف سعره قبل ما يكلمك.','Customers draw what they want and see the price before they call.'],'<path d="M3 17 17 3l4 4L7 21zM7 13l2 2M10.5 9.5l2 2M14 6l2 2"/>'],
  system:['سيستمات','Systems',['لوحة واحدة للشغل اليومي: مواعيد ومخزن وحسابات.','One desk for the daily work: bookings, stock and accounts.'],'<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M3 9h18M9 9v11"/>'],
  learn:['تعليم','Learning',['تجربة بيلعب فيها الزائر ويفهم، بدل ما يقرا.','Things people play with and understand, instead of reading.'],'<path d="M3 8l9-4 9 4-9 4zM7 10v5c3 2 7 2 10 0v-5M21 8v6"/>'],
  site:['مواقع','Websites',['صفحة تعرّف بنشاطك وتوصّل الزبون ليك بضغطة.','A page that explains your business and brings the customer to you in one tap.'],'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'],
  game:['ألعاب','Games',['ألعاب نعرفها كلنا، مرسومة من جديد وبتتلعب من الموبايل.','Games we all grew up with, drawn again and playable on a phone.'],'<path d="M7 8h10a4 4 0 0 1 4 4v2a3.5 3.5 0 0 1-6.4 2H9.4A3.5 3.5 0 0 1 3 14v-2a4 4 0 0 1 4-4zM8 11v3M6.5 12.5h3M16 12.5h.01"/>'],
  doc:['مستندات','Documents',['ورق بتكتبه كل أسبوع، يطلع مظبوط وجاهز للطباعة.','Paperwork you write every week, tidy and ready to print.'],'<path d="M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6"/>'],
  calc:['حاسبات','Calculators',['سؤال واحد بفلوس، وإجابته بالرقم.','One question that costs money, answered with a number.'],'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>'],
  dash:['لوحات متابعة','Dashboards',['أرقام كتير في شاشة تقولك تعمل إيه النهارده.','Many numbers on one screen that says what to do today.'],'<path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6"/>'],
  media:['صوت وصورة','Photo and sound',['صور وصوت بيتظبطوا جوه المتصفح، من غير ما ملف يترفع.','Photos and sound handled in the browser, with nothing uploaded.'],'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 16l5-5 4 4 3-3 6 5M15.5 9h.01"/>'],
  db:['قواعد بيانات','Databases',['بيانات منظمة، بتجاوب على سؤالك ومبتضيعش.','Organised data that answers questions and never gets lost.'],'<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.700 3.600 3 8 3s8-1.300 8-3V6M4 12c0 1.700 3.600 3 8 3s8-1.300 8-3"/>'],
  sec:['أمن سيبراني','Cybersecurity',['اعرف الثغرة قبل ما حد تاني يعرفها.','Find the weak spot before someone else does.'],'<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6zM9 12l2 2 4-4"/>'],
  ai:['ذكاء اصطناعي','On-device AI',['بيتعلم ويقرر على جهازك، من غير ما بياناتك تخرج.','Learns and decides on your device, with no data leaving it.'],'<circle cx="12" cy="5" r="2"/><circle cx="5" cy="13" r="2"/><circle cx="19" cy="13" r="2"/><circle cx="12" cy="20" r="2"/><path d="M10.500 6.500l-4 5M13.500 6.500l4 5M6.500 14.500l4 4M17.500 14.500l-4 4"/>'],
  agri:['زراعة','Farming',['مية وسماد ومواعيد بيع، محسوبين للفدان بتاعك.','Water, fertiliser and selling time worked out for your acre.'],'<path d="M12 21v-9M12 14c-5 0-7-3-7-7 5 0 7 3 7 7zM12 12c0-4 2-7 7-7 0 4-2 7-7 7z"/>'],
  map:['خرايط ومشاوير','Maps and routes',['أقصر طريق وأنسب مكان، مرسومين قدامك.','The shortest way and the best spot, drawn in front of you.'],'<path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.500"/>'],
  three:['عرض 3D','3D views',['الزبون يلف حوالين الحاجة قبل ما تتعمل.','Customers walk around a thing before it is made.'],'<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/>'],
  access:['سهولة الوصول','Accessibility',['أدوات لكبار السن، وللي مش بيشوف أو مش بيتكلم.','Tools for older people and for those who cannot see or speak.'],'<circle cx="12" cy="4.500" r="1.800"/><path d="M5 9h14M12 9v5M12 14l-3 7M12 14l3 7"/>'],
  widget:['إضافات لموقعك','Add-ons for your site',['حتة صغيرة تتركب على موقعك الحالي وتزوّد الطلبات.','A small piece that fits your current site and brings more orders.'],'<path d="M4 4h7v7H4zM4 13h7v7H4zM13 13h7v7h-7zM16.500 3v8M12.500 7h8"/>'],
  iot:['أجهزة ذكية','Smart devices',['حساس صغير بيراقب مكانك وينبهك في وقتها.','A small sensor that watches your place and tells you in time.'],'<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4"/>'],
  sim:['محاكاة','Simulations',['جرّب القرار على الشاشة قبل ما تدفع تمنه.','Try the decision on a screen before you pay for it.'],'<path d="M3 17c3 0 3-10 6-10s3 10 6 10 3-6 6-6M3 21h18"/>'],
  tour:['سياحة وتراث','Tourism and heritage',['مصر بتتحكي لضيوفها، بالصورة والحركة.','Egypt told to its guests, with pictures you can move.'],'<path d="M3 20h18M5 20l7-14 7 14M12 6v14M8.500 13h7"/>'],
  hr:['توظيف وموظفين','Hiring and staff',['تعيين وإجازات وشيفتات من غير زعل.','Hiring, leave and shifts without the arguments.'],'<circle cx="9" cy="8" r="3.500"/><path d="M3 20c0-4 2.500-6 6-6s6 2 6 6M16 5.500a3 3 0 0 1 0 5.500M18 14.500c2 .8 3 2.700 3 5.500"/>'],
  dev:['أدوات مبرمجين','Developer tools',['الأدوات اللي بفتحها كل يوم، بشرح عربي.','Tools I open every day, explained in Arabic.'],'<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.500 4l-3 16"/>'],
  art:['فن وزخرفة','Art and patterns',['رسم بيطلع من معادلة، وتحمّله وتطبعه.','Drawings that grow out of a rule, ready to save and print.'],'<path d="M12 3l2.200 5.300L19.500 6l-2.300 5.300L21 13l-4.800 1.500.8 5.500-5-3.200L7 20l.8-5.500L3 13l3.800-1.700L4.500 6l5.300 2.300z"/>'],
  odoo:['موديولات Odoo','Odoo modules',['إضافات لـ Odoo 18 بقاعدة بيانات واختبارات، وشاشة رئيسية مرسومة لكل واحدة.','Odoo 18 add-ons with a real database, tests and a drawn home screen for each.'],'<circle cx="7.500" cy="12" r="4"/><circle cx="16.500" cy="7.500" r="3.500"/><circle cx="16.500" cy="17" r="3"/>'],
  jobs:['مشاكل الشغل','Work problems',['أكتر شكاوى الشغل والتوظيف تكرارًا، ولكل واحدة حل تجربه.','The most repeated complaints about work and hiring, each with a fix to try.'],'<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M9 8V5h6v3M3 13h18"/>'],
  rights:['حقك كمشتري','Buyer rights',['خصم وهمي، واشتراك منسي، ومنتج مش بيرجع: اعرف حقك بالرقم.','Fake discounts, forgotten subscriptions and refused returns: know where you stand.'],'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9.5 9.500h5M9.500 13h5"/>'],
  home:['مشاكل البيت','Home problems',['مية بتتسرب، وأكل بيبوظ، وفاتورة بتزيد، وشغل بيت مش متقسّم.','Leaks, spoiled food, rising bills and chores nobody shared out.'],'<path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6"/>'],
  care:['العيلة والرعاية','Family and care',['الأهل والولاد والدكتور، من غير ما كل حاجة تقع على واحد.','Parents, children and doctors, without one person carrying it all.'],'<path d="M12 20S4 15 4 9.200A4.200 4.200 0 0 1 12 7a4.200 4.200 0 0 1 8 2.200C20 15 12 20 12 20z"/>'],
  stack:['تقنيات الشركات','Company stacks',['نفس اللي الشركات بتطلبه في إعلانات الوظايف، كل تقنية في مشروع صغير كامل.','What companies ask for in job ads, each one in a small complete project.'],'<path d="M12 3l9 4.500-9 4.500-9-4.500zM3 12l9 4.500 9-4.500M3 16.500L12 21l9-4.500"/>']},
  CATS={health:['صحة وعيادات','Health'],food:['مطاعم وأكل','Food'],trade:['تجارة وتوزيع','Trade'],edu:['تعليم','Education'],cars:['عربيات','Cars'],beauty:['جمال ورياضة','Beauty and sport'],build:['عقارات ومقاولات','Property and building'],farm:['زراعة وصناعة','Farming and industry'],social:['خير ومناسبات','Charity and events'],office:['خدمات وشركات','Services']};
for(const p of P){
  if(!SLUG.test(p.slug))throw new Error('bad slug '+p.slug);
  if(!TYPES[p.type])throw new Error('bad type for '+p.slug+': '+p.type);
  if(!CATS[p.cat])throw new Error('bad cat for '+p.slug+': '+p.cat);
  for(const k of['bg','glow','bar'])if(!COLOR.test(p[k]||''))throw new Error(`bad colour ${k} for ${p.slug}`);
  for(const k of['tag','t','d'])if(!Array.isArray(p[k])||p[k].length!==2)throw new Error(`${k} must be [ar,en] for ${p.slug}`);
  p.href=`work/${p.slug}/`;
  if(!fs.existsSync(path.join(root,p.href,'index.html')))throw new Error('no page at '+p.href);
}
// the branches run from the most samples to the fewest, everywhere on the page
const ORDER=Object.keys(TYPES).map(t=>[t,P.filter(p=>p.type===t).length]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
const WA='https://wa.me/201119619365?text=%D8%A3%D9%87%D9%84%D8%A7%D9%8B%20%D8%A3%D9%86%D8%AF%D8%B1%D9%88%D8%8C%20%D8%B9%D9%86%D8%AF%D9%8A%20%D9%86%D8%B4%D8%A7%D8%B7%20%D9%88%D8%B9%D8%A7%D9%8A%D8%B2%20%D9%85%D9%88%D9%82%D8%B9';
const WAQ='https://wa.me/201119619365?text=%D8%A3%D9%87%D9%84%D8%A7%D9%8B%20%D8%A3%D9%86%D8%AF%D8%B1%D9%88%D8%8C%20%D8%B9%D8%A7%D9%8A%D8%B2%20%D8%B9%D8%B1%D8%B6%20%D8%B3%D8%B9%D8%B1%20%D9%84%D9%86%D8%B4%D8%A7%D8%B7%D9%8A';
const WAICON='<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.1 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.6-.1 1.3z"/></svg>';
const CHK='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 12.2l2.4 2.4 4.6-5"/></svg>';
const PLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';
const MARK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4.5L6 21z"/></svg>';
const ARROW='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
const SVC={auto:['بوت واتساب، تذكير بالمواعيد، تأكيد أوردرات، وربط الشيتات ببعضها.','WhatsApp bots, reminders, order confirmation and sheets that talk to each other.'],
  app:['تطبيق يفتح من الموبايل من غير تحميل، بشاشة للزبون وشاشة ليك.','An app that opens on the phone with no download, with a screen for the customer and one for you.'],
  store:['متجر بمخزون وأسعار حقيقية، ومقاسات وتوافق يقللوا المرتجع.','A shop with real stock and prices, and size or fit help that cuts returns.'],
  screen:['شاشة انتظار أو جهاز طلب أو لوحة إنتاج، بتشتغل على أي تلفزيون أو تابلت.','A call screen, an order kiosk or a production board on any TV or tablet.'],
  tool:['أداة يصمم بيها الزبون المنتج بمقاسه وشكله، والورشة تستلم التفاصيل جاهزة.','A tool to design the product to size, with the details ready for your workshop.'],
  system:['لوحة تحكم للمواعيد والمخزن والحسابات، تستخدمها انت وفريقك كل يوم.','A dashboard for bookings, stock and accounts that you and your team use every day.'],
  learn:['لعبة أو تجربة تفاعلية لمدرستك أو مركزك أو صفحتك، تشتغل على الموبايل.','A game or an interactive lesson for your school, centre or page that works on phones.'],
  site:['خدماتك وأسعارك وصورك وعنوانك، بالعربي والإنجليزي، وزرار واتساب.','Your services, prices, photos and address in Arabic and English, with a WhatsApp button.'],
  game:['لعبة باسم محلك أو مدرستك، بقواعد نعرفها ورسم معمول لها مخصوص.','A game carrying your shop or school name, with rules people know and art made for it.'],
  doc:['فاتورة وعقد وشهادة وتيكيت بشكل نشاطك، تتملي في دقيقة وتطبع.','Invoices, contracts, certificates and labels in your look, filled in a minute and printed.'],
  calc:['حاسبة على موقعك تجاوب الزبون بدل ما يسأل، ويوصلك طلبه بالأرقام.','A calculator on your site that answers customers and sends you their numbers.'],
  dash:['أرقام فروعك أو إعلاناتك أو مصنعك في شاشة واحدة، من الشيت بتاعك.','Your branches, ads or factory on one screen, fed from your own sheet.'],
  media:['أداة للصور أو الصوت أو الأكواد شغالة جوه المتصفح، من غير رفع ملفات.','A photo, sound or QR tool that runs in the browser with no uploads.'],
  db:['قاعدة بيانات لشغلك بدل الشيتات: أرصدة وأسعار وعملاء، وكل تعديل متسجل باسم صاحبه.','A database in place of your sheets: stock, prices and customers, with a name on every change.'],
  sec:['فحص لموقعك وصلاحيات موظفينك ونسخك الاحتياطي، وتدريب يحمي فريقك من النصب.','A check of your site, staff permissions and backups, and training that protects your team from scams.'],
  ai:['توقع مبيعات، تصنيف رسايل، وقراءة تقييمات، شغالين على بياناتك انت.','Sales forecasts, message sorting and review reading that run on your own data.'],
  agri:['حاسبة ري وتسميد ومتابعة قطيع ومحصول، بتشتغل من الموبايل في الغيط.','Irrigation, feeding, herd and harvest tools that work on a phone in the field.'],
  map:['خريطة توصيل بمناطق وأسعار، وأقصر ترتيب للمشاوير، ومتابعة السواق.','A delivery map with zones and prices, the shortest order of stops, and driver tracking.'],
  three:['عرض مجسم لمنتجك أو مطبخك أو مبناك، يتلف ويتغير لونه قدام الزبون.','A 3D view of your product, kitchen or building that customers can turn and recolour.'],
  access:['صفحة أو أداة يقدر يستخدمها أي حد، بخط واضح وقارئ شاشة ولوحة مفاتيح.','A page or tool anyone can use, with clear type, screen reader and keyboard support.'],
  widget:['زرار أو عدّاد أو بحث أو يافطة مواعيد، يتركب على موقعك بسطر واحد.','A button, countdown, search or opening sign that goes on your site with one line.'],
  iot:['شاشة لحساسات الحرارة والمية والكهربا والبوابات، وتنبيه على موبايلك.','A screen for heat, water, power and gate sensors, with alerts on your phone.'],
  sim:['محاكاة لطابورك أو خط إنتاجك أو مشروعك، تجرب فيها الأرقام قبل ما تصرف.','A model of your queue, line or project where you test the numbers before spending.'],
  tour:['موقع لمركبك أو فندقك أو شركتك، وأداة للمرشد، وتجربة تفاعلية للمتحف.','A site for your boat, hotel or agency, a tool for the guide, a piece for the museum.'],
  hr:['تقديم وإجازات وشيفتات ومرتبات في مكان واحد، بقواعد شركتك.','Applications, leave, shifts and pay in one place, by your company rules.'],
  dev:['أداة داخلية لفريقك بدل المواقع اللي بترفعوا عليها بيانات الشغل.','An internal tool for your team, so work data stays off random websites.'],
  art:['زخارف وبوسترات وباترونات تتولد بألوانك، جاهزة للقص أو الطباعة.','Patterns, posters and charts made in your colours, ready to cut or print.'],
  odoo:['موديول على مقاس شغلك فوق Odoo: شاشات وصلاحيات وتقارير PDF بالعربي.','A module made for your work on top of Odoo: screens, access rules and Arabic PDF reports.'],
  jobs:['أداة لمشكلة بتتكرر عندك في الشغل: متابعة، فرز، تحصيل أو ردود.','A tool for a problem that keeps coming back at work: tracking, sorting, collecting or replying.'],
  rights:['أداة لعملاءك توريهم حقهم وسعرك الحقيقي، فيثقوا فيك قبل ما يشتروا.','A tool that shows customers their rights and your real price, so they trust you first.'],
  home:['تطبيق بيت أو أداة لشركة صيانة أو كهربا، بتشرح المشكلة للعميل قبل ما يتصل.','A home app, or a tool for a repair or utility company that explains the problem first.'],
  care:['تطبيق لعيادة أو دار رعاية أو حضانة، بيوصل الأهل ببعض وبالمكان.','An app for a clinic, care home or nursery that connects the family and the place.'],
  stack:['API أو واجهة بالتقنية اللي فريقك شغال بيها، ومعاها اختباراتها.','An API or a front end in the technology your team already uses, with its tests.']};
const DW=[480,800,1200], MW=[300,520];
const shot=(s,t,w)=>`assets/shots/${s}-${t}${w}.webp`;
const srcset=(s,t,ws)=>ws.map(w=>`${shot(s,t,w)} ${w}w`).join(', ');
const SIZES={
  hero:['(max-width:700px) 72vw, 37vw','(max-width:700px) 19vw, 10vw'],
  mini:['(max-width:700px) 36vw, 18vw','(max-width:700px) 10vw, 5vw'],
  big:['(max-width:1100px) 70vw, 46vw','(max-width:1100px) 19vw, 12vw'],
  card:['(max-width:700px) 72vw, (max-width:1100px) 36vw, 24vw','(max-width:700px) 19vw, (max-width:1100px) 10vw, 7vw']};
// full-length captures for the full-page viewer: assets/full/<slug>-d.webp, -d-2.webp ... and -m.webp, -m-2.webp ...
// missing captures are fine: the viewer then shows the card's own preview images
const FULLDIR=path.join(root,'assets/full');
async function full(slug){const o={};const all=fs.existsSync(FULLDIR)?fs.readdirSync(FULLDIR):[];
  for(const t of['d','m']){const re=new RegExp('^'+slug+'-'+t+'(?:-([2-9]|[1-9]\\d+))?\\.webp$');
    const tiles=all.map(f=>[f,f.match(re)]).filter(x=>x[1]).map(([f,m])=>[f,m[1]?+m[1]:1]).sort((a,b)=>a[1]-b[1]);
    if(!tiles.length)continue;
    tiles.forEach(([f,n],i)=>{if(n!==i+1)throw new Error(`full captures for ${slug}-${t} must be tiles 1..n with no gaps (found ${f})`)});
    o[t]=[];for(const [f] of tiles){const rel='assets/full/'+f;const [w,h]=await size(rel);o[t].push([rel,w,h])}}
  return o.d&&o.m?o:null}
async function stage(p,{hero=false,mini=false,big=false}={}){
  const [dw,dh]=await size(shot(p.slug,'d',800)),[mw,mh]=await size(shot(p.slug,'m',300));
  for(const w of DW)await size(shot(p.slug,'d',w)); for(const w of MW)await size(shot(p.slug,'m',w));
  const ld=hero||mini?'eager" fetchpriority="high':'lazy', sz=SIZES[hero?'hero':mini?'mini':big?'big':'card'];
  return `<div class="stage">
        <div class="lap" aria-hidden="true"><div class="bar"><i></i><i></i><i></i></div><div class="scr"><img src="${shot(p.slug,'d',800)}" srcset="${srcset(p.slug,'d',DW)}" sizes="${sz[0]}" width="${dw}" height="${dh}" alt="" loading="${ld}" decoding="async"></div></div>
        <div class="ph" aria-hidden="true"><div class="scr"><img src="${shot(p.slug,'m',300)}" srcset="${srcset(p.slug,'m',MW)}" sizes="${sz[1]}" width="${mw}" height="${mh}" alt="" loading="${ld}" decoding="async"></div></div>
        ${hero||mini?'':`<button class="play" type="button" aria-haspopup="dialog"${(f=>f?` data-full="${esc(JSON.stringify(f))}"`:'')(await full(p.slug))} aria-label="اعرض الصفحة كاملة: ${esc(p.t[0])}" data-en-label="View the full page: ${esc(p.t[1])}">${PLAY}</button>`}
      </div>`;
}
const F=JSON.parse(fs.readFileSync(path.join(here,'hero.json'),'utf8')), get=s=>{const p=P.find(x=>x.slug===s);if(!p)throw new Error('not in projects.json: '+s);return p};
const tx=(tag,[ar,en],cls='')=>`<${tag}${cls?` class="${cls}"`:''} data-en="${esc(en)}">${esc(ar)}</${tag}>`;
const NEWTAB='<span class="vh" data-en="(opens in a new tab)">(يفتح في تبويب جديد)</span>', 
  // text colour of a coloured card: near black or near white, whichever reads better, and a softer one that still passes AA
  RGB=h=>{h=h.slice(1);if(h.length===3)h=[...h].map(c=>c+c).join('');return[0,2,4].map(i=>parseInt(h.slice(i,i+2),16))},LUM=c=>{const[r,g,b]=c.map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b},
  CR=(a,b)=>{const[x,y]=[LUM(a),LUM(b)].sort((p,q)=>q-p);return(x+.05)/(y+.05)},HEX=c=>'#'+c.map(v=>Math.round(v).toString(16).padStart(2,'0')).join(''),
  INK=p=>{const g=RGB(p.bg),w=RGB(p.glow),d=[18,18,14],l=[255,255,250];let m=.24,on,low;for(;;m-=.03){const t=g.map((v,i)=>v+(w[i]-v)*m);low=c=>Math.min(CR(c,g),CR(c,t));on=low(d)>=low(l)?d:l;if(low(on)>=4.9||m<.04)break}if(low(on)<4.5)throw new Error('card colours too close: '+p.slug);let k=.7,s;do{s=on.map((v,i)=>v*k+g[i]*(1-k));k+=.05}while(low(s)<5.2&&k<1);return[HEX(on),HEX(k<1?s:on),Math.round(m*100)]},
  vars=p=>{const[on,so,m]=INK(p);return`style="--bg:${p.bg};--glow:${p.glow};--bar:${p.bar};--on:${on};--so:${so};--gm:${m}%"`}, ico=d=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const FIRST=ORDER.slice(0,2), byType=t=>P.filter(p=>p.type===t), arN=(n)=>n>2&&n<11?`${n} نماذج`:`${n} نموذج`;
async function card(p,i,c=p.type){return `<article class="card" data-c="${c}" data-f="${p.cat}" data-q="${esc([...p.t,...p.tag,...p.d,...CATS[p.cat],...TYPES[p.type].slice(0,2),p.slug].join(' '))}"${c!=='pick'&&i>=(FIRST.includes(p.type)?6:3)?' data-more':''} ${vars(p)}>
      ${await stage(p)}
      <div class="meta"><h4><a class="lnk" href="${p.href}" target="_blank" rel="noopener">${tx('span',p.t)}${NEWTAB}</a></h4><p data-en="${esc(p.d[1])}">${esc(p.d[0])}</p>${tx('span',p.tag,'tag')}<button class="sv" type="button" data-s="${p.slug}" aria-pressed="false" aria-label="احفظ: ${esc(p.t[0])}" data-en-label="Save: ${esc(p.t[1])}">${MARK}</button></div>
      </article>`}
const groups=[`    <section class="grp pick" data-g="pick" aria-label="أحدث النماذج" data-en-label="Newest samples">
    <div class="grid">
      ${(await Promise.all(F.picks.map((s,i)=>card(get(s),i,'pick')))).join('\n      ')}
    </div>
    <button class="btn b2 toall" type="button" data-en="Browse all ${ORDER.length} branches">اتفرج على الـ${ORDER.length} قسم</button>
    </section>`];
for(const t of ORDER){const l=byType(t),T=TYPES[t];
  groups.push(`    <section class="grp" data-g="${t}" aria-labelledby="g-${t}">
    <div class="gh">${ico(T[3])}<h3 id="g-${t}">${tx('span',[T[0],T[1]])} <small>${l.length}</small></h3>${tx('p',T[2])}<p class="can">${tx('b',['أقدر أعملك:','What I can build:'])} ${tx('span',SVC[t])}</p></div>
    <div class="grid">
      ${(await Promise.all(l.map((p,i)=>card(p,i)))).join('\n      ')}
    </div>${l.length>(FIRST.includes(t)?6:3)?`
    <button class="btn b2 more" type="button" data-en="Show all ${l.length} ${esc(T[1].toLowerCase())}">اعرض الـ${l.length} كلهم</button>`:''}
    </section>`)}
const tabs=[`<button type="button" data-t="pick" aria-pressed="true">${tx('span',['الأحدث','Newest'])}<small>${F.picks.length}</small></button>`,`<button type="button" data-t="all" aria-pressed="false">${tx('span',['الكل','All'])}<small>${P.length}</small></button>`,...ORDER.map(t=>`<button type="button" data-t="${t}" aria-pressed="false">${tx('span',TYPES[t])}<small>${byType(t).length}</small></button>`)].join('');
const topts=[`<option value="pick" data-en="Newest">الأحدث</option>`,`<option value="all" data-en="All branches (${P.length})">كل الأقسام (${P.length})</option>`,...ORDER.map(t=>`<option value="${t}" data-en="${esc(TYPES[t][1])} (${byType(t).length})">${esc(TYPES[t][0])} (${byType(t).length})</option>`)].join('');
const chips=[`<option value="all" data-en="All fields">كل المجالات</option>`,...Object.entries(CATS).map(([k,v])=>`<option value="${k}" data-en="${esc(v[1])} (${P.filter(p=>p.cat===k).length})">${esc(v[0])} (${P.filter(p=>p.cat===k).length})</option>`)].join('');
// hero: one link per branch. city.js stands each one over its building; without WebGL they are a bar list
const tiles=ORDER.map(k=>{const T=TYPES[k],c=byType(k).length;return `<a class="tile" href="#g-${k}" data-go="${k}" data-n="${c}" style="--n:${c}"><span data-en="${esc(T[1])}">${esc(T[0])}</span><b>${c}</b><span class="vh" data-en=" samples"> نموذج</span></a>`}).join('\n      ');
const big=(await Promise.all(F.big.map(async(x,i)=>{const p=get(x.slug);return `<article class="big card" id="b-${p.slug}" ${vars(p)}>
      ${await stage(p,{big:true})}
      <div class="bt">${tx('span',p.tag,'tag')}<h3><a class="lnk" href="${p.href}" target="_blank" rel="noopener">${tx('span',p.t)}${NEWTAB}</a></h3>${tx('p',x.d)}<ul>${x.pts.map(y=>`<li>${CHK}${tx('span',y)}</li>`).join('')}</ul><span class="go" aria-hidden="true">${tx('span',['جرّبه','Try it'])}${ARROW}</span></div>
    </article>`}))).join('\n    ');
const bnav=F.big.map((x,i)=>{const p=get(x.slug);return `<button type="button" data-b="b-${p.slug}" aria-pressed="${!i}" style="--bg:${p.bg};--glow:${p.glow}"><i aria-hidden="true"></i>${tx('span',x.s||p.tag)}</button>`}).join('');
const gaps=F.gaps.map((x,i)=>{const p=get(x.slug);return `<li${i>7?' class="x"':''}><a href="${p.href}" target="_blank" rel="noopener">${tx('b',[x.ar,x.en])}<span class="sol"><span data-en="${esc(x.fix[1])}">${esc(x.fix[0])}</span></span><span class="nm">${tx('span',[p.t[0].split(':')[0],p.t[1].split(':')[0]])}${ARROW}</span>${NEWTAB}</a></li>`}).join('\n      ');
// notes: a crop from the sample, a pen circle around one detail, and why it is there
const SPOT=JSON.parse(fs.readFileSync(path.join(here,'notes.json'),'utf8'));
const PEN='<svg class="pen" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M22 9C50-5 93 2 98 40c4 40-32 60-62 56C4 92-6 52 8 27 20 6 52-1 78 9"/></svg>';
const ARR='<svg class="arr" viewBox="0 0 60 50" aria-hidden="true"><path d="M52 46C24 45 9 32 10 6M2 16L10 5l10 9"/></svg>';
const notes=(await Promise.all(F.notes.map(async x=>{const p=get(x.slug),[w,h]=await size(`assets/notes/${x.slug}.webp`),q=SPOT[x.slug];if(!q)throw new Error('no spot in notes.json: '+x.slug);
  return `<li class="nt"><div class="shot"><img src="assets/notes/${x.slug}.webp" width="${w}" height="${h}" alt="" loading="lazy" decoding="async"><span class="ring" style="left:${q[0]}%;top:${q[1]}%;width:${q[2]}%;height:${q[3]}%">${PEN}</span></div><div class="say">${ARR}${tx('p',[x.ar,x.en])}</div><a href="${p.href}" target="_blank" rel="noopener">${tx('span',[p.t[0].split(':')[0],p.t[1].split(':')[0]])}${ARROW}${NEWTAB}</a></li>`}))).join('\n      ');
// the request sheet: name, then [ar, en] choices
const pick=(name,kind,l)=>l.map((x,i)=>`<label><input type="${kind}" name="${name}" value="${i}"><span data-en="${esc(x[1])}">${esc(x[0])}</span></label>`).join('');
const ASK_TYPES=[['','اختار…','Choose…'],...ORDER.map(t=>[1,TYPES[t][0],TYPES[t][1]]),[1,'تحسين موقع موجود','Fix an existing site'],[1,'لسه مش عارف','Not sure yet']].map(([v,a,e],i)=>`<option value="${v?i:''}" data-en="${esc(e)}">${esc(a)}</option>`).join(''),
  ASK_NEEDS=pick('need','checkbox',[['حجز مواعيد','Bookings'],['بيع ودفع أونلاين','Online sales and payment'],['رسايل واتساب تلقائية','Automatic WhatsApp messages'],['مخزن وجرد','Stock'],['حسابات وتقارير','Accounts and reports'],['صلاحيات للموظفين','Staff permissions'],['عربي وإنجليزي','Arabic and English']]),
  ASK_HAVE=pick('have','checkbox',[['لوجو','Logo'],['صور','Photos'],['نصوص وأسعار','Text and prices'],['دومين','Domain'],['لسه مفيش','Nothing yet']]),
  ASK_WHEN=pick('when','radio',[['في أقرب وقت','As soon as possible'],['خلال شهر','Within a month'],['مش مستعجل','No rush']]);
const n={all:P.length,types:Object.fromEntries(ORDER.map(t=>[t,byType(t).length]))};
const TECH=`<a class="od" href="#g-odoo" data-go="odoo">${tx('small',[byType('odoo').length+' موديولات',byType('odoo').length+' modules'])}<b lang="en" dir="ltr">Odoo 18</b>${tx('span',['موديولات باختباراتها، ولكل واحد شاشة رئيسية مرسومة','Tested modules, each with a drawn home screen'])}</a>`+byType('stack').map(p=>`<a href="${p.href}" style="--c:${p.bg}"><b lang="en" dir="ltr">${esc(p.tag[1].replace(' and TypeScript',' + TS').replace(' and ',' + '))}</b>${tx('span',p.t)}</a>`).join('');
const fill={TECH,ASK_TYPES,ASK_NEEDS,ASK_HAVE,ASK_WHEN,WAICON,WA_QUOTE:WAQ,WA,CHK,N_ALL:n.all,TABS:tabs,TOPTS:topts,BNAV:bnav,N_BR:ORDER.length,N_GAP:F.gaps.length,FIELDS:chips,GROUPS:groups.join('\n'),BIG:big,GAPS:gaps,TILES:tiles,CITY:fs.readFileSync(path.join(here,'city.js'),'utf8').replace(/^\/\/.*\n/gm,''),NOTES:notes,ARR,NO:'<svg class="no" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5c5 4 10 9 16 15M19 3C14 9 9 14 4 21"/></svg>'};
let html=fs.readFileSync(path.join(here,'page.tpl'),'utf8').replace(/\{\{([A-Z_]+)\}\}/g,(m,k)=>k==='SCRIPT_HASH'?m:(k in fill?String(fill[k]):m));
if(/\{\{(?!SCRIPT_HASH)[A-Z_]+\}\}/.test(html))throw new Error('unfilled '+html.match(/\{\{[A-Z_]+\}\}/)[0]);
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
if(scripts.length!==3)throw new Error('expected three inline scripts (theme, page, city), found '+scripts.length);
const hash=scripts.map(s=>'sha256-'+crypto.createHash('sha256').update(s[1],'utf8').digest('base64')).join("' '");
html=html.replace('{{SCRIPT_HASH}}',()=>hash);
fs.writeFileSync(path.join(root,'index.html'),html);
fs.writeFileSync(sizesFile,JSON.stringify(sizes));
console.log('built',JSON.stringify(n),hash);
