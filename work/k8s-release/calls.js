// recorded while the program was running, see calls(): the page only shows them
export default [
 {
  "t": "التحديث بالإعداد المهمل",
  "d": "من غير ما حد يسأل النسخة الجديدة: إنتي جاهزة؟",
  "cmd": "kubectl",
  "body": "kubectl apply -k k8s/careless\nkubectl set image deploy/shop shop=shop:2",
  "run": [
   {
    "ok": {
     "v1": 99
    },
    "failed": 0
   },
   {
    "ok": {
     "v1": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v1": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v1": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v1": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v1": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v1": 51
    },
    "failed": 49
   },
   {
    "ok": {
     "v1": 33
    },
    "failed": 67
   },
   {
    "ok": {
     "v2": 22
    },
    "failed": 78
   },
   {
    "ok": {
     "v2": 50
    },
    "failed": 50
   },
   {
    "ok": {
     "v2": 93
    },
    "failed": 7
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": null,
    "failed": 0
   }
  ],
  "res": {
   "requests": {
    "failed": 251,
    "v1": 683,
    "v2": 2265
   }
  }
 },
 {
  "t": "نفس التحديث بالإعداد المظبوط",
  "d": "الجديدة بتاخد زباين لما تجهز، والقديمة بتخلّص اللي معاها قبل ما تقفل.",
  "cmd": "kubectl",
  "body": "kubectl apply -k k8s/base\nkubectl set image deploy/shop shop=shop:2",
  "run": [
   {
    "ok": {
     "v1": 99
    },
    "failed": 0
   },
   {
    "ok": {
     "v1": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v1": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v1": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v1": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v1": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v1": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v1": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v1": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v1": 76,
     "v2": 24
    },
    "failed": 0
   },
   {
    "ok": {
     "v1": 65,
     "v2": 35
    },
    "failed": 0
   },
   {
    "ok": {
     "v1": 78,
     "v2": 22
    },
    "failed": 0
   },
   {
    "ok": {
     "v1": 71,
     "v2": 29
    },
    "failed": 0
   },
   {
    "ok": {
     "v1": 51,
     "v2": 49
    },
    "failed": 0
   },
   {
    "ok": {
     "v1": 40,
     "v2": 60
    },
    "failed": 0
   },
   {
    "ok": {
     "v1": 26,
     "v2": 74
    },
    "failed": 0
   },
   {
    "ok": {
     "v1": 28,
     "v2": 72
    },
    "failed": 0
   },
   {
    "ok": {
     "v1": 28,
     "v2": 72
    },
    "failed": 0
   },
   {
    "ok": {
     "v1": 2,
     "v2": 98
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": null,
    "failed": 0
   }
  ],
  "res": {
   "requests": {
    "failed": 0,
    "v1": 1364,
    "v2": 1835
   }
  }
 },
 {
  "t": "نسخة معطوبة نزلت بالغلط",
  "d": "مش قادرة تقرا إعداداتها، فعمرها ما بقت جاهزة.",
  "cmd": "kubectl",
  "body": "kubectl set image deploy/shop shop=shop:3\nkubectl get pods",
  "res": "NAME                    READY   STATUS    RESTARTS   AGE\nshop-6579866c99-njddn   1/1     Running   0          2m42s\nshop-6579866c99-qcp6r   1/1     Running   0          2m46s\nshop-6579866c99-wskh4   1/1     Running   0          2m38s\nshop-747c7cb796-dtnvz   0/1     Running   0          9s"
 },
 {
  "t": "الناس حست بإيه؟",
  "d": "ولا حاجة. رجعنا للنسخة اللي قبلها بأمر واحد.",
  "cmd": "kubectl",
  "body": "kubectl rollout undo deploy/shop",
  "run": [
   {
    "ok": {
     "v2": 99
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": {
     "v2": 100
    },
    "failed": 0
   },
   {
    "ok": null,
    "failed": 0
   }
  ],
  "res": {
   "requests": {
    "failed": 0,
    "v2": 2999
   }
  }
 }
];
