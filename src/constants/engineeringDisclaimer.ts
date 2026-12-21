export const MANDATORY_ENGINEERING_DISCLAIMER_AR =
  'هذا التقرير هو دراسة جدوى أولية وتقديرية لأغراض الاستشارة والتوجيه فقط، بناءً على مدخلات المستخدم والبيانات المناخية العامة. لا يغني هذا التقرير عن الدراسة الهندسية التنفيذية المختومة من مهندس مختص، ولا يعتبر وثيقة تنفيذية أو عقداً. يجب التحقق ميدانياً من: قدرة تحمل السقف الإنشائية، خلو الموقع من التظليل، ومطابقة جميع المعدات المختارة مع أحدث القوائم المعتمدة من هيئة تنظيم قطاع الطاقة والمعادن (EMRC/ERC) وشركة الكهرباء الوطنية (NEPCO). منصة شمسنا الأردن لا تتحمل أي مسؤولية قانونية أو فنية عن قرارات الشراء أو التنفيذ المبنية على هذه التقديرات الأولية.';

export const MANDATORY_ENGINEERING_DISCLAIMER_EN =
  'This report is a preliminary, indicative feasibility estimate for advisory and orientation purposes only, based on user inputs and general climate data. It does not replace a stamped executive engineering study prepared by a licensed engineer, nor does it constitute a construction document or contract. Field verification is mandatory for: roof structural load capacity, shading clearance, and compliance of all selected equipment with the latest approved lists issued by the Energy and Minerals Regulatory Commission (EMRC/ERC) and the National Electric Power Company (NEPCO). Shamsna Jordan assumes no legal or technical liability for purchasing or execution decisions based on these preliminary estimates.';

export const SHADING_3D_WARNING_AR =
  'هذا الحساب يفترض غياب التظليل. وجود خزانات مياه، جدران مجاورة، أو أشجار يقلل الإنتاج بنسب غير خطية تتطلب تحليلاً بظلال ثلاثي الأبعاد (3D Shading Analysis).';

export const SHADING_3D_WARNING_EN =
  'This calculation assumes shading-free conditions. Water tanks, adjacent walls, parapets, or trees reduce energy yield non-linearly and require a 3D shading analysis.';

export const NEPCO_GRID_COMPLIANCE_ITEMS_AR: Array<{ titleAr: string; detailAr: string }> = [
  {
    titleAr: 'قائمة العواكس المعتمدة (NEPCO Approved Inverters List)',
    detailAr:
      'يجب أن يكون العاكس المقترح مدرجاً في قائمة العواكس المعتمدة حديثاً من قبل شركة الكهرباء الوطنية (NEPCO Approved Inverters List).',
  },
  {
    titleAr: 'الحماية من الجزر (Anti-Islanding)',
    detailAr:
      'يجب أن يحتوي النظام على حماية فصل تلقائي فوري عند انقطاع الشبكة العامة لمنع التغذية العكسية وحماية فرق الصيانة.',
  },
  {
    titleAr: 'القدرة غير الفعالة (Reactive Power Control > 30 kW)',
    detailAr:
      'للمشاريع التجارية والصناعية (فوق 30 كيلوواط)، يلزم النظام توفير قدرة على التحكم بمعامل القدرة (Power Factor) ضمن النطاق المسموح به من هيئة تنظيم قطاع الطاقة والمعادن (EMRC/ERC) لدعم استقرار الشبكة.',
  },
  {
    titleAr: 'نظام التأريض (Earthing System)',
    detailAr:
      'يجب ألا تتجاوز مقاومة التأريض 5 أوم (أو 10 أوم حسب مواصفات الشركة الموزعة JEPCO / IDECO / EDCO).',
  },
  {
    titleAr: 'شروط صافي الفوترة وصافي القياس (EMRC)',
    detailAr:
      'تخضع المنظومات لرسوم استخدام الشبكة وحدود القدرة المسموحة ومدة صلاحية الرصيد المرحّل (Banked Energy) وفق أحدث تعليمات هيئة تنظيم قطاع الطاقة والمعادن (EMRC) ونوع عقد الربط.',
  },
  {
    titleAr: 'أحمال الرياح وكود الأبنية الأردني',
    detailAr:
      'تصميم الهياكل والأثقال/المراسي لتحمّل سرعات رياح تصل إلى 120–150 كم/ساعة وفق كود الأبنية الأردني، مع دراسة إنشائية خاصة لأسطح الساندويش بانل في المناطق الصناعية (مثل سحاب وماركا).',
  },
];

export const MINIMUM_BOQ_SPECS_AR = {
  dcCable:
    'كابلات DC من نوع H1Z2Z2-K، مقطع 6 مم² (أو 10 مم² للمسافات الطويلة)، مقاومة للأشعة فوق البنفسجية (UV Resistant) والحرارة.',
  spdAndBreakers:
    'مانع زيادة جهد (SPD) من النوع Type 2 لكل من جانب DC وجانب AC، وقواطع AC ذات منحنيات فصل محددة (B/C/D) حسب طبيعة الحمل.',
  mounting:
    'هياكل من الألمنيوم المؤكسد (AL6005-T5) أو الحديد المجلفن على الساخن / المطلي إيبوكسي، مصممة لتحمل أحمال رياح 120–150 كم/ساعة حسب كود الأبنية الأردني.',
  earthing:
    'نظام تأريض متكامل بمقاومة تأريض لا تتجاوز 5 أوم (أو 10 أوم حسب مواصفات الشركة الموزعة JEPCO/IDECO/EDCO).',
};

export interface SoilingMaintenancePreset {
  id: 'monthly' | 'quarterly_industrial' | 'unmaintained';
  labelAr: string;
  labelEn: string;
  rangeAr: string;
  lossPct: number;
  noteAr: string;
  noteEn: string;
}

export const SOILING_MAINTENANCE_PRESETS: SoilingMaintenancePreset[] = [
  {
    id: 'monthly',
    labelAr: 'تنظيف شهري منتظم',
    labelEn: 'Monthly cleaning',
    rangeAr: '3% – 5%',
    lossPct: 4,
    noteAr: 'مناسب للمناطق السكنية النظيفة مع غسيل دوري كل 3–4 أسابيع.',
    noteEn: 'Typical for residential rooftops washed every 3–4 weeks.',
  },
  {
    id: 'quarterly_industrial',
    labelAr: 'ربع سنوي / مواقع صناعية أو طرق سريعة',
    labelEn: 'Quarterly / industrial & highway',
    rangeAr: '8% – 15%',
    lossPct: 11,
    noteAr: 'مثل سحاب وماركا والمناطق القريبة من الطرق السريعة والمصانع.',
    noteEn: 'Such as Sahab, Marka, and dust-prone highway corridors.',
  },
  {
    id: 'unmaintained',
    labelAr: 'دون صيانة دورية منتظمة',
    labelEn: 'Infrequent / unmaintained',
    rangeAr: '15% – 20%',
    lossPct: 17.5,
    noteAr: 'فقد شديد متوقع في الأجواء الجافة والصناعية دون برنامج غسيل.',
    noteEn: 'Severe monthly losses expected in dry/industrial zones without cleaning.',
  },
];

export const TEMP_DERATING_REFERENCE = {
  coeffPctPerDegC: 0.35,
  stcTempC: 25,
  jordanSummerCellMinC: 65,
  jordanSummerCellMaxC: 75,
  peakLossMinPct: 14,
  peakLossMaxPct: 17.5,
};
