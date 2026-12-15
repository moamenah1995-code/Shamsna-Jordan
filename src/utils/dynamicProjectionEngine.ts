/**
 * Dynamic 25-Year Financial & Engineering Projection Engine — Shamsna Jordan (engpvjo.com)
 *
 * Replaces simple linear degradation/tariff models with non-linear PV physics:
 *  - Piecewise PV degradation (Year 1 LID 1.5%, Years 2–10 0.4%/yr, Years 11–25 0.6%/yr) + 85% warranty floor
 *  - Regional Climate Stress Factor (CSF) across all 12 Jordanian governorates
 *  - Inverter Sinking Fund (Year 12 replacement at 85% of initial inverter CapEx)
 *  - Hybrid/Off-Grid LiFePO4 Battery SOH via Arrhenius thermal acceleration model
 *  - 3-Scenario DCF projection (Pessimistic / Realistic / Optimistic): NPV, IRR, LCOE, Payback
 *  - Engineering Resilience Score (0–100)
 */

// ---------------------------------------------------------------------------
// 1. Public Interfaces & Types
// ---------------------------------------------------------------------------

export interface SystemInputs {
  /** قدرة النظام بالكيلوواط ذروة (kWp) */
  systemCapacity_kWp: number;
  /** التكلفة الاستثمارية الإجمالية بالدينار الأردني */
  totalCost_JOD: number;
  /** اسم أو معرف المحافظة الأردنية (من ضمن 12 محافظة) */
  governorate: string;
  /** معمارية النظام */
  systemType: 'on-grid' | 'hybrid' | 'off-grid';
  /** تقنية الألواح الشمسية */
  panelType: 'N-Type' | 'PERC' | 'Mono';
  /** تكلفة العاكس الأصلي بالدينار الأردني */
  inverterCost_JOD: number;
  /** سنوات ضمان العاكس */
  inverterWarranty_years: number;
  /** تكلفة البطاريات للأنظمة الهجينة والمستقلة بالدينار */
  batteryCost_JOD?: number;
  /** سعة بنك البطاريات بالكيلوواط ساعة */
  batteryCapacity_kWh?: number;
  /** عمق التفريغ المسموح (نسبة 0–1 أو 0–100، مثلاً 0.9 أو 90) */
  batteryDoD?: number;
  /** حرارة غرفة البطاريات بالدرجة المئوية */
  roomTemperature_C?: number;
  /** التعرفة الكهربائية الأولية بالفلس لكل kWh */
  initialTariff_filsPerKWh: number;
  /** الإنتاج السنوي المتوقع في السنة الأولى (kWh/yr) */
  annualProduction_kWh: number;
  /** معدل الخصم السنوي (0.06 أو 6 لـ 6%) */
  discountRate: number;
  /** تكلفة الصيانة السنوية الثابتة بالدينار */
  maintenanceCost_annual_JOD: number;
  /** تكلفة غسيل الألواح للجلسة الواحدة بالدينار */
  cleaningCost_perSession_JOD: number;
  /** عدد مرات التنظيف السنوية */
  cleaningFrequency: number;
  /** خصائص هندسية اختيارية لاحتساب نقاط المرونة بدقة أكبر */
  structureGrade?: 'HDG' | 'G90' | 'Aluminum';
  hasAfciInverter?: boolean;
  panelWarranty_years?: number;
  /** معامل الإجهاد المناخي المحسوب تلقائياً من إحداثيات الخريطة والحرارة والغبار (اختياري) */
  csfOverride?: number;
  /** نقاط الملاءمة المناخية المعدّلة من قراءة الموقع (0–10، اختياري) */
  climateSuitabilityBonusOverride?: number;
}

export interface YearCashFlowRow {
  year: number;
  production_kWh: number;
  tariff_fils: number;
  savings_JOD: number;
  maintenanceCost_JOD: number;
  capex_JOD: number;
  netCashFlow_JOD: number;
  cumulativeCashFlow_JOD: number;
  paybackReached: boolean;
}

export interface YearlyProjection {
  years: YearCashFlowRow[];
}

