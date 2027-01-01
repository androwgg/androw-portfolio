// what the page says about the module; code.js is written by tools/case.mjs from the files listed here
export const MODULE = "branch_request";
export const STEPS = [
  { img: "br-ov", t: "من المخزن للفروع", d: "خريطة بالطرق: مين طالب، ومين بضاعته في السكة." },
  { img: "br-form", t: "طلب فرع", d: "المطلوب جنب المتاح، والصنف الناقص لونه أحمر." }];
export const FILES = [
  ["models/branch_request.py","من الطلب للتحويل، والحالة ماشية ورا المخزون نفسه."],
  ["models/stock_picking.py","سطور قليلة بتربط التحويل بالطلب."],
  ["static/src/overview/overview.js","الخريطة مرسومة SVG وبتقف طولي على الموبايل."],
  ["tests/test_request.py","الاختبارات."]];
export const TESTS = [
  ["test_full_path_moves_the_stock","من الطلب للاستلام، والكمية اتحركت من المخزن للفرع"],
  ["test_short_stock","لو المخزن ناقص، بتعتمد المتاح أو تستنى"],
  ["test_reserved_stock_is_not_offered_twice","المحجوز لفرع ميتعرضش على فرع تاني"],
  ["test_cancelled_transfer_reopens_the_request","إلغاء التحويل بيرجّع الطلب مفتوح"],
  ["test_rules","مفيش طلب فاضي ولا بالسالب ولا من الفرع لنفسه"]];
