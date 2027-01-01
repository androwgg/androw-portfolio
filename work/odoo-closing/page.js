// what the page says about the module; code.js is written by tools/case.mjs from the files listed here
export const MODULE = "branch_closing";
export const STEPS = [
  { img: "bc-ov", t: "أدراج الليلة", d: "كل فرع ودرجه مرسوم بالورق اللي فيه، والميزان بيميل لو فيه عجز." },
  { img: "bc-form", t: "تقفيلة فرع", d: "عدّ كل فئة، والمصروف من الدرج، والفرق بيتحسب لوحده." },
  { img: "bc-graph", t: "الفرق يوم بيوم", d: "مين الفرع اللي الفرق عنده بيتكرر." },
  { img: "bc-pdf", t: "ورقة التقفيلة", d: "PDF جاهز للطباعة والتوقيع.", wide: true, size: [935,1210] }];
export const FILES = [
  ["models/branch_closing.py","الحسبة والقواعد: الفرق، السبب، ومين يعتمد."],
  ["static/src/overview/overview.js","شاشة الأدراج مكتوبة بـ OWL، مكتبة الواجهات بتاعة Odoo."],
  ["security/groups.xml","الصلاحيات: كل كاشير يشوف فرعه بس."],
  ["tests/test_closing.py","الاختبارات اللي بتتأكد إن القواعد دي متتكسرش."]];
export const TESTS = [
  ["test_totals","المفروض والمعدود والفرق محسوبين صح مع مصروف من الدرج"],
  ["test_difference_needs_a_reason","فرق أكبر من المسموح يوقف التقديم لحد ما السبب يتكتب"],
  ["test_difference_at_the_tolerance_is_fine","الفرق اللي على الحد بالظبط بيعدي"],
  ["test_approval_rules","الاعتماد للمدير بس، وبعد التقديم بس"],
  ["test_buttons_cannot_be_skipped","محدش يغيّر الحالة من الـ API من غير الزراير"],
  ["test_manager_cannot_approve_own_count","اللي عدّ الدرج ميعتمدوش لنفسه"],
  ["test_cashier_sees_only_own_branch","الكاشير ميشوفش تقفيلات فرع تاني"],
  ["test_lines_are_locked_after_submit","العدّ بيتقفل بعد التقديم"],
  ["test_one_closing_a_day","تقفيلة واحدة لكل فرع في اليوم"],
  ["test_future_day","مينفعش تقفّل يوم لسه مجاش"],
  ["test_sheet_prints","ورقة PDF بتطلع بالأرقام الصح"]];
