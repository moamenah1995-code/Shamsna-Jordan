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

export type HouseholdConsumptionPatternId =
  | 'active_day'
  | 'empty_day'
  | 'balanced_high'
  | 'night_heavy'
  | 'empty_night';

export type PeakConsumptionPeriodId =
  | 'morning'
  | 'noon'
  | 'afternoon'
  | 'maghrib'
  | 'isha_night';

export interface HouseholdConsumptionPatternOption {
  id: HouseholdConsumptionPatternId;
  labelAr: string;
  subtitleAr: string;
  daytimeSelfConsumptionPct: number;
  nighttimeOrExportPct: number;
  mappedLoadProfileId: LoadProfileId;
}

export interface PeakConsumptionPeriodOption {
  id: PeakConsumptionPeriodId;
  labelAr: string;
  timeWindowAr: string;
  daytimePctDelta: number;
  solarOverlapHintAr: string;
}

export const HOUSEHOLD_CONSUMPTION_PATTERNS: HouseholdConsumptionPatternOption[] = [
  {
    id: 'active_day',
    labelAr: 'نشط نهاراً',
    subtitleAr: 'عمل عن بعد / أطفال / كبار سن',
    daytimeSelfConsumptionPct: 65,
    nighttimeOrExportPct: 35,
    mappedLoadProfileId: 'residential_daytime',
  },
  {
    id: 'empty_day',
    labelAr: 'فارغ نهاراً',
    subtitleAr: 'موظفون / طلاب، الاستهلاك مساءً',
    daytimeSelfConsumptionPct: 25,
    nighttimeOrExportPct: 75,
    mappedLoadProfileId: 'residential_evening',
  },
  {
    id: 'balanced_high',
    labelAr: 'متوازن',
    subtitleAr: 'تشغيل مستمر ومتوازن للأجهزة',
    daytimeSelfConsumptionPct: 50,
    nighttimeOrExportPct: 50,
    mappedLoadProfileId: 'residential_daytime',
  },
  {
    id: 'night_heavy',
    labelAr: 'ليلاً',
    subtitleAr: 'تتركز الأحمال والتكييف ساعات الليل',
    daytimeSelfConsumptionPct: 18,
    nighttimeOrExportPct: 82,
    mappedLoadProfileId: 'residential_evening',
  },
  {
    id: 'empty_night',
    labelAr: 'فارغ ليلاً',
    subtitleAr: 'نشاط نهاري بالكامل وأحمال ليلية محدودة',
    daytimeSelfConsumptionPct: 80,
    nighttimeOrExportPct: 20,
    mappedLoadProfileId: 'commercial_workshop',
  },
];

export const PEAK_CONSUMPTION_PERIODS: PeakConsumptionPeriodOption[] = [
  {
    id: 'morning',
    labelAr: 'صباحاً',
    timeWindowAr: '7 ص – 11 ص',
    daytimePctDelta: 5,
    solarOverlapHintAr: 'بداية سطوع الشمس — توافق متوسط إلى جيد مع توليد الصباح',
  },
  {
    id: 'noon',
    labelAr: 'ظهراً',
    timeWindowAr: '11 ص – 3 ع',
    daytimePctDelta: 12,
    solarOverlapHintAr: 'ذروة الإشعاع الشمسي — أعلى توفير مباشر 100% تحت صافي الفوترة',
  },
  {
    id: 'afternoon',
    labelAr: 'عصراً',
    timeWindowAr: '3 ع – 6 م',
    daytimePctDelta: -5,
    solarOverlapHintAr: 'انخفاض زاوية الشمس — استفادة نهارية متراجعة قبل الغروب',
  },
  {
    id: 'maghrib',
    labelAr: 'مغرب',
    timeWindowAr: '6 م – 8 م',
    daytimePctDelta: -8,
    solarOverlapHintAr: 'ذروة انتقالية بعد الغروب — تستهلك من الشبكة أو بطارية الهجين',
  },
  {
    id: 'isha_night',
    labelAr: 'عشاء',
    timeWindowAr: '8 م – 12 م',
    daytimePctDelta: -10,
    solarOverlapHintAr: 'حمل ليلي كامل — يتطلب تخزين هجين أو ترحيل الأحمال للظهيرة',
  },
];

export const NET_BILLING_PATTERN_WHY_NOTE_AR =
  "لماذا نطلب ذلك؟ في نظام 'صافي الفوترة'، الطاقة التي تستهلكها مباشرة من الألواح نهاراً توفر عليك 100% من قيمة التعرفة. معرفة نمط استهلاكك تساعدنا في تحديد ما إذا كان نظاماً مرتبطاً بالشبكة (On-Grid) يكفيك، أم أنك تحتاج لنظام هجين (Hybrid) لتعويض الاستهلاك الليلي.";

export const EMPTY_DAY_RECOMMENDATION_AR =
  'بما أن استهلاكك يتركز ليلاً، قد تحصل على توفير أكبر بإضافة بطارية صغيرة (نظام Hybrid) أو ببرمجة تشغيل السخان/غسالة الملابس بين 11 صباحاً و 3 عصراً.';

export const LOAD_PROFILE_STUDY_DISCLAIMER_AR =
  'هذه التقديرات مبنية على أنماط استهلاك قياسية في الأردن. للحصول على تحليل دقيق بنسبة 100%، يتم إجراء دراسة ملف حمل (Load Profile Study) أثناء الزيارة الميدانية.';

export function getHouseholdPatternOption(
  patternId?: HouseholdConsumptionPatternId
): HouseholdConsumptionPatternOption {
  return (
    HOUSEHOLD_CONSUMPTION_PATTERNS.find((p) => p.id === patternId) ??
    HOUSEHOLD_CONSUMPTION_PATTERNS[1]
  );
}

export function getPeakConsumptionPeriodOption(
  periodId?: PeakConsumptionPeriodId
): PeakConsumptionPeriodOption {
  return (
    PEAK_CONSUMPTION_PERIODS.find((p) => p.id === periodId) ??
    PEAK_CONSUMPTION_PERIODS[1]
  );
}

export type SeasonProfileId = 'annual_balanced' | 'summer_peak' | 'winter_peak';

export interface SeasonProfileOption {
  id: SeasonProfileId;
  labelAr: string;
  subtitleAr: string;
}

export const SEASON_PROFILE_OPTIONS: SeasonProfileOption[] = [
  {
    id: 'annual_balanced',
    labelAr: 'متوسط سنوي متوازن',
    subtitleAr: 'تمثيل متوسط العام الكامل (صيف + شتاء + ربيع/خريف)',
  },
  {
    id: 'summer_peak',
    labelAr: 'ذروة الصيف (تكييف نهاري)',
    subtitleAr: 'يرتفع الاستهلاك النهاري المباشر في المحافظات الحارة كالعقبة والزرقاء ومعان',
  },
  {
    id: 'winter_peak',
    labelAr: 'ذروة الشتاء (إضاءة وتدفئة)',
    subtitleAr: 'قِصر النهار وتركز التدفئة مساءً يقلص الاستهلاك النهاري المباشر',
  },
];

export interface ClimatePatternInsights {
  governorateNameAr: string;
  summerDaytimePct: number;
  winterDaytimePct: number;
  climateNoteAr: string;
}

function resolveGovernorateLookup(governorateId?: string): GovernorateData {
  return (
    JORDAN_GOVERNORATES.find((g) => g.id === governorateId) ??
    JORDAN_GOVERNORATES[0]
  );
}

export function computeClimatePatternInsights(
  governorateId: string | undefined,
  patternId?: HouseholdConsumptionPatternId,
  peakPeriodId?: PeakConsumptionPeriodId,
  householdSize?: number
): ClimatePatternInsights {
  const gov = resolveGovernorateLookup(governorateId ?? 'amman');
  const isHotGov =
    gov.id === 'aqaba' || gov.id === 'maan' || gov.id === 'zarqa' || gov.avgAnnualAmbientTempC >= 19.5;
  const isCoolHighland =
    gov.id === 'ajloun' || gov.id === 'tafilah' || gov.id === 'irbid' || gov.id === 'jerash';

  const summerDaytimePct = resolveEffectivePatternDaytimePct(patternId, peakPeriodId, {
    seasonMode: 'summer_peak',
    governorateId: gov.id,
    householdSize,
  });
  const winterDaytimePct = resolveEffectivePatternDaytimePct(patternId, peakPeriodId, {
    seasonMode: 'winter_peak',
    governorateId: gov.id,
    householdSize,
  });

  const climateNoteAr = isHotGov
    ? `في مناخ ${gov.nameAr} الحار، يرفع التكييف النهاري الاستهلاك المباشر صيفاً إلى نحو ${summerDaytimePct}% مقابل ${winterDaytimePct}% شتاءً.`
    : isCoolHighland
      ? `في مناخ ${gov.nameAr} المعتدل/الجبلي، يبلغ التوافق النهاري صيفاً نحو ${summerDaytimePct}% مقابل ${winterDaytimePct}% شتاءً بسبب أحمال التدفئة المسائية.`
      : `في مناخ ${gov.nameAr}، يتراوح الاستهلاك النهاري المباشر ديناميكياً بين ${winterDaytimePct}% شتاءً و${summerDaytimePct}% صيفاً.`;

  return {
    governorateNameAr: gov.nameAr,
    summerDaytimePct,
    winterDaytimePct,
    climateNoteAr,
  };
}