export interface ResilienceBreakdown {
  panelType: number;
  structure: number;
  inverter: number;
  maintenance: number;
  climate: number;
  battery: number;
  warranty: number;
}

export interface ScenarioMetricsRange {
  pessimistic: number;
  realistic: number;
  optimistic: number;
}

export interface ProjectionResult {
  scenarios: {
    pessimistic: YearlyProjection;
    realistic: YearlyProjection;
    optimistic: YearlyProjection;
  };
  resilienceScore: number;
  resilienceBreakdown: ResilienceBreakdown;
  paybackPeriodRange: ScenarioMetricsRange;
  irrRange: ScenarioMetricsRange;
  npvRange: ScenarioMetricsRange;
  lcoeRange: ScenarioMetricsRange;
  inverterReplacementYear: number;
  batteryReplacementYear?: number;
}

export type ScenarioId = 'pessimistic' | 'realistic' | 'optimistic';

// ---------------------------------------------------------------------------
// 2. Constants & Regional Lookup Tables
// ---------------------------------------------------------------------------

const INVERTER_REPLACEMENT_YEAR = 12;
const INVERTER_SINKING_COST_RATIO = 0.85;
const PANEL_YEAR25_WARRANTY_FLOOR = 0.85;
const BATTERY_EOL_SOH_THRESHOLD = 0.7;

/** Gas constant (J / mol·K) & LiFePO4 calendar/thermal activation energy */
const UNIVERSAL_GAS_CONSTANT_R = 8.314;
const LIFEPO4_ACTIVATION_ENERGY_J_MOL = 22400;
const REFERENCE_TEMP_KELVIN = 298.15; // 25°C

interface GovernorateClimateConfig {
  region: 'north' | 'central' | 'south';
  csf: number;
  climateSuitabilityBonus: number;
}

const GOVERNORATE_CLIMATE_MAP: Record<string, GovernorateClimateConfig> = {
  // North (CSF = 0.3%)
  irbid: { region: 'north', csf: 0.003, climateSuitabilityBonus: 10 },
  إربد: { region: 'north', csf: 0.003, climateSuitabilityBonus: 10 },
  اربد: { region: 'north', csf: 0.003, climateSuitabilityBonus: 10 },
  jerash: { region: 'north', csf: 0.003, climateSuitabilityBonus: 10 },
  جرش: { region: 'north', csf: 0.003, climateSuitabilityBonus: 10 },
  ajloun: { region: 'north', csf: 0.003, climateSuitabilityBonus: 10 },
  عجلون: { region: 'north', csf: 0.003, climateSuitabilityBonus: 10 },

  // Central (CSF = 0.6%)
  amman: { region: 'central', csf: 0.006, climateSuitabilityBonus: 9 },
  عمان: { region: 'central', csf: 0.006, climateSuitabilityBonus: 9 },
  عمّان: { region: 'central', csf: 0.006, climateSuitabilityBonus: 9 },
  zarqa: { region: 'central', csf: 0.006, climateSuitabilityBonus: 8 },
  الزرقاء: { region: 'central', csf: 0.006, climateSuitabilityBonus: 8 },
  balqa: { region: 'central', csf: 0.006, climateSuitabilityBonus: 9 },
  البلقاء: { region: 'central', csf: 0.006, climateSuitabilityBonus: 9 },
  madaba: { region: 'central', csf: 0.006, climateSuitabilityBonus: 9 },
  مادبا: { region: 'central', csf: 0.006, climateSuitabilityBonus: 9 },
  mafraq: { region: 'central', csf: 0.006, climateSuitabilityBonus: 8 },
  المفرق: { region: 'central', csf: 0.006, climateSuitabilityBonus: 8 },

  // South & Gulf (CSF = 1.0% — elevated heat, dust & coastal salinity)
  karak: { region: 'south', csf: 0.01, climateSuitabilityBonus: 7 },
  الكرك: { region: 'south', csf: 0.01, climateSuitabilityBonus: 7 },
  tafilah: { region: 'south', csf: 0.01, climateSuitabilityBonus: 8 },
  الطفيلة: { region: 'south', csf: 0.01, climateSuitabilityBonus: 8 },
  maan: { region: 'south', csf: 0.01, climateSuitabilityBonus: 7 },
  معان: { region: 'south', csf: 0.01, climateSuitabilityBonus: 7 },
  aqaba: { region: 'south', csf: 0.01, climateSuitabilityBonus: 6 },
  العقبة: { region: 'south', csf: 0.01, climateSuitabilityBonus: 6 },
};

