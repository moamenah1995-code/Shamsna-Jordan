import type { YearlyCashFlowPoint } from './calculatorEngine';
import type {
  BuildingOwnershipId,
  CommercialActivityId,
  CommercialMountingPrefId,
  CoolingShareBandId,
  EnterpriseAzimuthPresetId,
  EnterpriseBandLevelId,
  EnterpriseRoofTypeId,
  EnterpriseShadingLevelId,
  EnterpriseShiftPatternId,
  HourlyCsvSummary,
  IndustrialMeterTypeId,
  RoofOwnershipId,
} from './visitorFlowStorage';

/* -------------------------------------------------------------------------- */
/* 1. Load Profiling, Shift Patterns & SCF Classification                     */
/* -------------------------------------------------------------------------- */

export interface ShiftPatternMeta {
  id: EnterpriseShiftPatternId;
  labelAr: string;
  shortLabelAr: string;
  hoursDescAr: string;
  commercialSelfConsumptionPct: number;
  industrialSelfConsumptionPct: number;
  peakShavingFactor: number;
  estimatedDailyHours: number;
}

export const ENTERPRISE_SHIFT_PATTERNS: ShiftPatternMeta[] = [
  {
    id: 'single_day',
    labelAr: 'وردية واحدة نهارية (8 ص – 5 م / 8 ساعات)',
    shortLabelAr: 'وردية نهارية',
    hoursDescAr: 'أعلى تطابق مباشر مع منحنى الإشعاع الشمسي وتقليل الفائض المصدّر.',
    commercialSelfConsumptionPct: 78,
    industrialSelfConsumptionPct: 82,
    peakShavingFactor: 0.55,
    estimatedDailyHours: 8,
  },
  {
    id: 'two_shifts',
    labelAr: 'ورديتان (صباحية ومسائية / 14–16 ساعة)',
    shortLabelAr: 'ورديتان',
    hoursDescAr: 'تغطية نهارية قوية مع استهلاك مسائي إضافي يُسدّد عبر الشبكة أو البطاريات.',
    commercialSelfConsumptionPct: 64,
    industrialSelfConsumptionPct: 66,
    peakShavingFactor: 0.45,
    estimatedDailyHours: 16,
  },
  {
    id: 'continuous_24_7',
    labelAr: 'ثلاث ورديات / عمل مستمر 24/7',
    shortLabelAr: 'مستمر 24/7',
    hoursDescAr: 'حمل أساسي ثابت ليلاً ونهاراً — يستهلك كامل التوليد النهاري مباشرةً تقريباً.',
    commercialSelfConsumptionPct: 54,
    industrialSelfConsumptionPct: 52,
    peakShavingFactor: 0.38,
    estimatedDailyHours: 24,
  },
  {
    id: 'seasonal',
    labelAr: 'تشغيل موسمي (6–8 أشهر/سنة أو تبريد)',
    shortLabelAr: 'موسمي',
    hoursDescAr: 'ذروة واضحة في موسم التشغيل/التبريد وانخفاض نسبي في باقي الأشهر.',
    commercialSelfConsumptionPct: 60,
    industrialSelfConsumptionPct: 58,
    peakShavingFactor: 0.42,
    estimatedDailyHours: 12,
  },
  {
    id: 'intermittent',
    labelAr: 'تشغيل متقطع (حسب الطلب)',
    shortLabelAr: 'متقطع',
    hoursDescAr: 'أحمال متغيرة حسب خطوط الإنتاج أو مواعيد الطلب وتتطلب تحليل منحنى حمل.',
    commercialSelfConsumptionPct: 48,
    industrialSelfConsumptionPct: 46,
    peakShavingFactor: 0.32,
    estimatedDailyHours: 10,
  },
];

export function getShiftPatternMeta(
  id?: EnterpriseShiftPatternId,
  includeIntermittent = true
): ShiftPatternMeta {
  const pool = includeIntermittent
    ? ENTERPRISE_SHIFT_PATTERNS
    : ENTERPRISE_SHIFT_PATTERNS.slice(0, 4);
  return pool.find((s) => s.id === id) ?? pool[0];
}

export interface ScfAssessment {
  scfPct: number;
  grade: 'excellent' | 'good' | 'low';
  labelAr: string;
  recommendationAr: string;
  paybackBandAr: string;
}

/**
 * Self-Consumption Factor (SCF) evaluation for Jordan Commercial & Industrial Net Billing:
 * Export tariff = 55 fils/kWh vs Grid consumption = 110–160 fils/kWh (gap: 55–105 fils/kWh).
 */
export function evaluateScf(scfPct: number): ScfAssessment {
  const safe = Math.max(0, Math.min(100, Math.round(scfPct)));
  if (safe > 70) {
    return {
      scfPct: safe,
      grade: 'excellent',
      labelAr: 'جدوى اقتصادية ممتازة (SCF > 70%)',
      recommendationAr:
        'أكثر من 70% من الإنتاج الشمسي يُستهلك مباشرة مما يوفّر كامل تعرفة الشبكة (110–160 فلس/ك.و.س) بدلاً من التصدير بـ 55 فلس.',
      paybackBandAr: '3–4 سنوات',
    };
  }
  if (safe >= 50) {
    return {
      scfPct: safe,
      grade: 'good',
      labelAr: 'جدوى جيدة (SCF 50–70%)',
      recommendationAr:
        'نسبة استهلاك ذاتي متوازنة. يمكن رفع العائد أكثر عبر ترحيل بعض الأحمال (مثل التبريد المسبق أو المضخات) إلى ساعات الذروة الشمسية (10 ص – 3 م).',
      paybackBandAr: '4–6 سنوات',
    };
  }
  return {
    scfPct: safe,
    grade: 'low',
    labelAr: 'يحتاج تحسين (SCF < 50%)',
    recommendationAr:
      'أكثر من نصف الإنتاج يُصدَّر بتعرفة 55 فلس فقط؛ يُنصح بدراسة نظام هجين مع بطاريات، أو ترحيل الأحمال (Load Shifting)، أو تقليص السعة.',
    paybackBandAr: 'أكثر من 6 سنوات دون تحسين',
  };
}

/* -------------------------------------------------------------------------- */
/* 2. Roof Types, Azimuth & Shading Helpers                                   */
/* -------------------------------------------------------------------------- */

export interface RoofTypeMeta {
  id: EnterpriseRoofTypeId;
  labelAr: string;
  shortLabelAr: string;
  summaryAr: string;
  prDelta: number;
}

export const ENTERPRISE_ROOF_TYPES: RoofTypeMeta[] = [
  {
    id: 'flat_concrete',
    labelAr: 'سطح خرساني مسطح (Flat Concrete)',
    shortLabelAr: 'خرسانة مسطحة',
    summaryAr: 'نظام الوزن الذاتي (Ballasted 20–30 كجم/نقطة) وميل مثالي 25–35°.',
    prDelta: 0.0,
  },
  {
    id: 'sandwich_panel',
    labelAr: 'ساندوتش بانل (Sandwich Panel)',
    shortLabelAr: 'ساندوتش بانل',
    summaryAr: 'مشابك غير مخترقة (Non-Penetrating) وحد أقصى 15–20 كجم/م² دون ثقب السقف.',
    prDelta: -0.01,
  },
  {
    id: 'tile_roof',
    labelAr: 'قرميد (Tile Roof)',
    shortLabelAr: 'قرميد',
    summaryAr: 'خطافات ستانلس ستيل مخصصة (SS304 Roof Hooks) تحت البلاطات دون تسريب.',
    prDelta: -0.01,
  },
  {
    id: 'metal_sheet',
    labelAr: 'صاج معدني / شينكو (Metal Sheet)',
    shortLabelAr: 'معدني',
    summaryAr: 'تثبيت على المداميك أو بحواف غير مخترقة مع فحص السماكة والتهوية أسفل الألواح.',
    prDelta: -0.015,
  },
  {
    id: 'parking_canopy',
    labelAr: 'مظلات مواقف وشحن (Carport Canopy)',
    shortLabelAr: 'مظلات مواقف',
    summaryAr: 'هياكل فولاذية مرتفعة تستغل ساحات الانتظار وتوفر التظليل للمركبات.',
    prDelta: 0.005,
  },
  {
    id: 'open_land',
    labelAr: 'أرض مفتوحة (Ground Mount)',
    shortLabelAr: 'أرض مفتوحة',
    summaryAr: 'أعلى كفاءة تبريد وزاوية ميل مثالية مع سهولة التنظيف والصيانة.',
    prDelta: 0.015,
  },
];

export function getRoofTypeMeta(id?: EnterpriseRoofTypeId): RoofTypeMeta {
  return ENTERPRISE_ROOF_TYPES.find((r) => r.id === id) ?? ENTERPRISE_ROOF_TYPES[0];
}

export const ENTERPRISE_AZIMUTH_OPTIONS: Array<{
  id: EnterpriseAzimuthPresetId;
  labelAr: string;
  azimuthDeg: number;
  noteAr: string;
}> = [
  { id: 'south', labelAr: 'جنوب (مثالي)', azimuthDeg: 180, noteAr: 'أعلى إنتاج سنوي في الأردن' },
  { id: 'south_east_west', labelAr: 'جنوب شرق / جنوب غرب', azimuthDeg: 145, noteAr: 'فقدان محدود ~2–4%' },
  { id: 'east_west', labelAr: 'شرق / غرب', azimuthDeg: 90, noteAr: 'مفيد لتوسيع ساعات الذروة صباحاً ومساءً (~10–14% أقل)' },
  { id: 'north', labelAr: 'شمال (غير موصى به)', azimuthDeg: 0, noteAr: 'خسارة إنتاج مرتفعة (>25%)' },
];

