export type UtilityCompanyId = 'JEPCO' | 'IDECO' | 'EDCO';

export type SectorType =
  | 'residential_subsidized'
  | 'residential_unsubsidized'
  | 'commercial'
  | 'industrial';

export type MountingType = 'rooftop' | 'elevated';

export type RoofStructureType = 'concrete' | 'sandwich_panel' | 'tile' | 'ground';

export type RoofObstacleId =
  | 'water_tank'
  | 'parapet'
  | 'solar_heater'
  | 'hvac_chiller';

export type InputMode = 'bill' | 'kwh';

export type PanelWattage = 550 | 560 | 580 | 610 | 700;

export type LoadProfileId =
  | 'residential_evening'
  | 'residential_daytime'
  | 'commercial_workshop';

export interface LoadProfileOption {
  id: LoadProfileId;
  labelAr: string;
  rangeLabelAr: string;
  defaultSelfConsumptionPct: number;
  withElectricHeaterPct: number;
  descriptionAr: string;
}

export const LOAD_PROFILE_OPTIONS: LoadProfileOption[] = [
  {
    id: 'residential_evening',
    labelAr: 'منزلي تقليدي (أغلب الاستهلاك مسائياً)',
    rangeLabelAr: '15% – 20%',
    defaultSelfConsumptionPct: 18,
    withElectricHeaterPct: 25,
    descriptionAr: 'منازل دوام اعتيادي؛ ترتفع النسبة لـ 25% عند الاعتماد على سخان كهربائي.',
  },
  {
    id: 'residential_daytime',
    labelAr: 'منزلي نهاري (أعمال عن بعد / تكييف نهاري)',
    rangeLabelAr: '35% – 45%',
    defaultSelfConsumptionPct: 40,
    withElectricHeaterPct: 45,
    descriptionAr: 'استهلاك نهاري مرتفع بسبب وجود الأسرة بالمنزل أو تشغيل المكيفات نهاراً.',
  },
  {
    id: 'commercial_workshop',
    labelAr: 'تجاري / عيادة / ورشة (نشاط نهاري مكثف)',
    rangeLabelAr: '60% – 80%',
    defaultSelfConsumptionPct: 70,
    withElectricHeaterPct: 75,
    descriptionAr: 'منشآت تعمل خلال ذروة السطوع الشمسي (9 صباحاً – 5 مساءً) فتستهلك معظم الإنتاج فورياً.',
  },
];

