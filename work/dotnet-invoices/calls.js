// recorded while the program was running, see calls(): the page only shows them
export default [
 {
  "t": "فاتورة بـ 3 أصناف",
  "d": "الضريبة بتتحسب وتتقرب على كل سطر لوحده.",
  "method": "POST",
  "path": "/api/invoices",
  "head": [],
  "body": {
   "customer": "شركة النور",
   "lines": [
    {
     "item": "ورق تصوير",
     "quantity": 12,
     "price": 185.5
    },
    {
     "item": "حبر طابعة",
     "quantity": 3,
     "price": 640,
     "discount": 120
    },
    {
     "item": "كتب",
     "quantity": 5,
     "price": 95,
     "tax": 0
    }
   ]
  },
  "status": 201,
  "res": {
   "number": "2027-00001",
   "corrects": null,
   "customer": "شركة النور",
   "issuedAt": "2027-01-01T21:07:18.5049739+00:00",
   "lines": [
    {
     "item": "ورق تصوير",
     "quantity": 12,
     "price": 185.5,
     "discount": 0,
     "net": 2226,
     "taxRate": 14,
     "tax": 311.64
    },
    {
     "item": "حبر طابعة",
     "quantity": 3,
     "price": 640,
     "discount": 120,
     "net": 1800,
     "taxRate": 14,
     "tax": 252
    },
    {
     "item": "كتب",
     "quantity": 5,
     "price": 95,
     "discount": 0,
     "net": 475,
     "taxRate": 0,
     "tax": 0
    }
   ],
   "net": 4501,
   "tax": 563.64,
   "total": 5064.64
  }
 },
 {
  "t": "فاتورة فيها غلطتين",
  "d": "بيقولك الغلط في أنهي سطر وأنهي خانة.",
  "method": "POST",
  "path": "/api/invoices",
  "head": [],
  "body": {
   "customer": "",
   "lines": [
    {
     "item": "قلم",
     "quantity": 0,
     "price": 5
    }
   ]
  },
  "status": 400,
  "res": {
   "type": "https://tools.ietf.org/html/rfc9110#section-15.5.1",
   "title": "One or more validation errors occurred.",
   "status": 400,
   "errors": {
    "customer": [
     "Write the name of the customer."
    ],
    "lines[0].quantity": [
     "The quantity must be more than zero."
    ]
   }
  }
 },
 {
  "t": "25 فاتورة في نفس اللحظة",
  "d": "الأرقام لازم تطلع ورا بعض، من غير رقم ناقص ولا مكرر.",
  "method": "POST",
  "path": "/api/invoices",
  "head": [],
  "body": {
   "customer": "عميل 1",
   "lines": [
    {
     "item": "صنف",
     "quantity": 1,
     "price": 100
    }
   ]
  },
  "n": 25,
  "status": null,
  "res": {
   "answers": {
    "201": 25
   },
   "after": {
    "first": "2027-00002",
    "last": "2027-00026",
    "different": 25
   }
  }
 },
 {
  "t": "إلغاء فاتورة",
  "d": "الفاتورة مبتتمسحش. بيطلع إشعار خصم بأرقام سالبة ومربوط بيها.",
  "method": "POST",
  "path": "/api/invoices/2027-00001/cancel",
  "head": [],
  "body": null,
  "status": 201,
  "res": {
   "number": "2027-00027",
   "corrects": "2027-00001",
   "customer": "شركة النور",
   "issuedAt": "2027-01-01T21:07:19.8647631+00:00",
   "lines": [
    {
     "item": "ورق تصوير",
     "quantity": -12,
     "price": 185.5,
     "discount": 0,
     "net": -2226,
     "taxRate": 14,
     "tax": -311.64
    },
    {
     "item": "حبر طابعة",
     "quantity": -3,
     "price": 640,
     "discount": -120,
     "net": -1800,
     "taxRate": 14,
     "tax": -252
    },
    {
     "item": "كتب",
     "quantity": -5,
     "price": 95,
     "discount": 0,
     "net": -475,
     "taxRate": 0,
     "tax": 0
    }
   ],
   "net": -4501,
   "tax": -563.64,
   "total": -5064.64
  }
 },
 {
  "t": "إلغاء نفس الفاتورة تاني",
  "d": "مرة واحدة بس.",
  "method": "POST",
  "path": "/api/invoices/2027-00001/cancel",
  "head": [],
  "body": null,
  "status": 409,
  "res": {
   "code": "already_cancelled",
   "message": "This invoice already has a credit note."
  }
 }
];