export const ENTERPRISE_SHADING_OPTIONS: Array<{
  id: EnterpriseShadingLevelId;
  labelAr: string;
  lossPct: number;
}> = [
  { id: 'none', labelAr: 'لا يوجد ظلال', lossPct: 0 },
  { id: 'partial', labelAr: 'ظلال جزئية (صباحاً أو مساءً)', lossPct: 6 },
  { id: 'heavy', labelAr: 'ظلال كثيفة (غير مناسب)', lossPct: 22 },
];

export function resolveAzimuthDeg(id?: EnterpriseAzimuthPresetId): number {
  return ENTERPRISE_AZIMUTH_OPTIONS.find((a) => a.id === id)?.azimuthDeg ?? 180;
}

export function resolveShadingLossPct(id?: EnterpriseShadingLevelId): number {
  return ENTERPRISE_SHADING_OPTIONS.find((s) => s.id === id)?.lossPct ?? 0;
}

/* -------------------------------------------------------------------------- */
/* 3. Transformer Capacity Rule: kW AC <= 80% × kVA × Count × PF              */
/* -------------------------------------------------------------------------- */

export interface TransformerLimitAnalysis {
  transformerKva: number;
  transformerCount: number;
  totalTransformerKva: number;
  powerFactor: number;
  maxAllowedSolarKw: number;
  requestedAcKw: number;
  utilizationPct: number;
  status: 'ok' | 'warning' | 'exceeded';
  headlineAr: string;
  detailAr: string;
}

/**
 * Exact golden rule specified by user:
 *   Max Solar AC (kW) <= 0.80 × Transformer (kVA) × Count × PF
 * Example: 500 kVA × 0.80 × 0.92 = 368 kW AC
 */
export function analyzeTransformerLimit(
  requestedAcKw: number,
  transformerKva: number,
  powerFactor = 0.92,
  transformerCount = 1
): TransformerLimitAnalysis {
  const safeKva = Math.max(10, Number.isFinite(transformerKva) ? transformerKva : 100);
  const safeCount = Math.max(1, Math.round(Number.isFinite(transformerCount) ? transformerCount : 1));
  const totalTransformerKva = safeKva * safeCount;
  const safePf = Math.max(0.5, Math.min(1, Number.isFinite(powerFactor) ? powerFactor : 0.92));
  const safeAcKw = Math.max(0, Number.isFinite(requestedAcKw) ? requestedAcKw : 0);

  const maxAllowedSolarKw = Number((totalTransformerKva * 0.8 * safePf).toFixed(1));
  const utilizationPct = Math.round((safeAcKw / Math.max(1, maxAllowedSolarKw)) * 100);

  if (safeAcKw > maxAllowedSolarKw) {
    return {
      transformerKva: safeKva,
      transformerCount: safeCount,
      totalTransformerKva,
      powerFactor: safePf,
      maxAllowedSolarKw,
      requestedAcKw: Number(safeAcKw.toFixed(1)),
      utilizationPct,
      status: 'exceeded',
      headlineAr: 'تحذير حرج: تجاوز السقف الآمن للمحول (80% × kVA × PF)',
      detailAr: `القدرة المطلوبة (${safeAcKw.toFixed(1)} kW AC) تتجاوز الحد المسموح (${maxAllowedSolarKw} kW = 80% × ${totalTransformerKva} kVA × ${safePf.toFixed(2)}). يجب ترقية المحول أو تقليل حجم النظام لتجنب التدفق العكسي (Reverse Power Flow)، ارتفاع الجهد (Overvoltage)، أو فصل Anti-Islanding.`,
    };
  }

  if (utilizationPct >= 80) {
    return {
      transformerKva: safeKva,
      transformerCount: safeCount,
      totalTransformerKva,
      powerFactor: safePf,
      maxAllowedSolarKw,
      requestedAcKw: Number(safeAcKw.toFixed(1)),
      utilizationPct,
      status: 'warning',
      headlineAr: 'قريب جداً من السقف الاستيعابي للمحول (≥ 80% من الحد)',
      detailAr: `المشروع يستخدم ${utilizationPct}% من الحد الأقصى (${maxAllowedSolarKw} kW AC). يُنصح بإبقاء هامش للتوسعات المستقبلية والتنسيق مع شركة التوزيع.`,
    };
  }

  return {
    transformerKva: safeKva,
    transformerCount: safeCount,
    totalTransformerKva,
    powerFactor: safePf,
    maxAllowedSolarKw,
    requestedAcKw: Number(safeAcKw.toFixed(1)),
    utilizationPct,
    status: 'ok',
    headlineAr: 'ضمن الحد الآمن لقاعدة (80% × kVA × PF)',
    detailAr: `القدرة (${safeAcKw.toFixed(1)} kW AC) ضمن السقف التقديري (${maxAllowedSolarKw} kW AC لمحول ${totalTransformerKva} kVA عند PF=${safePf.toFixed(2)}).`,
  };
}

/* -------------------------------------------------------------------------- */
/* 4. Power Quality (PF_new, Q_c Capacitor Bank, Penalties, THD/Harmonics)    */
/* -------------------------------------------------------------------------- */

export interface PowerQualityAnalysis {
  powerFactor: number;
  postSolarPf: number;
  postSolarPfRisk: boolean;
  hasPfPenaltyRisk: boolean;
  requiredCapBankKvar: number;
  estimatedCapBankCostMinJod: number;
  estimatedCapBankCostMaxJod: number;
  estimatedMonthlyPenaltyRangeAr: string;
  pfStatusAr: string;
  pfRecommendationAr: string;
  requiresHarmonicsStudy: boolean;
  harmonicsNoteAr: string;
  estimatedThdPct: number;
  inductiveRiskAlertAr: string | null;
}

export function analyzePowerQuality(
  powerFactor: number,
  hasVfdOrInductionLoads: boolean,
  systemAcKw: number,
  sector: 'commercial' | 'industrial',
  avgLoadKw?: number,
  inductiveLoadBand: EnterpriseBandLevelId = 'medium'
): PowerQualityAnalysis {
  const safePf = Math.max(0.5, Math.min(0.99, Number.isFinite(powerFactor) ? powerFactor : 0.92));
  const safeSystemKw = Math.max(1, Number.isFinite(systemAcKw) ? systemAcKw : 1);
  const pLoadKw =
    avgLoadKw && Number.isFinite(avgLoadKw) && avgLoadKw > 0
      ? avgLoadKw
      : Math.max(safeSystemKw * 1.15, 20);

  // Reactive power of facility load: Q_load = P_load * tan(acos(PF_current))
  const phi1 = Math.acos(safePf);
  const qLoadKvar = pLoadKw * Math.tan(phi1);

  // Post-solar PF formula:
  // PF_new = (kW_load - kW_solar) / sqrt((kW_load - kW_solar)^2 + Q_load^2)
  const netActiveKw = Math.max(0, pLoadKw - safeSystemKw * 0.72); // daytime operating point ~72% inverter output
  const denom = Math.sqrt(netActiveKw * netActiveKw + qLoadKvar * qLoadKvar);
  const postSolarPf = denom > 0 ? Number((netActiveKw / denom).toFixed(2)) : 0;

  // Required Capacitor Bank to reach target PF = 0.95 (if current or post-solar PF < 0.92)
  const targetPf = 0.95;
  const phi2 = Math.acos(targetPf);
  const hasPfPenaltyRisk = safePf < 0.92;
  const postSolarPfRisk = postSolarPf < 0.92;
  const requiredCapBankKvar =
    hasPfPenaltyRisk || (postSolarPfRisk && sector === 'industrial')
      ? Math.max(5, Math.round(pLoadKw * Math.max(0, Math.tan(phi1) - Math.tan(phi2))))
      : 0;

  const estimatedCapBankCostMinJod = requiredCapBankKvar * 25;
  const estimatedCapBankCostMaxJod = requiredCapBankKvar * 40;

  // Monthly reactive penalty estimate (15–25 fils / kVARh assuming ~220 operating hrs/month above threshold)
  const excessKvar = requiredCapBankKvar;
  const monthlyPenaltyMin = Math.round(excessKvar * 220 * 0.015);
  const monthlyPenaltyMax = Math.round(excessKvar * 220 * 0.025);
  const estimatedMonthlyPenaltyRangeAr =
    excessKvar > 0 ? `${monthlyPenaltyMin}–${monthlyPenaltyMax} د.أ/شهر` : '0 د.أ';

  const requiresHarmonicsStudy =
    hasVfdOrInductionLoads || inductiveLoadBand === 'high' || safeSystemKw >= 100;

  const estimatedThdPct =
    inductiveLoadBand === 'high' ? 6.8 : hasVfdOrInductionLoads ? 4.9 : 2.8;

  const pfStatusAr = hasPfPenaltyRisk
    ? `تحذير حرج: معامل القدرة الحالي (${safePf.toFixed(2)}) أقل من الحد الأدنى المطلوب (0.92)`
    : postSolarPfRisk
      ? `تنبيه: بعد تشغيل الطاقة الشمسية قد ينخفض معامل القدرة إلى ${postSolarPf.toFixed(2)} (< 0.92)`
      : `معامل القدرة مقبول مبدئياً (الحالي ${safePf.toFixed(2)} · المتوقع نهاراً ${postSolarPf.toFixed(2)})`;

  const pfRecommendationAr = hasPfPenaltyRisk
    ? `يجب تركيب/ترقية بنك مكثفات أوتوماتيكي (Automatic Capacitor Bank) بسعة تقديرية ~${requiredCapBankKvar} kVAR (التكلفة: ${estimatedCapBankCostMinJod.toLocaleString()}–${estimatedCapBankCostMaxJod.toLocaleString()} د.أ @ 25–40 د.أ/kVAR) لتجنب غرامات 15–25 فلس/kVARh (تقديرياً ${estimatedMonthlyPenaltyRangeAr}).`
    : postSolarPfRisk
      ? `لأن العواكس الشمسية تنتج قدرة فعالة (kW) فقط دون kVAR، فإن انخفاض سحب kW يخفض PF على العداد. يُوصى بمعايرة أو إضافة بنك مكثفات أوتوماتيكي (~${requiredCapBankKvar} kVAR).`
      : `استمر في مراقبة لوحة المكثفات بعد التشغيل لضمان بقاء PF ≥ 0.92 في ساعات الذروة الشمسية.`;

  const harmonicsNoteAr = requiresHarmonicsStudy
    ? `المعيار الدولي: THD < 5% (IEEE 519)؛ اشترط عواكس بـ THD < 3% ومطابقة لمعيار IEC 61000-3-12 (16A–75A). عند وجود VFDs أو أفران حثية يُوصى بمرشحات توافقية (Harmonic Filters) لحماية PLC والمكثفات.`
    : `تأكد في عقد التوريد أن العواكس تحقق THD < 3% ومطابقة لمعيار IEC 61000-3-12 لحماية الأجهزة الإلكترونية الحساسة.`;

  const inductiveRiskAlertAr =
    inductiveLoadBand === 'high'
      ? 'نسبة الأحمال الحثية (> 60%) مرتفعة جداً: يُوصى بعواكس عالية التحمل للأحمال الحثية وتركيب مرشحات توافقية (Harmonic Filters) لحماية المعدات.'
      : null;

  return {
    powerFactor: safePf,
    postSolarPf,
    postSolarPfRisk,
    hasPfPenaltyRisk,
    requiredCapBankKvar,
    estimatedCapBankCostMinJod,
    estimatedCapBankCostMaxJod,
    estimatedMonthlyPenaltyRangeAr,
    pfStatusAr,
    pfRecommendationAr,
    requiresHarmonicsStudy,
    harmonicsNoteAr,
    estimatedThdPct,
    inductiveRiskAlertAr,
  };
}

