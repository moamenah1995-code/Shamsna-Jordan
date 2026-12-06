import { ROOF_STRUCTURE_OPTIONS } from '../data/jordanSolarData';
import type { CalculatorInput, FullSolarFeasibilityResult } from './calculatorEngine';

export type MaintenanceCategory =
  | 'cleaning'
  | 'inverter_electrical'
  | 'structural_bolts'
  | 'battery_storage';

export type EnvironmentExposureMode =
  | 'standard'
  | 'high_dust_open'
  | 'agricultural_trees';

export type ClimateZoneId =
  | 'coastal_marine'
  | 'desert_high_dust'
  | 'mountain_high_wind'
  | 'urban_moderate';

export type TaskPriority = 'mandatory' | 'recommended' | 'preventive';

export interface SolarMaintenanceTask {
  id: string;
  category: MaintenanceCategory;
  categoryLabelAr: string;
  titleAr: string;
  frequencyAr: string;
  bestTimeWindowAr: string;
  recommendedMonthsAr: string;
  priority: TaskPriority;
  priorityLabelAr: string;
  climateReasonAr: string;
  toolsAndSpecsAr: string[];
  checklistStepsAr: string[];
  estimatedDurationMin: number;
  canOwnerPerform: boolean;
}

export interface MonthlyMaintenanceCell {
  monthIndex: number; // 1..12
  monthNameAr: string;
  shortNameAr: string;
  climateTagAr: string;
  dustRisk: 'low' | 'medium' | 'high';
  cleaningSessions: number;
  inverterCheck: boolean;
  boltTorqueCheck: boolean;
  batteryCheck: boolean;
  summaryNoteAr: string;
}

export interface ClimateMaintenanceProfile {
  zoneId: ClimateZoneId;
  zoneTitleAr: string;
  governorateNameAr: string;
  municipalityAr?: string;
  summerMaxTempC: number;
  winterMinTempC: number;
  designWindKmh: number;
  isCoastalMarine: boolean;
  fastenerGradeAr: string;
  structureLabelAr: string;
  mountingLabelAr: string;
  cleaningCadenceSummaryAr: string;
  inverterCadenceSummaryAr: string;
  boltTorqueCadenceSummaryAr: string;
  climateRiskHighlightsAr: string[];
  liveWeatherNoteAr: string | null;
}

export interface SolarMaintenancePlan {
  profile: ClimateMaintenanceProfile;
  exposureMode: EnvironmentExposureMode;
  systemSizeKwp: number;
  panelCount: number;
  inverterCapacityKw: number;
  batteryKwh: number;
  hasBatteries: boolean;
  tiltDeg: number;
  protectedYieldPct: number;
  protectedKwhPerYear: number;
  protectedJodPerYear: number;
  contractorAnnualOmJod: number;
  diyEstimatedAnnualCostJod: number;
  annualCleaningCycles: number;
  annualInverterInspections: number;
  annualBoltInspections: number;
  tasks: SolarMaintenanceTask[];
  monthlyCalendar: MonthlyMaintenanceCell[];
}

const JORDAN_MONTHS: Array<{ index: number; nameAr: string; shortAr: string }> = [
  { index: 1, nameAr: 'كانون الثاني', shortAr: 'ك2' },
  { index: 2, nameAr: 'شباط', shortAr: 'شباط' },
  { index: 3, nameAr: 'آذار', shortAr: 'آذار' },
  { index: 4, nameAr: 'نيسان', shortAr: 'نيسان' },
  { index: 5, nameAr: 'أيار', shortAr: 'أيار' },
  { index: 6, nameAr: 'حزيران', shortAr: 'حزيران' },
  { index: 7, nameAr: 'تموز', shortAr: 'تموز' },
  { index: 8, nameAr: 'آب', shortAr: 'آب' },
  { index: 9, nameAr: 'أيلول', shortAr: 'أيلول' },
  { index: 10, nameAr: 'تشرين الأول', shortAr: 'ت1' },
  { index: 11, nameAr: 'تشرين الثاني', shortAr: 'ت2' },
  { index: 12, nameAr: 'كانون الأول', shortAr: 'ك1' },
];

export const ENVIRONMENT_EXPOSURE_OPTIONS: Array<{
  id: EnvironmentExposureMode;
  labelAr: string;
  descAr: string;
}> = [
  {
    id: 'standard',
    labelAr: 'بيئة سكنية/تجارية قياسية',
    descAr: 'مبنى داخل حي مخدوم بعيداً عن الكسارات أو الأشجار الكثيفة',
  },
  {
    id: 'high_dust_open',
    labelAr: 'موقع مكشوف أو كثير الغبار',
    descAr: 'قرب طرق صحراوية، ورش بناء، مصانع، أو أراضٍ ترابية مفتوحة',
  },
  {
    id: 'agricultural_trees',
    labelAr: 'مزرعة أو محيط أشجار وطيور',
    descAr: 'تساقط أوراق وحبوب لقاح أو فضلات طيور تسبب نقاطاً ساخنة (Hotspots)',
  },
];

export function resolveClimateZoneId(governorateId: string, isCoastalMarine: boolean): ClimateZoneId {
  if (isCoastalMarine || governorateId === 'aqaba') {
    return 'coastal_marine';
  }
  if (governorateId === 'maan' || governorateId === 'mafraq' || governorateId === 'zarqa') {
    return 'desert_high_dust';
  }
  if (
    governorateId === 'ajloun' ||
    governorateId === 'tafilah' ||
    governorateId === 'karak' ||
    governorateId === 'balqa' ||
    governorateId === 'jerash'
  ) {
    return 'mountain_high_wind';
  }
  return 'urban_moderate';
}

