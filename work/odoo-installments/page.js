// what the page says about the module; code.js is written by tools/case.mjs from the files listed here
export const MODULE = "sale_installments";
export const STEPS = [
  { img: "si-ov", t: "مين هيدفع وإمتى", d: "عمود لكل شهر: اتحصّل ومتأخر وجاي، وتحته اللي تكلمهم الأول." },
  { img: "si-list", t: "كل الأقساط", d: "فلتر جاهز، وزرار تحصيل في كل سطر." },
  { img: "si-pdf", t: "جدول العميل", d: "ورقة بالمواعيد والباقي، بتوقيع الطرفين.", wide: true, size: [935,1210] }];
export const FILES = [
  ["wizard/plan_wizard.py","بيقسم المبلغ بحيث المجموع يطلع مظبوط بالقرش."],
  ["models/sale_installment.py","التحصيل الجزئي وأيام التأخير والتذكير."],
  ["static/src/overview/overview.js","شاشة الشهور مكتوبة بـ OWL."],
  ["tests/test_installments.py","الاختبارات."]];
export const TESTS = [
  ["test_split_is_exact","مجموع الأقساط بيساوي المبلغ بالظبط في كل التقسيمات"],
  ["test_month_end","قسط يوم 31 بينزل آخر الشهر القصير مش أول اللي بعده"],
  ["test_down_payment_is_collected","المقدم بيتسجل متحصّل يوم التقسيم"],
  ["test_late_and_search","أيام التأخير مظبوطة والبحث بيها شغال"],
  ["test_partial_and_over_payment","التحصيل الجزئي مسموح، وأكتر من الباقي مرفوض"],
  ["test_money_cannot_be_typed_in","محدش يكتب إن القسط اتدفع بإيده"],
  ["test_reminder_runs_once","التذكير بيتعمل مرة واحدة مش كل يوم"],
  ["test_plan_rules","التقسيم على أوردر متأكد بس، ومينفعش يتبدّل بعد تحصيل"],
  ["test_seller_sees_own_installments","البياع يشوف عملاءه هو بس"],
  ["test_schedule_prints","جدول الأقساط بيتطبع PDF"]];
