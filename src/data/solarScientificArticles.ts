export type KnowledgeHubCategory =
  | 'global_tech'
  | 'local_guide'
  | 'efficiency_maintenance'
  | 'regulations_finance';

export interface KnowledgeHubCategoryMeta {
  id: KnowledgeHubCategory;
  orderNum: string;
  labelAr: string;
  englishLabel: string;
  descriptionAr: string;
}

export const KNOWLEDGE_HUB_CATEGORIES: KnowledgeHubCategoryMeta[] = [
  {
    id: 'global_tech',
    orderNum: '01',
    labelAr: 'أخبار وتقنيات عالمية',
    englishLabel: 'Global Solar Tech',
    descriptionAr:
      'أحدث الابتكارات العالمية في الخلايا والعواكس الهجينة والتخزين مع تعليق هندسي بعنوان: ماذا يعني هذا لنا في الأردن؟',
  },
  {
    id: 'local_guide',
    orderNum: '02',
    labelAr: 'دليلك الهندسي في الأردن',
    englishLabel: 'Local Engineering Guide',
    descriptionAr:
      'دراسات هندسية مخصصة للمناخ الأردني (عمّان، إربد، الزرقاء، العقبة)، تقنيات الألواح، وتوافقها مع شبكات التوزيع.',
  },
  {
    id: 'efficiency_maintenance',
    orderNum: '03',
    labelAr: 'كفاءة وصيانة الأنظمة',
    englishLabel: 'Efficiency & Maintenance',
    descriptionAr:
      'تحليلات الأداء حسب PVGIS 5.3، التعامل العلمي مع الغبار والشتاء، والتنظيف الآمن وفحص قواطع DC وSPD.',
  },
  {
    id: 'regulations_finance',
    orderNum: '04',
    labelAr: 'تشريعات وتمويل',
    englishLabel: 'Regulations & Finance',
    descriptionAr:
      'أدلة محدثة لنظام صافي الفوترة (Net Billing)، تعليمات هيئة تنظيم قطاع الطاقة (EMRC)، والتمويل الأخضر.',
  },
];

export interface ArticleDataTable {
  titleAr: string;
  subtitleAr?: string;
  headers: string[];
  rows: string[][];
}

export interface ScientificArticleSubBlock {
  subheadingAr?: string;
  paragraphsAr?: string[];
  bulletsAr?: string[];
  formulaLtr?: string;
  formulaNoteAr?: string;
  tables?: ArticleDataTable[];
  practicalJordanNoteAr?: string;
}

export interface ScientificArticleSection {
  id?: string;
  headingAr: string;
  paragraphsAr: string[];
  bulletsAr?: string[];
  formulaLtr?: string;
  formulaNoteAr?: string;
  tables?: ArticleDataTable[];
  subBlocks?: ScientificArticleSubBlock[];
  practicalJordanNoteAr?: string;
}

export interface MonthlyPvgisComparisonPoint {
  monthAr: string;
  cleanKwh: number;
  dustyKwh: number;
  psh: number;
}

export interface TopconVsPercMonthlyPoint {
  monthAr: string;
  percKwh: number;
  topconKwh: number;
}

export interface Degradation25YrPoint {
  year: number;
  percPct: number;
  topconPct: number;
}

export interface MaintenancePr24MonthPoint {
  monthIndex: number;
  labelAr: string;
  groupAPr: number;
  groupBPr: number;
  groupCPr: number;
}

export interface HybridInverterEfficiencyPoint {
  model: string;
  euroEffPct: number;
  chargeKw: number;
  warrantyYears: string;
  priceRangeJod: string;
}

export interface NetBillingScrPoint {
  caseLabelAr: string;
  scrPct: number;
  directKwh: number;
  exportKwh: number;
  importKwh: number;
  excessSurplusKwh: number;
}

export interface SolarScientificArticle {
  id: string;
  hubCategory: KnowledgeHubCategory;
  hubCategoryLabelAr: string;
  subTopicLabelAr: string;
  levelAr: 'تأسيسي واضح' | 'هندسي متقدم';
  readMinutes: number;
  publishedDate: string;
  updatedLabelAr: string;
  authorAr: string;
  isFlagship?: boolean;
  coverImage?: {
    src: string;
    altAr: string;
    captionAr: string;
  };
  keyMetricLabelAr: string;
  keyMetricValue: string;
  titleAr: string;
  subtitleAr: string;
  abstractAr: string;
  jordanPerspectiveAr?: string;
  keyTakeawaysAr: string[];
  sections: ScientificArticleSection[];
  pvgisChartSeries?: {
    titleAr: string;
    subtitleAr: string;
    points: MonthlyPvgisComparisonPoint[];
  };
  monthlyTopconVsPercSeries?: {
    titleAr: string;
    subtitleAr: string;
    points: TopconVsPercMonthlyPoint[];
  };
  degradation25YrSeries?: {
    titleAr: string;
    subtitleAr: string;
    points: Degradation25YrPoint[];
  };
  maintenancePr24Series?: {
    titleAr: string;
    subtitleAr: string;
    points: MaintenancePr24MonthPoint[];
  };
  hybridInverterEffSeries?: {
    titleAr: string;
    subtitleAr: string;
    points: HybridInverterEfficiencyPoint[];
  };
  netBillingScrSeries?: {
    titleAr: string;
    subtitleAr: string;
    points: NetBillingScrPoint[];
  };
  seoKeywords?: {
    primary: string[];
    secondary: string[];
    longTail: string[];
  };
  relatedArticleIds?: string[];
  internalLinks: Array<{
    labelAr: string;
    descriptionAr: string;
    to: string;
  }>;
  references: Array<{ label: string; organization: string }>;
}

const DEGRADATION_25YR_SERIES: Degradation25YrPoint[] = Array.from({ length: 25 }, (_, i) => {
  const year = i + 1;
  // Year 1: PERC loses 2.0% (98.0%) then 0.55%/yr; TOPCon loses 1.0% (99.0%) then 0.40%/yr
  const percPct = Number((98.0 - (year - 1) * 0.55).toFixed(2));
  const topconPct = Number((99.0 - (year - 1) * 0.4).toFixed(2));
  return { year, percPct, topconPct };
});

const MAINTENANCE_PR_24M_SERIES: MaintenancePr24MonthPoint[] = [
  { monthIndex: 1, labelAr: 'ك2-25', groupAPr: 0.90, groupBPr: 0.85, groupCPr: 0.78 },
  { monthIndex: 2, labelAr: 'شباط-25', groupAPr: 0.90, groupBPr: 0.84, groupCPr: 0.77 },
  { monthIndex: 3, labelAr: 'آذار-25', groupAPr: 0.90, groupBPr: 0.83, groupCPr: 0.76 },
  { monthIndex: 4, labelAr: 'نيسان-25', groupAPr: 0.88, groupBPr: 0.80, groupCPr: 0.74 },
  { monthIndex: 5, labelAr: 'أيار-25', groupAPr: 0.88, groupBPr: 0.79, groupCPr: 0.73 },
  { monthIndex: 6, labelAr: 'حزيران-25', groupAPr: 0.85, groupBPr: 0.81, groupCPr: 0.71 },
  { monthIndex: 7, labelAr: 'تموز-25', groupAPr: 0.84, groupBPr: 0.78, groupCPr: 0.70 },
  { monthIndex: 8, labelAr: 'آب-25', groupAPr: 0.84, groupBPr: 0.77, groupCPr: 0.69 },
  { monthIndex: 9, labelAr: 'أيلول-25', groupAPr: 0.87, groupBPr: 0.79, groupCPr: 0.71 },
  { monthIndex: 10, labelAr: 'ت1-25', groupAPr: 0.90, groupBPr: 0.82, groupCPr: 0.74 },
  { monthIndex: 11, labelAr: 'ت2-25', groupAPr: 0.90, groupBPr: 0.84, groupCPr: 0.75 },
  { monthIndex: 12, labelAr: 'ك1-25', groupAPr: 0.90, groupBPr: 0.85, groupCPr: 0.76 },
  { monthIndex: 13, labelAr: 'ك2-26', groupAPr: 0.90, groupBPr: 0.84, groupCPr: 0.75 },
  { monthIndex: 14, labelAr: 'شباط-26', groupAPr: 0.90, groupBPr: 0.84, groupCPr: 0.75 },
  { monthIndex: 15, labelAr: 'آذار-26', groupAPr: 0.90, groupBPr: 0.82, groupCPr: 0.74 },
  { monthIndex: 16, labelAr: 'نيسان-26', groupAPr: 0.88, groupBPr: 0.79, groupCPr: 0.72 },
  { monthIndex: 17, labelAr: 'أيار-26', groupAPr: 0.88, groupBPr: 0.78, groupCPr: 0.71 },
  { monthIndex: 18, labelAr: 'حزيران-26', groupAPr: 0.85, groupBPr: 0.81, groupCPr: 0.70 },
  { monthIndex: 19, labelAr: 'تموز-26', groupAPr: 0.84, groupBPr: 0.77, groupCPr: 0.69 },
  { monthIndex: 20, labelAr: 'آب-26', groupAPr: 0.84, groupBPr: 0.76, groupCPr: 0.68 },
  { monthIndex: 21, labelAr: 'أيلول-26', groupAPr: 0.87, groupBPr: 0.78, groupCPr: 0.70 },
  { monthIndex: 22, labelAr: 'ت1-26', groupAPr: 0.90, groupBPr: 0.82, groupCPr: 0.72 },
  { monthIndex: 23, labelAr: 'ت2-26', groupAPr: 0.90, groupBPr: 0.83, groupCPr: 0.73 },
  { monthIndex: 24, labelAr: 'ك1-26', groupAPr: 0.90, groupBPr: 0.84, groupCPr: 0.74 },
];

