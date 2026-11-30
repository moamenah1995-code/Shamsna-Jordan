export interface ExecutionDayStep {
  dayRangeAr: string;
  phaseTitleAr: string;
  summaryAr: string;
  technicalDetails: string[];
}

export interface QaQcCheckItem {
  id: string;
  titleAr: string;
  specAr: string;
  category: 'electrical' | 'mechanical' | 'hybrid';
}

export interface FieldProblemSolution {
  id: string;
  problemTitleAr: string;
  symptomAr: string;
  engineeringFixesAr: string[];
}

export interface StructureComparisonRow {
  criterionAr: string;
  hdgSteelAr: string;
  anodizedAlAr: string;
  preGalvanizedGiAr: string;
}

export interface EpcWarrantyClause {
  itemAr: string;
  standardTermAr: string;
  detailsAr: string;
}

export const EXECUTION_TIMELINE_7_DAYS: ExecutionDayStep[] = [
  {
    dayRangeAr: 'اليوم 1 – 2',
    phaseTitleAr: 'تجهيز السطح والعزل المائي وتحديد النقاط',
    summaryAr: 'تنظيف السطح، ضبط المحاور بالليزر نحو الجنوب الحقيقي (180°)، وتأسيس القواعد والعزل.',
    technicalDetails: [
      'تحديد نقاط القواعد الخرسانية أو التخريم باستخدام الميزان المائي والليزر (Laser Level).',
      'عند التخريم في الخرسانة: حقن الثقب بإيبوكسي كيميائي (Hilti HIT-RE 500 أو Fischer FIS EM).',
      'عزل القاعدة بطبقة تأسيس (Primer) ثم طبقتين من البولي يوريثان المقاوم للشمس (Sikalastic أو MasterSeal) — ويُمنع السيليكون العادي تماماً.',
    ],
  },
  {
    dayRangeAr: 'اليوم 3 – 4',
    phaseTitleAr: 'تجميع الهيكل المعدني وضبط عزم الشد',
    summaryAr: 'تركيب القوائم والمدادات (Purlins) وضبط زاوية الميل المثلى وشد البراغي بمفتاح العزم.',
    technicalDetails: [
      'ضبط زاوية الميل (27° في العقبة ومعان حتى 31° في إربد وعجلون).',
      'شد البراغي بمفتاح العزم (Torque Wrench): عزم 25–30 N·m لبراغي M10 وعزم 14–16 N·m لمرابط الألواح M8.',
      'تجنب الشد المفرط الذي يتلف إطار الألمنيوم أو الارتخاء الذي يسبب اهتزازاً مع الرياح.',
    ],
  },
  {
    dayRangeAr: 'اليوم 5',
    phaseTitleAr: 'تمديد المسارات والمواسير وكابلات الـ DC',
    summaryAr: 'تثبيت المواسير أو الـ Cable Trays مع فواصل التمدد وسحب كابلات XLPO مع فصل المسارات.',
    technicalDetails: [
      'سحب كابلات DC (أحمر للموجب / أسود للسالب) من نوع EN 50618 مع فصل تام عن مواسير كابلات AC.',
      'تثبيت الكابلات بمرابط نايلون أسود مقاومة للأشعة فوق البنفسجية (UV-Resistant) أو ستانلس ستيل — ويُمنع استخدام المرابط البيضاء العادية.',
      'تثبيت المواسير على السطح بمرابط مجلفنة كل 1 متر مع ترك حلقات تنقيط (Drip Loops) قبل دخول الصناديق.',
    ],
  },
  {
    dayRangeAr: 'اليوم 6',
    phaseTitleAr: 'تركيب الألواح، قياس الـ Voc، والتأريض',
    summaryAr: 'تثبيت الألواح بالمرابط الوسطية والطرفية وفحص جهد كل سلسلة وربط شبكة التأريض.',
    technicalDetails: [
      'تثبيت الألواح بـ Mid Clamps (مع وردات التأريض المسننة SS304) و End Clamps ورفع موصلات Stäubli MC4 أسفل الإطار.',
      'قياس جهد الدائرة المفتوحة (Voc) لكل سلسلة (String) قبل توصيلها بالعاكس للتحقق من القطبية وعدم وجود قصر.',
      'ربط جميع إطارات الألواح والهيكل بشبكة التأريض (< 5 Ω للمنازل و < 2 Ω للمصانع).',
    ],
  },
  {
    dayRangeAr: 'اليوم 7',
    phaseTitleAr: 'تركيب العاكس والحمايات واختبارات التشغيل (Commissioning)',
    summaryAr: 'تثبيت العاكس في موقع مظلل وإجراء فحوصات العزل والـ BMS والتشغيل التجريبي.',
    technicalDetails: [
      'تثبيت العاكس في مكان مظلل وجيد التهوية بعيداً عن الشمس المباشرة لمنع Thermal Derating.',
      'اختبار مقاومة العزل (Insulation Resistance Test > 1 MΩ) واستمرارية التأريض قبل رفع القواطع.',
      'تفعيل حساب المراقبة (FusionSolar / iSolarCloud / Deye Cloud) على الإنترنت باسم المالك.',
    ],
  },
];

