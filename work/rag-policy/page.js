import { h } from '../_kit/kit.js';
export const ICON = () => h('img', { src: 'favicon.svg', alt: '', width: 56, height: 56 });
export const TESTS = [
  ["test_arabic_spelling_does_not_matter","أ و ا و ة و ه مبيفرقوش في البحث"],
  ["test_every_heading_is_one_passage_with_its_title","كل عنوان فقرة لوحدها"],
  ["test_the_right_passage_is_in_the_first_four","الفقرة الصح من أول 4"],
  ["test_an_answer_without_a_source_is_refused","إجابة من غير مصدر بتترفض"],
  ["test_i_do_not_know_in_words_is_also_a_refusal","كلمة \"مش عارف\" بتتحسب رفض"],
  ["test_a_number_at_the_start_is_not_a_source","رقم في أول الكلام مش مصدر"],
  ["test_a_number_the_source_does_not_have_is_refused","رقم مش في المصدر بيترفض"],
  ["test_the_reply_carries_the_text_it_came_from","الرد معاه نص الفقرة"],
  ["test_the_model_can_say_it_does_not_know","الموديل مسموحله يقول مش عارف"],
  ["test_a_stopped_model_is_not_an_answer","لو الموديل وقف، مبيطلعش كلام"],
  ["test_an_empty_or_huge_question_is_refused","سؤال فاضي أو ضخم بيترفض"]];
