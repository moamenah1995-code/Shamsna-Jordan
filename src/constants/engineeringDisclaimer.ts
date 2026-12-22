export const MANDATORY_ENGINEERING_DISCLAIMER_AR =
  'تقدم هذه المنصة تقديرات هندسية ومالية أولية لأغراض الاستشارة والتوجيه فقط، بناءً على مدخلات المستخدم والبيانات المناخية العامة، ولا تُعدّ وثيقة تنفيذية أو عقداً ملزماً. لا تغني المخرجات عن زيارة ميدانية أو تصميم نهائي معتمد ومختوم من مهندس نقابي ومقاول مرخص من وزارة الطاقة والثروة المعدنية وهيئة تنظيم قطاع الطاقة والمعادن (EMRC). يجب التحقق ميدانياً وقانونياً من: شهادة السلامة الإنشائية الموقّعة من مهندس مدني مرخص (خاصة فوق 5 كيلوواط أو الأسطح غير التقليدية)، خلو الموقع من التظليل، حدود الفازات وتوازن الأحمال، ضمان الوكيل المحلي المعتمد، ومطابقة المعدات لأحدث قوائم (EMRC) وشركة الكهرباء الوطنية (NEPCO). منصة شمسنا الأردن لا تتحمل أي مسؤولية قانونية أو فنية عن قرارات الشراء أو التنفيذ المبنية على هذه التقديرات الأولية.';

export const MANDATORY_ENGINEERING_DISCLAIMER_EN =
  'This platform provides preliminary, indicative engineering and financial estimates for advisory and orientation purposes only, based on user inputs and general climate data. It does not constitute a construction document or binding contract, nor replace a field survey or final design stamped by a licensed engineer and executed by a contractor licensed by MEMR and the Energy and Minerals Regulatory Commission (EMRC). Field and legal verification is mandatory for: a civil-engineer Structural Safety Certificate (especially > 5 kWp or non-conventional roofs), shading clearance, single- vs. three-phase limits and load balancing, Authorized Local Agent warranties, and compliance with the latest EMRC and NEPCO approved lists. Shamsna Jordan assumes no legal or technical liability for purchasing or execution decisions based on these preliminary estimates.';

export const SHADING_3D_WARNING_AR =
  'تحذير تظليل خاص بالأسطح الأردنية: خزانات المياه، بيت الدرج، وجدران الجارات (Parapet Walls) في عمّان وإربد وغيرها تسبب ظلاً شتوياً حاداً ومميتاً للإنتاج يخفض العائد بنسب غير خطية. لا تعتمد على الحسابات النظرية وحدها دون زيارة ميدانية وتحليل ظلال ثلاثي الأبعاد (3D Shading Analysis).';

export const SHADING_3D_WARNING_EN =
  'Jordan rooftop shading warning: water tanks, stairwells, and neighboring parapet walls in Amman and Irbid cause severe winter shading that reduces yield non-linearly. Do not rely on theoretical calculations alone without a field inspection and 3D shading analysis.';

export const NEPCO_GRID_COMPLIANCE_ITEMS_AR: Array<{ titleAr: string; detailAr: string }> = [
  {
    titleAr: 'المقاول المرخص (وزارة الطاقة وهيئة EMRC)',
    detailAr:
      'يشترط قانونياً تنفيذ وربط أي نظام شمسي بشبكة التوزيع عبر مقاول مرخص ومعتمد من وزارة الطاقة والثروة المعدنية وهيئة تنظيم قطاع الطاقة والمعادن (EMRC).',
  },
  {
    titleAr: 'شهادة السلامة الإنشائية (مهندس مدني مرخص)',
    detailAr:
      'وثيقة إلزامية موقّعة من مهندس مدني مرخص للموافقة على الربط، خصوصاً للأنظمة فوق 5 كيلوواط أو على أسطح القرميد والساندويتش بانل والهياكل المرتفعة.',
  },
  {
    titleAr: 'قيد الفازات وتوازن الأحمال (أحادي vs ثلاثي)',
    detailAr:
      'الأنظمة أحادية الفاز مسموحة حتى حد أقصى للقدرة (عادة 5–6 كيلوواط حسب تعميم EMRC وشركة التوزيع الحالي)؛ وما يتجاوز ذلك يتطلب نظاماً ثلاثي الفازات وموافقة فنية على توازن الأحمال (Load Balancing).',
  },
  {
    titleAr: 'ضمان الوكيل المحلي المعتمد في الأردن',
    detailAr:
      'الضمان الفعلي للألواح والعواكس والبطاريات هو الصادر عن الوكيل المحلي المعتمد للمصنّع في الأردن مع قابلية التحقق بالرقم التسلسلي، وليس تعهداً منفرداً من شركة التركيب فقط.',
  },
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
      'للمشاريع التجارية والصناعية (فوق 30 كيلوواط)، يلزم النظام توفير قدرة على التحكم بمعامل القدرة (Power Factor) ضمن النطاق المسموح به من هيئة تنظيم قطاع الطاقة والمعادن (EMRC) لدعم استقرار الشبكة.',
  },
  {
    titleAr: 'نظام التأريض (Earthing System)',
    detailAr:
      'يجب ألا تتجاوز مقاومة التأريض 5 أوم (أو 10 أوم حسب مواصفات الشركة الموزعة JEPCO / IDECO / EDCO).',
  },
  {
    titleAr: 'التسوية السنوية لصافي الفوترة (EMRC Net Billing)',
    detailAr:
      'في نظام صافي الفوترة الفعال، يُقيّم الفائض المصدّر إلى الشبكة وفق تعرفة التصدير المنظمة (وليس سعر البيع الكامل للمستهلك)، وتُجرى التسوية وفق أحدث تعليمات EMRC وشركة التوزيع.',
  },
  {
    titleAr: 'أحمال الرياح وكود الأبنية الأردني',
    detailAr:
      'تصميم الهياكل والأثقال/المراسي لتحمّل سرعات رياح تصل إلى 120–150 كم/ساعة وفق كود الأبنية الأردني، مع دراسة إنشائية خاصة لأسطح الساندويتش بانل في المناطق الصناعية (مثل سحاب وماركا).',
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