/* -------------------------------------------------------------------------- */
/* 5. Structural Integrity & Wind Pressure (0.613 × V² N/m²)                  */
/* -------------------------------------------------------------------------- */

export interface RoofAndWindAnalysis {
  roofType: EnterpriseRoofTypeId;
  roofLabelAr: string;
  mountingSystemAr: string;
  estimatedDeadLoadKgM2: number;
  structuralWarningAr: string;
  governorateWindKmh: number;
  windSpeedMs: number;
  windPressureNM2: number;
  isHighWindZone: boolean;
  windAlertAr: string;
  estimatedStructureCostSurchargePct: number;
  capacityByAreaKwp: number;
}

export function analyzeRoofAndWind(
  roofType: EnterpriseRoofTypeId,
  systemSizeKwp: number,
  availableAreaM2: number,
  governorateWindKmh: number,
  governorateNameAr: string,
  sector: 'commercial' | 'industrial' = 'commercial'
): RoofAndWindAnalysis {
  const safeWindKmh = Number.isFinite(governorateWindKmh) ? governorateWindKmh : 120;
  const windSpeedMs = Number((safeWindKmh / 3.6).toFixed(1));
  // Jordan Building Code: Wind Pressure = 0.613 × V² (N/m²)
  const windPressureNM2 = Math.round(0.613 * windSpeedMs * windSpeedMs);
  const isHighWindZone = safeWindKmh >= 130;
  const safeArea = Math.max(20, Number.isFinite(availableAreaM2) ? availableAreaM2 : 100);
  const densityFactor = roofType === 'open_land' ? 8.0 : roofType === 'parking_canopy' ? 6.5 : 6.2;
  const capacityByAreaKwp = Number((safeArea / densityFactor).toFixed(1));

  let mountingSystemAr = '';
  let estimatedDeadLoadKgM2 = 18;
  let structuralWarningAr = '';

  switch (roofType) {
    case 'sandwich_panel':
      mountingSystemAr =
        'مشابك غير مخترقة (Non-Penetrating Clamps) + ألمنيوم 6005-T5 + براغي ستانلس SS304';
      estimatedDeadLoadKgM2 = 16;
      structuralWarningAr =
        'الحد الأقصى للحمل الإضافي: 15–20 كجم/م² (شامل الألواح والهيكل والرياح). ممنوع ثقب الساندوتش بانل إلا فوق سطح خرساني (Double Roof) لتفادي تسرب المياه ورفع تكاليف التبريد 15–25%.';
      break;
    case 'flat_concrete':
      mountingSystemAr =
        'نظام الوزن الذاتي (Ballasted: 20–30 كجم/نقطة) + حديد مجلفن HDG ≥ 85 ميكرون وميل 25–35°';
      estimatedDeadLoadKgM2 = isHighWindZone ? 25 : 20;
      structuralWarningAr =
        'الحمل الإضافي تقريباً 15–25 كجم/م². يلزم فحص إنشائي إذا كان عمر المبنى > 20 سنة أو وُجدت شروخ ظاهرة، وعزل أي نقاط تثبيت بالبولي يوريثان.';
      break;
    case 'tile_roof':
      mountingSystemAr = 'خطافات قرميد ستانلس ستيل SS304 مع قضبان ألمنيوم 6005-T5';
      estimatedDeadLoadKgM2 = 18;
      structuralWarningAr =
        'تحقق من سلامة الجسور الخشبية أو الحديدية أسفل القرميد واستبدل أي بلاطات متشققة قبل التركيب لمنع التسريب.';
      break;
    case 'metal_sheet':
      mountingSystemAr = 'مرابط تثبيت للصاج المعدني / شينكو مع حشوات عازلة EPDM وبراغي SS304';
      estimatedDeadLoadKgM2 = 15;
      structuralWarningAr =
        'افحص سماكة الصاج والمدادات المعدنية (Purlins) وقدرة التحمل للحمل الميت والرياح مع ضمان التهوية أسفل الألواح.';
      break;
    case 'parking_canopy':
      mountingSystemAr = 'هياكل فولاذية مجلفنة مرتفعة (HDG ≥ 85µm Elevated Carport)';
      estimatedDeadLoadKgM2 = 42;
      structuralWarningAr =
        'يتطلب قواعد خرسانية وتصميماً إنشائياً للأعمدة والمجازات وفق الكود الأردني ومراعاة ارتفاع مرور الشاحنات.';
      break;
    case 'open_land':
    default:
      mountingSystemAr = 'تثبيت أرضي بأوتاد أو قواعد خرسانية (Ground-Mount Fixed Tilt)';
      estimatedDeadLoadKgM2 = 0;
      structuralWarningAr =
        'يتطلب فحص تربة (Geotechnical Pull-Out Test) وتسييج الموقع وتوفير صرف أمطار ومسارات تنظيف.';
      break;
  }

  const estimatedStructureCostSurchargePct = isHighWindZone
    ? sector === 'industrial'
      ? 18
      : 15
    : 0;

  const windAlertAr = isHighWindZone
    ? `منطقة رياح عالية في ${governorateNameAr} (${safeWindKmh} كم/س = ${windSpeedMs} م/ث → ضغط رياح ~${windPressureNM2} نيوتن/م²). يُوصى بهياكل بسمك 3 ملم بدلاً من 2.5 ملم ودعامات قطرية كل 3–4 أعمدة (تكلفة إضافية: ${sector === 'industrial' ? '15–20%' : '10–15%'}).`
    : `سرعة الرياح في ${governorateNameAr} ضمن المعدل الاعتيادي (${safeWindKmh} كم/س = ${windSpeedMs} م/ث → ضغط رياح ~${windPressureNM2} نيوتن/م²).`;

  void systemSizeKwp;

  return {
    roofType,
    roofLabelAr: getRoofTypeMeta(roofType).labelAr,
    mountingSystemAr,
    estimatedDeadLoadKgM2,
    structuralWarningAr,
    governorateWindKmh: safeWindKmh,
    windSpeedMs,
    windPressureNM2,
    isHighWindZone,
    windAlertAr,
    estimatedStructureCostSurchargePct,
    capacityByAreaKwp,
  };
}

/* -------------------------------------------------------------------------- */
/* 6. EMRC Regulations (Net Billing 55 fils, Wheeling, >500kW & >1MW)         */
/* -------------------------------------------------------------------------- */

export interface EmrcComplianceAnalysis {
  requiresAdvancedGridStudies: boolean;
  requiresSpecialEmrcApproval: boolean;
  estimatedStudiesCostRangeAr: string;
  estimatedStudiesCostAvgJod: number;
  advancedStudiesHeadlineAr: string;
  advancedStudiesDetailAr: string;
  wheelingEligibleNoteAr: string;
  netBillingExportNoteAr: string;
  estimatedPermittingFeesJod: number;
}

