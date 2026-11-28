export type UtilityCompanyId = 'JEPCO' | 'IDECO' | 'EDCO';

export type SectorType = 'residential_subsidized' | 'residential_unsubsidized' | 'commercial';

export type MountingType = 'rooftop' | 'elevated';

export type InputMode = 'bill' | 'kwh';

export type PanelWattage = 550 | 560 | 580;

export interface GovernorateData {
  id: string;
  nameAr: string;
  regionAr: string;
  lat: number;
  lng: number;
  psh: number; // Peak Sun Hours (hours/day)
  optimalTiltDeg: number;
  utilityId: UtilityCompanyId;
  avgAnnualIrradianceKwhM2: number;
  typicalCostNoteAr: string;
}

export interface UtilityCompanyData {
  id: UtilityCompanyId;
  shortName: string;
  nameAr: string;
  governoratesAr: string;
  governorateIds: string[];
  connectionTimeline: string;
  singlePhaseLimitKw: number;
  threePhaseNotes: string;
  stepsChecklist: string[];
}

export interface SectorInfo {
  id: SectorType;
  labelAr: string;
  shortDescAr: string;
  tariffNoteAr: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const JORDAN_GOVERNORATES: GovernorateData[] = [
  {
    id: 'amman',
    nameAr: 'عمّان',
    regionAr: 'الوسط',
    lat: 31.9539,
    lng: 35.9106,
    psh: 5.4,
    optimalTiltDeg: 30,
    utilityId: 'JEPCO',
    avgAnnualIrradianceKwhM2: 1970,
    typicalCostNoteAr: 'أعلى طلب سكني وتجاري على أسطح المباني السكنية والمستقلة',
  },
  {
    id: 'irbid',
    nameAr: 'إربد',
    regionAr: 'الشمال',
    lat: 32.5568,
    lng: 35.8469,
    psh: 5.3,
    optimalTiltDeg: 31,
    utilityId: 'IDECO',
    avgAnnualIrradianceKwhM2: 1935,
    typicalCostNoteAr: 'إشعاع مستقر وملائم جداً لأنظمة 3.6–6 كيلوواط المنزلية',
  },
  {
    id: 'zarqa',
    nameAr: 'الزرقاء',
    regionAr: 'الوسط',
    lat: 32.0728,
    lng: 36.0880,
    psh: 5.5,
    optimalTiltDeg: 30,
    utilityId: 'JEPCO',
    avgAnnualIrradianceKwhM2: 2005,
    typicalCostNoteAr: 'ساعات سطوع مرتفعة تقلل حجم النظام المطلوب نسبياً',
  },
  {
    id: 'balqa',
    nameAr: 'البلقاء',
    regionAr: 'الوسط',
    lat: 32.0392,
    lng: 35.7272,
    psh: 5.4,
    optimalTiltDeg: 30,
    utilityId: 'JEPCO',
    avgAnnualIrradianceKwhM2: 1970,
    typicalCostNoteAr: 'تنوع تضاريسي يتطلب ضبط زاوية الميل والابتعاد عن التظليل',
  },
  {
    id: 'madaba',
    nameAr: 'مادبا',
    regionAr: 'الوسط',
    lat: 31.7160,
    lng: 35.7939,
    psh: 5.5,
    optimalTiltDeg: 30,
    utilityId: 'JEPCO',
    avgAnnualIrradianceKwhM2: 2010,
    typicalCostNoteAr: 'إشعاع ممتاز للمنازل والمزارع الريفية المفتوحة',
  },
  {
    id: 'karak',
    nameAr: 'الكرك',
    regionAr: 'الجنوب',
    lat: 31.1853,
    lng: 35.7048,
    psh: 5.6,
    optimalTiltDeg: 29,
    utilityId: 'EDCO',
    avgAnnualIrradianceKwhM2: 2045,
    typicalCostNoteAr: 'هواء معتدل وسطوع قوي يرفعان من كفاءة الألواح الفعلية',
  },
  {
    id: 'tafilah',
    nameAr: 'الطفيلة',
    regionAr: 'الجنوب',
    lat: 30.8337,
    lng: 35.6161,
    psh: 5.7,
    optimalTiltDeg: 29,
    utilityId: 'EDCO',
    avgAnnualIrradianceKwhM2: 2080,
    typicalCostNoteAr: 'إنتاجية سنوية مرتفعة وفترة استرداد أقصر من المتوسط الوطني',
  },
  {
    id: 'maan',
    nameAr: 'معان',
    regionAr: 'الجنوب',
    lat: 30.1927,
    lng: 35.7342,
    psh: 6.0,
    optimalTiltDeg: 28,
    utilityId: 'EDCO',
    avgAnnualIrradianceKwhM2: 2190,
    typicalCostNoteAr: 'من أعلى مناطق الإشعاع الشمسي في الشرق الأوسط',
  },
  {
    id: 'aqaba',
    nameAr: 'العقبة',
    regionAr: 'الجنوب',
    lat: 29.5321,
    lng: 35.0063,
    psh: 6.1,
    optimalTiltDeg: 27,
    utilityId: 'EDCO',
    avgAnnualIrradianceKwhM2: 2225,
    typicalCostNoteAr: 'أعلى ذروة إشعاع في الأردن مع مراعاة التهوية الحرارية للألواح',
  },
  {
    id: 'jerash',
    nameAr: 'جرش',
    regionAr: 'الشمال',
    lat: 32.2747,
    lng: 35.8961,
    psh: 5.3,
    optimalTiltDeg: 31,
    utilityId: 'IDECO',
    avgAnnualIrradianceKwhM2: 1935,
    typicalCostNoteAr: 'ملاءمة ممتازة للأسطح المائلة والمستوية في المناطق الجبلية',
  },
  {
    id: 'ajloun',
    nameAr: 'عجلون',
    regionAr: 'الشمال',
    lat: 32.3326,
    lng: 35.7518,
    psh: 5.2,
    optimalTiltDeg: 31,
    utilityId: 'IDECO',
    avgAnnualIrradianceKwhM2: 1900,
    typicalCostNoteAr: 'مراعاة أشجار المناطق الجبلية لتجنب التظليل الجزئي شتاءً',
  },
  {
    id: 'mafraq',
    nameAr: 'المفرق',
    regionAr: 'الشمال',
    lat: 32.3429,
    lng: 36.2080,
    psh: 5.6,
    optimalTiltDeg: 30,
    utilityId: 'IDECO',
    avgAnnualIrradianceKwhM2: 2045,
    typicalCostNoteAr: 'مساحات مفتوحة وإشعاع قوي يعززان الجدوى الاقتصادية',
  },
];

export const JORDAN_UTILITIES: Record<UtilityCompanyId, UtilityCompanyData> = {
  JEPCO: {
    id: 'JEPCO',
    shortName: 'JEPCO',
    nameAr: 'شركة الكهرباء الأردنية',
    governoratesAr: 'عمّان، الزرقاء، البلقاء، مادبا',
    governorateIds: ['amman', 'zarqa', 'balqa', 'madaba'],
    connectionTimeline: '4 إلى 6 أسابيع من تقديم الطلب المكتمل',
    singlePhaseLimitKw: 5,
    threePhaseNotes: 'الأنظمة الأكبر من 5 كيلوواط تتطلب عداد 3 فاز أو موافقة فنية خاصة.',
    stepsChecklist: [
      'إحضار سند تسجيل حديث أو عقد إيجار مصدق وصورة فاتورة الكهرباء الأخيرة',
      'تقديم طلب الدراسة الفنية عبر شركة تركيب مرخصة من هيئة تنظيم قطاع الطاقة',
      'الحصول على عدم ممانعة مبدئية ودفع رسوم الكشف والعداد ثنائي الاتجاه',
      'التركيب وفق كود الشبكة الأردني وإجراء الفحص الهندسي الميداني قبل التشغيل',
    ],
  },
  IDECO: {
    id: 'IDECO',
    shortName: 'IDECO',
    nameAr: 'شركة كهرباء إربد',
    governoratesAr: 'إربد، المفرق، جرش، عجلون',
    governorateIds: ['irbid', 'mafraq', 'jerash', 'ajloun'],
    connectionTimeline: '3 إلى 5 أسابيع لإتمام الموافقة والربط',
    singlePhaseLimitKw: 5,
    threePhaseNotes: 'يُفضل التأكد من سعة المحول المغذي في القرى والأحياء ذات الأحمال العالية.',
    stepsChecklist: [
      'تقديم طلب الربط مع المخططات الكهربائية الأحادية (SLD) المعتمدة',
      'فحص قدرة الخط المغذي والمحول في المنطقة من قبل الدائرة الفنية',
      'توريد وتركيب الألواح والعاكس المعتمد وقواطع الحماية AC/DC',
      'استبدال العداد بعداد ذكي ثنائي الاتجاه وتفعيل اتفاقية الربط',
    ],
  },
  EDCO: {
    id: 'EDCO',
    shortName: 'EDCO',
    nameAr: 'شركة توزيع الكهرباء',
    governoratesAr: 'العقبة، معان، الكرك، الطفيلة، والأغوار',
    governorateIds: ['aqaba', 'maan', 'karak', 'tafilah'],
    connectionTimeline: '3 إلى 5 أسابيع لإتمام الفحص والربط',
    singlePhaseLimitKw: 5,
    threePhaseNotes: 'متوسط سطوع مرتفع جداً في مناطق الجنوب يتطلب عاكساً يتحمل درجات الحرارة العالية.',
    stepsChecklist: [
      'تقديم الطلب الفني عبر بوابة الشركة أو المكتب الإقليمي في المحافظة',
      'توثيق ملكية العقار وسلامة التأريض (Earthing) ولوحة القواطع الرئيسية',
      'توقيع اتفاقية صافي الفوترة / الربط بعد الموافقة الهندسية',
      'معاينة الموقع وتشغيل النظام بالتزامن مع تركيب العداد ثنائي الاتجاه',
    ],
  },
};

export const SECTOR_OPTIONS: SectorInfo[] = [
  {
    id: 'residential_subsidized',
    labelAr: 'منزلي مدعوم',
    shortDescAr: 'التعرفة المنزلية المدعومة (3 شرائح)',
    tariffNoteAr: '1–300 ك.و.س بـ 50 فلس، 301–600 بـ 100 فلس، وما زاد بـ 200 فلس',
  },
  {
    id: 'residential_unsubsidized',
    labelAr: 'منزلي غير مدعوم',
    shortDescAr: 'التعرفة غير المدعومة للمنازل الإضافية',
    tariffNoteAr: '1–1000 ك.و.س بـ 120 فلس، وما زاد عن 1000 ك.و.س بـ 150 فلس',
  },
  {
    id: 'commercial',
    labelAr: 'تجاري / منشآت',
    shortDescAr: 'المحلات، المكاتب، العيادات، والمشاريع',
    tariffNoteAr: 'أول 2000 ك.و.س بـ 120 فلس، وما زاد بـ 152 فلس/ك.و.س',
  },
];

export const JORDAN_SOLAR_FAQS: FaqItem[] = [
  {
    id: 'net-billing',
    question: 'ما الفرق بين صافي القياس وصافي الفوترة في الأردن؟',
    answer:
      'في نظام صافي القياس القديم كانت الكيلوواطات المُصدَّرة إلى الشبكة تُقاص مباشرة مع الكيلوواطات المسحوبة بنسبة 1 إلى 1. أما وفق تعليمات صافي الفوترة الحديثة الصادرة عن هيئة تنظيم قطاع الطاقة والمعادن (EMRC)، فيتم احتساب الاستهلاك الآني خلال النهار مباشرة مقابل إنتاج الألواح، بينما تُسعَّر الطاقة الفائضة المُصدَّرة للشبكة بتعرفة الشراء المعتمدة وتُخصم قيمتها المالية من الفاتورة الشهرية.',
  },
  {
    id: 'roof-space',
    question: 'كم مساحة السطح المطلوبة لتركيب منظومة طاقة شمسية؟',
    answer:
      'يحتاج كل 1 كيلوواط من الألواح الحديثة (بقدرة 560 واط للوح) إلى مساحة صافية تتراوح بين 6.5 إلى 7.0 أمتار مربعة عند التركيب على سطح مستوٍ مع ترك مسافات بين الصفوف لتجنب تظليل الصف الأمامي للخلفي شتاءً. أما في حالة الهياكل المرتفعة (المظلات)، فتنخفض المساحة المطلوبة إلى نحو 5.5 متر مربع لكل كيلوواط لعدم وجود فواصل صفوف.',
  },
  {
    id: 'winter-dust',
    question: 'كيف يؤثر فصل الشتاء والغبار على إنتاجية الألواح في الأردن؟',
    answer:
      'يتمتع الأردن بأكثر من 300 يوم مشمس سنوياً، ولذلك تُعد الإنتاجية ممتازة على مدار العام. في الشتاء ينخفض الإنتاج اليومي بنحو 25%–35% مقارنة بالصيف بسبب قصر ساعات النهار والغيوم، لكن البرودة ترفع كفاءة الخلايا خلال ساعات الصحو. أما الغبار صيفاً فقد يخفض الإنتاج 5%–12% إذا تُرك لأسابيع، ويُعالج بسهولة عبر غسل الألواح بالماء كل 3–4 أسابيع صباحاً أو مساءً.',
  },
  {
    id: 'utility-approvals',
    question: 'ما إجراءات الموافقة مع شركات الكهرباء (JEPCO / IDECO / EDCO)؟',
    answer:
      'تتولى شركة التركيب المعتمدة تقديم طلب الدراسة الفنية لشركة التوزيع المختصة في محافظتك، مرفقاً بمخططات النظام الأحادية وشهادات الألواح والعاكس. بعد الحصول على عدم الممانعة ودفع رسوم العداد ثنائي الاتجاه، يتم التركيب ثم الكشف الميداني وتوصيل النظام بالشبكة خلال 3 إلى 6 أسابيع إجمالاً.',
  },
  {
    id: 'panel-lifespan',
    question: 'ما العمر الافتراضي للألواح والعاكس (Inverter) وتكلفة الصيانة؟',
    answer:
      'تتمتع الألواح الشمسية الحديثة (Tier-1 N-Type / Mono PERC) بضمان أداء خطي لمدة 25 عاماً بحيث تبقى كفاءتها فوق 84% بعد ربع قرن. أما العاكس (Inverter) فيأتي عادة بضمان 5 إلى 10 سنوات وقد يحتاج إلى استبدال أو صيانة رئيسية مرة واحدة في السنة 12 تقريباً، وهي تكلفة مأخوذة بالحسبان في حساباتنا المالية.',
  },
];