export interface GovernorateData {
  id: string;
  nameAr: string;
  regionAr: string;
  lat: number;
  lng: number;
  psh: number; // Peak Sun Hours (hours/day)
  pshRangeAr: string;
  optimalTiltDeg: number;
  utilityId: UtilityCompanyId;
  avgAnnualIrradianceKwhM2: number;
  irradianceRangeKwhM2Ar: string;
  bestMonthAr: string;
  worstMonthAr: string;
  typicalCostNoteAr: string;
  winterMinTempC: number;
  summerMaxTempC: number;
  avgAnnualAmbientTempC: number;
  avgDaytimeCellTempC: number;
  designWindKmh: number;
  isCoastalMarine: boolean;
  municipalitiesAr: string[];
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

export interface RoofStructureInfo {
  id: RoofStructureType;
  labelAr: string;
  shortDescAr: string;
  structureSpecAr: string;
  waterproofingNoteAr: string;
  requiresBallastOrAnchor: boolean;
}

export interface RoofObstacleInfo {
  id: RoofObstacleId;
  labelAr: string;
  typicalHeightM: number;
  setbackNoteAr: string;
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
    pshRangeAr: '5.2 – 5.5',
    optimalTiltDeg: 30,
    utilityId: 'JEPCO',
    avgAnnualIrradianceKwhM2: 1970,
    irradianceRangeKwhM2Ar: '~1900 – 2000',
    bestMonthAr: 'مايو / حزيران',
    worstMonthAr: 'ديسمبر',
    typicalCostNoteAr: 'أعلى طلب سكني وتجاري على أسطح المباني السكنية والمستقلة',
    winterMinTempC: -2,
    summerMaxTempC: 39,
    avgAnnualAmbientTempC: 18.5,
    avgDaytimeCellTempC: 45,
    designWindKmh: 130,
    isCoastalMarine: false,
    municipalitiesAr: ['أمانة عمّان الكبرى', 'سحاب', 'الجيزة', 'الموقر', 'ناعور', 'مرج الحمام'],
  },
  {
    id: 'irbid',
    nameAr: 'إربد',
    regionAr: 'الشمال',
    lat: 32.5568,
    lng: 35.8469,
    psh: 5.3,
    pshRangeAr: '5.0 – 5.3',
    optimalTiltDeg: 31,
    utilityId: 'IDECO',
    avgAnnualIrradianceKwhM2: 1935,
    irradianceRangeKwhM2Ar: '~1850 – 1950',
    bestMonthAr: 'مايو',
    worstMonthAr: 'ديسمبر',
    typicalCostNoteAr: 'إشعاع مستقر وملائم جداً لأنظمة 3.6–6 كيلوواط المنزلية',
    winterMinTempC: 0,
    summerMaxTempC: 37,
    avgAnnualAmbientTempC: 19.0,
    avgDaytimeCellTempC: 44,
    designWindKmh: 125,
    isCoastalMarine: false,
    municipalitiesAr: ['بلدية إربد الكبرى', 'الرمثا', 'بني عبيد', 'المزار الشمالي', 'الطيبة', 'الوسطية'],
  },
  {
    id: 'zarqa',
    nameAr: 'الزرقاء',
    regionAr: 'الوسط',
    lat: 32.0728,
    lng: 36.0880,
    psh: 5.5,
    pshRangeAr: '5.3 – 5.6',
    optimalTiltDeg: 30,
    utilityId: 'JEPCO',
    avgAnnualIrradianceKwhM2: 2005,
    irradianceRangeKwhM2Ar: '~1950 – 2050',
    bestMonthAr: 'يونيو',
    worstMonthAr: 'ديسمبر',
    typicalCostNoteAr: 'ساعات سطوع مرتفعة تقلل حجم النظام المطلوب نسبياً',
    winterMinTempC: -1,
    summerMaxTempC: 41,
    avgAnnualAmbientTempC: 20.2,
    avgDaytimeCellTempC: 47,
    designWindKmh: 130,
    isCoastalMarine: false,
    municipalitiesAr: ['بلدية الزرقاء', 'الرصيفة', 'الهاشمية', 'الضليل', 'الأزرق'],
  },
  {
    id: 'balqa',
    nameAr: 'البلقاء',
    regionAr: 'الوسط',
    lat: 32.0392,
    lng: 35.7272,
    psh: 5.4,
    pshRangeAr: '5.2 – 5.5',
    optimalTiltDeg: 30,
    utilityId: 'JEPCO',
    avgAnnualIrradianceKwhM2: 1970,
    irradianceRangeKwhM2Ar: '~1900 – 2000',
    bestMonthAr: 'مايو',
    worstMonthAr: 'ديسمبر',
    typicalCostNoteAr: 'تنوع تضاريسي يتطلب ضبط زاوية الميل والابتعاد عن التظليل',
    winterMinTempC: -2,
    summerMaxTempC: 38,
    avgAnnualAmbientTempC: 18.2,
    avgDaytimeCellTempC: 44,
    designWindKmh: 135,
    isCoastalMarine: false,
    municipalitiesAr: ['بلدية السلط الكبرى', 'الفحيص', 'ماحص', 'عين الباشا', 'دير علا', 'الشونة الجنوبية'],
  },
  {
    id: 'madaba',
    nameAr: 'مادبا',
    regionAr: 'الوسط',
    lat: 31.7160,
    lng: 35.7939,
    psh: 5.5,
    pshRangeAr: '5.3 – 5.6',
    optimalTiltDeg: 30,
    utilityId: 'JEPCO',
    avgAnnualIrradianceKwhM2: 2010,
    irradianceRangeKwhM2Ar: '~1950 – 2050',
    bestMonthAr: 'يونيو',
    worstMonthAr: 'ديسمبر',
    typicalCostNoteAr: 'إشعاع ممتاز للمنازل والمزارع الريفية المفتوحة',
    winterMinTempC: -1,
    summerMaxTempC: 38,
    avgAnnualAmbientTempC: 18.8,
    avgDaytimeCellTempC: 45,
    designWindKmh: 130,
    isCoastalMarine: false,
    municipalitiesAr: ['بلدية مادبا الكبرى', 'ذيبان', 'لب ومليح', 'جبل بني حميدة'],
  },
  {
    id: 'karak',
    nameAr: 'الكرك',
    regionAr: 'الجنوب',
    lat: 31.1853,
    lng: 35.7048,
    psh: 5.6,
    pshRangeAr: '5.5 – 5.8',
    optimalTiltDeg: 29,
    utilityId: 'EDCO',
    avgAnnualIrradianceKwhM2: 2045,
    irradianceRangeKwhM2Ar: '~2000 – 2100',
    bestMonthAr: 'يونيو',
    worstMonthAr: 'ديسمبر',
    typicalCostNoteAr: 'هواء معتدل وسطوع قوي يرفعان من كفاءة الألواح الفعلية',
    winterMinTempC: -3,
    summerMaxTempC: 37,
    avgAnnualAmbientTempC: 17.4,
    avgDaytimeCellTempC: 43,
    designWindKmh: 145,
    isCoastalMarine: false,
    municipalitiesAr: ['بلدية الكرك الكبرى', 'مؤتة والمزار', 'الأغوار الجنوبية', 'القصر', 'فقوع'],
  },
  {
    id: 'tafilah',
    nameAr: 'الطفيلة',
    regionAr: 'الجنوب',
    lat: 30.8337,
    lng: 35.6161,
    psh: 5.7,
    pshRangeAr: '5.6 – 5.9',
    optimalTiltDeg: 29,
    utilityId: 'EDCO',
    avgAnnualIrradianceKwhM2: 2080,
    irradianceRangeKwhM2Ar: '~2030 – 2130',
    bestMonthAr: 'يونيو',
    worstMonthAr: 'ديسمبر',
    typicalCostNoteAr: 'إنتاجية سنوية مرتفعة وفترة استرداد أقصر من المتوسط الوطني',
    winterMinTempC: -4,
    summerMaxTempC: 36,
    avgAnnualAmbientTempC: 16.8,
    avgDaytimeCellTempC: 42,
    designWindKmh: 155,
    isCoastalMarine: false,
    municipalitiesAr: ['بلدية الطفيلة الكبرى', 'بصيرا', 'الحسا', 'القادسية'],
  },
  {
    id: 'maan',
    nameAr: 'معان',
    regionAr: 'الجنوب',
    lat: 30.1927,
    lng: 35.7342,
    psh: 6.0,
    pshRangeAr: '5.8 – 6.2',
    optimalTiltDeg: 28,
    utilityId: 'EDCO',
    avgAnnualIrradianceKwhM2: 2190,
    irradianceRangeKwhM2Ar: '~2120 – 2240',
    bestMonthAr: 'يونيو',
    worstMonthAr: 'يناير',
    typicalCostNoteAr: 'من أعلى مناطق الإشعاع الشمسي في الشرق الأوسط',
    winterMinTempC: -3,
    summerMaxTempC: 42,
    avgAnnualAmbientTempC: 19.5,
    avgDaytimeCellTempC: 46,
    designWindKmh: 140,
    isCoastalMarine: false,
    municipalitiesAr: ['بلدية معان الكبرى', 'البترا / وادي موسى', 'الشوبك', 'الحسينية'],
  },
  {
    id: 'aqaba',
    nameAr: 'العقبة',
    regionAr: 'الجنوب',
    lat: 29.5321,
    lng: 35.0063,
    psh: 6.1,
    pshRangeAr: '5.8 – 6.1',
    optimalTiltDeg: 27,
    utilityId: 'EDCO',
    avgAnnualIrradianceKwhM2: 2225,
    irradianceRangeKwhM2Ar: '~2100 – 2200',
    bestMonthAr: 'يونيو',
    worstMonthAr: 'يناير',
    typicalCostNoteAr: 'أعلى ذروة إشعاع في الأردن مع مراعاة التهوية الحرارية للألواح',
    winterMinTempC: 5,
    summerMaxTempC: 46,
    avgAnnualAmbientTempC: 25.5,
    avgDaytimeCellTempC: 52,
    designWindKmh: 155,
    isCoastalMarine: true,
    municipalitiesAr: ['سلطة منطقة العقبة الاقتصادية (ASEZA)', 'القويرة', 'الديسة / وادي رم'],
  },
  {
    id: 'jerash',
    nameAr: 'جرش',
    regionAr: 'الشمال',
    lat: 32.2747,
    lng: 35.8961,
    psh: 5.3,
    pshRangeAr: '5.1 – 5.4',
    optimalTiltDeg: 31,
    utilityId: 'IDECO',
    avgAnnualIrradianceKwhM2: 1935,
    irradianceRangeKwhM2Ar: '~1880 – 1980',
    bestMonthAr: 'مايو',
    worstMonthAr: 'ديسمبر',
    typicalCostNoteAr: 'ملاءمة ممتازة للأسطح المائلة والمستوية في المناطق الجبلية',
    winterMinTempC: -2,
    summerMaxTempC: 37,
    avgAnnualAmbientTempC: 18.5,
    avgDaytimeCellTempC: 44,
    designWindKmh: 130,
    isCoastalMarine: false,
    municipalitiesAr: ['بلدية جرش الكبرى', 'المعراض', 'برما', 'باب عمّان'],
  },
  {
    id: 'ajloun',
    nameAr: 'عجلون',
    regionAr: 'الشمال',
    lat: 32.3326,
    lng: 35.7518,
    psh: 5.2,
    pshRangeAr: '5.0 – 5.3',
    optimalTiltDeg: 31,
    utilityId: 'IDECO',
    avgAnnualIrradianceKwhM2: 1900,
    irradianceRangeKwhM2Ar: '~1830 – 1930',
    bestMonthAr: 'مايو',
    worstMonthAr: 'ديسمبر',
    typicalCostNoteAr: 'مراعاة أشجار المناطق الجبلية لتجنب التظليل الجزئي شتاءً',
    winterMinTempC: -4,
    summerMaxTempC: 35,
    avgAnnualAmbientTempC: 16.2,
    avgDaytimeCellTempC: 41,
    designWindKmh: 145,
    isCoastalMarine: false,
    municipalitiesAr: ['بلدية عجلون الكبرى', 'كفرنجة', 'الجنيد', 'عيون / الشفا'],
  },
  {
    id: 'mafraq',
    nameAr: 'المفرق',
    regionAr: 'الشمال',
    lat: 32.3429,
    lng: 36.2080,
    psh: 5.6,
    pshRangeAr: '5.4 – 5.7',
    optimalTiltDeg: 30,
    utilityId: 'IDECO',
    avgAnnualIrradianceKwhM2: 2045,
    irradianceRangeKwhM2Ar: '~1980 – 2080',
    bestMonthAr: 'يونيو',
    worstMonthAr: 'ديسمبر',
    typicalCostNoteAr: 'مساحات مفتوحة وإشعاع قوي يعززان الجدوى الاقتصادية',
    winterMinTempC: -5,
    summerMaxTempC: 41,
    avgAnnualAmbientTempC: 19.2,
    avgDaytimeCellTempC: 46,
    designWindKmh: 140,
    isCoastalMarine: false,
    municipalitiesAr: ['بلدية المفرق الكبرى', 'الرويشد', 'بلعما', 'الخالدية', 'البادية الشمالية'],
  },
];