export const QA_QC_CHECKLIST_ITEMS: QaQcCheckItem[] = [
  {
    id: 'segregation',
    category: 'electrical',
    titleAr: 'فصل مسارات كابلات DC عن AC',
    specAr: 'عدم تمرير كابلات التيار المستمر مع المتردد في نفس الماسورة لمنع التداخل الكهرومغناطيسي ومخاطر القوس الكهربائي.',
  },
  {
    id: 'drip_loops',
    category: 'mechanical',
    titleAr: 'حلقات التنقيط (Drip Loops)',
    specAr: 'عمل انحناء سفلي للكوابل قبل دخولها لصناديق DC/AC أو العاكس لمنع تسرب مياه الأمطار عبر الكابل.',
  },
  {
    id: 'mc4_elevation',
    category: 'electrical',
    titleAr: 'رفع موصلات Stäubli MC4 عن السطح',
    specAr: 'عدم ترك موصلات MC4 ملقاة على أرضية السطح حيث تتجمع المياه، بل تثبيتها أسفل إطار الألواح.',
  },
  {
    id: 'back_ventilation',
    category: 'mechanical',
    titleAr: 'تهوية كافية خلف الألواح (15–20 سم)',
    specAr: 'ترك خلوص هوائي ≥ 15–20 سم تحت الحافة السفلية لتبريد الخلايا في صيف الأردن (تصل الخلية لـ 65°C فتفقد 0.29–0.35%/°C).',
  },
  {
    id: 'waterproofing_epoxy',
    category: 'mechanical',
    titleAr: 'التأكد من الإيبوكسي والبولي يوريثان (منع السيليكون)',
    specAr: 'حُقن التثبيت بإيبوكسي Hilti/Fischer مع طبقتين Sikalastic/MasterSeal أو قواعد خرسانية دون تخريم.',
  },
  {
    id: 'earthing_resistance',
    category: 'electrical',
    titleAr: 'قياس مقاومة التأريض (< 5Ω / < 2Ω) وفحص العزل (> 1 MΩ)',
    specAr: 'اختبار بئر التأريض بجهاز Earth Tester وفحص الـ Megger قبل إطلاق التيار.',
  },
  {
    id: 'hybrid_n_pe',
    category: 'hybrid',
    titleAr: 'تفعيل ربط المحايد بالأرضي (N-PE Relay Bonding)',
    specAr: 'ضمان ربط N-PE في وضع الجزيرة لمنع جهد المحايد العائم (80–110V) وفصل قاطع RCD عند عودة الشبكة.',
  },
  {
    id: 'hybrid_ats_bms',
    category: 'hybrid',
    titleAr: 'مفتاح Bypass (I-0-II) وكابل اتصال BMS (CAN/RS485)',
    specAr: 'توصيل كابل CAT6 المعزول وضبط On-Grid SOC Cutoff على 20% و Blackout SOC على 10%.',
  },
];