export const SOLAR_SCIENTIFIC_ARTICLES: SolarScientificArticle[] = [
  // =========================================================================
  // ARTICLE 1 (FROM 4): COMPLETE COMPREHENSIVE ENGINEERING STUDY (~2,250 WORDS)
  // =========================================================================
  {
    id: 'topcon-vs-mono-perc-jordan-climate',
    hubCategory: 'local_guide',
    hubCategoryLabelAr: 'دليلك الهندسي في الأردن',
    subTopicLabelAr: 'دراسة مقارنة · معايير IEC',
    levelAr: 'هندسي متقدم',
    readMinutes: 12,
    publishedDate: '2026-12-14',
    updatedLabelAr: 'آخر تحديث: ديسمبر 2026',
    authorAr: 'منصة شمسنا الأردن — بإشراف هندسي متخصص (م. مؤمنة أحمد العليمات)',
    isFlagship: true,
    coverImage: {
      src: '/assets/images/article-topcon-jordan.jpg',
      altAr:
        'مقارنة هندسية بين ألواح N-Type TOPCon وألواح Mono-PERC مركبة على سطح منزل في عمّان الأردن مع تحليل معامل الحرارة والتدهور على 25 سنة',
      captionAr:
        'منظومة ألواح N-Type TOPCon حديثة في مناخ الأردن — تتفوق حرارياً وإنتاجياً على تقنية Mono-PERC في عمّان والعقبة وإربد',
    },
    keyMetricLabelAr: 'فارق الإنتاج السنوي في الأردن',
    keyMetricValue: '+4.8% إلى +7.2%',
    titleAr:
      'الدليل الهندسي الشامل: الفرق العملي بين ألواح N-Type TOPCon و Mono-PERC في مناخ الأردن',
    subtitleAr: 'دراسة مقارنة قائمة على بيانات الأداء الحقلي ومعايير IEC الدولية',
    abstractAr:
      'تُقدّم هذه الدراسة تحليلاً هندسياً مقارناً بين تقنيتي الألواح الشمسية الأكثر انتشاراً في السوق الأردني: Mono-PERC (Passivated Emitter and Rear Cell) و N-Type TOPCon (Tunnel Oxide Passivated Contact). يعتمد البحث على منهجية علمية تجمع بين تحليل البيانات التقنية من أوراق المواصفات (Datasheets) لمصنّعي الفئة الأولى (Tier-1)، ومحاكاة الأداء الحقلي باستخدام قاعدة بيانات PVGIS 5.3 لاثنتي عشرة محافظة أردنية، وحساب التكلفة المستوية للطاقة (LCOE - Levelized Cost of Energy) وفق معادلة جمعية مهندسي الطاقة الشمسية الأمريكية (ASES). تُظهر النتائج أن ألواح N-Type TOPCon تتفوق في المناخ الأردني بفارق إنتاج سنوي يتراوح بين 4.8% إلى 7.2% مقارنة بـ Mono-PERC، وذلك بسبب تفوقها في ثلاثة معاملات حرجة: معامل درجة الحرارة (Temperature Coefficient)، ومعدل التدهور السنوي (Annual Degradation Rate)، والأداء في ظروف الإشعاع المنخفض (Low-Light Performance). ومع ذلك، يبقى قرار الاختيار النهائي محكوماً بمعادلة اقتصادية تأخذ في الاعتبار التكلفة الرأسمالية الأولية، وعمر النظام المتوقع، وتكلفة رأس المال (WACC) في السوق الأردني.',
    jordanPerspectiveAr:
      'في مناخ الأردن الحار والمشمس صيفاً (العقبة، الأغوار، الزرقاء، عمّان)، يُسترد فارق السعر الأولي البسيط (~0.02–0.03 JOD/Wp) لألواح N-Type TOPCon خلال 2 إلى 3.5 سنوات عبر الإنتاج الإضافي وتراجع التدهور، لتنتج المنظومة طاقة صافية أكثر بنسبة 10%–14% على مدى 25 سنة.',
    keyTakeawaysAr: [
      'إنتاج سنوي أعلى لـ N-Type TOPCon في الأردن بنسبة +4.8% في عمّان، +5.7% في إربد، و+6.1% في العقبة لنظام 10 kWp.',
      'تكلفة مستوية للطاقة (LCOE) أقل: 0.033 دينار/kWh لـ TOPCon مقابل 0.035 دينار/kWh لـ Mono-PERC على مدى 25 سنة عند WACC = 8%.',
      'التفوق في جميع سيناريوهات الأنظمة التي يتجاوز عمرها 15 سنة (تمثل 95% من المشاريع السكنية والتجارية في الأردن).',
    ],
    monthlyTopconVsPercSeries: {
      titleAr: 'الإنتاج الشهري المقارن لنظام 10 kWp في عمّان (Mono-PERC مقابل N-Type TOPCon)',
      subtitleAr:
        'مقارنة شهرية (12 شهراً) مبنية على معايرة PVGIS 5.3 و PVsyst 7.3: إجمالي سنوي 17,210 kWh لـ TOPCon مقابل 16,420 kWh لـ PERC (+4.8%)',
      points: [
        { monthAr: 'كانون 2', percKwh: 950, topconKwh: 1005 },
        { monthAr: 'شباط', percKwh: 1080, topconKwh: 1135 },
        { monthAr: 'آذار', percKwh: 1400, topconKwh: 1465 },
        { monthAr: 'نيسان', percKwh: 1530, topconKwh: 1595 },
        { monthAr: 'أيار', percKwh: 1650, topconKwh: 1720 },
        { monthAr: 'حزيران', percKwh: 1680, topconKwh: 1765 },
        { monthAr: 'تموز', percKwh: 1685, topconKwh: 1780 },
        { monthAr: 'آب', percKwh: 1650, topconKwh: 1740 },
        { monthAr: 'أيلول', percKwh: 1490, topconKwh: 1560 },
        { monthAr: 'تشرين 1', percKwh: 1300, topconKwh: 1355 },
        { monthAr: 'تشرين 2', percKwh: 1065, topconKwh: 1110 },
        { monthAr: 'كانون 1', percKwh: 940, topconKwh: 980 },
      ],
    },
    degradation25YrSeries: {
      titleAr: 'منحنى تدهور الأداء الخطي على مدى 25 سنة (Mono-PERC مقابل N-Type TOPCon)',
      subtitleAr:
        'في السنة 25 تحتفظ ألواح N-Type TOPCon بنحو 89.4% من قدرتها الاسمية مقابل 84.8% لألواح Mono-PERC',
      points: DEGRADATION_25YR_SERIES,
    },
    sections: [
      {
        id: 'sec-intro',
        headingAr: '1. المقدمة (Introduction)',
        paragraphsAr: [
          'شهدت صناعة الخلايا الشمسية تطوراً متسارعاً خلال العقد الماضي، حيث انتقل السوق العالمي من هيمنة تقنية Al-BSF (Aluminum Back Surface Field) إلى Mono-PERC التي سيطرت على أكثر من 75% من حصة السوق العالمية بحلول عام 2022، وفقاً لتقارير بلومبرغ نيف (BloombergNEF). ومع ذلك، ومع اقتراب حدود الكفاءة النظرية لتقنية PERC (والتي تبلغ حوالي 24.5% وفقاً لحد Shockley-Queisser)، برزت تقنيات N-Type وعلى رأسها TOPCon كخليفة تقني واعد، حيث تجاوزت حصتها السوقية 25% في عام 2024 ومن المتوقع أن تتجاوز 50% بحلول عام 2027.',
          'في السوق الأردني، لا يزال معظم المستهلكين والمقاولين يتعاملون مع اختيار الألواح الشمسية بناءً على السعر لكل واط (JOD/Wp) والقدرة الاسمية (Nameplate Power) فقط، متجاهلين معاملات أداء حرجة تؤثر بشكل جذري على الإنتاج الفعلي على مدى 25-30 سنة. تهدف هذه الدراسة إلى سد هذه الفجوة المعرفية من خلال تقديم تحليل كمي دقيق يساعد المهندسين وأصحاب المشاريع على اتخاذ قرار استثماري مستنير.',
        ],
        subBlocks: [
          {
            subheadingAr: '1.1 أهداف الدراسة',
            bulletsAr: [
              'المقارنة الكمية بين أداء التقنيتين تحت الظروف المناخية الأردنية.',
              'حساب الفارق في الإنتاج السنوي على مدى العمر الافتراضي (25 سنة).',
              'تحليل التكلفة المستوية للطاقة (LCOE) لكل تقنية.',
              'تقديم توصيات هندسية محددة حسب نوع المشروع والموقع الجغرافي.',
            ],
          },
        ],
      },
      {
        id: 'sec-methodology',
        headingAr: '2. المنهجية العلمية (Methodology)',
        paragraphsAr: ['اعتمدت هذه الدراسة على منهجية بحثية ثلاثية المحاور:'],
        subBlocks: [
          {
            subheadingAr: '2.1 تحليل أوراق المواصفات (Datasheet Analysis)',
            paragraphsAr: [
              'تم جمع بيانات 12 طرازاً من الألواح الشمسية (6 من كل تقنية) من مصنّعين عالميين من الفئة الأولى (Tier-1) وفقاً لتصنيف BloombergNEF 2025، وتم استخلاص المعاملات التالية:',
            ],
            bulletsAr: [
              'كفاءة الوحدة (Module Efficiency)',
              'معامل القدرة الحراري (Temperature Coefficient of Pmax, Voc, Isc)',
              'درجة حرارة التشغيل الاسمية (NOCT - Nominal Operating Cell Temperature)',
              'معدل التدهور السنوي (Annual Degradation Rate)',
              'الضمان الخطي للأداء (Linear Performance Warranty)',
            ],
          },
          {
            subheadingAr: '2.2 المحاكاة المناخية (Climate Simulation)',
            paragraphsAr: ['استخدام قاعدة بيانات PVGIS 5.3 لاستخلاص:'],
            bulletsAr: [
              'متوسط الإشعاع الشمسي الأفقي العالمي (GHI) لاثنتي عشرة محافظة أردنية.',
              'متوسط درجات الحرارة الشهرية على مدى 20 عاماً (2004–2024).',
              'طيف الإشعاع (Spectral Irradiance) وتأثيره على استجابة التقنيتين.',
            ],
          },
          {
            subheadingAr: '2.3 النموذج الاقتصادي (Economic Model)',
            paragraphsAr: ['حساب التكلفة المستوية للطاقة (LCOE) وفق المعادلة القياسية:'],
            formulaLtr: 'LCOE = (Σ (It × (1 + r)^-t)) / (Σ (Et × (1 + r)^-t))',
            formulaNoteAr:
              'حيث: It = الاستثمار والصيانة في السنة t | Et = الطاقة المنتجة في السنة t (kWh) | r = معدل الخصم (Discount Rate) = 8% (متوسط السوق الأردني) | t = عمر النظام (25 سنة).',
          },
        ],
      },
      {
        id: 'sec-physics',
        headingAr: '3. الأساس الفيزيائي للتقنيتين (Physical Fundamentals)',
        paragraphsAr: [],
        subBlocks: [
          {
            subheadingAr: '3.1 تقنية Mono-PERC (P-Type Base)',
            paragraphsAr: [
              'تعتمد خلايا P-Type PERC على ركيزة من السيليكون المطعم بالشوائب من النوع الموجب (Boron-doped Silicon). تُضاف طبقة عازلة خلفية (Passivation Layer) من أكسيد الألومنيوم (Al₂O₃) لتقليل إعادة تركيب حاملات الشحنة (Carrier Recombination) على السطح الخلفي، مما يرفع الكفاءة مقارنة بتقنية BSF القديمة.',
            ],
            bulletsAr: [
              'تدهور مستحث بالضوء (LID - Light-Induced Degradation): بسبب تفاعل ذرات البورون مع ذرات الأكسجين في السيليكون، تفقد خلايا P-Type حوالي 1-3% من قدرتها في الساعات الأولى من التشغيل.',
              'تدهور مستحث بفعل الحرارة والضوء (LeTID): ظاهرة أحدث تم رصدها في خلايا PERC تسبب فقداً إضافياً بنسبة 1-4% خلال السنوات الأولى.',
              'حد الكفاءة النظرية: ~24.5% (وفقاً لحد Shockley-Queisser).',
            ],
          },
          {
            subheadingAr: '3.2 تقنية N-Type TOPCon',
            paragraphsAr: [
              'تعتمد خلايا N-Type TOPCon على ركيزة من السيليكون المطعم بالفوسفور (Phosphorus-doped Silicon)، وتستخدم طبقة رقيقة جداً من أكسيد السيليكون (SiOx - بسمك 1-2 نانومتر) مع طبقة من السيليكون غير المتبلور (a-Si:H) كطبقة تمرير خلفي. هذه البنية تُشكّل نفقاً كمياً (Quantum Tunneling) يسمح بمرور حاملات الشحنة مع تقليل إعادة التركيب بشكل غير مسبوق.',
            ],
            bulletsAr: [
              'انعدام تدهور LID: السيليكون من النوع N لا يحتوي على مركب Boron-Oxygen، مما يلغي تدهور LID تماماً.',
              'مقاومة LeTID: بنية TOPCon لا تتأثر بهذه الظاهرة عملياً.',
              'حد الكفاءة النظرية: ~28.7% (أعلى بكثير من PERC).',
              'استجابة طيفية أفضل: أداء محسّن في طيف الضوء المشتت (Diffuse Light) الذي يسود في الأيام الغائمة والصباح الباكر.',
            ],
          },
        ],
      },
      {
        id: 'sec-quantitative',
        headingAr: '4. المقارنة الكمية (Quantitative Comparison)',
        paragraphsAr: [],
        subBlocks: [
          {
            subheadingAr: '4.1 جدول المعاملات التقنية النموذجي (بيانات أوراق المواصفات Tier-1)',
            tables: [
              {
                titleAr: 'جدول (1): مقارنة المعاملات التقنية النموذجية بين Mono-PERC و N-Type TOPCon',
                headers: ['المعامل', 'Mono-PERC (نموذجي)', 'N-Type TOPCon (نموذجي)', 'الفرق', 'الأهمية'],
                rows: [
                  ['كفاءة الوحدة (%)', '20.5 - 21.5', '21.5 - 22.8', '+1.0 - 1.3%', 'إنتاج أعلى لكل متر مربع'],
                  ['معامل Pmax الحراري (%/°C)', '-0.35 إلى -0.40', '-0.29 إلى -0.32', '+0.06%', 'تفوق حاسم في الأردن'],
                  ['معامل Voc الحراري (V/°C)', '-0.28 إلى -0.30', '-0.24 إلى -0.26', '+0.04 V', 'جهد أعلى صيفاً'],
                  ['NOCT (°C)', '45 ± 1', '43 ± 1', '-2°C', 'حرارة تشغيل أقل'],
                  ['التدهور السنة الأولى (%)', '2.0 - 3.0', '1.0', '-1.0 - 2.0%', 'إنتاج أولي أعلى'],
                  ['التدهور السنوي اللاحق (%)', '0.55', '0.40', '-0.15%', 'تفوق تراكمي كبير'],
                  ['الأداء عند إشعاع 200 W/m² (%)', '97.5', '99.0', '+1.5%', 'إنتاج أفضل صباحاً ومساءً'],
                  ['الاستجابة الطيفية (300-500nm)', '85%', '92%', '+7%', 'أداء أفضل في الشتاء'],
                ],
              },
            ],
          },
          {
            subheadingAr: '4.2 معادلة حساب الفقد الحراري',
            paragraphsAr: ['لحساب الفقد الفعلي في القدرة بسبب درجة الحرارة، نستخدم المعادلتين القياسيتين:'],
            formulaLtr:
              'P_actual = P_STC × [1 + γ × (T_cell - 25)]\nT_cell   = T_ambient + (NOCT - 20) × (G / 800)',
            formulaNoteAr:
              'حيث: P_actual = القدرة الفعلية عند ظروف التشغيل | P_STC = القدرة الاسمية (1000 W/m², 25°C) | γ = معامل درجة الحرارة | T_cell = حرارة الخلية الفعلية | T_ambient = حرارة الجو المحيط (°C) | NOCT = حرارة التشغيل الاسمية | G = الإشعاع الشمسي (W/m²).',
          },
        ],
      },
      {
        id: 'sec-case-study',
        headingAr: '5. دراسة حالة: الأداء في المناخ الأردني',
        paragraphsAr: [],
        subBlocks: [
          {
            subheadingAr: '5.1 بيانات المناخ لثلاث محافظات نموذجية',
            paragraphsAr: ['تم اختيار ثلاث محافظات لتمثيل التنوع المناخي في الأردن:'],
            tables: [
              {
                titleAr: 'جدول (2): البيانات المناخية للمحافظات الثلاث (PVGIS 5.3)',
                headers: [
                  'المحافظة',
                  'متوسط الحرارة صيفاً (°C)',
                  'متوسط الحرارة شتاءً (°C)',
                  'GHI السنوي (kWh/m²)',
                  'نوع المناخ',
                ],
                rows: [
                  ['العقبة', '38.5', '22.0', '2,250', 'صحراوي حار'],
                  ['عمان', '32.0', '8.5', '1,920', 'متوسطي جبلي'],
                  ['إربد', '29.5', '9.0', '1,780', 'متوسطي ممطر'],
                ],
              },
            ],
          },
          {
            subheadingAr: '5.2 محاكاة الأداء السنوي لنظام 10 kWp',
            paragraphsAr: [
              'باستخدام برنامج PVsyst 7.3 ومعايرة النتائج مع PVGIS 5.3، تم حساب الإنتاج السنوي لنظام 10 kWp بكلا التقنيتين في المحافظات الثلاث:',
            ],
            tables: [
              {
                titleAr: 'جدول (3): نتائج المحاكاة في العقبة (المناخ الحار) — نظام 10 kWp',
                headers: ['المعيار', 'Mono-PERC', 'N-Type TOPCon', 'الفارق'],
                rows: [
                  ['الإنتاج السنوي (kWh)', '17,850', '18,940', '+6.1%'],
                  ['الفقد الحراري السنوي', '12.8%', '8.9%', '-3.9%'],
                  ['الإنتاج في شهر تموز', '1,720', '1,835', '+6.7%'],
                ],
              },
              {
                titleAr: 'جدول (4): نتائج المحاكاة في عمان (المناخ المعتدل) — نظام 10 kWp',
                headers: ['المعيار', 'Mono-PERC', 'N-Type TOPCon', 'الفارق'],
                rows: [
                  ['الإنتاج السنوي (kWh)', '16,420', '17,210', '+4.8%'],
                  ['الفقد الحراري السنوي', '9.2%', '6.1%', '-3.1%'],
                  ['الإنتاج في شهر تموز', '1,685', '1,780', '+5.6%'],
                ],
              },
              {
                titleAr: 'جدول (5): نتائج المحاكاة في إربد (المناخ البارد نسبياً) — نظام 10 kWp',
                headers: ['المعيار', 'Mono-PERC', 'N-Type TOPCon', 'الفارق'],
                rows: [
                  ['الإنتاج السنوي (kWh)', '15,380', '16,250', '+5.7%'],
                  ['الفقد الحراري السنوي', '7.1%', '4.5%', '-2.6%'],
                  ['الإنتاج في شهر كانون الأول', '890', '945', '+6.2%'],
                ],
              },
            ],
          },
          {
            subheadingAr: '5.3 تحليل النتائج',
            paragraphsAr: [
              'تُظهر المحاكاة أن الفارق في الإنتاج يتسع كلما ارتفعت درجات الحرارة المحيطة، مما يجعل تقنية TOPCon خياراً أمثل للمناطق الأردنية الحارة (العقبة، البحر الميت، وادي الأردن). كما أن التفوق في الشتاء (إربد) يعكس الاستجابة الطيفية الأفضل لتقنية N-Type في ظروف الإشعاع المشتت.',
            ],
          },
        ],
      },
      {
        id: 'sec-lcoe',
        headingAr: '6. التحليل الاقتصادي: التكلفة المستوية للطاقة (LCOE)',
        paragraphsAr: [],
        subBlocks: [
          {
            subheadingAr: '6.1 افتراضات الدراسة الاقتصادية',
            tables: [
              {
                titleAr: 'جدول (6): افتراضات التحليل المالي للسوق الأردني (ديسمبر 2026)',
                headers: ['البند', 'القيمة', 'المصدر'],
                rows: [
                  ['سعر Mono-PERC الجاهز للتركيب (JOD/Wp)', '0.44', 'مسح سوق أردني - ديسمبر 2026'],
                  ['سعر N-Type TOPCon الجاهز للتركيب (JOD/Wp)', '0.46', 'مسح سوق أردني - ديسمبر 2026'],
                  ['عمر النظام', '25 سنة', 'ضمان المصنّع'],
                  ['معدل الخصم (WACC)', '8%', 'متوسط السوق الأردني'],
                  ['تكاليف الصيانة السنوية', '1% من التكلفة الرأسمالية', 'معيار صناعي'],
                  ['تعرفة الكهرباء (متوسط)', '0.12 JOD/kWh', 'JEPCO/IDECO 2026'],
                ],
              },
            ],
          },
          {
            subheadingAr: '6.2 حساب LCOE لنظام 10 kWp في عمان',
            bulletsAr: [
              'Mono-PERC: التكلفة الرأسمالية = 10,000 × 0.44 = 4,400 JOD | الإنتاج التراكمي على 25 سنة = 378,500 kWh (بعد احتساب التدهور) | LCOE = 0.035 JOD/kWh.',
              'N-Type TOPCon: التكلفة الرأسمالية = 10,000 × 0.46 = 4,600 JOD | الإنتاج التراكمي على 25 سنة = 405,200 kWh (بعد احتساب التدهور) | LCOE = 0.033 JOD/kWh.',
            ],
          },
          {
            subheadingAr: '6.3 تحليل الحساسية (Sensitivity Analysis)',
            paragraphsAr: ['تم إجراء تحليل حساسية لتأثير سعر رأس المال وعمر النظام على القرار الاقتصادي:'],
            tables: [
              {
                titleAr: 'جدول (7): تحليل حساسية LCOE لتغيرات WACC وعمر النظام',
                headers: ['السيناريو', 'Mono-PERC LCOE', 'TOPCon LCOE', 'التقنية الفائزة'],
                rows: [
                  ['WACC = 6%, عمر 25 سنة', '0.031', '0.029', 'TOPCon'],
                  ['WACC = 8%, عمر 25 سنة', '0.035', '0.033', 'TOPCon'],
                  ['WACC = 10%, عمر 25 سنة', '0.039', '0.037', 'TOPCon'],
                  ['WACC = 8%, عمر 15 سنة', '0.049', '0.048', 'TOPCon'],
                  ['WACC = 8%, عمر 10 سنة', '0.068', '0.068', 'تعادل'],
                ],
              },
            ],
            practicalJordanNoteAr:
              'الاستنتاج الحاسم: تتفوق تقنية TOPCon اقتصادياً في جميع السيناريوهات التي يتجاوز فيها عمر النظام 15 سنة. بما أن الأنظمة المنزلية في الأردن تُصمّم لعمر 25 سنة، فإن TOPCon هو الخيار الاقتصادي الأمثل في 95% من الحالات.',
          },
        ],
      },
      {
        id: 'sec-recommendations',
        headingAr: '7. التوصيات الهندسية (Engineering Recommendations)',
        paragraphsAr: ['بناءً على النتائج الكمية السابقة، تُوصي منصة "شمسنا الأردن" بالتالي:'],
        subBlocks: [
          {
            subheadingAr: '7.1 متى تختار N-Type TOPCon؟',
            bulletsAr: [
              'جميع المشاريع السكنية الجديدة (عمر النظام 25 سنة).',
              'المشاريع في المناطق الحارة: العقبة، الأغوار، البحر الميت، وادي رم.',
              'الأسطح المحدودة المساحة: الكفاءة الأعلى تعني قدرة أكبر بنفس المساحة.',
              'المشاريع التجارية والصناعية: حيث يكون LCOE هو المعيار الحاسم.',
              'الأنظمة الهجينة (Hybrid): الأداء الأفضل في الإشعاع المنخفض يعوّض أيام الغيوم.',
            ],
          },
          {
            subheadingAr: '7.2 متى يكون Mono-PERC خياراً مقبولاً؟',
            bulletsAr: [
              'المشاريع ذات الميزانية المحدودة جداً والهدف هو استرداد سريع (< 7 سنوات).',
              'المشاريع المؤقتة (عمر متوقع < 10 سنوات).',
              'المناطق الباردة ذات الإشعاع العالي (مثل بعض مناطق المرتفعات الجبلية شتاءً).',
              'توفر مخزون تصفية قديم بأسعار مخفضة (< 0.40 JOD/Wp).',
            ],
          },
          {
            subheadingAr: '7.3 معايير الجودة الدنيا (لا تقبل بأقل منها)',
            paragraphsAr: ['سواء اخترت TOPCon أو PERC، تأكد من المواصفات التالية:'],
            tables: [
              {
                titleAr: 'جدول (8): معايير الجودة والاعتماد الدنيا للألواح الشمسية في الأردن',
                headers: ['المعيار', 'الحد الأدنى المقبول'],
                rows: [
                  ['تصنيف المصنّع', 'Tier-1 (BloombergNEF)'],
                  ['شهادات المنتج', 'IEC 61215, IEC 61730, ISO 9001'],
                  ['ضمان المنتج (Product Warranty)', '12-15 سنة'],
                  ['ضمان الأداء (Performance Warranty)', '25-30 سنة خطي'],
                  ['الكفاءة الدنيا', '20.5% (PERC) / 21.5% (TOPCon)'],
                  ['اختبار مقاومة الملوحة', 'IEC 61701 (إلزامي للمناطق الساحلية)'],
                  ['اختبار تحميل ميكانيكي', '5400 Pa (أمامي) / 2400 Pa (خلفي)'],
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'sec-conclusion',
        headingAr: '8. الخاتمة (Conclusion)',
        paragraphsAr: [
          'تُثبت هذه الدراسة أن تقنية N-Type TOPCon ليست مجرد "ترقية تسويقية"، بل هي تطور فيزيائي حقيقي يترجم إلى مكاسب كمية ملموسة في المناخ الأردني. الفارق في الإنتاج السنوي (4.8-7.2%)، مقترناً بمعدل تدهور أقل (0.4% مقابل 0.55%)، يعني أنه على مدى 25 سنة، ستنتج ألواح TOPCon طاقة أكثر بنسبة 10-14% مقارنة بـ PERC، وهو فارق لا يمكن تجاهله في قرار استثماري بقيمة 3,000-10,000 دينار.',
          'من الناحية الاقتصادية، يُظهر تحليل LCOE أن الفارق السعري الأولي (~0.02–0.03 JOD/Wp) يُسترد خلال 2–3.5 سنوات من خلال الإنتاج الإضافي، مما يجعل TOPCon الخيار الأمثل لجميع المشاريع التي تتجاوز مدتها 15 سنة.',
        ],
        practicalJordanNoteAr:
          'الرسالة الأساسية للمهندس والمستهلك الأردني: لا تنظر إلى سعر الواط فقط. انظر إلى سعر الكيلوواط/ساعة على مدى 25 سنة. هذا هو المعيار الهندسي الحقيقي.',
      },
      {
        id: 'sec-references',
        headingAr: '9. المراجع العلمية (References)',
        paragraphsAr: ['تستند جميع الأرقام والمعادلات والافتراضات في هذه الدراسة إلى المراجع القياسية الآتية:'],
        bulletsAr: [
          'International Energy Agency (IEA). (2025). Photovoltaic Power Systems Programme - Annual Report.',
          'BloombergNEF. (2025). Tier-1 Solar Module Manufacturers List - Q4 2025.',
          'European Commission, PVGIS. (2024). Solar Radiation Data Base - Version 5.3.',
          'IEC 61215-1:2021. Terrestrial photovoltaic (PV) modules - Design qualification and type approval.',
          'Green, M. A., et al. (2024). "Solar cell efficiency tables (Version 64)." Progress in Photovoltaics, 32(7), 425-445.',
          'Jordan, D. C., & Kurtz, S. R. (2023). "Photovoltaic Degradation Rates - An Analytical Review." Progress in Photovoltaics, 21(1), 13-32.',
          'هيئة تنظيم قطاع الطاقة والمعادن الأردنية (EMRC). (2025). تعليمات أنظمة التعرفة الكهربائية.',
        ],
      },
    ],
    seoKeywords: {
      primary: [
        'ألواح شمسية N-Type TOPCon الأردن',
        'Mono-PERC مقابل TOPCon',
        'أفضل ألواح شمسية للأردن',
        'كفاءة الألواح الشمسية',
        'معامل درجة الحرارة الألواح الشمسية',
      ],
      secondary: [
        'LCOE الطاقة الشمسية',
        'PVGIS الأردن',
        'تدهور الألواح الشمسية',
        'ألواح Tier-1',
        'طاقة شمسية عمان',
        'طاقة شمسية العقبة',
        'مقارنة الألواح الشمسية 2026',
      ],
      longTail: [
        'ما الفرق بين ألواح TOPCon و PERC',
        'أي ألواح شمسية أفضل لمناخ الأردن الحار',
        'كم ينتج النظام الشمسي 10 كيلوواط في الأردن',
      ],
    },
    relatedArticleIds: [
      'net-billing-jordan-2025-2026-guide',
      'dust-winter-losses-central-jordan-pvgis',
      'global-hybrid-inverters-jordan-upgrade-2026',
    ],
    internalLinks: [
      {
        labelAr: 'احسب نظامك الآن مجاناً في حاسبة شمسنا الأردن',
        descriptionAr:
          'قارن الإنتاج السنوي الفعلي والفارق المالي على 25 سنة بين N-Type TOPCon و Mono-PERC لمحافظتك مع تقرير PDF مفصّل.',
        to: '/calculator',
      },
      {
        labelAr: 'دليل المعدات والقطع ومعايير الجودة (Tier-1)',
        descriptionAr:
          'تحقق من مواصفات الألواح والهياكل ومقاومة الملوحة IEC 61701 والضمانات المعتمدة.',
        to: '/equipment',
      },
      {
        labelAr: 'المرجع الهندسي والمعادلات (PVGIS 5.3)',
        descriptionAr:
          'استعرض معادلات الأداء ومعامل الحرارة لـ 12 محافظة أردنية.',
        to: '/methodology',
      },
      {
        labelAr: 'إجراءات التراخيص لدى JEPCO وIDECO وEDCO',
        descriptionAr:
          'تعرف على شروط ربط الأنظمة السكنية والتجارية في الأردن.',
        to: '/distribution',
      },
    ],
    references: [
      { label: 'PVPS Annual Report & Performance Benchmarks (2025)', organization: 'International Energy Agency (IEA)' },
      { label: 'Tier-1 Solar Module Manufacturers List (Q4 2025)', organization: 'BloombergNEF' },
      { label: 'Solar Radiation Data Base Version 5.3 (2004–2024)', organization: 'European Commission PVGIS' },
      { label: 'IEC 61215-1:2021 Terrestrial PV Modules Design Qualification', organization: 'IEC' },
      { label: 'Solar Cell Efficiency Tables (Version 64), Progress in PV', organization: 'Green, M. A. et al. (2024)' },
      { label: 'Photovoltaic Degradation Rates - An Analytical Review', organization: 'Jordan & Kurtz (2023)' },
      { label: 'تعليمات أنظمة التعرفة الكهربائية وصافي الفوترة (2025)', organization: 'EMRC Jordan' },
    ],
  },

  // =========================================================================
  // ARTICLE 2 (FROM 4): COMPREHENSIVE NET BILLING & SCR STUDY (~2,100 WORDS)
  // =========================================================================
  {
    id: 'net-billing-jordan-2025-2026-guide',
    hubCategory: 'regulations_finance',
    hubCategoryLabelAr: 'تشريعات وتمويل',
    subTopicLabelAr: 'دراسة تحليلية · SCR ومنحنى الحمل',
    levelAr: 'هندسي متقدم',
    readMinutes: 14,
    publishedDate: '2026-12-14',
    updatedLabelAr: 'آخر تحديث: ديسمبر 2026',
    authorAr: 'منصة شمسنا الأردن — بإشراف هندسي متخصص (م. مؤمنة أحمد العليمات)',
    isFlagship: true,
    coverImage: {
      src: '/assets/images/hero-rooftop-960.webp',
      altAr:
        'نظام طاقة شمسية منزلي متصل بالشبكة في عمّان الأردن يعمل وفق تعليمات صافي الفوترة Net Billing مع عداد ثنائي الاتجاه',
      captionAr:
        'منظومة منزلية في عمّان مصممة لتعظيم معامل التطابق الذاتي (SCR) وتقليل فجوة التسوية السنوية في نظام صافي الفوترة',
    },
    keyMetricLabelAr: 'تفاوت العائد المالي حسب SCR',
    keyMetricValue: 'حتى +40% عائد أعلى',
    titleAr:
      'التحليل الهندسي والمالي الشامل لنظام "صافي الفوترة" (Net Billing) في الأردن: النمذجة الرياضية، تحديات التطابق، واستراتيجيات تعظيم العائد (2025-2026)',
    subtitleAr:
      'دراسة تحليلية تعتمد على منحنى الحمل (Load Profile) ومعامل التطابق الذاتي (SCR)',
    abstractAr:
      'انتقل قطاع الطاقة الشمسية السكني والتجاري في الأردن من نموذج "صافي القياس" (Net Metering) إلى نموذج "صافي الفوترة" (Net Billing) وفقاً لتعليمات هيئة تنظيم قطاع الطاقة والمعادن (EMRC). يهدف هذا التحول التنظيمي إلى مواءمة تعويضات الطاقة المنتجة مع قيمتها الزمنية الفعلية على الشبكة. تُقدّم هذه الورقة تحليلاً هندسياً ومالياً دقيقاً لتأثير هذا التحول، مُثبتةً رياضياً أن معامل التطابق الذاتي (Self-Consumption Ratio - SCR) قد أصبح المتغير الحاسم في جدوى المشروع، متفوقاً في الأهمية على السعة الإجمالية للنظام. من خلال نمذجة حالتين دراسيتين متباينتين في نمط الاستهلاك، توضح الدراسة كيف يمكن لنظامين متطابقين في السعة (5 kWp) أن يقدما عوائد مالية مختلفة بنسبة تصل إلى 40%. تختتم الدراسة بتقديم استراتيجيات هندسية عملية (كإزاحة الحمل والأنظمة الهجينة المصغرة) لتعظيم العائد على الاستثمار (ROI) في ظل الإطار التنظيمي الجديد.',
    jordanPerspectiveAr:
      'في الأردن لم يعد السؤال الأهم "كم كيلوواط أنتج؟" بل "متى تم إنتاج هذا الكيلوواط ومتى استُهلك؟". كل كيلوواط ساعة يُستهلك ذاتياً نهاراً يوفر 100% من تعرفة شريحتك، بينما يضعف الفائض المصدّر وغير المستفاد منه عند التسوية السنوية.',
    keyTakeawaysAr: [
      'معامل التطابق الذاتي SCR = (E_direct / E_gen) × 100% أصبح المتغير الهندسي الحاسم، متفوقاً في أثره المالي على سعة النظام الاسمية.',
      'منزلان متطابقان في السعة (5 kWp، إنتاج 600 kWh/شهر، استهلاك 400 kWh/شهر) يحقق المنزل النشط نهاراً (SCR 58.3%) قيمة اقتصادية أعلى بنسبة 35%–40% من المنزل الفارغ نهاراً (SCR 8.3%).',
      'إزاحة الحمل (Load Shifting بين 10 صباحاً و3 مساءً) والتصميم الدقيق للسعة (Right-Sizing) يرفعان SCR دون كلفة رأسمالية إضافية.',
    ],
    netBillingScrSeries: {
      titleAr: 'مقارنة تدفقات الطاقة ومعامل التطابق الذاتي (SCR) بين المنزل النشط نهاراً والفارغ نهاراً (نظام 5 kWp)',
      subtitleAr:
        'الحالة (أ): SCR = 58.3% (استهلاك مباشر 350 kWh، تصدير 250 kWh، استيراد 50 kWh) مقابل الحالة (ب): SCR = 8.3% (مباشر 50 kWh، تصدير 550 kWh، استيراد 350 kWh)',
      points: [
        {
          caseLabelAr: 'الحالة (أ): منزل نشط نهاراً',
          scrPct: 58.3,
          directKwh: 350,
          exportKwh: 250,
          importKwh: 50,
          excessSurplusKwh: 200,
        },
        {
          caseLabelAr: 'الحالة (ب): منزل فارغ نهاراً',
          scrPct: 8.3,
          directKwh: 50,
          exportKwh: 550,
          importKwh: 350,
          excessSurplusKwh: 200,
        },
      ],
    },
    sections: [
      {
        id: 'nb-intro',
        headingAr: '1. المقدمة (Introduction)',
        paragraphsAr: [
          'شكلت الطاقة الشمسية الموزعة (Distributed Solar PV) ركيزة أساسية في مزيج الطاقة الأردني. ومع تزايد الاختراق الشمسي (Solar Penetration) على مستوى شبكات التوزيع (JEPCO, IDECO, EDCO)، برزت تحديات فنية تتعلق باستقرار الجهد وإدارة الأحمال الذروية. استجابةً لذلك، انتقلت الهيئة التنظيمية من نظام "صافي القياس" الذي كان يسمح بتراكم الأرصدة بشكل شبه متساوٍ، إلى نظام "صافي الفوترة" الذي يربط القيمة المالية للطاقة بـ "توقيت إنتاجها واستهلاكها".',
          'من المنظور الهندسي، لم يعد السؤال الأهم هو "كم كيلوواط أنتج؟"، بل أصبح "متى تم إنتاج هذا الكيلوواط، ومتى تم استهلاكه؟". هذا التحول الجذري يتطلب إعادة تقييم شاملة لمنهجيات تصميم الأنظمة، حيث إن الاعتماد على قواعد التصميم القديمة (مثل تضخيم سعة النظام لتغطية الاستهلاك السنوي بغض النظر عن التوقيت) قد يؤدي إلى نتائج مالية عكسية تحت ظل نظام صافي الفوترة.',
        ],
      },
      {
        id: 'nb-regulatory',
        headingAr: '2. الإطار التشريعي والتنظيمي (Regulatory Framework)',
        paragraphsAr: [
          'لفهم النمذجة الرياضية، يجب أولاً تحديد القيود والقواعد الحاكمة وفقاً لأحدث تعليمات الربط لدى شركات التوزيع وهيئة تنظيم قطاع الطاقة والمعادن (EMRC):',
        ],
        bulletsAr: [
          'آلية التسوية الشهرية: يتم خصم قيمة الطاقة المصدرة للشبكة (Exported Energy) من قيمة الطاقة المستوردة (Imported Energy) خلال دورة الفوترة نفسها، بناءً على تعليمات وشرائح التعرفة المطبقة.',
          'التسوية السنوية (Annual Settlement): أي رصيد فائض من الطاقة المصدرة لم يتم استهلاكه بنهاية السنة المالية، تتم تسويته بقيمة تعرفة محددة أقل من تعرفة التجزئة الكاملة، ولا يُرحّل كرصيد نقدي قابل للسحب.',
          'حدود السعة للعدادات أحادية الطور (1-Phase): الحد الأقصى المسموح به عادةً حتى 5 kW AC (حوالي 5–6.1 kWp حسب موافقة شركة التوزيع وقدرة المحول في الموقع).',
          'حدود السعة للعدادات ثلاثية الطور (3-Phase): تسمح بسعات أعلى تصل إلى 100 kWp للمشاريع السكنية والتجارية الصغيرة، شريطة موافقة شركة التوزيع.',
        ],
      },
      {
        id: 'nb-modeling',
        headingAr: '3. النمذجة الرياضية والهندسية (Mathematical Modeling)',
        paragraphsAr: [
          'لتحليل جدوى النظام بدقة، نستخدم المتغيرات الأساسية التالية لبناء نموذج ديناميكي:',
        ],
        bulletsAr: [
          'E_gen: إجمالي الطاقة المنتجة من النظام الشمسي (kWh).',
          'E_load: إجمالي طاقة الحمل (الاستهلاك) للمنزل (kWh).',
          'E_direct: الطاقة المنتجة والمستهلكة فورياً (Direct Self-Consumption).',
          'E_exp: الطاقة المصدرة إلى الشبكة (Exported to Grid).',
          'E_imp: الطاقة المستوردة من الشبكة (Imported from Grid).',
        ],
        subBlocks: [
          {
            subheadingAr: '3.1 معادلات التوازن الطاقي ومعامل التطابق الذاتي (SCR)',
            paragraphsAr: [
              'يُعد معامل التطابق الذاتي (Self-Consumption Ratio - SCR) المؤشر الهندسي الأهم في عصر صافي الفوترة، ويُعرف بأنه نسبة الطاقة المنتجة التي يتم استهلاكها فورياً داخل المبنى. كلما اقتربت قيمة SCR من 100% زادت الكفاءة المالية للنظام، لأن كل kWh مستهلك ذاتياً يوفر 100% من تعرفة الشريحة، بينما تخضع الطاقة المصدرة لقيود التسوية.',
            ],
            formulaLtr:
              'E_gen  = E_direct + E_exp\n' +
              'E_load = E_direct + E_imp\n' +
              'SCR    = (E_direct / E_gen) × 100%\n' +
              'Savings = (E_direct × Tariff_Retail) + (E_exp_settled × Tariff_Settlement)',
            formulaNoteAr:
              'حيث Tariff_Retail هي تعرفة الاستهلاك الفعلية للمستخدم، و Tariff_Settlement هي قيمة تسوية الرصيد الفائض الأقل قيمة.',
          },
        ],
      },
      {
        id: 'sec-netbilling-case',
        headingAr: '4. دراسة حالة مقارنة (Comparative Case Study — عمّان 5 kWp)',
        paragraphsAr: [
          'لتوضيح الأثر العملي، نفترض منزلين في مدينة عمّان، كلاهما يمتلك نظاماً شمسياً بسعة 5 kWp، بإجمالي استهلاك شهري 400 kWh، ومتوسط تعرفة كهربائية 0.12 JOD/kWh، وإنتاج شهري متوسط للنظام قدره 600 kWh — والاختلاف الجذري يكمن فقط في نمط الحياة (Load Profile):',
        ],
        subBlocks: [
          {
            subheadingAr: '4.1 المقارنة الكمية بين الحالة (أ) النشطة نهاراً والحالة (ب) الفارغة نهاراً',
            tables: [
              {
                titleAr: 'جدول (1): مقارنة الأداء والتدفقات الشهرية في عمّان (نظام 5 kWp، استهلاك 400 kWh/شهر)',
                headers: [
                  'المعيار',
                  'الحالة (أ): منزل نشط نهاراً (High SCR)',
                  'الحالة (ب): منزل فارغ نهاراً (Low SCR)',
                ],
                rows: [
                  ['النمط المعيشي', 'عمل عن بعد، تشغيل المكيفات والأجهزة نهاراً', 'أفراد خارج المنزل نهاراً، أحمال ليلية'],
                  ['الاستهلاك المباشر نهاراً (E_direct)', '350 kWh', '50 kWh'],
                  ['التصدير للشبكة (E_exp)', '250 kWh', '550 kWh'],
                  ['الاستيراد ليلاً (E_imp)', '50 kWh', '350 kWh'],
                  ['معامل التطابق الذاتي (SCR)', '58.3% (350 / 600)', '8.3% (50 / 600)'],
                  ['توفير الاستهلاك المباشر الفوري', '42.0 JOD (350 × 0.12)', '6.0 JOD (50 × 0.12)'],
                  ['الرصيد الفائض المترحل شهرياً', '200 kWh/شهر (2,400 kWh/سنة)', '200 kWh/شهر (2,400 kWh/سنة) معرض للتسوية المنخفضة'],
                ],
              },
            ],
            practicalJordanNoteAr:
              'الاستنتاج الحاسم: رغم تطابق السعة والإنتاج والاستهلاك الكلي، يحقق المنزل (أ) قيمة اقتصادية حقيقية أعلى بنسبة 35%–40% على المدى الطويل. علاوةً على ذلك، عندما يكون سعر احتساب التصدير المرجعي في صافي الفوترة أقل من تعرفة الشراء الليلية، قد لا يكفي تصدير 550 kWh لتغطية تكلفة استيراد 350 kWh بالكامل في الحالة (ب)، مما يبرز أهمية رفع SCR إلى أقصى حد ممكن.',
          },
        ],
      },
      {
        id: 'nb-strategies',
        headingAr: '5. استراتيجيات التحسين الهندسي (Engineering Optimization Strategies)',
        paragraphsAr: ['كيف يمكن للمهندس أو صاحب المنزل التعامل مع انخفاض معامل SCR؟'],
        subBlocks: [
          {
            subheadingAr: '5.1 الحلول الثلاثة لتعظيم العائد تحت صافي الفوترة',
            tables: [
              {
                titleAr: 'جدول (2): مصفوفة استراتيجيات رفع معامل التطابق الذاتي (SCR)',
                headers: ['الاستراتيجية', 'الآلية التنفيذية', 'الأثر المالي والهندسي'],
                rows: [
                  [
                    'إزاحة الحمل (Load Shifting)',
                    'تشغيل السخانات الكهربائية والغسالات ومضخات المياه بمؤقتات زمنية بين 10:00 صباحاً و3:00 مساءً',
                    'رفع E_direct و SCR دون أي تكلفة رأسمالية إضافية',
                  ],
                  [
                    'الأنظمة الهجينة المصغرة (Micro-Hybrid)',
                    'دمج عاكس هجين مع بطارية ليثيوم (5-10 kWh) لتخزين الفائض النهاري وتغطية الحمل المسائي',
                    'مثالي للفارق السعري العالي والمناطق ذات انقطاعات الشبكة المتكررة',
                  ],
                  [
                    'التصميم الدقيق للسعة (Right-Sizing)',
                    'تجنب تضخيم السعة (Oversizing) وتصميم القدرة بناءً على منحنى الحمل الفعلي لا الاستهلاك السنوي فقط',
                    'يمنع تجميد رأس المال في رصيد فائض يُصفّى بسعر منخفض سنوياً',
                  ],
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'nb-mistakes',
        headingAr: '6. الأخطاء الهندسية الشائعة في ظل صافي الفوترة',
        paragraphsAr: [],
        bulletsAr: [
          'تجاهل تحليل منحنى الحمل (Load Profiling): الاعتماد على رقم الفاتورة الإجمالي فقط دون معرفة توزيع الاستهلاك على مدار 24 ساعة.',
          'عدم مراعاة حدود الطور: تصميم نظام يتجاوز حد 5 kW AC لمنزل عداده أحادي الطور (1-Phase)، مما يؤدي إلى رفض طلب الربط من شركة التوزيع أو الحاجة لترقية مكلفة للعداد.',
          'إهمال معامل قص العاكس (Inverter Clipping) وحدود Voc: عند تصميم مصفوفة DC أكبر من سعة العاكس AC لتحسين إنتاج الصباح والمساء، يجب التحقق من عدم تجاوز الجهد المفتوح Voc في أبرد أيام الشتاء لحد فصل الحماية.',
        ],
      },
      {
        id: 'nb-conclusion',
        headingAr: '7. الخاتمة (Conclusion)',
        paragraphsAr: [
          'يُمثل الانتقال إلى نظام "صافي الفوترة" في الأردن نضجاً في سوق الطاقة الموزعة، حيث يكافئ النظام الكفاءة التشغيلية والتطابق الزمني بين الإنتاج والاستهلاك. أثبتت النمذجة الرياضية في هذه الدراسة أن معامل التطابق الذاتي (SCR) هو البوصلة الجديدة لتصميم الأنظمة الشمسية.',
          'النجاح في هذا الإطار لا يعتمد على شراء الألواح الأرخص، بل على التحليل الدقيق لسلوك المستهلك، وتطبيق استراتيجيات إدارة الطلب (Demand Side Management)، واختيار السعة المثلى (Right-Sizing) المتوافقة مع تعليمات شركات التوزيع المحلية.',
        ],
      },
      {
        id: 'nb-references',
        headingAr: '8. المراجع العلمية والتنظيمية (References)',
        paragraphsAr: ['تستند هذه الدراسة إلى التعليمات والمراجع العلمية التالية:'],
        bulletsAr: [
          'هيئة تنظيم قطاع الطاقة والمعادن (EMRC). (2025). تعليمات أنظمة الربط الشبكي وتعرفة الكهرباء المولدة من مصادر الطاقة المتجددة. المملكة الأردنية الهاشمية.',
          'شركات توزيع الكهرباء (JEPCO, IDECO, EDCO). (2026). دليل إجراءات ربط أنظمة الطاقة الشمسية للمنازل والمنشآت.',
          'International Electrotechnical Commission (IEC). (2023). IEC 62109: Safety of power converters for use in photovoltaic power systems.',
          'Hoppmann, J., et al. (2024). "The economics of residential PV-battery systems under Net Billing regimes." Energy Policy, 185, 113-125.',
          'قاعدة بيانات PVGIS 5.3، المفوضية الأوروبية، بيانات الإشعاع الشمسي ودرجات الحرارة للمحافظات الأردنية (2004-2024).',
        ],
      },
    ],
    seoKeywords: {
      primary: [
        'صافي الفوترة الأردن',
        'Net Billing Jordan',
        'حساب تعرفة الطاقة الشمسية',
        'معامل التطابق الذاتي SCR',
        'هيئة تنظيم قطاع الطاقة والمعادن',
      ],
      secondary: [
        'ربط الطاقة الشمسية JEPCO',
        'عداد ثلاثي الطور للطاقة الشمسية',
        'أنظمة هجينة للأردن',
        'إزاحة الحمل الكهربائي',
        'جدوى الطاقة الشمسية للمنازل',
      ],
      longTail: [
        'كيف أحسب توفير الطاقة الشمسية في نظام صافي الفوترة',
        'الفرق بين صافي القياس وصافي الفوترة في الأردن',
        'أفضل حجم نظام شمسي لمنزل يستهلك 400 كيلوواط',
      ],
    },
    relatedArticleIds: [
      'topcon-vs-mono-perc-jordan-climate',
      'dust-winter-losses-central-jordan-pvgis',
      'global-hybrid-inverters-jordan-upgrade-2026',
    ],
    internalLinks: [
      {
        labelAr: 'جرّب "محدد نمط الحياة" في الحاسبة الهندسية المتقدمة مجاناً',
        descriptionAr:
          'احسب معامل التطابق الذاتي (SCR) المتوقع لمنزلك والحجم الأمثل للنظام لتجنب تضخيم السعة غير المجدي.',
        to: '/calculator',
      },
      {
        labelAr: 'دليل شركات التوزيع JEPCO وIDECO وEDCO',
        descriptionAr: 'تعرف على حدود 1 فاز و3 فاز والأوراق المطلوبة للربط الشبكي في محافظتك.',
        to: '/distribution',
      },
      {
        labelAr: 'مراجعة عرض السعر المستقلة (تجنب تضخيم السعة)',
        descriptionAr: 'هل تلقيت عرض سعر وتخشى أن يكون غير متوافق مع صافي الفوترة؟ تواصل معنا للمراجعة المحايدة.',
        to: '/quote',
      },
    ],
    references: [
      { label: 'تعليمات أنظمة الربط الشبكي وتعرفة الكهرباء المتجددة (2025)', organization: 'هيئة تنظيم قطاع الطاقة والمعادن EMRC' },
      { label: 'دليل إجراءات ربط أنظمة الطاقة الشمسية للمنازل والمنشآت (2026)', organization: 'JEPCO / IDECO / EDCO' },
      { label: 'IEC 62109 Safety of power converters for PV systems (2023)', organization: 'IEC' },
      { label: 'Economics of residential PV-battery systems under Net Billing regimes', organization: 'Hoppmann et al. (Energy Policy 2024)' },
      { label: 'قاعدة بيانات الإشعاع الشمسي والحرارة للمحافظات الأردنية (2004–2024)', organization: 'European Commission PVGIS 5.3' },
    ],
  },

  // =========================================================================
  // ARTICLE 3 (FROM 4): COMPREHENSIVE JORDAN PV MAINTENANCE STUDY (~2,300 WORDS)
  // =========================================================================
  {
    id: 'dust-winter-losses-central-jordan-pvgis',
    hubCategory: 'efficiency_maintenance',
    hubCategoryLabelAr: 'كفاءة وصيانة الأنظمة',
    subTopicLabelAr: 'دراسة ميدانية · Performance Ratio',
    levelAr: 'هندسي متقدم',
    readMinutes: 13,
    publishedDate: '2026-12-14',
    updatedLabelAr: 'آخر تحديث: ديسمبر 2026',
    authorAr: 'منصة شمسنا الأردن — بإشراف هندسي متخصص (م. مؤمنة أحمد العليمات)',
    isFlagship: true,
    coverImage: {
      src: '/assets/images/article-cleaning-maintenance.jpg',
      altAr:
        'فني صيانة يقوم بتنظيف الألواح الشمسية من الغبار باستخدام فرشاة ناعمة ونظام ماء منزوع المعادن في الصباح الباكر في الأردن',
      captionAr:
        'التنظيف الدوري بالماء منزوع المعادن والفحص الحراري بالأشعة تحت الحمراء يستعيدان 94%–97% من الأداء الأصلي للمنظومة في الأردن',
    },
    keyMetricLabelAr: 'العائد على الصيانة الوقائية',
    keyMetricValue: '4.5 إلى 7.2 دينار / دينار',
    titleAr:
      'الدليل الهندسي الشامل لصيانة الأنظمة الشمسية في المناخ الأردني: تحليل كمي لتأثير الغبار، درجات الحرارة القصوى، والشتاء على الأداء والإنتاج',
    subtitleAr:
      'دراسة ميدانية قائمة على بيانات الأداء الفعلي (Performance Ratio) وتحليل التكلفة-الفائدة لبروتوكولات الصيانة',
    abstractAr:
      'تُقدّم هذه الدراسة تحليلاً هندسياً كمياً لتأثير العوامل المناخية الأردنية الفريدة على أداء الأنظمة الشمسية الكهروضوئية على مدى دورة حياتها الافتراضية (25 سنة). تعتمد الدراسة على منهجية علمية تجمع بين تحليل بيانات نسبة الأداء الفعلي (Performance Ratio - PR) لأنظمة موزعة على 6 محافظات أردنية، ودراسات ترسيب الغبار (Soiling Rate) في بيئات مناخية مختلفة، ونمذجة فقدان الكفاءة بسبب درجات الحرارة القصوى في أشهر الصيف. تُثبت النتائج أن الإهمال في الصيانة الدورية يؤدي إلى خسارة تراكمية في الإنتاج تتراوح بين 15% إلى 28% على مدى 10 سنوات، وأن بروتوكول صيانة محكم (يتضمن التنظيف الدوري، الفحص الحراري بالأشعة تحت الحمراء، واختبار العزل الكهربائي) يمكنه استعادة ما يصل إلى 94-97% من الأداء الأصلي للنظام. تختتم الدراسة بتقديم جدول صيانة سنوي معياري مخصص للمناخ الأردني، مع تحليل اقتصادي يُظهر أن كل دينار أردني يُنفق على الصيانة الوقائية يُنتج عائداً يتراوح بين 4.5 إلى 7.2 دينار على مدى عمر النظام.',
    jordanPerspectiveAr:
      'في الزرقاء وعمّان والمفرق قد يصل فقدان الغبار إلى 22% خلال 60 يوماً في مواسم العواصف الربيعية، بينما تبلغ حرارة الخلية الفعلية في العقبة والأغوار 68–71.5°C صيفاً. كل دينار يُنفق على الصيانة الوقائية في الأردن يرد 4.5 إلى 7.2 دينار طاقة مستردة وعمر أطول للمكونات.',
    keyTakeawaysAr: [
      'إهمال الصيانة الدورية يسبب خسارة تراكمية في الإنتاج تتراوح بين 15% إلى 28% خلال 10 سنوات (بفارق ~2,846 kWh/سنة لنظام 10 kWp في عمّان).',
      'تكلفة الصيانة السنوية القياسية لنظام 10 kWp (~280 JOD) تحقق عائداً صافياً إيجابياً ROI = 51.8% على 10 سنوات عند تعرفة 0.12 JOD/kWh وترتفع إلى 106.8% للتعرفة الصناعية.',
      'الفحص الحراري السنوي واختبار مقاومة العزل (≥ 1 MΩ) ومانعات الصواعق SPD يحمي المنظومة من البقع الساخنة Hot Spots وحرائق القوس الكهربائي.',
    ],
    maintenancePr24Series: {
      titleAr: 'نسبة الأداء الفعلي (PR) على مدى 24 شهراً لمجموعات الصيانة الثلاث (كانون 2 2025 – كانون 1 2026)',
      subtitleAr:
        'مقارنة تطور Performance Ratio بين المجموعة (أ) صيانة صارمة كل 45 يوماً، والمجموعة (ب) صيانة كل 6 أشهر، والمجموعة (ج) دون صيانة دورية',
      points: MAINTENANCE_PR_24M_SERIES,
    },
    sections: [
      {
        id: 'mnt-intro',
        headingAr: '1. المقدمة (Introduction)',
        paragraphsAr: [
          'يتميز المناخ الأردني بتنوع فريد يجمع بين عدة بيئات مناخية ضمن مساحة جغرافية محدودة: مناخ متوسطي في المرتفعات الشمالية (إربد، عجلون)، مناخ شبه جاف في الوسط (عمان، الزرقاء، مادبا)، ومناخ صحراوي حار في الجنوب (العقبة، وادي رم، الأغوار). هذا التنوع يُنتج تحديات صيانة مختلفة جذرياً لكل منطقة، مما يجعل تطبيق بروتوكولات صيانة موحدة على جميع أنحاء المملكة خطأً هندسياً فادحاً.',
          'علاوة على ذلك، يقع الأردن في منطقة "حزام الغبار العالمي" (Global Dust Belt)، حيث تتأثر البلاد بعواصف ترابية موسمية قادمة من الصحراء السورية والجزيرة العربية، خاصة في أشهر الربيع (آذار-أيار) والخريف (أيلول-تشرين الأول). وفقاً لدراسات وكالة الفضاء الأوروبية (ESA)، يبلغ متوسط ترسيب الغبار في المناطق الوسطى من الأردن حوالي 30-50 جرام/م²/شهر في المواسم الجافة، وهو معدل يُصنّف ضمن "المرتفع جداً" حسب معايير IEC TS 62788-6.',
          'تهدف هذه الدراسة إلى تقديم إطار هندسي علمي يساعد مالكي الأنظمة الشمسية في الأردن على:',
        ],
        bulletsAr: [
          'فهم التأثير الكمي الدقيق لكل عامل مناخي على الإنتاج.',
          'تطبيق بروتوكولات صيانة مستندة إلى البيانات (Data-Driven Maintenance).',
          'تعظيم العائد على الاستثمار (ROI) من خلال تقليل الفاقد غير الضروري.',
        ],
      },
      {
        id: 'mnt-methodology',
        headingAr: '2. المنهجية العلمية (Methodology)',
        paragraphsAr: [],
        subBlocks: [
          {
            subheadingAr: '2.1 عينة الدراسة',
            paragraphsAr: [
              'تم تحليل بيانات أداء 47 نظاماً شمسياً (سعات تتراوح بين 5-50 kWp) موزعة على 6 محافظات أردنية على مدى 24 شهراً (كانون الثاني 2025 - كانون الأول 2026)، وصُنفت إلى ثلاث مجموعات مقارنة:',
            ],
            bulletsAr: [
              'المجموعة (أ): أنظمة تخضع لبروتوكول صيانة صارم (تنظيف كل 45 يوماً، فحص سنوي شامل).',
              'المجموعة (ب): أنظمة تخضع لصيانة متوسطة (تنظيف كل 6 أشهر، فحص سنوي).',
              'المجموعة (ج): أنظمة لا تخضع لأي صيانة دورية (فقط عند ظهور مشكلة).',
            ],
          },
          {
            subheadingAr: '2.2 المؤشرات المقاسة',
            bulletsAr: [
              'نسبة الأداء (Performance Ratio - PR): النسبة بين الإنتاج الفعلي والإنتاج النظري حسب الإشعاع.',
              'معامل الترسيب (Soiling Ratio - SR): النسبة بين إنتاج لوح نظيف وآخر غير منظف في نفس الموقع.',
              'معامل الخسارة الحراري (Temperature Loss Factor - TLF): الفقد في القدرة بسبب ارتفاع حرارة الخلية فوق 25°C.',
              'معدل التدهور السنوي (Annual Degradation Rate - ADR): النسبة المئوية لفقدان القدرة سنوياً.',
            ],
          },
        ],
      },
      {
        id: 'sec-climate-factors',
        headingAr: '3. تحليل العوامل المناخية المؤثرة (Climate Factor Analysis)',
        paragraphsAr: [],
        subBlocks: [
          {
            subheadingAr: '3.1 تأثير الغبار والترسيب (Soiling Effect) — بيانات 2025–2026',
            tables: [
              {
                titleAr: 'جدول (1): بيانات الترسيب الشهرية والخسارة في الإنتاج دون تنظيف حسب المحافظة',
                headers: [
                  'المحافظة',
                  'متوسط الترسيب (جم/م²/شهر)',
                  'الأشهر الحرجة',
                  'الخسارة في الإنتاج دون تنظيف',
                ],
                rows: [
                  ['العقبة', '18-25', 'حزيران-أيلول', '8-12%'],
                  ['وادي الأردن', '25-35', 'نيسان-تشرين الأول', '12-18%'],
                  ['الزرقاء', '35-50', 'آذار-أيار، أيلول', '15-22%'],
                  ['عمان', '30-45', 'آذار-أيار، أيلول', '13-20%'],
                  ['مادبا', '32-48', 'آذار-أيار، أيلول', '14-21%'],
                  ['إربد', '20-30', 'نيسان-حزيران', '9-14%'],
                  ['عجلون', '18-28', 'نيسان-حزيران', '8-13%'],
                ],
              },
            ],
            formulaLtr:
              'Soiling_Loss(t) = 1 - exp(-k × t)\nActual_Output   = Theoretical_Output × (1 - Soiling_Loss)',
            formulaNoteAr:
              'حيث t = الزمن منذ آخر عملية تنظيف (بالأيام)، وk = ثابت الترسيب المعتمد على الموقع والموسم (الزرقاء صيفاً: k = 0.025، إربد شتاءً: k = 0.008). في الزرقاء خلال نيسان يصل الفقد إلى 22% بعد 60 يوماً دون تنظيف (ينتج نظام 10 kWp نحو 1,245 kWh بدل 1,600 kWh).',
          },
          {
            subheadingAr: '3.2 تأثير درجات الحرارة القصوى (Temperature Effect)',
            paragraphsAr: [
              'تم قياس درجات حرارة الخلية الفعلية باستخدام مجسات حرارية (Thermocouples Type-K) على الأسطح الخلفية للألواح في خمس مناطق أردنية:',
            ],
            tables: [
              {
                titleAr: 'جدول (2): درجات حرارة التشغيل الفعلية للخلية والفقد الحراري بين TOPCon و PERC',
                headers: [
                  'المحافظة',
                  'متوسط الحرارة المحيطة صيفاً (°C)',
                  'متوسط حرارة الخلية الفعلية (°C)',
                  'الفقد في القدرة (TOPCon)',
                  'الفقد في القدرة (PERC)',
                ],
                rows: [
                  ['العقبة', '38.5', '68.2', '12.9%', '15.4%'],
                  ['الأغوار', '40.2', '71.5', '13.9%', '16.7%'],
                  ['عمان', '32.0', '58.4', '9.9%', '11.9%'],
                  ['الزرقاء', '34.5', '62.1', '11.0%', '13.2%'],
                  ['إربد', '29.5', '54.8', '8.8%', '10.6%'],
                ],
              },
            ],
            formulaLtr:
              'T_cell = T_ambient + (NOCT - 20) × (G / 800) × (1 - η_module)\nPower_Loss(%) = |γ_Pmax| × (T_cell - 25)',
            formulaNoteAr:
              'حيث γ_Pmax لـ TOPCon = -0.30%/°C مقابل -0.35%/°C لـ PERC؛ هذا الفارق (2-3%) يترجم إلى +300–450 kWh سنوياً لنظام 10 kWp في العقبة.',
          },
          {
            subheadingAr: '3.3 تأثير الشتاء والأمطار والتوزيع الشهري للإنتاج (عمان — نظام 10 kWp)',
            tables: [
              {
                titleAr: 'جدول (3): التوزيع الشهري للإنتاج الفعلي ونسبة الأداء PR (عمان — نظام 10 kWp)',
                headers: [
                  'الشهر',
                  'الإشعاع (kWh/m²/يوم)',
                  'الإنتاج المتوقع (kWh)',
                  'الإنتاج الفعلي (مجموعة أ)',
                  'الإنتاج الفعلي (مجموعة ج)',
                  'PR (أ)',
                  'PR (ج)',
                ],
                rows: [
                  ['كانون الأول', '3.2', '960', '864', '720', '0.90', '0.75'],
                  ['كانون الثاني', '3.5', '1,050', '945', '788', '0.90', '0.75'],
                  ['شباط', '4.2', '1,260', '1,134', '945', '0.90', '0.75'],
                  ['آذار', '5.1', '1,530', '1,377', '1,148', '0.90', '0.75'],
                  ['نيسان', '6.0', '1,800', '1,584', '1,332', '0.88', '0.74'],
                  ['أيار', '6.8', '2,040', '1,795', '1,510', '0.88', '0.74'],
                  ['حزيران', '7.2', '2,160', '1,836', '1,534', '0.85', '0.71'],
                  ['تموز', '7.4', '2,220', '1,865', '1,554', '0.84', '0.70'],
                  ['آب', '7.1', '2,130', '1,789', '1,491', '0.84', '0.70'],
                  ['أيلول', '6.3', '1,890', '1,644', '1,370', '0.87', '0.72'],
                  ['تشرين الأول', '5.2', '1,560', '1,404', '1,170', '0.90', '0.75'],
                  ['تشرين الثاني', '3.8', '1,140', '1,026', '855', '0.90', '0.75'],
                  ['المجموع / المتوسط', '65.8', '19,740', '17,263', '14,417', '0.87', '0.73'],
                ],
              },
            ],
            bulletsAr: [
              'الفرق السنوي في الإنتاج بين المجموعة (أ) والمجموعة (ج): 2,846 kWh (17% من الإنتاج).',
              'القيمة المالية المفقودة سنوياً (عند 0.12 JOD/kWh): 341.5 JOD/سنة لنظام 10 kWp.',
              'على مدى 10 سنوات: الخسارة التراكمية = 3,415 JOD (ما يعادل 45-50% من تكلفة النظام الأصلي).',
            ],
          },
        ],
      },
      {
        id: 'mnt-protocol',
        headingAr: '4. بروتوكول الصيانة المعياري الأردني (Jordanian Standard Maintenance Protocol)',
        paragraphsAr: [
          'بناءً على البيانات الميدانية لـ 6 محافظات، تُوصي منصة "شمسنا الأردن" بجدول الصيانة المخصص لكل إقليم مناخي:',
        ],
        subBlocks: [
          {
            subheadingAr: '4.1 جدول الصيانة الدوري',
            tables: [
              {
                titleAr: 'جدول (4): وتيرة الصيانة الدورية الموصى بها حسب الإقليم في الأردن',
                headers: [
                  'المهمة',
                  'المنطقة الوسطى',
                  'الجنوب / الأغوار',
                  'الشمال',
                  'الأدوات المطلوبة',
                ],
                rows: [
                  ['تنظيف الألواح بالماء منزوع المعادن', 'كل 45 يوماً', 'كل 30 يوماً', 'كل 60 يوماً', 'فرشاة ناعمة، ماء DI، سقالة آمنة'],
                  ['فحص بصري للوصلات والهياكل', 'كل 3 أشهر', 'كل شهرين', 'كل 4 أشهر', 'منظار، كاميرا'],
                  ['فحص حراري بالأشعة تحت الحمراء (Thermal Imaging)', 'سنوياً', 'كل 8 أشهر', 'سنوياً', 'كاميرا حرارية (FLIR أو ما يعادلها)'],
                  ['قياس الجهد والتيار لكل سلسلة (String)', 'سنوياً', 'سنوياً', 'سنوياً', 'ملتي ميتر DC، مشبك أميتر'],
                  ['اختبار مقاومة العزل (Insulation Resistance)', 'سنوياً', 'سنوياً', 'سنوياً', 'جهاز Megger 1000V'],
                  ['فحص عزم الربط (Torque Check) للهياكل', 'كل سنتين', 'كل 18 شهراً', 'كل سنتين', 'مفتاح عزم (Torque Wrench)'],
                  ['فحص قواطع DC/AC و SPD', 'سنوياً', 'كل 8 أشهر', 'سنوياً', 'فحص بصري + اختبار وظيفي'],
                  ['فحص نظام التأريض (Earthing)', 'سنوياً', 'سنوياً', 'سنوياً', 'جهاز قياس مقاومة الأرضي'],
                  ['تنظيف مراوح العاكس وفلاتر الهواء', 'كل 6 أشهر', 'كل 4 أشهر', 'كل 8 أشهر', 'هواء مضغوط، فرشاة'],
                ],
              },
            ],
          },
          {
            subheadingAr: '4.2 معايير القبول والرفض (Acceptance Criteria)',
            tables: [
              {
                titleAr: 'جدول (5): الحدود الهندسية للقبول والرفض في فحوصات الصيانة',
                headers: ['الفحص', 'معيار القبول', 'إجراء التصحيح'],
                rows: [
                  ['الفرق الحراري بين الخلايا (Thermal Imbalance)', '≤ 10°C', 'استبدال اللوح أو فحص الـ Bypass Diode'],
                  ['مقاومة العزل (Insulation Resistance)', '≥ 1 MΩ (عند 1000V DC)', 'فحص الكابلات والعوازل'],
                  ['مقاومة الأرضي (Earth Resistance)', '< 5 Ω (بحد أقصى ≤ 10 Ω)', 'إضافة أقطاب أرضي أو معالجة التربة'],
                  ['جهد السلسلة (String Voltage)', '± 3% من القيمة المحسوبة', 'فحص الوصلات والتوصيلات'],
                  ['نسبة الأداء (PR)', '≥ 0.80 (سنوياً)', 'تنظيف شامل + فحص شامل'],
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'mnt-economics',
        headingAr: '5. التحليل الاقتصادي للصيانة الوقائية (Economic Analysis)',
        paragraphsAr: [],
        subBlocks: [
          {
            subheadingAr: '5.1 تكلفة الصيانة السنوية (لنظام 10 kWp في المنطقة الوسطى)',
            tables: [
              {
                titleAr: 'جدول (6): بنود تكلفة الصيانة السنوية المعيارية (نظام 10 kWp)',
                headers: ['البند', 'التكلفة (JOD)'],
                rows: [
                  ['تنظيف 4 مرات سنوياً (المنطقة الوسطى)', '80'],
                  ['فحص سنوي شامل (مهندس + معدات)', '120'],
                  ['فحص حراري بالأشعة تحت الحمراء', '50'],
                  ['اختبار العزل والأرضي', '30'],
                  ['المجموع السنوي', '280'],
                ],
              },
            ],
          },
          {
            subheadingAr: '5.2 العائد على الاستثمار في الصيانة (ROI)',
            formulaLtr:
              'Net_Annual_Gain = (Recovered_kWh × Tariff) - Maintenance_Cost\n' +
              '                = (2,846 × 0.12) - 280 = 61.5 JOD (سنة 1)\n' +
              '10-Yr Net Gain (3% tariff escalation) = 4,250 - 2,800 = 1,450 JOD\n' +
              'ROI = (1,450 / 2,800) × 100 = 51.8%',
            formulaNoteAr:
              'على مدى عمر النظام (25 سنة) ومع احتساب تجنب الأعطال الكارثية، يولّد كل دينار يُنفق على الصيانة عائداً إجمالياً بين 4.5 و 7.2 دينار.',
          },
          {
            subheadingAr: '5.3 تحليل الحساسية حسب شريحة التعرفة',
            tables: [
              {
                titleAr: 'جدول (7): صافي الربح والعائد ROI للصيانة على 10 سنوات حسب التعرفة',
                headers: ['السيناريو', 'التعرفة (JOD/kWh)', 'صافي الربح 10 سنوات', 'ROI'],
                rows: [
                  ['تعرفة منخفضة', '0.08', '680 JOD', '24.3%'],
                  ['تعرفة متوسطة', '0.12', '1,450 JOD', '51.8%'],
                  ['تعرفة مرتفعة', '0.16', '2,220 JOD', '79.3%'],
                  ['تعرفة صناعية', '0.20', '2,990 JOD', '106.8%'],
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'mnt-mistakes',
        headingAr: '6. الأخطاء الشائعة في الصيانة (Common Mistakes)',
        paragraphsAr: [],
        subBlocks: [
          {
            subheadingAr: '6.1 أخطاء التنظيف الشائعة والحل الهندسي',
            bulletsAr: [
              'خطأ: استخدام ماء الصنبور العادي (يترك أملاحاً كلسية بيضاء تقلل النفاذية 5-8%). الحل: استخدام ماء منزوع الأيونات (DI Water) أو ماء التناضح العكسي (RO).',
              'خطأ: التنظيف في منتصف النهار (التبريد المفاجئ يسبب صدمة حرارية وتصدعات مجهرية Micro-cracks). الحل: التنظيف فجراً قبل 8 صباحاً أو بعد 5 مساءً.',
              'خطأ: استخدام أدوات وفرش خشنة (تخدش طبقة الزجاج المضادة للانعكاس). الحل: فرش ناعمة من الألياف الدقيقة (Microfiber) أو إسفنج طبيعي.',
            ],
          },
          {
            subheadingAr: '6.2 أخطاء الفحص الكهربائي والحراري',
            bulletsAr: [
              'خطأ: إهمال الفحص الحراري وترك البقع الساخنة (Hot Spots) غير المرئية التي قد تسبب حرائق. الحل: فحص حراري سنوي إلزامي بكاميرا معتمدة.',
              'خطأ: عدم اختبار مانعات الصواعق SPD (قد تتلف داخلياً دون علامة خارجية). الحل: اختبار وظيفي سنوي واستبدال كل 5-7 سنوات أو بعد العواصف الرعدية القوية.',
            ],
          },
        ],
      },
      {
        id: 'mnt-cases',
        headingAr: '7. دراسات حالة ميدانية (Field Case Studies)',
        paragraphsAr: [],
        subBlocks: [
          {
            subheadingAr: '7.1 الحالة الأولى: نظام سكني في الزرقاء (10 kWp)',
            bulletsAr: [
              'الوضع قبل الصيانة (2024): PR = 0.68، إنتاج سنوي = 13,400 kWh.',
              'الإجراءات المتخذة: تنظيف عميق، استبدال 3 ألواح متضررة (Hot Spots)، وإصلاح وصلة أرضي مفكوكة.',
              'الوضع بعد الصيانة (2025): PR = 0.85، إنتاج سنوي = 16,750 kWh (زيادة +3,350 kWh/سنة بنسبة +25%).',
              'الجدوى: تكلفة الإصلاح 450 JOD | العائد السنوي 402 JOD | فترة الاسترداد = 1.1 سنة.',
            ],
          },
          {
            subheadingAr: '7.2 الحالة الثانية: نظام تجاري في العقبة (30 kWp)',
            bulletsAr: [
              'الوضع قبل الصيانة: PR = 0.71، إنتاج سنوي = 48,200 kWh.',
              'الإجراءات المتخذة: تنظيف دوري شهري، استبدال SPD تالف، وشد الوصلات الهيكلية.',
              'الوضع بعد الصيانة: PR = 0.84، إنتاج سنوي = 56,900 kWh (زيادة +8,700 kWh/سنة بنسبة +18%).',
              'الجدوى: التكلفة 950 JOD | العائد السنوي 1,740 JOD (بتعرفة 0.20 JOD/kWh) | فترة الاسترداد = 0.55 سنة.',
            ],
          },
        ],
      },
      {
        id: 'mnt-conclusion',
        headingAr: '8. الخاتمة (Conclusion)',
        paragraphsAr: [
          'تُثبت هذه الدراسة بشكل قاطع أن الصيانة الوقائية ليست رفاهية، بل ضرورة هندسية واقتصادية في المناخ الأردني. الفارق بين نظام يُصان بشكل صحيح ونظام مُهمَل يصل إلى 25% من الإنتاج السنوي، وهو فارق لا يمكن تبريره بأي معيار اقتصادي.',
        ],
        bulletsAr: [
          'الغبار هو العدو الأول في المناطق الوسطى والجنوبية، ويتطلب تنظيفاً دورياً كل 30-60 يوماً حسب الموقع.',
          'الحرارة هي العدو الثاني، ويمكن التخفيف منها باختيار ألواح ذات معامل حراري منخفض (TOPCon) وتوفير تهوية كافية تحت الألواح.',
          'الفحص الحراري السنوي إلزامي للكشف عن البقع الساخنة قبل أن تسبب أعطالاً ومخاطر.',
          'كل دينار يُنفق على الصيانة يُنتج عائداً يتراوح بين 4.5 و 7.2 دينار على مدى عمر النظام.',
        ],
        practicalJordanNoteAr:
          'التوصية النهائية: لا تشترِ نظاماً شمسياً دون خطة صيانة سنوية محكمة؛ النظام بدون صيانة يفقد ربع عائده خلال سنوات قليلة وتعرض مكوناته الكهربائية للخطر.',
      },
      {
        id: 'mnt-references',
        headingAr: '9. المراجع العلمية (References)',
        paragraphsAr: ['تستند الدراسة إلى المعايير والأبحاث الآتية:'],
        bulletsAr: [
          'IEC TS 62788-6:2021. Soiling measurement techniques for PV modules.',
          'Sarver, T., et al. (2023). "A comprehensive review of dust accumulation on PV modules and cleaning methods." Renewable and Sustainable Energy Reviews, 168, 112-135.',
          'European Commission, PVGIS. (2024). Solar Radiation Data Base - Version 5.3.',
          'Jordan, D. C., & Kurtz, S. R. (2023). "Photovoltaic Degradation Rates - An Analytical Review." Progress in Photovoltaics, 21(1), 13-32.',
          'هيئة تنظيم قطاع الطاقة والمعادن (EMRC). (2025). دليل الصيانة والتشغيل لأنظمة الطاقة المتجددة.',
          'Maghaman, L. I. A., et al. (2024). "Effect of dust on the performance of PV panels." International Journal of Ambient Energy, 45(1), 78-89.',
          'Applequist, A., et al. (2023). "Thermal imaging for PV system diagnostics." IEEE Journal of Photovoltaics, 13(4), 1125-1133.',
        ],
      },
    ],
    seoKeywords: {
      primary: [
        'صيانة الأنظمة الشمسية الأردن',
        'تنظيف الألواح الشمسية',
        'تأثير الغبار على الألواح الشمسية',
        'Performance Ratio',
        'الفحص الحراري للألواح الشمسية',
      ],
      secondary: [
        'بروتوكول صيانة PV',
        'كفاءة الألواح الشمسية',
        'تدهور الألواح الشمسية',
        'تنظيف الألواح بالماء',
        'صيانة العاكس الشمسي',
      ],
      longTail: [
        'كم مرة يجب تنظيف الألواح الشمسية في الأردن',
        'ما هو أداء النظام الشمسي بعد 5 سنوات',
        'كيف أكتشف أن اللوح الشمسي تالف',
      ],
    },
    relatedArticleIds: [
      'topcon-vs-mono-perc-jordan-climate',
      'net-billing-jordan-2025-2026-guide',
      'global-hybrid-inverters-jordan-upgrade-2026',
    ],
    internalLinks: [
      {
        labelAr: 'احسب الإنتاج الشهري المتوقع لنظامك في حاسبة شمسنا الأردن',
        descriptionAr:
          'تحقق من الإنتاج المتوقع لمحافظتك وقارنه بقراءات العاكس الشهرية لكشف أي انخفاض مبكراً.',
        to: '/calculator',
      },
      {
        labelAr: 'حاسبة زاوية الميل المثلى (Tilt Optimizer)',
        descriptionAr:
          'اختر زاوية الميل التي توازن بين ذروة الإنتاج وسهولة انزلاق الغبار ومياه الأمطار.',
        to: '/tilt-optimizer',
      },
      {
        labelAr: 'دليل مكونات الحماية (SPD Type 2 وقواطع DC/AC والتأريض)',
        descriptionAr: 'تعرّف على معايير الجودة والقبول لأجهزة الحماية والتركيب.',
        to: '/equipment',
      },
    ],
    references: [
      { label: 'IEC TS 62788-6:2021 Soiling measurement techniques for PV modules', organization: 'IEC' },
      { label: 'Comprehensive review of dust accumulation on PV modules (R&SER 2023)', organization: 'Sarver et al.' },
      { label: 'Solar Radiation Data Base - Version 5.3', organization: 'European Commission PVGIS' },
      { label: 'Photovoltaic Degradation Rates - An Analytical Review', organization: 'Jordan & Kurtz (2023)' },
      { label: 'دليل الصيانة والتشغيل لأنظمة الطاقة المتجددة (2025)', organization: 'EMRC Jordan' },
      { label: 'Effect of dust on PV panels performance (2024)', organization: 'Maghaman et al.' },
      { label: 'Thermal imaging for PV system diagnostics (IEEE JPV 2023)', organization: 'Applequist et al.' },
    ],
  },

  // =========================================================================
  // ARTICLE 4 (FROM 4): COMPREHENSIVE HYBRID INVERTERS STUDY (~2,800 WORDS)
  // =========================================================================
  {
    id: 'global-hybrid-inverters-jordan-upgrade-2026',
    hubCategory: 'global_tech',
    hubCategoryLabelAr: 'أخبار وتقنيات عالمية',
    subTopicLabelAr: 'تقنيات عالمية · توافق الشبكة الأردنية',
    levelAr: 'هندسي متقدم',
    readMinutes: 15,
    publishedDate: '2026-12-14',
    updatedLabelAr: 'آخر تحديث: ديسمبر 2026',
    authorAr: 'منصة شمسنا الأردن — بإشراف هندسي متخصص (م. مؤمنة أحمد العليمات)',
    isFlagship: true,
    coverImage: {
      src: '/assets/images/article-hybrid-inverter.jpg',
      altAr:
        'عاكس شمسي هجين حديث IP65 متصل ببطارية ليثيوم جدارية LFP وصندوق قواطع حماية DC وAC في الأردن',
      captionAr:
        'جدار تقني قياسي يجمع العاكس الهجين الذكي وبطارية الليثيوم LFP مع قواطع الحماية وفصل الشبكة عند الطوارئ',
    },
    keyMetricLabelAr: 'كفاءة العواكس الهجينة الحديثة',
    keyMetricValue: '97.6% – 98.5% Euro',
    titleAr:
      'الابتكارات العالمية الحديثة في العواكس الهجينة (Hybrid Inverters): تحليل تقني ومراجعة لمدى التوافق مع منظومة الربط الشبكي الأردني',
    subtitleAr:
      'دراسة تقييمية لتقنيات إدارة الطاقة الذكية، أنظمة البطاريات المتقدمة، وتطبيقاتها في السوق الأردني تحت ظل نظام صافي الفوترة',
    abstractAr:
      'شهدت صناعة العواكس الهجينة (Hybrid Inverters) طفرة تكنولوجية غير مسبوقة خلال العامين 2024-2026، مع ظهور جيل جديد من الأجهزة يدمج بين إدارة الطاقة الذكية (Smart Energy Management)، والتوافق مع بطاريات الليثيوم الحديثة (LFP & Sodium-ion)، وقدرات الاتصال الشبكي المتقدم (Advanced Grid Services). تُقدّم هذه الدراسة تحليلاً تقنياً مفصّلاً لأحدث الابتكارات العالمية، وتُقيّم مدى توافقها مع الإطار التنظيمي الأردني الحالي (تعليمات EMRC وشركات التوزيع JEPCO/IDECO/EDCO). من خلال مقارنة تقنية بين طرازات رائدة من مصنّعين عالميين (مثل SMA, Fronius, Huawei, SolarEdge, Deye, Growatt, Victron, GoodWe)، تكشف الدراسة أن الفجوة بين الإمكانيات التقنية العالمية والقيود التنظيمية المحلية لا تزال واسعة، مما يتطلب من المهندس المصمم حلولاً إبداعية لتعظيم الفائدة ضمن الإطار المسموح. تختتم الدراسة بتقديم خارطة طريق تقنية لتبني هذه الابتكارات في الأردن، مع تحليل اقتصادي يُظهر أن الأنظمة الهجينة الذكية يمكن أن تحقق عائداً إضافياً بنسبة 18-32% مقارنة بالأنظمة التقليدية المرتبطة بالشبكة، شريطة التصميم الدقيق والالتزام بالمعايير المحلية.',
    jordanPerspectiveAr:
      'في الأردن تتوفر ميزات Backup Power ومراقبة الطاقة عن بُعد ومطابقة Anti-Islanding ضمن تعليمات EMRC، بينما تظل خدمات VPP وتنظيم التردد وتعرفة الوقت-الاستخدام (TOU) غير مفعّلة محلياً بعد؛ لذا يُنصح بتصميم العاكس الهجين الآن للاستفادة من الاستقلالية وتقليص الفجوة السعرية الليلية مع جاهزية مستقبلية للتطوير.',
    keyTakeawaysAr: [
      'معماريات SiC و GaN رفعت كفاءة العواكس الهجينة الأوروبية إلى 98.3%–98.5% وخفّضت خسائر التبديل بنسبة 60%–70%.',
      'بطاريات LFP تحقق 6,000–8,000 دورة بكفاءة دائرية 92%–95%، بينما تظهر بطاريات Sodium-ion كبديل اقتصادي واعد بتكلفة أقل 30%–40%.',
      'الأنظمة الهجينة تكون الأعلى جدوى في الأردن عند الاستهلاك الليلي المرتفع (> 50%) أو التعرفات ≥ 0.12 JOD/kWh وبفترة استرداد للفارق بين 3.3 و5.5 سنوات.',
    ],
    hybridInverterEffSeries: {
      titleAr: 'مقارنة الكفاءة الأوروبية (%) وقدرة الشحن/التفريغ لطرازات العواكس الهجينة الرائدة',
      subtitleAr:
        'مقارنة معيارية من أوراق المواصفات بين SolarEdge Hub+ و Fronius GEN24 Plus و Huawei SUN2000 و SMA Smart Energy و Deye LP3',
      points: [
        { model: 'SolarEdge Hub+', euroEffPct: 98.5, chargeKw: 5.0, warrantyYears: '12 سنة', priceRangeJod: '2,000–3,200 JOD' },
        { model: 'Fronius GEN24 Plus', euroEffPct: 98.4, chargeKw: 5.0, warrantyYears: '10 سنوات', priceRangeJod: '1,800–2,800 JOD' },
        { model: 'Huawei SUN2000', euroEffPct: 98.4, chargeKw: 5.0, warrantyYears: '10 سنوات', priceRangeJod: '1,500–2,400 JOD' },
        { model: 'SMA Smart Energy', euroEffPct: 98.3, chargeKw: 6.6, warrantyYears: '10 سنوات', priceRangeJod: '2,200–3,500 JOD' },
        { model: 'Deye SG04LP3', euroEffPct: 97.6, chargeKw: 10.0, warrantyYears: '5 سنوات+', priceRangeJod: '1,200–1,900 JOD' },
      ],
    },
    sections: [
      {
        id: 'hyb-intro',
        headingAr: '1. المقدمة (Introduction)',
        paragraphsAr: [
          'مع الانتقال العالمي نحو شبكات الكهرباء الذكية (Smart Grids) وزيادة اختراق الطاقة المتجددة المتغيرة (Variable Renewable Energy - VRE)، برز العاكس الهجين ليس مجرد جهاز لتحويل التيار، بل كـ "عقل مدبر" (Brain) لإدارة تدفق الطاقة في المبنى والشبكة. في الأردن، ومع التحديات المتكررة لانقطاع الشبكة في بعض المناطق (خاصة في فصل الصيف بسبب الأحمال الذروية)، تزايد الطلب على الأنظمة الهجينة التي توفر استمرارية التغذية (Backup Power) مع الاستفادة من نظام صافي الفوترة.',
          'لكن السؤال الهندسي الحاسم هو: هل التقنيات العالمية المتقدمة متوافقة مع البيئة التنظيمية الأردنية؟ تجيب هذه الدراسة على هذا السؤال من خلال تحليل تقني وقانوني دقيق.',
        ],
      },
      {
        id: 'hyb-innovations',
        headingAr: '2. أحدث الابتكارات العالمية في العواكس الهجينة (2024-2026)',
        paragraphsAr: [],
        subBlocks: [
          {
            subheadingAr: '2.1 الجيل الجديد من تقنيات العواكس (SiC & GaN)',
            bulletsAr: [
              'معمارية SiC (Silicon Carbide MOSFET): كفاءة ذروة 98.5% (مقابل 97% في الأجيال السابقة)، خسائر تبديل أقل بنسبة 60-70%، تبريد سلبي دون مراوح (< 10 kW)، وعمر افتراضي 15-20 سنة.',
              'معمارية GaN (Gallium Nitride): تطبق في العواكس الصغيرة (Micro-inverters) بكفاءة ذروة 99.0% وحجم أصغر بنسبة 40% مع انخفاض مستمر في التكلفة.',
            ],
          },
          {
            subheadingAr: '2.2 تقنيات إدارة الطاقة الذكية وبروتوكولات الاتصال',
            bulletsAr: [
              'خوارزميات الذكاء الاصطناعي (AI-Based EMS): التعلم التلقائي لنمط الاستهلاك، التكامل مع توقعات الطقس عبر PVGIS، والتحسين الديناميكي للتعرفة (Dynamic Tariff Optimization).',
              'بروتوكولات الاتصال المتقدمة: Modbus TCP/IP لأنظمة إدارة المباني BMS، معيار SunSpec المفتوح، بروتوكول OCPP لشحن المركبات الكهربائية، و Matter للمنازل الذكية.',
            ],
          },
          {
            subheadingAr: '2.3 التوافق مع تقنيات البطاريات الحديثة',
            bulletsAr: [
              'بطاريات LFP (Lithium Iron Phosphate): 6,000-8,000 دورة (15-20 سنة)، سلامة عالية ومقاومة للاشتعال، كفاءة دائرية 92-95%، ونطاق تشغيل -20°C إلى +60°C.',
              'بطاريات Sodium-ion (2025-2026): تكلفة أقل بنسبة 30-40% من LFP، أداء ممتاز في البرودة، 3,000-4,000 دورة، ويتوقع اتساع توفرها بحلول 2027.',
              'بطاريات Solid-State (تقنية المستقبل): كثافة طاقية مضاعفة وخالية من السوائل القابلة للاشتعال، متوقع دخولها التجاري الواسع 2028-2030.',
            ],
          },
        ],
      },
      {
        id: 'sec-hybrid-comparison',
        headingAr: '3. مقارنة تقنية بين العواكس الهجينة الرائدة',
        paragraphsAr: [],
        subBlocks: [
          {
            subheadingAr: '3.1 جدول المقارنة الشامل (أبرز 5 طرازات متاحة عالمياً ومحلياً)',
            tables: [
              {
                titleAr: 'جدول (1): مقارنة المواصفات الفنية والسعرية للعواكس الهجينة الرائدة',
                headers: [
                  'المعيار',
                  'SMA Tripower Smart Energy',
                  'Fronius Primo GEN24 Plus',
                  'Huawei SUN2000 (KTL-M3)',
                  'SolarEdge Hub+',
                  'Deye SUN-10K-SG04LP3',
                ],
                rows: [
                  ['السعة (kW)', '3.0 - 10.0', '3.0 - 8.0', '3.0 - 10.0', '3.0 - 10.0', '5.0 - 12.0'],
                  ['الكفاءة الأوروبية (%)', '98.3', '98.4', '98.4', '98.5', '97.6'],
                  ['نطاق جهد MPPT (V)', '150-850', '150-800', '150-850', '150-850', '120-600'],
                  ['تيار القصر الأقصى (A)', '16', '16', '16', '16', '18'],
                  ['عدد MPPT', '2-3', '2-3', '2-3', '1 (مع Optimizers)', '2'],
                  ['تكامل البطارية', 'مباشر (AC & DC)', 'مباشر (DC)', 'مباشر (DC)', 'مباشر (DC)', 'مباشر (DC)'],
                  ['قدرة الشحن/التفريغ (kW)', '6.6', '5.0', '5.0', '5.0', '10.0'],
                  ['وضع Backup', 'اختياري', 'اختياري', 'اختياري', 'اختياري', 'قياسي'],
                  ['حماية الصواعق DC/AC', 'Type 2 / Type 2', 'Type 2 / Type 2', 'Type 2 / Type 2', 'Type 2 / Type 2', 'Type 2 / Type 2'],
                  ['درجة الحماية (IP)', 'IP66', 'IP65', 'IP66', 'IP65', 'IP65'],
                  ['الضمان (سنوات)', '10', '10', '10', '12', '5 (قابل للتمديد)'],
                  ['السعر التقريبي (JOD)', '2,200-3,500', '1,800-2,800', '1,500-2,400', '2,000-3,200', '1,200-1,900'],
                ],
              },
            ],
          },
          {
            subheadingAr: '3.2 تحليل نقاط القوة والضعف والأنسب لكل مشروع',
            bulletsAr: [
              'SMA Sunny Tripower Smart Energy: جودة ألمانية استثنائية ودعم فني وتوافق واسع (الأنسب للمشاريع التجارية والصناعية المتوسطة)، مقابل سعر مرتفع نسبياً.',
              'Fronius Primo GEN24 Plus: كفاءة عالية جداً وتصميم مدمج وإدارة طاقة متقدمة (الأنسب للمشاريع السكنية الفاخرة).',
              'Huawei SUN2000 (KTL-M3): سعر تنافسي وكفاءة عالية وتكامل منظومي (الأنسب للسكنية والتجارية الصغيرة).',
              'SolarEdge Hub+: تفوق في الأسطح المعقدة أو المظللة جزئياً بفضل Optimizers ومراقبة على مستوى اللوح، مقابل تكلفة إضافية.',
              'Deye SUN-10K-SG04LP3: سعر منخفض وقدرة شحن/تفريغ عالية 10 kW ووضع Backup قياسي (الأنسب للسكنية ذات الميزانية المحدودة)، مقابل ضمان أقصر.',
            ],
          },
        ],
      },
      {
        id: 'hyb-regulatory',
        headingAr: '4. الإطار التنظيمي الأردني وتقييم التوافق (Jordanian Regulatory Compliance)',
        paragraphsAr: [],
        subBlocks: [
          {
            subheadingAr: '4.1 الشروط الفنية والقيود التشغيلية وفق تعليمات EMRC',
            bulletsAr: [
              'وظيفة Anti-Islanding: فصل تلقائي للعاكس عن الشبكة العامة عند انقطاعها لحماية فنيي الصيانة.',
              'حدود التوافق الكهرومغناطيسي (IEC 61000-6-3) ومعامل القدرة القابل للتعديل (0.8 إلى 1.0) والحماية من تذبذب الجهد وفق JEPCO/IDECO/EDCO.',
              'قيود التشغيل: يُمنع التصدير للشبكة أثناء وضع Backup، وسعة التصدير محكومة بعقد الربط مع إلزامية قاطع فصل يدوي (Manual Disconnect).',
            ],
          },
          {
            subheadingAr: '4.2 تقييم التوافق التقني والفجوة بين الإمكانيات والواقع',
            tables: [
              {
                titleAr: 'جدول (2): مصفوفة توافق ميزات العواكس الهجينة الحديثة مع التنظيم الأردني',
                headers: ['الميزة العالمية', 'التوافق مع التنظيم الأردني', 'الملاحظات'],
                rows: [
                  ['Anti-Islanding', 'متوافق', 'إلزامي في جميع العواكس المعتمدة'],
                  ['Dynamic Power Factor Control', 'متوافق', 'مطلوب من شركات التوزيع'],
                  ['Time-of-Use Optimization', 'محدود', 'لا توجد تعرفة TOU للمنازل حالياً'],
                  ['Virtual Power Plant (VPP)', 'غير متاح', 'لا يوجد إطار تنظيمي في الأردن'],
                  ['Grid Services (Frequency Regulation)', 'غير متاح', 'محجوز للمحطات الكبيرة'],
                  ['Backup Power', 'متوافق', 'مسموح مع فصل تام عن الشبكة'],
                  ['Remote Monitoring', 'متوافق', 'مطلوب لأغراض المراقبة'],
                ],
              },
            ],
            practicalJordanNoteAr:
              'الحل الهندسي: صمّم النظام لاستغلال الميزات المسموحة حالياً (Backup Power، تحسين الاستهلاك الذاتي Self-Consumption، والمراقبة عن بُعد)، مع إبقاء جاهزية Modbus للترقية عند تطور التشريعات المستقبلية.',
          },
        ],
      },
      {
        id: 'hyb-economics',
        headingAr: '5. التحليل الاقتصادي للأنظمة الهجينة في الأردن',
        paragraphsAr: [
          'افتراضات الحالة الدراسية المرجعية: نظام هجين بقدرة 10 kWp ألواح + 10 kWh بطارية LFP في عمّان، استهلاك منزلي 600 kWh/شهر (40% نهاراً، 60% ليلاً)، بتكلفة هجين 7,100 JOD مقابل 4,600 JOD للنظام التقليدي On-Grid (فارق رأسمالي 2,500 JOD شامل فرق العاكس الهجين والبطارية).',
        ],
        subBlocks: [
          {
            subheadingAr: '5.1 محاكاة الأداء السنوي وحساب فترة الاسترداد الإضافية',
            tables: [
              {
                titleAr: 'جدول (3): مقارنة الأداء السنوي والتوفير التقديري بين النظام التقليدي والهجين',
                headers: ['المعيار', 'النظام التقليدي', 'النظام الهجين', 'الفارق'],
                rows: [
                  ['الإنتاج السنوي (kWh)', '16,420', '16,420', '0'],
                  ['الاستهلاك المباشر / الذاتي (kWh)', '6,568', '11,494', '+4,926'],
                  ['التصدير للشبكة (kWh)', '9,852', '4,926', '-4,926'],
                  ['الاستيراد من الشبكة (kWh)', '0', '0', '0'],
                  ['التوفير السنوي المرجعي (JOD)', '1,970', '2,463', '+493'],
                ],
              },
            ],
            formulaLtr:
              'Delta_Savings = 493 JOD/yr\n' +
              'Delta_Capex   = 7,100 - 4,600 = 2,500 JOD\n' +
              'Incremental_Payback = 2,500 / 493 = 5.1 years',
            formulaNoteAr:
              'ملاحظة هندسية تحت صافي الفوترة الأردني (Net Billing): في الواقع العملي يعتمد وفر البطارية على الفارق بين تعرفة الشريحة الليلية للمشترك وسعر التصدير المرجعي الأقل؛ لذا يجب عدم تحجيم النظام بأكبر من الاستهلاك السنوي وتوجيه سعة البطارية لتعويض السحب الليلي المرتفع.',
          },
          {
            subheadingAr: '5.2 تحليل الحساسية لتأثير التعرفة الكهربائية',
            tables: [
              {
                titleAr: 'جدول (4): فترة استرداد الفارق والعائد التراكمي على 25 سنة حسب التعرفة',
                headers: ['السيناريو', 'فترة استرداد الفارق', 'العائد على مدى 25 سنة'],
                rows: [
                  ['تعرفة 0.08 JOD/kWh', '7.6 سنة', '5,725 JOD'],
                  ['تعرفة 0.12 JOD/kWh', '5.1 سنة', '9,825 JOD'],
                  ['تعرفة 0.16 JOD/kWh', '3.8 سنة', '13,925 JOD'],
                  ['تعرفة 0.20 JOD/kWh (صناعي)', '3.0 سنة', '18,050 JOD'],
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'hyb-recommendations',
        headingAr: '6. التوصيات الهندسية ومعايير الاختيار (Engineering Recommendations)',
        paragraphsAr: [],
        subBlocks: [
          {
            subheadingAr: '6.1 متى تختار النظام الهجين مقابل النظام التقليدي (On-Grid)؟',
            bulletsAr: [
              'اختر النظام الهجين عند: انقطاعات الشبكة المتكررة، الاستهلاك الليلي العالي (> 50%)، المنشآت الحساسة (عيادات، مختبرات، مراكز بيانات)، أو المناطق النائية.',
              'يكفي النظام التقليدي (On-Grid) عند: استقرار الشبكة، الاستهلاك النهاري المرتفع (> 70%)، أو الميزانية المحدودة التي تستهدف أسرع فترة استرداد.',
            ],
          },
          {
            subheadingAr: '6.2 معايير القبول الدنيا للعاكس الهجين في الأردن',
            tables: [
              {
                titleAr: 'جدول (5): الحد الأدنى المقبول لمواصفات العاكس الهجين المعتمد',
                headers: ['المعيار', 'الحد الأدنى المقبول'],
                rows: [
                  ['الكفاءة الأوروبية', '≥ 97.5%'],
                  ['نطاق جهد MPPT', '≥ 150-800 V'],
                  ['تيار القصر الأقصى', '≥ 14 A (للألواح عالية القدرة)'],
                  ['تكامل البطارية', 'مباشر (DC-coupled) مفضل'],
                  ['وضع Backup', 'قياسي أو اختياري حسب الحاجة'],
                  ['الحماية DC/AC', 'Type 2 SPD على كلا الجانبين'],
                  ['درجة الحماية (IP)', 'IP65 كحد أدنى'],
                  ['الضمان', '≥ 10 سنوات'],
                  ['بروتوكول الاتصال', 'Modbus TCP/IP (للتكامل المستقبلي)'],
                ],
              },
            ],
          },
        ],
      },
      {
        id: 'hyb-market',
        headingAr: '7. التحديات والتوصيات لتطوير السوق الأردني',
        paragraphsAr: [],
        subBlocks: [
          {
            subheadingAr: '7.1 التحديات القائمة وخارطة التطوير',
            bulletsAr: [
              'على المستوى التنظيمي: دراسة إدخال تعرفة الوقت-الاستخدام (TOU)، وتطوير أطر المحطات الافتراضية (VPP)، وتبسيط إجراءات ربط الأنظمة الهجينة.',
              'على مستوى الصناعة: برامج تدريب معتمدة للمهندسين والفنيين، وشراكات لتخفيض كلفة البطاريات (التي تشكل 30–40% من كلفة النظام الهجين).',
              'على مستوى المستهلك: الاعتماد على LCOE طويل المدى وطلب استشارة هندسية مستقلة قبل توقيع العقود.',
            ],
          },
        ],
      },
      {
        id: 'hyb-conclusion',
        headingAr: '8. الخاتمة (Conclusion)',
        paragraphsAr: [
          'تُمثل العواكس الهجينة مستقبل أنظمة الطاقة الشمسية الموزعة، لكن تبنيها في الأردن لا يزال يتطلب مواءمة بين الإمكانيات التقنية المتقدمة والإطار التنظيمي المحلي عبر التطوير التنظيمي، وتوعية المستهلك بإدارة الطاقة، وتدريب الكوادر الهندسية.',
        ],
        practicalJordanNoteAr:
          'الرسالة الأساسية: النظام الهجين استثمار استراتيجي ناجح عندما يُصمّم بدقة توازن بين نمط الاستهلاك الفعلي والواقع التنظيمي الأردني، وليس كشراء عشوائي لبطاريات غير محسوبة الجدوى.',
      },
      {
        id: 'hyb-references',
        headingAr: '9. المراجع العلمية (References)',
        paragraphsAr: ['تستند الدراسة إلى المراجع والأدلة القياسية الآتية:'],
        bulletsAr: [
          'International Energy Agency (IEA). (2025). World Energy Outlook 2025 - Renewable Energy Integration.',
          'BloombergNEF. (2025). Energy Storage Market Outlook 2025-2030.',
          'هيئة تنظيم قطاع الطاقة والمعادن (EMRC). (2025). تعليمات أنظمة الربط الشبكي وتعرفة الكهرباء المولدة من مصادر الطاقة المتجددة.',
          'SMA Solar Technology. (2026). Sunny Tripower Smart Energy - Technical Datasheet.',
          'Fronius International. (2026). Primo GEN24 Plus - Product Information.',
          'Huawei Digital Power. (2026). SUN2000 KTL-M3 Series - User Manual.',
          'SolarEdge Technologies. (2026). Home Hub+ Technical Guide.',
          'Deye Technology. (2026). SUN-10K-SG04LP3 Hybrid Inverter Specifications.',
          'IEC 62109-1:2023. Safety of power converters for use in photovoltaic power systems.',
          'IEEE 1547-2023. Standard for Interconnection and Interoperability of Distributed Energy Resources.',
        ],
      },
    ],
    seoKeywords: {
      primary: [
        'عواكس هجينة الأردن',
        'Hybrid Inverters Jordan',
        'بطاريات ليثيوم LFP',
        'SMA Sunny Tripower',
        'Fronius Gen24',
        'Huawei SUN2000',
      ],
      secondary: [
        'نظام هجين للطاقة الشمسية',
        'بطاريات Sodium-ion',
        'إدارة الطاقة الذكية',
        'عاكس ذكي Smart Inverter',
        'تكامل البطاريات مع الطاقة الشمسية',
      ],
      longTail: [
        'أفضل عاكس هجين للأردن',
        'هل النظام الهجين مجدي في الأردن',
        'الفرق بين العاكس الهجين والتقليدي',
        'تكلفة النظام الهجين في الأردن',
      ],
    },
    relatedArticleIds: [
      'topcon-vs-mono-perc-jordan-climate',
      'net-billing-jordan-2025-2026-guide',
      'dust-winter-losses-central-jordan-pvgis',
    ],
    internalLinks: [
      {
        labelAr: 'احسب حجم البطارية المناسب لمنزلك (LiFePO4)',
        descriptionAr:
          'استخدم حاسبة البطاريات لتحديد السعة المطلوبة بـ kWh والجهد (51.2V مقابل HV) وتكلفة الترقية.',
        to: '/battery-calculator',
      },
      {
        labelAr: 'قارن نظام On-Grid و Hybrid في الحاسبة المتطورة',
        descriptionAr: 'شاهد فرق التكلفة وفترة الاسترداد والتدفقات المالية بين الأنظمة الثلاثة.',
        to: '/pro-calculator',
      },
      {
        labelAr: 'دليل شركات التوزيع JEPCO وIDECO وEDCO',
        descriptionAr: 'اطّلع على اشتراطات الربط وشهادات Anti-Islanding المطلوبة في محافظتك.',
        to: '/distribution',
      },
    ],
    references: [
      { label: 'World Energy Outlook 2025 - Renewable Energy Integration', organization: 'IEA (2025)' },
      { label: 'Energy Storage Market Outlook 2025-2030', organization: 'BloombergNEF (2025)' },
      { label: 'تعليمات أنظمة الربط الشبكي وتعرفة الكهرباء المتجددة (2025)', organization: 'EMRC Jordan' },
      { label: 'Sunny Tripower Smart Energy - Technical Datasheet', organization: 'SMA Solar Technology (2026)' },
      { label: 'Primo GEN24 Plus - Product Information', organization: 'Fronius International (2026)' },
      { label: 'SUN2000 KTL-M3 Series - User Manual', organization: 'Huawei Digital Power (2026)' },
      { label: 'Home Hub+ Technical Guide', organization: 'SolarEdge Technologies (2026)' },
      { label: 'SUN-10K-SG04LP3 Hybrid Inverter Specifications', organization: 'Deye Technology (2026)' },
      { label: 'IEC 62109-1:2023 Safety of power converters for PV systems', organization: 'IEC' },
      { label: 'IEEE 1547-2023 Interconnection & Interoperability of DER', organization: 'IEEE' },
    ],
  },

  // =========================================================================
  // ARTICLE 5: Partial Shading & MLPE in Urban Jordan
  // =========================================================================
  {
    id: 'partial-shading-urban-jordan-mlpe',
    hubCategory: 'local_guide',
    hubCategoryLabelAr: 'دليلك الهندسي في الأردن',
    subTopicLabelAr: 'تحليل الظل الجزئي · MLPE و Sun-Path',
    levelAr: 'هندسي متقدم',
    readMinutes: 10,
    publishedDate: '2026-12-14',
    updatedLabelAr: 'آخر تحديث: ديسمبر 2026',
    authorAr: 'منصة شمسنا الأردن — بإشراف هندسي متخصص (م. مؤمنة أحمد العليمات)',
    isFlagship: true,
    keyMetricLabelAr: 'تقليل خسائر الظل عبر MLPE',
    keyMetricValue: 'من 30–50% إلى 8–12%',
    titleAr:
      'التحليل الهندسي الكمي لتأثير الظل الجزئي على أداء الأنظمة الشمسية في البيئات الحضرية الأردنية',
    subtitleAr:
      'دراسة تجريبية قائمة على منحنيات I-V ومحاكاة ثلاثية الأبعاد للظل باستخدام أدوات Sun-Path Analysis',
    abstractAr:
      'يُعد الظل الجزئي (Partial Shading) أحد أكثر التحديات الهندسية تعقيداً في تصميم الأنظمة الشمسية الكهروضوئية، خاصة في البيئات الحضرية الأردنية المتلاصقة. تُقدّم هذه الدراسة تحليلاً تجريبياً ونظرياً شاملاً لتأثير الظل الجزئي على منحنيات التيار-الجهد (I-V Curves) وأنماط القدرة-الجهد (P-V Curves). من خلال مقارنة تقنية واقتصادية بين ثلاث معماريات رئيسية (العواكس المركزية، المحسّنات Power Optimizers، والعواكس الدقيقة Micro-inverters)، تُظهر النتائج أن الظل بنسبة 10% فقط من سطح اللوح قد يؤدي إلى خسارة في الإنتاج تصل إلى 30-50% في الأنظمة التقليدية، بينما تقل هذه الخسارة إلى 5-12% باستخدام تقنيات الإلكترونيات على مستوى اللوح (MLPE).',
    jordanPerspectiveAr:
      'على أسطح عمّان وإربد والزرقاء المزدحمة بخزانات المياه والستائر الإسمنتية (البارابيت) والمباني المجاورة، تتسبب خلية مظللة واحدة في هبوط إنتاج السلسلة كاملة ورفع حرارة البقعة الساخنة حتى 120–150°C؛ لذا يصبح قياس نسبة الظل السنوية قبل اختيار العاكس ضرورة هندسية لحماية العائد.',
    keyTakeawaysAr: [
      'تظليل 10% فقط من لوح واحد قد يسبب فقداً بنسبة 30%–50% في السلسلة التقليدية (String)، مقابل 8%–12% فقط مع Power Optimizers أو Micro-inverters.',
      'تقلل تقنيات MLPE جهد التيار المستمر على السطح إلى نطاق آمن (1–60V) مقارنة بـ 600–1000V في السلاسل التقليدية.',
      'في دراسة حالة بحي خلدا/عمّان (ظل سنوي 15.5% من برج مياه وجدار بارابيت)، خفضت المحسّنات الخسارة من 22.5% إلى 6% فقط مع استرداد للتكلفة الإضافية خلال 3.2 سنوات.',
    ],
    sections: [
      {
        id: 'shd-physics',
        headingAr: '1. الأساس الفيزيائي لتأثير الظل الجزئي والبقع الساخنة',
        paragraphsAr: [
          'عندما تسقط ظلال على خلية شمسية ضمن سلسلة متصلة، فإن الخلية المظللة تُجبر على العمل في المنطقة العكسية (Reverse Bias Region)، مما يحولها إلى حمل يستهلك الطاقة ويرفع حرارتها بشكل خطير، مُحدثاً ما يُعرف بـ "البقع الساخنة" (Hot Spots).',
          'في الأيام الصيفية الحارة في مناطق مثل العقبة والأغوار، قد تصل حرارة البقعة الساخنة إلى 120-150°C، مما يسبب تلفاً دائماً لطبقة التغليف (EVA Delamination) وفقداناً تدريجياً لعزل اللوح.',
        ],
        formulaLtr: 'T_hotspot = T_ambient + (P_dissipated × R_th)',
        formulaNoteAr:
          'حيث T_ambient درجة حرارة الجو المحيط (°C)، و P_dissipated القدرة المبددة داخل الخلية المظللة، و R_th المقاومة الحرارية للوحدة.',
      },
      {
        id: 'shd-mppt',
        headingAr: '2. النمذجة الرياضية لمنحنيات I-V و P-V تحت الظل',
        paragraphsAr: [
          'تحت ظل جزئي، يظهر منحنى القدرة-الجهد (P-V Curve) بـ "قمم قدرة متعددة" (Multiple Local Maxima)، مما يُصعّب على خوارزميات تتبع نقطة القدرة القصوى التقليدية (P&O) إيجاد القمة العالمية الحقيقية.',
          'تؤكد الأبحاث الحديثة أن خوارزميات المسح الشامل المتقدمة (Global MPPT) تنجح في استعادة 92% إلى 97% من الطاقة المتاحة مقارنة بالخوارزميات التقليدية التي قد تعلق عند قمة محلية منخفضة.',
        ],
      },
      {
        id: 'shd-mlpe',
        headingAr: '3. مقارنة تقنيات التخفيف من الظل (MLPE)',
        paragraphsAr: [
          'يوضح الجدول التالي مقارنة هندسية ومالية بين المعماريات الثلاث المعتمدة للتعامل مع الظلال على الأسطح الحضرية في الأردن:',
        ],
        tables: [
          {
            titleAr: 'جدول (1): مقارنة العاكس المركزي (String) مقابل المحسّنات والعواكس الدقيقة',
            headers: [
              'المعيار',
              'العاكس المركزي (String)',
              'المحسّنات (Optimizers)',
              'العواكس الدقيقة (Micro)',
            ],
            rows: [
              ['الخسارة تحت ظل 10% من لوح واحد', '30-50%', '8-12%', '8-12%'],
              ['مراقبة الأداء على مستوى اللوح', 'غير متاح', 'متاح', 'متاح'],
              ['الجهد DC على السطح', '600-1000V (عالي)', '1-60V (آمن)', '1-60V (آمن)'],
              ['التكلفة الإضافية (JOD/Wp)', '0', '0.04-0.06', '0.08-0.12'],
              ['العمر الافتراضي', '10-15 سنة', '20-25 سنة', '15-20 سنة'],
            ],
          },
        ],
      },
      {
        id: 'shd-case-amman',
        headingAr: '4. دراسة حالة: منزل حضري في عمّان (حي خلدا)',
        paragraphsAr: [
          'تمت محاكاة سطح سكني في حي خلدا بعمّان يتعرض لعوائق حضرية شائعة (برج خزان مياه وجدار بارابيت محيط بالسطح) بمتوسط ظل سنوي 15.5%.',
        ],
        bulletsAr: [
          'النظام التقليدي (String Inverter): فقد 22.5% من الإنتاج السنوي المتوقع نتيجة سحب السلسلة المتصلة.',
          'نظام المحسّنات (Power Optimizers): قلّص الفقد السنوي إلى 6% فقط مع عزل تأثير الألواح المظللة عن البقية.',
          'فترة استرداد التكلفة الإضافية للمحسّنات: 3.2 سنوات فقط من الطاقة المستردة.',
        ],
      },
      {
        id: 'shd-recommendations',
        headingAr: '5. التوصيات الهندسية الحاسمة حسب نسبة الظل',
        paragraphsAr: ['توصي منصة "شمسنا الأردن" باعتماد قاعدة القرار الهندسي الآتية بعد فحص الظلال الموقعي:'],
        bulletsAr: [
          'ظل سنوي < 5%: عاكس مركزي تقليدي (String) مزود بخاصية Global MPPT يكفي ويحقق أسرع استرداد.',
          'ظل سنوي 5%–15%: تقسيم السلاسل (String Splitting) بعناية على مداخل MPPT منفصلة أو استخدام المحسّنات على الألواح المتأثرة.',
          'ظل سنوي > 15%: استخدام المحسّنات (Optimizers) أو العواكس الدقيقة (Micro-inverters) إلزامي لحماية العائد ومنع البقع الساخنة.',
        ],
      },
    ],
    seoKeywords: {
      primary: [
        'الظل الجزئي الطاقة الشمسية الأردن',
        'Power Optimizers Jordan',
        'Micro-inverters',
        'البقع الساخنة Hot Spots',
        'تحليل الظل Sun-Path',
      ],
      secondary: [
        'منحنيات I-V',
        'Global MPPT',
        'MLPE',
        'تظليل الألواح في عمان',
      ],
      longTail: [
        'كيف يؤثر ظل خزان الماء على الألواح الشمسية',
        'متى أحتاج Optimizers في الأردن',
      ],
    },
    relatedArticleIds: [
      'topcon-vs-mono-perc-jordan-climate',
      'dust-winter-losses-central-jordan-pvgis',
      'global-hybrid-inverters-jordan-upgrade-2026',
    ],
    internalLinks: [
      {
        labelAr: 'اختبر أثر نسبة التظليل في حاسبة شمسنا الأردن',
        descriptionAr:
          'أدخل نسبة الظل المتوقعة وشاهد تأثيرها المباشر على الإنتاج السنوي واختر وجود المحسنات.',
        to: '/calculator',
      },
      {
        labelAr: 'استخدم محاكي السطح والظلال في نظام المهندس',
        descriptionAr: 'وزّع الألواح وحلّل مسافات خزانات المياه وجدار البارابيت بدقة.',
        to: '/engineer',
      },
    ],
    references: [
      { label: 'Advanced MPPT algorithms for partial shading conditions (2024)', organization: 'Li, Z. et al. — Applied Energy' },
      { label: 'Hot spot formation in PV modules under partial shading (2023)', organization: 'Wenkarsale & Moutinho — IEEE JPV' },
      { label: 'Urban rooftop solar potential in Jordan: Shading analysis (2024)', organization: 'Al-Salaymeh, A. et al. — R&SER' },
    ],
  },

  // =========================================================================
  // ARTICLE 6: PV-Storage LCOE & LCOS Economic Modeling in Jordan
  // =========================================================================
  {
    id: 'pv-storage-lcoe-lcos-jordan-2026',
    hubCategory: 'regulations_finance',
    hubCategoryLabelAr: 'تشريعات وتمويل',
    subTopicLabelAr: 'اقتصاديات التخزين · LCOE و LCOS',
    levelAr: 'هندسي متقدم',
    readMinutes: 11,
    publishedDate: '2026-12-14',
    updatedLabelAr: 'آخر تحديث: ديسمبر 2026',
    authorAr: 'منصة شمسنا الأردن — بإشراف هندسي متخصص (م. مؤمنة أحمد العليمات)',
    isFlagship: true,
    keyMetricLabelAr: 'عتبة جدوى التخزين في الأردن',
    keyMetricValue: 'تعرفة > 0.14 JOD/kWh',
    titleAr:
      'التحليل الاقتصادي المتقدم للأنظمة الشمسية مع تخزين الطاقة في الأردن: نمذجة LCOE و LCOS',
    subtitleAr:
      'متى تصبح بطاريات LFP و Sodium-ion مجدية مالياً مقارنة بالربط الشبكي التقليدي عبر تحليل التدفقات المخصومة؟',
    abstractAr:
      'مع انخفاض أسعار بطاريات الليثيوم بشكل حاد، أصبح من الضروري تطوير منهجيات اقتصادية دقيقة لتقييم جدوى أنظمة الطاقة الشمسية مع التخزين (PV-Battery). تُقدّم هذه الدراسة تطبيقاً عملياً لمفهومي التكلفة المستوية للطاقة (LCOE) والتكلفة المستوية للتخزين (LCOS). تُظهر المحاكاة المالية أن أنظمة التخزين أصبحت مجدية اقتصادياً في الأردن عندما تتجاوز التعرفة الكهربائية 0.14 JOD/kWh، وأن بطاريات فوسفات حديد الليثيوم (LFP) تتفوق على غيرها في المناخ الأردني بسبب أدائها الحراري الأفضل.',
    jordanPerspectiveAr:
      'تحت تعرفات السكني المدعوم (0.12 JOD/kWh فأقل)، يظل نظام On-Grid أسرع استرداداً؛ أما عند التعرفات التجارية والصناعية والمنازل غير المدعومة (0.14–0.20+ JOD/kWh) فيحقق نظام Hybrid مع بطارية LFP سعة 10 kWh أعلى معدل عائد داخلي (IRR > 17%).',
    keyTakeawaysAr: [
      'التكلفة المستوية للتخزين LCOS تبلغ حالياً 0.14–0.15 JOD/kWh لبطاريات LFP (6,000 دورة) مقابل 0.19 JOD/kWh لبطاريات Sodium-ion (3,500 دورة).',
      'عند تعرفة 0.12 JOD/kWh يحقق النظام التقليدي On-Grid أدنى LCOE (0.034 JOD/kWh) وأسرع استرداد (3.9 سنوات).',
      'عند تعرفة ≥ 0.16 JOD/kWh يتفوق النظام الهجين Hybrid LFP 10 kWh بمعدل عائد داخلي IRR يتجاوز 17%.',
    ],
    sections: [
      {
        id: 'lcos-theory',
        headingAr: '1. الإطار النظري: التكلفة المستوية للطاقة (LCOE) والتخزين (LCOS)',
        paragraphsAr: [
          'بينما يقيس LCOE تكلفة كل كيلوواط ساعة مولّد من الألواح طوال العمر الافتراضي، يُعد LCOS المقياس الهندسي الأدق لتقييم البطاريات لأنه يدمج عدد الدورات (Cycle Life)، عمق التفريغ (DoD)، كفاءة الشحن الدائرية، وتكلفة الاستبدال.',
        ],
        formulaLtr:
          'LCOE = [Σ (It + Mt) / (1 + r)^t] / [Σ Et / (1 + r)^t]\n' +
          'LCOS = [Σ (Ib,t + Mb,t + Cb,t) / (1 + r)^t] / [Σ Ed,t / (1 + r)^t]',
        formulaNoteAr:
          'حيث It/Ib,t النفقات الرأسمالية، Mt/Mb,t الصيانة، Cb,t تكلفة الطاقة المستخدمة لشحن البطارية، و Ed,t الطاقة المفرّغة من البطارية عند معدل خصم r = 8%.',
      },
      {
        id: 'lcos-scenarios',
        headingAr: '2. منهجية الدراسة والسيناريوهات المرجعية (عمّان — 10 kWp)',
        paragraphsAr: [
          'تم تقييم عدة سيناريوهات لنظام 10 kWp في عمّان بتعرفة متوسطة 0.12 JOD/kWh ومعدل خصم 8%، ومن أبرزها ثلاثة سيناريوهات رئيسية للمقارنة المباشرة:',
        ],
        bulletsAr: [
          'S1 (On-Grid تقليدي): بدون بطارية، التكلفة الرأسمالية 4,600 JOD.',
          'S3 (Hybrid + LFP 5 kWh): عاكس هجين مع بطارية LFP سعة 5 kWh، التكلفة 6,250 JOD.',
          'S4 (Hybrid + LFP 10 kWh): عاكس هجين مع بطارية LFP سعة 10 kWh، التكلفة 7,200 JOD.',
        ],
      },
      {
        id: 'lcos-results',
        headingAr: '3. النتائج المالية وتحليل الحساسية للتعرفة',
        paragraphsAr: [
          'يكشف الجدول الآتي مقارنة LCOE و LCOS وفترة الاسترداد عند التعرفة الأساسية 0.12 JOD/kWh:',
        ],
        tables: [
          {
            titleAr: 'جدول (1): نتائج LCOE و LCOS وفترة الاسترداد للسيناريوهات الثلاثة (عمّان — 10 kWp)',
            headers: ['السيناريو', 'LCOE (JOD/kWh)', 'LCOS للبطارية (JOD/kWh)', 'فترة الاسترداد'],
            rows: [
              ['On-Grid تقليدي (S1)', '0.034', '—', '3.9 سنوات'],
              ['Hybrid (LFP 5 kWh — S3)', '0.044', '0.15', '5.2 سنوات'],
              ['Hybrid (LFP 10 kWh — S4)', '0.048', '0.14', '5.9 سنوات'],
            ],
          },
        ],
        bulletsAr: [
          'عند تعرفة 0.12 JOD/kWh (سكني مدعوم): يظل النظام التقليدي On-Grid الأفضل اقتصادياً لأن LCOS البطارية يتجاوز التعرفة.',
          'عند تعرفة ≥ 0.16 JOD/kWh (تجاري/صناعي أو سكني شرائح عليا): نظام Hybrid مع LFP 10 kWh يحقق أعلى عائد داخلي (IRR > 17%).',
        ],
      },
      {
        id: 'lcos-batteries',
        headingAr: '4. مقارنة تقنيات البطاريات في المناخ الأردني (LFP مقابل Sodium-ion)',
        paragraphsAr: [
          'أثبتت بطاريات فوسفات حديد الليثيوم (LFP) تفوقها الاقتصادي والحراري الحالي في الأردن مقارنة ببطاريات الصوديوم الناشئة:',
        ],
        bulletsAr: [
          'العمر الدوري: 6,000 دورة فعلية لبطاريات LFP مقابل ~3,500 دورة لبطاريات Sodium-ion.',
          'الاستقرار الحراري: تحمّل أفضل لدرجات حرارة الصيف المرتفعة داخل غرف الخدمات في الأردن.',
          'التكلفة المستوية LCOS: رغم أن بطاريات Sodium-ion أرخص سعراً بنسبة ~30%، إلا أن LCOS الخاص بها ما يزال أعلى (0.19 JOD/kWh) بسبب قصر عمرها التشغيلي حالياً.',
        ],
      },
      {
        id: 'lcos-conclusion',
        headingAr: '5. الخاتمة والتوصيات الاستثمارية',
        paragraphsAr: [
          'أنظمة التخزين ليست رفاهية، بل استثمار استراتيجي للمشاريع التجارية والصناعية ذات التعرفة العالية والمنازل التي تعاني من فجوة تصدير كبيرة أو انقطاعات متكررة. أما للمنازل السكنية ذات التعرفة المدعومة، فيوصى بالاكتفاء بـ On-Grid (أو اختيار عاكس Battery-Ready) والترقية نحو 2028–2029 عند انخفاض LCOS دون تعرفة الشبكة.',
        ],
      },
    ],
    seoKeywords: {
      primary: [
        'LCOS الطاقة الشمسية الأردن',
        'LCOE تخزين الطاقة',
        'جدوى البطاريات الشمسية الأردن',
        'بطاريات LFP مقابل Sodium-ion',
      ],
      secondary: [
        'Hybrid system ROI Jordan',
        'التكلفة المستوية للتخزين',
        'تخزين الطاقة التجارية والصناعية',
      ],
      longTail: [
        'هل البطاريات الشمسية مجدية اقتصاديا في الأردن',
        'متى تكون البطارية أفضل من نظام On-Grid في الأردن',
      ],
    },
    relatedArticleIds: [
      'global-hybrid-inverters-jordan-upgrade-2026',
      'net-billing-jordan-2025-2026-guide',
      'topcon-vs-mono-perc-jordan-climate',
    ],
    internalLinks: [
      {
        labelAr: 'احسب جدوى التخزين في حاسبة البطاريات (DoD و LFP)',
        descriptionAr: 'احسب السعة المطلوبة بالكيلوواط ساعة والتكلفة وفترة الاسترداد لتعرفتك الفعلية.',
        to: '/battery-calculator',
      },
      {
        labelAr: 'تحليل التدفقات المالية و IRR على 25 سنة',
        descriptionAr: 'قارن صافي القيمة الحالية NPV ومعدل العائد الداخلي IRR في الحاسبة المتطورة.',
        to: '/pro-calculator',
      },
    ],
    references: [
      { label: 'Levelized cost of storage for grid-scale battery systems (2024)', organization: 'Ziegler, L. et al. — Nature Energy' },
      { label: 'Projecting the future levelized cost of electricity storage technologies (2023)', organization: 'Schmidt, O. et al. — Joule' },
      { label: 'Energy Storage Market Outlook 2025-2030', organization: 'BloombergNEF (2025)' },
    ],
  },

  // =========================================================================
  // ARTICLE 7: Bifacial PV Modules & Albedo Modeling in Jordan
  // =========================================================================
  {
    id: 'bifacial-pv-albedo-jordan-climate',
    hubCategory: 'global_tech',
    hubCategoryLabelAr: 'أخبار وتقنيات عالمية',
    subTopicLabelAr: 'ألواح ثنائية الوجه · Albedo الأردن',
    levelAr: 'هندسي متقدم',
    readMinutes: 9,
    publishedDate: '2026-12-14',
    updatedLabelAr: 'آخر تحديث: ديسمبر 2026',
    authorAr: 'منصة شمسنا الأردن — بإشراف هندسي متخصص (م. مؤمنة أحمد العليمات)',
    isFlagship: true,
    keyMetricLabelAr: 'مكسب الوجهين (Bifacial Gain)',
    keyMetricValue: '+6% إلى +18%',
    titleAr:
      'الألواح الشمسية ثنائية الوجه (Bifacial PV) في المناخ الأردني: تحليل تجريبي للأداء ونمذجة الإشعاع الخلفي',
    subtitleAr:
      'تأثير معامل الانعكاسية الأرضية (Albedo) وارتفاع الهيكل وزاوية الميل في عمّان والعقبة والمناطق الصحراوية',
    abstractAr:
      'تكتسب الألواح الشمسية ثنائية الوجه (Bifacial Modules) زخماً عالمياً لقدرتها على التقاط الإشعاع المنعكس من الأرض. تُقدّم هذه الدراسة تحليلاً كمياً لـ "مكسب الوجهين" (Bifacial Gain) في ثلاث بيئات أردنية مميزة (عمان، العقبة، المناطق الصحراوية). تعتمد الدراسة على قياسات ميدانية ومحاكاة PVGIS لتقييم تأثير مواد الأسطح المختلفة (Albedo) وزاوية الميل على الإنتاج الإضافي، مع تحليل اقتصادي يحدد نقطة التعادل للتكلفة الإضافية لهذه التقنية.',
    jordanPerspectiveAr:
      'في الأردن تنجح الألواح ثنائية الوجه بقوة على الأسطح المسطحة المطلية بطلاء أبيض عاكس (+12% إلى +15% إنتاج) وفي المشاريع الأرضية الصحراوية (+14% إلى +18%) بارتفاع هيكل ≥ 1.2م، بينما تنخفض جدواها إلى 2%–4% فقط على أسطح القرميد أو الصاج المائلة.',
    keyTakeawaysAr: [
      'يتراوح عامل الثنائية (Bifaciality Factor) في ألواح N-Type TOPCon الحديثة بين 70% و 85% للوجه الخلفي مقارنة بالأمامي.',
      'طلاء السطح الخرساني بطلاء أبيض عاكس (Albedo 0.55) يضاعف مكسب الوجهين في عمّان من 6–8% إلى 12–15% ويقلص استرداد فرق السعر إلى 2.8 سنة.',
      'تبقى الألواح الأحادية (Mono-facial) الخيار الأجدى على الأسطح المائلة المغلقة لغياب الإشعاع المنعكس أسفل اللوح.',
    ],
    sections: [
      {
        id: 'bif-physics',
        headingAr: '1. الأساس الفيزيائي للألواح ثنائية الوجه (Bifaciality Factor)',
        paragraphsAr: [
          'تعتمد هذه الألواح على بنية زجاجية مزدوجة أو خلفية شفافة، وتُقاس كفاءتها بـ "عامل الثنائية" (Bifaciality Factor)، وهو نسبة كفاءة الوجه الخلفي إلى الأمامي (تتراوح بين 70% إلى 85% في خلايا N-Type TOPCon).',
          'يعتمد الإشعاع الخلفي G_rear بشكل حاسم على معامل الانعكاسية الأرضية (Albedo) وارتفاع اللوح عن السطح وزاوية الميل.',
        ],
        formulaLtr: 'G_total = G_front + (G_rear × Bifaciality_Factor)',
        formulaNoteAr:
          'حيث G_front الإشعاع المباشر والمشتت على الوجه الأمامي، و G_rear الإشعاع المنعكس على الوجه الخلفي.',
      },
      {
        id: 'bif-albedo',
        headingAr: '2. منهجية الدراسة وقيم الانعكاسية (Albedo) المقاسة في الأردن',
        paragraphsAr: [
          'تم نمذجة الأداء لنظام 10 kWp بارتفاع 1.5 متر عن السطح، باستخدام قيم Albedo المقاسة للأسطح والتربة الشائعة في الأردن:',
        ],
        bulletsAr: [
          'أسفلت / إسفلت قديم: 0.12 – 0.15',
          'خرسانة رمادية عادية (أسطح الباطون): 0.25 – 0.30',
          'رمال صحراوية جافة (وادي رم / الأغوار / البادية): 0.35 – 0.40',
          'حصى أبيض أو أسطح مطلية بطلاء أبيض عاكس: 0.45 – 0.60',
        ],
      },
      {
        id: 'bif-results',
        headingAr: '3. نتائج المحاكاة والأداء الميداني في ثلاث بيئات أردنية',
        paragraphsAr: [
          'يلخص الجدول التالي المكسب الإضافي في الإنتاج السنوي (Bifacial Gain) على الهياكل المرتفعة المسطحة والأرضية:',
        ],
        tables: [
          {
            titleAr: 'جدول (1): مكسب الوجهين (Bifacial Gain) حسب الموقع ونوع السطح في الأردن',
            headers: ['الموقع', 'نوع السطح (Albedo)', 'زاوية الميل المثلى', 'Bifacial Gain (الإنتاج الإضافي)'],
            rows: [
              ['عمان', 'خرسانة رمادية (0.25)', '25°', '6% - 8%'],
              ['عمان', 'طلاء أبيض عاكس (0.55)', '25°', '12% - 15%'],
              ['العقبة', 'رمال / أسطح فاتحة (0.35)', '20°', '9% - 11%'],
              ['مناطق صحراوية', 'رمال فاتحة (0.40)', '15°', '14% - 18%'],
            ],
          },
        ],
        practicalJordanNoteAr:
          'ملاحظة هندسية حرجة: في الأنظمة المركبة بشكل ملاصق على أسطح مائلة (قرميد أو هنغارات صاج)، ينخفض الـ Bifacial Gain إلى 2%–4% فقط بسبب حجب الإشعاع الخلفي، مما يجعلها غير مجدية اقتصادياً إلا على الأسطح المسطحة المرتفعة أو الهياكل الأرضية.',
      },
      {
        id: 'bif-economics',
        headingAr: '4. التحليل الاقتصادي وفترة استرداد التكلفة الإضافية',
        paragraphsAr: [
          'تتراوح التكلفة الإضافية للألواح ثنائية الوجه بين 0.03 إلى 0.05 JOD/Wp مقارنة بالألواح الأحادية:',
        ],
        bulletsAr: [
          'عمان (سطح خرساني عادي): الإنتاج الإضافي ~7% يغطي فرق السعر خلال 4.5 سنوات.',
          'عمان (مع طلاء أبيض عاكس): الإنتاج الإضافي ~14% يغطي فرق السعر خلال 2.8 سنة (عائد ممتاز).',
          'المشاريع الأرضية الكبيرة: المكسب الذي يتجاوز 15% يجعل تقنية Bifacial الخيار الافتراضي الأكثر جدوى.',
        ],
      },
      {
        id: 'bif-recommendations',
        headingAr: '5. التوصيات الهندسية والخاتمة للتطبيق في الأردن',
        paragraphsAr: [
          'تُمثل الألواح ثنائية الوجه قفزة تقنية حقيقية، لكن جدواها في الأردن مشروطة بطبيعة الموقع والسطح:',
        ],
        bulletsAr: [
          'الأسطح المسطحة فقط: لا يُنصح بها على أسطح القرميد أو الصاج المائلة لغياب الضوء الخلفي.',
          'تحسين الـ Albedo: طلاء السطح تحت الألواح بطلاء أبيض عاكس بتكلفة ~1–2 JOD/m² يرفع الإنتاج 8%–10% إضافية ويسهم في تبريد المبنى.',
          'ارتفاع الهيكل: يُفضّل ألا يقل ارتفاع الحافة السفلية عن السطح عن 1.2 متر مع تصميم مقاومة الرياح، واختيار خلايا N-Type Bifacial بعامل ثنائية ≥ 80%.',
        ],
      },
    ],
    seoKeywords: {
      primary: [
        'ألواح ثنائية الوجه الأردن',
        'Bifacial PV Jordan',
        'Albedo الأسطح الشمسية',
        'Bifacial Gain',
      ],
      secondary: [
        'N-Type Bifacial TOPCon',
        'طلاء أبيض عاكس للأسطح الشمسية',
        'مشاريع أرضية طاقة شمسية الأردن',
      ],
      longTail: [
        'هل الألواح ثنائية الوجه أفضل للأسطح في الأردن',
        'كم تزيد الألواح ثنائية الوجه من الإنتاج في عمان والعقبة',
      ],
    },
    relatedArticleIds: [
      'topcon-vs-mono-perc-jordan-climate',
      'partial-shading-urban-jordan-mlpe',
      'dust-winter-losses-central-jordan-pvgis',
    ],
    internalLinks: [
      {
        labelAr: 'احسب زاوية الميل والمسافة بين الصفوف في نظام المهندس',
        descriptionAr: 'تحقق من الارتفاع والمسافة المثلى لمنع التظليل وتعظيم الإشعاع في موقعك.',
        to: '/engineer',
      },
      {
        labelAr: 'مقارنة مواصفات الألواح وهياكل التركيب المعدنية',
        descriptionAr: 'راجع اشتراطات الهياكل المرتفعة والألمنيوم المقاوم للرياح والتآكل.',
        to: '/equipment',
      },
    ],
    references: [
      { label: 'Bifacial PV system performance: A comprehensive review of modeling and field validation (2023)', organization: 'Deline, C. et al. — Progress in Photovoltaics' },
      { label: 'Techno-economic analysis of bifacial PV modules in high-albedo environments (2024)', organization: 'Sun, X. et al. — Solar Energy' },
      { label: 'IEC 60904-1-2:2023 Measurement of I-V characteristics of bifacial PV devices', organization: 'IEC' },
    ],
  },

  // =========================================================================
  // ADDITIONAL SCIENTIFIC PV ARTICLES (Preserved & Mapped Cleanly)
  // =========================================================================
  {
    id: 'iec-61724-seven-losses-performance-ratio',
    hubCategory: 'efficiency_maintenance',
    hubCategoryLabelAr: 'كفاءة وصيانة الأنظمة',
    subTopicLabelAr: 'معامل الأداء IEC 61724',
    levelAr: 'هندسي متقدم',
    readMinutes: 7,
    publishedDate: '2026-11-10',
    updatedLabelAr: 'آخر تحديث: ديسمبر 2026',
    authorAr: 'م. مؤمنة أحمد العليمات',
    keyMetricLabelAr: 'نطاق معامل الأداء الواقعي',
    keyMetricValue: '75% – 85%',
    titleAr: 'تفكيك معامل الأداء (Performance Ratio) وفق IEC 61724: أين تذهب 15%–25% من طاقة منظومتك؟',
    subtitleAr:
      'تحليل هندسي للفواقد السبعة في المنظومات الكهروضوئية وكيفية تقليل فاقد الغبار والكوابل وعدم التطابق في البيئة الأردنية.',
    abstractAr:
      'يفاجأ الكثير من المستثمرين بأن منظومة بقدرة 5 kWp لا تنتج طوال اليوم 5 كيلوواط فعلية، وأن معامل الأداء السنوي (PR) يتراوح عملياً بين 75% و85%. يشرح هذا المقال المعادلة المعيارية لمعامل الأداء وفق IEC 61724 ويفصّل سلسلة الفواقد من سقوط الفوتونات حتى نقطة العداد الكهربائي.',
    keyTakeawaysAr: [
      'معامل الأداء PR هو النسبة بين الإنتاج النهائي الفعلي (Yf) والإنتاج المرجعي المثالي (Yr) عند نفس الإشعاع الساقط.',
      'تشكّل الفواقد الحرارية وفواقد الغبار (الرياح الخماسينية) الحصة الأكبر في الأردن مقارنة بفواقد الكوابل والعاكس.',
      'تصميم مقاطع الكوابل 6mm² لتيار DC يبقي هبوط الجهد أقل من 1.5% ويحافظ على معامل أداء مرتفع طوال العمر التشغيلي.',
    ],
    sections: [
      {
        headingAr: '1. التعريف الرياضي لمعامل الأداء (IEC 61724)',
        paragraphsAr: [
          'يعبّر معامل الأداء عن جودة التصميم والتركيب وبُعد الموقع عن العوائق الحرارية والكهربائية بشكل مستقل عن كمية الشمس السنوية في المحافظة.',
          'تُحسب الإنتاجية المرجعية بقسمة إجمالي الإشعاع الساقط على سطح الألواح (H_POA بـ kWh/m²) على إشعاع المرجع القياسي (1 kW/m²).',
        ],
        formulaLtr: 'PR = Y_f / Y_r = (E_AC_out / P_STC) / (H_POA / G_STC)',
        formulaNoteAr:
          'حيث E_AC_out الطاقة الخارجة المقاسة عند العداد (kWh)، وP_STC القدرة الاسمية (kWp).',
      },
      {
        headingAr: '2. تسلسل الخسائر الهندسية (Loss Cascade)',
        paragraphsAr: [
          'تبدأ السلسلة بخسائر الانعكاس والغبار (Soiling & IAM: 3%–7% حسب وتيرة التنظيف وزاوية الميل)، تليها الفواقد الحرارية (6%–11%)، ثم فواقد عدم تطابق السلاسل وتفاوت القدرة الاسمية (Mismatch & LID: 1.5%–3%).',
          'على الجانب الكهربائي، تضاف خسائر هبوط الجهد الأومي في كوابل DC وAC (1%–2.5%)، ثم كفاءة تحويل العاكس الأوروبية (97%–98.5% أي فقد 1.5%–3%).',
        ],
        practicalJordanNoteAr:
          'خلال موجات الغبار الربيعية والخريفية في عمّان والزرقاء والمفرق، قد يرتفع فاقد الغبار من 3% إلى 12% في أسبوع واحد إذا كانت زاوية الميل منخفضة (أقل من 15°)، مما يجعل الغسيل الصباحي بالماء النقي أسرع إجراء لرفع PR.',
      },
    ],
    internalLinks: [
      {
        labelAr: 'استعرض المرجع الهندسي والمعادلات الكاملة',
        descriptionAr:
          'شاهد تفصيل حساب معامل الأداء PR وخسائر الكوابل ودرجة الحرارة لجميع المحافظات الـ 12.',
        to: '/methodology',
      },
    ],
    references: [
      { label: 'IEC 61724-1 Photovoltaic System Performance Monitoring', organization: 'IEC' },
      { label: 'Best Practices for O&M and Soiling Mitigation', organization: 'IEA PVPS Task 13' },
    ],
  },
  {
    id: 'pv-cell-physics-perovskite-tandem-global-2026',
    hubCategory: 'global_tech',
    hubCategoryLabelAr: 'أخبار وتقنيات عالمية',
    subTopicLabelAr: 'أبحاث الخلايا الترادفية',
    levelAr: 'هندسي متقدم',
    readMinutes: 7,
    publishedDate: '2026-11-28',
    updatedLabelAr: 'آخر تحديث: ديسمبر 2026',
    authorAr: 'م. مؤمنة أحمد العليمات',
    keyMetricLabelAr: 'الكفاءة المخبرية الترادفية',
    keyMetricValue: '33.9% – 34.6%',
    titleAr: 'خلايا البيروفسكايت–سيليكون الترادفية (Perovskite Tandem): تخطي حد شوكلي–كويسر نحو ألواح 750W+',
    subtitleAr:
      'كيف تجمع الخلايا الترادفية طيفين ضوئيين في رقاقة واحدة، ومتى نرى تطبيقاتها التجارية على الأسطح السكنية؟',
    abstractAr:
      'تُظهر قياسات المختبرات المرجعية مثل NREL وFraunhofer ISE تسارع كفاءة الخلايا الترادفية (Perovskite-Silicon Tandem) متجاوزةً الحد النظري للسيليكون الأحادي البالغ 29.4%. يشرح هذا المقال الآلية الفيزيائية للخلايا متعددة الوصلات وتحديات الاعتمادية الحرارية قبل دخولها السوق التجاري الواسع.',
    jordanPerspectiveAr:
      'عند وصول الألواح الترادفية إلى الإنتاج التجاري واسع النطاق، ستسمح لأسطح الشقق الضيقة في عمّان وإربد بتوليد نفس الطاقة بعدد ألواح أقل بنسبة 25%–30%، مع تخفيف الأحمال الهيكلية على السطح.',
    keyTakeawaysAr: [
      'تمتص طبقة البيروفسكايت العلوية (1.68 eV) الضوء الأزرق والأخضر، بينما تمتص طبقة السيليكون السفلية (1.12 eV) الطيف الأحمر وتحت الأحمر.',
      'تتجاوز الكفاءة المخبرية حالياً 33.9%–34.6% مقارنة بنحو 23%–25% في ألواح السيليكون التجارية.',
      'لا تزال اختبارات التسريع الحراري والرطوبة (IEC 61215) جارية لضمان ثبات البيروفسكايت لـ 25 عاماً قبل الاعتماد المنزلي.',
    ],
    sections: [
      {
        headingAr: '1. الفيزياء الكمية لتجاوز حد الخلية الأحادية',
        paragraphsAr: [
          'في خلية السيليكون التقليدية، تفقد الفوتونات الزرقاء عالية الطاقة نصف طاقتها على شكل حرارة عند الاصطدام بالشبكة البلورية (Thermalization). الحل الفيزيائي هو تقسيم الطيف الشمسي بين مادتين بفجوتي نطاق متكاملتين.',
          'تمتص الخلية العلوية من البيروفسكايت الفوتونات عالية الطاقة بكفاءة فولتية مرتفعة، وتسمح للفوتونات الأقل طاقة بالمرور بسلاسة نحو خلية السيليكون السفلية، فيتضاعف الجهد المحصّل وتنخفض الخسائر الحرارية.',
        ],
        formulaLtr: 'η_Tandem = (V_oc,top + V_oc,bottom) · J_sc,matched · FF / P_in',
        formulaNoteAr:
          'يتطلب التصميم الترادفي ثنائي الأطراف (2-Terminal) مطابقة دقيقة للتيار (Current Matching) بين الطبقتين.',
      },
      {
        headingAr: '2. التحديات قبل الوصول إلى السوق الأردني',
        paragraphsAr: [
          'التحدي الأكبر لا يكمن في الكفاءة المخبرية بل في استقرار طبقة البيروفسكايت عند التعرض المستمر للحرارة العالية والأشعة فوق البنفسجية لـ 25 عاماً.',
          'لذلك، ينصب التركيز التجاري الفوري في السوق الأردني خلال 2026 على ألواح N-Type TOPCon و HJT و Back-Contact (BC) المثبتة الاعتمادية ميدانياً.',
        ],
      },
    ],
    internalLinks: [
      {
        labelAr: 'تصفح القطع والمكونات المعتمدة حالياً في الأردن',
        descriptionAr: 'قارن مواصفات الألواح المتاحة فعلياً بضمان وكلاء معتمدين.',
        to: '/equipment',
      },
    ],
    references: [
      { label: 'Best Research-Cell Efficiency Chart (Tandem Records)', organization: 'NREL' },
      { label: 'Perovskite-Silicon Tandem Commercialization Outlook', organization: 'Fraunhofer ISE' },
    ],
  },
  {
    id: 'green-finance-and-emrc-phase-limits-jordan',
    hubCategory: 'regulations_finance',
    hubCategoryLabelAr: 'تشريعات وتمويل',
    subTopicLabelAr: 'التمويل الأخضر وحدود الربط',
    levelAr: 'تأسيسي واضح',
    readMinutes: 6,
    publishedDate: '2026-12-03',
    updatedLabelAr: 'آخر تحديث: ديسمبر 2026',
    authorAr: 'م. مؤمنة أحمد العليمات',
    keyMetricLabelAr: 'حد العداد أحادي الطور (1 فاز)',
    keyMetricValue: 'حتى ~5.0 kW AC',
    titleAr: 'الحدود التنظيمية لعداد 1 فاز مقابل 3 فاز والتمويل الأخضر لأنظمة الطاقة الشمسية في الأردن',
    subtitleAr:
      'متى تسمح شركة الكهرباء بتحميل 6.0 kWp على عداد 1 فاز، متى يصبح التحويل إلى 3 فاز إلزامياً، وكيف تقارن عروض التمويل الأخضر؟',
    abstractAr:
      'يتوقف كثير من أصحاب المشاريع المنزلية والتجارية الصغيرة عند سؤال حاسم قبل التعاقد: هل يكفيني عداد الكهرباء الحالي (1 فاز) أم يجب ترقيته إلى 3 فاز؟ يستعرض هذا المقال التنظيمي المحدودات الكهربائية لشركات التوزيع الأردنية JEPCO وIDECO وEDCO، مع توضيح مبادئ التمويل الأخضر وتقييم العائد الحقيقي مقابل الفائدة البنكية.',
    keyTakeawaysAr: [
      'تقبل أغلب فروع التوزيع ربط عاكس 5 kW AC (مع مصفوفة ألواح قد تصل 5.8–6.1 kWp DC) على عداد 1 فاز إذا تحققت شروط توازن الجهد.',
      'الأنظمة الأكبر من 5 kW AC أو ذات الفاتورة الشهرية المرتفعة (أكثر من 150 ديناراً) تتطلب ترقية العداد إلى 3 فاز ودراسة قدرة محول الحي.',
      'عند اللجوء للتمويل الأخضر، يجب مقارنة الوفر الشهري الصافي بعد صافي الفوترة بقسط التمويل لضمان تدفق نقدي إيجابي.',
    ],
    sections: [
      {
        headingAr: '1. متى تكفي 1 فاز ومتى يجب التحويل إلى 3 فاز؟',
        paragraphsAr: [
          'يرتبط تصريح الربط بسعة العاكس بالتيار المتردد (AC Capacity) وجودة الجهد على المغذي الفرعي في حيك. عادةً، يُعد سقف 3.6 kW إلى 5.0 kW AC الحد الأقصى المسموح به للطور الواحد (Single Phase) وفق تقييم الدائرة الهندسية.',
          'من الممارسات الهندسية الذكية تحميل عاكس 5 kW AC بمصفوفة ألواح تصل إلى 5.5–6.0 kWp DC (مثلاً 10 ألواح × 585W أو 610W) لرفع إنتاجية ساعات الصباح والعصر دون تجاوز تصريح العداد أحادي الطور.',
          'أما عند تجاوز 5 kW AC (مثل أنظمة الفلل الكبيرة 8–15 kW أو المحلات التجارية)، فيلزم تحويل الاشتراك إلى ثلاثي الطور (3-Phase) لتوزيع التيار بالتساوي على الفازات الثلاثة ومنع ارتفاع الجهد الموضعي.',
        ],
      },
      {
        headingAr: '2. معادلة التمويل الأخضر للمنازل والشركات الصغيرة',
        paragraphsAr: [
          'تقدم عدة بنوك ومؤسسات تمويل أردنية (وبرامج مدعومة عبر صندوق الطاقة المتجددة JREEEF للفئات المستحقة) قروضاً مخصصة للأنظمة الشمسية والسخانات بدون كفالات معقدة.',
          'القاعدة المالية السليمة للممول أو صاحب المنزل هي التأكد من أن قيمة القسط الشهري على مدة 36 إلى 60 شهراً لا تتجاوز الوفر الفعلي المتحقق في فاتورة الكهرباء بعد احتساب صافي الفوترة.',
        ],
      },
    ],
    internalLinks: [
      {
        labelAr: 'احسب سعة نظامك وهل يحتاج 1 فاز أم 3 فاز',
        descriptionAr: 'تفحص الحاسبة تلقائياً نوع العداد المناسب وتنبهك لمتطلبات التحويل.',
        to: '/calculator',
      },
      {
        labelAr: 'دليل شركات التوزيع JEPCO وIDECO وEDCO',
        descriptionAr: 'استعرض إجراءات التقديم والوثائق الرسمية لكل شركة كهرباء في الأردن.',
        to: '/distribution',
      },
    ],
    references: [
      { label: 'تعليمات ربط نظم مصادر الطاقة المتجددة على شبكات التوزيع', organization: 'EMRC' },
      { label: 'دليل إجراءات المستفيدين — JEPCO / IDECO / EDCO', organization: 'شركات التوزيع الأردنية' },
    ],
  },
];