export function resolveSiteWinterMinTempC(
  governorate: GovernorateData,
  municipalityAr?: string | null,
  weatherMinTempC?: number | null
): number {
  const muni = (municipalityAr || '').trim();
  const isShoubakOrColdHighland =
    muni.includes('الشوبك') ||
    muni.includes('القادسية') ||
    muni.includes('عيون') ||
    governorate.id === 'mafraq';
  const baseMin = isShoubakOrColdHighland ? Math.min(-5, governorate.winterMinTempC) : governorate.winterMinTempC;
  if (typeof weatherMinTempC === 'number' && Number.isFinite(weatherMinTempC)) {
    return Math.min(baseMin, weatherMinTempC);
  }
  return baseMin;
}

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
    shortDescAr: 'المحلات، المكاتب، العيادات، والمجمعات',
    tariffNoteAr: 'أول 2000 ك.و.س بـ 120 فلس، وما زاد بـ 152 فلس/ك.و.س',
  },
  {
    id: 'industrial',
    labelAr: 'صناعي / مصانع ومستودعات',
    shortDescAr: 'المصانع، المشاغل، المستودعات، وخطوط الإنتاج',
    tariffNoteAr: 'تعرفة صناعية (متوسط ~115 فلس/ك.و.س) مع استهلاك نهاري مرتفع ~72%',
  },
];

