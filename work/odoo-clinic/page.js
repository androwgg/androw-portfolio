// what the page says about the module; code.js is written by tools/case.mjs from the files listed here
export const MODULE = "clinic_queue";
export const STEPS = [
  { img: "cq-ov", t: "الدور دلوقت", d: "باب لكل دكتور برقم المريض اللي جوه، وزرار نداء اللي بعده." },
  { img: "cq-cal", t: "الحجوزات", d: "تقويم بلون لكل دكتور." },
  { img: "cq-screen", t: "شاشة الانتظار", d: "رابط سري لتلفزيون الصالة، من غير أسماء المرضى." }];
export const FILES = [
  ["models/clinic_appointment.py","التعارض، ورقم الدور، والنداء."],
  ["controllers/screen.py","شاشة الصالة: رابط برمز سري ومن غير أسماء."],
  ["static/src/overview/overview.js","أبواب الدكاترة مكتوبة بـ OWL."],
  ["tests/test_queue.py","الاختبارات."]];
export const TESTS = [
  ["test_clash","مفيش حجزين لنفس الدكتور في نفس الوقت"],
  ["test_numbers_follow_arrival","الرقم على حسب مين وصل الأول مش مين حجز"],
  ["test_day_starts_at_local_midnight","العدّاد بيبدأ من 1 الساعة 12 بليل بتوقيت مصر"],
  ["test_calling_in_finishes_the_previous","نداء اللي بعده بيقفل الكشف اللي قبله"],
  ["test_reception_cannot_touch_doctors","الاستقبال ميعدّلش بيانات الدكاترة"],
  ["test_screen_is_private","شاشة الصالة أرقام بس، ومن غير الرمز السري مبتفتحش"]];
