// what the page says about the module; code.js is written by tools/case.mjs from the files listed here
export const MODULE = "dish_cost";
export const STEPS = [
  { img: "di-ov", t: "المنيو بيتكلف كام", d: "كل طبق بحلقة ملونة: مين بياكل التكلفة." },
  { img: "di-rise", t: "لو اللحمة زادت 40%", d: "حرّك السعر قبل ما يحصل، وشوف مين هيخسر." },
  { img: "di-form", t: "وصفة طبق", d: "المكونات والصوصات، والسعر المقترح بزرار." },
  { img: "di-items", t: "المكونات", d: "سعر العبوة والهالك وآخر زيادة." }];
export const FILES = [
  ["models/dish.py","تكلفة الوحدة بعد الهالك، والوصفة جوه الوصفة."],
  ["static/src/overview/overview.js","سؤال «لو زاد» بيتحسب في المتصفح من غير ما يلمس الداتا."],
  ["models/overview.py","الأرقام اللي الشاشة بتاخدها في طلب واحد."],
  ["tests/test_dish.py","الاختبارات."]];
export const TESTS = [
  ["test_waste_makes_it_dearer","الهالك بيغلّي الجرام اللي بتستخدمه"],
  ["test_cost_with_a_sauce","تكلفة الصوص داخلة في الطبق بكميتها"],
  ["test_price_change_reaches_the_dish","تغيير سعر الطماطم وصل للصوص وللطبق"],
  ["test_suggested_price_rounds_up","السعر المقترح متقرب لأقرب 5 لفوق"],
  ["test_a_dish_cannot_contain_itself","الوصفة متدخلش في نفسها"],
  ["test_parts_add_up","أجزاء الحلقة بتجمع على التكلفة بالظبط"],
  ["test_wrong_numbers","هالك 100% أو عبوة بصفر مرفوضين"]];
