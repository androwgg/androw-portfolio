// recorded while the program was running, see calls(): the page only shows them
export default [
 {
  "t": "حوّل 750 جنيه",
  "d": "كل تحويل بييجي معاه مفتاح من الموبايل.",
  "method": "POST",
  "path": "/api/transfers",
  "head": [
   "Idempotency-Key: pay-7f31"
  ],
  "body": {
   "from": "EG-1001",
   "to": "EG-1002",
   "amount": 750
  },
  "status": 201,
  "res": {
   "id": "bfdc1fd3-7290-411d-b534-712be9e25b2f",
   "from": "EG-1001",
   "to": "EG-1002",
   "amount": 750,
   "at": "2027-01-01T20:59:45.934221821Z"
  }
 },
 {
  "t": "نفس التحويل اتبعت تاني",
  "d": "نفس المفتاح: نفس الإيصال، ومن غير تحويل جديد.",
  "method": "POST",
  "path": "/api/transfers",
  "head": [
   "Idempotency-Key: pay-7f31"
  ],
  "body": {
   "from": "EG-1001",
   "to": "EG-1002",
   "amount": 750
  },
  "status": 200,
  "res": {
   "id": "bfdc1fd3-7290-411d-b534-712be9e25b2f",
   "from": "EG-1001",
   "to": "EG-1002",
   "amount": 750,
   "at": "2027-01-01T20:59:45.934222Z"
  }
 },
 {
  "t": "المفتاح نفسه بمبلغ تاني",
  "d": "مفتاح اتستخدم قبل كده لتحويل مختلف.",
  "method": "POST",
  "path": "/api/transfers",
  "head": [
   "Idempotency-Key: pay-7f31"
  ],
  "body": {
   "from": "EG-1001",
   "to": "EG-1002",
   "amount": 900
  },
  "status": 409,
  "res": {
   "type": "about:blank",
   "title": "Conflict",
   "status": 409,
   "detail": "This key was already used for another transfer.",
   "instance": "/api/transfers",
   "code": "key_reused"
  }
 },
 {
  "t": "30 تحويل من حساب واحد في نفس اللحظة",
  "d": "الرصيد 950 جنيه وكل تحويل 100. تسعة بس يعدّوا، والحساب عمره ما ينزل تحت الصفر.",
  "method": "POST",
  "path": "/api/transfers",
  "head": [
   "Idempotency-Key: rush-1..30"
  ],
  "body": {
   "from": "EG-1002",
   "to": "EG-1001",
   "amount": 100
  },
  "n": 30,
  "status": null,
  "res": {
   "answers": {
    "201": 9,
    "409": 21
   },
   "after": {
    "balance": 50
   }
  }
 },
 {
  "t": "عدّى حد اليوم",
  "d": "الرصيد يكفي، بس حد اليوم 3,000 جنيه.",
  "method": "POST",
  "path": "/api/transfers",
  "head": [
   "Idempotency-Key: pay-9c02"
  ],
  "body": {
   "from": "EG-1001",
   "to": "EG-1002",
   "amount": 2500
  },
  "status": 409,
  "res": {
   "type": "about:blank",
   "title": "Conflict",
   "status": 409,
   "detail": "This transfer goes over the limit of the day.",
   "instance": "/api/transfers",
   "code": "daily_limit"
  }
 },
 {
  "t": "بيانات ناقصة",
  "d": "كل الغلطات في رد واحد.",
  "method": "POST",
  "path": "/api/transfers",
  "head": [
   "Idempotency-Key: x"
  ],
  "body": {
   "from": "",
   "to": "EG-1002",
   "amount": 0
  },
  "status": 400,
  "res": {
   "type": "about:blank",
   "title": "Bad Request",
   "status": 400,
   "detail": "Check the fields below.",
   "instance": "/api/transfers",
   "fields": [
    "amount must be greater than or equal to 1",
    "from must not be blank"
   ]
  }
 }
];