export function analyzeEmrcCompliance(
  systemSizeKwp: number,
  hasMultiBranchWheeling: boolean,
  utilityId: string,
  sector: 'commercial' | 'industrial' = 'commercial'
): EmrcComplianceAnalysis {
  const requiresAdvancedGridStudies = systemSizeKwp > 500;
  const requiresSpecialEmrcApproval = systemSizeKwp > 1000;

  let estimatedStudiesCostRangeAr = '0 د.أ (مخطط SLD قياسي)';
  let estimatedStudiesCostAvgJod = 0;
  if (requiresAdvancedGridStudies) {
    estimatedStudiesCostRangeAr = '2,000–4,000 د.أ';
    estimatedStudiesCostAvgJod = 3000;
  } else if (sector === 'commercial' && systemSizeKwp > 50) {
    estimatedStudiesCostRangeAr = '500–1,500 د.أ';
    estimatedStudiesCostAvgJod = 1000;
  }

  const estimatedPermittingFeesJod =
    sector === 'industrial' ? (systemSizeKwp > 500 ? 2500 : 1500) : 0;

  return {
    requiresAdvancedGridStudies,
    requiresSpecialEmrcApproval,
    estimatedStudiesCostRangeAr,
    estimatedStudiesCostAvgJod,
    advancedStudiesHeadlineAr: requiresSpecialEmrcApproval
      ? 'مشروع > 1 MW — يتطلب موافقة خاصة من هيئة الطاقة (EMRC) ودراسات شبكة متقدمة'
      : requiresAdvancedGridStudies
        ? 'مشروع > 500 kW — دراسات شبكة متقدمة إلزامية (Load Flow / Short Circuit / Voltage Stability)'
        : 'مشروع ضمن نطاق التوزيع المتوسط / المنخفض (≤ 500 kW)',
    advancedStudiesDetailAr: requiresAdvancedGridStudies
      ? `يلزم إعداد: (1) دراسة انسياب أحمال Load Flow (800–1,500 د.أ)، (2) دراسة دوائر القصر Short Circuit (600–1,200 د.أ)، (3) دراسة استقرار الجهد Voltage Stability ±5% (500–1,000 د.أ) مختومة من استشاري نقابي.`
      : `تُطلب موافقة الربط الفنية من ${utilityId}، ودراسة أثر الحمل للمحول الرئيسي، ومخطط أحادي الخط (SLD) مختوم من مهندس مسجل في نقابة المهندسين الأردنيين.`,
    wheelingEligibleNoteAr: hasMultiBranchWheeling
      ? 'نظام الترحيل (Wheeling): تركيب المحطة في موقع واحد وترحيل الإنتاج لباقي الفروع تحت نفس السجل التجاري برسوم نقل 15–25 فلس/ك.و.س (مثلاً: تعرفة 130 − 20 رسوم = 110 فلس توفير فعلي مقابل 55 فلس بالتصدير التقليدي). يتطلب موافقة EMRC وعدّادات AMR.'
      : 'إذا كانت المنشأة تمتلك أكثر من فرع أو مستودع تحت نفس السجل التجاري، يمكن دراسة الترحيل (Wheeling) لتعظيم التوفير إلى ~110 فلس/ك.و.س بدلاً من 55 فلس.',
    netBillingExportNoteAr:
      'صافي الفوترة (2026): تصدير التجاري/الصناعي = 55 فلس/ك.و.س (المنزلي 45 فلس). الرصيد الموجب يُرحّل للشهر التالي ولا يُصرف نقداً إلا عند إغلاق الحساب أو نقل الملكية.',
    estimatedPermittingFeesJod,
  };
}

/* -------------------------------------------------------------------------- */
/* 7. Financial Sensitivity, Spider Data & Cashflow Projections               */
/* -------------------------------------------------------------------------- */

export interface SensitivityScenarioMetrics {
  id: 'optimistic' | 'baseline' | 'pessimistic' | 'tariff_plus_5';
  labelAr: string;
  assumptionAr: string;
  npvJod: number;
  irrPct: number | null;
  year1NetSavingsJod: number;
  paybackYears: number | null;
}

export interface SpiderDatum {
  variableAr: string;
  impactScore: number; // 0-100 normalized for RadarChart
  npvJod: number;
}

export interface EnterpriseSensitivityResult {
  discountRatePct: number;
  capexJod: number;
  optimistic: SensitivityScenarioMetrics;
  baseline: SensitivityScenarioMetrics;
  pessimistic: SensitivityScenarioMetrics;
  tariffPlus5: SensitivityScenarioMetrics;
  scenarios: SensitivityScenarioMetrics[];
  spiderData: SpiderDatum[];
  irrGradeAr: string;
  adjustedCashFlowPreview: Array<{
    year: number;
    netSavingsJod: number;
    cumulativeNetJod: number;
    discountedCashFlowJod: number;
  }>;
  fullCashFlowSeries: Array<{
    year: number;
    netSavingsJod: number;
    cumulativeNetJod: number;
    discountedNetCumulativeJod: number;
  }>;
}

function evalNpvExact(capex: number, inflows: number[], discountRate: number): number {
  let npv = -capex;
  for (let i = 0; i < inflows.length; i++) {
    npv += inflows[i] / Math.pow(1 + discountRate, i + 1);
  }
  return npv;
}

function evalNpv(capex: number, inflows: number[], discountRate: number): number {
  return Math.round(evalNpvExact(capex, inflows, discountRate));
}

function evalIrr(capex: number, inflows: number[]): number | null {
  if (capex <= 0 || inflows.length === 0) return null;
  const total = inflows.reduce((s, v) => s + v, 0);
  if (total <= 0) return null;

  let low = -0.5;
  let high = 1.5;
  let fLow = evalNpvExact(capex, inflows, low);
  const fHigh = evalNpvExact(capex, inflows, high);
  if (fLow * fHigh > 0) return null;

  for (let iter = 0; iter < 60; iter++) {
    const mid = (low + high) / 2;
    const fMid = evalNpvExact(capex, inflows, mid);
    if (Math.abs(fMid) < 1e-2) return Number((mid * 100).toFixed(1));
    if (fLow * fMid <= 0) {
      high = mid;
    } else {
      low = mid;
      fLow = fMid;
    }
  }
  return Number((((low + high) / 2) * 100).toFixed(1));
}

function evalPayback(capex: number, inflows: number[]): number | null {
  let cum = 0;
  for (let i = 0; i < inflows.length; i++) {
    const prev = cum;
    cum += inflows[i];
    if (cum >= capex && inflows[i] > 0) {
      const frac = Math.max(0, Math.min(1, (capex - prev) / inflows[i]));
      return Number((i + frac).toFixed(1));
    }
  }
  return null;
}

/**
 * Computes exact enterprise NPV / IRR at B2B discount rates (8%–12%) matching Excel formulas:
 *  - Optimistic:   tariff +3%/yr, dust/yield -5%
 *  - Baseline:     tariff +2%/yr, dust/yield -10%
 *  - Pessimistic:  tariff  0%/yr, dust/yield -15%
 *  - Tariff +5%:   tariff +5%/yr, dust/yield -5%
 */
