if (window.top !== window.self) { try { window.top.location = window.self.location.href; } catch (e) { document.documentElement.style.display = 'none'; } }
(function () {
  'use strict';

  /* ---------- helpers ---------- */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var NF = new Intl.NumberFormat('en-US', { numberingSystem: 'latn', maximumFractionDigits: 0 });
  var fmt = function (n) { return NF.format(n); };
  var toLatin = function (s) {
    return String(s || '')
      .replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (d) { return String(d.charCodeAt(0) - 0x06F0); });
  };
  /* strip control and bidi-override characters from free text before it goes into the message */
  var clean = function (s) { return String(s).replace(/[\u0000-\u001F\u007F\u061C\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '').replace(/\s+/g, ' ').trim(); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };

  /* isolate LTR number ranges inside Arabic plain text, so 480-820 is not shown as 820-480 */
  var iso = function (x) { return '\u2066' + x + '\u2069'; };
  /* Arabic number agreement: 1 and 2 without the digit, 3-10 plural, 11+ singular accusative */
  var arN = function (n, f, wrap) {
    var d = wrap ? wrap(n) : String(n);
    if (n === 1) return f[0];
    if (n === 2) return f[1];
    if (n >= 3 && n <= 10) return d + ' ' + f[2];
    return d + ' ' + f[3];
  };
  var AR_H = ['ساعة', 'ساعتان', 'ساعات', 'ساعة'], AR_MIN = ['دقيقة', 'دقيقتان', 'دقائق', 'دقيقة'], AR_MON = ['شهر', 'شهران', 'أشهر', 'شهرًا'];
  var LANG_KEY = 'azm-lang';
  var lang = 'ar';

  /* ---------- static dictionary (English; Arabic is read from the page) ---------- */
  var EN = {
    skip: 'Skip to content',
    demo: 'Sample project by Androw: the name, prices and addresses are for illustration only',
    demoBack: 'Back to work', demoAria: 'Notice',
    brandName: 'AZM', brandSub: 'Auto Service',
    navAria: 'Sections', menu: 'Menu',
    nav1: 'Plan your service', nav2: 'Services', nav3: 'How we work', nav4: 'Prices', nav5: 'FAQ', nav6: 'Location',
    bookCta: 'Book a slot',
    heroTag: 'Mechanical service center · Al Safa, Jeddah',
    heroH: 'Car servicing in Jeddah, with a written price before we start any work',
    heroP: 'Oil and filters, brakes, batteries, AC and computer diagnostics at AZM in Al Safa. Enter your odometer reading to see what is due now and what can wait, with an estimated price per item, then book your slot.',
    heroBtn1: 'Plan your car\u2019s service', heroBtn2: 'Book a slot directly',
    f1t: 'Saturday to Thursday', f1d: '8 AM - 10 PM', f2t: 'Friday', f2d: '4 PM - 10 PM', f3t: 'Pick-up and drop-off', f3d: 'Within Jeddah, for an estimated fee',
    bayTitle: 'Drawing of a sedan raised on a lift in the workshop, with numbers pointing to service points: oil, battery, cabin filter, brakes and tyres',
    bayCap: 'Numbered service points in the drawing', legendAria: 'Service points in the drawing',
    lg1: 'Engine oil and filter', lg2: 'Battery', lg3: 'Cabin (AC) filter', lg4: 'Brakes', lg5: 'Tyres',
    plH: 'What does your car need right now?',
    plP: 'Six details about your car are enough. We work out what is due now and what is coming up, with an estimated price per item and the approximate time in the bay.',
    qType: 'Car type', tSedan: 'Sedan', tSuv: 'SUV', tPickup: 'Pickup',
    qOdo: 'Odometer reading now', qLast: 'Odometer at the last oil change', qLastNo: 'I don\u2019t remember',
    qOil: 'Engine oil type', oMin: 'Mineral', oSyn: 'Synthetic', every: 'every',
    qMonths: 'Last service was', m1: 'Less than 3 months ago', m2: '3 to 6 months ago', m3: '6 to 12 months ago', m4: 'Over a year ago',
    qBrake: 'Last brake check', b1: 'Less than 6 months ago', b2: '6 to 12 months ago', b3: 'Over a year ago', b4: 'I don\u2019t remember',
    plNote: 'General guideline intervals. Your manufacturer\u2019s handbook is what matters most.',
    plNote2: 'We only know your oil and brake history from what you entered. Any other item whose mileage mark has passed is marked \u201cto check\u201d: if it was done on time, you don\u2019t need it now.',
    gLab: 'km until the next oil change', odoLab: 'Odometer',
    kDue: 'Due now', kSoon: 'Soon or to check', kOk: 'Not due yet', lampsAria: 'Status of service items',
    itH: 'Suggested items for your visit', itP: 'Items due now are ticked for you. Add or remove what you like and the total follows.',
    itEmpty: 'Nothing is due or coming up based on what you entered. A quick check at your next visit is enough.',
    tLab: 'Estimated total', tTime: 'Approximate time in the bay', sar: 'SAR', sarEst: 'SAR, estimate',
    toBook: 'Book a slot for these items',
    itFine: 'Prices are illustrative estimates and include labour. The final price is in the written estimate after inspection.',
    bkH: 'Book your slot on the lift',
    bkP: 'Pick the day and your arrival time. On Fridays we open from 4 PM only, and booked times are crossed out.',
    qDay: 'Day', qSlot: 'Time',
    qCar: 'Car make and model', phCar: 'Toyota Camry 2019', qPlate: 'Plate number', optional: '(optional)', phPlate: 'ABC 1234',
    qName: 'Name', qMobile: 'Mobile number', mobileHint: 'Saudi mobile starting with 05 or +966',
    qPickup: 'Pick-up and drop-off from your place in Jeddah', qDistrict: 'District we collect the car from', phDistrict: 'e.g. Al Rawdah',
    consent: 'I agree to my details being used only to contact me about my booking', privacy: 'Privacy policy', privacyRead: 'Read the privacy policy', terms: 'Terms',
    submit: 'Review booking message', noStore: 'This is a demo: we do not store your details or send them anywhere.',
    sumH: 'Booking summary', sCar: 'Car', sOdo: 'Odometer', sWhen: 'Slot', sPickup: 'Pick-up', sItems: 'Items', editItems: 'Edit items',
    svH: 'Our services in detail', svP: 'Each service lists what we check, what we replace, and the usual time on the lift.',
    bays: 'Three lifts in the workshop', baysFree: 'the third kept for advance bookings only', specAria: 'Service list',
    cSvc: 'Service', cWhat: 'What we do', cTime: 'Time',
    s1h: 'Scheduled service by mileage', s1p: 'We follow your manufacturer\u2019s schedule and carry out that stage: oil, filters, fluids and a check of the key parts, with a written report.',
    s2h: 'Engine oil and filters', s2p: 'Mineral or synthetic oil as the manufacturer recommends, a new oil filter, and we show you the air and cabin filters before suggesting a change.',
    s3h: 'Brakes', s3p: 'Pad and disc thickness measured with a gauge, pad replacement, disc skimming or replacement, and brake fluid change.',
    s4h: 'Battery and alternator', s4p: 'Battery and alternator tested with a meter, and a new battery fitted if needed, with the car\u2019s settings reset after fitting.',
    s5h: 'Air conditioning', s5p: 'Pressure and refrigerant leak test, gas refilled by correct weight, and the cabin filter cleaned or replaced. A Jeddah summer is hard on AC.',
    s6h: 'Computer diagnostics', s6p: 'We read the fault codes and explain each one plainly, separating what needs fixing now from what can be watched.',
    s7h: 'Tyres', s7p: 'Rotation, balancing, pressure set, and the tyre\u2019s production date read. We tell you whether it will last the summer.',
    poH: 'Before we start, we call you',
    poP: 'What scares car owners most at a workshop is the surprise bill. So every car follows three fixed rules:',
    r1h: 'A written estimate before any work', r1p: 'After inspection you get an estimate on WhatsApp listing every item: part price and labour, with an OEM and an aftermarket option where available.',
    r2h: 'Nothing added without your OK', r2p: 'If something new turns up during the work, we stop and call you first. Anything you didn\u2019t approve stays off the bill.',
    r3h: 'Your old parts come back to you', r3p: 'Pads, filters and every part we replace go in a bag marked with your plate, left in the boot so you can see them yourself.',
    shTitle: 'Service estimate', shCar: 'Toyota Camry 2019', shItem: 'Item', shPart: 'Part', shLabor: 'Labour',
    shR1: 'Synthetic 5W-30 + filter', shR2: 'Front brake pads', shR3: 'Cabin filter', shR4: 'Front disc skimming', shFlag: 'Awaiting your OK',
    shSum: 'Approved', shOk: 'Customer approval by phone', bagCap: 'Your old parts, bagged in the boot',
    shNotes: 'Technician notes', shNote: 'Every replaced part goes back with the car', bagPlate: 'PLATE 4821',
    prH: 'Prices before you ask', prP: 'Illustrative estimates in SAR, labour included. The final figure depends on your car and the parts you choose, and you get it in writing before we start.',
    prCap: 'Estimated prices by car type in Saudi riyals', pc0: 'Service',
    p1: 'Mineral oil + filter', p1s: 'Up to 4 litres of oil', p2: 'Synthetic oil + filter', p2s: 'Depends on brand and grade',
    p3: 'Front brake pads', p3s: 'Aftermarket or OEM', p4: 'Computer diagnostics', p4s: 'Every code explained',
    p5: 'AC refrigerant refill', p5s: 'After a leak test', p6: 'Rotate and balance 4 tyres', p6s: 'With pressure set',
    p7: 'New battery, fitted', p7s: 'Depends on capacity',
    p8: 'Engine air filter', p8s: 'We show you the old one first', p9: 'Cabin (AC) filter', p9s: 'Less dust inside the car',
    p10: 'Brake check', p10s: 'Pads and discs measured', p11: 'Battery and alternator test', p11s: 'With a tester',
    p12: 'Coolant change', p12s: 'Hoses checked too', p13: 'Spark plugs', p13s: 'Depends on cylinder count',
    p14: 'Transmission fluid', p14s: 'Partial change, automatic',
    g1: 'Oil and filters', g2: 'Brakes and tyres', g3: 'Battery, AC and diagnostics', g4: 'Fluids and spark plugs',
    fqH: 'Questions car owners ask us', fqP: 'Didn\u2019t find yours? Add it to your booking message and we\u2019ll answer before your slot.',
    q1: 'How long will my car stay with you?', a1: 'An oil and filter change takes 30 to 45 minutes, and most scheduled services finish within two hours. If the work takes longer, the written estimate says so.',
    q2: 'Do you use OEM parts?', a2: 'Where both exist, the estimate gives you two options: an OEM part and a known aftermarket part, each with its price. You choose.',
    q3: 'What if you find a fault that wasn\u2019t in the booking?', a3: 'We stop at that item and call you, and send you a photo and the price. If you say no, we finish the original booking only.',
    q4: 'How does pick-up and drop-off work?', a4: 'A driver from the center collects the car from your home or work within Jeddah and returns it when we finish. The fee is an estimated 60 SAR for both trips and shows in your booking summary.',
    q5: 'Do I need to book ahead?', a5: 'A booking holds a lift for the hour you pick. Without one we serve you at the first free lift, which can mean a wait on Thursday evenings.',
    q6: 'How can I pay?', a6: 'Cash, mada or credit card when you collect the car. Nothing is paid upfront when booking.',
    mapTitle: 'Illustrative map of AZM\u2019s location in Al Safa, Jeddah',
    viH: 'Location and opening hours', addr: 'Al Safa district, Al Wirash side street, Jeddah', phoneLab: 'Center phone',
    hoursCap: 'Opening hours', h1: 'Saturday to Thursday', h2: 'Friday', viBtn: 'Book your slot now',
    fName: 'AZM Auto Service', fHours: 'Saturday to Thursday 8 AM to 10 PM, Friday 4 PM to 10 PM',
    fNote: 'This is a sample page from Androw\u2019s portfolio. The name, address, numbers and prices are for illustration only, and no real center exists under this name.',
    dlgH: 'Your booking message is ready', close: 'Close', dlgSub: 'This is the text that reaches the center on WhatsApp:',
    dlgNote: 'In the real version, this button opens WhatsApp to AZM\u2019s number with the message ready.',
    copy: 'Copy message', closeBtn: 'Close', minU: 'min', prCol: 'The shaded column is the car type you picked in the planner.',
    st1: 'Al Wirash side street', st2: 'Al Safa street', st3: 'District road', mapPin: 'AZM center'
  };
  var AR = {};

  var META = {
    ar: { title: document.title, desc: $('meta[name=description]').getAttribute('content') },
    en: { title: 'AZM Auto Service | Car servicing in Al Safa, Jeddah', desc: 'AZM Auto Service in Al Safa, Jeddah: oil and filters, brakes, batteries, AC and diagnostics. Enter your odometer to see what is due and the estimated cost, then book a slot.' }
  };

  /* dynamic strings */
  var strip = function (h) { return h.replace(/<[^>]+>/g, ''); };
  var T = {
    ar: {
      dueN: function (n) { return n === 1 ? 'بند واحد مستحق الآن' : (n === 2 ? 'بندان مستحقان الآن' : '<b>' + n + '</b> بنود مستحقة الآن'); },
      soonN: function (n) { return n === 1 ? 'بند واحد قريب أو للتحقق' : (n === 2 ? 'بندان قريبان أو للتحقق' : '<b>' + n + '</b> بنود قريبة أو للتحقق'); },
      noneDue: 'لا شيء مستحق الآن', noneSoon: 'لا شيء قريب',
      st: { due: 'الآن', soon: 'قريباً', check: 'تحقّق', ok: 'ليس بعد' },
      stLong: { due: 'مستحق الآن', soon: 'قريباً', check: 'للتحقق' },
      gLab: 'كم حتى تغيير الزيت', gOver: 'كم تأخير عن تغيير الزيت', gUnknown: 'آخر تغيير زيت غير معروف',
      overBy: function (k) { return 'تأخر عن موعده بـ ' + fmt(k) + ' كم'; },
      left: function (k) { return k > 0 ? 'باقي ' + fmt(k) + ' كم تقريباً' : 'موعده الآن'; },
      at: function (k) { return 'موعده عند ' + fmt(k) + ' كم'; },
      nowDue: 'موعده الآن',
      checkAt: function (k) { return 'كان موعده عند ' + fmt(k) + ' كم. إن لم يُنفَّذ وقتها فهو مستحق'; },
      next: function (k) { return 'موعده التالي عند ' + fmt(k) + ' كم'; },
      months: function (m) { return 'مضى ' + arN(m, AR_MON) + ' أو أكثر على آخر تغيير'; },
      lastUnknown: 'لا تتذكر آخر تغيير، الأسلم تغييره الآن',
      brakeOld: 'مضى أكثر من سنة على آخر فحص للفرامل',
      brakeUnknown: 'لا تتذكر آخر فحص للفرامل',
      brakeMid: 'آخر فحص قبل 6 إلى 12 شهراً',
      brakeRecent: 'آخر فحص قبل أقل من 6 أشهر',
      padsIf: function (rg) { return 'إن احتاجت الفحمات تبديلاً: <bdi class="mono">' + rg + '</bdi> ريال، بعد موافقتك'; },
      batt: 'حرارة جدة تقصّر عمر البطارية، افحصها كل سنة',
      timeOld: 'مضت سنة أو أكثر على آخر صيانة',
      sar: 'ريال',
      dur: function (m, html) {
        var w = html ? function (n) { return '<bdi class="mono">' + n + '</bdi>'; } : null;
        var h = Math.floor(m / 60), mm = m % 60, out = [];
        if (h) out.push(arN(h, AR_H, w));
        if (mm || !h) out.push(arN(mm, AR_MIN, w));
        return out.join(' و');
      },
      today: 'اليوم', tomorrow: 'غداً', full: 'محجوز', past: 'غير متاح',
      days: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
      months12: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'],
      am: 'ص', pm: 'م', friFrom: 'من 4 م',
      noSlot: 'اختر يوماً بعد قليل، لا توجد ساعات متاحة في هذا اليوم.',
      slotHint: function (d) { return d ? 'الساعة هي وقت وصولك، ومدة الزيارة للبنود المحددة ' + d + ' تقريباً.' : 'الساعة هي وقت وصولك، والمدة تتحدد بعد الفحص.'; },
      e: {
        odo: 'اكتب قراءة العداد بالأرقام، مثل 58400.',
        odoMax: 'القراءة أكبر من المعتاد، تأكد من الرقم.',
        last: 'اكتب قراءة العداد عند آخر تغيير زيت، أو اختر "لا أتذكر".',
        lastBig: 'قراءة آخر تغيير زيت لا يمكن أن تكون أكبر من العداد الحالي.',
        slot: 'اختر ساعة الموعد.',
        slotGone: 'لم تعد هذه الساعة متاحة، اختر ساعة أخرى.',
        car: 'اكتب نوع السيارة وموديلها، مثل: هيونداي إلنترا 2020.',
        name: 'اكتب اسمك حتى نناديك به عند الاستلام.',
        mobile: 'رقم الجوال غير صحيح. اكتبه هكذا: 05XXXXXXXX (10 أرقام).',
        mobileEmpty: 'نحتاج رقم جوالك لتأكيد الموعد.',
        district: 'اكتب الحي الذي نستلم منه السيارة.',
        consent: 'نحتاج موافقتك على استخدام بياناتك لهذا الطلب فقط.'
      },
      liveErr: 'تحقق من قراءات العداد في النموذج.',
      oilLive: 'تغيير الزيت: ',
      live: function (d, s, oil, tot) { return 'النتيجة: ' + strip(d) + '، ' + strip(s) + '. ' + oil + '. الإجمالي التقديري للبنود المحددة ' + tot + ' ريال.'; },
      pickupYes: function (d) { return 'نعم، من ' + d; }, pickupNo: 'لا، سأحضر السيارة', notSet: 'لم يُحدد',
      noItems: 'فحص عام، والبنود بعد الفحص',
      pickupItem: 'استلام وتوصيل',
      typeName: { sedan: 'سيدان', suv: 'جيب', pickup: 'ونيت' },
      copied: 'تم نسخ الرسالة', copyFail: 'لم ينسخ تلقائياً، حدّد النص وانسخه يدوياً',
      langBtn: 'EN', langAria: 'Switch to English', langAttr: 'en',
      msg: function (o) {
        var L = ['السلام عليكم، أرغب في حجز موعد صيانة في مركز عزم.', '',
          'الموعد: ' + o.when,
          'السيارة: ' + o.car + ' (' + o.type + ')' + (o.plate ? '، اللوحة: ' + o.plate : ''),
          'العداد: ' + o.odo + ' كم', '', 'البنود:'];
        if (o.items.length) o.items.forEach(function (i) { L.push('- ' + i.name + ' (' + iso(i.range) + ' ريال)'); });
        else L.push('- فحص عام، وأحدد البنود بعد الفحص');
        if (o.pickup) L.push('', 'استلام وتوصيل: نعم، من حي ' + o.pickup + ' (60 ريال تقديري)');
        L.push('', 'الإجمالي التقديري: ' + iso(o.total) + ' ريال');
        if (o.dur) L.push('المدة التقديرية: ' + o.dur);
        L.push('', 'الاسم: ' + o.name, 'الجوال: ' + o.mobile);
        return L.join('\n');
      },
      todayOpen: function (t) { return 'مفتوح الآن، حتى <b>' + t + '</b>'; },
      todayLater: function (t) { return 'مغلق الآن، نفتح اليوم <b>' + t + '</b>'; },
      todayClosed: function (d, t) { return 'مغلق الآن، نفتح ' + d + ' <b>' + t + '</b>'; }
    },
    en: {
      dueN: function (n) { return '<b>' + n + '</b> due now'; },
      soonN: function (n) { return '<b>' + n + '</b> soon or to check'; },
      noneDue: 'Nothing due now', noneSoon: 'nothing coming up',
      st: { due: 'Now', soon: 'Soon', check: 'Check', ok: 'Not yet' },
      stLong: { due: 'Due now', soon: 'Soon', check: 'To check' },
      gLab: 'km until the next oil change', gOver: 'km overdue for an oil change', gUnknown: 'Last oil change unknown',
      overBy: function (k) { return 'Overdue by ' + fmt(k) + ' km'; },
      left: function (k) { return k > 0 ? 'About ' + fmt(k) + ' km left' : 'Due now'; },
      at: function (k) { return 'Due at ' + fmt(k) + ' km'; },
      nowDue: 'Due now',
      checkAt: function (k) { return 'Was due at ' + fmt(k) + ' km. If it wasn\u2019t done then, it\u2019s due'; },
      next: function (k) { return 'Next at ' + fmt(k) + ' km'; },
      months: function (m) { return m + ' months or more since the last change'; },
      lastUnknown: 'You don\u2019t remember the last change, safest to do it now',
      brakeOld: 'Over a year since the last brake check',
      brakeUnknown: 'You don\u2019t remember the last brake check',
      brakeMid: 'Last check 6 to 12 months ago',
      brakeRecent: 'Last check less than 6 months ago',
      padsIf: function (rg) { return 'If the pads need replacing: <bdi class="mono">' + rg + '</bdi> SAR, only with your OK'; },
      batt: 'Jeddah heat shortens battery life, test it yearly',
      timeOld: 'A year or more since the last service',
      sar: 'SAR',
      dur: function (m, html) {
        var w = function (n) { return html ? '<bdi class="mono">' + n + '</bdi>' : String(n); };
        var h = Math.floor(m / 60), mm = m % 60, out = [];
        if (h) out.push(w(h) + ' h');
        if (mm || !h) out.push(w(mm) + ' min');
        return out.join(' ');
      },
      today: 'Today', tomorrow: 'Tomorrow', full: 'Booked', past: 'Unavailable',
      days: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      months12: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      am: 'AM', pm: 'PM', friFrom: 'from 4 PM',
      noSlot: 'No free hours left on this day. Please pick another day.',
      slotHint: function (d) { return d ? 'The time is when you arrive. The visit for the selected items takes about ' + d + '.' : 'The time is when you arrive. How long it takes is set after inspection.'; },
      e: {
        odo: 'Enter the odometer reading in numbers, e.g. 58400.',
        odoMax: 'That reading looks too high, please check it.',
        last: 'Enter the odometer at your last oil change, or tick \u201cI don\u2019t remember\u201d.',
        lastBig: 'The last oil change reading can\u2019t be higher than the current odometer.',
        slot: 'Please pick a time.',
        slotGone: 'That time is no longer available, please pick another.',
        car: 'Enter the car make and model, e.g. Hyundai Elantra 2020.',
        name: 'Enter your name so we know who to hand the car to.',
        mobile: 'That mobile number isn\u2019t valid. Use this format: 05XXXXXXXX (10 digits).',
        mobileEmpty: 'We need your mobile number to confirm the slot.',
        district: 'Enter the district we collect the car from.',
        consent: 'We need your consent to use your details for this booking only.'
      },
      liveErr: 'Please check the odometer readings in the form.',
      oilLive: 'Oil change: ',
      live: function (d, s, oil, tot) { return 'Result: ' + strip(d) + ', ' + strip(s) + '. ' + oil + '. Estimated total for the selected items ' + tot + ' SAR.'; },
      pickupYes: function (d) { return 'Yes, from ' + d; }, pickupNo: 'No, I\u2019ll bring the car', notSet: 'Not set',
      noItems: 'General check, items after inspection',
      pickupItem: 'Pick-up and drop-off',
      typeName: { sedan: 'Sedan', suv: 'SUV', pickup: 'Pickup' },
      copied: 'Message copied', copyFail: 'Couldn\u2019t copy automatically, select the text and copy it',
      langBtn: '\u0639', langAria: '\u0627\u0644\u062a\u0628\u062f\u064a\u0644 \u0625\u0644\u0649 \u0627\u0644\u0639\u0631\u0628\u064a\u0629', langAttr: 'ar',
      msg: function (o) {
        var L = ['Hello, I\u2019d like to book a service slot at AZM.', '',
          'Slot: ' + o.when,
          'Car: ' + o.car + ' (' + o.type + ')' + (o.plate ? ', plate: ' + o.plate : ''),
          'Odometer: ' + o.odo + ' km', '', 'Items:'];
        if (o.items.length) o.items.forEach(function (i) { L.push('- ' + i.name + ' (' + i.range + ' SAR)'); });
        else L.push('- General check, items after inspection');
        if (o.pickup) L.push('', 'Pick-up and drop-off: yes, from ' + o.pickup + ' (60 SAR estimate)');
        L.push('', 'Estimated total: ' + o.total + ' SAR');
        if (o.dur) L.push('Estimated time: ' + o.dur);
        L.push('', 'Name: ' + o.name, 'Mobile: ' + o.mobile);
        return L.join('\n');
      },
      todayOpen: function (t) { return 'Open now, until <b>' + t + '</b>'; },
      todayLater: function (t) { return 'Closed now, opening today at <b>' + t + '</b>'; },
      todayClosed: function (d, t) { return 'Closed now, opening ' + d + ' at <b>' + t + '</b>'; }
    }
  };
  var t = function () { return T[lang]; };

  /* ---------- service items ---------- */
  var ICON = {
    oil: '<path d="M4 14h13l4-3 6 2-7 8H7a3 3 0 0 1-3-3z"/><path d="M8.5 14v-3h4.5v3M7.5 11h6.5"/><path d="M27 19c.9 1.4 1.4 2.3 1.4 3a1.4 1.4 0 0 1-2.8 0c0-.7.5-1.6 1.4-3z"/>',
    filter: '<path d="M9 9h14v15a2 2 0 0 1-2 2H11a2 2 0 0 1-2-2z"/><path d="M12 9V6h8v3M9 13h14M12.5 17v5M16 17v5M19.5 17v5"/>',
    air: '<rect x="4" y="9" width="24" height="14" rx="1.5"/><path d="M6.5 20l2-8 2 8 2-8 2 8 2-8 2 8 2-8 2 8 2-8"/>',
    cabin: '<path d="M16 4v24M5.6 10l20.8 12M26.4 10L5.6 22"/><path d="M13 5.5l3 2.5 3-2.5M13 26.5l3-2.5 3 2.5"/>',
    brakes: '<circle cx="16" cy="16" r="7"/><circle cx="16" cy="16" r="2"/><path d="M7 8.5a11 11 0 0 0 0 15M25 8.5a11 11 0 0 1 0 15"/>',
    battery: '<rect x="4" y="10" width="24" height="15" rx="1.5"/><path d="M8 10V7h4v3M20 10V7h4v3M8 17.5h5M10.5 15v5M19 17.5h5"/>',
    coolant: '<path d="M14 16.5V7a2 2 0 0 1 4 0v9.5a3.6 3.6 0 1 1-4 0z"/><path d="M19.5 9.5h3M19.5 13h3"/><path d="M3.5 27c2-1.4 4-1.4 6 0s4 1.4 6 0 4-1.4 6 0 4 1.4 6 0"/>',
    tyres: '<circle cx="16" cy="18" r="7.5"/><circle cx="16" cy="18" r="3"/><path d="M5.5 13.5A11.5 11.5 0 0 1 25.6 9.5"/><path d="M26 4.5v5h-5"/>',
    spark: '<path d="M14 3h4v4h-4zM12 7h8v5h-8zM10.5 12h11v4h-11zM13 16h6v7h-6z"/><path d="M13 19h6M16 23v3.5h3"/>',
    trans: '<circle cx="9" cy="7" r="2"/><circle cx="16" cy="7" r="2"/><circle cx="23" cy="7" r="2"/><circle cx="9" cy="25" r="2"/><circle cx="16" cy="25" r="2"/><path d="M9 9v14M16 9v14M23 9v7H9"/>'
  };
  var ITEMS = [
    { id: 'oil', ar: 'زيت المحرك + فلتر الزيت', en: 'Engine oil + oil filter', lampAr: 'زيت المحرك', lampEn: 'Engine oil', min: 35 },
    { id: 'filter', lampOnly: true, lampAr: 'فلتر الزيت', lampEn: 'Oil filter' },
    { id: 'air', ar: 'فلتر هواء المحرك', en: 'Engine air filter', lampAr: 'فلتر الهواء', lampEn: 'Air filter', min: 10 },
    { id: 'cabin', ar: 'فلتر المكيف', en: 'Cabin (AC) filter', lampAr: 'فلتر المكيف', lampEn: 'Cabin filter', min: 15 },
    { id: 'brakes', ar: 'فحص الفرامل وقياس الفحمات', en: 'Brake check, pads measured', lampAr: 'الفرامل', lampEn: 'Brakes', min: 25 },
    { id: 'battery', ar: 'فحص البطارية والدينامو', en: 'Battery and alternator test', lampAr: 'البطارية', lampEn: 'Battery', min: 20 },
    { id: 'coolant', ar: 'تغيير سائل التبريد', en: 'Coolant change', lampAr: 'سائل التبريد', lampEn: 'Coolant', min: 40 },
    { id: 'tyres', ar: 'تدوير وترصيص الإطارات', en: 'Tyre rotation and balancing', lampAr: 'الإطارات', lampEn: 'Tyres', min: 35 },
    { id: 'spark', ar: 'تبديل البواجي', en: 'Spark plugs', lampAr: 'البواجي', lampEn: 'Spark plugs', min: 45 },
    { id: 'trans', ar: 'زيت ناقل الحركة', en: 'Transmission fluid', lampAr: 'زيت القير', lampEn: 'Gearbox', min: 60 }
  ];
  var byId = function (id) { return ITEMS.filter(function (x) { return x.id === id; })[0]; };
  var COUNTED = ITEMS.filter(function (x) { return !x.lampOnly; });
  /* same figures as the price table in the page (rows carry data-item) */
  var same = function (p) { return { sedan: p, suv: p, pickup: p }; };
  var PRICE = {
    oil: { mineral: { sedan: [150, 210], suv: [190, 260], pickup: [200, 280] }, synthetic: { sedan: [220, 340], suv: [280, 420], pickup: [300, 450] } },
    air: { sedan: [60, 140], suv: [80, 170], pickup: [80, 180] },
    cabin: { sedan: [50, 120], suv: [60, 140], pickup: [60, 140] },
    brakes: same([50, 80]),
    pads: { sedan: [260, 480], suv: [320, 620], pickup: [340, 650] },
    tyres: { sedan: [60, 100], suv: [80, 120], pickup: [80, 130] },
    battery: same([30, 50]),
    coolant: { sedan: [120, 220], suv: [160, 280], pickup: [170, 300] },
    spark: { sedan: [160, 420], suv: [220, 520], pickup: [220, 560] },
    trans: { sedan: [350, 650], suv: [450, 800], pickup: [480, 850] }
  };
  var PICKUP_FEE = 60;
  var OIL_DUE = 500, OIL_SOON = 1500;
  var RANK = { ok: 0, soon: 1, due: 2 };
  var worst = function (a, b) { return RANK[a.s] >= RANK[b.s] ? a : b; };
  var stKey = function (st) { return st.check ? 'check' : st.s; };

  /* ---------- planner state ---------- */
  var form = $('#pl-form');
  var odoIn = $('#odo'), lastIn = $('#last'), lastNo = $('#last-unknown');
  /* choice[id] = { on, key }: a tick or untick holds while the item keeps the same status; when its status changes it goes back to the default (due = ticked) */
  var state = { res: null, choice: {} };

  function parseKm(v) {
    var s = toLatin(v).replace(/[\s,\u066C\u060C.]/g, '');
    if (!/^\d{1,7}$/.test(s)) return NaN;
    return parseInt(s, 10);
  }
  function readInputs() {
    return {
      type: (form.querySelector('input[name=type]:checked') || {}).value || 'sedan',
      oil: (form.querySelector('input[name=oil]:checked') || {}).value || 'synthetic',
      months: parseInt($('#months').value, 10),
      brake: $('#brake').value,
      unknown: lastNo.checked,
      odo: parseKm(odoIn.value),
      last: parseKm(lastIn.value)
    };
  }
  function setErr(input, errEl, msg) {
    if (msg) { input.setAttribute('aria-invalid', 'true'); errEl.textContent = msg; }
    else { input.removeAttribute('aria-invalid'); errEl.textContent = ''; }
  }
  function validatePlanner(r, show) {
    var e = t().e, ok = true, eo = '', el = '';
    if (isNaN(r.odo)) { eo = e.odo; ok = false; }
    else if (r.odo > 999999) { eo = e.odoMax; ok = false; }
    if (!r.unknown) {
      if (isNaN(r.last)) { el = e.last; ok = false; }
      else if (!isNaN(r.odo) && r.last > r.odo) { el = e.lastBig; ok = false; }
    }
    if (show !== false) { setErr(odoIn, $('#odo-err'), eo); setErr(lastIn, $('#last-err'), el); }
    return ok;
  }

  /* Mileage-interval items whose history we were not given.
     Due only when the next mark is within 1,000 km; soon within 3,000 km.
     If a mark has already passed we cannot know whether it was done, so it is shown as "to check", never as fine. */
  function cycle(odo, I) {
    var L = t();
    var next = odo > 0 && odo % I === 0 ? odo : Math.max(I, Math.ceil(odo / I) * I);
    var remaining = next - odo, prev = next - I;
    if (remaining <= 1000) return { s: 'due', why: remaining ? L.at(next) : L.nowDue };
    if (remaining <= 3000) return { s: 'soon', why: L.left(remaining) };
    if (prev > 0) return { s: 'soon', check: true, why: L.checkAt(prev) };
    return { s: 'ok', why: L.next(next) };
  }

  function compute(r) {
    var L = t(), out = {};
    var I = r.oil === 'mineral' ? 5000 : 10000;
    var tLim = r.oil === 'mineral' ? 6 : 12;
    var oil, gauge;
    if (r.unknown) { oil = { s: 'due', why: L.lastUnknown }; gauge = { unknown: true, I: I }; }
    else {
      var rem = r.last + I - r.odo;
      if (rem <= OIL_DUE) oil = rem < 0 ? { s: 'due', why: L.overBy(-rem) } : { s: 'due', why: L.left(rem) };
      else if (rem <= OIL_SOON) oil = { s: 'soon', why: L.left(rem) };
      else oil = { s: 'ok', why: L.left(rem) };
      if (r.months >= tLim) oil = worst(oil, { s: 'due', why: L.months(tLim) });
      else if (r.months >= tLim - 3 && oil.s === 'ok') oil = { s: 'soon', why: L.months(tLim - 3) };
      gauge = { rem: rem, I: I };
    }
    out.oil = oil; out.filter = oil;
    out.air = cycle(r.odo, r.type === 'sedan' ? 20000 : 15000);
    out.cabin = cycle(r.odo, 15000);
    if (r.months >= 12) out.cabin = worst(out.cabin, { s: 'due', why: L.timeOld });
    var br = r.brake === 'old' ? { s: 'due', why: L.brakeOld } : r.brake === 'unknown' ? { s: 'due', why: L.brakeUnknown } : r.brake === 'mid' ? { s: 'soon', why: L.brakeMid } : { s: 'ok', why: L.brakeRecent };
    var brC = cycle(r.odo, 20000);
    if (brC.s === 'due') brC = { s: 'soon', why: brC.why };
    /* a recent brake check covers any passed mileage mark */
    out.brakes = br.s === 'ok' ? (brC.check ? br : brC) : worst(br, brC);
    out.battery = r.months >= 12 ? { s: 'due', why: L.batt } : r.months >= 6 ? { s: 'soon', why: L.batt } : { s: 'ok', why: L.batt };
    out.coolant = cycle(r.odo, 40000);
    if (r.months >= 12 && out.coolant.s === 'ok') out.coolant = { s: 'soon', why: L.timeOld };
    out.tyres = cycle(r.odo, 10000);
    out.spark = cycle(r.odo, 40000);
    out.trans = cycle(r.odo, 60000);
    return { st: out, gauge: gauge, r: r };
  }

  function priceOf(id, r) { return id === 'oil' ? PRICE.oil[r.oil][r.type] : PRICE[id][r.type]; }
  var range = function (p) { return fmt(p[0]) + '-' + fmt(p[1]); };
  var dur = function (m, html) { return t().dur(m, html); };

  /* gauge: ticks, scale labels and the amber zones drawn from the real thresholds */
  var gaugeI = 0;
  function arcPt(f) { var a = Math.PI - f * Math.PI; return (160 + 130 * Math.cos(a)).toFixed(1) + ' ' + (170 - 130 * Math.sin(a)).toFixed(1); }
  function drawTicks(I) {
    if (gaugeI === I) return; gaugeI = I;
    var g = $('#g-ticks'), html = '', cx = 160, cy = 170, steps = I === 5000 ? 10 : 20, majorEvery = I === 5000 ? 2 : 4;
    for (var i = 0; i <= steps; i++) {
      var f = i / steps, a = Math.PI - f * Math.PI, maj = i % majorEvery === 0;
      var r1 = 118, r2 = maj ? 104 : 110;
      var x1 = cx + r1 * Math.cos(a), y1 = cy - r1 * Math.sin(a), x2 = cx + r2 * Math.cos(a), y2 = cy - r2 * Math.sin(a);
      html += '<path class="tk' + (maj ? ' maj' : '') + '" d="M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + 'L' + x2.toFixed(1) + ' ' + y2.toFixed(1) + '"/>';
      if (maj) {
        var rt = 90, tx = cx + rt * Math.cos(a), ty = cy - rt * Math.sin(a) + 4;
        if (i === 0) { tx = 30; ty = 192; } else if (i === steps) { tx = 290; ty = 192; }
        html += '<text class="tk-t" text-anchor="middle" x="' + tx.toFixed(1) + '" y="' + ty.toFixed(1) + '">' + (I * f / 1000) + 'k</text>';
      }
    }
    g.innerHTML = html;
    $('#g-zone-due').setAttribute('d', 'M' + arcPt(0) + 'A130 130 0 0 1 ' + arcPt(OIL_DUE / I));
    $('#g-zone-soon').setAttribute('d', 'M' + arcPt(OIL_DUE / I) + 'A130 130 0 0 1 ' + arcPt(OIL_SOON / I));
  }

  function lampsInit() {
    $('#lamps').innerHTML = ITEMS.map(function (it) {
      return '<li class="lamp" data-id="' + it.id + '" data-state="ok"><svg viewBox="0 0 32 32" aria-hidden="true">' + ICON[it.id] + '</svg><span class="ln"></span><span class="ls"></span></li>';
    }).join('');
  }

  function render() {
    var r = readInputs();
    lastIn.disabled = r.unknown;
    var ok = validatePlanner(r, true);
    var cl = $('#cluster');
    cl.classList.toggle('invalid', !ok);
    if (!ok) {
      /* stale readouts are replaced, not just faded, so nothing on the dial claims an old result */
      $('#g-num').textContent = '?'; $('#g-num').classList.remove('over'); $('#g-lab').textContent = t().liveErr;
      $('#cl-sum').textContent = t().liveErr; $('#pl-live').textContent = t().liveErr; return;
    }
    var res = compute(r); state.res = res;
    var L = t();

    /* gauge */
    drawTicks(res.gauge.I);
    var gnum = $('#g-num'), glab = $('#g-lab'), f;
    if (res.gauge.unknown) { f = 0; gnum.textContent = '?'; gnum.classList.add('over'); glab.textContent = L.gUnknown; }
    else if (res.gauge.rem < 0) { f = 0; gnum.textContent = fmt(-res.gauge.rem); gnum.classList.add('over'); glab.textContent = L.gOver; }
    else { f = Math.min(1, res.gauge.rem / res.gauge.I); gnum.textContent = fmt(res.gauge.rem); gnum.classList.toggle('over', res.st.oil.s === 'due'); glab.textContent = L.gLab; }
    $('#needle').style.transform = 'rotate(' + (-90 + 180 * f).toFixed(1) + 'deg)';

    /* odometer */
    var digits = String(Math.min(999999, r.odo)).padStart(6, '0'), lead = true, oh = '';
    for (var i = 0; i < 6; i++) { var d = digits[i]; if (d !== '0' || i === 5) lead = false; oh += '<span' + (lead ? ' class="lz"' : '') + '>' + d + '</span>'; }
    $('#odo-cells').innerHTML = oh + '<span class="u">km</span>';

    /* lamps */
    $$('#lamps .lamp').forEach(function (li) {
      var id = li.getAttribute('data-id'), st = res.st[id], it = byId(id);
      li.setAttribute('data-state', st.s);
      li.classList.toggle('chk', !!st.check);
      li.querySelector('.ln').textContent = lang === 'ar' ? it.lampAr : it.lampEn;
      li.querySelector('.ls').textContent = L.st[stKey(st)];
    });
    /* counts follow the item list: the oil filter lamp is part of the oil item */
    var cnt = { due: 0, soon: 0, ok: 0 };
    COUNTED.forEach(function (it) { cnt[res.st[it.id].s]++; });
    state.cnt = cnt;
    $('#cl-sum').innerHTML = cnt.due ? L.dueN(cnt.due) : L.noneDue;
    ['due', 'soon', 'ok'].forEach(function (k) { $('#kn-' + k).textContent = cnt[k]; });

    renderItems();
    $$('.price-tbl [data-col]').forEach(function (th) {
      var on = th.getAttribute('data-col') === r.type, idx = th.cellIndex;
      th.classList.toggle('on', on);
      $$('.price-tbl tbody tr[data-item]').forEach(function (tr) { tr.cells[idx].classList.toggle('on', on); });
    });
  }

  function listedItems() {
    var res = state.res, ord = function (it) { var st = res.st[it.id]; return st.s === 'due' ? 0 : st.check ? 2 : 1; };
    return COUNTED.filter(function (it) { return res.st[it.id].s !== 'ok'; })
      .sort(function (a, b) { return ord(a) - ord(b); });
  }
  function isSelected(it) {
    var st = state.res.st[it.id], c = state.choice[it.id];
    if (c && c.key === stKey(st)) return c.on;
    return st.s === 'due';
  }
  function selectedItems() {
    if (!state.res) return [];
    return listedItems().filter(isSelected);
  }
  function totals(withPickup) {
    var r = state.res.r, lo = 0, hi = 0, m = 0;
    selectedItems().forEach(function (it) { var p = priceOf(it.id, r); lo += p[0]; hi += p[1]; m += it.min; });
    if (withPickup) { lo += PICKUP_FEE; hi += PICKUP_FEE; }
    return { lo: lo, hi: hi, min: m };
  }
  var totalTxt = function (tt) { return tt.hi ? fmt(tt.lo) + '-' + fmt(tt.hi) : '0'; };

  function renderItems() {
    var L = t(), r = state.res.r, list = listedItems();
    var html = list.map(function (it) {
      var st = state.res.st[it.id], p = priceOf(it.id, r);
      var name = lang === 'ar' ? it.ar : it.en, k = stKey(st);
      return '<li class="item"><label><input type="checkbox" data-id="' + it.id + '"' + (isSelected(it) ? ' checked' : '') + '><span class="box" aria-hidden="true"></span>' +
        '<span class="it-name">' + esc(name) + ' <span class="st st-' + k + '">' + L.stLong[k] + '</span></span>' +
        '<span class="it-why">' + esc(st.why) + (it.id === 'brakes' ? '<span class="it-add">' + L.padsIf(range(PRICE.pads[r.type])) + '</span>' : '') + '</span>' +
        '<span class="it-price"><bdi class="mono">' + range(p) + '</bdi> ' + L.sar + '<small>' + dur(it.min) + '</small></span></label></li>';
    }).join('');
    /* only rebuild when something changed, so a blur-triggered render does not swallow a click on the list */
    if (state.listHtml !== html) { $('#item-list').innerHTML = html; state.listHtml = html; }
    $('#items-empty').hidden = list.length > 0;
    renderTotals();
  }
  function renderTotals() {
    var tt = totals(false), L = t(), res = state.res, g = res.gauge;
    $('#t-sum').textContent = totalTxt(tt);
    $('#t-time').innerHTML = tt.min ? dur(tt.min, true) : '<bdi class="mono">0</bdi>';
    var oil = L.oilLive + (g.unknown ? L.gUnknown : g.rem < 0 ? L.overBy(-g.rem) : L.left(g.rem));
    $('#pl-live').textContent = L.live(state.cnt.due ? L.dueN(state.cnt.due) : L.noneDue, state.cnt.soon ? L.soonN(state.cnt.soon) : L.noneSoon, oil, totalTxt(tt));
    renderSummary();
  }

  $('#item-list').addEventListener('change', function (e) {
    var cb = e.target; if (!cb.matches('input[type=checkbox]')) return;
    var id = cb.getAttribute('data-id');
    state.choice[id] = { on: cb.checked, key: stKey(state.res.st[id]) };
    renderTotals();
  });

  var deb;
  form.addEventListener('input', function (e) {
    if (e.target === odoIn || e.target === lastIn) { clearTimeout(deb); deb = setTimeout(render, 250); }
    else render();
  });
  form.addEventListener('change', function (e) {
    if (e.target !== odoIn && e.target !== lastIn) render();
  });
  [odoIn, lastIn].forEach(function (inp) {
    inp.addEventListener('blur', function () { var n = parseKm(inp.value); if (!isNaN(n)) inp.value = fmt(n); render(); });
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); render(); });

  /* ---------- time in Jeddah (Asia/Riyadh), whatever the visitor's own time zone ---------- */
  function riyadhNow() {
    var p = {};
    try {
      new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Riyadh', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23', numberingSystem: 'latn' })
        .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
      return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour % 24, min: +p.minute };
    } catch (err) {
      var n = new Date(Date.now() + (180 + new Date().getTimezoneOffset()) * 60000);
      return { y: n.getFullYear(), m: n.getMonth() + 1, d: n.getDate(), h: n.getHours(), min: n.getMinutes() };
    }
  }
  var hoursFor = function (dow) { return dow === 5 ? [16, 22] : [8, 22]; };
  function hLabel(h, html) {
    var L = t(), ap = h < 12 ? L.am : L.pm, h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + ':00 ' + (html ? '<span class="ap">' + ap + '</span>' : ap);
  }

  /* ---------- booking ---------- */
  var now = null, DAYS = [];
  var book = { day: null, slot: null };
  function buildDays() {
    now = riyadhNow(); DAYS = [];
    for (var di = 0; di < 7; di++) {
      var dt = new Date(Date.UTC(now.y, now.m - 1, now.d + di));
      DAYS.push({ i: di, y: dt.getUTCFullYear(), m: dt.getUTCMonth(), d: dt.getUTCDate(), dow: dt.getUTCDay(), key: dt.getUTCFullYear() * 10000 + (dt.getUTCMonth() + 1) * 100 + dt.getUTCDate() });
    }
  }
  /* rebuild the day list and slot states when the Jeddah hour or date has moved on since they were drawn */
  function refreshClock() {
    var n = riyadhNow();
    if (now && n.d === now.d && n.h === now.h && n.m === now.m && n.y === now.y) { now.min = n.min; return false; }
    var keepKey = book.day !== null && DAYS[book.day] ? DAYS[book.day].key : null;
    var hadFocus = document.activeElement && document.activeElement.closest && document.activeElement.closest('#days, #slots') ? document.activeElement.name : null;
    buildDays();
    book.day = null;
    if (keepKey !== null) DAYS.forEach(function (d) { if (d.key === keepKey) book.day = d.i; });
    if (book.day === null || (book.slot !== null && slotState(DAYS[book.day], book.slot) !== 'free')) book.slot = null;
    renderDays(); renderToday(); renderSummary();
    if (hadFocus) { var f = $(hadFocus === 'day' ? '#days input:checked' : '#slots input:checked') || $('#days input:checked'); if (f) f.focus(); }
    return true;
  }
  function slotState(day, h) {
    /* today: at least an hour's notice, so at 13:59 the 14:00 slot is gone */
    if (day.i === 0 && h <= now.h + 1) return 'past';
    var x = (day.key * 31 + h * 17) % 7;
    return x === 0 || x === 3 && day.dow === 4 ? 'full' : 'free';
  }
  function freeSlots(day) {
    var hr = hoursFor(day.dow), n = 0;
    for (var h = hr[0]; h < hr[1]; h++) if (slotState(day, h) === 'free') n++;
    return n;
  }
  function dayName(day) { var L = t(); return day.i === 0 ? L.today : day.i === 1 ? L.tomorrow : L.days[day.dow]; }
  function dayFull(day) { var L = t(); return L.days[day.dow] + ' ' + day.d + ' ' + L.months12[day.m]; }

  function renderDays() {
    if (book.day === null) { for (var k = 0; k < DAYS.length; k++) if (freeSlots(DAYS[k])) { book.day = k; break; } if (book.day === null) book.day = 0; }
    var L = t();
    $('#days').innerHTML = DAYS.map(function (d) {
      var label = dayName(d) + ' ' + d.d + ' ' + L.months12[d.m];
      return '<label class="day"><input type="radio" name="day" value="' + d.i + '"' + (book.day === d.i ? ' checked' : '') + ' aria-label="' + esc(label) + '"><span aria-hidden="true"><b>' + esc(dayName(d)) + '</b><small>' + d.d + '</small><i>' + esc(d.dow === 5 ? L.friFrom : L.months12[d.m]) + '</i></span></label>';
    }).join('');
    renderSlots();
  }
  function renderSlots() {
    var d = DAYS[book.day], hr = hoursFor(d.dow), L = t(), html = '';
    for (var h = hr[0]; h < hr[1]; h++) {
      var s = slotState(d, h);
      var aria = hLabel(h) + (s === 'full' ? ', ' + L.full : s === 'past' ? ', ' + L.past : '');
      html += '<label class="slot"><input type="radio" name="slot" value="' + h + '"' + (s !== 'free' ? ' disabled' : '') + (book.slot === h && s === 'free' ? ' checked' : '') + ' aria-label="' + esc(aria) + '"><span aria-hidden="true"><em class="lb">' + hLabel(h, true) + '</em></span></label>';
    }
    $('#slots').innerHTML = html;
    $('#slot-day').textContent = '(' + dayFull(d) + ')';
    var se = $('#slot-err'), msgs = [T.ar.noSlot, T.en.noSlot];
    if (!freeSlots(d)) se.textContent = L.noSlot;
    else if (msgs.indexOf(se.textContent) > -1) se.textContent = '';
  }
  $('#days').addEventListener('change', function (e) {
    if (e.target.name !== 'day') return;
    book.day = +e.target.value; book.slot = null; $('#slot-err').textContent = ''; renderSlots(); renderSummary();
  });
  $('#slots').addEventListener('change', function (e) {
    if (e.target.name !== 'slot') return;
    book.slot = +e.target.value; $('#slot-err').textContent = ''; renderSummary();
  });
  ['focusin', 'pointerdown'].forEach(function (ev) { $('#bk-form').addEventListener(ev, refreshClock); });
  window.addEventListener('hashchange', function () { if (location.hash === '#book') refreshClock(); });

  var pickup = $('#pickup');
  pickup.addEventListener('change', function () { $('#pickup-more').hidden = !pickup.checked; if (!pickup.checked) setErr($('#district'), $('#district-err'), ''); renderSummary(); });
  $('#car').addEventListener('input', renderSummary);
  $('#district').addEventListener('input', renderSummary);

  /* free text as it goes into the summary and message: controls/bidi stripped, a typed leading "حي" dropped */
  var district = function () { return clean($('#district').value).replace(/^حي\s+/, ''); };
  function whenText() {
    if (book.slot === null) return '';
    return dayFull(DAYS[book.day]) + (lang === 'ar' ? '، ' : ', ') + hLabel(book.slot);
  }
  function renderSummary() {
    var L = t();
    if (!state.res) return;
    var r = state.res.r;
    var car = clean($('#car').value);
    $('#s-car').textContent = (car ? car + ' · ' : '') + L.typeName[r.type];
    $('#s-odo').textContent = fmt(r.odo) + ' km';
    $('#s-when').textContent = whenText() || L.notSet;
    var dist = district();
    $('#s-pickup').textContent = pickup.checked ? L.pickupYes(dist || '...') : L.pickupNo;
    var sel = selectedItems();
    var lines = sel.map(function (it) { return '<li><span>' + esc(lang === 'ar' ? it.ar : it.en) + '</span><bdi class="mono">' + range(priceOf(it.id, r)) + '</bdi></li>'; });
    if (pickup.checked) lines.push('<li><span>' + esc(L.pickupItem) + '</span><bdi class="mono">' + PICKUP_FEE + '</bdi></li>');
    if (!sel.length) lines.unshift('<li class="none">' + esc(L.noItems) + '</li>');
    $('#s-items').innerHTML = lines.join('');
    var tt = totals(pickup.checked);
    $('#s-total').textContent = totalTxt(tt);
    $('#slot-hint').textContent = L.slotHint(tt.min ? dur(tt.min) : '');
  }

  /* validation */
  function normMobile(v) {
    var s = toLatin(clean(v)).replace(/[\s\-().]/g, '');
    if (s.indexOf('+966') === 0) s = '0' + s.slice(4);
    else if (s.indexOf('00966') === 0) s = '0' + s.slice(5);
    else if (s.indexOf('966') === 0 && s.length === 12) s = '0' + s.slice(3);
    if (/^5\d{8}$/.test(s)) s = '0' + s;
    return s;
  }
  function validateBooking() {
    var e = t().e, first = null;
    var mark = function (inp, errEl, msg) { setErr(inp, errEl, msg); if (msg && !first) first = inp; };
    if (book.slot === null) { $('#slot-err').textContent = e.slot; first = first || ($('#slots input:not(:disabled)') || $('#days input:checked')); }
    else $('#slot-err').textContent = '';
    mark($('#car'), $('#car-err'), clean($('#car').value).length < 2 ? e.car : '');
    mark($('#name'), $('#name-err'), clean($('#name').value).length < 2 ? e.name : '');
    var mv = clean($('#mobile').value), m = normMobile(mv);
    mark($('#mobile'), $('#mobile-err'), !mv ? e.mobileEmpty : (/^05\d{8}$/.test(m) ? '' : e.mobile));
    if (pickup.checked) mark($('#district'), $('#district-err'), district().length < 2 ? e.district : '');
    mark($('#consent'), $('#consent-err'), $('#consent').checked ? '' : e.consent);
    return first;
  }
  ['car', 'name', 'mobile', 'district'].forEach(function (id) {
    var el = $('#' + id);
    el.addEventListener('input', function () { if (el.getAttribute('aria-invalid')) { el.removeAttribute('aria-invalid'); $('#' + id + '-err').textContent = ''; } });
  });
  $('#consent').addEventListener('change', function () { if (this.checked) setErr(this, $('#consent-err'), ''); });

  var lastTrigger = null;
  $('#bk-form').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!state.res || !validatePlanner(readInputs(), true)) { odoIn.focus(); return; }
    var hadSlot = book.slot !== null;
    refreshClock();
    var bad = validateBooking();
    if (hadSlot && book.slot === null) $('#slot-err').textContent = t().e.slotGone;
    if (bad) { bad.focus(); return; }
    var L = t(), r = state.res.r, tt = totals(pickup.checked);
    var msg = L.msg({
      when: whenText(),
      car: clean($('#car').value), type: L.typeName[r.type], plate: clean($('#plate').value),
      odo: fmt(r.odo),
      items: selectedItems().map(function (it) { return { name: lang === 'ar' ? it.ar : it.en, range: range(priceOf(it.id, r)) }; }),
      pickup: pickup.checked ? district() : '',
      total: totalTxt(tt),
      dur: tt.min ? dur(tt.min) : '',
      name: clean($('#name').value), mobile: normMobile($('#mobile').value)
    });
    $('#wa-msg').textContent = msg;
    $('#copied').textContent = '';
    lastTrigger = e.submitter || $('#bk-form button[type=submit]');
    openDlg();
  });

  /* dialog */
  var dlg = $('#wa-dlg');
  function openDlg() {
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    $('#copy-btn').focus();
  }
  function closeDlg() { if (dlg.open) { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); } }
  dlg.addEventListener('close', function () { if (lastTrigger) lastTrigger.focus(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) closeDlg(); });
  $('#dlg-x').addEventListener('click', closeDlg);
  $('#dlg-close').addEventListener('click', closeDlg);
  $('#copy-btn').addEventListener('click', function () {
    var text = $('#wa-msg').textContent, L = t();
    var done = function () { $('#copied').textContent = L.copied; };
    var fallback = function () {
      var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      dlg.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
      dlg.removeChild(ta); $('#copy-btn').focus();
      $('#copied').textContent = ok ? L.copied : L.copyFail;
    };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  });

  /* nav: closes on link, Esc, and any click outside it */
  var navBtn = $('.nav-toggle'), navList = $('#nav-list');
  var navOpen = function () { return navList.classList.contains('open'); };
  function setNav(open, refocus) {
    navBtn.setAttribute('aria-expanded', String(open)); navList.classList.toggle('open', open);
    if (!open && refocus) navBtn.focus();
  }
  navBtn.addEventListener('click', function () { setNav(!navOpen()); });
  navList.addEventListener('click', function (e) { if (e.target.closest('a')) setNav(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && navOpen()) setNav(false, true); });
  document.addEventListener('click', function (e) { if (navOpen() && !e.target.closest('.nav')) setNav(false); });

  $('#to-book').addEventListener('click', function () { setTimeout(function () { refreshClock(); var c = $('#days input:checked'); if (c) c.focus({ preventScroll: true }); }, 350); });

  /* hours */
  function renderToday() {
    var dowToday = DAYS[0].dow, L = t(), hr = hoursFor(dowToday), html;
    $$('#hours-body tr').forEach(function (tr) { tr.classList.toggle('is-today', tr.getAttribute('data-days').split(',').indexOf(String(dowToday)) > -1); });
    if (now.h >= hr[0] && now.h < hr[1]) html = L.todayOpen(hLabel(hr[1], true));
    else if (now.h < hr[0]) html = L.todayLater(hLabel(hr[0], true));
    else { var nd = DAYS[1], h2 = hoursFor(nd.dow); html = L.todayClosed(L.tomorrow, hLabel(h2[0], true)); }
    $('#today-line').innerHTML = html;
    $$('#hours-body tr').forEach(function (tr) {
      var fri = tr.getAttribute('data-days') === '5', h = fri ? [16, 22] : [8, 22];
      tr.querySelector('td bdi').innerHTML = hLabel(h[0], true) + ' - ' + hLabel(h[1], true);
    });
  }

  /* ---------- language ---------- */
  function captureArabic() {
    $$('[data-i18n]').forEach(function (el) { var k = el.getAttribute('data-i18n'); if (!(k in AR)) AR[k] = el.innerHTML; });
    $$('[data-i18n-aria]').forEach(function (el) { AR['aria:' + el.getAttribute('data-i18n-aria')] = el.getAttribute('aria-label'); });
    $$('[data-i18n-ph]').forEach(function (el) { AR['ph:' + el.getAttribute('data-i18n-ph')] = el.getAttribute('placeholder'); });
  }
  function applyLang(l, persist) {
    lang = l;
    var D = l === 'ar' ? AR : EN, html = document.documentElement;
    html.lang = l; html.dir = l === 'ar' ? 'rtl' : 'ltr';
    $$('[data-i18n]').forEach(function (el) { var k = el.getAttribute('data-i18n'); if (D[k] != null) el.innerHTML = D[k]; });
    $$('[data-i18n-aria]').forEach(function (el) { var k = el.getAttribute('data-i18n-aria'); var v = l === 'ar' ? AR['aria:' + k] : EN[k]; if (v) el.setAttribute('aria-label', v); });
    $$('[data-i18n-ph]').forEach(function (el) { var k = el.getAttribute('data-i18n-ph'); var v = l === 'ar' ? AR['ph:' + k] : EN[k]; if (v) el.setAttribute('placeholder', v); });
    document.title = META[l].title;
    $('meta[name=description]').setAttribute('content', META[l].desc);
    var btn = $('#lang-btn'), L = t();
    btn.innerHTML = esc(L.langBtn) + '<span class="sr"> (' + esc(L.langAria) + ')</span>'; btn.setAttribute('lang', L.langAttr);
    if (persist) { try { localStorage.setItem(LANG_KEY, l); } catch (err) { /* storage blocked */ } }
    /* re-render dynamic parts */
    render();
    renderDays();
    renderToday();
    $$('.price-tbl thead th[data-col]').forEach(function (th) {
      var label = th.querySelector('span').textContent;
      $$('.price-tbl tbody tr[data-item]').forEach(function (tr) { tr.cells[th.cellIndex].setAttribute('data-label', label); });
    });
    ['car', 'name', 'mobile', 'district', 'consent'].forEach(function (id) { if ($('#' + id).getAttribute('aria-invalid')) validateBooking(); });
    if (book.slot === null && $('#slot-err').textContent && $('#slot-err').textContent !== T.ar.noSlot && $('#slot-err').textContent !== T.en.noSlot) $('#slot-err').textContent = t().e.slot;
  }
  $('#lang-btn').addEventListener('click', function () { applyLang(lang === 'ar' ? 'en' : 'ar', true); });

  /* ---------- init ---------- */
  captureArabic();
  lampsInit();
  buildDays();
  var saved = null; try { saved = localStorage.getItem(LANG_KEY); } catch (err) { saved = null; }
  applyLang(saved === 'en' ? 'en' : 'ar', false);
})();