// ---------------------------------------------------------------------------
// 3. Helper Functions
// ---------------------------------------------------------------------------

/** Round currency/metrics strictly to 2 decimal places */
function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Number(value.toFixed(2));
}

/** Normalize rate inputs whether passed as fraction (0.06) or percent (6) */
function normalizeFractionRate(rate: number, maxFraction = 0.5): number {
  const abs = Math.abs(rate);
  const frac = abs > 1 || (abs > maxFraction && abs >= 1) ? rate / 100 : rate;
  return frac;
}

/**
 * Validates all mandatory numerical and categorical inputs before running the projection.
 * Throws descriptive errors for invalid or non-physical inputs.
 */
export function validateSystemInputs(inputs: SystemInputs): void {
  if (!inputs || typeof inputs !== 'object') {
    throw new Error('بيانات النظام غير صالحة: يجب تمرير كائن مدخلات مكتمل (SystemInputs).');
  }

  const requiredPositive: Array<[keyof SystemInputs, string]> = [
    ['systemCapacity_kWp', 'قدرة النظام (kWp)'],
    ['totalCost_JOD', 'التكلفة الاستثمارية الإجمالية'],
    ['initialTariff_filsPerKWh', 'التعرفة الأولية (فلس/kWh)'],
    ['annualProduction_kWh', 'الإنتاج السنوي الأولي (kWh)'],
  ];

  for (const [key, label] of requiredPositive) {
    const val = inputs[key] as number;
    if (typeof val !== 'number' || !Number.isFinite(val) || val <= 0) {
      throw new Error(`قيمة غير صالحة في حقل "${label}": يجب أن تكون رقماً موجباً أكبر من الصفر.`);
    }
  }

  const nonNegativeFields: Array<[keyof SystemInputs, string]> = [
    ['inverterCost_JOD', 'تكلفة العاكس'],
    ['inverterWarranty_years', 'سنوات ضمان العاكس'],
    ['discountRate', 'معدل الخصم'],
    ['maintenanceCost_annual_JOD', 'تكلفة الصيانة السنوية'],
    ['cleaningCost_perSession_JOD', 'تكلفة التنظيف للجلسة'],
    ['cleaningFrequency', 'عدد مرات التنظيف سنوياً'],
  ];

  for (const [key, label] of nonNegativeFields) {
    const val = inputs[key] as number;
    if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) {
      throw new Error(`قيمة غير صالحة في حقل "${label}": لا يمكن أن تكون سالبة أو غير معرفة.`);
    }
  }

  if (!inputs.governorate || typeof inputs.governorate !== 'string' || !inputs.governorate.trim()) {
    throw new Error('يجب تحديد اسم المحافظة الأردنية (governorate).');
  }

  if (!['on-grid', 'hybrid', 'off-grid'].includes(inputs.systemType)) {
    throw new Error(`نوع النظام غير مدعوم: ${String(inputs.systemType)}`);
  }

  if (!['N-Type', 'PERC', 'Mono'].includes(inputs.panelType)) {
    throw new Error(`نوع الألواح غير مدعوم: ${String(inputs.panelType)}`);
  }

  if (inputs.systemType !== 'on-grid') {
    const batCost = inputs.batteryCost_JOD ?? 0;
    const batCap = inputs.batteryCapacity_kWh ?? 0;
    if (batCost < 0 || batCap < 0) {
      throw new Error('تكلفة أو سعة البطاريات في النظام الهجين/المستقل لا يمكن أن تكون سالبة.');
    }
  }
}

/**
 * Resolves the Climate Stress Factor (CSF) and climate suitability rating for any of the 12 Jordan governorates.
 * North (0.3%), Central (0.6%), South (1.0%).
 */
