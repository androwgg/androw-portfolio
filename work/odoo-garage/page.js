// what the page says about the module; code.js is written by tools/case.mjs from the files listed here
export const MODULE = "garage_jobs";
export const STEPS = [
  { img: "ga-ov", t: "أرضية الورشة", d: "اللي بتتصلح مرفوعة، واللي مستنية رد على الأرض." },
  { img: "ga-form", t: "استلام عربية", d: "دوس على مكان الخدش أو الخبطة وهي داخلة." },
  { img: "ga-kanban", t: "الشغل بمراحله", d: "من الاستلام للتسليم." },
  { img: "ga-quote", t: "صفحة صاحب العربية", d: "رابط على موبايله، يوافق على كل بند أو يأجله." }];
export const FILES = [
  ["models/garage_job.py","الموافقة بند بند، والعربية الواحدة على رافعة واحدة."],
  ["static/src/marks/car_marks.js","حقل جديد في Odoo بيرسم علامات على العربية."],
  ["controllers/quote.py","صفحة العميل من غير تسجيل دخول، برابط سري."],
  ["tests/test_garage.py","الاختبارات."]];
export const TESTS = [
  ["test_one_car_on_a_lift","الرافعة عليها عربية واحدة"],
  ["test_owner_pays_only_for_what_they_approved","الإجمالي من البنود المتوافق عليها بس"],
  ["test_extra_work_needs_a_new_answer","أي شغل زيادة محتاج موافقة جديدة"],
  ["test_answers_and_steps_cannot_be_typed_in","محدش يسجل موافقة العميل بإيده"],
  ["test_marks","علامات الخدوش بتتحفظ، والغلط بيترفض"],
  ["test_kilometers_never_go_back","العداد ميرجعش لورا"],
  ["test_overview","شاشة الورشة بتعرض الحالة الصح"],
  ["test_the_owner_answers_once","العميل بيرد مرة واحدة على العرض"]];