export function resolveEffectivePatternDaytimePct(
  patternId?: HouseholdConsumptionPatternId,
  peakPeriodId?: PeakConsumptionPeriodId,
  climateContext?: {
    seasonMode?: SeasonProfileId;
    governorateId?: string;
    householdSize?: number;
  }
): number {
  const base = getHouseholdPatternOption(patternId).daytimeSelfConsumptionPct;
  const delta = peakPeriodId ? getPeakConsumptionPeriodOption(peakPeriodId).daytimePctDelta : 0;
  let seasonAndClimateDelta = 0;

  if (climateContext?.seasonMode === 'summer_peak') {
    const gov = climateContext.governorateId
      ? resolveGovernorateLookup(climateContext.governorateId)
      : null;
    const isHotGov =
      gov && (gov.id === 'aqaba' || gov.id === 'maan' || gov.id === 'zarqa' || gov.avgAnnualAmbientTempC >= 19.5);
    seasonAndClimateDelta += isHotGov ? 8 : 5;
  } else if (climateContext?.seasonMode === 'winter_peak') {
    const gov = climateContext.governorateId
      ? resolveGovernorateLookup(climateContext.governorateId)
      : null;
    const isMildWinter = gov && gov.id === 'aqaba';
    seasonAndClimateDelta += isMildWinter ? -3 : -6;
  }

  if (typeof climateContext?.householdSize === 'number' && Number.isFinite(climateContext.householdSize)) {
    const sizeDelta = Math.max(-4, Math.min(8, Math.round((climateContext.householdSize - 4) * 2)));
    seasonAndClimateDelta += sizeDelta;
  }

  return Math.max(15, Math.min(90, base + delta + seasonAndClimateDelta));
}

export interface DynamicEngineeringRecommendation {
  patternId: HouseholdConsumptionPatternId;
  peakPeriodId?: PeakConsumptionPeriodId;
  severity: 'hybrid_opportunity' | 'optimal' | 'balanced';
  titleAr: string;
  bodyAr: string;
  suggestHybridSwitch: boolean;
}

export function buildDynamicPatternRecommendation(params: {
  patternId: HouseholdConsumptionPatternId;
  peakPeriodId?: PeakConsumptionPeriodId;
  daytimePct: number;
  directKwh: number;
  nightKwh: number;
  systemArchitecture: 'on_grid' | 'hybrid' | 'off_grid';
}): DynamicEngineeringRecommendation {
  const {
    patternId,
    peakPeriodId,
    daytimePct,
    directKwh,
    nightKwh,
    systemArchitecture,
  } = params;

  const periodOpt = peakPeriodId ? getPeakConsumptionPeriodOption(peakPeriodId) : null;
  const periodTag = periodOpt ? ` · ذروة الاستهلاك ${periodOpt.labelAr} (${periodOpt.timeWindowAr})` : '';
  const isNightPeak = peakPeriodId === 'maghrib' || peakPeriodId === 'isha_night';
  const isAfternoonPeak = peakPeriodId === 'afternoon';
  const isSolarNoonPeak = peakPeriodId === 'noon';

  if (patternId === 'empty_day') {
    if (!periodOpt) {
      return {
        patternId,
        peakPeriodId,
        severity: 'hybrid_opportunity',
        titleAr: 'توصية هندسية ديناميكية — نمط الاستهلاك المسائي (فارغ نهاراً)',
        bodyAr: EMPTY_DAY_RECOMMENDATION_AR,
        suggestHybridSwitch: systemArchitecture === 'on_grid',
      };
    }

    if (isSolarNoonPeak || peakPeriodId === 'morning') {
      return {
        patternId,
        peakPeriodId,
        severity: 'balanced',
        titleAr: `توصية هندسية ديناميكية — فارغ نهاراً${periodTag}`,
        bodyAr: `رغم أن المنزل غالباً فارغ نهاراً، إلا أن تركّز الذروة في فترة ${periodOpt.labelAr} (${periodOpt.timeWindowAr}) يرفع الاستهلاك المباشر إلى ${daytimePct}% (${directKwh} kWh/شهر)؛ استمر بتشغيل السخان والغسالة بين 11 صباحاً و3 عصراً أو أضف بطارية Hybrid صغيرة لتغطية باقي الاستهلاك الليلي (${nightKwh} kWh/شهر).`,
        suggestHybridSwitch: systemArchitecture === 'on_grid',
      };
    }

    return {
      patternId,
      peakPeriodId,
      severity: 'hybrid_opportunity',
      titleAr: `توصية هندسية ديناميكية — نمط فارغ نهاراً${periodTag}`,
      bodyAr: `${EMPTY_DAY_RECOMMENDATION_AR} نظراً لتركّز ذروتك في فترة ${periodOpt.labelAr} (${periodOpt.timeWindowAr}) بعد تراجع الإشعاع، فإن الاستهلاك الليلي يبلغ نحو ${nightKwh} kWh/شهر مقابل ${directKwh} kWh/شهر نهاراً.`,
      suggestHybridSwitch: systemArchitecture === 'on_grid',
    };
  }

  if (patternId === 'night_heavy') {
    return {
      patternId,
      peakPeriodId,
      severity: 'hybrid_opportunity',
      titleAr: `توصية هندسية ديناميكية — استهلاك ليلي مكثف (ليلاً)${periodTag}`,
      bodyAr: `في هذا النمط يذهب نحو ${nightKwh} kWh/شهر إلى الاستهلاك الليلي مقابل ${directKwh} kWh/شهر (${daytimePct}%) فقط أثناء سطوع الشمس. تحت نظام صافي الفوترة، يُوصى بشدة بنظام هجين (Hybrid) مع بطارية LiFePO4 لتخزين فائض النهار واستخدامه ${periodOpt ? `في فترة ${periodOpt.labelAr} (${periodOpt.timeWindowAr})` : 'ليلاً'} بدلاً من التصدير بسعر مخفّض، مع ترحيل الأحمال المؤجّلة إلى 11 صباحاً – 3 عصراً.`,
      suggestHybridSwitch: systemArchitecture === 'on_grid',
    };
  }

  if (patternId === 'empty_night') {
    return {
      patternId,
      peakPeriodId,
      severity: 'optimal',
      titleAr: `توصية هندسية ديناميكية — توافق نهاري مثالي (فارغ ليلاً)${periodTag}`,
      bodyAr: isNightPeak
        ? `الاستهلاك الليلي لديك محدود جداً، ورغم ذروة قصيرة فترة ${periodOpt?.labelAr} (${periodOpt?.timeWindowAr}) إلا أن ${directKwh} kWh/شهر (${daytimePct}%) تُستهلك مباشرة من الألواح نهاراً؛ النظام المرتبط بالشبكة (On-Grid) هو الأكثر جدوى اقتصادياً ولا حاجة لتكلفة البطاريات.`
        : `أعلى توافق ممكن مع الطاقة الشمسية في الأردن: نحو ${directKwh} kWh/شهر (${daytimePct}%) تُستهلك فوراً أثناء النهار بتوفير 100% من التعرفة؛ نظام On-Grid كافٍ ومثالي مع أسرع فترة استرداد دون حاجة لبطارية Hybrid.`,
      suggestHybridSwitch: false,
    };
  }

  if (patternId === 'active_day') {
    if (isNightPeak) {
      return {
        patternId,
        peakPeriodId,
        severity: 'balanced',
        titleAr: `توصية هندسية ديناميكية — نشط نهاراً${periodTag}`,
        bodyAr: `المنزل نشط نهاراً (${directKwh} kWh/شهر بنسبة ${daytimePct}%)، إلا أن ذروة ${periodOpt?.labelAr} (${periodOpt?.timeWindowAr}) تضيف سحباً مسائياً بنحو ${nightKwh} kWh/شهر. نظام On-Grid مناسب حالياً، ويمكنك تعظيم العائد بتشغيل المكيفات والسخان قبل الساعة 3 عصراً أو إضافة بطارية Hybrid صغيرة لاحقاً.`,
        suggestHybridSwitch: false,
      };
    }

    return {
      patternId,
      peakPeriodId,
      severity: 'optimal',
      titleAr: `توصية هندسية ديناميكية — توافق نهاري مرتفع (نشط نهاراً)${periodTag}`,
      bodyAr: `يُستهلك نحو ${directKwh} kWh/شهر (${daytimePct}%) مباشرة أثناء النهار${isSolarNoonPeak ? ' ومتطابق مع ذروة الظهيرة (11 ص – 3 ع)' : ''}، مما يحقق توفيراً فورياً بنسبة 100% من التعرفة؛ النظام المرتبط بالشبكة (On-Grid) كافٍ ومثالي دون تكلفة بطاريات.`,
      suggestHybridSwitch: false,
    };
  }

  // balanced_high ('متوازن')
  if (isNightPeak || isAfternoonPeak) {
    return {
      patternId: 'balanced_high',
      peakPeriodId,
      severity: isNightPeak ? 'hybrid_opportunity' : 'balanced',
      titleAr: `توصية هندسية ديناميكية — نمط متوازن${periodTag}`,
      bodyAr: `مع نمط متوازن وذروة استهلاك في فترة ${periodOpt?.labelAr} (${periodOpt?.timeWindowAr})، ينخفض التزامن المباشر إلى ${daytimePct}% (${directKwh} kWh نهاراً مقابل ${nightKwh} kWh ليلاً). لتحسين العائد تحت صافي الفوترة، برمج الأحمال الثقيلة بين 11 صباحاً و3 عصراً أو قارن تكلفة إضافة بطارية Hybrid صغيرة.`,
      suggestHybridSwitch: isNightPeak && systemArchitecture === 'on_grid',
    };
  }

  return {
    patternId: 'balanced_high',
    peakPeriodId,
    severity: 'balanced',
    titleAr: `توصية هندسية ديناميكية — حمل متوازن${periodTag || ' (50% نهاري)'}`,
    bodyAr: `ينقسم استهلاكك الشهري إلى ${directKwh} kWh نهاراً (${daytimePct}%) و${nightKwh} kWh ليلاً؛ يغطي النظام النهاري 100% من تعرفة النهار${isSolarNoonPeak ? ' خاصة مع ذروة الظهيرة (11 ص – 3 ع)' : ''}، ويمكن رفع التوفير أكثر بترحيل الأحمال الثقيلة إلى ساعات الذروة الشمسية.`,
    suggestHybridSwitch: false,
  };
}

export type DustImpactLevel = 'low' | 'moderate' | 'high';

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