export function computeEnterpriseSensitivity(
  cashFlow25Years: YearlyCashFlowPoint[],
  initialCapexJod: number,
  discountRatePct: number,
  extraAnnualDemandSavingJod = 0,
  baselineTariffEscalationPct = 2,
  extraAnnualFixedCostJod = 0
): EnterpriseSensitivityResult {
  const safeCapex = Math.max(1, Number.isFinite(initialCapexJod) ? initialCapexJod : 1);
  const safeDiscountPct = Math.max(4, Math.min(18, Number.isFinite(discountRatePct) ? discountRatePct : 9));
  const r = safeDiscountPct / 100;
  const baseEsc = baselineTariffEscalationPct / 100;

  const optInflows: number[] = [];
  const baseInflows: number[] = [];
  const pessInflows: number[] = [];
  const tariff5Inflows: number[] = [];
  const omPlus50Inflows: number[] = [];
  const delay6mInflows: number[] = [];

  for (const row of cashFlow25Years) {
    const costs = (row.omCostJod ?? 0) + (row.replacementCostJod ?? 0) + extraAnnualFixedCostJod;
    const grossEnergySavings = row.annualSavingsJod + (row.omCostJod ?? 0) + (row.replacementCostJod ?? 0);
    const demandSavingYear =
      extraAnnualDemandSavingJod * Math.pow(1 + baseEsc, Math.max(0, row.year - 1));
    const totalGrossBase = grossEnergySavings + demandSavingYear;
    const t = Math.max(0, row.year - 1);

    const optGross = totalGrossBase * Math.pow(1.03 / (1 + baseEsc), t) * 0.95;
    const baseGross = totalGrossBase * 0.90;
    const pessGross = totalGrossBase * Math.pow(1.0 / (1 + baseEsc), t) * 0.85;
    const t5Gross = totalGrossBase * Math.pow(1.05 / (1 + baseEsc), t) * 0.95;

    optInflows.push(Math.round(optGross - costs));
    baseInflows.push(Math.round(baseGross - costs));
    pessInflows.push(Math.round(pessGross - costs));
    tariff5Inflows.push(Math.round(t5Gross - costs));
    omPlus50Inflows.push(Math.round(baseGross - costs * 1.5));
    delay6mInflows.push(Math.round((baseGross - costs) * (row.year === 1 ? 0.5 : 1)));
  }

  const optimistic: SensitivityScenarioMetrics = {
    id: 'optimistic',
    labelAr: 'السيناريو المتفائل',
    assumptionAr: 'ارتفاع تعرفة +3%/سنة · غبار -5% (تنظيف كل شهرين)',
    npvJod: evalNpv(safeCapex, optInflows, r),
    irrPct: evalIrr(safeCapex, optInflows),
    year1NetSavingsJod: optInflows[0] ?? 0,
    paybackYears: evalPayback(safeCapex, optInflows),
  };

  const baseline: SensitivityScenarioMetrics = {
    id: 'baseline',
    labelAr: 'السيناريو الأساسي',
    assumptionAr: 'ارتفاع تعرفة +2%/سنة · غبار -10% (تنظيف كل 3 أشهر)',
    npvJod: evalNpv(safeCapex, baseInflows, r),
    irrPct: evalIrr(safeCapex, baseInflows),
    year1NetSavingsJod: baseInflows[0] ?? 0,
    paybackYears: evalPayback(safeCapex, baseInflows),
  };

  const pessimistic: SensitivityScenarioMetrics = {
    id: 'pessimistic',
    labelAr: 'السيناريو المتشائم',
    assumptionAr: 'تعرفة ثابتة 0%/سنة · غبار -15% (تنظيف كل 6 أشهر)',
    npvJod: evalNpv(safeCapex, pessInflows, r),
    irrPct: evalIrr(safeCapex, pessInflows),
    year1NetSavingsJod: pessInflows[0] ?? 0,
    paybackYears: evalPayback(safeCapex, pessInflows),
  };

  const tariffPlus5: SensitivityScenarioMetrics = {
    id: 'tariff_plus_5',
    labelAr: 'ارتفاع تعرفة حاد (+5%/سنة)',
    assumptionAr: 'ارتفاع تعرفة +5%/سنة · غبار -5%',
    npvJod: evalNpv(safeCapex, tariff5Inflows, r),
    irrPct: evalIrr(safeCapex, tariff5Inflows),
    year1NetSavingsJod: tariff5Inflows[0] ?? 0,
    paybackYears: evalPayback(safeCapex, tariff5Inflows),
  };

  const omPlus50Npv = evalNpv(safeCapex, omPlus50Inflows, r);
  const delay6mNpv = evalNpv(safeCapex, delay6mInflows, r);

  const rawSpider = [
    { variableAr: 'متفائل (+3%)', npvJod: optimistic.npvJod },
    { variableAr: 'أساسي (+2%)', npvJod: baseline.npvJod },
    { variableAr: 'تعرفة +5%', npvJod: tariffPlus5.npvJod },
    { variableAr: 'تأخير 6 أشهر', npvJod: delay6mNpv },
    { variableAr: 'صيانة +50%', npvJod: omPlus50Npv },
    { variableAr: 'متشائم (-15%)', npvJod: pessimistic.npvJod },
  ];
  const maxSpider = Math.max(1, ...rawSpider.map((d) => Math.max(0, d.npvJod)));
  const spiderData: SpiderDatum[] = rawSpider.map((d) => ({
    ...d,
    impactScore: Math.max(10, Math.round((Math.max(0, d.npvJod) / maxSpider) * 100)),
  }));

  let cum = -safeCapex;
  let discCum = -safeCapex;
  const milestoneYears = new Set([1, 3, 5, 10, 15, 20, 25]);
  const adjustedCashFlowPreview: EnterpriseSensitivityResult['adjustedCashFlowPreview'] = [];
  const fullCashFlowSeries: EnterpriseSensitivityResult['fullCashFlowSeries'] = [];

  for (let i = 0; i < baseInflows.length; i++) {
    const year = i + 1;
    const cf = baseInflows[i];
    const discCf = Math.round(cf / Math.pow(1 + r, year));
    cum += cf;
    discCum += discCf;
    fullCashFlowSeries.push({
      year,
      netSavingsJod: cf,
      cumulativeNetJod: Math.round(cum),
      discountedNetCumulativeJod: Math.round(discCum),
    });
    if (milestoneYears.has(year)) {
      adjustedCashFlowPreview.push({
        year,
        netSavingsJod: cf,
        cumulativeNetJod: Math.round(cum),
        discountedCashFlowJod: discCf,
      });
    }
  }

  const baseIrr = baseline.irrPct ?? 0;
  const irrGradeAr =
    baseIrr > 15
      ? 'استثمار ممتاز (IRR > 15% — يُنصح بالتنفيذ)'
      : baseIrr >= 10
        ? 'استثمار جيد (IRR 10–15%)'
        : 'استثمار ضعيف (IRR < 10% — يُعاد التفاوض أو المراجعة)';

  return {
    discountRatePct: safeDiscountPct,
    capexJod: Math.round(safeCapex),
    optimistic,
    baseline,
    pessimistic,
    tariffPlus5,
    scenarios: [optimistic, baseline, pessimistic, tariffPlus5],
    spiderData,
    irrGradeAr,
    adjustedCashFlowPreview,
    fullCashFlowSeries,
  };
}

/* -------------------------------------------------------------------------- */
/* 8. Client-Side Hourly CSV Consumption Parser                               */
/* -------------------------------------------------------------------------- */

export interface CsvParseResult {
  ok: true;
  summary: HourlyCsvSummary;
}

export interface CsvParseError {
  ok: false;
  errorAr: string;
}

export function parseHourlyConsumptionCsv(
  rawText: string,
  fileName: string
): CsvParseResult | CsvParseError {
  const lines = rawText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 3) {
    return {
      ok: false,
      errorAr:
        'الملف قصير جداً. يرجى رفع ملف CSV يحتوي على 3 صفوف استهلاك على الأقل (مثلاً: الساعة، kWh).',
    };
  }

  const delimiter = lines[0].includes(';') ? ';' : lines[0].includes('\t') ? '\t' : ',';
  const splitRow = (line: string) =>
    line.split(delimiter).map((cell) => cell.replace(/^"|"$/g, '').trim());

  const firstCells = splitRow(lines[0]);
  const hasHeader = firstCells.some((c) => /[a-zA-Z\u0600-\u06FF]/.test(c));
  const dataLines = hasHeader ? lines.slice(1) : lines;

  let valueColIdx = -1;
  let hourColIdx = -1;

  if (hasHeader) {
    firstCells.forEach((cell, idx) => {
      const lower = cell.toLowerCase();
      if (
        valueColIdx === -1 &&
        (lower.includes('kwh') ||
          lower.includes('kw') ||
          lower.includes('load') ||
          lower.includes('cons') ||
          lower.includes('استهلاك') ||
          lower.includes('حمل'))
      ) {
        valueColIdx = idx;
      }
      if (
        hourColIdx === -1 &&
        (lower.includes('hour') ||
          lower.includes('time') ||
          lower.includes('date') ||
          lower.includes('ساع') ||
          lower.includes('وقت') ||
          lower.includes('تاريخ'))
      ) {
        hourColIdx = idx;
      }
    });
  }

  const values: number[] = [];
  let daytimeSum = 0;
  let totalWithHour = 0;

  for (const line of dataLines) {
    const cells = splitRow(line);
    if (cells.length === 0) continue;

    let rawVal = '';
    if (valueColIdx >= 0 && valueColIdx < cells.length) {
      rawVal = cells[valueColIdx];
    } else {
      for (let i = cells.length - 1; i >= 0; i--) {
        const cleaned = cells[i].replace(/,/g, '');
        if (/^-?\d+(\.\d+)?$/.test(cleaned)) {
          rawVal = cleaned;
          break;
        }
      }
    }

    const num = Number(rawVal.replace(/,/g, ''));
    if (!Number.isFinite(num) || num < 0) continue;
    values.push(num);

    if (hourColIdx >= 0 && hourColIdx < cells.length) {
      const timeStr = cells[hourColIdx];
      const match = timeStr.match(/(?:^|\s|T)(\d{1,2})(?::\d{2}|$)/);
      if (match) {
        const hr = Number(match[1]);
        if (hr >= 0 && hr <= 23) {
          totalWithHour += num;
          if (hr >= 8 && hr <= 17) daytimeSum += num;
        }
      }
    }
  }

  if (values.length < 3) {
    return {
      ok: false,
      errorAr:
        'لم يتم العثور على قيم رقمية صالحة للاستهلاك داخل الملف. تأكد أن الأعمدة مفصولة بفاصلة وتحتوي على أرقام kWh.',
    };
  }

  const sum = values.reduce((s, v) => s + v, 0);
  const peakKw = Math.max(...values);

  let estimatedMonthlyKwh = sum;
  if (values.length <= 48) {
    estimatedMonthlyKwh = (sum / values.length) * 720;
  } else if (values.length > 2000) {
    estimatedMonthlyKwh = (sum / values.length) * 730;
  } else if (values.length < 600) {
    estimatedMonthlyKwh = (sum / values.length) * 720;
  }

  const daytimeSharePct =
    totalWithHour > 0 ? Math.round((daytimeSum / totalWithHour) * 100) : null;

  return {
    ok: true,
    summary: {
      fileName: fileName.slice(0, 60),
      rowCount: values.length,
      estimatedMonthlyKwh: Math.round(Math.max(100, estimatedMonthlyKwh)),
      peakKw: Number(peakKw.toFixed(1)),
      daytimeSharePct,
      importedAtIso: new Date().toISOString(),
    },
  };
}

/* -------------------------------------------------------------------------- */
/* 9. Commercial Sector Deep-Dive (EII, Cooling, Roof/BIPV, Lease, VAT 0%/16%)*/
/* -------------------------------------------------------------------------- */