export function getClimateStressProfile(governorate: string): GovernorateClimateConfig {
  const normalized = governorate.trim().toLowerCase();
  if (GOVERNORATE_CLIMATE_MAP[normalized]) {
    return GOVERNORATE_CLIMATE_MAP[normalized];
  }
  for (const [key, cfg] of Object.entries(GOVERNORATE_CLIMATE_MAP)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return cfg;
    }
  }
  // Safe Central Jordan fallback if an unfamiliar spelling is supplied
  return { region: 'central', csf: 0.006, climateSuitabilityBonus: 8 };
}

/**
 * Calculates non-linear cumulative PV module health factor for a given year (1..25):
 *  - Year 1: LID 1.5% loss (scaled slightly by panel type & scenario)
 *  - Years 2–10: 0.4%/yr steady degradation
 *  - Years 11–25: 0.6%/yr accelerated encapsulant/backsheet aging
 *  - Enforces manufacturer warranty floor (85% in Year 25)
 */
export function calculateNonLinearDegradationFactor(
  year: number,
  panelType: SystemInputs['panelType'],
  extraAnnualDegradationRate = 0,
  isOptimistic = false
): number {
  if (year <= 0) return 1;

  // High-grade N-Type TOPCon exhibits lower LID (1.0% vs 1.5%) and slower aging (~0.8x)
  const panelScale = panelType === 'N-Type' ? 0.82 : panelType === 'PERC' ? 1.0 : 1.05;
  const optScale = isOptimistic ? 0.85 : 1.0;

  let cumulativeLoss = 0;

  // Year 1: Light Induced Degradation (LID = 1.5% baseline)
  const lidYear1 = (panelType === 'N-Type' ? 0.01 : 0.015) * optScale + extraAnnualDegradationRate;
  cumulativeLoss += lidYear1;

  if (year >= 2) {
    const yrsPhase1 = Math.min(year, 10) - 1; // Years 2..10 (up to 9 years)
    const ratePhase1 = 0.004 * panelScale * optScale + extraAnnualDegradationRate;
    cumulativeLoss += yrsPhase1 * ratePhase1;
  }

  if (year >= 11) {
    const yrsPhase2 = year - 10; // Years 11..25
    const ratePhase2 = 0.006 * panelScale * optScale + extraAnnualDegradationRate;
    cumulativeLoss += yrsPhase2 * ratePhase2;
  }

  const rawHealth = 1 - cumulativeLoss;

  // Enforce linear-bounded warranty guarantee reaching 85% floor by Year 25 (unless neglected in Pessimistic)
  const warrantyFloor =
    extraAnnualDegradationRate > 0 ? Math.max(0.78, PANEL_YEAR25_WARRANTY_FLOOR - 0.04) : PANEL_YEAR25_WARRANTY_FLOOR;

  return Math.max(warrantyFloor, Math.min(1, rawHealth));
}

/**
 * Estimates LiFePO4 battery State of Health (SOH) trajectory and optimal replacement year (clamped 10–12)
 * using the Arrhenius thermal acceleration model combined with DoD cyclic stress.
 *
 * k_T = exp((E_a / R) * (1/T_ref - 1/T_room))
 */
export function calculateBatteryReplacementYear(
  systemType: SystemInputs['systemType'],
  batteryDoDInput = 0.9,
  roomTempC = 28
): number | undefined {
  if (systemType === 'on-grid') return undefined;

  const safeDoD = batteryDoDInput > 1 ? Math.min(1, batteryDoDInput / 100) : Math.max(0.2, Math.min(1, batteryDoDInput));
  const safeTempC = Math.max(5, Math.min(55, roomTempC));
  const roomKelvin = safeTempC + 273.15;

  // Arrhenius thermal acceleration factor relative to 25°C (298.15 K)
  const arrheniusFactor = Math.exp(
    (LIFEPO4_ACTIVATION_ENERGY_J_MOL / UNIVERSAL_GAS_CONSTANT_R) *
      (1 / REFERENCE_TEMP_KELVIN - 1 / roomKelvin)
  );

  // Annual cyclic + calendar fade (6,000-cycle LiFePO4 to 80% SOH baseline -> 20% fade / 6000 cycles)
  const annualCycles = 365;
  const dodStress = Math.pow(safeDoD / 0.8, 1.15);
  const cycleFadePerYear = (annualCycles / 6000) * 0.2 * dodStress * Math.max(0.8, arrheniusFactor);
  const calendarFadePerYear = 0.01 * arrheniusFactor;
  const totalAnnualSohLoss = cycleFadePerYear + calendarFadePerYear;

  let soh = 1.0;
  let reachedYear = 12;
  for (let y = 1; y <= 15; y++) {
    soh -= totalAnnualSohLoss;
    if (soh <= BATTERY_EOL_SOH_THRESHOLD) {
      reachedYear = y;
      break;
    }
  }

  // Clamp strictly within Jordan Hybrid/Off-Grid replacement planning window [10, 12]
  return Math.max(10, Math.min(12, reachedYear));
}

