// recorded while the program was running, see calls(): the page only shows them
export default [
 {
  "t": "منى بتدوّر على تحليلها",
  "d": "لسه الدكتور ماوقّعش، فمش هتشوف نتيجة ناقصة.",
  "method": "GET",
  "path": "/api/reports/",
  "head": [
   "Authorization: Token •••• (منى، المريضة)"
  ],
  "body": null,
  "status": 200,
  "res": {
   "count": 0,
   "next": null,
   "previous": null,
   "results": []
  }
 },
 {
  "t": "الدكتورة بتوقّع",
  "d": "التوقيع بيتسجل باسمها وبوقته، ومرة واحدة بس.",
  "method": "POST",
  "path": "/api/reports/1/sign/",
  "head": [
   "Authorization: Token •••• (د. هالة)"
  ],
  "body": null,
  "status": 200,
  "res": {
   "id": 1,
   "patient": "منى عادل",
   "taken_at": "2027-01-01T22:58:41.794859+02:00",
   "signed_by": "د. هالة",
   "signed_at": "2027-01-01T22:59:46.609674+02:00",
   "values": [
    {
     "test": "سكر صايم",
     "amount": "112.00",
     "unit": "mg/dL",
     "normal": "70 - 100",
     "flag": "high"
    },
    {
     "test": "هيموجلوبين",
     "amount": "11.20",
     "unit": "g/dL",
     "normal": "12 - 16",
     "flag": "low"
    }
   ]
  }
 },
 {
  "t": "منى بتفتح النتيجة",
  "d": "كل رقم معاه حدّه الطبيعي، وعالي ولا واطي.",
  "method": "GET",
  "path": "/api/reports/1/",
  "head": [
   "Authorization: Token •••• (منى، المريضة)"
  ],
  "body": null,
  "status": 200,
  "res": {
   "id": 1,
   "patient": "منى عادل",
   "taken_at": "2027-01-01T22:58:41.794859+02:00",
   "signed_by": "د. هالة",
   "signed_at": "2027-01-01T22:59:46.609674+02:00",
   "values": [
    {
     "test": "سكر صايم",
     "amount": "112.00",
     "unit": "mg/dL",
     "normal": "70 - 100",
     "flag": "high"
    },
    {
     "test": "هيموجلوبين",
     "amount": "11.20",
     "unit": "g/dL",
     "normal": "12 - 16",
     "flag": "low"
    }
   ]
  }
 },
 {
  "t": "كريم جرّب يفتح نفس الرقم",
  "d": "الرد 404 مش 403: حتى مبيعرفش إن التحليل موجود.",
  "method": "GET",
  "path": "/api/reports/1/",
  "head": [
   "Authorization: Token •••• (كريم، مريض تاني)"
  ],
  "body": null,
  "status": 404,
  "res": {
   "detail": "No Report matches the given query."
  }
 },
 {
  "t": "منى بتبعت رابط لدكتور تاني",
  "d": "الرابط بيقفل بعد يومين، والقاعدة فيها بصمته بس مش الرابط نفسه.",
  "method": "POST",
  "path": "/api/reports/1/share/",
  "head": [
   "Authorization: Token •••• (منى، المريضة)"
  ],
  "body": null,
  "status": 201,
  "res": {
   "link": "http://127.0.0.1:8203/api/shared/khFO2H…/",
   "expires_at": "2027-01-03T20:59:46.682590Z"
  }
 },
 {
  "t": "الدكتور بيفتح الرابط",
  "d": "من غير حساب ومن غير كلمة سر.",
  "method": "GET",
  "path": "/api/shared/khFO2H…/",
  "head": [],
  "body": null,
  "status": 200,
  "res": {
   "id": 1,
   "patient": "منى عادل",
   "taken_at": "2027-01-01T22:58:41.794859+02:00",
   "signed_by": "د. هالة",
   "signed_at": "2027-01-01T22:59:46.609674+02:00",
   "values": [
    {
     "test": "سكر صايم",
     "amount": "112.00",
     "unit": "mg/dL",
     "normal": "70 - 100",
     "flag": "high"
    },
    {
     "test": "هيموجلوبين",
     "amount": "11.20",
     "unit": "g/dL",
     "normal": "12 - 16",
     "flag": "low"
    }
   ]
  }
 }
];
