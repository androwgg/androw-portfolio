// recorded while the program was running, see calls(): the page only shows them
export default [
 {
  "t": "اعمل كارت هدية",
  "d": "كارت بـ 500 جنيه. الكود من غير حروف بتتلخبط زي O و0.",
  "method": "POST",
  "path": "/api/vouchers",
  "head": [
   "Authorization: Bearer ••••••"
  ],
  "body": {
   "buyer": "هدى سمير",
   "amount": 500,
   "expires_on": "2027-12-31"
  },
  "status": 201,
  "res": {
   "code": "4WPH-RLE3-SQBY",
   "buyer": "هدى سمير",
   "balance": 500,
   "expires_on": "2027-12-31",
   "movements": [
    {
     "amount": 500,
     "order": null
    }
   ]
  }
 },
 {
  "t": "ادفع منه",
  "d": "الكاشير بيبعت المبلغ ورقم الأوردر.",
  "method": "POST",
  "path": "/api/vouchers/4WPH-RLE3-SQBY/spend",
  "head": [
   "Authorization: Bearer ••••••"
  ],
  "body": {
   "amount": 180,
   "order": "A-2071"
  },
  "status": 201,
  "res": {
   "paid": 180,
   "order": "A-2071",
   "balance": 320
  }
 },
 {
  "t": "النت قطع والكاشير بعت تاني",
  "d": "نفس رقم الأوردر، فبيرجع نفس الرد ومفيش فلوس بتتخصم مرتين.",
  "method": "POST",
  "path": "/api/vouchers/4WPH-RLE3-SQBY/spend",
  "head": [
   "Authorization: Bearer ••••••"
  ],
  "body": {
   "amount": 180,
   "order": "A-2071"
  },
  "status": 200,
  "res": {
   "paid": 180,
   "order": "A-2071",
   "balance": 320
  }
 },
 {
  "t": "نفس الأوردر بمبلغ تاني",
  "d": "ده غلط أو تلاعب، فبيترفض.",
  "method": "POST",
  "path": "/api/vouchers/4WPH-RLE3-SQBY/spend",
  "head": [
   "Authorization: Bearer ••••••"
  ],
  "body": {
   "amount": 90,
   "order": "A-2071"
  },
  "status": 409,
  "res": {
   "reason": "order_changed",
   "message": "This order was already paid with another amount."
  }
 },
 {
  "t": "20 كاشير في نفس اللحظة",
  "d": "الباقي 320 جنيه وكل واحد عايز 100. تلاتة بس ياخدوا، والباقي يترفض.",
  "method": "POST",
  "path": "/api/vouchers/4WPH-RLE3-SQBY/spend",
  "head": [
   "Authorization: Bearer ••••••"
  ],
  "body": {
   "amount": 100,
   "order": "B-1"
  },
  "n": 20,
  "status": null,
  "res": {
   "answers": {
    "201": 3,
    "409": 17
   },
   "after": {
    "balance": 20
   }
  }
 },
 {
  "t": "من غير مفتاح المحل",
  "d": "أي حد برّه المحل مبيعرفش يقرا كارت.",
  "method": "GET",
  "path": "/api/vouchers/4WPH-RLE3-SQBY",
  "head": [],
  "body": null,
  "status": 401,
  "res": {
   "message": "The shop key is missing or wrong."
  }
 }
];