export const ROOF_STRUCTURE_OPTIONS: RoofStructureInfo[] = [
  {
    id: 'concrete',
    labelAr: 'سطح خرسانة مسلحة',
    shortDescAr: 'الأسطح الإسمنتية السكنية والتجارية المعتادة في الأردن',
    structureSpecAr:
      'حديد مجلفن على الساخن (HDG ASTM A123 ≥85µm) أو ألمنيوم مؤكسد 6005-T5 بسماكة 2.0–3.0 ملم لمقاطع C/U-Channel',
    waterproofingNoteAr:
      'تثبيت عبر قواعد خرسانية مصبوبة (Ballasts) أو Anchor Bolts مع عزل مائي بالبولي يوريثان أو رولات البيتومين',
    requiresBallastOrAnchor: true,
  },
  {
    id: 'sandwich_panel',
    labelAr: 'هنجر / ساندوتش بانل أو صاج',
    shortDescAr: 'أسطح المصانع والمستودعات والهناجر المعدنية',
    structureSpecAr:
      'سكك ألمنيوم قصيرة (Short / Mini Rails 6005-T5) أو مشابك Standing Seam بدون تخريم الصاج قدر الإمكان',
    waterproofingNoteAr:
      'استخدام شريط مطاطي عازل EPDM تحت القواعد لضمان منع تسرب مياه الأمطار عند نقاط التثبيت',
    requiresBallastOrAnchor: false,
  },
  {
    id: 'tile',
    labelAr: 'سطح قرميد مائل',
    shortDescAr: 'الفلل والأسطح ذات الميل الثابت المكسوة بالقرميد',
    structureSpecAr:
      'خطافات ستانلس ستيل (SS304/316 Roof Hooks) مثبتة على العوارض الخشبية أو الخرسانية مع سكك ألمنيوم 6005-T5',
    waterproofingNoteAr:
      'تشكيل حشوات عزل أسفل القرميد وإعادة تثبيت البلاط دون كسر أو إحداث فجوات ماء',
    requiresBallastOrAnchor: false,
  },
  {
    id: 'ground',
    labelAr: 'تركيب أرضي / مزرعة',
    shortDescAr: 'الأراضي المفتوحة، المزارع، والمشاريع الصناعية الأرضية',
    structureSpecAr:
      'هياكل أرضية HDG ثقيلة (سماكة 2.5–3.0 ملم) مصممة لتحمل رياح 140 كم/ساعة مع قواعد خرسانية عميقة (Pile / Pad)',
    waterproofingNoteAr:
      'رفع الحافة السفلية للألواح ≥60 سم عن سطح الأرض لتفادي ارتداد الغبار والأعشاب وتسهيل التنظيف',
    requiresBallastOrAnchor: true,
  },
];