/**
 * Calculates Internal Rate of Return (IRR %) via robust bisection matching Microsoft Excel =IRR(CF0:CF25).
 */
export function calculateIrrPercent(initialCapex: number, annualNetCashFlows: number[]): number {
  if (initialCapex <= 0 || annualNetCashFlows.length === 0) return 0;

  const evalNpv = (rate: number): number => {
    let npv = -initialCapex;
    for (let t = 0; t < annualNetCashFlows.length; t++) {
      npv += annualNetCashFlows[t] / Math.pow(1 + rate, t + 1);
    }
    return npv;
  };

  let low = -0.3;
  let high = 1.5;
  const fLow = evalNpv(low);
  const fHigh = evalNpv(high);

  if (fLow < 0 && fHigh < 0) return 0;
  if (fLow > 0 && fHigh > 0) return 150;

  for (let iter = 0; iter < 80; iter++) {
    const mid = (low + high) / 2;
    const fMid = evalNpv(mid);
    if (Math.abs(fMid) < 1e-6) {
      return round2(mid * 100);
    }
    if (fMid > 0) low = mid;
    else high = mid;
  }

  return round2(((low + high) / 2) * 100);
}

/**
 * Calculates engineering Resilience Score (0–100) and detailed component breakdown.
 */
export function calculateResilienceScore(
  inputs: SystemInputs,
  climateBonus: number
): { score: number; breakdown: ResilienceBreakdown } {
  const panelTypePts = inputs.panelType === 'N-Type' ? 15 : inputs.panelType === 'PERC' ? 8 : 5;
  const structurePts =
    inputs.structureGrade === 'HDG' ? 10 : inputs.structureGrade === 'G90' ? 6 : inputs.structureGrade === 'Aluminum' ? 9 : 8;
  const inverterPts = inputs.hasAfciInverter !== false && inputs.inverterWarranty_years >= 5 ? 8 : 4;
  const maintenancePts =
    inputs.maintenanceCost_annual_JOD > 0 || inputs.cleaningFrequency >= 4 ? 7 : inputs.cleaningFrequency > 0 ? 4 : 0;
  const climatePts = Math.min(10, Math.max(0, climateBonus));
  const batteryPts =
    inputs.systemType !== 'on-grid' && (inputs.batteryCapacity_kWh ?? 0) > 0 ? 12 : 0;
  const warrantyPts = (inputs.panelWarranty_years ?? 25) >= 30 ? 10 : 6;

  // Baseline structural/electrical compliance = 28 pts; sum of technical differentiators max = 72 -> total max = 100
  const baseCompliance = 28;
  const total = Math.min(
    100,
    baseCompliance +
      panelTypePts +
      structurePts +
      inverterPts +
      maintenancePts +
      climatePts +
      batteryPts +
      warrantyPts
  );

  return {
    score: total,
    breakdown: {
      panelType: panelTypePts,
      structure: structurePts,
      inverter: inverterPts,
      maintenance: maintenancePts,
      climate: climatePts,
      battery: batteryPts,
      warranty: warrantyPts,
    },
  };
}

interface ScenarioConfig {
  id: ScenarioId;
  tariffEscalationRate: number;
  extraAnnualDegradationRate: number;
  dustAdjustmentFactor: number; // e.g., 0.98 = +2% dust loss, 1.015 = preventive cleaning gain
  isOptimistic: boolean;
  cleaningMultiplier: number;
}