export const JORDAN_FIELD_PROBLEMS: FieldProblemSolution[] = [
  {
    id: 'overvoltage',
    problemTitleAr: 'ارتفاع جهد الشبكة وفصل العاكس (Grid Overvoltage > 253V)',
    symptomAr:
      'في ذروة الظهيرة (11 ص – 2 ظهراً) يرتفع الجهد في بعض أحياء عمّان وإربد والزرقاء فوق 253V فيفصل العاكس مؤقتاً.',
    engineeringFixesAr: [
      'رفع مقطع كابل الـ AC بين العاكس والعداد إلى 10 مم² (بدلاً من 6 مم²) للمسافات التي تتجاوز 25 متراً لتقليل هبوط الجهد.',
      'تفعيل خاصيتي Volt-Watt و Volt-Var Response في إعدادات العاكس لامتصاص القدرة غير الفعالة وخفض الجهد محلياً دون فصل.',
    ],
  },
  {
    id: 'parapet_shading',
    problemTitleAr: 'ظل تصوينة السطح (Parapet Wall) وخزانات المياه شتاءً',
    symptomAr:
      'تصوينة السطح الأردنية (1.0–1.4 م) وخزانات المياه ترمي ظلاً طويلاً في كانون الأول على الصفوف الجنوبية.',
    engineeringFixesAr: [
      'ترك مسافة ارتداد (Setback) لا تقل عن 1.8 × ارتفاع الستارة أو الخزان من الجهة الجنوبية، أو رفع القوائم الأمامية 40–60 سم.',
      'تركيب الصفوف القريبة من الظل أفقياً (Landscape) لأن خلايا Half-Cut تفقد نصف اللوح فقط بدلاً من إيقافه كاملاً.',
    ],
  },
  {
    id: 'water_leakage',
    problemTitleAr: 'تسرب مياه الأمطار بعد التخريم في الأسطح المعزولة',
    symptomAr:
      'استخدام السيليكون العادي حول البراغي يتشقق بعد صيف واحد في الأردن ويسمح بتسرب المياه شتاءً.',
    engineeringFixesAr: [
      'منع استخدام السيليكون نهائياً؛ اعتماد حقن الإيبوكسي الكيميائي داخل الثقوب مع Primer وطبقتين بولي يوريثان مرن.',
      'أو اعتماد القواعد الخرسانية مسبقة الصب (Ballasts) على الأسطح المعزولة بالرولات البيتومينية دون أي تخريم.',
    ],
  },
];

export const STRUCTURE_COMPARISON_ROWS: StructureComparisonRow[] = [
  {
    criterionAr: 'سماكة طبقة الحماية',
    hdgSteelAr: '85 – 100 ميكرون (غمس كامل ASTM A123 بعد القص)',
    anodizedAlAr: 'طبقة أكسدة 15 – 20 ميكرون (6005-T5 / 6063-T6)',
    preGalvanizedGiAr: '15 – 25 ميكرون فقط (تتآكل أماكن القص واللحام)',
  },
  {
    criterionAr: 'العمر الافتراضي في الأردن',
    hdgSteelAr: '25 – 30 سنة بدون صدأ (سماكة 2.0–3.0 ملم)',
    anodizedAlAr: '30+ سنة (الأعلى مقاومة للتآكل والأملاح)',
    preGalvanizedGiAr: '5 – 8 سنوات ثم يبدأ الصدأ عند الثقوب',
  },
  {
    criterionAr: 'الوزن والأحمال',
    hdgSteelAr: 'ثقيل — ممتاز لمقاومة رياح 130–140 كم/س',
    anodizedAlAr: 'خفيف جداً — يقلل الحمل الميت على الهناجر',
    preGalvanizedGiAr: 'متوسط لكن يتقوس بالسماكات الخفيفة (1.2–1.5 ملم)',
  },
  {
    criterionAr: 'التكلفة التقديرية (د.أ / kWp)',
    hdgSteelAr: '35 – 50 د.أ / kWp (اقتصادية – متوسطة)',
    anodizedAlAr: '55 – 75 د.أ / kWp (مرتفعة نسبياً)',
    preGalvanizedGiAr: '25 – 35 د.أ / kWp',
  },
  {
    criterionAr: 'التوصية الهندسية',
    hdgSteelAr: 'الأفضل للأسطح الخرسانية والمشاريع الأرضية',
    anodizedAlAr: 'الأفضل للهناجر، القرميد، وبيئة العقبة البحرية',
    preGalvanizedGiAr: 'مرفوض هندسياً للأنظمة الخارجية الدائمة',
  },
];