function getZoneTitleAr(zoneId: ClimateZoneId): string {
  switch (zoneId) {
    case 'coastal_marine':
      return 'مناخ ساحلي بحري شديد الحرارة والملوحة';
    case 'desert_high_dust':
      return 'مناخ صحراوي / بادية عالي الغبار والإشعاع';
    case 'mountain_high_wind':
      return 'مناخ جبلي عالي الرياح والبرودة الشتوية';
    case 'urban_moderate':
    default:
      return 'مناخ معتدل شبه جاف مع غبار خماسيني موسمي';
  }
}

export function generateSolarMaintenancePlan(
  input: CalculatorInput,
  result: FullSolarFeasibilityResult,
  exposureMode: EnvironmentExposureMode = 'standard'
): SolarMaintenancePlan {
  const gov = result.governorate;
  const zoneId = resolveClimateZoneId(gov.id, gov.isCoastalMarine);
  const hasBatteries =
    result.systemArchitecture === 'hybrid' || result.systemArchitecture === 'off_grid';
  const isElevated = input.mountingType === 'elevated';
  const roofType = input.roofStructureType ?? 'concrete';
  const roofInfo = ROOF_STRUCTURE_OPTIONS.find((item) => item.id === roofType);
  const structureLabelAr = roofInfo?.labelAr ?? 'سطح خرساني مسلح (باطون)';
  const mountingLabelAr = isElevated
    ? 'هيكل مرتفع (برجولا / مظلة عالية الارتفاع)'
    : 'تثبيت قياسي على السطح / الأرض';

  const lowTiltFactor = result.tiltDeg < 18;
  const highWindSite = gov.designWindKmh >= 135 || isElevated;
  const highHeatSite = gov.summerMaxTempC >= 41;
  const fastenerGradeAr = gov.isCoastalMarine
    ? 'ستانلس ستيل بحري SS316 (A4-80) مقاوم للرطوبة المالحة'
    : 'ستانلس ستيل SS304 + مقاطع ألمنيوم 6005-T5 أو حديد HDG ≥ 85µm';

  // Cadence calculations driven by climate zone, exposure, and panel tilt
  let summerCleaningIntervalAr = 'كل 21–30 يوماً';
  let khamasinCleaningIntervalAr = 'كل 14–21 يوماً';
  let winterCleaningNoteAr = 'تنظيف بعد العواصف الترابية فقط (الأمطار تساعد على الغسيل)';

  if (zoneId === 'coastal_marine') {
    summerCleaningIntervalAr = 'كل 10–14 يوماً';
    khamasinCleaningIntervalAr = 'كل 10–14 يوماً';
    winterCleaningNoteAr = 'شطف كل 30 يوماً لإزالة ترسبات الرطوبة المالحة والغبار';
  } else if (zoneId === 'desert_high_dust') {
    summerCleaningIntervalAr = 'كل 14–21 يوماً';
    khamasinCleaningIntervalAr = 'كل 10–14 يوماً';
    winterCleaningNoteAr = 'كل 30–45 يوماً أو مباشرة بعد أي عاصفة رملية';
  } else if (zoneId === 'mountain_high_wind') {
    summerCleaningIntervalAr = 'كل 25–30 يوماً';
    khamasinCleaningIntervalAr = 'كل 14–21 يوماً (غبار الربيع وحبوب اللقاح)';
    winterCleaningNoteAr = 'تعتمد على الأمطار مع إزالة أي ثلوج أو أوراق متراكمة بعد المنخفضات';
  }

  if (exposureMode === 'high_dust_open') {
    summerCleaningIntervalAr = 'كل 10–14 يوماً';
    khamasinCleaningIntervalAr = 'أسبوعياً بعد موجات الغبار';
  } else if (exposureMode === 'agricultural_trees') {
    summerCleaningIntervalAr = 'كل 14 يوماً (مع فحص أسبوعي لفضلات الطيور)';
    khamasinCleaningIntervalAr = 'كل 10–14 يوماً';
  } else if (lowTiltFactor && zoneId === 'urban_moderate') {
    summerCleaningIntervalAr = 'كل 14–21 يوماً (بسبب انخفاض زاوية الميل)';
  }

  const cleaningCadenceSummaryAr = `${khamasinCleaningIntervalAr} في الربيع · ${summerCleaningIntervalAr} صيفاً`;

  const annualInverterInspections = highHeatSite || exposureMode === 'high_dust_open' ? 4 : 2;
  const inverterCadenceSummaryAr =
    annualInverterInspections === 4
      ? 'ربع سنوي (كل 3 أشهر) قبل وبعد ذروة الحر'
      : 'مرتين سنوياً (ربيع قبل الصيف + خريف قبل الشتاء)';

  const annualBoltInspections = highWindSite || gov.isCoastalMarine ? 2 : 1;
  const boltTorqueCadenceSummaryAr =
    annualBoltInspections === 2
      ? 'مرتين سنوياً (تشرين الأول قبل الشتاء + آذار بعد العواصف)'
      : 'سنوياً قبل الموسم المطري (تشرين الأول) + فحص بعد العواصف القوية';

  // Climate highlights tailored to selected governorate & structure
  const climateRiskHighlightsAr: string[] = [];
  if (gov.isCoastalMarine) {
    climateRiskHighlightsAr.push(
      `مناخ العقبة البحري (${gov.summerMaxTempC}°C): خطر مزدوج من تآكل المرابط بالرطوبة المالحة وانخفاض قدرة العاكس حرارياً في تموز وآب.`
    );
  } else if (zoneId === 'desert_high_dust') {
    climateRiskHighlightsAr.push(
      `غبار البادية ورياح الخماسين في ${gov.nameAr}: تراكم الرمال الناعمة قد يخفض الإنتاج 10%–18% إذا تأخر الغسيل خلال أشهر الربيع والصيف.`
    );
  } else if (zoneId === 'mountain_high_wind') {
    climateRiskHighlightsAr.push(
      `مرتفعات ${gov.nameAr} (رياح حتى ${gov.designWindKmh} كم/س وصقيع ${gov.winterMinTempC}°C): الأولوية لشد البراغي بمفتاح العزم وعزل نقاط التثبيت قبل منخفضات الشتاء.`
    );
  } else {
    climateRiskHighlightsAr.push(
      `مناخ ${gov.nameAr} (${gov.winterMinTempC}°C إلى ${gov.summerMaxTempC}°C): الجمع بين موجات الغبار الربيعية (آذار–أيار) والمنخفضات الشتوية يتطلب موازنة التنظيف مع إحكام الشد الميكانيكي.`
    );
  }

  if (lowTiltFactor) {
    climateRiskHighlightsAr.push(
      `زاوية الميل الحالية (${result.tiltDeg}°) منخفضة نسبياً؛ الغسيل الطبيعي بالأمطار أضعف وتتجمع الأتربة عند الحافة السفلية للألواح.`
    );
  }
  if (isElevated) {
    climateRiskHighlightsAr.push(
      'الهيكل المرتفع (البرجولا) يتعرض لقوى رفع هوائية مضاعفة؛ يُنصح بفحص مسامير التثبيت واللحامات مرتين سنوياً.'
    );
  }
  if (roofType === 'sandwich_panel') {
    climateRiskHighlightsAr.push(
      'سقف الساندويش بانل يتطلب فحص جوانات العزل (EPDM) وبراغي السقف الذاتية سنوياً لمنع تسرب مياه الأمطار.'
    );
  } else if (roofType === 'tile') {
    climateRiskHighlightsAr.push(
      'السقف القرميدي يتطلب فحص خطافات التثبيت وسلامة حبات القرميد المحيطة قبل موسم الأمطار.'
    );
  } else if (roofType === 'ground') {
    climateRiskHighlightsAr.push(
      'التركيب الأرضي يتطلب قص الأعشاب الجافة صيفاً أسفل الألواح لمنع التظليل وخطر الحرائق، مع فحص قواعد الباطون.'
    );
  }

  if (exposureMode === 'high_dust_open') {
    climateRiskHighlightsAr.push(
      'وضع الموقع المكشوف مفعّل: تم تكثيف وتيرة غسيل الألواح وتنظيف مراوح ومرشحات العاكس من الغبار الدقيق.'
    );
  } else if (exposureMode === 'agricultural_trees') {
    climateRiskHighlightsAr.push(
      'وضع المحيط الزراعي مفعّل: يجب إزالة فضلات الطيور وأوراق الأشجار فوراً لمنع تلف الخلايا بنقاط الحرارة المرتفعة (Hotspots).'
    );
  }

  const weather = result.siteLocation?.weather;
  const liveWeatherNoteAr =
    weather && weather.source === 'live_open_meteo'
      ? `رصد الطقس الحي للموقع المثبّت: ${weather.conditionAr} · حرارة حالية ${weather.temperatureC}°C · رياح ${weather.windSpeedKmh} كم/س · رطوبة ${weather.humidityPct}%`
      : null;

  // Build 12-Month Climatic Calendar Matrix
  let annualCleaningCycles = 0;
  const monthlyCalendar: MonthlyMaintenanceCell[] = JORDAN_MONTHS.map((m) => {
    const isRainyWinter = m.index === 12 || m.index === 1 || m.index === 2;
    const isKhamasin = m.index === 3 || m.index === 4 || m.index === 5;
    const isPeakSummer = m.index === 6 || m.index === 7 || m.index === 8 || m.index === 9;
    const isPreWinter = m.index === 10 || m.index === 11;

    let dustRisk: 'low' | 'medium' | 'high' = 'medium';
    let climateTagAr = '';
    let cleaningSessions = 1;

    if (isRainyWinter) {
      dustRisk = zoneId === 'coastal_marine' || zoneId === 'desert_high_dust' ? 'medium' : 'low';
      climateTagAr =
        zoneId === 'coastal_marine'
          ? 'شتاء دافئ ورطوبة ساحلية'
          : zoneId === 'mountain_high_wind'
            ? 'منخفضات مطرية ورياح وصقيع'
            : 'موسم الأمطار والمنخفضات';
      cleaningSessions =
        zoneId === 'coastal_marine' || zoneId === 'desert_high_dust' || exposureMode !== 'standard'
          ? 1
          : 0;
    } else if (isKhamasin) {
      dustRisk = 'high';
      climateTagAr =
        zoneId === 'mountain_high_wind'
          ? 'رياح الخماسين وحبوب اللقاح'
          : 'ذروة الخماسين والعواصف الغبارية';
      cleaningSessions =
        zoneId === 'coastal_marine' ||
        zoneId === 'desert_high_dust' ||
        exposureMode !== 'standard'
          ? 3
          : 2;
    } else if (isPeakSummer) {
      dustRisk = zoneId === 'desert_high_dust' || zoneId === 'coastal_marine' ? 'high' : 'medium';
      climateTagAr =
        m.index === 7 || m.index === 8
          ? `ذروة الإجهاد الحراري (حتى ${gov.summerMaxTempC}°C)`
          : 'جفاف صيفي وإشعاع مرتفع';
      if (zoneId === 'coastal_marine' || exposureMode === 'high_dust_open') {
        cleaningSessions = 3;
      } else if (
        zoneId === 'desert_high_dust' ||
        exposureMode === 'agricultural_trees' ||
        lowTiltFactor
      ) {
        cleaningSessions = 2;
      } else {
        cleaningSessions = 1;
      }
    } else if (isPreWinter) {
      dustRisk = m.index === 10 ? 'medium' : 'low';
      climateTagAr =
        m.index === 10 ? 'انتهاء الصيف وأولى أمطار الخريف' : 'تجهيز ما قبل العواصف الشتوية';
      cleaningSessions = m.index === 10 ? (zoneId === 'desert_high_dust' ? 2 : 1) : 1;
    }

    annualCleaningCycles += cleaningSessions;

    const inverterCheck =
      annualInverterInspections === 4
        ? m.index === 2 || m.index === 5 || m.index === 8 || m.index === 11
        : m.index === 5 || m.index === 10;

    const boltTorqueCheck =
      annualBoltInspections === 2 ? m.index === 3 || m.index === 10 : m.index === 10;

    const batteryCheck =
      hasBatteries && (m.index === 5 || m.index === 10 || (highHeatSite && m.index === 8));

    const actions: string[] = [];
    if (cleaningSessions > 0) {
      actions.push(`تنظيف ألواح (×${cleaningSessions})`);
    } else {
      actions.push('غسيل طبيعي بالأمطار + فحص بصري');
    }
    if (inverterCheck) actions.push('فحص العاكس والكهرباء');
    if (boltTorqueCheck) actions.push('شد البراغي والهيكل');
    if (batteryCheck) actions.push('فحص البطاريات');

    return {
      monthIndex: m.index,
      monthNameAr: m.nameAr,
      shortNameAr: m.shortAr,
      climateTagAr,
      dustRisk,
      cleaningSessions,
      inverterCheck,
      boltTorqueCheck,
      batteryCheck,
      summaryNoteAr: actions.join(' · '),
    };
  });

  // Build detailed actionable maintenance tasks
  const tasks: SolarMaintenanceTask[] = [
    {
      id: 'panel-washing-routine',
      category: 'cleaning',
      categoryLabelAr: 'تنظيف الألواح الشمسية',
      titleAr: 'غسيل زجاج الألواح وإزالة الغبار والأملاح',
      frequencyAr: `${khamasinCleaningIntervalAr} (خماسين) · ${summerCleaningIntervalAr} (صيفاً)`,
      bestTimeWindowAr: 'فجراً قبل الساعة 7:30 صباحاً أو بعد الغروب بنصف ساعة (الزجاج بارد)',
      recommendedMonthsAr: 'آذار – تشرين الأول (وبعد كل عاصفة غبارية في الشتاء)',
      priority: 'mandatory',
      priorityLabelAr: 'إلزامي للحفاظ على الإنتاج',
      climateReasonAr:
        zoneId === 'coastal_marine'
          ? 'في العقبة تلتصق الرطوبة المالحة بالغبار الناعم لتكوين قشرة صعبة تعيق نفاذ الضوء؛ الغسيل الصباحي بالماء المحلّى يمنع تكلّس الزجاج.'
          : zoneId === 'desert_high_dust'
            ? `في ${gov.nameAr} ترتفع نسبة الأتربة الصحراوية الجافة؛ ترك الغبار يقلل الإنتاجية 10%–18% ويرفع حرارة الخلايا.`
            : `في ${gov.nameAr} تتركز موجات الغبار خلال الربيع والخماسين مع بقايا الطيور، وتنظيفها يحمي من النقاط الساخنة.`,
      toolsAndSpecsAr: [
        'ماء منخفض الأملاح (TDS < 200 ppm / ماء مفلتر أو أمطار) لمنع البقع الكلسية',
        'فرشاة ناعمة بمقبض تلسكوبي أو ممسحة مايكروفايبر (بدون مساحيق كيميائية كاشطة)',
        'ممنوع استخدام مضخات الضغط العالي (High-Pressure Washer) أو المشي فوق الألواح',
      ],
      checklistStepsAr: [
        'فصل قاطع التيار المستمر (DC Isolator) أو اختيار وقت الصباح الباكر قبل بدء الحمل العالي.',
        'شطف الغبار السطحي بالماء أولاً قبل ملامسة الزجاج بالفرشاة لتجنب خدش طبقة الطلاء المضادة للانعكاس (AR Coating).',
        'سحب المياه من الأعلى إلى الأسفل وتجفيف الحافة السفلية لإطار الألمنيوم.',
        exposureMode === 'agricultural_trees'
          ? 'تليين فضلات الطيور وأوراق الأشجار بالماء الدافئ الخفيف أولاً وعدم كشطها بأداة حادة.'
          : 'فحص الزجاج بصرياً للتأكد من عدم وجود شروخ مجهرية أو تلون غير طبيعي حول الخلايا.',
      ],
      estimatedDurationMin: Math.max(20, Math.min(90, Math.round(result.panelCount * 2.2))),
      canOwnerPerform: true,
    },
    {
      id: 'hotspot-edge-inspection',
      category: 'cleaning',
      categoryLabelAr: 'تنظيف الألواح الشمسية',
      titleAr: 'تنظيف حواف الإطار السفلي ومكافحة النقاط الساخنة',
      frequencyAr: lowTiltFactor || exposureMode === 'agricultural_trees' ? 'شهرياً' : 'كل 3 أشهر',
      bestTimeWindowAr: 'صباحاً قبل الظهيرة',
      recommendedMonthsAr: 'طوال العام (خاصة بعد الخماسين ونهاية الصيف)',
      priority: lowTiltFactor || exposureMode === 'agricultural_trees' ? 'mandatory' : 'recommended',
      priorityLabelAr: lowTiltFactor || exposureMode === 'agricultural_trees' ? 'إلزامي' : 'موصى به',
      climateReasonAr:
        lowTiltFactor
          ? `زاوية الميل (${result.tiltDeg}°) أقل من 18°، مما يسبب ترسب شريط طيني عند الحافة السفلية يغطي صف الخلايا السفلي.`
          : 'تراكم الطين أو فضلات الطيور عند حافة اللوح يفعّل ثنائيات التمرير (Bypass Diodes) ويخفض جهد السلسلة كاملة.',
      toolsAndSpecsAr: [
        'قطعة مايكروفايبر مبللة بالماء النظيف',
        'تطبيق متابعة الإنفيرتر لمراقبة استقرار جهد كل String',
      ],
      checklistStepsAr: [
        'مسح شريط الطين المتجمع على الحافة السفلية للإطار المعدني حتى لا يظلّل خلايا الصف الأخير.',
        'التحقق من عدم وجود أعشاش طيور أو قوارض أسفل الألواح تقطع أسلاك DC.',
        'مقارنة إنتاج اليوم الصافي في تطبيق العاكس مع الأيام المماثلة لاكتشاف أي هبوط غير مبرر.',
      ],
      estimatedDurationMin: 20,
      canOwnerPerform: true,
    },
    {
      id: 'inverter-cooling-dust-service',
      category: 'inverter_electrical',
      categoryLabelAr: 'فحص العاكس والكهرباء',
      titleAr: 'تنظيف مراوح التبريد ومبدّد الحرارة للعاكس (Inverter)',
      frequencyAr: inverterCadenceSummaryAr,
      bestTimeWindowAr: 'صباحاً في جو معتدل بعد عزل القواطع بأمان',
      recommendedMonthsAr:
        annualInverterInspections === 4 ? 'شباط، أيار، آب، تشرين الثاني' : 'أيار وتشرين الأول',
      priority: 'mandatory',
      priorityLabelAr: 'إلزامي لمنع الهبوط الحراري',
      climateReasonAr:
        highHeatSite
          ? `درجات الحرارة الصيفية في ${gov.nameAr} تصل إلى ${gov.summerMaxTempC}°C؛ انسداد زعانف التبريد بالغبار يسبب فصل العاكس أو تقليص القدرة (Thermal Derating).`
          : `تراكم الغبار الخماسيني داخل مراوح العاكس يرفع حرارة المكثفات الداخلية ويقصر عمرها التشغيلي.`,
      toolsAndSpecsAr: [
        `عاكس بقدرة ${result.inverterCapacityKw} kW (${result.isThreePhaseSystem ? '3 فاز' : '1 فاز'})`,
        'منفاخ هواء جاف منخفض الضغط أو مكنسة كهربائية جافة + فرشاة ناعمة غير موصلة',
        'عدم استخدام الماء أو البخاخات السائلة مطلقاً بالقرب من العاكس',
      ],
      checklistStepsAr: [
        'عزل قاطع AC الرئيسي ثم قاطع DC للإنفيرتر والانتظار 5 دقائق لتفريغ المكثفات.',
        'فك فلتر الغبار (إن وُجد) وتنظيفه بالهواء الجاف، وتنظيف زعانف المبدّد الحراري الخلفية.',
        'التأكد من دوران مراوح التبريد بحرية دون صوت احتكاك، وبقاء خلوص تهوية ≥ 20 سم حول العاكس.',
        'مراجعة سجل الأعطال (Fault History) في شاشة العاكس أو التطبيق للتأكد من عدم ارتفاع الحرارة أو جهد الشبكة.',
      ],
      estimatedDurationMin: 30,
      canOwnerPerform: false,
    },
    {
      id: 'electrical-spd-breakers-audit',
      category: 'inverter_electrical',
      categoryLabelAr: 'فحص العاكس والكهرباء',
      titleAr: 'فحص مانعات الصواعق (SPD) وقواطع AC/DC وتوازن الـ Strings',
      frequencyAr: 'مرتين سنوياً (قبل الصيف + قبل الشتاء)',
      bestTimeWindowAr: 'نهاراً بسطوع مستقر لفحص تيارات MPPT ثم العزل للفحص الميكانيكي',
      recommendedMonthsAr: 'نيسان/أيار · تشرين الأول',
      priority: 'mandatory',
      priorityLabelAr: 'إلزامي للسلامة الكهربائية',
      climateReasonAr:
        zoneId === 'mountain_high_wind'
          ? `انخفاض الحرارة الشتوية في ${gov.nameAr} إلى ${gov.winterMinTempC}°C يرفع جهد الدائرة المفتوحة (Voc) للألواح؛ فحص مانعات الصواعق والتوصيلات أساسي قبل العواصف الرعدية.`
          : 'التمدد والانكماش الحراري اليومي بين الصيف والشتاء في الأردن قد يرخي براغي القواطع أو يتلف مانعات الصواعق.',
      toolsAndSpecsAr: [
        'جهاز قياس متعددة / Clamp Meter DC-AC + كاميرا حرارية (عند الفني المختص)',
        'مفك عزم معزول 1000V لفحص شد براغي القواطع والبارات',
      ],
      checklistStepsAr: [
        'فحص نافذة المؤشر على مانع الصواعق DC SPD و AC SPD (يجب أن تكون خضراء؛ اللون الأحمر يعني استبدال الخرطوشة فوراً).',
        'التحقق من عدم وجود اسوداد أو سخونة زائدة على قواطع الحماية وموصلات MC4 وتطابق جهد/تيار مدخلات MPPT.',
        'التأكد من سلامة مواسير الكوابل (UV-PVC أو EMT) وعدم تعرض عزل كابل 4/6 مم² للشمس المباشرة.',
        result.systemArchitecture !== 'off_grid'
          ? `التأكد من سلامة العداد ثنائي الاتجاه (${result.utility.shortName}) وخلو اللوحة من أي رطوبة.`
          : 'التحقق من توازن جهد الشحن وقاطع الحماية بين منظم الشحن والألواح.',
      ],
      estimatedDurationMin: 45,
      canOwnerPerform: false,
    },
    {
      id: 'structural-bolt-torque-check',
      category: 'structural_bolts',
      categoryLabelAr: 'شد البراغي والهيكل',
      titleAr: `شد براغي المرابط والهيكل بمفتاح العزم (${gov.isCoastalMarine ? 'SS316' : 'SS304'})`,
      frequencyAr: boltTorqueCadenceSummaryAr,
      bestTimeWindowAr: 'صباحاً في يوم هادئ غير عاصف',
      recommendedMonthsAr:
        annualBoltInspections === 2
          ? 'تشرين الأول (قبل المنخفضات) + آذار (بعد الشتاء)'
          : 'تشرين الأول (قبل بدء موسم الرياح والأمطار)',
      priority: 'mandatory',
      priorityLabelAr: 'إلزامي لمقاومة الرياح',
      climateReasonAr:
        highWindSite
          ? `سرعة الرياح التصميمية في ${gov.nameAr} تصل إلى ${gov.designWindKmh} كم/س${isElevated ? ' مع هيكل مرتفع معرض لقوى رفع مضاعفة' : ''}؛ فحص العزم يحمي الألواح من الاهتزاز أو التخلخل.`
          : gov.isCoastalMarine
            ? 'الرطوبة البحرية في العقبة تسرّع التآكل الجلفاني إذا تضررت طبقة الأكسدة أو تراكم الملح حول البراغي.'
            : `التفاوت الحراري بين شتاء ${gov.nameAr} (${gov.winterMinTempC}°C) وصيفها (${gov.summerMaxTempC}°C) يسبب ارتخاءً تدريجياً في براغي المرابط.`,
      toolsAndSpecsAr: [
        `مفتاح عزم معاير (Torque Wrench): 14–16 N·m لبراغي M8 (Mid/End Clamps) و 25–30 N·m لبراغي M10`,
        `قطع غيار مطابقة: ${fastenerGradeAr}`,
        'فرشاة سلكية ناعمة وبخاخ حماية للأسطح المجلفنة عند الحاجة',
      ],
      checklistStepsAr: [
        'اختبار شد مرابط التثبيت الوسطية والطرفية (Mid & End Clamps) على كل صف بعزم 14–16 N·m دون سحق إطار الألمنيوم.',
        'فحص وإعادة شد براغي L-Feet وقواعد التثبيت M10 بعزم 25–30 N·m والتأكد من ثبات البراغي الإسمنتية أو الكيميائية.',
        gov.isCoastalMarine
          ? 'التأكد من خلو جميع البراغي من الصدأ الأحمر، واستبدال أي برغي عادي بآخر بحري SS316 فوراً.'
          : 'فحص طلاء الجلفنة (HDG) عند نقاط اللحام أو القص ومعالجتها بدهان غني بالزنك إذا ظهر أي تأكسد.',
        'التحقق من تثبيت موصلات MC4 وكوابل DC بأربطة مقاومة للأشعة فوق البنفسجية (UV Cable Ties) مرفوعة عن السطح.',
      ],
      estimatedDurationMin: Math.max(40, Math.round(result.panelCount * 2.5)),
      canOwnerPerform: false,
    },
    {
      id: 'roof-waterproofing-earthing',
      category: 'structural_bolts',
      categoryLabelAr: 'شد البراغي والهيكل',
      titleAr: `فحص العزل المائي (${structureLabelAr}) ومقاومة التأريض (< 5 Ω)`,
      frequencyAr: 'سنوياً قبل موسم الأمطار (تشرين الأول)',
      bestTimeWindowAr: 'صباحاً قبل هطول الأمطار الموسمية',
      recommendedMonthsAr: 'تشرين الأول',
      priority: 'preventive',
      priorityLabelAr: 'وقائي لحماية المبنى',
      climateReasonAr: `الأمطار الغزيرة المفاجئة في الأردن (${mountingLabelAr}) تتطلب التأكد من سلامة العزل حول القواعد ومنع تجمع المياه في مسارات الكوابل.`,
      toolsAndSpecsAr: [
        'جهاز فحص مقاومة الأرضي (Earth Tester) للتحقق من مقاومة < 5 أوم',
        roofType === 'sandwich_panel'
          ? 'جوانات EPDM + مادة عزل بولي يوريثان (Sikalastic)'
          : 'مادة عزل مرنة مقاومة للشمس (Sikalastic / إيبوكسي معتمد) عند القواعد',
      ],
      checklistStepsAr: [
        roofType === 'sandwich_panel'
          ? 'فحص جوانات EPDM وبراغي التثبيت على صاج الساندويش بانل واستبدال أي جوان متشقق.'
          : roofType === 'tile'
            ? 'فحص القرميد المحيط بخطافات التثبيت المعدنية للتأكد من عدم وجود كسر أو إزاحة.'
            : roofType === 'ground'
              ? 'فحص القواعد الخرسانية الأرضية وإزالة الأعشاب الجافة المحيطة بسياج المحطة.'
              : 'فحص طبقة العزل المائي حول قواعد الباطون والتأكد من عدم استخدام السيليكون العادي.',
        'فحص استمرارية سلك التأريض الأخضر/الأصفر (6 مم² على الأقل) الموصول بجميع سكك الألواح والهيكل.',
        'فحص حفرة قضيب التأريض (Earthing Pit) وسلامة المربط النحاسي وقياس المقاومة لتبقى أقل من 5 Ω.',
      ],
      estimatedDurationMin: 35,
      canOwnerPerform: false,
    },
  ];

  if (hasBatteries) {
    tasks.push({
      id: 'battery-bms-check',
      category: 'battery_storage',
      categoryLabelAr: 'صيانة البطاريات والتخزين',
      titleAr: `فحص بطاريات الليثيوم (${result.batteryKwh} kWh LiFePO4) ونظام التحويل`,
      frequencyAr: highHeatSite ? '3 مرات سنوياً (أيار، آب، تشرين الأول)' : 'مرتين سنوياً (أيار وتشرين الأول)',
      bestTimeWindowAr: 'صباحاً مع فحص درجة حرارة غرفة البطاريات',
      recommendedMonthsAr: highHeatSite ? 'أيار، آب، تشرين الأول' : 'أيار وتشرين الأول',
      priority: 'mandatory',
      priorityLabelAr: 'إلزامي لحماية البطاريات',
      climateReasonAr:
        highHeatSite
          ? `ارتفاع الحرارة في ${gov.nameAr} يؤثر على العمر الافتراضي لخلايا LiFePO4؛ يجب الحفاظ على الغرفة تحت 30°C وتجنب الشحن تحت الصفر.`
          : `التحقق من توازن الخلايا وتفعيل Cutoff بنسبة 20% ومفتاح التحويل اليدوي (Bypass) يضمن عمل النظام عند انقطاع الشبكة.`,
      toolsAndSpecsAr: [
        'بطارية LiFePO4 + كابل اتصال BMS متصل بالعاكس الهجين/المستقل',
        'مفتاح عزم معزول لأقطاب البطارية + مقياس حرارة للغرفة',
      ],
      checklistStepsAr: [
        'التحقق من إحكام شد أقطاب التيار العالي (+/-) للبطاريات وخلوها من أي تأكسد أو سخونة.',
        'مراجعة قراءات SOH (صحة البطارية) وتوازن جهد الخلايا في شاشة BMS والتأكد من ضبط حد القطع (Cutoff) عند 20%.',
        'اختبار عمل مفتاح التحويل اليدوي Bypass (I-0-II) ومراقبة فصل الأحمال غير الأساسية عند محاكاة الانقطاع.',
        'التأكد من عمل تهوية غرفة البطاريات (أو التبريد الصيفي) وبقاء الحرارة المثالية بين 15°C و 28°C.',
      ],
      estimatedDurationMin: 30,
      canOwnerPerform: false,
    });
  }

  // Quantified yield protection calculation
  let protectedYieldPct = 6.5;
  if (zoneId === 'coastal_marine') protectedYieldPct = 9.5;
  else if (zoneId === 'desert_high_dust') protectedYieldPct = 9.0;
  else if (zoneId === 'mountain_high_wind') protectedYieldPct = 6.0;

  if (exposureMode === 'high_dust_open') protectedYieldPct += 2.0;
  else if (exposureMode === 'agricultural_trees') protectedYieldPct += 1.5;
  if (lowTiltFactor) protectedYieldPct += 1.0;

  protectedYieldPct = Number(Math.min(13.5, protectedYieldPct).toFixed(1));
  const protectedKwhPerYear = Math.round(result.annualGenerationKwh * (protectedYieldPct / 100));
  const protectedJodPerYear = Math.round(result.annualSavingsJod * (protectedYieldPct / 100));
  const diyEstimatedAnnualCostJod = Math.max(
    10,
    Math.round(annualCleaningCycles * Math.max(1, result.panelCount * 0.12))
  );

  return {
    profile: {
      zoneId,
      zoneTitleAr: getZoneTitleAr(zoneId),
      governorateNameAr: gov.nameAr,
      municipalityAr: input.municipalityAr,
      summerMaxTempC: gov.summerMaxTempC,
      winterMinTempC: gov.winterMinTempC,
      designWindKmh: gov.designWindKmh,
      isCoastalMarine: gov.isCoastalMarine,
      fastenerGradeAr,
      structureLabelAr,
      mountingLabelAr,
      cleaningCadenceSummaryAr,
      inverterCadenceSummaryAr,
      boltTorqueCadenceSummaryAr,
      climateRiskHighlightsAr,
      liveWeatherNoteAr,
    },
    exposureMode,
    systemSizeKwp: result.systemSizeKwp,
    panelCount: result.panelCount,
    inverterCapacityKw: result.inverterCapacityKw,
    batteryKwh: result.batteryKwh,
    hasBatteries,
    tiltDeg: result.tiltDeg,
    protectedYieldPct,
    protectedKwhPerYear,
    protectedJodPerYear,
    contractorAnnualOmJod: result.annualOmCostJod,
    diyEstimatedAnnualCostJod,
    annualCleaningCycles,
    annualInverterInspections,
    annualBoltInspections,
    tasks,
    monthlyCalendar,
  };
}

