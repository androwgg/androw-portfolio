import { h } from '../_kit/kit.js';
export const ICON = () => h('img', { src: 'favicon.svg', alt: '', width: 56, height: 56 });
export const TESTS = [
  ["test_a_voucher_is_issued_with_a_readable_code","الكود من غير حروف بتتلخبط في التليفون"],
  ["test_it_can_be_spent_in_parts","الكارت يتصرف على مرات"],
  ["test_it_never_goes_below_zero","الرصيد عمره ما ينزل تحت الصفر"],
  ["test_the_same_order_pays_once","الأوردر الواحد بيتدفع مرة"],
  ["test_it_works_on_its_last_day_and_not_after","شغال لآخر يوم فيه، وبعده لأ"],
  ["test_wrong_input_is_explained","البيانات الغلط بترجع بسببها"],
  ["test_the_shop_key_is_needed","من غير مفتاح المحل مفيش حاجة"],
  ["test_movements_cannot_be_rewritten","الحركات القديمة متتعدلش"]];