/**
 * Projects 25 years of engineering yield and discounted cash flow for a single scenario.
 */
function runSingleScenarioProjection(
  inputs: SystemInputs,
  csf: number,
  discountFraction: number,
  inverterReplacementYear: number,
  batteryReplacementYear: number | undefined,
  cfg: ScenarioConfig
): {
  projection: YearlyProjection;
  npv: number;
  irrPct: number;
  lcoeFils: number;
  paybackYears: number;
} {
  const initialCapex = inputs.totalCost_JOD;
  const annualCleaningBaseline = inputs.cleaningCost_perSession_JOD * inputs.cleaningFrequency;
  const baseOmAnnual = inputs.maintenanceCost_annual_JOD + annualCleaningBaseline * cfg.cleaningMultiplier;

  const years: YearCashFlowRow[] = [];
  const annualNetCashFlows: number[] = [];

  let cumulativeCashFlow = -initialCapex;
  let npv = -initialCapex;
  let pvTotalCostsJod = initialCapex;
  let pvTotalEnergyKwh = 0;
  let paybackYears = 25;
  let paybackSolved = false;

  for (let year = 1; year <= 25; year++) {
    // 1) Non-linear PV degradation + annual Climate Stress Factor (CSF) + Dust/Cleaning Factor
    // Physical rule: CSF (0.3% North / 0.6% Central / 1.0% South) applies directly as an annual yield stress deduction
    // alongside progressive minor climate fatigue (capped to preserve realistic module physics)
    const panelHealthFactor = calculateNonLinearDegradationFactor(
      year,
      inputs.panelType,
      cfg.extraAnnualDegradationRate,
      cfg.isOptimistic
    );
    const climateRetention = Math.max(0.88, (1 - csf) * Math.pow(1 - csf * 0.15, year - 1));
    const production_kWh = round2(
      inputs.annualProduction_kWh * panelHealthFactor * climateRetention * cfg.dustAdjustmentFactor
    );

    // 2) Compounding tariff escalation (fils/kWh)
    const tariff_fils = round2(
      inputs.initialTariff_filsPerKWh * Math.pow(1 + cfg.tariffEscalationRate, year - 1)
    );

    // 3) Annual gross electricity bill savings (JOD)
    const savings_JOD = round2((production_kWh * tariff_fils) / 1000);

    // 4) Annual O&M + cleaning cost with moderate 2% CPI inflation
    const maintenanceCost_JOD = round2(baseOmAnnual * Math.pow(1.02, year - 1));

    // 5) Replacement CapEx Sinking Fund (Inverter @ Year 12 = 85%; Battery @ Year 10–12 if Hybrid/Off-Grid)
    let capex_JOD = 0;
    if (year === inverterReplacementYear) {
      capex_JOD += inputs.inverterCost_JOD * INVERTER_SINKING_COST_RATIO;
    }
    if (batteryReplacementYear && year === batteryReplacementYear && (inputs.batteryCost_JOD ?? 0) > 0) {
      capex_JOD += inputs.batteryCost_JOD ?? 0;
    }
    capex_JOD = round2(capex_JOD);

    // 6) Net & Cumulative Cash Flows + Fractional Payback Tracking
    const netCashFlow_JOD = round2(savings_JOD - maintenanceCost_JOD - capex_JOD);
    const prevCum = cumulativeCashFlow;
    cumulativeCashFlow = round2(cumulativeCashFlow + netCashFlow_JOD);

    if (!paybackSolved && cumulativeCashFlow >= 0 && netCashFlow_JOD > 0) {
      const shortfall = -prevCum;
      const fraction = Math.max(0, Math.min(1, shortfall / netCashFlow_JOD));
      paybackYears = round2(year - 1 + fraction);
      paybackSolved = true;
    }

    // 7) DCF Present Value & Discounted LCOE Accumulators
    const discountFactor = Math.pow(1 + discountFraction, year);
    npv += netCashFlow_JOD / discountFactor;
    pvTotalCostsJod += (maintenanceCost_JOD + capex_JOD) / discountFactor;
    pvTotalEnergyKwh += production_kWh / discountFactor;

    annualNetCashFlows.push(netCashFlow_JOD);
    years.push({
      year,
      production_kWh,
      tariff_fils,
      savings_JOD,
      maintenanceCost_JOD,
      capex_JOD,
      netCashFlow_JOD,
      cumulativeCashFlow_JOD: cumulativeCashFlow,
      paybackReached: cumulativeCashFlow >= 0,
    });
  }

  const lcoeFils = pvTotalEnergyKwh > 0 ? round2((pvTotalCostsJod * 1000) / pvTotalEnergyKwh) : 0;
  const irrPct = calculateIrrPercent(initialCapex, annualNetCashFlows);

  return {
    projection: { years },
    npv: round2(npv),
    irrPct,
    lcoeFils,
    paybackYears,
  };
}

