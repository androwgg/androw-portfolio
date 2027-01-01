// what the page says about the module; code.js is written by tools/case.mjs from the files listed here
export const MODULE = "driver_cash";
export const STEPS = [
  { img: "dr-ov", t: "الفلوس اللي في الطريق", d: "كل مندوب ومحطاته، وشنطته بتحمر لما يعدّي الحد." },
  { img: "dr-run", t: "خط سير", d: "الأوردرات ونتيجة كل واحد والكاش المطلوب." },
  { img: "dr-page", t: "صفحة المندوب", d: "زرارين كبار: اتسلّم أو ماتسلّمش." }];
export const FILES = [
  ["models/driver_run.py","حساب الكاش والمحاسبة، وخط سير واحد مفتوح لكل مندوب."],
  ["controllers/driver_page.py","صفحة المندوب برابط سري، ميشوفش أوردرات غيره."],
  ["static/src/overview/overview.js","الطريق والمحطات مكتوبين بـ OWL."],
  ["tests/test_driver_cash.py","الاختبارات."]];
export const TESTS = [
  ["test_only_delivered_cash_orders_count","المرتجع والمدفوع أونلاين مش بيتحسبوا عليه"],
  ["test_cannot_settle_with_orders_out","مفيش محاسبة وفيه أوردر من غير نتيجة"],
  ["test_difference_needs_a_reason_and_stays_on_the_driver","العجز محتاج سبب وبيفضل على المندوب"],
  ["test_settled_run_is_closed","بعد التسليم مفيش تعديل"],
  ["test_one_open_run_for_a_driver","خط سير واحد مفتوح لكل مندوب"],
  ["test_return_needs_a_reason","المرتجع لازم معاه سبب"],
  ["test_overview","شاشة المناديب بتعرض الأرقام الصح"],
  ["test_a_driver_reports_only_their_own_orders","المندوب ميقدرش يغيّر أوردر زميله"]];