export const EPC_CONTRACT_WARRANTIES: EpcWarrantyClause[] = [
  {
    itemAr: 'ضمان الألواح الشمسية',
    standardTermAr: '12–15 سنة مصنعي · 25–30 سنة أداء خطي',
    detailsAr: 'ألا تقل كفاءة الإنتاج في السنة 25 عن 84.8%–87.4% (تدهور ≤ 0.4% لخلايا N-Type).',
  },
  {
    itemAr: 'ضمان العاكس (Inverter)',
    standardTermAr: '5 – 10 سنوات عبر الوكيل المحلي',
    detailsAr: 'شامل الصيانة أو الاستبدال عبر الوكيل المعتمد في الأردن (Huawei / SMA / Sungrow / Deye).',
  },
  {
    itemAr: 'ضمان بطاريات LiFePO4',
    standardTermAr: '10 سنوات أو 6,000 دورة (DoD 90%)',
    detailsAr: 'يشترط توصيل كابل BMS (CAN/RS485) وتفعيل حدود Cutoff عند 20%/10% لحفظ الضمان.',
  },
  {
    itemAr: 'ضمان التركيب والعزل المائي',
    standardTermAr: '2 – 5 سنوات على الأعمال الميدانية',
    detailsAr: 'يشمل سلامة الهيكل أمام الرياح، عدم تسرب مياه الأمطار، وصيانة أي أعطال تركيبية مجاناً.',
  },
];

export const OM_CLEANING_SCHEDULE = {
  residentialSummer: 'غسيل بماء عذب (قليل الأملاح) وفرشاة ناعمة كل 3–4 أسابيع صباحاً باكراً أو بعد الغروب.',
  residentialWinter: 'مرة كل شهرين (أو بعد موجات الغبار الخماسينية) مع فحص التظليل الشتوي.',
  industrial: 'تنظيف نصف آلي أو روبوتات جافة/رطبة مرة كل أسبوعين لخفض فاقد الغبار (8%–18%).',
  semiAnnualInspection:
    'فحص حراري نصف سنوي (Thermal Imaging / IR Camera) للوحات القواطع ووصلات MC4 والألواح لاكتشاف أي نقاط ساخنة (Hotspots) + مراجعة تطابق السلاسل عبر التطبيق.',
};

export const CI_INDUSTRIAL_SPECS = [
  {
    titleAr: 'التعرفة الزمنية (TOU) والاستهلاك النهاري',
    descAr:
      'تتطابق ذروة الإنتاج الشمسي مع ساعات تشغيل المصانع نهاراً، ما يرفع الاستهلاك المباشر إلى 80%–95% ويقلص الاسترداد إلى 2.5–3.2 سنوات.',
  },
  {
    titleAr: 'تثبيت هناجر الصاج والساندوتش بانل (0.45–0.7 ملم)',
    descAr:
      'استخدام Mini Rails 30–40 سم مثبتة مباشرة على مدادات الحديد (Steel Purlins) ببراغي Bi-Metal/SS304 + وردات EPDM مزدوجة وميل موازٍ 5°–12° وممرات صيانة 60–80 سم.',
  },
  {
    titleAr: 'الحد من التصدير (Zero Export) ومعامل القدرة (PF ≥ 0.90)',
    descAr:
      'عند امتلاء سعة المحول، يُركب SmartLogger / Smart Power Sensor مع محولات تيار CTs لتقليص التصدير لحظياً، مع ضبط لوحات المكثفات (Capacitor Banks) لتجنب غرامات هبوط PF.',
  },
  {
    titleAr: 'حماية الأنظمة الكبرى (> 50 kWp)',
    descAr:
      'مفتاح الفصل السريع Rapid Shutdown (< 30V خلال 30 ثانية للدفاع المدني)، مرحل Anti-Islanding خارجي (Bender/ComAp < 0.2s)، ومانعات صواعق SPD Type I+II.',
  },
];
