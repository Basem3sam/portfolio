import type { Locale } from "@/lib/i18n";

type Item = [title: string, text: string];

const en = {
  meta: "UniMetrics case study | Basem Esam",
  back: "Back to work",
  access: "University accounts only",
  loginAlt: "UniMetrics sign-in page (Arabic interface)",
  shotAlt: "UniMetrics university indicators dashboard (Arabic interface)",
  shotCaption:
    "Sign-in and the university dashboard. Accounts are issued by the administration, so there is no public or guest access.",
  status: "In production",
  role: "Backend lead, team of 5",
  intro:
    "The KPI platform of Suez Canal University. Faculties and administrative units report their data in one place, and the university administration sees how it performs against the Ministry of Higher Education evaluation model.",
  metrics: [
    ["92", "indicators"],
    ["30", "organizations"],
    ["100+", "REST operations"],
    ["29", "data models"],
    ["5", "people on the team"],
    ["228", "ms p95, analytics overview"],
  ] as Item[],
  note: "The p95 figure was measured locally on a full-university test dataset.",
  problem: {
    title: "Why it exists",
    lead: "The Ministry's website takes the university's final numbers. It was not built to collect them from about thirty places.",
    items: [
      ["Scattered data", "Indicator data sits with many colleges and central departments."],
      ["No way back", "Targets on the official website cannot be changed after the first entry."],
      ["No export", "The official website does not export to Excel."],
    ] as Item[],
  },
  uses: {
    title: "Who uses it",
    lead: "Three roles, with closed accounts and no self-registration.",
    items: [
      [
        "Organization user",
        "A college or central department enters values and attaches supporting documents, for its own assigned indicators only.",
      ],
      [
        "Admin",
        "University management staff assign indicators, set targets, approve or reject submissions and follow the analysis.",
      ],
      ["Super admin", "Core management controls everything, including the framework itself."],
    ] as Item[],
  },
  flow: {
    title: "How a number becomes a score",
    lead: "6 pillars, 12 standards and 92 indicators, computed against targets.",
    items: [
      ["Open a period", "Every value belongs to a term or a quarter."],
      ["Enter", "By form or Excel upload, with attachments. It stays a draft until submitted."],
      ["Review", "An admin approves it or rejects it."],
      [
        "Aggregate",
        "A fixed set of calculation methods combines organizations. A manual override needs a reason.",
      ],
      ["Roll up", "Indicators build into standards, pillars and an overall index."],
      ["Report", "Dashboards, comparisons, and Excel or PDF export."],
    ] as Item[],
  },
  rules: {
    title: "Design decisions",
    lead: "The rules the backend enforces.",
    items: [
      [
        "The framework is data",
        "Admins add, archive and assign pillars, standards and indicators without a developer.",
      ],
      [
        "Isolation",
        "An organization cannot read or change another one's data, even with hand-made requests.",
      ],
      [
        "Traceability",
        "Each university number traces to approved entries or a reasoned override, and changes are audit-logged.",
      ],
      ["Plain arithmetic", "No AI and no free-form formula editor."],
    ] as Item[],
  },
  build: {
    title: "How it is built",
    lead: "The backend is the part I lead.",
    items: [
      ["API", "NestJS and Prisma on PostgreSQL 16, documented with Swagger."],
      ["Sessions", "JWT in httpOnly cookies with rotating refresh tokens."],
      ["Interface", "React, Vite and Ant Design, Arabic and right to left."],
      ["Delivery", "GitHub Actions for CI, Docker Compose and Nginx in production."],
    ] as Item[],
  },
};