export interface CommercialDeepDiveResult {
  eiiKwhPerM2Month: number;
  eiiBenchmarkLabelAr: string;
  eiiBenchmarkRangeAr: string;
  eiiStatus: 'low' | 'normal' | 'high';
  eiiAlertAr: string | null;
  roofInsufficientForDemand: boolean;
  coolingAlignmentStatus: 'ideal' | 'good' | 'moderate';
  coolingAlignmentMessageAr: string;
  sharedRoofCarportRecommended: boolean;
  carportSurchargePct: number;
  carportRecommendationAr: string | null;
  bipvFacadeRecommendationAr: string | null;
  leaseRiskTriggered: boolean;
  leaseRiskMessageAr: string | null;
  vatSplit: {
    exemptSharePct: number;
    taxableSharePct: number;
    exemptAmountJod: number;
    taxableBaseJod: number;
    estimatedVat16Jod: number;
    noteAr: string;
  };
}

export function analyzeCommercialDeepDive(params: {
  activityType: CommercialActivityId;
  monthlyKwh: number;
  buildingAreaM2: number;
  availableRoofAreaM2: number;
  systemSizeKwp: number;
  capacityByAreaKwp: number;
  coolingShareBand: CoolingShareBandId;
  roofOwnership: RoofOwnershipId;
  hasGlassFacade: boolean;
  buildingOwnership: BuildingOwnershipId;
  remainingLeaseYears: number;
  paybackYears: number | null;
  estimatedCapexJod: number;
  commercialMountingPref: CommercialMountingPrefId;
}): CommercialDeepDiveResult {
  const safeBuildingArea = Math.max(15, Number.isFinite(params.buildingAreaM2) ? params.buildingAreaM2 : 200);
  const eiiKwhPerM2Month = Number((params.monthlyKwh / safeBuildingArea).toFixed(1));

  // Jordan commercial EII benchmarks
  const isRestaurant = params.activityType === 'restaurant_cafe';
  const isHotelOrHospital =
    params.activityType === 'hotel' || params.activityType === 'clinic_hospital';
  const lowBench = isRestaurant ? 50 : isHotelOrHospital ? 30 : 20;
  const highBench = isRestaurant ? 80 : isHotelOrHospital ? 60 : 40;
  const eiiBenchmarkLabelAr = isRestaurant
    ? 'معيار المطاعم والمقاهي في الأردن'
    : isHotelOrHospital
      ? 'معيار الفنادق والمستشفيات في الأردن'
      : 'معيار المحال والمكاتب في الأردن';
  const eiiBenchmarkRangeAr = `${lowBench}–${highBench} kWh/m²/شهر`;

  const eiiStatus: 'low' | 'normal' | 'high' =
    eiiKwhPerM2Month > highBench ? 'high' : eiiKwhPerM2Month < lowBench ? 'low' : 'normal';

  const roofInsufficientForDemand = params.capacityByAreaKwp < params.systemSizeKwp * 0.85;
  const eiiAlertAr =
    eiiStatus === 'high' && roofInsufficientForDemand
      ? 'مساحة السطح غير كافية لتغطية كامل استهلاكك. نوصي بنظام هجين صغير لتغطية الأحمال الأساسية فقط، أو التركيز على كفاءة الطاقة أولاً.'
      : roofInsufficientForDemand
        ? `مساحة السطح (${params.availableRoofAreaM2} م²) تستوعب نحو ${params.capacityByAreaKwp} kWp فقط مقابل احتياج ${params.systemSizeKwp.toFixed(1)} kWp؛ نوصي بمظلات مواقف أو ترحيل (Wheeling).`
        : eiiStatus === 'high'
          ? `مؤشر كثافة الطاقة مرتفع (${eiiKwhPerM2Month} kWh/m²/شهر). يُنصح بمراجعة كفاءة التكييف والإضاءة LED قبل أو بالتوازي مع تركيب المنظومة.`
          : null;

  // Cooling peak alignment (Jordan cooling peak 12 PM – 4 PM matches PV peak)
  const coolingAlignmentStatus: 'ideal' | 'good' | 'moderate' =
    params.coolingShareBand === 'gt_60'
      ? 'ideal'
      : params.coolingShareBand === 'b_30_60'
        ? 'good'
        : 'moderate';
  const coolingAlignmentMessageAr =
    params.coolingShareBand === 'gt_60'
      ? 'مشروعك مثالي للطاقة الشمسية! نظام On-Grid سيوفر لك أعلى عائد لأنك تستهلك الطاقة لحظة إنتاجها (12 ظهراً – 4 عصراً) دون الحاجة لبطاريات باهظة.'
      : params.coolingShareBand === 'b_30_60'
        ? 'توافق جيد مع ذروة التبريد النهارية. نظام On-Grid مع تحسين تشغيل التكييف وقت الظهيرة يرفع الاستهلاك الذاتي ويختصر الاسترداد.'
        : 'حصة التكييف النهاري محدودة (<30%). يُنصح بالتحقق من ساعات الإضاءة والتبريد التجاري أو دراسة نظام هجين جزئي للأحمال المسائية.';

  const sharedRoofCarportRecommended =
    params.roofOwnership === 'shared' || params.commercialMountingPref === 'carport';
  const carportSurchargePct = sharedRoofCarportRecommended ? 18 : 0; // midpoint of 15–20%
  const carportRecommendationAr = sharedRoofCarportRecommended
    ? 'البديل الأنسب للسطح المشترك: نظام المظلات الشمسية (Solar Carports / Canopies) فوق مواقف السيارات — حماية للمركبات من الحر + توليد كهرباء + دون الحاجة لموافقة الجيران. التكلفة أعلى بنسبة 15–20% من النظام السطحي لكن الجدوى أفضل في المولات والمجمعات.'
    : null;

  const bipvFacadeRecommendationAr =
    params.hasGlassFacade || params.commercialMountingPref === 'bipv_facade'
      ? 'خيار الواجهات الزجاجية الجنوبية (مناسب للمباني المكتبية الحديثة): ألواح BIPV أو شبه شفافة — كفاءتها أقل (10–12%) لكنها توفر عزلاً حرارياً وتقلل حمل التبريد بنسبة ~15%.'
      : null;

  const effectivePayback = params.paybackYears ?? 4.5;
  const leaseRiskTriggered =
    params.buildingOwnership === 'leased' && effectivePayback > params.remainingLeaseYears;
  const leaseRiskMessageAr = leaseRiskTriggered
    ? `خطر استثماري: فترة الاسترداد التقديرية (${effectivePayback.toFixed(1)} سنة) أطول من مدة الإيجار المتبقية (${params.remainingLeaseYears} سنة). لن تسترد تكلفتك قبل نهاية العقد؛ نوصي بعقد PPA حيث يتحمل المطور التكلفة.`
    : null;

  // Jordan Sales Tax split: Panels & Inverters = 0%, Structure & Cables = 16%
  const exemptSharePct = 65;
  const taxableSharePct = 35;
  const exemptAmountJod = Math.round(params.estimatedCapexJod * (exemptSharePct / 100));
  const taxableTotal = params.estimatedCapexJod - exemptAmountJod;
  const taxableBaseJod = Math.round(taxableTotal / 1.16);
  const estimatedVat16Jod = Math.max(0, taxableTotal - taxableBaseJod);

  return {
    eiiKwhPerM2Month,
    eiiBenchmarkLabelAr,
    eiiBenchmarkRangeAr,
    eiiStatus,
    eiiAlertAr,
    roofInsufficientForDemand,
    coolingAlignmentStatus,
    coolingAlignmentMessageAr,
    sharedRoofCarportRecommended,
    carportSurchargePct,
    carportRecommendationAr,
    bipvFacadeRecommendationAr,
    leaseRiskTriggered,
    leaseRiskMessageAr,
    vatSplit: {
      exemptSharePct,
      taxableSharePct,
      exemptAmountJod,
      taxableBaseJod,
      estimatedVat16Jod,
      noteAr:
        'الألواح الشمسية والعاكسات معفاة من ضريبة المبيعات في الأردن (صفر٪)، ولكن الهيكل والكوابل تخضع للضريبة (16٪). تم احتساب ذلك في التقدير.',
    },
  };
}

/* -------------------------------------------------------------------------- */
/* 10. Industrial Sector Deep-Dive (LF, Base Load, RPF, AHF, Soiling, MV)     */
/* -------------------------------------------------------------------------- */

export interface IndustrialDeepDiveResult {
  avgLoadKw: number;
  loadFactor: number;
  loadFactorGrade: 'high' | 'medium' | 'low';
  loadFactorNoteAr: string;
  minNighttimeBaseLoadKw: number;
  baseLoadBatteryNoteAr: string;
  minDaytimeLoadKw: number;
  maxNoExportKw: number;
  reversePowerFlowRisk: boolean;
  reversePowerFlowMessageAr: string;
  gridThdPct: number;
  requiresActiveHarmonicFilter: boolean;
  ahfCostJod: number;
  ahfMessageAr: string | null;
  soilingLossPct: number;
  harshCleaningOpexJodPerYr: number;
  harshEnvNoteAr: string | null;
  requiresMvInfrastructure: boolean;
  mvInfrastructureCostJod: number;
  mvInfrastructureNoteAr: string | null;
  soilBearingNoteAr: string | null;
  civilDefenseOhsNoteAr: string;
}

