// what the page says about the module; code.js is written by tools/case.mjs from the files listed here
export const MODULE = "rent_contracts";
export const STEPS = [
  { img: "rc-ov", t: "عماراتك الليلة", d: "كل وحدة شباك: منوّر مؤجر، أحمر متأخر، ومطفي فاضي." },
  { img: "rc-form", t: "عقد إيجار", d: "الشروط والاستحقاقات وفاتورة كل شهر." },
  { img: "rc-due", t: "الدخل المتوقع", d: "كل وحدة هتجيب كام كل سنة." }];
export const FILES = [
  ["models/rent_contract.py","الزيادة المركبة، ومنع تأجير وحدة مرتين."],
  ["models/rent_due.py","الفاتورة في ميعادها من غير تكرار."],
  ["static/src/overview/overview.js","العمارات مرسومة من البيانات."],
  ["tests/test_rent.py","الاختبارات."]];
export const TESTS = [
  ["test_dues_and_compound_increase","استحقاق لكل شهر، والزيادة فوق آخر إيجار"],
  ["test_month_end_and_leap_year","عقد بدأ 31 بيستحق آخر فبراير، والسنة الكبيسة محسوبة"],
  ["test_overlap","نفس الوحدة متتأجرش لاتنين في نفس المدة"],
  ["test_terms_are_locked","شروط العقد الساري متتغيرش"],
  ["test_cron_invoices_once_and_payment_shows","الفاتورة مرة واحدة، والدفع بيبان في العقد"],
  ["test_end_removes_the_future_only","إنهاء العقد بيشيل اللي جاي ويسيب اللي عليه"]];
