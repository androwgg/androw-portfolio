// recorded while the program was running, see calls(): the page only shows them
export default [
 {
  "t": "المتجر السليم",
  "d": "كل الاختبارات خضرا.",
  "by": [],
  "cmd": "npx playwright test",
  "body": "// من غير أي تغيير",
  "res": {
   "passed": 19,
   "failed": 0,
   "seconds": 6.6
  }
 },
 {
  "t": "غلطة 1",
  "d": "الشحن المجاني من فوق 500 بس، مش من 500",
  "by": [
   "shipping is free from exactly 500 pounds"
  ],
  "cmd": "logic.js",
  "body": "// قبل\nsub >= FREE\n\n// بعد\nsub > FREE",
  "res": {
   "passed": 17,
   "failed": 2,
   "noticed_by": [
    "shipping is free from exactly 500 pounds"
   ]
  }
 },
 {
  "t": "غلطة 2",
  "d": "السعر بيتحسب على 100 جرام بدل الكيلو",
  "by": [
   "a new visitor can buy: choose, weigh, pay on delivery",
   "the price follows the weight",
   "shipping is free from exactly 500 pounds"
  ],
  "cmd": "logic.js",
  "body": "// قبل\n* g / 1000 * 2\n\n// بعد\n* g / 100 * 2",
  "res": {
   "passed": 13,
   "failed": 6,
   "noticed_by": [
    "a new visitor can buy: choose, weigh, pay on delivery",
    "the price follows the weight",
    "shipping is free from exactly 500 pounds"
   ]
  }
 },
 {
  "t": "غلطة 3",
  "d": "نفس الصنف بينزل سطرين بدل ما الوزن يزيد",
  "by": [
   "the same spice twice is one line with more grams"
  ],
  "cmd": "logic.js",
  "body": "// قبل\nif (o) o.g += l.g; else\n\n// بعد\n// اتمسح",
  "res": {
   "passed": 17,
   "failed": 2,
   "noticed_by": [
    "the same spice twice is one line with more grams"
   ]
  }
 },
 {
  "t": "غلطة 4",
  "d": "الخلطة ناقصة جرام أو اتنين",
  "by": [
   "a mix always weighs what its jar says"
  ],
  "cmd": "logic.js",
  "body": "// قبل\nif (left <= 0) break; x.g++; left--;\n\n// بعد\nbreak;",
  "res": {
   "passed": 17,
   "failed": 2,
   "noticed_by": [
    "a mix always weighs what its jar says"
   ]
  }
 },
 {
  "t": "غلطة 5",
  "d": "بيحسب شحن والكيس فاضي",
  "by": [
   "an empty bag asks for nothing"
  ],
  "cmd": "logic.js",
  "body": "// قبل\n!cart.length || sub\n\n// بعد\nsub",
  "res": {
   "passed": 17,
   "failed": 2,
   "noticed_by": [
    "an empty bag asks for nothing"
   ]
  }
 },
 {
  "t": "غلطة 6",
  "d": "الكيس بيضيع لو الصفحة اتفتحت تاني",
  "by": [
   "the bag is still there after closing the page"
  ],
  "cmd": "app.js",
  "body": "// قبل\nconst st = store(\n\n// بعد\nlocalStorage.clear(); const st = store(",
  "res": {
   "passed": 17,
   "failed": 2,
   "noticed_by": [
    "the bag is still there after closing the page"
   ]
  }
 },
 {
  "t": "غلطة 7",
  "d": "زرار الشيل بيشيل الصنف اللي بعده",
  "by": [
   "removing a line removes that line"
  ],
  "cmd": "app.js",
  "body": "// قبل\nd.cart.splice(i, 1)\n\n// بعد\nd.cart.splice(Math.min(i + 1, d.cart.length - 1), 1)",
  "res": {
   "passed": 17,
   "failed": 2,
   "noticed_by": [
    "removing a line removes that line"
   ]
  }
 },
 {
  "t": "غلطة 8",
  "d": "الطلب اتسجل والكيس لسه مليان، فممكن يتطلب مرتين",
  "by": [
   "a new visitor can buy: choose, weigh, pay on delivery",
   "the whole order works with the keyboard alone"
  ],
  "cmd": "app.js",
  "body": "// قبل\nd.cart = []; up(); draw();\n\n// بعد\nup(); draw();",
  "res": {
   "passed": 16,
   "failed": 3,
   "noticed_by": [
    "a new visitor can buy: choose, weigh, pay on delivery",
    "the whole order works with the keyboard alone"
   ]
  }
 }
];
