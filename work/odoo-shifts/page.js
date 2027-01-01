// what the page says about the module; code.js is written by tools/case.mjs from the files listed here
export const MODULE = "shift_clock";
export const STEPS = [
  { img: "sh-ov", t: "مين حاضر النهارده", d: "الإطار ميعاد الوردية، والمليان الوقت الحقيقي." },
  { img: "sh-month", t: "الشهر كله", d: "كل يوم مربع: في ميعاده أو متأخر أو غايب." },
  { img: "sh-sheet", t: "كشف الشهر", d: "دقايق التأخير والغياب والساعات، مقفول قبل المرتبات." }];
export const FILES = [
  ["models/work_shift.py","الوردية الليلية والسماح، وحالة كل يوم من البصمة."],
  ["models/shift_sheet.py","كشف الشهر بيتقفل ومبيتعدلش."],
  ["static/src/overview/overview.js","مسارات اليوم وشبكة الشهر."],
  ["tests/test_shift.py","الاختبارات."]];
export const TESTS = [
  ["test_grace","تأخير جوه السماح مش محسوب، وبرّاه محسوب كله"],
  ["test_night_shift_belongs_to_the_day_it_started","وردية الليل بتتحسب على يوم بدايتها"],
  ["test_not_absent_before_the_grace_ends","محدش يتكتب غايب قبل ما السماح يخلص"],
  ["test_days_off_and_days_before_the_start","الإجازات وأيام ما قبل التعيين مش غياب"],
  ["test_excuse","العذر بيشيل التأخير ويفضل مكتوب"],
  ["test_month_sheet","إجمالي الشهر مظبوط"],
  ["test_sheet_cannot_be_typed_or_closed_early","الكشف ميتكتبش بالإيد ولا يتقفل قبل الشهر"],
  ["test_overview","شاشة اليوم بتعرض الحالة الصح"]];
