import type { KnowledgeHubCategory } from './solarScientificArticles';

export type EngineeringNewsTopicId =
  | 'jordan_regulations'
  | 'global_innovations'
  | 'local_projects'
  | 'market_economics';

export interface EngineeringNewsAnalysisPoint {
  labelAr: string;
  detailAr: string;
}

export interface EngineeringNewsInternalLink {
  to: string;
  labelAr: string;
}

export interface EngineeringNewsPost {
  id: string;
  slug: string;
  newsTopicId: EngineeringNewsTopicId;
  hubCategory: KnowledgeHubCategory;
  categoryLabelAr: string;
  englishCategoryLabel: string;
  titleAr: string;
  publishedDate: string;
  publishedLabelAr: string;
  readMinutes: number;
  keyMetric: string;
  featuredImage: {
    src: string;
    altAr: string;
  };
  tags: string[];
  summaryLabelAr: string;
  summaryAr: string;
  analysisHeadingAr: string;
  analysisIntroAr: string;
  analysisPoints: EngineeringNewsAnalysisPoint[];
  jordanImpactTitleAr: string;
  jordanImpactAr: string;
  recommendationAr: string;
  internalLinks: EngineeringNewsInternalLink[];
}

export const ENGINEERING_NEWS_TOPICS: Array<{
  id: EngineeringNewsTopicId;
  labelAr: string;
  hubCategory: KnowledgeHubCategory;
}> = [
  {
    id: 'jordan_regulations',
    labelAr: 'تشريعات وإجراءات الأردن',
    hubCategory: 'regulations_finance',
  },
  {
    id: 'global_innovations',
    labelAr: 'ابتكارات وتقنيات عالمية',
    hubCategory: 'global_tech',
  },
  {
    id: 'local_projects',
    labelAr: 'مشاريع محلية ودراسات حالة',
    hubCategory: 'local_guide',
  },
  {
    id: 'market_economics',
    labelAr: 'اقتصاديات السوق',
    hubCategory: 'regulations_finance',
  },
];