export const ROOF_OBSTACLE_OPTIONS: RoofObstacleInfo[] = [
  {
    id: 'parapet',
    labelAr: 'الستارة / التصوينة المحيطة بالسطح',
    typicalHeightM: 0.9,
    setbackNoteAr: 'يُلزم ترك ارتداد أمان لمنع تظليل الصف الأول عند شمس الانقلاب الشتوي',
  },
  {
    id: 'water_tank',
    labelAr: 'خزانات المياه البلاستيكية / المعدنية',
    typicalHeightM: 1.4,
    setbackNoteAr: 'تُوضع الألواح جنوب الخزانات أو بمسافة أمان شمالية تمنع سقوط ظلها شتاءً',
  },
  {
    id: 'solar_heater',
    labelAr: 'السخان الشمسي (المجمع الحراري)',
    typicalHeightM: 1.6,
    setbackNoteAr: 'يتطلب مسافة تباعد واضحة لتفادي الظل الجزئي وتفعيل مسارات الصيانة',
  },
  {
    id: 'hvac_chiller',
    labelAr: 'وحدات التكييف الخارجية / المبردات',
    typicalHeightM: 1.1,
    setbackNoteAr: 'تجنب تظليل المراوح وتوجيه الهواء الساخن بعيداً عن أسفل الألواح',
  },
];

