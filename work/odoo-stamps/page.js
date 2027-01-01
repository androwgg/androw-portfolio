// what the page says about the module; code.js is written by tools/case.mjs from the files listed here
export const MODULE = "pos_stamps";
export const STEPS = [
  { img: "ps1", t: "أوردر لعميل معاه كارت", d: "زرار الكارت بيقلب أخضر لما الهدية تبقى جاهزة." },
  { img: "ps2", t: "كارت العميل", d: "الأختام القديمة، واللي هتتضاف بعد الدفع." },
  { img: "ps3", t: "الكوباية المجانية", d: "نزلت بصفر، ومكتوب إنها هدية." },
  { img: "ps4", t: "الإيصال", d: "الكوباية المجانية ظاهرة للعميل بسعرها الأصلي." },
  { img: "ps-ov", t: "لوحة الكروت", d: "كل كروت العملاء، واللي هديته مستنياه الأول." }];
export const FILES = [
  ["static/src/till/stamp_card.js","زيادة على كاشير Odoo من غير ما نعدّل كوده."],
  ["models/pos_order.py","العدّ الحقيقي على السيرفر، والمرتجع بيسحب ختمه."],
  ["static/src/till/stamp_card.xml","الزرار في الكمبيوتر وفي الموبايل، ونافذة الكارت."],
  ["tests/test_stamps.py","الاختبارات."]];
export const TESTS = [
  ["test_only_paid_cups_give_stamps","الختم للمشروبات المدفوعة بس"],
  ["test_free_cup_costs_a_full_card","الهدية بتسحب كارت كامل ومبتختمش"],
  ["test_uncovered_free_cup_is_flagged","هدية من غير رصيد بتظهر للمدير"],
  ["test_order_sent_twice_is_stamped_once","الأوردر اللي اتبعت مرتين بيتختم مرة"],
  ["test_refund_takes_the_stamps_back","المرتجع بيرجّع أختامه"],
  ["test_switched_off","صفر في الإعدادات بيقفل الفكرة كلها"],
  ["test_cashier_cannot_add_stamps_by_hand","الكاشير ميقدرش يزوّد أختام بإيده"]];