export function analyzeIndustrialDeepDive(params: {
  monthlyKwh: number;
  peakDemandKw: number;
  systemSizeKwp: number;
  inverterAcKw: number;
  minDaytimeLoadKw: number;
  minNighttimeBaseLoadKw: number;
  hasVfdOrInductionLoads: boolean;
  gridThdPct: number;
  isHarshDustyEnv: boolean;
  roofType: EnterpriseRoofTypeId;
  meterType: IndustrialMeterTypeId;
  hasLithiumBatteries: boolean;
  estimatedDailyHours: number;
}): IndustrialDeepDiveResult {
  const safePeak = Math.max(10, Number.isFinite(params.peakDemandKw) ? params.peakDemandKw : 100);
  // Facility true average load over 730 h/month for Load Factor definition LF = Avg kW / Peak kW
  const avgLoadKw = Number((params.monthlyKwh / 730).toFixed(1));
  const loadFactor = Number(Math.min(0.98, Math.max(0.1, avgLoadKw / safePeak)).toFixed(2));
  const loadFactorGrade: 'high' | 'medium' | 'low' =
    loadFactor >= 0.7 ? 'high' : loadFactor >= 0.5 ? 'medium' : 'low';

  const loadFactorNoteAr =
    loadFactorGrade === 'high'
      ? `معامل حمل ممتاز (LF = ${loadFactor.toFixed(2)} — تشغيل مستقر يشبه مصانع النسيج والأغذية المستمرة). يقلّص الفائض المصدّر ويعظم العائد.`
      : loadFactorGrade === 'medium'
        ? `معامل حمل متوسط (LF = ${loadFactor.toFixed(2)}). يمكن رفع الاستهلاك الذاتي بتوزيع تشغيل الضواغط والمبردات نهاراً.`
        : `تحذير معامل حمل منخفض (LF = ${loadFactor.toFixed(2)} — تشغيل متقطع يشبه ورش الحدادة). قد ينتج النظام فائضاً يُصدَّر بسعر منخفض (55 فلساً)؛ نوصي بترحيل الأحمال (Load Shifting) مثل تشغيل الضواغط والمكابس وقت الظهيرة.`;

  const safeNightBase = Math.max(
    0,
    Number.isFinite(params.minNighttimeBaseLoadKw) ? params.minNighttimeBaseLoadKw : 0
  );
  const baseLoadBatteryNoteAr =
    safeNightBase > 0
      ? `الحد الأدنى للحمل الليلي: ${safeNightBase} kW (≈ ${Math.round(safeNightBase * 10)} kWh لـ 10 ساعات ليلية). يُستخدم هذا الرقم لتحديد حجم بنك البطاريات المفيد فعلياً عند دراسة نظام هجين.`
      : 'لا يوجد حمل ليلي مُسجّل أو لم يُدخل بعد — لا جدوى من إضافة بطاريات تخزين دون حمل ليلي مستمر.';

  // Reverse Power Flow rule: PV AC <= minDaytimeLoadKw × 1.1
  const safeMinDay = Math.max(
    0,
    Number.isFinite(params.minDaytimeLoadKw) ? params.minDaytimeLoadKw : 0
  );
  const maxNoExportKw = Number((safeMinDay * 1.1).toFixed(1));
  const reversePowerFlowRisk = safeMinDay > 0 && params.inverterAcKw > maxNoExportKw;
  const reversePowerFlowMessageAr = reversePowerFlowRisk
    ? `تنبيه تدفق عكسي (Reverse Power Flow): قدرة العواكس (${params.inverterAcKw.toFixed(1)} kW) تتجاوز الحد الآمن بدون تصدير (${maxNoExportKw} kW = 1.1 × أصغر حمل نهاري ${safeMinDay} kW). يجب تركيب مرحل فصل/تحديد تصدير تلقائي (Zero Export Relay) أو نظام إدارة طاقة (EMS) لتجنب غرامات شركة التوزيع.`
    : `قدرة العواكس ضمن حد أصغر حمل نهاري آمن (الحد ≈ ${maxNoExportKw} kW) — يُنصح مع ذلك بضبط Zero Export الاحتياطي في العطل الرسمية وأوقات الغداء.`;

  // Non-linear loads & Active Harmonic Filter (AHF)
  const safeThd = Math.max(0.5, Math.min(25, Number.isFinite(params.gridThdPct) ? params.gridThdPct : 3.5));
  const requiresActiveHarmonicFilter = params.hasVfdOrInductionLoads && safeThd > 5;
  const ahfCostJod = requiresActiveHarmonicFilter
    ? Math.min(5000, Math.max(2500, Math.round(params.inverterAcKw * 20)))
    : 0;
  const ahfMessageAr = requiresActiveHarmonicFilter
    ? `إضافة إلزامية: وجود محركات VFD أو أفران حثية مع تشوه توافقي THD = ${safeThd}% (> 5%) يتطلب عاكسات بـ THD < 3% وتركيب مرشح توافقيات نشط (Active Harmonic Filter - AHF) بتكلفة تقديرية ${ahfCostJod.toLocaleString()} د.أ (أُدرجت بالتقدير المالي).`
    : params.hasVfdOrInductionLoads
      ? `بسبب وجود VFD/أحمال حثية، يجب اشتراط عاكسات بمعدل تشوه توافقي منخفض (THD < 3%) وفحص THD ميدانياً قبل التشغيل.`
      : null;

  // Harsh dusty / oily industrial environment soiling adjustment (8–10% vs 5%)
  const soilingLossPct = params.isHarshDustyEnv ? 9 : 5;
  const harshCleaningOpexJodPerYr = params.isHarshDustyEnv
    ? Math.round(params.systemSizeKwp * 5.5) // incremental weekly/robotic cleaning OPEX
    : 0;
  const harshEnvNoteAr = params.isHarshDustyEnv
    ? `بيئة صناعية قاسية (غبار/أبخرة): تم رفع معامل فقد الاتساخ (Soiling Loss) من 5% إلى ${soilingLossPct}% سنوياً. التوصية الإلزامية: نظام تنظيف آلي (Robotic Cleaning) أو عقود تنظيف أسبوعية (+${harshCleaningOpexJodPerYr.toLocaleString()} د.أ/سنة ضمن OPEX).`
    : null;

  // MV Connection (11kV/33kV) for > 1 MW or MV meter selection
  const requiresMvInfrastructure =
    params.systemSizeKwp > 1000 || params.meterType === '3_phase_mv_11_33kv';
  const mvInfrastructureCostJod = requiresMvInfrastructure
    ? params.systemSizeKwp >= 1500
      ? 30000
      : 22500 // midpoint of 15,000–30,000 JOD
    : 0;
  const mvInfrastructureNoteAr = requiresMvInfrastructure
    ? `ربط على الجهد المتوسط (MV 11kV/33kV): يتطلب خلايا ربط (Switchgear)، محول رفع (Step-up Transformer)، وحماية متقدمة (Distance / Differential Protection). التكلفة التقديرية المضافة: 15,000–30,000 د.أ (أُدرجت بـ ${mvInfrastructureCostJod.toLocaleString()} د.أ).`
    : null;

  const soilBearingNoteAr =
    params.roofType === 'open_land'
      ? 'النظام الأرضي على أعمدة فولاذية مغروزة (Ground Mount): يلزم إجراء اختبار تحمل التربة (Soil Bearing / Pull-Out Test) في المناطق الطينية أو الرملية قبل اعتماد القواعد.'
      : null;

  const civilDefenseOhsNoteAr = params.hasLithiumBatteries
    ? 'المشاريع الصناعية تتطلب موافقة الدفاع المدني على مخاطر الحريق (بما يشمل اشتراطات غرف بطاريات الليثيوم وأنظمة الإطفاء التلقائي)، وشهادة سلامة مهنية للعاملين على الارتفاعات وفق قانون العمل الأردني.'
    : 'المشاريع الصناعية تتطلب موافقة الدفاع المدني على مخاطر الحريق ومسارات الإطفاء وفصل الطوارئ السريع، وشهادة سلامة مهنية للعاملين على الارتفاعات.';

  void params.estimatedDailyHours;

  return {
    avgLoadKw,
    loadFactor,
    loadFactorGrade,
    loadFactorNoteAr,
    minNighttimeBaseLoadKw: safeNightBase,
    baseLoadBatteryNoteAr,
    minDaytimeLoadKw: safeMinDay,
    maxNoExportKw,
    reversePowerFlowRisk,
    reversePowerFlowMessageAr,
    gridThdPct: safeThd,
    requiresActiveHarmonicFilter,
    ahfCostJod,
    ahfMessageAr,
    soilingLossPct,
    harshCleaningOpexJodPerYr,
    harshEnvNoteAr,
    requiresMvInfrastructure,
    mvInfrastructureCostJod,
    mvInfrastructureNoteAr,
    soilBearingNoteAr,
    civilDefenseOhsNoteAr,
  };
}

/* -------------------------------------------------------------------------- */
/* 11. Operational Scenario Simulators ("What-If?" Tab)                       */
/* -------------------------------------------------------------------------- */

export interface CommercialWhatIfResult {
  tariffHikePct: number;
  newAnnualSavingsJod: number;
  extraSavingsJod: number;
  newPaybackYears: number | null;
  branchExpansionExtraSavingsJod: number;
  branchExpansionNoteAr: string;
}