const ar: typeof en = {
  meta: "دراسة حالة UniMetrics | باسم عصام",
  back: "العودة إلى الأعمال",
  access: "دخول لمنسوبي الجامعة فقط",
  loginAlt: "صفحة تسجيل الدخول في UniMetrics",
  shotAlt: "لوحة مؤشرات الجامعة في UniMetrics",
  shotCaption:
    "صفحة الدخول ولوحة مؤشرات الجامعة. الحسابات تنشئها الإدارة، ولا يوجد دخول عام أو كزائر.",
  status: "قيد التشغيل",
  role: "قائد الباك إند، فريق من 5",
  intro:
    "منصة مؤشرات الأداء في جامعة قناة السويس. ترفع الكليات والإدارات بياناتها في مكان واحد، وترى إدارة الجامعة أداءها وفق نموذج التقييم الخاص بوزارة التعليم العالي.",
  metrics: [
    ["92", "مؤشرًا"],
    ["30", "جهة"],
    ["100+", "عملية REST"],
    ["29", "نموذج بيانات"],
    ["5", "أفراد في الفريق"],
    ["228", "مللي ثانية p95 للتحليلات"],
  ],
  note: "قيس زمن p95 محليًا على بيانات تجريبية بحجم الجامعة.",
  problem: {
    title: "لماذا وُجدت",
    lead: "موقع الوزارة يستقبل أرقام الجامعة النهائية، لكنه لم يُبنَ لجمعها من نحو ثلاثين جهة.",
    items: [
      ["بيانات متفرقة", "بيانات المؤشرات موزعة على كليات وإدارات مركزية عديدة."],
      ["لا رجوع", "لا يمكن تعديل المستهدفات على الموقع الرسمي بعد أول إدخال."],
      ["لا تصدير", "الموقع الرسمي لا يصدّر إلى Excel."],
    ],
  },
  uses: {
    title: "من يستخدمها",
    lead: "ثلاثة أدوار بحسابات مغلقة دون تسجيل ذاتي.",
    items: [
      ["مستخدم الجهة", "تُدخل الكلية أو الإدارة القيم وترفق المستندات للمؤشرات المسندة إليها فقط."],
      ["المدير", "يسند المؤشرات ويحدد المستهدفات ويعتمد البيانات أو يرفضها ويتابع التحليلات."],
      ["المدير العام", "تحكم كامل يشمل إطار التقييم نفسه."],
    ],
  },
  flow: {
    title: "كيف يصبح الرقم درجة",
    lead: "6 ركائز و12 معيارًا و92 مؤشرًا تُحسب مقابل المستهدفات.",
    items: [
      ["فتح الفترة", "كل قيمة ترتبط بفصل دراسي أو ربع سنوي."],
      ["الإدخال", "بنموذج أو ملف Excel مع المرفقات، وتبقى مسودة حتى إرسالها."],
      ["المراجعة", "يعتمدها المدير أو يرفضها."],
      ["التجميع", "طرق حساب محددة تجمع قيم الجهات، وأي تعديل يدوي يحتاج إلى سبب."],
      ["التصعيد", "تتجمع المؤشرات في معايير ثم ركائز ثم مؤشر عام."],
      ["التقارير", "لوحات ومقارنات وتصدير Excel أو PDF."],
    ],
  },
  rules: {
    title: "قرارات التصميم",
    lead: "القواعد التي يفرضها الباك إند.",
    items: [
      ["الإطار بيانات", "يضيف المديرون الركائز والمعايير والمؤشرات ويؤرشفونها ويسندونها دون مطور."],
      ["العزل", "لا تستطيع جهة قراءة بيانات جهة أخرى أو تعديلها حتى بطلبات يدوية."],
      ["التتبع", "كل رقم جامعي يرجع إلى بيانات معتمدة أو تعديل مسبَّب، والتغييرات مسجلة."],
      ["حساب بسيط", "لا ذكاء اصطناعي ولا محرر معادلات حر."],
    ],
  },
  build: {
    title: "كيف بُنيت",
    lead: "الباك إند هو الجزء الذي أقوده.",
    items: [
      ["الواجهة البرمجية", "NestJS وPrisma على PostgreSQL 16 مع توثيق Swagger."],
      ["الجلسات", "JWT في كوكيز httpOnly مع تدوير رمز التحديث."],
      ["الواجهة", "React وVite وAnt Design بالعربية."],
      ["النشر", "GitHub Actions للتكامل، وDocker Compose وNginx للإنتاج."],
    ],
  },
};

export const getUm = (locale: Locale) => (locale === "ar" ? ar : en);
