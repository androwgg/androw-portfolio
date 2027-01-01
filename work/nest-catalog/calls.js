// recorded while the program was running, see calls(): the page only shows them
export default [
 {
  "t": "أول 3 منتجات",
  "d": "التطبيق طلب الاسم والسعر والمورّد بس، فمبييجيش غيرهم.",
  "method": "POST",
  "path": "/graphql",
  "head": [],
  "body": {
   "query": "{ products(first: 3) { total next edges { node { name price supplier { name } } } } }"
  },
  "status": 200,
  "res": {
   "data": {
    "products": {
     "total": 60,
     "next": "cDAwMw",
     "edges": [
      {
       "node": {
        "name": "Notebook 1",
        "price": 15,
        "supplier": {
         "name": "Giza Supplies"
        }
       }
      },
      {
       "node": {
        "name": "Pen 1",
        "price": 52,
        "supplier": {
         "name": "Cairo Supplies"
        }
       }
      },
      {
       "node": {
        "name": "Ruler 1",
        "price": 89,
        "supplier": {
         "name": "Assiut Supplies"
        }
       }
      }
     ]
    }
   }
  }
 },
 {
  "t": "الصفحة اللي بعدها",
  "d": "بيكمل من بعد آخر منتج، فلو صنف اتضاف في النص مبيتكررش حاجة.",
  "method": "POST",
  "path": "/graphql",
  "head": [],
  "body": {
   "query": "{ products(first: 3, after: \"cDAwMw\") { next edges { node { id name stock } } } }"
  },
  "status": 200,
  "res": {
   "data": {
    "products": {
     "next": "cDAwNg",
     "edges": [
      {
       "node": {
        "id": "p004",
        "name": "Stapler 1",
        "stock": 21
       }
      },
      {
       "node": {
        "id": "p005",
        "name": "Folder 1",
        "stock": 5
       }
      },
      {
       "node": {
        "id": "p006",
        "name": "Notebook 2",
        "stock": 12
       }
      }
     ]
    }
   }
  }
 },
 {
  "t": "اسحب من المخزون",
  "d": "الكمية بتتراجع قبل ما تتخصم.",
  "method": "POST",
  "path": "/graphql",
  "head": [],
  "body": {
   "query": "mutation { takeStock(id: \"p004\", quantity: 2) { name stock } }"
  },
  "status": 200,
  "res": {
   "data": {
    "takeStock": {
     "name": "Stapler 1",
     "stock": 19
    }
   }
  }
 },
 {
  "t": "كمية أكبر من الموجود",
  "d": "كود ثابت للغلط، فالتطبيق يعرف يكتب رسالته هو.",
  "method": "POST",
  "path": "/graphql",
  "head": [],
  "body": {
   "query": "mutation { takeStock(id: \"p004\", quantity: 9999) { name stock } }"
  },
  "status": 200,
  "res": {
   "errors": [
    {
     "message": "There is not enough in stock.",
     "extensions": {
      "code": "OUT_OF_STOCK"
     }
    }
   ],
   "data": null
  }
 },
 {
  "t": "طلب 500 منتج مرة واحدة",
  "d": "الحد 50 في الصفحة، عشان طلب واحد ميبطّأش السيرفر على الباقي.",
  "method": "POST",
  "path": "/graphql",
  "head": [],
  "body": {
   "query": "{ products(first: 500) { total } }"
  },
  "status": 200,
  "res": {
   "errors": [
    {
     "message": "Ask for 1 to 50 products.",
     "extensions": {
      "code": "BAD_USER_INPUT"
     }
    }
   ],
   "data": null
  }
 }
];
