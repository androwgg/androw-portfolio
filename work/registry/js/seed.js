/* Demo seed data. Every name here is made up for the portfolio demo.
   Seeded certificates ship with the page, so their QR codes verify on any device. */
window.REG_SEED = {
  v: 1,
  settings: {
    nameAr: "سجل ركيزة للاستشارات والدراسات",
    nameEn: "Rakeeza Registry for Consulting and Studies",
    codePrefix: "CONS",
    about: "سجل ركيزة جهة تقدم استشارات ودراسات متخصصة للشركات والمؤسسات، وتنظم برامج تدريب قصيرة في الإدارة والجودة والتخطيط.\n\nكل شهادة تدريب يصدرها السجل تحمل كودًا فريدًا ورمز QR، حتى تتمكن أي جهة عمل من التأكد من صحتها وحالتها مباشرة من هذا الموقع، دون الحاجة إلى الاتصال بنا.\n\nنحرص على أن تبقى بيانات المتدربين محدودة بما يلزم للتحقق فقط: الاسم، والبرنامج، وتاريخ الإصدار، وحالة الشهادة.",
    phone: "+20 2 0000 0000",
    whatsapp: "+20 100 000 0000",
    email: "info@example.com",
    address: "القاهرة، مصر (عنوان تجريبي)",
    hours: "من الأحد إلى الخميس، 10 صباحًا حتى 5 مساءً"
  },
  trainers: [
    { id: "t1", nameEn: "Dr. Hany Samir", nameAr: "د. هاني سمير", role: "استشاري تخطيط استراتيجي" },
    { id: "t2", nameEn: "Eng. Rania Fathy", nameAr: "م. رانيا فتحي", role: "خبيرة نظم الجودة" },
    { id: "t3", nameEn: "Mr. Karim Lotfy", nameAr: "أ. كريم لطفي", role: "مدرب إدارة مشروعات" }
  ],
  courses: [
    { id: "c1", code: "TR01", titleEn: "Strategic Planning for Organizations", titleAr: "التخطيط الاستراتيجي للمؤسسات", trainerId: "t1", hours: 24 },
    { id: "c2", code: "TR02", titleEn: "Quality Management Systems Fundamentals", titleAr: "أساسيات نظم إدارة الجودة", trainerId: "t2", hours: 18 },
    { id: "c3", code: "TR03", titleEn: "Project Management Essentials", titleAr: "أساسيات إدارة المشروعات", trainerId: "t3", hours: 30 },
    { id: "c4", code: "TR04", titleEn: "Feasibility Study Preparation", titleAr: "إعداد دراسات الجدوى", trainerId: "t1", hours: 12 }
  ],
  certs: [
    { code: "CONS-2026-TR01-0001-7KQ2", nameEn: "Mariam Adel Hassan", nameAr: "مريم عادل حسن", courseId: "c1", issued: "2026-10-04", status: "valid" },
    { code: "CONS-2026-TR01-0002-M4XD", nameEn: "Omar Khaled Mansour", nameAr: "عمر خالد منصور", courseId: "c1", issued: "2026-10-04", status: "valid" },
    { code: "CONS-2026-TR02-0001-H9TB", nameEn: "Nourhan Ali Fouad", nameAr: "نورهان علي فؤاد", courseId: "c2", issued: "2026-10-22", status: "valid" },
    { code: "CONS-2026-TR02-0002-R3WP", nameEn: "Youssef Tarek Gamal", nameAr: "", courseId: "c2", issued: "2026-10-22", status: "revoked", revokedAt: "2026-11-15", revokeReason: "صدرت بالخطأ قبل اكتمال الحضور" },
    { code: "CONS-2026-TR03-0001-C8NV", nameEn: "Salma Ibrahim Nabil", nameAr: "سلمى إبراهيم نبيل", courseId: "c3", issued: "2026-11-12", status: "valid" },
    { code: "CONS-2026-TR03-0002-F6JZ", nameEn: "Ahmed Mostafa Ragab", nameAr: "أحمد مصطفى رجب", courseId: "c3", issued: "2026-11-12", status: "valid" },
    { code: "CONS-2026-TR04-0001-P2LS", nameEn: "Hoda Sameh Wagdy", nameAr: "هدى سامح وجدي", courseId: "c4", issued: "2026-12-06", status: "valid" }
  ]
};