export function simulateCommercialWhatIf(params: {
  annualSavingsJod: number;
  capexJod: number;
  annualGenerationKwh: number;
  selfConsumptionPct: number;
  tariffHikePct: number;
  expandSecondBranchWheeling: boolean;
}): CommercialWhatIfResult {
  const hikeFactor = 1 + params.tariffHikePct / 100;
  const newAnnualSavingsJod = Math.round(params.annualSavingsJod * hikeFactor);
  const extraSavingsJod = newAnnualSavingsJod - Math.round(params.annualSavingsJod);

  // Surplus share currently exported at 55 fils can be wheeled to branch #2 at ~110 fils net (delta ~55 fils)
  const surplusKwh = Math.round(
    params.annualGenerationKwh * Math.max(0, 1 - params.selfConsumptionPct / 100)
  );
  const branchExpansionExtraSavingsJod = params.expandSecondBranchWheeling
    ? Math.round(surplusKwh * 0.055) // net gain per kWh: 110 fils wheeled vs 55 fils export
    : 0;

  const combinedSavings = Math.max(1, newAnnualSavingsJod + branchExpansionExtraSavingsJod);
  const newPaybackYears =
    params.capexJod > 0 ? Number((params.capexJod / combinedSavings).toFixed(1)) : null;

  return {
    tariffHikePct: params.tariffHikePct,
    newAnnualSavingsJod,
    extraSavingsJod,
    newPaybackYears,
    branchExpansionExtraSavingsJod,
    branchExpansionNoteAr: params.expandSecondBranchWheeling
      ? `ترحيل الفائض (${surplusKwh.toLocaleString()} kWh/سنة) إلى الفرع الثاني عبر Wheeling يرفع العائد السنوي بنحو +${branchExpansionExtraSavingsJod.toLocaleString()} د.أ (صافي توفير ~110 فلس مقابل 55 فلس بالتصدير).`
      : 'فعّل خيار فتح فرع ثانٍ لحساب أثر ترحيل الفائض بنظام Wheeling بدلاً من التصدير بـ 55 فلس.',
  };
}

export interface IndustrialWhatIfResult {
  shutdownWeeks: number;
  shutdownExportLossJod: number;
  productionGrowthPct: number;
  expandedSelfConsumptionPct: number;
  expandedAnnualSavingsJod: number;
  expandedExtraSavingsJod: number;
  expandedPaybackYears: number | null;
}

export function simulateIndustrialWhatIf(params: {
  annualGenerationKwh: number;
  selfConsumptionPct: number;
  effectiveAnnualSavingsJod: number;
  epcCapexJod: number;
  shutdownWeeks: number;
  productionGrowthPct: number;
}): IndustrialWhatIfResult {
  const safeWeeks = Math.max(0, Math.min(12, params.shutdownWeeks));
  const monthlySelfConsumedKwh =
    (params.annualGenerationKwh * (params.selfConsumptionPct / 100)) / 12;
  const affectedKwh = monthlySelfConsumedKwh * (safeWeeks / 4.33);
  // During shutdown, self-consumed power (worth ~120 fils) is exported at 55 fils => loss ~65 fils/kWh
  const shutdownExportLossJod = Math.round(affectedKwh * 0.065);

  const safeGrowth = Math.max(0, Math.min(60, params.productionGrowthPct));
  const expandedSelfConsumptionPct = Math.min(
    96,
    Math.round(params.selfConsumptionPct + safeGrowth * 0.45)
  );
  const gainedSelfPct = Math.max(0, expandedSelfConsumptionPct - params.selfConsumptionPct);
  const expandedExtraSavingsJod = Math.round(
    params.annualGenerationKwh * (gainedSelfPct / 100) * 0.065
  );
  const expandedAnnualSavingsJod = params.effectiveAnnualSavingsJod + expandedExtraSavingsJod;
  const expandedPaybackYears =
    params.epcCapexJod > 0 && expandedAnnualSavingsJod > 0
      ? Number((params.epcCapexJod / expandedAnnualSavingsJod).toFixed(1))
      : null;

  return {
    shutdownWeeks: safeWeeks,
    shutdownExportLossJod,
    productionGrowthPct: safeGrowth,
    expandedSelfConsumptionPct,
    expandedAnnualSavingsJod,
    expandedExtraSavingsJod,
    expandedPaybackYears,
  };
}

/* -------------------------------------------------------------------------- */
/* 12. Market Credibility: Tier-1 Brands, Benchmark Case Studies & Legal Terms*/
/* -------------------------------------------------------------------------- */

export interface BrandRecommendation {
  categoryAr: string;
  brandsAr: string;
  noteAr: string;
}

export const TRUSTED_LOCAL_BRANDS_GUIDE: BrandRecommendation[] = [
  {
    categoryAr: 'عاكسات شمسية (Inverters)',
    brandsAr: 'Huawei · Sungrow · SMA · Fronius',
    noteAr: 'متوفرة عبر موزعين معتمدين في عمّان والزرقاء وإربد مع ضمان محلي ودعم فني مباشر وTHD < 3%.',
  },
  {
    categoryAr: 'ألواح شمسية (N-Type TOPCon)',
    brandsAr: 'JinkoSolar · LONGi · JA Solar · Trina Solar',
    noteAr: 'تصنيف BNEF Tier 1 يقيس الملاءة المالية للمصنّع (Bankability) وليس جودة اللوح الفنية؛ يُشترط التحقق من شهادات IEC 61215 / 61730 وضمان الأداء الخطي 25–30 سنة.',
  },
  {
    categoryAr: 'الحماية والربط (Protection & Switchgear)',
    brandsAr: 'ABB · Schneider Electric · Siemens',
    noteAr: 'قواطع ACB/MCCB، مانعات صواعق Type 1+2، وخلايا ربط MV 11kV/33kV مطابقة لمواصفات JEPCO/IDECO/EDCO.',
  },
];

export interface BenchmarkCaseStudy {
  id: string;
  sector: 'commercial' | 'industrial';
  titleAr: string;
  locationAr: string;
  capacityAr: string;
  annualSavingAr: string;
  paybackAr: string;
  highlightAr: string;
}

export const ENTERPRISE_BENCHMARK_CASE_STUDIES: BenchmarkCaseStudy[] = [
  {
    id: 'cs_amman_clinic',
    sector: 'commercial',
    titleAr: 'مجمع عيادات ومختبرات طبية (نموذج مرجعي)',
    locationAr: 'عمّان — عبدون (JEPCO)',
    capacityAr: '45 kWp · سطح خرساني',
    annualSavingAr: '~11,200 د.أ/سنة',
    paybackAr: '3.6 سنوات',
    highlightAr: 'ذروة تكييف وأجهزة طبية نهارية (SCF 76%) خفضت الفاتورة بنسبة ~72%.',
  },
  {
    id: 'cs_amman_mall',
    sector: 'commercial',
    titleAr: 'مركز تسوق ومواقف عملاء (نموذج مرجعي)',
    locationAr: 'إربد — شارع الجامعة (IDECO)',
    capacityAr: '120 kWp · مظلات مواقف',
    annualSavingAr: '~28,400 د.أ/سنة',
    paybackAr: '4.4 سنوات',
    highlightAr: 'تجاوز مشكلة السطح المشترك عبر Carport Canopy مع تظليل المواقف.',
  },
  {
    id: 'cs_sahab_food',
    sector: 'industrial',
    titleAr: 'مصنع مواد غذائية وتبريد (نموذج مرجعي)',
    locationAr: 'سحاب الصناعية (JEPCO)',
    capacityAr: '350 kWp · ساندوتش بانل',
    annualSavingAr: '~68,500 د.أ/سنة',
    paybackAr: '3.9 سنوات',
    highlightAr: 'مشابك غير مخترقة + بنك مكثفات أوتوماتيكي 120 kVAR وخفض تعرفة الطلب.',
  },
  {
    id: 'cs_zarqa_plastic',
    sector: 'industrial',
    titleAr: 'مصنع بلاستيك ومطاط (نموذج مرجعي)',
    locationAr: 'الزرقاء — الضليل (JEPCO)',
    capacityAr: '620 kWp · أرض مفتوحة + MV',
    annualSavingAr: '~112,000 د.أ/سنة',
    paybackAr: '4.2 سنوات',
    highlightAr: 'دراسة Load Flow/Short Circuit + مرشح AHF للتحكم في توافقيات VFDs.',
  },
];

export const JORDAN_CONTRACT_LEGAL_TERMS: Array<{ termAr: string; meaningAr: string }> = [
  {
    termAr: 'ملزمة (Binding)',
    meaningAr: 'يُفرّق بين دراسة الجدوى الاسترشادية غير الملزمة وعرض السعر/العقد النهائي الملزم قانوناً بعد الكشف الميداني.',
  },
  {
    termAr: 'غير قابلة للاسترداد (Non-Refundable)',
    meaningAr: 'توضيح وضع الدفعات المقدمة أو رسوم الدراسات الهندسية وشركات التوزيع في عقود EPC والتوريد.',
  },
  {
    termAr: 'قوة قاهرة (Force Majeure)',
    meaningAr: 'بند ينظم إعفاء الأطراف من غرامات التأخير عند ظروف خارجة عن الإرادة كالأحوال الجوية الاستثنائية أو قيود الاستيراد.',
  },
  {
    termAr: 'فض النزاعات عبر التحكيم (Arbitration)',
    meaningAr: 'آلية حل النزاعات التجارية والهندسية في العقود الكبرى وفق قانون التحكيم الأردني بدلاً من إجراءات التقاضي الطويلة.',
  },
];