// ---------------------------------------------------------------------------
// 4. Primary Exported Projection Function
// ---------------------------------------------------------------------------

/**
 * Calculates a 25-year non-linear engineering and financial projection across 3 scenarios
 * (Pessimistic, Realistic, Optimistic) tailored for Jordanian solar installations.
 *
 * @param inputs Complete technical and financial parameters of the solar PV system
 * @returns Comprehensive 25-year scenario curves, DCF metrics (NPV, IRR, LCOE, Payback), and Resilience Score
 * @throws Error if any input fails physical or financial sanity validation
 */
export function calculate25YearProjection(inputs: SystemInputs): ProjectionResult {
  validateSystemInputs(inputs);

  const climateProfile = getClimateStressProfile(inputs.governorate);
  const resolvedCsf =
    typeof inputs.csfOverride === 'number' && Number.isFinite(inputs.csfOverride)
      ? Math.max(0.001, Math.min(0.025, inputs.csfOverride))
      : climateProfile.csf;
  const resolvedClimateBonus =
    typeof inputs.climateSuitabilityBonusOverride === 'number' &&
    Number.isFinite(inputs.climateSuitabilityBonusOverride)
      ? Math.max(2, Math.min(10, Math.round(inputs.climateSuitabilityBonusOverride)))
      : climateProfile.climateSuitabilityBonus;

  const discountFraction = Math.max(0.01, Math.min(0.25, normalizeFractionRate(inputs.discountRate || 0.06)));
  const inverterReplacementYear = INVERTER_REPLACEMENT_YEAR;
  const batteryReplacementYear = calculateBatteryReplacementYear(
    inputs.systemType,
    inputs.batteryDoD ?? 0.9,
    inputs.roomTemperature_C ?? 28
  );

  const scenariosCfg: Record<ScenarioId, ScenarioConfig> = {
    pessimistic: {
      id: 'pessimistic',
      tariffEscalationRate: 0.02,
      extraAnnualDegradationRate: 0.004,
      dustAdjustmentFactor: 0.98, // +2% uncleaned dust penalty
      isOptimistic: false,
      cleaningMultiplier: 0.5,
    },
    realistic: {
      id: 'realistic',
      tariffEscalationRate: 0.04,
      extraAnnualDegradationRate: 0,
      dustAdjustmentFactor: 1.0, // baseline 4 cleanings/year
      isOptimistic: false,
      cleaningMultiplier: 1.0,
    },
    optimistic: {
      id: 'optimistic',
      tariffEscalationRate: 0.06,
      extraAnnualDegradationRate: 0,
      dustAdjustmentFactor: 1.015, // preventive maintenance gain
      isOptimistic: true,
      cleaningMultiplier: 1.0,
    },
  };

  const pess = runSingleScenarioProjection(
    inputs,
    resolvedCsf,
    discountFraction,
    inverterReplacementYear,
    batteryReplacementYear,
    scenariosCfg.pessimistic
  );
  const real = runSingleScenarioProjection(
    inputs,
    resolvedCsf,
    discountFraction,
    inverterReplacementYear,
    batteryReplacementYear,
    scenariosCfg.realistic
  );
  const opt = runSingleScenarioProjection(
    inputs,
    resolvedCsf,
    discountFraction,
    inverterReplacementYear,
    batteryReplacementYear,
    scenariosCfg.optimistic
  );

  const resilience = calculateResilienceScore(inputs, resolvedClimateBonus);

  return {
    scenarios: {
      pessimistic: pess.projection,
      realistic: real.projection,
      optimistic: opt.projection,
    },
    resilienceScore: resilience.score,
    resilienceBreakdown: resilience.breakdown,
    paybackPeriodRange: {
      pessimistic: pess.paybackYears,
      realistic: real.paybackYears,
      optimistic: opt.paybackYears,
    },
    irrRange: {
      pessimistic: pess.irrPct,
      realistic: real.irrPct,
      optimistic: opt.irrPct,
    },
    npvRange: {
      pessimistic: pess.npv,
      realistic: real.npv,
      optimistic: opt.npv,
    },
    lcoeRange: {
      pessimistic: pess.lcoeFils,
      realistic: real.lcoeFils,
      optimistic: opt.lcoeFils,
    },
    inverterReplacementYear,
    batteryReplacementYear,
  };
}

