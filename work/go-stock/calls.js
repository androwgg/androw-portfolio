// recorded while the program was running, see calls(): the page only shows them
export default [
 {
  "t": "وصلت بضاعة",
  "d": "40 سماعة دخلت فرع المعادي.",
  "method": "POST",
  "path": "/shops/المعادي/products/سماعة/moves",
  "head": [],
  "body": {
   "delta": 40
  },
  "status": 201,
  "res": {
   "seq": 1,
   "shop": "المعادي",
   "product": "سماعة",
   "delta": 40,
   "stock": 40
  }
 },
 {
  "t": "اتباعوا 3",
  "d": "نفس الرقم على كل الشاشات المفتوحة.",
  "method": "POST",
  "path": "/shops/المعادي/products/سماعة/moves",
  "head": [],
  "body": {
   "delta": -3
  },
  "status": 201,
  "res": {
   "seq": 2,
   "shop": "المعادي",
   "product": "سماعة",
   "delta": -3,
   "stock": 37
  }
 },
 {
  "t": "بيع أكتر من الموجود",
  "d": "بيترفض ومعاه الرقم اللي موجود فعلًا.",
  "method": "POST",
  "path": "/shops/المعادي/products/سماعة/moves",
  "head": [],
  "body": {
   "delta": -90
  },
  "status": 409,
  "res": {
   "error": "there is not enough in this shop",
   "stock": 37
  }
 },
 {
  "t": "200 بيعة في نفس اللحظة",
  "d": "الموجود 37 وكل واحد عايز واحدة. 37 بس ياخدوا.",
  "method": "POST",
  "path": "/shops/المعادي/products/سماعة/moves",
  "head": [],
  "body": {
   "delta": -1
  },
  "n": 200,
  "status": null,
  "res": {
   "answers": {
    "201": 37,
    "409": 163
   },
   "after": {
    "stock": [
     {
      "shop": "المعادي",
      "product": "سماعة",
      "stock": 0
     }
    ]
   }
  }
 },
 {
  "t": "الشاشة اللي كانت فاتحة وصلها إيه؟",
  "d": "بث مباشر. ولو النت قطع، الشاشة بترجع من آخر رقم شافته.",
  "method": "GET",
  "path": "/live?after=0",
  "head": [],
  "body": null,
  "status": 200,
  "res": "id: 1\ndata: {\"seq\":1,\"shop\":\"المعادي\",\"product\":\"سماعة\",\"delta\":40,\"stock\":40}\n\nid: 2\ndata: {\"seq\":2,\"shop\":\"المعادي\",\"product\":\"سماعة\",\"delta\":-3,\"stock\":37}\n\nid: 3\ndata: {\"seq\":3,\"shop\":\"المعادي\",\"product\":\"سماعة\",\"delta\":-1,\"stock\":36}\n\nid: 4\ndata: {\"seq\":4,\"shop\":\"المعادي\",\"product\":\"سماعة\",\"delta\":-1,\"stock\":35}\n\n…"
 }
];
