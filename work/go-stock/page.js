import { h } from '../_kit/kit.js';
export const ICON = () => h('img', { src: 'favicon.svg', alt: '', width: 56, height: 56 });
export const TESTS = [
  ["TestTwoHundredBuyersAndFiftyPieces","200 مشتري على 50 قطعة = 50 بيعة"],
  ["TestShopsDoNotShareStock","كل فرع مخزونه لوحده"],
  ["TestAScreenMissesNothingWhileShopsAreSelling","الشاشة مبتفوّتش تغيير والبيع شغال"],
  ["TestASlowScreenDoesNotStopTheShops","شاشة بطيئة مبتعطلش البيع"],
  ["TestTooFarBehindReadsTheStockAgain","اللي اتأخر أوي بيقرا المخزون من الأول"],
  ["TestLiveStreamContinuesFromTheLastChange","البث بيكمّل من آخر تغيير"],
  ["TestWrongRequestsAreExplained","الطلب الغلط بيرجع بسببه"]];