// ---------------------------------------------------------------------------
// 5. Realistic Jordan Test Suite
// ---------------------------------------------------------------------------

/**
 * Executes two realistic benchmark scenarios in Jordan (Amman 7 kWp On-Grid & Aqaba 10 kWp Hybrid)
 * and verifies physical and financial monotonicity.
 */
export function runDynamicProjectionTests(): {
  ammanOnGrid: ProjectionResult;
  aqabaHybrid: ProjectionResult;
  allChecksPassed: boolean;
} {
  const ammanInputs: SystemInputs = {
    systemCapacity_kWp: 7,
    totalCost_JOD: 3850,
    governorate: 'عمّان',
    systemType: 'on-grid',
    panelType: 'N-Type',
    inverterCost_JOD: 750,
    inverterWarranty_years: 10,
    initialTariff_filsPerKWh: 120,
    annualProduction_kWh: 12250,
    discountRate: 0.06,
    maintenanceCost_annual_JOD: 80,
    cleaningCost_perSession_JOD: 20,
    cleaningFrequency: 4,
    structureGrade: 'HDG',
    hasAfciInverter: true,
    panelWarranty_years: 30,
  };

  const aqabaInputs: SystemInputs = {
    systemCapacity_kWp: 10,
    totalCost_JOD: 9400,
    governorate: 'العقبة',
    systemType: 'hybrid',
    panelType: 'N-Type',
    inverterCost_JOD: 1850,
    inverterWarranty_years: 5,
    batteryCost_JOD: 3600,
    batteryCapacity_kWh: 20,
    batteryDoD: 0.9,
    roomTemperature_C: 34,
    initialTariff_filsPerKWh: 150,
    annualProduction_kWh: 18500,
    discountRate: 0.06,
    maintenanceCost_annual_JOD: 120,
    cleaningCost_perSession_JOD: 25,
    cleaningFrequency: 6,
    structureGrade: 'HDG',
    hasAfciInverter: true,
    panelWarranty_years: 30,
  };

  const ammanOnGrid = calculate25YearProjection(ammanInputs);
  const aqabaHybrid = calculate25YearProjection(aqabaInputs);

  const checksPass =
    ammanOnGrid.npvRange.optimistic > ammanOnGrid.npvRange.realistic &&
    ammanOnGrid.npvRange.realistic > ammanOnGrid.npvRange.pessimistic &&
    ammanOnGrid.inverterReplacementYear === 12 &&
    ammanOnGrid.batteryReplacementYear === undefined &&
    ammanOnGrid.scenarios.realistic.years[11].capex_JOD === round2(750 * 0.85) &&
    aqabaHybrid.batteryReplacementYear !== undefined &&
    aqabaHybrid.batteryReplacementYear >= 10 &&
    aqabaHybrid.batteryReplacementYear <= 12 &&
    aqabaHybrid.resilienceScore > ammanOnGrid.resilienceScore;

  return {
    ammanOnGrid,
    aqabaHybrid,
    allChecksPassed: checksPass,
  };
}