export const JORDAN_MONTH_NAMES_AR = [
  'كانون الثاني',
  'شباط',
  'آذار',
  'نيسان',
  'أيار',
  'حزيران',
  'تموز',
  'آب',
  'أيلول',
  'تشرين الأول',
  'تشرين الثاني',
  'كانون الأول',
] as const;

export const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

export interface GovernorateData {
  id: string;
  nameAr: string;
  regionAr: string;
  lat: number;
  lng: number;
  elevationM: number;
  climateClassificationAr: string;
  climateCode: string; // Köppen-Geiger classification
  psh: number; // Horizontal Peak Sun Hours (hours/day) = avgAnnualIrradianceKwhM2 / 365
  optimalPoaPsh: number; // Optimal South Tilt POA Peak Sun Hours (hours/day)
  pshRangeAr: string;
  optimalTiltDeg: number;
  utilityId: UtilityCompanyId;
  avgAnnualIrradianceKwhM2: number; // Annual GHI (kWh/m²/yr)
  annualOptimalPoaKwhM2: number; // Annual Optimal South-Tilt POA Irradiation (kWh/m²/yr, PVGIS/GSA)
  monthlyIrradiationGhiKwhM2: readonly number[]; // 12 monthly GHI totals (kWh/m²/month)
  monthlyOptimalPoaKwhM2: readonly number[]; // 12 monthly POA totals at optimal tilt (kWh/m²/month)
  pvgisSpecificYieldKwhPerKwp: number; // PVGIS 5.3 SARAH3 benchmark specific yield (kWh/kWp/yr)
  gsaSpecificYieldKwhPerKwp: number; // Global Solar Atlas v2 benchmark specific yield (kWh/kWp/yr)
  expectedPrRangePct: readonly [number, number]; // Expected unshaded PR band (%)
  dustImpactLevel: DustImpactLevel;
  dustImpactPct: number; // Governorate-calibrated soiling loss (%)
  dustImpactAr: string;
  temperatureLossFactorPct: number; // Governorate annual baseline thermal loss (%) at -0.36%/°C
  irradianceRangeKwhM2Ar: string;
  bestMonthAr: string;
  worstMonthAr: string;
  typicalCostNoteAr: string;
  avgAnnualAmbientTempC: number;
  monthlyAmbientTempC: readonly number[]; // 12 monthly ambient mean temperatures (°C)
  avgDaytimeCellTempC: number;
  summerDesignTempC: number;
  winterDesignTempC: number;
  historicalMinTempC: number;
  historicalMaxTempC: number;
  // Backwards-compatible aliases used across legacy UI views
  winterMinTempC: number;
  summerMaxTempC: number;
  designWindKmh: number;
  isCoastalMarine: boolean;
  municipalitiesAr: string[];
}

export interface UtilityTechnicalConstraints {
  singlePhaseMaxAcKw: number;
  singlePhaseMaxDcKwp: number;
  recommendedSinglePhaseLimitKw: number;
  nominalVoltage1PV: number;
  nominalVoltage3PV: number;
  voltageTolerancePct: string;
  frequencyRangeHz: string;
  powerFactorRequirement: string;
  maxThdPct: number;
  antiIslandingStandard: string;
  maxEarthingResistanceOhm: number;
  dcCableStandard: string;
  acSurgeProtectionAr: string;
}

export interface UtilityGridConnectionLimits {
  residentialMaxKw: number;
  commercialMaxKw: number;
  industrialMaxKw: number;
  feederStudyThresholdKw: number;
  amrTelemetryThresholdKw: number;
  transformerCapacityRuleAr: string;
}

export interface UtilityRegulatoryRules {
  authorityAr: string;
  activeBillingSchemeAr: string;
  netBillingResidentialExportJod: number;
  netBillingCommercialExportJod: number;
  approvalTimelineAr: string;
  sldStampRequiredAboveKw: number;
  zeroExportPolicyAr: string;
}

export interface UtilityMeteringRequirements {
  meterTypeAr: string;
  bidirectionalSpecAr: string;
  ctMeteringThresholdKw: number;
  smartMeterProtocolAr: string;
  meterUpgradeFee1PTo3PJod: number;
  connectionFeeUnder5KwJod: number;
  connectionFeeOver5KwJod: number;
}

export interface UtilityCapacityRestrictionTier {
  tierLabelAr: string;
  maxCapacityKw: number;
  phaseRequirementAr: string;
  approvalPathAr: string;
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
  technicalConstraints: UtilityTechnicalConstraints;
  gridConnectionLimits: UtilityGridConnectionLimits;
  regulatoryRules: UtilityRegulatoryRules;
  meteringRequirements: UtilityMeteringRequirements;
  capacityRestrictions: UtilityCapacityRestrictionTier[];
}

