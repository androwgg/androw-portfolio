import { h } from '../_kit/kit.js';
export const ICON = () => h('img', { src: 'favicon.svg', alt: '', width: 56, height: 56 });
export const TESTS = [
  ["moneyMovesAndNothingIsLost","الفلوس بتتنقل والمجموع ثابت"],
  ["aRetryIsNotASecondTransfer","إعادة الإرسال مش تحويل تاني"],
  ["theBalanceAndTheDailyLimitHold","الرصيد وحد اليوم محدش يعديهم"],
  ["theSameRequestFortyTimesAtOnce","نفس الطلب 40 مرة في نفس اللحظة = تحويل واحد"],
  ["oppositeTransfersDoNotLockEachOther","اتنين بيحوّلوا لبعض مبيوقفوش بعض"],
  ["theApiExplainsWhatIsWrong","كل رفض بيقول سببه"],
  ["theStatementShowsBothSides","كشف الحساب بيبيّن الداخل والخارج"]];