export const JORDAN_SOLAR_FAQS: FaqItem[] = [
  {
    id: 'free-accurate-estimates',
    question: 'هل التقديرات التي أحصل عليها مجانية ودقيقة؟',
    answer:
      'نعم، الخدمة مجانية 100%. الدقة الهندسية للتقدير الأولي تتراوح بين ±10% إلى 15%، لأنها تعتمد على بيانات إشعاع حقيقية (PVGIS 5.3) ومعادلات تأخذ بعين الاعتبار فقدان الحرارة والغبار في الأردن. وللحصول على دقة نهائية 100%، نوصي بزيارة ميدانية لقياس الظل وزاوية السقف.',
  },
  {
    id: 'estimates-vs-commercial-offers',
    question: 'لماذا تختلف تقديراتكم عن عروض بعض الشركات التجارية؟',
    answer:
      'نعتمد في حساباتنا على بيانات الإشعاع الدقيقة من PVGIS 5.3 (المفوضية الأوروبية) ونطبق نسبة أداء (PR) واقعية تبلغ 78% تأخذ بعين الاعتبار خسائر الحرارة والغبار في المناخ الأردني. بعض العروض التجارية قد تقدم أرقاماً متفائلة غير واقعية لغرض البيع، أو تهمل عوامل الفقد الحراري الذي يؤثر بشدة على الإنتاج في أشهر الصيف الأردنية.',
  },
  {
    id: 'bank-financing-feasibility',
    question: 'هل يمكن الاعتماد على هذه التقديرات للحصول على تمويل بنكي؟',
    answer:
      'التقديرات المقدمة هنا تعتبر «دراسة جدوى أولية» دقيقة وكافية لاتخاذ القرار الشخصي. ومع ذلك، تشترط البنوك الأردنية عادةً «دراسة جدوى فنية ومالية معتمدة وموقعة من مهندس مختص مسجل في نقابة المهندسين الأردنيين». يمكن لمنصتنا تزويدك بالتقرير الفني الأولي، ونرشح لك مكاتب هندسية معتمدة لإصدار الدراسة النهائية المطلوبة للبنك.',
  },
  {
    id: 'ongrid-offgrid-hybrid-jordan',
    question: 'ما الفرق الحقيقي بين الأنظمة (On-grid, Off-grid, Hybrid) في السياق الأردني؟',
    answer:
      '• On-grid (متصل بالشبكة): الأفضل اقتصادياً للأماكن المخدومة بالكهرباء. يعتمد على نظام «صافي القياس»، تكلفته الأقل وعائد استثماره الأعلى (فترة استرداد 4–6 سنوات)، ويتوقف عن العمل عند انقطاع التيار العام (لأسباب أمنية).\n• Hybrid (هجين): متصل بالشبكة ويحتوي على بطاريات. مثالي للمناطق التي تعاني من انقطاعات متكررة، حيث يوفر طاقة احتياطية للأحمال الأساسية، وتكلفته أعلى بسبب البطاريات.\n• Off-grid (منفصل تماماً): للمناطق النائية غير المخدومة بالشبكة. يتطلب بطاريات كبيرة وألواحاً أكثر، وتكلفته مرتفعة جداً وصيانته معقدة.',
  },
  {
    id: 'panel-quality-datasheet',
    question: 'كيف أميز بين لوح شمسي عالي الجودة وآخر رديء؟',
    answer:
      'ابحث عن ثلاث مواصفات أساسية في ورقة البيانات (Datasheet):\n• التصنيف Tier 1: من شركات عالمية مصنفة مالياً وتقنياً (مثل Jinko و Longi و JA Solar و Canadian Solar).\n• معامل الحرارة (Temperature Coefficient of Pmax): يجب أن يكون أفضل من -0.35%/°C لتقليل الفقد في حر الصيف الأردني.\n• ضمان الأداء الخطي: يضمن إنتاج 80.2% من الطاقة بعد 25 سنة. تجنب الألواح التي لا توفر ضماناً كتابياً واضحاً من المصنع الأصلي.',
  },
  {
    id: 'tariff-brackets',
    question: 'ما هي شرائح الكهرباء المدعومة وغير المدعومة في الأردن وكيف تؤثر على الجدوى؟',
    answer:
      'تُحتسب التعرفة المنزلية المدعومة في الأردن تصاعدياً: 50 فلساً لأول 300 ك.و.س، ثم 100 فلس من 301 إلى 600 ك.و.س، و200 فلس لما زاد عن 600 ك.و.س (مع 2.5 د.أ رسوم ثابتة)، بينما تبدأ التعرفة غير المدعومة من 120 فلساً حتى 1000 ك.و.س و150 فلساً لما زاد. كلما ارتفع الاستهلاك ودخلت الفاتورة الشرائح العليا، قصرت فترة الاسترداد إلى 4–6 سنوات.',
  },
  {
    id: 'three-phase-limit',
    question: 'متى يلزم تحويل العداد الكهربائي من 1 فاز إلى 3 فاز في الأردن؟',
    answer:
      'بموجب تعليمات شركات التوزيع (JEPCO و IDECO و EDCO)، يُسمح غالباً بربط أنظمة حتى 3.6–5 كيلوواط على عداد 1 فاز وفق استيعاب المحول في المنطقة، بينما يُشترط تقديم طلب تحويل العداد إلى 3 فاز ودفع رسوم التعديل قبل التركيب لأي نظام متصل بالشبكة تتجاوز قدرته 5 كيلوواط (حتى الحد المنزلي الأقصى 10 kW).',
  },
  {
    id: 'roof-space',
    question: 'كم مساحة السطح المطلوبة لتركيب منظومة طاقة شمسية؟',
    answer:
      'يحتاج كل 1 كيلوواط من الألواح الحديثة (بقدرة 550–610 واط للوح) إلى مساحة فعلية تتراوح بين 6.2 إلى 6.8 أمتار مربعة عند التركيب على سطح مستوٍ مع ترك مسافات بين الصفوف لتجنب تظليل الصف الأمامي للخلفي شتاءً. أما في حالة الهياكل المرتفعة (المظلات)، فتنخفض المساحة المطلوبة إلى نحو 5.5 متر مربع لكل كيلوواط.',
  },
];