export interface UtilityComplianceEvaluation {
  utilityId: UtilityCompanyId;
  utilityNameAr: string;
  isCompliant: boolean;
  requiredPhase: '1_phase' | '3_phase' | 'off_grid';
  requiresThreePhaseUpgrade: boolean;
  requiresFeederStudy: boolean;
  requiresAmrTelemetry: boolean;
  requiresCtMetering: boolean;
  connectionFeeJod: number;
  upgradeFeeJod: number;
  errorsAr: string[];
  warningsAr: string[];
  mandatoryChecklistAr: string[];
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

/**
 * Helper to scale a 12-month shape array so its exact sum equals `annualTotal`.
 * Keeps monthly distribution faithful while preserving exact annual totals.
 */
function buildNormalizedMonthlyIrradiation(
  annualTotal: number,
  monthlyWeights: readonly number[]
): readonly number[] {
  const sum = monthlyWeights.reduce((a, b) => a + b, 0) || 1;
  const scaled = monthlyWeights.map((w) => Math.round((w / sum) * annualTotal));
  const diff = Math.round(annualTotal - scaled.reduce((a, b) => a + b, 0));
  if (diff !== 0) scaled[5] += diff; // adjust June cleanly by rounding remainder
  return scaled;
}

// Monthly horizontal & optimal-tilt weights calibrated to PVGIS 5.3 SARAH3 (Northern, Central, Southern, Aqaba Jordan)
const NORTH_GHI_SHAPES = [87, 102, 152, 185, 224, 241, 244, 225, 181, 136, 97, 81];
const NORTH_POA_SHAPES = [129, 136, 179, 193, 212, 218, 224, 222, 200, 173, 141, 123];

const CENTRAL_GHI_SHAPES = [96, 111, 160, 192, 228, 243, 246, 227, 185, 143, 106, 90];
const CENTRAL_POA_SHAPES = [141, 147, 187, 198, 214, 219, 226, 224, 203, 180, 151, 134];

const SOUTH_HIGHLAND_GHI_SHAPES = [108, 122, 171, 202, 236, 250, 254, 234, 194, 154, 118, 102];
const SOUTH_HIGHLAND_POA_SHAPES = [155, 160, 198, 207, 220, 224, 232, 229, 211, 191, 164, 149];

const AQABA_GHI_SHAPES = [119, 132, 179, 205, 234, 248, 251, 234, 198, 162, 128, 112];
const AQABA_POA_SHAPES = [166, 170, 204, 208, 218, 222, 228, 227, 212, 196, 173, 160];

export const JORDAN_GOVERNORATES: GovernorateData[] = [
  {
    id: 'amman',
    nameAr: 'عمّان',
    regionAr: 'الوسط',
    lat: 31.9539,
    lng: 35.9106,
    elevationM: 780,
    climateClassificationAr: 'متوسطي شبه جاف دافئ صيفاً (Csa/BSh)',
    climateCode: 'BSh / Csa',
    psh: 5.45,
    optimalPoaPsh: 6.05,
    pshRangeAr: '5.3 – 5.6',
    optimalTiltDeg: 30,
    utilityId: 'JEPCO',
    avgAnnualIrradianceKwhM2: 1990,
    annualOptimalPoaKwhM2: 2210,
    monthlyIrradiationGhiKwhM2: buildNormalizedMonthlyIrradiation(1990, CENTRAL_GHI_SHAPES),
    monthlyOptimalPoaKwhM2: buildNormalizedMonthlyIrradiation(2210, CENTRAL_POA_SHAPES),
    pvgisSpecificYieldKwhPerKwp: 1752,
    gsaSpecificYieldKwhPerKwp: 1745,
    expectedPrRangePct: [77, 81],
    dustImpactLevel: 'moderate',
    dustImpactPct: 5.8,
    dustImpactAr: 'غبار متوسط (مواسم الخماسين ربيعاً — يُنصح بغسيل فصلي كل 3 أشهر)',
    temperatureLossFactorPct: 7.2,
    irradianceRangeKwhM2Ar: '1940 – 2030',
    bestMonthAr: 'حزيران / تموز',
    worstMonthAr: 'كانون الأول',
    typicalCostNoteAr: 'أعلى طلب سكني وتجاري على أسطح المباني السكنية والمستقلة',
    avgAnnualAmbientTempC: 18.5,
    monthlyAmbientTempC: [8.4, 9.6, 12.6, 17.0, 21.5, 24.8, 26.6, 26.7, 24.4, 20.5, 14.9, 10.1],
    avgDaytimeCellTempC: 45,
    summerDesignTempC: 39,
    winterDesignTempC: -2,
    historicalMinTempC: -4,
    historicalMaxTempC: 42.5,
    winterMinTempC: -4,
    summerMaxTempC: 39,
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
    elevationM: 620,
    climateClassificationAr: 'متوسطي معتدل ماطر شتاءً (Csa)',
    climateCode: 'Csa',
    psh: 5.32,
    optimalPoaPsh: 5.81,
    pshRangeAr: '5.1 – 5.4',
    optimalTiltDeg: 31,
    utilityId: 'IDECO',
    avgAnnualIrradianceKwhM2: 1940,
    annualOptimalPoaKwhM2: 2120,
    monthlyIrradiationGhiKwhM2: buildNormalizedMonthlyIrradiation(1940, NORTH_GHI_SHAPES),
    monthlyOptimalPoaKwhM2: buildNormalizedMonthlyIrradiation(2120, NORTH_POA_SHAPES),
    pvgisSpecificYieldKwhPerKwp: 1711,
    gsaSpecificYieldKwhPerKwp: 1705,
    expectedPrRangePct: [79, 83],
    dustImpactLevel: 'low',
    dustImpactPct: 4.8,
    dustImpactAr: 'غبار منخفض إلى متوسط بفضل الغسل المطري الشتوي والرياح الشمالية الغربية',
    temperatureLossFactorPct: 6.8,
    irradianceRangeKwhM2Ar: '1880 – 1960',
    bestMonthAr: 'حزيران / تموز',
    worstMonthAr: 'كانون الأول',
    typicalCostNoteAr: 'إشعاع مستقر وملائم جداً لأنظمة 3.6–6 كيلوواط المنزلية',
    avgAnnualAmbientTempC: 19.0,
    monthlyAmbientTempC: [9.3, 10.4, 13.3, 17.5, 21.8, 24.9, 26.8, 27.0, 24.8, 21.1, 15.6, 10.9],
    avgDaytimeCellTempC: 44,
    summerDesignTempC: 37,
    winterDesignTempC: 0,
    historicalMinTempC: -2,
    historicalMaxTempC: 40.5,
    winterMinTempC: -2,
    summerMaxTempC: 37,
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
    elevationM: 610,
    climateClassificationAr: 'انتقالي شبه صحراوي دافئ (BSh/BWk)',
    climateCode: 'BSh',
    psh: 5.52,
    optimalPoaPsh: 6.12,
    pshRangeAr: '5.4 – 5.6',
    optimalTiltDeg: 30,
    utilityId: 'JEPCO',
    avgAnnualIrradianceKwhM2: 2015,
    annualOptimalPoaKwhM2: 2235,
    monthlyIrradiationGhiKwhM2: buildNormalizedMonthlyIrradiation(2015, CENTRAL_GHI_SHAPES),
    monthlyOptimalPoaKwhM2: buildNormalizedMonthlyIrradiation(2235, CENTRAL_POA_SHAPES),
    pvgisSpecificYieldKwhPerKwp: 1741,
    gsaSpecificYieldKwhPerKwp: 1732,
    expectedPrRangePct: [76, 80],
    dustImpactLevel: 'high',
    dustImpactPct: 6.5,
    dustImpactAr: 'غبار متوسط إلى مرتفع بسبب القرب من البادية والمناطق الصناعية (غسيل كل 6–8 أسابيع)',
    temperatureLossFactorPct: 7.9,
    irradianceRangeKwhM2Ar: '1970 – 2050',
    bestMonthAr: 'حزيران / تموز',
    worstMonthAr: 'كانون الأول',
    typicalCostNoteAr: 'ساعات سطوع مرتفعة مع حاجة لتنظيف دوري أعلى وتهوية للعاكس',
    avgAnnualAmbientTempC: 20.2,
    monthlyAmbientTempC: [9.1, 10.6, 13.9, 18.6, 23.2, 26.6, 28.5, 28.6, 26.1, 21.8, 15.8, 10.7],
    avgDaytimeCellTempC: 47,
    summerDesignTempC: 41,
    winterDesignTempC: -1,
    historicalMinTempC: -3,
    historicalMaxTempC: 44.0,
    winterMinTempC: -3,
    summerMaxTempC: 41,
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
    elevationM: 820,
    climateClassificationAr: 'متوسطي جبلي معتدل وتضاريس غورية (Csa)',
    climateCode: 'Csa',
    psh: 5.41,
    optimalPoaPsh: 5.93,
    pshRangeAr: '5.2 – 5.5',
    optimalTiltDeg: 30,
    utilityId: 'JEPCO',
    avgAnnualIrradianceKwhM2: 1975,
    annualOptimalPoaKwhM2: 2165,
    monthlyIrradiationGhiKwhM2: buildNormalizedMonthlyIrradiation(1975, CENTRAL_GHI_SHAPES),
    monthlyOptimalPoaKwhM2: buildNormalizedMonthlyIrradiation(2165, CENTRAL_POA_SHAPES),
    pvgisSpecificYieldKwhPerKwp: 1738,
    gsaSpecificYieldKwhPerKwp: 1730,
    expectedPrRangePct: [78, 82],
    dustImpactLevel: 'moderate',
    dustImpactPct: 5.2,
    dustImpactAr: 'غبار متوسط في المرتفعات مع تهوية جبلية ممتازة تقلل الفقد الحراري',
    temperatureLossFactorPct: 6.8,
    irradianceRangeKwhM2Ar: '1920 – 2010',
    bestMonthAr: 'حزيران / أيار',
    worstMonthAr: 'كانون الأول',
    typicalCostNoteAr: 'تنوع تضاريسي يتطلب ضبط زاوية الميل والابتعاد عن التظليل',
    avgAnnualAmbientTempC: 18.2,
    monthlyAmbientTempC: [8.1, 9.2, 12.1, 16.5, 20.9, 24.1, 26.0, 26.2, 23.9, 20.1, 14.7, 9.9],
    avgDaytimeCellTempC: 44,
    summerDesignTempC: 38,
    winterDesignTempC: -2,
    historicalMinTempC: -4,
    historicalMaxTempC: 41.5,
    winterMinTempC: -4,
    summerMaxTempC: 38,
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
    elevationM: 760,
    climateClassificationAr: 'متوسطي شبه جاف (Csa/BSh)',
    climateCode: 'BSh',
    psh: 5.56,
    optimalPoaPsh: 6.14,
    pshRangeAr: '5.4 – 5.7',
    optimalTiltDeg: 30,
    utilityId: 'JEPCO',
    avgAnnualIrradianceKwhM2: 2030,
    annualOptimalPoaKwhM2: 2240,
    monthlyIrradiationGhiKwhM2: buildNormalizedMonthlyIrradiation(2030, CENTRAL_GHI_SHAPES),
    monthlyOptimalPoaKwhM2: buildNormalizedMonthlyIrradiation(2240, CENTRAL_POA_SHAPES),
    pvgisSpecificYieldKwhPerKwp: 1776,
    gsaSpecificYieldKwhPerKwp: 1770,
    expectedPrRangePct: [77, 81],
    dustImpactLevel: 'moderate',
    dustImpactPct: 5.8,
    dustImpactAr: 'غبار سهلي متوسط يتطلب تنظيفاً موسمياً قبل وبعد الصيف',
    temperatureLossFactorPct: 7.2,
    irradianceRangeKwhM2Ar: '1980 – 2070',
    bestMonthAr: 'حزيران / تموز',
    worstMonthAr: 'كانون الأول',
    typicalCostNoteAr: 'إشعاع ممتاز للمنازل والمزارع الريفية المفتوحة',
    avgAnnualAmbientTempC: 18.8,
    monthlyAmbientTempC: [8.6, 9.8, 12.8, 17.2, 21.7, 25.0, 26.8, 26.9, 24.7, 20.8, 15.2, 10.3],
    avgDaytimeCellTempC: 45,
    summerDesignTempC: 38,
    winterDesignTempC: -1,
    historicalMinTempC: -3,
    historicalMaxTempC: 42.0,
    winterMinTempC: -3,
    summerMaxTempC: 38,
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
    elevationM: 930,
    climateClassificationAr: 'مرتفعات جنوبية جافة عالية السطوع (BSk)',
    climateCode: 'BSk',
    psh: 5.71,
    optimalPoaPsh: 6.29,
    pshRangeAr: '5.5 – 5.8',
    optimalTiltDeg: 29,
    utilityId: 'EDCO',
    avgAnnualIrradianceKwhM2: 2085,
    annualOptimalPoaKwhM2: 2295,
    monthlyIrradiationGhiKwhM2: buildNormalizedMonthlyIrradiation(2085, SOUTH_HIGHLAND_GHI_SHAPES),
    monthlyOptimalPoaKwhM2: buildNormalizedMonthlyIrradiation(2295, SOUTH_HIGHLAND_POA_SHAPES),
    pvgisSpecificYieldKwhPerKwp: 1841,
    gsaSpecificYieldKwhPerKwp: 1835,
    expectedPrRangePct: [78, 82],
    dustImpactLevel: 'moderate',
    dustImpactPct: 5.6,
    dustImpactAr: 'غبار متوسط مع رياح هضبية نشطة تبرد الألواح وتزيد كفاءة الخلية',
    temperatureLossFactorPct: 6.5,
    irradianceRangeKwhM2Ar: '2030 – 2130',
    bestMonthAr: 'حزيران / تموز',
    worstMonthAr: 'كانون الأول',
    typicalCostNoteAr: 'هواء معتدل وسطوع قوي يرفعان من كفاءة الألواح الفعلية',
    avgAnnualAmbientTempC: 17.4,
    monthlyAmbientTempC: [7.2, 8.4, 11.4, 15.8, 20.1, 23.4, 25.3, 25.4, 23.2, 19.3, 13.8, 9.0],
    avgDaytimeCellTempC: 43,
    summerDesignTempC: 37,
    winterDesignTempC: -3,
    historicalMinTempC: -5,
    historicalMaxTempC: 40.5,
    winterMinTempC: -5,
    summerMaxTempC: 37,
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
    elevationM: 940,
    climateClassificationAr: 'مرتفعات جنوبية نقية عالية الإشعاع (BSk)',
    climateCode: 'BSk',
    psh: 5.82,
    optimalPoaPsh: 6.41,
    pshRangeAr: '5.7 – 6.0',
    optimalTiltDeg: 29,
    utilityId: 'EDCO',
    avgAnnualIrradianceKwhM2: 2125,
    annualOptimalPoaKwhM2: 2340,
    monthlyIrradiationGhiKwhM2: buildNormalizedMonthlyIrradiation(2125, SOUTH_HIGHLAND_GHI_SHAPES),
    monthlyOptimalPoaKwhM2: buildNormalizedMonthlyIrradiation(2340, SOUTH_HIGHLAND_POA_SHAPES),
    pvgisSpecificYieldKwhPerKwp: 1891,
    gsaSpecificYieldKwhPerKwp: 1882,
    expectedPrRangePct: [79, 83],
    dustImpactLevel: 'moderate',
    dustImpactPct: 5.4,
    dustImpactAr: 'جو نقي نسبياً ورياح عالية السرعة تُبرّد المصفوفات وتقلل تراكم الغبار',
    temperatureLossFactorPct: 6.1,
    irradianceRangeKwhM2Ar: '2070 – 2170',
    bestMonthAr: 'حزيران / تموز',
    worstMonthAr: 'كانون الأول',
    typicalCostNoteAr: 'إنتاجية نوعية مرتفعة جداً بفضل الجمع بين سطوع الجنوب وبرودة المرتفعات',
    avgAnnualAmbientTempC: 16.8,
    monthlyAmbientTempC: [6.8, 8.0, 11.0, 15.2, 19.5, 22.8, 24.7, 24.8, 22.6, 18.7, 13.3, 8.6],
    avgDaytimeCellTempC: 42,
    summerDesignTempC: 36,
    winterDesignTempC: -4,
    historicalMinTempC: -6,
    historicalMaxTempC: 39.5,
    winterMinTempC: -6,
    summerMaxTempC: 36,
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
    elevationM: 1100,
    climateClassificationAr: 'صحراوي مرتفع قليل الغيوم (BWh/BWk)',
    climateCode: 'BWk',
    psh: 6.12,
    optimalPoaPsh: 6.78,
    pshRangeAr: '5.9 – 6.2',
    optimalTiltDeg: 28,
    utilityId: 'EDCO',
    avgAnnualIrradianceKwhM2: 2235,
    annualOptimalPoaKwhM2: 2475,
    monthlyIrradiationGhiKwhM2: buildNormalizedMonthlyIrradiation(2235, SOUTH_HIGHLAND_GHI_SHAPES),
    monthlyOptimalPoaKwhM2: buildNormalizedMonthlyIrradiation(2475, SOUTH_HIGHLAND_POA_SHAPES),
    pvgisSpecificYieldKwhPerKwp: 1923,
    gsaSpecificYieldKwhPerKwp: 1915,
    expectedPrRangePct: [76, 80],
    dustImpactLevel: 'high',
    dustImpactPct: 7.0,
    dustImpactAr: 'مناخ صحراوي جاف بعواصف غبارية متفرقة (يتطلب غسيلاً شهرياً في المحطات الكبيرة)',
    temperatureLossFactorPct: 7.6,
    irradianceRangeKwhM2Ar: '2180 – 2280',
    bestMonthAr: 'حزيران / تموز',
    worstMonthAr: 'كانون الثاني',
    typicalCostNoteAr: 'أعلى إنتاجية نوعية في الأردن (kWh/kWp) وموقع مشاريع الطاقة الكبرى',
    avgAnnualAmbientTempC: 19.5,
    monthlyAmbientTempC: [8.2, 10.0, 13.7, 18.3, 22.8, 26.2, 28.0, 28.0, 25.5, 21.1, 14.8, 9.7],
    avgDaytimeCellTempC: 46,
    summerDesignTempC: 42,
    winterDesignTempC: -3,
    historicalMinTempC: -6,
    historicalMaxTempC: 45.0,
    winterMinTempC: -6,
    summerMaxTempC: 42,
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
    elevationM: 15,
    climateClassificationAr: 'صحراوي ساحلي شديد الحرارة صيفاً (BWh)',
    climateCode: 'BWh',
    psh: 6.15,
    optimalPoaPsh: 6.75,
    pshRangeAr: '5.9 – 6.2',
    optimalTiltDeg: 27,
    utilityId: 'EDCO',
    avgAnnualIrradianceKwhM2: 2245,
    annualOptimalPoaKwhM2: 2465,
    monthlyIrradiationGhiKwhM2: buildNormalizedMonthlyIrradiation(2245, AQABA_GHI_SHAPES),
    monthlyOptimalPoaKwhM2: buildNormalizedMonthlyIrradiation(2465, AQABA_POA_SHAPES),
    pvgisSpecificYieldKwhPerKwp: 1876,
    gsaSpecificYieldKwhPerKwp: 1868,
    expectedPrRangePct: [74, 78],
    dustImpactLevel: 'high',
    dustImpactPct: 6.5,
    dustImpactAr: 'غبار صحراوي مع رطوبة وملوحة ساحلية تستلزم مرابط SS316 وتنظيفاً منتظماً',
    temperatureLossFactorPct: 9.7,
    irradianceRangeKwhM2Ar: '2180 – 2290',
    bestMonthAr: 'حزيران / تموز',
    worstMonthAr: 'كانون الأول',
    typicalCostNoteAr: 'إشعاع قياسي يقابله أعلى فقد حراري في المملكة؛ التهوية ومعامل الحرارة حاسمان',
    avgAnnualAmbientTempC: 25.5,
    monthlyAmbientTempC: [15.4, 17.0, 20.5, 24.9, 29.2, 32.5, 34.1, 34.0, 31.4, 27.6, 22.0, 17.0],
    avgDaytimeCellTempC: 52,
    summerDesignTempC: 46,
    winterDesignTempC: 5,
    historicalMinTempC: 2,
    historicalMaxTempC: 48.5,
    winterMinTempC: 2,
    summerMaxTempC: 46,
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
    elevationM: 600,
    climateClassificationAr: 'متوسطي جبلي متوسط الأمطار (Csa)',
    climateCode: 'Csa',
    psh: 5.30,
    optimalPoaPsh: 5.79,
    pshRangeAr: '5.1 – 5.4',
    optimalTiltDeg: 31,
    utilityId: 'IDECO',
    avgAnnualIrradianceKwhM2: 1935,
    annualOptimalPoaKwhM2: 2115,
    monthlyIrradiationGhiKwhM2: buildNormalizedMonthlyIrradiation(1935, NORTH_GHI_SHAPES),
    monthlyOptimalPoaKwhM2: buildNormalizedMonthlyIrradiation(2115, NORTH_POA_SHAPES),
    pvgisSpecificYieldKwhPerKwp: 1707,
    gsaSpecificYieldKwhPerKwp: 1700,
    expectedPrRangePct: [79, 82],
    dustImpactLevel: 'low',
    dustImpactPct: 4.8,
    dustImpactAr: 'غبار منخفض إلى متوسط مع غطاء نباتي وغسل مطري شتوي',
    temperatureLossFactorPct: 6.8,
    irradianceRangeKwhM2Ar: '1880 – 1970',
    bestMonthAr: 'حزيران / أيار',
    worstMonthAr: 'كانون الأول',
    typicalCostNoteAr: 'ملاءمة ممتازة للأسطح المائلة والمستوية في المناطق الجبلية',
    avgAnnualAmbientTempC: 18.3,
    monthlyAmbientTempC: [8.8, 9.9, 12.8, 17.0, 21.3, 24.4, 26.3, 26.5, 24.3, 20.6, 15.1, 10.4],
    avgDaytimeCellTempC: 44,
    summerDesignTempC: 37,
    winterDesignTempC: -2,
    historicalMinTempC: -4,
    historicalMaxTempC: 40.5,
    winterMinTempC: -4,
    summerMaxTempC: 37,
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
    elevationM: 960,
    climateClassificationAr: 'متوسطي جبلي بارد شتاءً معتدل صيفاً (Csa/Csb)',
    climateCode: 'Csb',
    psh: 5.21,
    optimalPoaPsh: 5.68,
    pshRangeAr: '5.0 – 5.3',
    optimalTiltDeg: 31,
    utilityId: 'IDECO',
    avgAnnualIrradianceKwhM2: 1900,
    annualOptimalPoaKwhM2: 2075,
    monthlyIrradiationGhiKwhM2: buildNormalizedMonthlyIrradiation(1900, NORTH_GHI_SHAPES),
    monthlyOptimalPoaKwhM2: buildNormalizedMonthlyIrradiation(2075, NORTH_POA_SHAPES),
    pvgisSpecificYieldKwhPerKwp: 1708,
    gsaSpecificYieldKwhPerKwp: 1702,
    expectedPrRangePct: [80, 84],
    dustImpactLevel: 'low',
    dustImpactPct: 4.2,
    dustImpactAr: 'أدنى مستوى غبار في الأردن بفضل الارتفاع والغطاء الشجري والأمطار الغزيرة',
    temperatureLossFactorPct: 5.8,
    irradianceRangeKwhM2Ar: '1840 – 1930',
    bestMonthAr: 'حزيران / تموز',
    worstMonthAr: 'كانون الأول',
    typicalCostNoteAr: 'أعلى كفاءة تشغيلية PR للألواح بفضل برودة الجو؛ يجب فحص ظلال الأشجار شتاءً',
    avgAnnualAmbientTempC: 16.2,
    monthlyAmbientTempC: [6.4, 7.5, 10.4, 14.7, 19.0, 22.1, 24.0, 24.2, 22.0, 18.2, 12.8, 8.1],
    avgDaytimeCellTempC: 41,
    summerDesignTempC: 35,
    winterDesignTempC: -4,
    historicalMinTempC: -6,
    historicalMaxTempC: 38.0,
    winterMinTempC: -6,
    summerMaxTempC: 35,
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
    elevationM: 695,
    climateClassificationAr: 'سهول بادية شبه جافة باردة الليالي شتاءً (BSk/BWk)',
    climateCode: 'BSk',
    psh: 5.63,
    optimalPoaPsh: 6.22,
    pshRangeAr: '5.4 – 5.8',
    optimalTiltDeg: 30,
    utilityId: 'IDECO',
    avgAnnualIrradianceKwhM2: 2055,
    annualOptimalPoaKwhM2: 2270,
    monthlyIrradiationGhiKwhM2: buildNormalizedMonthlyIrradiation(2055, CENTRAL_GHI_SHAPES),
    monthlyOptimalPoaKwhM2: buildNormalizedMonthlyIrradiation(2270, CENTRAL_POA_SHAPES),
    pvgisSpecificYieldKwhPerKwp: 1759,
    gsaSpecificYieldKwhPerKwp: 1752,
    expectedPrRangePct: [76, 80],
    dustImpactLevel: 'high',
    dustImpactPct: 7.2,
    dustImpactAr: 'غبار مرتفع في البادية الشمالية والمنطقة الشرقية (يتطلب جدول غسيل منتظم)',
    temperatureLossFactorPct: 7.6,
    irradianceRangeKwhM2Ar: '2000 – 2100',
    bestMonthAr: 'حزيران / تموز',
    worstMonthAr: 'كانون الأول',
    typicalCostNoteAr: 'إشعاع قوي مع انخفاض حاد في حرارة الفجر شتاءً يستلزم تدقيق Voc_max',
    avgAnnualAmbientTempC: 19.2,
    monthlyAmbientTempC: [7.8, 9.4, 12.8, 17.6, 22.3, 25.8, 27.7, 27.8, 25.2, 20.8, 14.5, 9.4],
    avgDaytimeCellTempC: 46,
    summerDesignTempC: 41,
    winterDesignTempC: -5,
    historicalMinTempC: -7,
    historicalMaxTempC: 44.0,
    winterMinTempC: -7,
    summerMaxTempC: 41,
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
  const isColdHighlandMicroclimate =
    muni.includes('الشوبك') ||
    muni.includes('القادسية') ||
    muni.includes('عيون') ||
    muni.includes('الرويشد');
  const designMin = Math.min(governorate.winterDesignTempC, governorate.historicalMinTempC);
  const baseMin = isColdHighlandMicroclimate ? Math.min(-7, designMin) : designMin;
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
    threePhaseNotes:
      'الحد الأقصى النظري 1 فاز 5 kW AC (ويقتصر فعلياً في الأحياء المزدحمة على 3.6–4.0 kW حسب سعة المحول المغذي)؛ ما يزيد يتطلب 3 فاز.',
    stepsChecklist: [
      'إحضار سند تسجيل حديث أو عقد إيجار مصدق وصورة فاتورة الكهرباء الأخيرة',
      'تقديم طلب الدراسة الفنية عبر شركة تركيب مرخصة من هيئة تنظيم قطاع الطاقة (EMRC)',
      'الحصول على عدم ممانعة مبدئية بعد فحص المحول ودفع رسوم الكشف والعداد ثنائي الاتجاه',
      'التركيب وفق كود الشبكة الأردني والربط الميداني بعد فحص التأريض (< 5 Ω) ومانعات الصواعق SPD',
    ],
    technicalConstraints: {
      singlePhaseMaxAcKw: 5.0,
      singlePhaseMaxDcKwp: 6.0,
      recommendedSinglePhaseLimitKw: 3.6,
      nominalVoltage1PV: 230,
      nominalVoltage3PV: 400,
      voltageTolerancePct: '±10% (207V – 253V لـ 1 فاز / 360V – 440V لـ 3 فاز)',
      frequencyRangeHz: '47.5 – 51.5 Hz (الاسمي 50 Hz)',
      powerFactorRequirement: '0.95 متقدم إلى 0.95 متأخر (حسب منحنى Q(U))',
      maxThdPct: 5.0,
      antiIslandingStandard: 'IEC 62116 / IEEE 1547 / EN 50549-1 (فصل < 0.2 ثانية عند انقطاع الشبكة)',
      maxEarthingResistanceOhm: 5.0,
      dcCableStandard: 'EN 50618 (H1Z2Z2-K) مزدوج العزل مقاوم للأشعة فوق البنفسجية',
      acSurgeProtectionAr: 'قواطع SPD Type II (AC & DC) + قاطع تسرب أرضي RCCB 30mA/100mA ومفتاح عزل خارجي قابل للقفل',
    },
    gridConnectionLimits: {
      residentialMaxKw: 10.0,
      commercialMaxKw: 1000,
      industrialMaxKw: 5000,
      feederStudyThresholdKw: 15.0,
      amrTelemetryThresholdKw: 50.0,
      transformerCapacityRuleAr: 'التحقق من استيعاب المحول المغذي (حد إجمالي الطاقة المتجددة على المحول ≤ 15%–25% حسب الجهد المنخفض/المتوسط).',
    },
    regulatoryRules: {
      authorityAr: 'هيئة تنظيم قطاع الطاقة والمعادن (EMRC)',
      activeBillingSchemeAr: 'صافي الفوترة (Net Billing — نظام رقم 2024 لتنظيم ربط أنظمة مصادر الطاقة المتجددة)',
      netBillingResidentialExportJod: 0.045,
      netBillingCommercialExportJod: 0.055,
      approvalTimelineAr: '4 – 6 أسابيع للأنظمة السكنية (< 10 kW) و 8 – 12 أسبوعاً للمشاريع التجارية والصناعية (> 15 kW)',
      sldStampRequiredAboveKw: 3.6,
      zeroExportPolicyAr: 'عند امتلاء سعة المحول المغذي، تشترط JEPCO جهاز تحديد تصدير (Zero-Export / Smart Meter Limiter) معتمداً.',
    },
    meteringRequirements: {
      meterTypeAr: 'عداد ذكي ثنائي الاتجاه (Smart Bi-Directional Meter) معتمد من JEPCO',
      bidirectionalSpecAr: 'تسجيل منفصل للطاقة المستوردة (Import) والمصدرة (Export) بدقة Class 1.0 (DLMS/COSEM)',
      ctMeteringThresholdKw: 45,
      smartMeterProtocolAr: 'قراءة عن بُعد GSM/GPRS للأنظمة التجارية والصناعية ≥ 50 kW',
      meterUpgradeFee1PTo3PJod: 320,
      connectionFeeUnder5KwJod: 120,
      connectionFeeOver5KwJod: 220,
    },
    capacityRestrictions: [
      { tierLabelAr: 'سكني صغير (1 فاز)', maxCapacityKw: 5.0, phaseRequirementAr: '1 فاز (230V)', approvalPathAr: 'موافقة فرعية قياسية خلال 4 أسابيع' },
      { tierLabelAr: 'سكني قياسي (3 فاز)', maxCapacityKw: 10.0, phaseRequirementAr: '3 فاز (400V) إلزامي', approvalPathAr: 'دراسة كشف + ترقية عداد إذا كان 1 فاز' },
      { tierLabelAr: 'تجاري / صناعي متوسط', maxCapacityKw: 1000, phaseRequirementAr: '3 فاز + محولات تيار CT فوق 45 kW', approvalPathAr: 'دراسة تدفق حمل الشبكة (Load Flow Study) ومخطط SLD مختوم نقابياً' },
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
    threePhaseNotes:
      'يُشترط فحص قدرة المحول المغذي في القرى والأحياء الطرفية (الحد 5 kW AC لـ 1 فاز، ويُفضّل 3 فاز للأحمال > 3.6 kW في الخطوط الضعيفة).',
    stepsChecklist: [
      'تقديم طلب الربط مع المخططات الكهربائية الأحادية (SLD) المختومة وحسابات الفولطية',
      'فحص قدرة الخط المغذي والمحول في المنطقة واستقرار جهد الشبكة من قبل الدائرة الفنية',
      'توريد وتركيب الألواح والعاكس المعتمد وقواطع الحماية AC/DC ومؤرض منفصل ≤ 5 Ω',
      'استبدال العداد بعداد ذكي ثنائي الاتجاه وتوقيع اتفاقية صافي الفوترة وتشغيل النظام',
    ],
    technicalConstraints: {
      singlePhaseMaxAcKw: 5.0,
      singlePhaseMaxDcKwp: 6.0,
      recommendedSinglePhaseLimitKw: 3.6,
      nominalVoltage1PV: 230,
      nominalVoltage3PV: 400,
      voltageTolerancePct: '±10% (مراقبة دقيقة لارتفاع الجهد Over-Voltage في الشبكات الريفية)',
      frequencyRangeHz: '47.5 – 51.5 Hz',
      powerFactorRequirement: '0.95 متقدم/متأخر مع تفعيل Volt-Var لحماية الشبكات الطرفية',
      maxThdPct: 5.0,
      antiIslandingStandard: 'IEC 62116 / VDE-AR-N 4105 / EN 50549',
      maxEarthingResistanceOhm: 5.0,
      dcCableStandard: 'TÜV EN 50618 6mm² / 10mm² داخل مواسير مقاومة للحرارة والشمس',
      acSurgeProtectionAr: 'قواطع SPD Type I+II في المناطق الجبلية المعرضة للصواعق (عجلون وجرش) + RCCB',
    },
    gridConnectionLimits: {
      residentialMaxKw: 10.0,
      commercialMaxKw: 1000,
      industrialMaxKw: 5000,
      feederStudyThresholdKw: 12.0,
      amrTelemetryThresholdKw: 50.0,
      transformerCapacityRuleAr: 'مراقبة خاصة لارتفاع الجهد الظهري في بلدات المفرق وعجلون وإربد الريفية؛ قد يُطلب تفعيل Volt-Watt.',
    },
    regulatoryRules: {
      authorityAr: 'هيئة تنظيم قطاع الطاقة والمعادن (EMRC)',
      activeBillingSchemeAr: 'صافي الفوترة (Net Billing)',
      netBillingResidentialExportJod: 0.045,
      netBillingCommercialExportJod: 0.055,
      approvalTimelineAr: '3 – 5 أسابيع للطلبات السكنية و 6 – 10 أسابيع للمشاريع > 15 kW',
      sldStampRequiredAboveKw: 3.6,
      zeroExportPolicyAr: 'تُطبق IDECO نظام Zero-Export عند تجاوز اختراق الطاقة الشمسية على المغذي الفرعي.',
    },
    meteringRequirements: {
      meterTypeAr: 'عداد إلكتروني ثنائي الاتجاه معتمد من شركة كهرباء إربد (IDECO)',
      bidirectionalSpecAr: 'تسجيل ثنائي الاتجاه kWh / kVARh مع سجل أعطال الجهد',
      ctMeteringThresholdKw: 45,
      smartMeterProtocolAr: 'وحدة AMR للأنظمة ≥ 50 kW ومشاريع العبور (Wheeling)',
      meterUpgradeFee1PTo3PJod: 320,
      connectionFeeUnder5KwJod: 115,
      connectionFeeOver5KwJod: 210,
    },
    capacityRestrictions: [
      { tierLabelAr: 'سكني 1 فاز', maxCapacityKw: 5.0, phaseRequirementAr: '1 فاز (230V)', approvalPathAr: 'فحص جهد المغذي + عداد ثنائي الاتجاه' },
      { tierLabelAr: 'سكني 3 فاز', maxCapacityKw: 10.0, phaseRequirementAr: '3 فاز (400V)', approvalPathAr: 'متوافق مع حدود EMRC السكنية' },
      { tierLabelAr: 'زراعي / تجاري / صناعي', maxCapacityKw: 1000, phaseRequirementAr: '3 فاز (محول مستقل للأنظمة الكبيرة)', approvalPathAr: 'موافقة دائرة التخطيط والدراسات في IDECO' },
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
    threePhaseNotes:
      'سطوع مرتفع وحرارة قصوى في العقبة ومعان؛ تشترط EDCO تدرج تحمّل حراري للعاكس حتى +50°C ودرجة حماية IP65/IP66.',
    stepsChecklist: [
      'تقديم الطلب الفني عبر بوابة EDCO الإلكترونية أو المكتب الإقليمي في المحافظة',
      'توثيق ملكية العقار وفحص مقاومة التأريض (< 5 Ω بالرمال الجافة في الجنوب) وسلامة القواطع',
      'الحصول على موافقة الربط أو نظام Zero-Export حسب سعة المحول في العقبة ومعان والكرك والطفيلة',
      'المعاينة الميدانية وتشغيل النظام بالتزامن مع تركيب العداد ثنائي الاتجاه',
    ],
    technicalConstraints: {
      singlePhaseMaxAcKw: 5.0,
      singlePhaseMaxDcKwp: 6.0,
      recommendedSinglePhaseLimitKw: 3.6,
      nominalVoltage1PV: 230,
      nominalVoltage3PV: 400,
      voltageTolerancePct: '±10% (مع تحمل درجات حرارة تشغيل حتى 55°C للعقبة ومعان)',
      frequencyRangeHz: '47.5 – 51.5 Hz',
      powerFactorRequirement: '0.95 متقدم إلى 0.95 متأخر',
      maxThdPct: 5.0,
      antiIslandingStandard: 'IEC 62116 / EN 50549 (حماية فصل آلي كاملة)',
      maxEarthingResistanceOhm: 5.0,
      dcCableStandard: 'EN 50618 مقاوم للحرارة العالية والأشعة الشمسية والملوحة في العقبة',
      acSurgeProtectionAr: 'SPD Type II + عزل IP66 للوحات الخارجية ومثبتات SS316 في منطقة العقبة الساحلية',
    },
    gridConnectionLimits: {
      residentialMaxKw: 10.0,
      commercialMaxKw: 1000,
      industrialMaxKw: 5000,
      feederStudyThresholdKw: 15.0,
      amrTelemetryThresholdKw: 50.0,
      transformerCapacityRuleAr: 'قيود شبكات متخصصة في المناطق التنموية بالعقبة (ASEZA) ومعان للتحكم في التردد والجهد.',
    },
    regulatoryRules: {
      authorityAr: 'هيئة تنظيم قطاع الطاقة والمعادن (EMRC) بالتنسيق مع ASEZA في العقبة',
      activeBillingSchemeAr: 'صافي الفوترة (Net Billing)',
      netBillingResidentialExportJod: 0.045,
      netBillingCommercialExportJod: 0.055,
      approvalTimelineAr: '3 – 5 أسابيع للمشاريع السكنية و 6 – 8 أسابيع للتجارية والصناعية',
      sldStampRequiredAboveKw: 3.6,
      zeroExportPolicyAr: 'يدعم تركيب حلول Zero-Export في الفنادق والمستودعات داخل العقبة إذا تجاوزت السعة المتاحة للمحول.',
    },
    meteringRequirements: {
      meterTypeAr: 'عداد رقمي ثنائي الاتجاه معتمد من شركة توزيع الكهرباء (EDCO)',
      bidirectionalSpecAr: 'عداد ثنائي الاتجاه قادر على العمل حتى درجة حرارة محيطة +55°C',
      ctMeteringThresholdKw: 45,
      smartMeterProtocolAr: 'قراءة AMR للمشاريع التجارية ≥ 50 kW ومراقبة جودة القدرة',
      meterUpgradeFee1PTo3PJod: 320,
      connectionFeeUnder5KwJod: 120,
      connectionFeeOver5KwJod: 220,
    },
    capacityRestrictions: [
      { tierLabelAr: 'سكني 1 فاز', maxCapacityKw: 5.0, phaseRequirementAr: '1 فاز (230V)', approvalPathAr: 'طلب إلكتروني عبر مكتب المحافظة' },
      { tierLabelAr: 'سكني 3 فاز', maxCapacityKw: 10.0, phaseRequirementAr: '3 فاز (400V)', approvalPathAr: 'حد أقصى سكني قياسي (EMRC)' },
      { tierLabelAr: 'فندقي / تجاري / صناعي / زراعي', maxCapacityKw: 1000, phaseRequirementAr: '3 فاز (متطلبات حرارة وملوحة خاصة في العقبة)', approvalPathAr: 'مراجعة هندسية لدى الدائرة الفنية EDCO' },
    ],
  },
};

export function evaluateUtilityCompliance(params: {
  utilityId: UtilityCompanyId;
  sector: SectorType;
  systemSizeKwp: number;
  inverterCapacityKw: number;
  contractualPhase: '1_phase' | '3_phase';
  systemArchitecture: 'on_grid' | 'hybrid' | 'off_grid';
}): UtilityComplianceEvaluation {
  const utility = JORDAN_UTILITIES[params.utilityId] ?? JORDAN_UTILITIES.JEPCO;
  const {
    sector,
    systemSizeKwp,
    inverterCapacityKw,
    contractualPhase,
    systemArchitecture,
  } = params;

  const isOffGrid = systemArchitecture === 'off_grid';
  const safeInvKw = Math.max(0, Number.isFinite(inverterCapacityKw) ? inverterCapacityKw : 0);
  const safeSysKwp = Math.max(0, Number.isFinite(systemSizeKwp) ? systemSizeKwp : 0);

  if (isOffGrid) {
    return {
      utilityId: utility.id,
      utilityNameAr: utility.nameAr,
      isCompliant: true,
      requiredPhase: 'off_grid',
      requiresThreePhaseUpgrade: false,
      requiresFeederStudy: false,
      requiresAmrTelemetry: false,
      requiresCtMetering: false,
      connectionFeeJod: 0,
      upgradeFeeJod: 0,
      errorsAr: [],
      warningsAr: [],
      mandatoryChecklistAr: [
        'نظام مستقل عن الشبكة (Off-Grid): لا يخضع لمعاملات ربط الشبكة أو قيود التصدير لدى شركة التوزيع.',
        'يُشترط فصل قاطع الشبكة كلياً أو تركيب مفتاح تحويل ميكانيكي معتمد في حال وجود مصدر احتياطي.',
      ],
    };
  }

  const errorsAr: string[] = [];
  const warningsAr: string[] = [];

  const requiresThreePhase = safeInvKw > utility.technicalConstraints.singlePhaseMaxAcKw;
  const requiredPhase: '1_phase' | '3_phase' = requiresThreePhase ? '3_phase' : '1_phase';
  const requiresThreePhaseUpgrade = requiresThreePhase && contractualPhase !== '3_phase';
  const requiresFeederStudy = safeInvKw > utility.gridConnectionLimits.feederStudyThresholdKw;
  const requiresAmrTelemetry = safeInvKw >= utility.gridConnectionLimits.amrTelemetryThresholdKw;
  const requiresCtMetering = safeInvKw >= utility.meteringRequirements.ctMeteringThresholdKw;

  const isResidentialSector =
    sector === 'residential_subsidized' || sector === 'residential_unsubsidized';

  if (requiresThreePhaseUpgrade) {
    errorsAr.push(
      `تعارض الطور التعاقدي لدى ${utility.shortName}: قدرة العاكس (${safeInvKw} kW AC) تتجاوز حد الربط أحادي الطور (${utility.technicalConstraints.singlePhaseMaxAcKw} kW AC)؛ يلزم ترقية الاشتراك إلى 3 فاز.`
    );
  } else if (!requiresThreePhase && safeInvKw > utility.technicalConstraints.recommendedSinglePhaseLimitKw) {
    warningsAr.push(
      `تنبيه محول التوزيع (${utility.shortName}): السعة بين ${utility.technicalConstraints.recommendedSinglePhaseLimitKw} و ${utility.technicalConstraints.singlePhaseMaxAcKw} kW على 1 فاز تخضع لفحص سعة المحول وقد تتطلب تحديد التصدير أو 3 فاز.`
    );
  }

  if (isResidentialSector && safeInvKw > utility.gridConnectionLimits.residentialMaxKw) {
    warningsAr.push(
      `تجاوز السقف السكني القياسي (${utility.gridConnectionLimits.residentialMaxKw} kW AC): الأنظمة المنزلية الأكبر تتطلب تبرير أحمال هندسي خاص (مضخات/تدفئة كهربائية) أو موافقة استثنائية من ${utility.shortName}.`
    );
  }

  if (sector === 'commercial' && safeInvKw > utility.gridConnectionLimits.commercialMaxKw) {
    errorsAr.push(
      `تجاوز الحد التوزيعي التجاري لدى ${utility.shortName} (${utility.gridConnectionLimits.commercialMaxKw} kW / 1 MW): يلزم ربط على جهد متوسط ومشروع عبور (Wheeling).`
    );
  }

  if (sector === 'industrial' && safeInvKw > utility.gridConnectionLimits.industrialMaxKw) {
    errorsAr.push(
      `تجاوز حد ${utility.gridConnectionLimits.industrialMaxKw / 1000} MW لدى ${utility.shortName}: يخضع لترخيص ربط مستقل مع NEPCO / EMRC.`
    );
  }

  if (requiresFeederStudy) {
    warningsAr.push(
      `قدرة النظام (${safeSysKwp} kWp / ${safeInvKw} kW AC) تتجاوز ${utility.gridConnectionLimits.feederStudyThresholdKw} kW وتستوجب دراسة تدفق الأحمال على المحول المغذي لدى ${utility.shortName}.`
    );
  }

  if (requiresAmrTelemetry) {
    warningsAr.push(
      `متطلب عداد قراءة عن بُعد (AMR) ومحولات تيار CT إلزامي لدى ${utility.shortName} للأنظمة ≥ ${utility.gridConnectionLimits.amrTelemetryThresholdKw} kW.`
    );
  }

  const connectionFeeJod =
    safeSysKwp <= 5
      ? utility.meteringRequirements.connectionFeeUnder5KwJod
      : utility.meteringRequirements.connectionFeeOver5KwJod;
  const upgradeFeeJod = requiresThreePhaseUpgrade
    ? utility.meteringRequirements.meterUpgradeFee1PTo3PJod
    : 0;

  const mandatoryChecklistAr = [
    `نوع العداد: ${utility.meteringRequirements.meterTypeAr}`,
    `معيار منع التغذية العكسية: ${utility.technicalConstraints.antiIslandingStandard}`,
    `التأريض والوقاية: مقاومة < ${utility.technicalConstraints.maxEarthingResistanceOhm} Ω + ${utility.technicalConstraints.acSurgeProtectionAr}`,
    `الإطار التنظيمي: ${utility.regulatoryRules.activeBillingSchemeAr}`,
  ];

  return {
    utilityId: utility.id,
    utilityNameAr: utility.nameAr,
    isCompliant: errorsAr.length === 0,
    requiredPhase,
    requiresThreePhaseUpgrade,
    requiresFeederStudy,
    requiresAmrTelemetry,
    requiresCtMetering,
    connectionFeeJod,
    upgradeFeeJod,
    errorsAr,
    warningsAr,
    mandatoryChecklistAr,
  };
}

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
    id: 'estimates-vs-commercial-offers',
    question: 'لماذا يكون عرض السعر من بعض شركات التركيب أعلى (أو أقل) من تقدير الحاسبة؟',
    answer:
      'تعتمد الحاسبة نموذج تسعير متدرج وفق أسعار السوق الأردني اليوم (0.56–0.65 د.أ/واط للأنظمة أقل من 3 كيلوواط بسبب التكاليف الثابتة، و0.43–0.55 د.أ/واط للأنظمة المنزلية 3–10 كيلوواط بقطع Tier-1 قياسية، و0.34–0.42 د.أ/واط للأنظمة الأكبر من 10 كيلوواط). قد يكون عرض الشركة أعلى إذا تضمن هياكل مظلات مرتفعة أو عاكساً أوروبياً (Fronius/SMA) أو بطاريات LiFePO4 أو ترقية عداد 3 فاز، وقد يكون أقل بشكل مريب إذا استخدم ألواحاً غير مصنفة Tier-1 أو تجاهل كوابل 6mm²/10mm² وقواطع SPD والتأريض أو رسوم المخطط المختوم SLD.',
  },
  {
    id: 'ongrid-offgrid-hybrid-jordan',
    question: 'ماذا يحدث لمنظومة الطاقة الشمسية عند انقطاع الكهرباء؟ (الفرق بين On-Grid و Hybrid و Off-Grid)',
    answer:
      '• On-Grid (متصل بالشبكة): يتوقف تلقائياً عن العمل عند انقطاع تيار شركة الكهرباء بموجب خاصية الحماية الإلزامية Anti-Islanding لحماية فنيي الصيانة على الأعمدة.\n• Hybrid (هجين): متصل بالشبكة ويضم بطاريات LiFePO4 ومفتاح تحويل سريع (ATS)، لذا يستمر بتغذية الأحمال الأساسية داخل المنزل عند انقطاع الكهرباء، وتكلفته أعلى بسبب البطاريات.\n• Off-Grid (منفصل تماماً): يعمل باستقلالية كاملة للمواقع غير المخدومة بالشبكة عبر بنك بطاريات كبير، وتكلفته وصيانته هي الأعلى.',
  },
  {
    id: 'winter-vs-summer-gap',
    question: 'لماذا ينخفض إنتاج الطاقة الشمسية في الشتاء بنسبة تصل إلى ~40% مقارنة بالصيف؟',
    answer:
      'يحدث هذا الفارق الطبيعي بسبب قصر ساعات النهار شتاءً (~9.5 ساعات مقابل ~14 ساعة صيفاً)، وانخفاض زاوية ارتفاع الشمس، والغطاء الغيمي والأمطار. وفق بيانات PVGIS 5.3 في الأردن، يعوّض نظام صافي القياس وصافي الفوترة هذا الفارق عبر ترحيل الرصيد الفائض من أشهر الصيف لتغطية جزء من فواتير الشتاء، شريطة التحجيم الصحيح لاستهلاكك السنوي (kWh).',
  },
  {
    id: 'tilt-azimuth-shading-impact',
    question: 'كيف يؤثر اتجاه السطح (Azimuth) وزاوية الميل (Tilt) والظلال على الإنتاج السنوي؟',
    answer:
      'الاتجاه الجنوبي الحقيقي (180°) وزاوية ميل سنوية بين 27° و31° (حسب المحافظة) يعطي أعلى توليد سنوي في الأردن. التوجيه الشرقي أو الغربي (90°/270°) يسبب خسارة تقارب 12%–15%، بينما التوجيه الشمالي يفقد حتى 35%–40%. أما الظل الجزئي الناتج عن خزانات المياه أو التصوينة أو المباني المجاورة فقد يخفض إنتاج السلسلة كاملة إذا لم يُراعَ الارتداد أو تصميم الـ MPPT، لذا توفر منصتنا محاكي الظلال ثلاثي الأبعاد وأداة زاوية الميل المثلى.',
  },
  {
    id: 'annual-om-costs-jordan',
    question: 'ما هي تكاليف الصيانة السنوية المتوقعة للنظام الشمسي في الأردن بالدينار؟',
    answer:
      'تُقدَّر تكلفة التشغيل والصيانة السنوية للأنظمة المنزلية (3–10 kWp) بنحو 40 إلى 100 دينار أردني سنوياً، وتشمل غسل الألواح دورياً (خصوصاً بعد موجات الغبار والخماسين لتفادي فقد 4%–7%)، وفحص شد البراغي وكوابل DC والقواطع وقراءات التأريض، بالإضافة إلى تخصيص مخصص مالي مستقبلي لاستبدال العاكس مرة واحدة تقريباً بين السنة 10 والسنة 12 من عمر المشروع البالغ 25 عاماً.',
  },
  {
    id: 'free-accurate-estimates',
    question: 'هل التقديرات التي أحصل عليها مجانية ودقيقة وما دور الكشف الميداني؟',
    answer:
      'نعم، الخدمة مجانية 100%. تعتمد الحاسبة على نموذج مستقل لكل محافظة من بيانات الإشعاع الحقيقية (PVGIS 5.3 & Global Solar Atlas) ونسبة أداء ديناميكية (PR = 1 - مجموع الفواقد السبعة) تتراوح غالباً بين 74% و84% حسب حرارة المحافظة والغبار والتوجيه ومعامل التظليل، مع تدفقات نقدية حقيقية لـ 25 سنة.',
  },
  {
    id: 'tariff-brackets',
    question: 'كيف تؤثر شرائح الكهرباء المدعومة وغير المدعومة في الأردن على فترة الاسترداد؟',
    answer:
      'تُحتسب التعرفة المنزلية المدعومة تصاعدياً (50 فلساً لأول 300 kWh، و100 فلس من 301 إلى 600 kWh، و200 فلس لما زاد عن 600 kWh)، بينما تبدأ غير المدعومة من 120 فلساً ثم 150 فلساً. كلما ارتفع استهلاكك الفعلي بالكيلوواط ساعة (kWh) وارتفعت نسبة استهلاكك النهاري المباشر، تحسنت الجدوى وقصرت فترة الاسترداد.',
  },
  {
    id: 'three-phase-limit',
    question: 'متى يلزم تحويل العداد الكهربائي من 1 فاز إلى 3 فاز في الأردن؟',
    answer:
      'بموجب تعليمات شركات التوزيع (JEPCO و IDECO و EDCO)، يُسمح عادةً بربط أنظمة حتى 3.6–5 كيلوواط على عداد 1 فاز وفق استيعاب المحول، بينما يُشترط تقديم طلب تحويل العداد إلى 3 فاز ودفع رسوم التعديل لأي نظام متصل بالشبكة تتجاوز قدرته 5 كيلوواط (حتى الحد المنزلي الأقصى 10 kW).',
  },
  {
    id: 'roof-space',
    question: 'كم مساحة السطح المطلوبة لتركيب منظومة طاقة شمسية؟',
    answer:
      'يحتاج كل 1 كيلوواط من الألواح الحديثة (بقدرة 550–620 واط للوح) إلى مساحة فعلية تتراوح بين 6.2 إلى 6.8 أمتار مربعة عند التركيب على سطح مستوٍ مع ترك مسافات بين الصفوف (Row Pitch) لتجنب تظليل الصف الأمامي للخلفي شتاءً، وتنخفض إلى نحو 5.5 متر مربع لكل كيلوواط على المظلات المرتفعة.',
  },
];