export const ENGINEERING_NEWS_POSTS: EngineeringNewsPost[] = [
  {
    id: 'news-emrc-protection-net-billing-2026',
    slug: 'emrc-protection-net-billing-updates-jordan-2026',
    newsTopicId: 'jordan_regulations',
    hubCategory: 'regulations_finance',
    categoryLabelAr: 'تشريعات وإجراءات الأردن',
    englishCategoryLabel: 'Jordan Regulations & Grid Code',
    titleAr:
      'تحديثات هامة من هيئة تنظيم الطاقة (EMRC) وشركات التوزيع بشأن أنظمة الحماية و"صافي الفوترة" للمنازل والمنشآت',
    publishedDate: '2026-12-14',
    publishedLabelAr: 'ديسمبر 2026',
    readMinutes: 4,
    keyMetric: 'Type 2 SPD + Anti-Islanding',
    featuredImage: {
      src: '/assets/images/hero-rooftop-960.webp',
      altAr:
        'منظومة طاقة شمسية سكنية مربوطة بالشبكة في الأردن وفق اشتراطات الحماية وصافي الفوترة لهيئة تنظيم قطاع الطاقة والمعادن EMRC',
    },
    tags: [
      'تشريعات',
      'صافي الفوترة',
      'EMRC',
      'فصل الجزيرة Anti-Islanding',
      'مانعات الصواعق SPD',
    ],
    summaryLabelAr: 'ملخص الخبر:',
    summaryAr:
      'أصدرت هيئة تنظيم قطاع الطاقة والمعادن (EMRC) بالتنسيق مع شركات التوزيع (الكهرباء الأردنية JEPCO، إيدكو IDECO، توزيع الكهرباء EDCO) تعميماً حديثاً يشدد على معايير السلامة لأنظمة الطاقة الشمسية المرتبطة بالشبكة والأنظمة الهجينة، مع تحديث آليات مراجعة طلبات الربط لنظام "صافي الفوترة" (Net Billing).',
    analysisHeadingAr: 'التحليل الهندسي والإجراءات المطلوبة:',
    analysisIntroAr:
      'بناءً على هذا التحديث، يجب على المهندسين والمالكين الانتباه للنقاط الفنية التالية التي أصبحت إلزامية في مرحلة الفحص والربط:',
    analysisPoints: [
      {
        labelAr: 'اختبار فصل الجزيرة (Anti-Islanding Test)',
        detailAr:
          'أصبح إلزامياً تقديم تقرير يثبت فعالية نظام الفصل التلقائي للعاكس عند انقطاع الشبكة، لحماية فرق الصيانة التابعة لشركات التوزيع.',
      },
      {
        labelAr: 'مانعات الصواعق (SPD)',
        detailAr:
          'التأكيد على تركيب مانعات صواعق من النوع (Type 2) على جانبي التيار المستمر (DC) والتيار المتردد (AC) كشرط أساسي للموافقة، خاصة في المناطق المعرضة لعواصف رعدية.',
      },
      {
        labelAr: 'تحديث عدادات صافي الفوترة',
        detailAr:
          'تسريع وتيرة استبدال العدادات القديمة بعدادات ذكية ثنائية الاتجاه، مع التنويه إلى أن أي رصيد فائض يتم تسويته سنوياً وفقاً للتعرفة المحددة، ولا يتم ترحيله كقيمة نقدية قابلة للسحب.',
      },
    ],
    jordanImpactTitleAr: 'رؤية هندسية: كيف يؤثر هذا على مشاريعنا في الأردن؟',
    jordanImpactAr:
      'سيؤدي التشديد على الفحص الميداني إلى رفض أي منظومة تفتقر إلى لوحة حماية DC/AC مكتملة أو تأريض مستقل، ما يجعل التحقق من مطابقة العاكس وشهادات IEC 62116 / VDE-AR-N 4105 ضرورة مسبقة قبل الشراء، مع ضرورة تصميم سعة المنظومة بدقة حول الاستهلاك الفعلي لتجنب تكدس فوائض غير مستردة نقدياً نهاية السنة.',
    recommendationAr:
      'قبل التوقيع على أي عقد تركيب، تأكد من أن عرض السعر يتضمن بوضوح بند "تأمين موافقة الربط من شركة التوزيع" وأن المواصفات الفنية للعاكس والقواطع مطابقة لأحدث كتيبات الشروط الفنية (Grid Code) لدى شركة التوزيع في محافظتك.',
    internalLinks: [
      {
        to: '/calculator',
        labelAr: 'حاسبة صافي الفوترة والشرائح الأردنية',
      },
      {
        to: '/distribution',
        labelAr: 'دليل إجراءات التراخيص وشركات التوزيع (JEPCO / IDECO / EDCO)',
      },
    ],
  },
  {
    id: 'news-tandem-perovskite-silicon-2026',
    slug: 'tandem-perovskite-silicon-28-percent-jordan-impact',
    newsTopicId: 'global_innovations',
    hubCategory: 'global_tech',
    categoryLabelAr: 'ابتكارات وتقنيات عالمية',
    englishCategoryLabel: 'Global Solar Tech',
    titleAr:
      'كفاءة قياسية جديدة للخلايا الشمسية الهجينة (Tandem Perovskite-Silicon): ماذا يعني ذلك لمستقبل المشاريع في الأردن؟',
    publishedDate: '2026-12-12',
    publishedLabelAr: 'ديسمبر 2026',
    readMinutes: 4,
    keyMetric: '> 28% كفاءة خلايا هجينة',
    featuredImage: {
      src: '/assets/images/article-topcon-jordan.jpg',
      altAr:
        'مقارنة تقنيات الخلايا الشمسية عالية الكفاءة N-Type TOPCon والبيروفسكايت تحت إشعاع الشمس في الأردن',
    },
    tags: [
      'تقنيات عالمية',
      'البيروفسكايت Tandem',
      'N-Type TOPCon',
      'معامل الحرارة',
      'أسطح عمّان وإربد',
    ],
    summaryLabelAr: 'ملخص الخبر:',
    summaryAr:
      'أعلنت كبرى المعامل البحثية العالمية وشركات التصنيع من الفئة الأولى (Tier-1) عن كسر حاجز كفاءة 28% للخلايا الشمسية الهجينة التي تدمج بين السيليكون البلوري (Crystalline Silicon) ومادة البيروفسكايت (Perovskite)، متفوقة على الحد النظري للخلايا الأحادية التقليدية.',
    analysisHeadingAr: 'التحليل الهندسي والتطبيق في المناخ الأردني:',
    analysisIntroAr:
      'رغم أن هذه التقنية لا تزال في مراحل الإنتاج التجاري المبكر وأسعارها مرتفعة، إلا أن لها دلالات هندسية مهمة للسوق الأردني:',
    analysisPoints: [
      {
        labelAr: 'معامل درجة الحرارة (Temperature Coefficient)',
        detailAr:
          'تتميز خلايا البيروفسكايت الهجينة بمعامل حرارة منخفض جداً (أقل من -0.25%/°C)، مما يجعلها مثالية نظرياً لمناخ جنوب الأردن (العقبة، الأغوار) حيث تنخفض كفاءة الألواح التقليدية صيفاً بشكل ملحوظ.',
      },
      {
        labelAr: 'كفاءة المساحة',
        detailAr:
          'للمنازل في عمان أو إربد ذات الأسطح المحدودة المساحة، تعني هذه الكفاءة إنتاج طاقة أعلى بنسبة 15–20% من نفس المساحة.',
      },
    ],
    jordanImpactTitleAr: 'رؤية هندسية: كيف يؤثر هذا على مشاريعنا في الأردن؟',
    jordanImpactAr:
      'في الأسطح السكنية المزدحمة بخزانات المياه ووحدات التكييف في عمّان وإربد والزرقاء، يمثل رفع الواط لكل متر مربع ميزة حاسمة لتقليص عدد الألواح والوصول إلى سعة 6 kWp دون الحاجة لتوسيع الهياكل، كما يمنح معامل الحرارة المنخفض استقراراً أفضل في ساعات الذروة الحارة بالعقبة والأغوار.',
    recommendationAr:
      'حالياً، تظل ألواح N-Type TOPCon هي الخيار الأكثر نضجاً وتوازناً بين السعر والأداء في الأردن. لكننا نوصي المشاريع الصناعية الكبرى ببدء مراقبة أسعار الألواح الهجينة (Tandem) المتوقع انخفاضها بحلول عام 2027–2028، حيث قد تغير معادلة التكلفة المستوية للطاقة (LCOE) بشكل جذري.',
    internalLinks: [
      {
        to: '/pro-calculator',
        labelAr: 'الحاسبة الهندسية المتطورة لمحاكاة المساحة وLCOE',
      },
      {
        to: '/equipment',
        labelAr: 'دليل اختيار ألواح N-Type TOPCon والمكونات المعتمدة',
      },
    ],
  },
  {
    id: 'news-agrivoltaics-jordan-valley-2026',
    slug: 'agrivoltaics-expansion-jordan-valley-water-energy',
    newsTopicId: 'local_projects',
    hubCategory: 'local_guide',
    categoryLabelAr: 'مشاريع محلية ودراسات حالة',
    englishCategoryLabel: 'Jordan Projects & Case Studies',
    titleAr:
      'التوسع في مشاريع "الزراعة الشمسية" (Agrivoltaics) في غور الأردن: حل هندسي مزدوج لأزمتي الطاقة والمياه',
    publishedDate: '2026-12-10',
    publishedLabelAr: 'ديسمبر 2026',
    readMinutes: 4,
    keyMetric: '-30% تبخر · +2%–4% إنتاج',
    featuredImage: {
      src: '/assets/images/article-cleaning-maintenance.jpg',
      altAr: 'لوحات شمسية في غور الأردن مع محاصيل زراعية وحلول تهوية وتبريد الألواح',
    },
    tags: [
      'مشاريع محلية',
      'الزراعة الشمسية Agrivoltaics',
      'غور الأردن',
      'التمويل الأخضر',
      'كفاءة الألواح',
    ],
    summaryLabelAr: 'ملخص الخبر:',
    summaryAr:
      'تشهد منطقة غور الأردن إقبالاً متزايداً من المزارعين والمستثمرين على تركيب أنظمة الطاقة الشمسية فوق المحاصيل الزراعية (Agrivoltaics)، بدعم من حوافز تمويلية خضراء، حيث أثبتت النماذج الأولية نجاحاً في تقليل استهلاك المياه وحماية المحاصيل من الإشعاع الشمسي المباشر.',
    analysisHeadingAr: 'التحليل الهندسي والبيئي:',
    analysisIntroAr:
      'هذا النموذج ليس مجرد تركيب ألواح على أرض زراعية، بل هو تصميم هندسي دقيق يتطلب:',
    analysisPoints: [
      {
        labelAr: 'ارتفاع الهياكل',
        detailAr:
          'يجب أن تكون الهياكل المعدنية مرتفعة (لا تقل عن 3–4 أمتار) للسماح بمرور الآلات الزراعية وتظليل المحاصيل بشكل جزئي.',
      },
      {
        labelAr: 'تباعد الألواح',
        detailAr:
          'زيادة المسافة بين صفوف الألواح للسماح بمرور ضوء الشمس المشتت (Diffuse Light) الضروري لعملية البناء الضوئي للنباتات.',
      },
      {
        labelAr: 'الفائدة المزدوجة',
        detailAr:
          'الدراسات الميدانية تشير إلى أن التظليل الجزئي يقلل من تبخر المياه من التربة بنسبة تصل إلى 30%، وفي نفس الوقت، تقوم النباتات بتبريد الهواء أسفل الألواح، مما يرفع كفاءة إنتاج الكهرباء بنسبة 2–4% مقارنة بتركيبها على أرض جرداء.',
      },
    ],
    jordanImpactTitleAr: 'رؤية هندسية: كيف يؤثر هذا على مشاريعنا في الأردن؟',
    jordanImpactAr:
      'تواجه مزارع الأغوار ومضخات الري تحدياً مزدوجاً يتمثل بارتفاع حرارة الألواح صيفاً (التي تتجاوز 45°C جواً) وكلفة ضخ المياه، لذا فإن الدمج مع ألواح ثنائية الوجه (Bifacial) عالية التباعد يخلق دورة تبريد طبيعية متبادلة ويحفظ عوائد المزرعة من المحصول والكهرباء معاً.',
    recommendationAr:
      'إذا كنت تملك أرضاً زراعية، فإن نظام "الزراعة الشمسية" يتطلب دراسة هندسية متخصصة تحدد نوع المحصول، زاوية الميل، وارتفاع الهيكل بدقة. تواصل معنا لإجراء دراسة جدوى فنية وزراعية مدمجة.',
    internalLinks: [
      {
        to: '/quote',
        labelAr: 'اطلب دراسة جدوى فنية وهندسية لمشروعك الزراعي',
      },
      {
        to: '/tilt-optimizer',
        labelAr: 'حاسبة زاوية الميل المثلى في محافظات الأردن',
      },
    ],
  },
  {
    id: 'news-jordan-market-hybrid-storage-brief-2026',
    slug: 'jordan-solar-market-brief-panel-prices-hybrid-lfp-2026',
    newsTopicId: 'market_economics',
    hubCategory: 'regulations_finance',
    categoryLabelAr: 'اقتصاديات السوق',
    englishCategoryLabel: 'Market Economics & Pricing',
    titleAr:
      'موجز سوق الطاقة الشمسية في الأردن: استقرار أسعار الألواح العالمية وتوجه محلي نحو أنظمة التخزين الهجينة',
    publishedDate: '2026-12-08',
    publishedLabelAr: 'ديسمبر 2026',
    readMinutes: 3,
    keyMetric: '≥ 0.39 JOD/Wp حد أمان سكني (3–10 kWp)',
    featuredImage: {
      src: '/assets/images/article-hybrid-inverter.jpg',
      altAr:
        'عاكس هجين مع بطاريات ليثيوم LFP لأنظمة الطاقة الشمسية والتخزين المنزلي في الأردن',
    },
    tags: [
      'اقتصاديات السوق',
      'أسعار الألواح Tier-1',
      'أنظمة هجينة Hybrid',
      'بطاريات LFP',
      'مراجعة عرض السعر',
    ],
    summaryLabelAr: 'ملخص الخبر:',
    summaryAr:
      'يشهد السوق الأردني خلال الربع الأخير من عام 2026 استقراراً في أسعار ألواح الفئة الأولى وتقارب كلفة N-Type مع PERC، بالتوازي مع تسارع طلب المنازل على العواكس الهجينة وبطاريات الليثيوم (LFP) بسعات 5–10 kWh.',
    analysisHeadingAr: 'أبرز النقاط الهندسية والتجارية:',
    analysisIntroAr:
      'قراءة تحليلية لمستجدات الأسعار وجودة التنفيذ في السوق المحلي الأردني:',
    analysisPoints: [
      {
        labelAr: 'أسعار الألواح',
        detailAr:
          'استقرت أسعار الألواح الشمسية من الفئة الأولى (Tier-1) في السوق المحلي، مع توفر واسع لتقنية N-Type بأسعار تنافسية تقترب من أسعار تقنية PERC القديمة، مما يجعل الترقية التقنية خياراً افتراضياً جديداً.',
      },
      {
        labelAr: 'أنظمة التخزين',
        detailAr:
          'لوحظ ارتفاع في الطلب على الأنظمة الهجينة (Hybrid) المزودة ببطاريات ليثيوم (LFP) بسعات صغيرة (5–10 kWh) في المناطق السكنية التي تشهد انقطاعات متكررة، كحل بديل عن مولدات الديزل الضوضائية والمكلفة.',
      },
      {
        labelAr: 'تكاليف التركيب',
        detailAr:
          'تؤكد "شمسنا الأردن" أن متوسط أسعار التركيب القياسي للأنظمة السكنية (3–10 kWp) يستقر بين 0.43 و0.55 JOD/Wp (ويرتفع إلى 0.56–0.65 JOD/Wp للأنظمة الصغيرة أقل من 3 kWp)، وأن أي عرض سعر يقل عن 0.39 JOD/Wp للمشاريع السكنية يجب أن يخضع لمراجعة هندسية دقيقة لاحتمال الاستغناء عن عناصر حماية إلزامية أو استخدام هياكل وألواح غير مطابقة للمواصفات.',
      },
    ],
    jordanImpactTitleAr: 'رؤية هندسية: كيف يؤثر هذا على مشاريعنا في الأردن؟',
    jordanImpactAr:
      'تقلص الفجوة السعرية بين N-Type وPERC يلغي أي مبرر تقني لشراء أجيال أقدم، بينما يفرض انتشار الأنظمة الهجينة الانتباه لمواصفات البطاريات (LiFePO4 بضمان 6000 دورة) ومقاطع الكابلات وقواطع DC لتفادي مخاطر السخونة أو رفض الفحص الفني.',
    recommendationAr:
      'لا تجعل السعر الأقل المعيار الوحيد للاختيار: قارن بنود الحماية (DC/AC SPD، قاطع DC معتمد، سماكة الهيكل المجلفن/الألمنيوم) وتوافق العاكس مع بطاريات LFP عبر مراجعة هندسية مستقلة لعرض السعر قبل التوقيع.',
    internalLinks: [
      {
        to: '/quote',
        labelAr: 'اطلب مراجعة هندسية مستقلة لعرض السعر قبل التوقيع',
      },
      {
        to: '/battery-calculator',
        labelAr: 'حاسبة بطاريات الليثيوم (LiFePO4) والأنظمة الهجينة',
      },
    ],
  },
];