function escapeCsvCell(value: string): string {
  const normalized = value.replace(/\r?\n/g, ' ').replace(/"/g, '""');
  return `"${normalized}"`;
}

export function buildMaintenanceCsv(plan: SolarMaintenancePlan): string {
  const header = [
    'المحافظة',
    'حجم النظام (kWp)',
    'الفئة',
    'المهمة',
    'الأولوية',
    'التكرار الموصى به',
    'الأشهر الموصى بها',
    'التوقيت المثالي',
    'الأدوات والمواصفات',
    'خطوات التنفيذ',
  ];

  const rows = plan.tasks.map((task) => [
    plan.profile.governorateNameAr,
    String(plan.systemSizeKwp),
    task.categoryLabelAr,
    task.titleAr,
    task.priorityLabelAr,
    task.frequencyAr,
    task.recommendedMonthsAr,
    task.bestTimeWindowAr,
    task.toolsAndSpecsAr.join(' | '),
    task.checklistStepsAr.join(' | '),
  ]);

  const monthHeader = ['الشهر', 'الحالة المناخية', 'خطر الغبار', 'مرات تنظيف الألواح', 'فحص العاكس', 'شد البراغي', 'ملخص الشهر'];
  const monthRows = plan.monthlyCalendar.map((m) => [
    m.monthNameAr,
    m.climateTagAr,
    m.dustRisk === 'high' ? 'مرتفع' : m.dustRisk === 'medium' ? 'متوسط' : 'منخفض',
    String(m.cleaningSessions),
    m.inverterCheck ? 'نعم' : 'لا',
    m.boltTorqueCheck ? 'نعم' : 'لا',
    m.summaryNoteAr,
  ]);

  const lines = [
    header.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
    '',
    monthHeader.map(escapeCsvCell).join(','),
    ...monthRows.map((row) => row.map(escapeCsvCell).join(',')),
  ];

  // UTF-8 BOM for proper Arabic rendering in Microsoft Excel
  return `\uFEFF${lines.join('\r\n')}`;
}

function formatIcsDate(year: number, month: number, day: number, hour: number): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${year}${pad(month)}${pad(day)}T${pad(hour)}0000`;
}

export function buildMaintenanceIcs(plan: SolarMaintenancePlan): string {
  const now = new Date();
  const baseYear = now.getFullYear();
  const nextMonth = now.getMonth() + 2 > 12 ? 1 : now.getMonth() + 2;
  const startYear = now.getMonth() + 2 > 12 ? baseYear + 1 : baseYear;
  const stamp = `${baseYear}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate()
  ).padStart(2, '0')}T080000Z`;

  const cleaningIntervalDays =
    plan.profile.zoneId === 'coastal_marine' || plan.exposureMode === 'high_dust_open'
      ? 14
      : plan.profile.zoneId === 'desert_high_dust' || plan.exposureMode === 'agricultural_trees'
        ? 18
        : 25;

  const events = [
    {
      uid: `shamsna-cleaning-${plan.profile.governorateNameAr}-${baseYear}@shamsna.jo`,
      dtstart: formatIcsDate(startYear, nextMonth, 1, 7),
      dtend: formatIcsDate(startYear, nextMonth, 1, 8),
      rrule: `FREQ=DAILY;INTERVAL=${cleaningIntervalDays};COUNT=12`,
      summary: `تنظيف الألواح الشمسية (${plan.systemSizeKwp} kWp · ${plan.profile.governorateNameAr})`,
      description: `غسيل الزجاج بماء قليل الأملاح (<200 ppm) فجراً قبل 7:30 صباحاً. التكرار الموصى به: ${plan.profile.cleaningCadenceSummaryAr}`,
    },
    {
      uid: `shamsna-inverter-summer-${baseYear}@shamsna.jo`,
      dtstart: formatIcsDate(baseYear + (now.getMonth() >= 4 ? 1 : 0), 5, 10, 9),
      dtend: formatIcsDate(baseYear + (now.getMonth() >= 4 ? 1 : 0), 5, 10, 10),
      rrule: 'FREQ=YEARLY',
      summary: `فحص العاكس ومراوح التبريد ومانعات الصواعق (${plan.inverterCapacityKw} kW)`,
      description: `تنظيف زعانف التبريد بالهواء الجاف وفحص SPD وتوازن MPPT قبل حر الصيف في ${plan.profile.governorateNameAr}.`,
    },
    {
      uid: `shamsna-bolts-winter-${baseYear}@shamsna.jo`,
      dtstart: formatIcsDate(baseYear + (now.getMonth() >= 9 ? 1 : 0), 10, 15, 9),
      dtend: formatIcsDate(baseYear + (now.getMonth() >= 9 ? 1 : 0), 10, 15, 11),
      rrule: 'FREQ=YEARLY',
      summary: `شد براغي الهيكل (Torque Wrench) وفحص العزل قبل الشتاء — ${plan.profile.governorateNameAr}`,
      description: `شد المرابط (14-16 N·m M8 و 25-30 N·m M10)، فحص ${plan.profile.fastenerGradeAr}، العزل المائي، والأرضي < 5 أوم.`,
    },
  ];

  const vevents = events
    .map(
      (ev) =>
        [
          'BEGIN:VEVENT',
          `UID:${ev.uid}`,
          `DTSTAMP:${stamp}`,
          `DTSTART:${ev.dtstart}`,
          `DTEND:${ev.dtend}`,
          `RRULE:${ev.rrule}`,
          `SUMMARY:${ev.summary}`,
          `DESCRIPTION:${ev.description}`,
          'END:VEVENT',
        ].join('\r\n')
    )
    .join('\r\n');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Shamsna Jordan//Solar Maintenance Schedule//AR',
    'CALSCALE:GREGORIAN',
    vevents,
    'END:VCALENDAR',
  ].join('\r\n');
}
