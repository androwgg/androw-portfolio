import { h } from '../_kit/kit.js';
export const ICON = () => h('img', { src: 'favicon.svg', alt: '', width: 56, height: 56 });
export const TESTS = [
  ["test_a_patient_waits_for_the_signature","المريض ميشوفش نتيجة قبل التوقيع"],
  ["test_nobody_reads_another_patients_report","محدش يقرا تحليل حد تاني"],
  ["test_values_are_flagged_against_their_range","العالي والواطي بيبانوا"],
  ["test_only_a_doctor_signs_and_only_once","الدكتور بس بيوقّع، ومرة واحدة"],
  ["test_an_empty_report_is_not_signed","تحليل فاضي مبيتوقّعش"],
  ["test_a_share_link_opens_without_an_account_and_ends","الرابط بيفتح من غير حساب وبيخلص"],
  ["test_the_link_is_not_in_the_database","الرابط نفسه مش متخزن في القاعدة"],
  ["test_staff_cannot_share_for_the_patient","المعمل ميشاركش بدل المريض"],
  ["test_a_list_of_twenty_costs_four_queries","قايمة 20 تحليل بـ 4 استعلامات"]];
