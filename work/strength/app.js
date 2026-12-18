/* SALB Strength Club page script: language, plate calculator, timetable, membership builder, WhatsApp demo dialog. */
if (window.top !== window.self) { try { window.top.location = window.self.location.href; } catch (e) { document.documentElement.style.display = 'none'; } }
(function () {
  'use strict';
  var Bar = window.SalbBar;
  var root = document.documentElement;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ------------------------------------------------------------------ i18n */
  var EN = {
    skip: 'Skip to content',
    demo: 'Sample project by <bdi>Androw</bdi>: the name, prices and addresses are for illustration only',
    demoBack: 'Back to work',
    brandTop: ', top of page',
    demoAria: 'Notice',
    navAria: 'Sections',
    menu: 'Menu',
    navFloor: 'The gym', navCalc: 'Bar calculator', navClasses: 'Timetable', navJoin: 'Membership', navVisit: 'Location',
    headCta: 'Book a trial',
    heroH: 'A barbell strength gym in Al Quoz, Dubai',
    heroLead: 'Ten calibrated lifting platforms, competition bars and coaches who correct your technique from the first rep. For adults from day one to meet day, and your first trial session is free.',
    heroCta: 'Book your free trial session',
    heroCta2: 'See the class timetable',
    fAddrT: 'Address', fAddr: 'Warehouse\u00a014, Street\u00a08, Al Quoz\u00a03, Dubai',
    fHoursT: 'Opening hours', fHours: 'Daily 5:30 AM to 11 PM, Fridays from 7 AM',
    fChalkT: 'On the platform', fChalk: 'Chalk allowed, belts on hand',
    heroBarAlt: 'A 20 kg Olympic bar loaded to 230 kg on a lifting platform',
    heroKg: '230 kg', dimLen: '2200 mm', dimDia: '\u00d8 450 mm', dimScale: '5 m',
    heroTag: '20 kg bar, competition collars, calibrated plates',
    floorH: 'What is on the gym floor',
    floorLead: 'One open warehouse split into clear zones, so a heavy deadlift never shares space with a sled sprint. This is the floor plan as you will see it when you walk in.',
    planAlt: 'Floor plan of SALB: lifting platforms, racks, dumbbells and kettlebells, chalk station, mobility corner, sled lane, changing rooms and the entrance',
    k1h: 'Lifting platforms', k1p: '10 platforms, 2.4 by 2.4 m, each with a 20 kg competition bar and plates calibrated to the kilo.',
    k2h: 'Racks and benches', k2p: '6 squat racks with hooks that adjust every 2.5 cm, plus 3 competition-spec benches.',
    k3h: 'Sled lane', k3p: 'A 20 m turf lane for pushes and drags, with rowers and air bikes alongside.',
    k4h: 'Dumbbells and kettlebells', k4p: 'Dumbbells from 2 to 50 kg, kettlebells from 8 to 40 kg, and adjustable benches.',
    k5h: 'Mobility corner', k5p: 'Mats, resistance bands, foam rollers and plyo boxes for warming up and cooling down.',
    k6h: 'Chalk station', k6p: 'Chalk is free and allowed everywhere, with a brush to clean the bar after your session.',
    k7h: 'Changing rooms', k7p: 'One room for men and one for women, each with showers and day lockers that lock.',
    k8h: 'Entrance', k8p: 'The yellow gate on Street\u00a08. We meet you at the door and show you around before your first session.',
    calcH: 'Load the bar',
    calcLead: 'Type the total weight you want to lift and we work out the plates for each side, using our calibrated plate set. It loads heaviest first, the way we load bars on the floor.',
    calcKg: 'Target weight in kilograms',
    calcMinus: 'Remove 2.5 kg', calcPlus: 'Add 2.5 kg',
    calcHint: 'Smallest jump is 2.5 kg (a 1.25 kg plate on each side).',
    calcBar: 'Bar', bar20: '20 kg bar', bar15: '15 kg bar',
    calcCollars: 'Add competition collars (2.5 kg each side)',
    calcPresets: 'Common weights',
    calcTotal: 'Loaded on the bar', kg: 'kg',
    calcSide: 'Each side, inside to outside',
    ttH: 'Weekly class timetable',
    ttLead: 'Small-group classes with a coach, included with the coached classes add-on. Pick a day and a class type.',
    ttDay: 'Day', ttType: 'Class type', ttReset: 'Show all types',
    joinH: 'Build your membership',
    joinLead: 'Pick a length and add-ons and the price updates as you go. The longer the term, the lower the monthly price. Prices are illustrative.',
    mbLen: 'Membership length', mbTime: 'Access hours',
    mbFull: 'All hours', mbFullD: '5:30 AM to 11 PM, Fridays from 7 AM', mbIncl: 'Included',
    mbOff: 'Off-peak', mbOffD: 'Monday to Friday, 10 AM to 4 PM',
    mbAdd: 'Monthly add-ons',
    mbClasses: 'Coached group classes', mbClassesD: 'Every class on the weekly timetable, booked ahead',
    mbLocker: 'Your own locker', mbLockerD: 'Leave your lifting shoes and belt here',
    mbPt: 'Personal training', mbPtNote: 'One-off pack',
    slipH: 'Your membership', slipTag: 'Illustrative estimate', slipTotal: 'Total',
    fName: 'Name', fPhone: 'Mobile number', fPhoneH: 'A UAE number starting with 05, or your international number starting with +',
    fConsent: 'I agree to my details being used only to contact me about my request. <a href="../../privacy/">Privacy policy</a>',
    mbTrial: 'Book the free trial session', mbJoinBtn: 'Request this membership',
    mbBarGo: 'Finish request', mbNote: 'Nothing is saved or sent from this page. The button only prepares a WhatsApp message.',
    coachH: 'The SALB coaches',
    coachLead: 'Four coaches, each with a clear focus. You will meet one of them at your trial session, and they write your first weeks of training.',
    cReem: 'Reem', cReemF: 'The three lifts: squat, bench and deadlift, plus the women\u2019s strength class.',
    cFirst: 'First focus:', cReemX: 'Squat depth and a braced back before any weight goes on.',
    cOmar: 'Omar', cOmarF: 'Olympic lifting: the snatch and the clean and jerk, beginner to advanced.',
    cOmarX: 'Your snatch start position, and when to pull under the bar.',
    cDaniel: 'Daniel', cDanielF: 'Conditioning: sled, rower and kettlebells in short, measured rounds.',
    cDanielX: 'Your breathing and pacing in longer rounds.',
    cPriya: 'Priya', cPriyaF: 'Mobility: ankles, hips and shoulders, and getting back after minor injuries.',
    cPriyaX: 'Ankle and hip range that is holding your squat back.',
    firstH: 'Your first visit, set by set',
    firstLead: 'Like warm-up sets: we start light and add a little at a time. The trial session is 60 minutes and free.',
    s1h: 'Book the trial session', s1p: 'Use the membership form above. We reply on WhatsApp to confirm your time and coach.',
    s2h: 'Arrive ten minutes early', s2p: 'Flat shoes, comfortable clothes and a water bottle. Chalk and belts are on us.',
    s3h: 'Movement check with your coach', s3p: 'Squat, hip hinge and overhead press with the empty bar, so we know where you start.',
    st1: '20 kg', st2: '40 kg', st3: '60 kg', st4: '80 kg',
    s4h: 'A plan for your first four weeks', s4p: 'Try the weights that suit you and leave with the plan in writing. Then decide whether to join, no pressure.',
    faqH: 'Questions before you join',
    faqLead: 'If your question is not here, add it to your booking message and a coach will reply.',
    q1: 'I have no lifting experience. Is this gym for me?', a1: 'Yes. Beginner classes on the timetable are for learning the lifts, and your coach starts you on the empty bar until the technique is solid.',
    q2: 'Are there classes for women?', a2: 'Reem runs a women\u2019s strength class on Tuesdays and Thursdays at 7:30 PM. All other classes are mixed.',
    q3: 'Can I freeze my membership?', a3: 'On 6 and 12 month memberships you can freeze for up to 30 days for travel or injury, with two days\u2019 notice.',
    q4: 'What should I bring?', a4: 'Flat-soled or lifting shoes, clothes you can move in, and a water bottle. Chalk, belts and wrist wraps are provided.',
    q5: 'Does my membership renew automatically?', a5: 'No. It ends on its date, we send a reminder a week before, and renewing is your call.',
    q6: 'Is there parking?', a6: 'Yes, free parking in front of the warehouse and along Street 8.',
    visitH: 'Location and opening hours',
    visitLead: 'Between Sheikh Zayed Road and Al Khail Road, in the Al Quoz\u00a03 warehouse district. The yellow gate is on Street\u00a08.',
    mapAlt: 'Illustrative map: SALB at Warehouse 14 on Street 8, Al Quoz 3, between Sheikh Zayed Road and Al Khail Road',
    mSalb: 'SALB', mSzr: 'Sheikh Zayed Road', mKhail: 'Al Khail Road', mSt8: 'Street 8', mArea: 'Al Quoz 3',
    vAddrH: 'Address', vAddr: 'SALB Strength Club, Warehouse\u00a014, Street\u00a08, Al Quoz\u00a03, Dubai', vCopy: 'Copy address',
    vHoursH: 'Opening hours', vHoursCap: 'Weekly opening hours',
    dMonThu: 'Monday to Thursday', hWeek: '5:30 AM to 11 PM', dFri: 'Friday', hFri: '7 AM to 11 PM', dSatSun: 'Saturday and Sunday', hWeek2: '5:30 AM to 11 PM',
    vParkH: 'Getting here', vPark: 'Free parking in front of the warehouse. From Sheikh Zayed Road take the Al Quoz exit, then Street\u00a08 to the yellow gate.',
    footAddr: 'Warehouse\u00a014, Street\u00a08, Al Quoz\u00a03, Dubai',
    footHoursH: 'Hours', footHours: 'Daily 5:30 AM to 11 PM, Fridays from 7 AM',
    footPhoneH: 'Phone', footNav: 'Legal links', privacy: 'Privacy policy', terms: 'Terms',
    footSample: 'A sample site by <bdi>Androw</bdi>. The gym, names, prices and address are fictional.',
    dlgH: 'Your message is ready', close: 'Close', dlgSub: 'This is the message the gym would receive on WhatsApp:',
    dlgCopy: 'Copy message',
    dlgDemo: 'In the real version, this button opens WhatsApp to the gym\u2019s number with the message ready.'
  };

  Object.keys(EN).forEach(function (k) {
    EN[k] = EN[k].replace(/(\d) (AM|PM|kg|mm|m|cm)\b/g, '$1\u00a0$2');
  });

  // Strip control and bidi-override characters and squeeze spaces before free text goes into a message
  var clean = function (s) { return String(s).replace(/[\u0000-\u001F\u007F\u061C\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '').replace(/\s+/g, ' ').trim(); };

  var T = {
    ar: {
      title: 'صَلب نادي القوة | تمارين قوة بالبار في القوز، دبي',
      desc: 'صَلب نادي تمارين قوة بالبار في القوز 3، دبي: منصات رفع معايرة، حصص قوة ورفعات أولمبية وتحمّل وحركة، وحصة تجريبية مجانية. موقع نموذجي.',
      langLabel: 'EN, Switch to English', langText: 'EN', langLang: 'en',
      kg: 'كجم',
      calcAlt: function (t) { return 'البار محمّلًا بـ ' + t + ' كجم'; },
      times: function (n, kg) { return kg + ' كجم × ' + n; },
      noPlates: 'بلا أقراص',
      ok: function (list, t) { return 'على كل جهة: ' + list + '. <strong>المجموع ' + t + ' كجم.</strong>'; },
      bar: function (t) { return 'البار وحده يكفي: <strong>' + t + ' كجم</strong>، بلا أقراص.'; },
      light: function (tg, min) { return tg + ' كجم أخف من البار نفسه. أقل وزن ممكن <strong>' + min + ' كجم</strong>.'; },
      near: function (tg, lo, hi) { return 'لا يمكن تحميل ' + tg + ' كجم بالضبط، فأصغر قرص 1.25 كجم على كل جهة. أقرب وزن: <strong>' + lo + '</strong> أو <strong>' + hi + ' كجم</strong>. الرسم يعرض ' + lo + ' كجم.'; },
      heavy: function (tg, max) { return tg + ' كجم لا يتسع على كُم البار. أقصى ما يتسع هنا <strong>' + max + ' كجم</strong>، والرسم يعرضه.'; },
      invalid: 'اكتب الوزن بالأرقام، مثل 100 أو 142.5.',
      days: ['الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت', 'الأحد'],
      types: { str: 'قوة', oly: 'رفعات أولمبية', con: 'تحمّل', mob: 'حركة ومرونة' },
      titles: {
        squatBench: 'سكوات وبنش', dead: 'ديدلفت وسحب', women: 'قوة للسيدات', basics: 'أساسيات البار',
        snatch: 'الخطف', cj: 'الكلين والنتر', olyBasics: 'أساسيات الرفعات الأولمبية',
        sled: 'زلاجة وتجديف', kb: 'كيتلبل وجولات قصيرة', hips: 'الورك والكاحل', shoulders: 'الكتف والظهر العلوي'
      },
      levels: { all: 'كل المستويات', beg: 'مبتدئ', int: 'متوسط', adv: 'متقدم' },
      coaches: { reem: 'ريم', omar: 'عمر', daniel: 'دانيال', priya: 'بريا' },
      withCoach: function (c) { return 'مع ' + c; },
      min: function (m) { return m + ' دقيقة'; },
      am: 'ص', pm: 'م',
      count: function (n) { return n === 0 ? 'لا توجد حصص' : n === 1 ? 'حصة واحدة' : n === 2 ? 'حصتان' : n <= 10 ? n + ' حصص' : n + ' حصة'; },
      countLine: function (n, day, types, today) { return this.count(n) + (types ? ' (' + types + ')' : '') + (today ? ' اليوم، ' + day : ' يوم ' + day) + '.'; },
      today: 'اليوم', ended: 'انتهت',
      doneLine: function (d, n) { return d === n ? 'انتهت كلها.' : d === 1 ? 'انتهت منها واحدة.' : d === 2 ? 'انتهت منها اثنتان.' : 'انتهت منها ' + d + '.'; },
      empty: function (day, types) { return 'لا توجد حصص ' + types + ' يوم ' + day + '. جرّب يومًا آخر أو اعرض كل الأنواع.'; },
      dayCount: function (n) { return n === 0 ? 'لا حصص' : this.count(n); },
      more: function (n) { return 'و' + this.count(n) + ' أخرى في الجدول'; },
      month: function (m) { return m === 1 ? 'شهر' : m === 3 ? '3 أشهر' : m === 6 ? '6 أشهر' : '12 شهرًا'; },
      perMonth: 'درهم / شهر', cur: 'درهم',
      aed: function (v) { return v + '\u00a0درهم'; },
      save: function (v) { return 'توفّر ' + v + ' درهم شهريًا'; },
      base: 'السعر الأساسي',
      offP: function (v) { return 'خصم ' + v + ' درهم شهريًا'; },
      addP: function (v) { return '+ ' + v + ' درهم / شهر'; },
      ptNone: 'بدون', ptN: function (n) { return n + ' حصص'; }, ptEach: function (v) { return v + ' درهم للحصة'; }, ptNoneD: 'يمكن إضافتها لاحقًا',
      lineMembership: function (m, pm) { return 'اشتراك ' + m; },
      lineMembershipD: function (pm, m) { return pm + ' × ' + m; },
      lineOff: 'خارج أوقات الذروة', lineClasses: 'الحصص الجماعية', lineLocker: 'خزانة خاصة', linePt: function (n) { return 'تدريب شخصي (' + n + ' حصص)'; },
      equals: function (v, pt) { return 'الاشتراك يعادل ' + v + ' درهم شهريًا' + (pt ? '، والتدريب الشخصي يُدفع مرة واحدة.' : '.'); },
      ptOnce: 'التدريب الشخصي يُدفع مرة واحدة.',
      full: 'كل الأوقات', off: 'خارج أوقات الذروة',
      noAdds: 'بدون إضافات',
      errName: 'اكتب اسمك حتى يعرف المدرب من سيحضر.',
      errNameShort: 'الاسم قصير، اكتب اسمك كاملًا.',
      errPhoneEmpty: 'اكتب رقم الجوال حتى نرد عليك على واتساب.',
      errPhone: 'الرقم غير مكتمل. الرقم الإماراتي 10 أرقام يبدأ بـ 05، أو اكتب رقمك الدولي بعد علامة +.',
      errConsent: 'نحتاج موافقتك حتى نستخدم رقمك للرد على طلبك فقط.',
      msg: function (o) {
        return 'مرحبًا صَلب، أنا ' + o.name + '.\n' +
          (o.intent === 'trial' ? 'أريد حجز حصة تجريبية مجانية.' : 'أريد الاشتراك بهذه الباقة.') + '\n' +
          'الباقة: ' + o.len + '، ' + o.time + '.\n' +
          'الإضافات: ' + o.adds + '.\n' +
          'الإجمالي التقديري: ' + o.total + (o.m > 1 ? ' (الاشتراك ' + o.pm + ' شهريًا)' : '') + '.\n' +
          'رقمي: ' + o.phone;
      },
      copied: 'تم النسخ', copyFail: 'لم يتم النسخ، حدّد النص وانسخه يدويًا.',
      addrCopied: 'تم نسخ العنوان'
    },
    en: {
      title: 'SALB Strength Club | Barbell strength gym in Al Quoz, Dubai',
      desc: 'SALB is a barbell strength gym in Al Quoz 3, Dubai: calibrated platforms, strength, Olympic lifting, conditioning and mobility classes, and a free trial session. Sample site.',
      langLabel: 'ع، التبديل إلى العربية', langText: 'ع', langLang: 'ar',
      kg: 'kg',
      calcAlt: function (t) { return 'The bar loaded to ' + t + ' kg'; },
      times: function (n, kg) { return n + ' × ' + kg + ' kg'; },
      noPlates: 'No plates',
      ok: function (list, t) { return 'Each side: ' + list + '. <strong>Total ' + t + ' kg.</strong>'; },
      bar: function (t) { return 'The bar alone does it: <strong>' + t + ' kg</strong>, no plates.'; },
      light: function (tg, min) { return tg + ' kg is lighter than the bar itself. The lightest you can load is <strong>' + min + ' kg</strong>.'; },
      near: function (tg, lo, hi) { return tg + ' kg cannot be loaded exactly; the smallest plate is 1.25 kg a side. Closest: <strong>' + lo + '</strong> or <strong>' + hi + ' kg</strong>. The drawing shows ' + lo + ' kg.'; },
      heavy: function (tg, max) { return tg + ' kg will not fit on the sleeves. The most that fits here is <strong>' + max + ' kg</strong>, shown in the drawing.'; },
      invalid: 'Type the weight in numbers, like 100 or 142.5.',
      days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      daysShort: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      types: { str: 'Strength', oly: 'Olympic lifting', con: 'Conditioning', mob: 'Mobility' },
      titles: {
        squatBench: 'Squat and bench', dead: 'Deadlift and pulls', women: 'Women\u2019s strength', basics: 'Barbell basics',
        snatch: 'Snatch', cj: 'Clean and jerk', olyBasics: 'Olympic lifting basics',
        sled: 'Sled and row', kb: 'Kettlebell intervals', hips: 'Hips and ankles', shoulders: 'Shoulders and upper back'
      },
      levels: { all: 'All levels', beg: 'Beginner', int: 'Intermediate', adv: 'Advanced' },
      coaches: { reem: 'Reem', omar: 'Omar', daniel: 'Daniel', priya: 'Priya' },
      withCoach: function (c) { return 'with ' + c; },
      min: function (m) { return m + ' min'; },
      am: 'AM', pm: 'PM',
      count: function (n) { return n === 0 ? 'No classes' : n === 1 ? '1 class' : n + ' classes'; },
      countLine: function (n, day, types, today) { return this.count(n) + (types ? ' (' + types + ')' : '') + (today ? ' today, ' + day : ' on ' + day) + '.'; },
      today: 'Today', ended: 'Ended',
      doneLine: function (d, n) { return d === n ? 'All have ended.' : d + ' already ended.'; },
      empty: function (day, types) { return 'No ' + types + ' classes on ' + day + '. Try another day or show all types.'; },
      dayCount: function (n) { return n === 0 ? 'None' : this.count(n); },
      more: function (n) { return 'plus ' + n + ' more ' + (n === 1 ? 'class' : 'classes') + ' on the timetable'; },
      month: function (m) { return m === 1 ? '1 month' : m + ' months'; },
      perMonth: 'AED / month', cur: 'AED',
      aed: function (v) { return 'AED\u00a0' + v; },
      save: function (v) { return 'Save AED ' + v + ' a month'; },
      base: 'Base price',
      offP: function (v) { return 'AED\u00a0' + v + ' off a month'; },
      addP: function (v) { return '+ AED ' + v + ' / month'; },
      ptNone: 'None', ptN: function (n) { return n + ' sessions'; }, ptEach: function (v) { return 'AED ' + v + ' a session'; }, ptNoneD: 'You can add it later',
      lineMembership: function (m) { return m + ' membership'; },
      lineMembershipD: function (pm, m) { return pm + ' × ' + m; },
      lineOff: 'Off-peak', lineClasses: 'Coached classes', lineLocker: 'Own locker', linePt: function (n) { return 'Personal training (' + n + ' sessions)'; },
      equals: function (v, pt) { return 'The membership works out at AED\u00a0' + v + ' a month' + (pt ? '; personal training is paid once.' : '.'); },
      ptOnce: 'Personal training is paid once.',
      full: 'all hours', off: 'off-peak',
      noAdds: 'none',
      errName: 'Add your name so the coach knows who is coming.',
      errNameShort: 'That name is too short. Please write your full name.',
      errPhoneEmpty: 'Add your mobile number so we can reply on WhatsApp.',
      errPhone: 'That number looks incomplete. A UAE mobile has 10 digits starting with 05, or type your international number after a +.',
      errConsent: 'We need your consent to use your number only to reply to this request.',
      msg: function (o) {
        return 'Hi SALB, this is ' + o.name + '.\n' +
          (o.intent === 'trial' ? 'I would like to book a free trial session.' : 'I would like to sign up for this membership.') + '\n' +
          'Plan: ' + o.len + ', ' + o.time + '.\n' +
          'Add-ons: ' + o.adds + '.\n' +
          'Estimated total: ' + o.total + (o.m > 1 ? ' (membership ' + o.pm + ' a month)' : '') + '.\n' +
          'My number: ' + o.phone;
      },
      copied: 'Copied', copyFail: 'Could not copy. Select the text and copy it manually.',
      addrCopied: 'Address copied'
    }
  };

  var lang = 'ar';
  var AR = {}, AR_ARIA = {};
  $$('[data-i18n]').forEach(function (el) { AR[el.getAttribute('data-i18n')] = el instanceof SVGElement ? el.textContent : el.innerHTML; });
  $$('[data-i18n-aria]').forEach(function (el) { AR_ARIA[el.getAttribute('data-i18n-aria')] = el.getAttribute('aria-label'); });
  var DICT = { ar: AR, en: EN };

  function L() { return T[lang]; }
  function nf(v, frac) {
    return new Intl.NumberFormat(lang === 'ar' ? 'ar-AE' : 'en-AE', { numberingSystem: 'latn', maximumFractionDigits: frac == null ? 2 : frac }).format(v);
  }

  function applyLang(next, save) {
    lang = next === 'en' ? 'en' : 'ar';
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    var d = DICT[lang];
    $$('[data-i18n]').forEach(function (el) {
      var v = d[el.getAttribute('data-i18n')];
      if (v == null) return;
      if (el instanceof SVGElement) el.textContent = v; else el.innerHTML = v;
    });
    $$('[data-i18n-aria]').forEach(function (el) {
      var k = el.getAttribute('data-i18n-aria');
      var v = lang === 'ar' ? AR_ARIA[k] : EN[k];
      if (v) el.setAttribute('aria-label', v);
    });
    document.title = L().title;
    var md = $('meta[name="description"]'); if (md) md.setAttribute('content', L().desc);
    var lb = $('#lang-btn');
    lb.setAttribute('aria-label', L().langLabel);
    lb.setAttribute('lang', L().langLang);
    lb.textContent = L().langText;
    if (save) { try { localStorage.setItem('salb-lang', lang); } catch (e) { /* storage blocked */ } }
    renderCalc(false);
    renderTimetable();
    renderCoaches();
    renderMembership();
    revalidate();
  }

  /* ------------------------------------------------------------- nav menu */
  var navBtn = $('.nav__toggle'), navList = $('#nav-list');
  function setNav(open) {
    navBtn.setAttribute('aria-expanded', String(open));
    navList.classList.toggle('is-open', open);
  }
  navBtn.addEventListener('click', function () { setNav(navBtn.getAttribute('aria-expanded') !== 'true'); });
  navList.addEventListener('click', function (e) { if (e.target.closest('a')) setNav(false); });
  // a click anywhere outside the menu panel and its button closes it
  document.addEventListener('click', function (e) {
    if (navList.classList.contains('is-open') && !e.target.closest('#nav-list, .nav__toggle')) setNav(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && navList.classList.contains('is-open')) { setNav(false); navBtn.focus(); }
  });

  /* ------------------------------------------------------- shared helpers */
  function toLatinDigits(s) {
    return String(s).replace(/[\u0660-\u0669]/g, function (c) { return c.charCodeAt(0) - 0x0660; })
      .replace(/[\u06F0-\u06F9]/g, function (c) { return c.charCodeAt(0) - 0x06F0; });
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }

  /* ----------------------------------------------------- plate calculator */
  var calcForm = $('#calc-form'), kgIn = $('#calc-kg'), calcG = $('#calc-g'), calcList = $('#calc-list');
  var calcMsg = $('#calc-msg'), calcTotal = $('#calc-total'), stepper = $('.stepper');
  var prevPlates = [];

  // Accept plain numbers only (Arabic-Indic digits and , or ٫ as the decimal mark, an optional kg unit).
  // Anything else, like -50 or 1e3, is reported as invalid instead of being guessed at.
  function readTarget() {
    var raw = toLatinDigits(kgIn.value).trim().replace(/\s*(kg|كجم|كغ|كيلو)\.?$/i, '');
    if (!/^\d+([.,\u066B]\d*)?$/.test(raw)) return NaN;
    return parseFloat(raw.replace(/[,\u066B]/, '.'));
  }
  function calcState() {
    return { target: readTarget(), bar: +calcForm.elements.bar.value, collars: $('#calc-collars').checked };
  }
  function renderCalc(animate) {
    var st = calcState(), l = L();
    var res = Bar.solve(st.target, st.bar, st.collars);
    // which plates are new vs. last drawing (common prefix stays put)
    var from = 0;
    while (from < res.plates.length && from < prevPlates.length && res.plates[from].kg === prevPlates[from].kg) from++;
    var anim = animate && !reduce.matches && from < res.plates.length;
    calcG.innerHTML = Bar.draw({ plates: res.plates, bar: st.bar, collars: st.collars, id: 'c', theme: 'chalk', animFrom: anim ? from : null });
    prevPlates = res.plates;
    $('#calc-svg-t').textContent = l.calcAlt(nf(res.total));
    calcTotal.textContent = nf(res.total);

    var groups = Bar.group(res.plates);
    calcList.innerHTML = '';
    if (!groups.length && !st.collars) {
      calcList.innerHTML = '<li class="none">' + l.noPlates + '</li>';
    }
    groups.forEach(function (g) {
      var c = Bar.COLOURS[g.plate.c];
      var li = document.createElement('li');
      li.innerHTML = '<span class="sw' + (g.plate.d < 300 ? ' sw--sm' : '') + '" style="background:' + c.base + ';border-color:' + c.edge + '"></span>' +
        '<span dir="ltr">' + nf(g.plate.kg) + ' ' + l.kg + '</span><span class="x" dir="ltr">× ' + g.n + '</span>';
      calcList.appendChild(li);
    });
    if (st.collars) {
      var li = document.createElement('li');
      li.innerHTML = '<span class="sw sw--sm" style="background:#b3b7bc;border-color:#4d5156"></span><span>' + (lang === 'ar' ? 'طوق 2.5 كجم' : '2.5 kg collar') + '</span>';
      calcList.appendChild(li);
    }

    var listText = groups.map(function (g) { return l.times(g.n, nf(g.plate.kg)); }).join(lang === 'ar' ? '، ' : ', ');
    if (st.collars) listText += (listText ? (lang === 'ar' ? '، ' : ', ') : '') + (lang === 'ar' ? 'وطوق 2.5 كجم' : 'and a 2.5 kg collar');
    var tg = nf(st.target), msg = '', warn = true;
    switch (res.status) {
      case 'ok': msg = l.ok(listText, nf(res.total)); warn = false; break;
      case 'bar': msg = l.bar(nf(res.total)); warn = false; break;
      case 'light': msg = l.light(tg, nf(res.min)); break;
      case 'near': msg = l.near(tg, nf(res.low), nf(res.high)); break;
      case 'heavy': msg = l.heavy(tg, nf(res.max)); break;
      default: msg = l.invalid;
    }
    calcMsg.innerHTML = msg;
    calcMsg.classList.toggle('is-warn', warn);
    stepper.classList.toggle('is-bad', res.status === 'invalid');
    kgIn.setAttribute('aria-invalid', res.status === 'invalid' ? 'true' : 'false');
    $('[data-step="-2.5"]').disabled = !(st.target > res.min);
    $('[data-step="2.5"]').disabled = st.target >= res.max;
    $$('.presets button').forEach(function (b) { b.setAttribute('aria-pressed', String(+b.dataset.kg === st.target)); });
  }
  kgIn.addEventListener('input', function () { renderCalc(true); });
  calcForm.addEventListener('change', function (e) { if (e.target !== kgIn) renderCalc(true); });
  calcForm.addEventListener('submit', function (e) { e.preventDefault(); });
  $$('.stepper__btn').forEach(function (b) {
    b.addEventListener('click', function () {
      var st = calcState(), res = Bar.solve(st.target, st.bar, st.collars);
      var cur = isNaN(st.target) ? res.min : st.target;
      var step = +b.dataset.step;
      var next = step > 0 ? Math.floor(cur / 2.5 + 1e-9) * 2.5 + 2.5 : Math.ceil(cur / 2.5 - 1e-9) * 2.5 - 2.5;
      next = Math.min(Math.max(next, res.min), res.max);
      kgIn.value = String(next);
      renderCalc(true);
    });
  });
  $$('.presets button').forEach(function (b) {
    b.addEventListener('click', function () { kgIn.value = b.dataset.kg; renderCalc(true); });
  });

  /* ------------------------------------------------------------ timetable */
  // [dayIndex 0=Mon, "HH:MM", type, titleKey, coach, level, minutes]
  var CLASSES = [
    [0, '06:00', 'str', 'squatBench', 'reem', 'all', 60], [0, '07:15', 'mob', 'hips', 'priya', 'all', 45], [0, '12:30', 'con', 'kb', 'daniel', 'all', 45],
    [0, '18:00', 'oly', 'snatch', 'omar', 'int', 75], [0, '19:30', 'str', 'basics', 'reem', 'beg', 60], [0, '20:45', 'con', 'sled', 'daniel', 'all', 45],
    [1, '06:00', 'oly', 'olyBasics', 'omar', 'beg', 60], [1, '07:15', 'con', 'sled', 'daniel', 'all', 45], [1, '12:30', 'str', 'dead', 'reem', 'int', 60],
    [1, '18:00', 'mob', 'shoulders', 'priya', 'all', 45], [1, '19:30', 'str', 'women', 'reem', 'all', 60], [1, '20:45', 'oly', 'cj', 'omar', 'adv', 75],
    [2, '06:00', 'str', 'dead', 'reem', 'int', 60], [2, '07:15', 'mob', 'shoulders', 'priya', 'all', 45], [2, '12:30', 'con', 'sled', 'daniel', 'all', 45],
    [2, '18:00', 'str', 'squatBench', 'reem', 'int', 75], [2, '19:30', 'oly', 'olyBasics', 'omar', 'beg', 60], [2, '20:45', 'mob', 'hips', 'priya', 'all', 45],
    [3, '06:00', 'con', 'kb', 'daniel', 'all', 45], [3, '07:15', 'str', 'basics', 'reem', 'beg', 60], [3, '12:30', 'mob', 'hips', 'priya', 'all', 45],
    [3, '18:00', 'oly', 'snatch', 'omar', 'adv', 75], [3, '19:30', 'str', 'women', 'reem', 'all', 60], [3, '20:45', 'con', 'sled', 'daniel', 'all', 45],
    [4, '08:00', 'str', 'squatBench', 'reem', 'all', 75], [4, '09:30', 'mob', 'hips', 'priya', 'all', 45], [4, '17:00', 'con', 'kb', 'daniel', 'all', 45],
    [4, '18:30', 'oly', 'cj', 'omar', 'int', 75],
    [5, '08:00', 'oly', 'olyBasics', 'omar', 'beg', 60], [5, '09:30', 'str', 'dead', 'reem', 'all', 75], [5, '11:00', 'mob', 'shoulders', 'priya', 'all', 45],
    [6, '09:00', 'mob', 'hips', 'priya', 'all', 60], [6, '10:30', 'str', 'basics', 'reem', 'beg', 60], [6, '17:00', 'con', 'sled', 'daniel', 'all', 45]
  ];
  var TYPES = ['str', 'oly', 'con', 'mob'];
  var ICONS = {
    str: '<path d="M2 12h20M5 8v8M8 5.5v13M16 5.5v13M19 8v8"/>',
    oly: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.6"/><path d="M12 3v3.2M12 17.8V21"/>',
    con: '<path d="M8.9 20.6h6.2a7.6 7 0 1 0-6.2 0z"/><path d="M6.7 9.6V6.6a2.9 2.9 0 0 1 2.9-2.9h4.8a2.9 2.9 0 0 1 2.9 2.9v3"/>',
    mob: '<path d="M8 8.5h9a3.75 3.75 0 0 1 0 7.5H8"/><ellipse cx="8" cy="12.25" rx="2.1" ry="3.75"/><path d="M13 8.5v7.5M3 19.5h18"/>'
  };
  var LEVEL_BARS = { beg: 1, int: 2, adv: 3, all: 0 };
  var ttDays = $('#tt-days'), ttTypes = $('#tt-types'), ttList = $('#tt-list'), ttCount = $('#tt-count'), ttEmpty = $('#tt-empty');
  // Day and minute of the day in Dubai, wherever the visitor is
  function dubaiNow() {
    try {
      var o = {};
      new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Dubai', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
        .formatToParts(new Date()).forEach(function (p) { o[p.type] = p.value; });
      var d = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(o.weekday);
      return { day: d < 0 ? 0 : d, min: (+o.hour % 24) * 60 + (+o.minute) };
    } catch (e) {
      var n = new Date(Date.now() + 4 * 3600000); // Dubai is UTC+4 all year
      return { day: (n.getUTCDay() + 6) % 7, min: n.getUTCHours() * 60 + n.getUTCMinutes() };
    }
  }
  function toMin(hm) { var p = hm.split(':'); return +p[0] * 60 + +p[1]; }
  var selDay = dubaiNow().day;
  var selTypes = [];

  function fmtTime(hm) {
    var p = hm.split(':'), h = +p[0], m = p[1], l = L();
    var suf = h < 12 ? l.am : l.pm, h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + ':' + m + ' <small>' + suf + '</small>';
  }
  function fmtTimePlain(hm) { return fmtTime(hm).replace(/<\/?small>/g, ''); }
  function typeNames(list) { var l = L(); return list.map(function (t) { return l.types[t]; }).join(lang === 'ar' ? ' و' : ' and '); }

  function buildFilters() {
    ttDays.innerHTML = '';
    for (var d = 0; d < 7; d++) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'tt__day'; b.setAttribute('role', 'radio'); b.dataset.day = d;
      ttDays.appendChild(b);
    }
    ttTypes.innerHTML = '';
    TYPES.forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'tt__type'; b.dataset.type = t; b.setAttribute('aria-pressed', 'false');
      ttTypes.appendChild(b);
    });
  }
  function renderTimetable() {
    var l = L(), now = dubaiNow();
    $$('.tt__day', ttDays).forEach(function (b) {
      var d = +b.dataset.day;
      var n = CLASSES.filter(function (c) { return c[0] === d && (!selTypes.length || selTypes.indexOf(c[2]) > -1); }).length;
      var today = d === now.day;
      b.classList.toggle('is-today', today);
      // phones: English day names shorten (the full name stays for screen readers) and today's count moves to the status line
      b.innerHTML = '<span class="tt__dn">' + l.days[d] + '</span>' + (l.daysShort ? '<span class="tt__ds" aria-hidden="true">' + l.daysShort[d] + '</span>' : '') +
        '<small>' + (today ? '<span class="tt__tday">' + l.today + '</span><span class="tt__tn">' + (lang === 'ar' ? '، ' : ', ') + l.dayCount(n) + '</span>' : l.dayCount(n)) + '</small>';
      b.setAttribute('aria-checked', String(d === selDay));
      b.tabIndex = d === selDay ? 0 : -1;
    });
    $$('.tt__type', ttTypes).forEach(function (b) {
      var t = b.dataset.type;
      b.innerHTML = '<span class="tick" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>' +
        '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[t] + '</svg><span>' + l.types[t] + '</span>';
      b.setAttribute('aria-pressed', String(selTypes.indexOf(t) > -1));
    });
    var rows = CLASSES.filter(function (c) { return c[0] === selDay && (!selTypes.length || selTypes.indexOf(c[2]) > -1); });
    var isToday = selDay === now.day, done = 0;
    ttList.innerHTML = rows.map(function (c) {
      var lv = LEVEL_BARS[c[5]], bars = '';
      for (var i = 1; i <= 3; i++) bars += '<i class="' + (lv === 0 || i <= lv ? 'on' : '') + '"></i>';
      // classes that already ended today (Dubai time) are dimmed and tagged
      var past = isToday && toMin(c[1]) + c[6] <= now.min;
      if (past) done++;
      return '<li class="tt__row' + (past ? ' is-past' : '') + '" data-type="' + c[2] + '">' +
        '<span class="tt__time">' + fmtTime(c[1]) + (past ? '<span class="tt__tag">' + l.ended + '</span>' : '') + '</span>' +
        '<span class="tt__name"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[c[2]] + '</svg><span>' + l.titles[c[3]] + '<small>' + l.types[c[2]] + '</small></span></span>' +
        '<span class="tt__coach">' + l.withCoach(l.coaches[c[4]]) + '</span>' +
        '<span class="tt__level"><span class="bars" aria-hidden="true">' + bars + '</span>' + l.levels[c[5]] + '</span>' +
        '<span class="tt__dur">' + l.min(c[6]) + '</span></li>';
    }).join('');
    var tn = selTypes.length ? typeNames(selTypes) : '';
    var line = l.countLine(rows.length, l.days[selDay], tn, isToday) + (done ? ' ' + l.doneLine(done, rows.length) : '');
    if (ttCount.textContent !== line) ttCount.textContent = line;
    ttEmpty.hidden = rows.length > 0;
    ttList.hidden = rows.length === 0;
    if (!rows.length) $('#tt-empty-t').textContent = l.empty(l.days[selDay], tn);
  }
  function pickDay(d, focus) {
    selDay = (d + 7) % 7;
    renderTimetable();
    if (focus) ttDays.children[selDay].focus();
  }
  ttDays.addEventListener('click', function (e) { var b = e.target.closest('.tt__day'); if (b) pickDay(+b.dataset.day, true); });
  ttDays.addEventListener('keydown', function (e) {
    var rtl = root.dir === 'rtl', k = e.key, d = selDay;
    if (k === 'ArrowDown' || k === (rtl ? 'ArrowLeft' : 'ArrowRight')) d++;
    else if (k === 'ArrowUp' || k === (rtl ? 'ArrowRight' : 'ArrowLeft')) d--;
    else if (k === 'Home') d = 0;
    else if (k === 'End') d = 6;
    else return;
    e.preventDefault();
    pickDay(d, true);
  });
  ttTypes.addEventListener('click', function (e) {
    var b = e.target.closest('.tt__type'); if (!b) return;
    var t = b.dataset.type, i = selTypes.indexOf(t);
    if (i > -1) selTypes.splice(i, 1); else selTypes.push(t);
    selTypes.sort(function (a, c) { return TYPES.indexOf(a) - TYPES.indexOf(c); });
    renderTimetable();
  });
  $('#tt-reset').addEventListener('click', function () {
    selTypes = []; renderTimetable(); ttTypes.querySelector('.tt__type').focus();
  });

  /* -------------------------------------------------------------- coaches */
  function renderCoaches() {
    var l = L();
    $$('.coach').forEach(function (card) {
      var id = card.dataset.coach;
      var mine = CLASSES.filter(function (c) { return c[4] === id; });
      var shown = mine.slice(0, 3);
      var ul = $('.coach__slots', card);
      ul.innerHTML = shown.map(function (c) {
        return '<li><span>' + l.days[c[0]] + (lang === 'ar' ? '، ' : ', ') + l.titles[c[3]] + '</span><span>' + fmtTimePlain(c[1]) + '</span></li>';
      }).join('') + (mine.length > 3 ? '<li><span>' + l.more(mine.length - 3) + '</span></li>' : '');
    });
  }

  /* ---------------------------------------------------- membership builder */
  var LEN = [{ m: 1, pm: 450 }, { m: 3, pm: 410 }, { m: 6, pm: 375 }, { m: 12, pm: 340 }];
  var OFF = 90, CLS = 150, LOCK = 60;
  var PT = [{ n: 0, p: 0 }, { n: 4, p: 720 }, { n: 8, p: 1360 }, { n: 12, p: 1920 }];
  var mbForm = $('#mb-form');
  var mbLen = $('#mb-len'), mbPt = $('#mb-pt');

  function buildMembership() {
    mbLen.innerHTML = LEN.map(function (o, i) {
      return '<label class="tile"><input type="radio" name="len" value="' + o.m + '"' + (i === 1 ? ' checked' : '') + '>' +
        '<span class="tile__t" data-k="t"></span><span class="tile__p"><bdi data-k="p"></bdi></span><span class="tile__u" data-k="u"></span><span class="tile__s" data-k="s"></span></label>';
    }).join('');
    mbPt.innerHTML = PT.map(function (o, i) {
      return '<label class="tile"><input type="radio" name="pt" value="' + o.n + '"' + (i === 0 ? ' checked' : '') + '>' +
        '<span class="tile__t" data-k="t"></span><span class="tile__p"><bdi data-k="p"></bdi></span><span class="tile__u" data-k="u"></span><span class="tile__s" data-k="s"></span></label>';
    }).join('');
  }
  function mbState() {
    var f = mbForm.elements;
    var m = +f.len.value, len = LEN.filter(function (o) { return o.m === m; })[0];
    var pt = PT.filter(function (o) { return o.n === +f.pt.value; })[0];
    var off = f.time.value === 'off', cls = f.classes.checked, lock = f.locker.checked;
    var monthly = len.pm - (off ? OFF : 0) + (cls ? CLS : 0) + (lock ? LOCK : 0);
    var total = monthly * m + pt.p;
    // the per-month figure is the membership alone; a PT pack is a one-off payment
    return { m: m, len: len, pt: pt, off: off, cls: cls, lock: lock, total: total, pm: monthly };
  }
  function renderMembership() {
    var l = L(), s = mbState();
    $$('.tile', mbLen).forEach(function (t, i) {
      var o = LEN[i];
      $('[data-k="t"]', t).textContent = l.month(o.m);
      $('[data-k="p"]', t).textContent = nf(o.pm);
      $('[data-k="u"]', t).textContent = l.perMonth;
      var sv = $('[data-k="s"]', t);
      sv.textContent = o.m === 1 ? l.base : l.save(nf(LEN[0].pm - o.pm));
      sv.classList.toggle('is-base', o.m === 1);
    });
    $$('.tile', mbPt).forEach(function (t, i) {
      var o = PT[i];
      $('[data-k="t"]', t).textContent = o.n ? l.ptN(o.n) : l.ptNone;
      $('[data-k="p"]', t).textContent = nf(o.p);
      $('[data-k="u"]', t).textContent = l.cur;
      $('[data-k="s"]', t).textContent = o.n ? l.ptEach(nf(o.p / o.n)) : l.ptNoneD;
    });
    $('#mb-off-p').textContent = l.offP(OFF);
    $('#mb-classes-p').textContent = l.addP(CLS);
    $('#mb-locker-p').textContent = l.addP(LOCK);

    var lines = [];
    lines.push([l.lineMembership(l.month(s.m)), l.lineMembershipD(nf(s.len.pm), s.m), s.len.pm * s.m]);
    if (s.off) lines.push([l.lineOff, l.lineMembershipD(nf(OFF), s.m), -OFF * s.m]);
    if (s.cls) lines.push([l.lineClasses, l.lineMembershipD(nf(CLS), s.m), CLS * s.m]);
    if (s.lock) lines.push([l.lineLocker, l.lineMembershipD(nf(LOCK), s.m), LOCK * s.m]);
    if (s.pt.n) lines.push([l.linePt(s.pt.n), '', s.pt.p]);
    $('#slip-lines').innerHTML = lines.map(function (r) {
      var v = (r[2] < 0 ? '- ' : '') + l.aed(nf(Math.abs(r[2])));
      return '<li><span>' + r[0] + (r[1] ? '<small dir="ltr">' + r[1] + '</small>' : '') + '</span><span><bdi>' + v + '</bdi></span></li>';
    }).join('');
    $('#slip-total').innerHTML = '<bdi>' + l.aed(nf(s.total)) + '</bdi>';
    var pmLine = s.m > 1 ? l.equals(nf(s.pm), s.pt.n > 0) : (s.pt.n ? l.ptOnce : '');
    $('#slip-pm').textContent = pmLine;
    $('#slip-pm').hidden = !pmLine;
    $('#mb-bar-total').innerHTML = '<bdi>' + l.aed(nf(s.total)) + '</bdi>';
  }
  mbForm.addEventListener('change', function (e) {
    if (['len', 'time', 'classes', 'locker', 'pt'].indexOf(e.target.name) > -1) renderMembership();
  });

  // validation
  function normPhone(v) {
    var p = toLatinDigits(v).replace(/[\s\-().\u200e\u200f]/g, '');
    if (p.indexOf('00') === 0) p = '+' + p.slice(2);
    if (p.indexOf('+971') === 0) p = '0' + p.slice(4);
    else if (/^971\d{9}$/.test(p)) p = '0' + p.slice(3);
    if (/^5\d{8}$/.test(p)) p = '0' + p;
    return p;
  }
  function phoneOk(p) { return /^05[024568]\d{7}$/.test(p) || /^\+(?!971)\d{8,15}$/.test(p); }
  function setErr(input, errEl, msg) {
    errEl.textContent = msg || '';
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  }
  var CHECKS = {
    'mb-name': function (el) {
      var v = clean(el.value);
      return !v ? L().errName : v.length < 2 ? L().errNameShort : '';
    },
    'mb-phone': function (el) {
      var v = normPhone(clean(el.value));
      return !v ? L().errPhoneEmpty : !phoneOk(v) ? L().errPhone : '';
    },
    'mb-consent': function (el) { return el.checked ? '' : L().errConsent; }
  };
  function checkField(id) {
    var el = document.getElementById(id), msg = CHECKS[id](el);
    setErr(el, document.getElementById(id + '-e'), msg);
    return !msg;
  }
  function validate() {
    var first = null;
    ['mb-name', 'mb-phone', 'mb-consent'].forEach(function (id) {
      if (!checkField(id) && !first) first = document.getElementById(id);
    });
    return { ok: !first, first: first, name: clean($('#mb-name').value), phone: normPhone(clean($('#mb-phone').value)) };
  }
  // after a language switch, errors already on screen are rewritten in the new language
  function revalidate() {
    Object.keys(CHECKS).forEach(function (id) {
      if (document.getElementById(id).getAttribute('aria-invalid') === 'true') checkField(id);
    });
  }
  ['mb-name', 'mb-phone'].forEach(function (id) {
    $('#' + id).addEventListener('blur', function () { if (this.getAttribute('aria-invalid') === 'true') checkField(id); });
  });
  // show Arabic-Indic digits typed into the phone field as 0-9
  $('#mb-phone').addEventListener('blur', function () {
    var v = toLatinDigits(this.value);
    if (v !== this.value) this.value = v;
  });
  $('#mb-consent').addEventListener('change', function () { if (this.checked) setErr(this, $('#mb-consent-e'), ''); });

  mbForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var intent = (e.submitter && e.submitter.value) || 'trial';
    var v = validate();
    if (!v.ok) { v.first.focus(); return; }
    var l = L(), s = mbState();
    var adds = [];
    if (s.cls) adds.push(l.lineClasses);
    if (s.lock) adds.push(l.lineLocker);
    if (s.pt.n) adds.push(l.linePt(s.pt.n));
    var text = l.msg({
      intent: intent, name: v.name, phone: v.phone,
      len: l.month(s.m), time: s.off ? l.off : l.full,
      adds: adds.length ? adds.join(lang === 'ar' ? '، ' : ', ') : l.noAdds,
      total: l.aed(nf(s.total)), pm: l.aed(nf(s.pm)), m: s.m
    });
    openDialog(text, e.submitter);
  });

  /* ---------------------------------------------------------------- dialog */
  var dlg = $('#wa-dialog'), lastFocus = null;
  function openDialog(text, opener) {
    lastFocus = opener || document.activeElement;
    $('#dlg-msg').textContent = text;
    $('#dlg-copied').textContent = '';
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    $('#dlg-copy').focus();
  }
  function closeDialog() { if (dlg.open) dlg.close(); }
  dlg.addEventListener('close', function () { if (lastFocus && lastFocus.focus) lastFocus.focus(); });
  $('#dlg-close').addEventListener('click', closeDialog);
  dlg.addEventListener('click', function (e) { if (e.target === dlg) closeDialog(); });
  $('#dlg-copy').addEventListener('click', function () {
    copyText($('#dlg-msg').textContent.replace(/\u00a0/g, ' ')).then(function (ok) { $('#dlg-copied').textContent = ok ? L().copied : L().copyFail; });
  });
  $('#copy-addr').addEventListener('click', function () {
    copyText($('#addr-text').textContent.replace(/\u00a0/g, ' ').trim()).then(function (ok) { $('#addr-copied').textContent = ok ? L().addrCopied : L().copyFail; });
  });

  /* ---------------------------------------------------------------- start */
  buildFilters();
  buildMembership();
  setInterval(renderTimetable, 60000);
  $('#lang-btn').addEventListener('click', function () { applyLang(lang === 'ar' ? 'en' : 'ar', true); });
  var saved = null;
  try { saved = localStorage.getItem('salb-lang'); } catch (e) { saved = null; }
  applyLang(saved === 'en' ? 'en' : 'ar', false);
})();
