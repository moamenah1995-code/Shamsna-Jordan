import {
  GovernorateData,
  InputMode,
  JORDAN_GOVERNORATES,
  JORDAN_UTILITIES,
  MountingType,
  PanelWattage,
  SectorType,
  UtilityCompanyData,
} from '../data/jordanSolarData';

export type { MountingType, SectorType };

export interface SolarCalculationInput {
  mode: 'bill' | 'kwh';
  value: number; // JOD if mode === 'bill', kWh if mode === 'kwh'
  psh: number; // Peak Sun Hours for selected Jordanian governorate
  sector: SectorType;
  mounting: MountingType;
  panelWattage?: number; // Default 580W
  effectivePrOverride?: number;
}

export interface SolarCalculationResult {
  monthlyKwh: number;
  monthlyBillJod: number;
  systemSizeKwp: number;
  panelCount: number;
  requiredAreaM2: number;
  estimatedCostMinJod: number;
  estimatedCostMaxJod: number;
  estimatedCostAvgJod: number;
  annualSavingsJod: number;
  paybackYears: number;
  co2SavedTonsPerYear: number;
}

export interface SiteLocationInfo {
  lat: number;
  lng: number;
  addressAr: string;
  source: 'gps' | 'search' | 'map_click';
  buildingAreaM2?: number | null;
  solarApiSunshineHours?: number | null;
}

export interface CalculatorInput {
  inputMode: InputMode;
  monthlyBillJod: number;
  monthlyKwh: number;
  governorateId: string;
  sector: SectorType;
  mountingType: MountingType;
  panelWattage: PanelWattage;
  azimuthDeg?: number;
  tiltDeg?: number;
  shadingLossPct?: number;
  availableRoofAreaM2?: number | null;
  siteLocation?: SiteLocationInfo | null;
}

export interface YearlyCashFlowPoint {
  year: number;
  yearLabel: string;
  panelEfficiencyPct: number;
  annualSavingsJod: number;
  cumulativeSavingsJod: number;
  cumulativeIdealSavingsJod: number;
  systemCostBaselineJod: number;
  netPositionJod: number;
  generationKwh: number;
}

export interface SensitivityScenario {
  id: string;
  labelAr: string;
  tariffEscalationPct: number;
  paybackYears: number;
  npv25YearsJod: number;
  irrPercent: number;
  totalSavings25YearsJod: number;
}

export interface FullSolarFeasibilityResult extends SolarCalculationResult {
  governorate: GovernorateData;
  utility: UtilityCompanyData;
  panelWattage: PanelWattage;
  performanceRatio: number;
  orientationEfficiencyPct: number;
  shadingLossPct: number;
  azimuthDeg: number;
  tiltDeg: number;
  availableRoofAreaM2: number | null;
  roofFitsSystem: boolean | null;
  siteLocation: SiteLocationInfo | null;
  monthlyGenerationKwh: number;
  annualGenerationKwh: number;
  monthlySavingsJod: number;
  postSolarMonthlyBillJod: number;
  paybackWholeYears: number;
  paybackRemainingMonths: number;
  breakEvenYear: number;
  treesEquivalent: number;
  npv25YearsJod: number;
  irrPercent: number;
  twentyFiveYearNetProfitJod: number;
  year25EfficiencyPct: number;
  totalDegradationImpactJod: number;
  cashFlow25Years: YearlyCashFlowPoint[];
  sensitivityScenarios: SensitivityScenario[];
}

const PERFORMANCE_RATIO = 0.81;
const ANNUAL_DEGRADATION_RATE = 0.005; // 0.5% annual panel degradation
const BASE_TARIFF_ESCALATION = 0.02; // Conservative 2% annual tariff/consumption drift
const DISCOUNT_RATE = 0.06;

// 1. حساب الفاتورة بالدينار الأردني من الاستهلاك (kWh)
export function calculateBillFromKwh(kwh: number, sector: SectorType): number {
  if (kwh <= 0) return 0;
  let energyCost = 0;

  if (sector === 'residential_subsidized') {
    if (kwh <= 300) {
      energyCost = kwh * 0.05;
    } else if (kwh <= 600) {
      energyCost = 300 * 0.05 + (kwh - 300) * 0.1;
    } else {
      energyCost = 300 * 0.05 + 300 * 0.1 + (kwh - 600) * 0.2;
    }
  } else if (sector === 'residential_unsubsidized') {
    if (kwh <= 1000) {
      energyCost = kwh * 0.12;
    } else {
      energyCost = 1000 * 0.12 + (kwh - 1000) * 0.15;
    }
  } else {
    // Commercial
    if (kwh <= 2000) {
      energyCost = kwh * 0.12;
    } else {
      energyCost = 2000 * 0.12 + (kwh - 2000) * 0.152;
    }
  }

  // إضافة رسوم ثابتة وفلس الريف/النفايات التقديرية (~2.5 دينار للمنزلي، 5.0 للتجاري)
  const fixedFees = sector === 'commercial' ? 5.0 : 2.5;
  return Number((energyCost + fixedFees).toFixed(2));
}

// 2. حساب الاستهلاك (kWh) عكسياً من قيمة الفاتورة بالدينار الأردني
export function calculateKwhFromBill(billJod: number, sector: SectorType): number {
  const fixedFees = sector === 'commercial' ? 5.0 : 2.5;
  const netBill = Math.max(0, billJod - fixedFees);
  if (netBill <= 0) return 0;

  if (sector === 'residential_subsidized') {
    // شريحة 1: حتى 300 kWh = 15 دينار
    if (netBill <= 15) {
      return Math.round(netBill / 0.05);
    }
    // شريحة 2: حتى 600 kWh = 15 + 30 = 45 دينار
    if (netBill <= 45) {
      return Math.round(300 + (netBill - 15) / 0.1);
    }
    // شريحة 3: أعلى من 45 دينار
    return Math.round(600 + (netBill - 45) / 0.2);
  } else if (sector === 'residential_unsubsidized') {
    // حتى 1000 kWh = 120 دينار
    if (netBill <= 120) {
      return Math.round(netBill / 0.12);
    }
    return Math.round(1000 + (netBill - 120) / 0.15);
  } else {
    // Commercial: حتى 2000 kWh = 240 دينار
    if (netBill <= 240) {
      return Math.round(netBill / 0.12);
    }
    return Math.round(2000 + (netBill - 240) / 0.152);
  }
}

// 3. المحرك الهندسي والمالي الأساسي
export function calculateJordanSolarSystem(input: SolarCalculationInput): SolarCalculationResult {
  const performanceRatio = input.effectivePrOverride ?? PERFORMANCE_RATIO; // معامل الأداء الهندسي في الأردن (0.81 افتراضياً)
  const panelWatt = input.panelWattage || 580; // ألواح حديثة بقدرة 580 واط

  const monthlyKwh =
    input.mode === 'bill'
      ? calculateKwhFromBill(input.value, input.sector)
      : Math.round(input.value);

  const monthlyBillJod =
    input.mode === 'bill' ? input.value : calculateBillFromKwh(monthlyKwh, input.sector);

  const dailyKwh = monthlyKwh / 30;
  const rawKwp = dailyKwh / (input.psh * performanceRatio);
  // تقريب حجم النظام لأقرب 0.5 كيلوواط
  const systemSizeKwp = Math.max(1.5, Math.ceil(rawKwp * 2) / 2);

  const panelCount = Math.ceil((systemSizeKwp * 1000) / panelWatt);
  // كل لوح يحتاج ~2.6 متر مربع شاملة مسافات التباعد والظل (أو أوسع قليلاً للهيكل المرتفع/المظلة)
  const requiredAreaM2 = Math.round(panelCount * (input.mounting === 'elevated' ? 2.3 : 2.6));

  // تسعير السوق الأردني بالدينار لكل كيلوواط (JOD/kWp)
  let minRatePerKwp = 420;
  let maxRatePerKwp = 500;

  if (systemSizeKwp <= 5) {
    minRatePerKwp = 480;
    maxRatePerKwp = 580;
  } else if (systemSizeKwp > 12) {
    minRatePerKwp = 370;
    maxRatePerKwp = 440;
  }

  // إضافة تكلفة الهيكل المرتفع (المظلة) إن وجد
  const elevationAdder = input.mounting === 'elevated' ? 75 : 0;

  const estimatedCostMinJod = Math.round(systemSizeKwp * (minRatePerKwp + elevationAdder));
  const estimatedCostMaxJod = Math.round(systemSizeKwp * (maxRatePerKwp + elevationAdder));
  const estimatedCostAvgJod = Math.round((estimatedCostMinJod + estimatedCostMaxJod) / 2);

  // التوفير السنوي (مع الأخذ بالاعتبار أن الفاتورة بعد التركيب تنخفض للحد الأدنى/الرسوم الثابتة ~3 دينار للمنزلي و6 للتجاري)
  const residualMonthlyBill = input.sector === 'commercial' ? 6 : 3;
  const annualSavingsJod = Math.max(0, Math.round((monthlyBillJod - residualMonthlyBill) * 12));

  const paybackYears =
    annualSavingsJod > 0 ? Number((estimatedCostAvgJod / annualSavingsJod).toFixed(1)) : 0;

  // معامل الانبعاثات لشبكة الكهرباء الأردنية (~0.62 kg CO2 / kWh)
  const co2SavedTonsPerYear = Number(((monthlyKwh * 12 * 0.62) / 1000).toFixed(2));

  return {
    monthlyKwh,
    monthlyBillJod,
    systemSizeKwp,
    panelCount,
    requiredAreaM2,
    estimatedCostMinJod,
    estimatedCostMaxJod,
    estimatedCostAvgJod,
    annualSavingsJod,
    paybackYears,
    co2SavedTonsPerYear,
  };
}

function calculateIrr(initialOutflow: number, annualInflows: number[]): number {
  if (initialOutflow <= 0 || annualInflows.every((v) => v <= 0)) return 0;
  let low = -0.2;
  let high = 1.5;

  for (let iter = 0; iter < 50; iter++) {
    const mid = (low + high) / 2;
    let npv = -initialOutflow;
    for (let i = 0; i < annualInflows.length; i++) {
      npv += annualInflows[i] / Math.pow(1 + mid, i + 1);
    }
    if (npv > 0) {
      low = mid;
    } else {
      high = mid;
    }
  }
  return Math.round(((low + high) / 2) * 1000) / 10;
}

function run25YearCashFlow(
  initialCostJod: number,
  baseAnnualSavingsJod: number,
  systemSizeKwp: number,
  annualGenerationKwh: number,
  escalationRate: number
) {
  const cashFlow: YearlyCashFlowPoint[] = [
    {
      year: 0,
      yearLabel: 'السنة 0',
      panelEfficiencyPct: 100,
      annualSavingsJod: 0,
      cumulativeSavingsJod: 0,
      cumulativeIdealSavingsJod: 0,
      systemCostBaselineJod: initialCostJod,
      netPositionJod: -initialCostJod,
      generationKwh: 0,
    },
  ];

  let cumulativeSavings = 0;
  let cumulativeIdealSavings = 0;
  let npv = -initialCostJod;
  const annualInflows: number[] = [];
  let breakEvenYear = 25;
  let foundBreakEven = false;

  for (let year = 1; year <= 25; year++) {
    // تدهور كفاءة الألواح بنسبة 0.5% سنوياً: 100% في السنة الأولى، 99.5% في الثانية...
    const degradationFactor = Math.pow(1 - ANNUAL_DEGRADATION_RATE, year - 1);
    const panelEfficiencyPct = Number((degradationFactor * 100).toFixed(1));
    const tariffFactor = Math.pow(1 + escalationRate, year - 1);
    const maintenanceCost = Math.round(systemSizeKwp * 8); // تنظيف وصيانة وقائية سنوية
    const inverterReplacement = year === 12 ? Math.round(initialCostJod * 0.12) : 0;

    const grossSavings = baseAnnualSavingsJod * degradationFactor * tariffFactor;
    const idealGrossSavings = baseAnnualSavingsJod * tariffFactor;

    const netYearSavings = Math.max(0, Math.round(grossSavings - maintenanceCost - inverterReplacement));
    const netIdealYearSavings = Math.max(
      0,
      Math.round(idealGrossSavings - maintenanceCost - inverterReplacement)
    );

    cumulativeSavings += netYearSavings;
    cumulativeIdealSavings += netIdealYearSavings;
    annualInflows.push(netYearSavings);
    npv += netYearSavings / Math.pow(1 + DISCOUNT_RATE, year);

    if (!foundBreakEven && cumulativeSavings >= initialCostJod) {
      breakEvenYear = year;
      foundBreakEven = true;
    }

    cashFlow.push({
      year,
      yearLabel: `سنة ${year}`,
      panelEfficiencyPct,
      annualSavingsJod: netYearSavings,
      cumulativeSavingsJod: cumulativeSavings,
      cumulativeIdealSavingsJod: cumulativeIdealSavings,
      systemCostBaselineJod: initialCostJod,
      netPositionJod: cumulativeSavings - initialCostJod,
      generationKwh: Math.round(annualGenerationKwh * degradationFactor),
    });
  }

  return {
    cashFlow,
    npv25YearsJod: Math.round(npv),
    irrPercent: calculateIrr(initialCostJod, annualInflows),
    breakEvenYear,
    totalSavings25YearsJod: cumulativeSavings,
    year25EfficiencyPct: cashFlow[cashFlow.length - 1]?.panelEfficiencyPct ?? 88.7,
    totalDegradationImpactJod: Math.max(0, cumulativeIdealSavings - cumulativeSavings),
  };
}

export function estimateOrientationEfficiency(
  azimuthDeg: number,
  tiltDeg: number,
  optimalTiltDeg: number
): number {
  // Deviation from True South (180°) in Jordan (Northern Hemisphere)
  const azDiff = Math.abs((((azimuthDeg - 180) + 540) % 360) - 180);
  const tiltDiff = Math.abs(tiltDeg - optimalTiltDeg);

  // Empirical PV incidence loss model for Jordan (~31N latitude)
  const azimuthPenalty = Math.pow(azDiff / 180, 1.35) * 0.28;
  const tiltPenalty = (tiltDiff / 45) * 0.08 * Math.max(0.4, 1 - azDiff / 180);

  return Math.max(0.62, Math.min(1.0, 1 - azimuthPenalty - tiltPenalty));
}

export function calculateSolarFeasibility(input: CalculatorInput): FullSolarFeasibilityResult {
  const governorate =
    JORDAN_GOVERNORATES.find((g) => g.id === input.governorateId) ?? JORDAN_GOVERNORATES[0];
  const utility = JORDAN_UTILITIES[governorate.utilityId];

  const azimuthDeg = input.azimuthDeg ?? 180;
  const tiltDeg = input.tiltDeg ?? governorate.optimalTiltDeg;
  const shadingLossPct = Math.max(0, Math.min(40, input.shadingLossPct ?? 0));
  const orientationFactor = estimateOrientationEfficiency(
    azimuthDeg,
    tiltDeg,
    governorate.optimalTiltDeg
  );
  const effectivePr = Number(
    (PERFORMANCE_RATIO * orientationFactor * (1 - shadingLossPct / 100)).toFixed(3)
  );

  const core = calculateJordanSolarSystem({
    mode: input.inputMode,
    value: input.inputMode === 'bill' ? input.monthlyBillJod : input.monthlyKwh,
    psh: governorate.psh,
    sector: input.sector,
    mounting: input.mountingType,
    panelWattage: input.panelWattage,
    effectivePrOverride: effectivePr,
  });

  const monthlyGenerationKwh = Math.round(core.systemSizeKwp * governorate.psh * 30 * effectivePr);
  const annualGenerationKwh = monthlyGenerationKwh * 12;

  const residualMonthlyBill = input.sector === 'commercial' ? 6 : 3;
  const monthlySavingsJod = Math.round((core.annualSavingsJod / 12) * 10) / 10;
  const postSolarMonthlyBillJod = Math.min(core.monthlyBillJod, residualMonthlyBill);

  const paybackWholeYears = Math.floor(core.paybackYears);
  let paybackRemainingMonths = Math.round((core.paybackYears - paybackWholeYears) * 12);
  let adjustedWholeYears = paybackWholeYears;
  if (paybackRemainingMonths === 12) {
    adjustedWholeYears += 1;
    paybackRemainingMonths = 0;
  }

  const baseSimulation = run25YearCashFlow(
    core.estimatedCostAvgJod,
    core.annualSavingsJod,
    core.systemSizeKwp,
    annualGenerationKwh,
    BASE_TARIFF_ESCALATION
  );

  // Sensitivity scenarios for Paid Report preview
  const scenarioConfigs = [
    { id: 'flat', labelAr: 'ثبات التعرفة الكهربائية (0% سنوياً)', rate: 0 },
    { id: 'base', labelAr: 'السيناريو الأساسي (+2% سنوياً)', rate: 0.02 },
    { id: 'high', labelAr: 'ارتفاع التعرفة أو الاستهلاك (+4.5% سنوياً)', rate: 0.045 },
  ];

  const sensitivityScenarios: SensitivityScenario[] = scenarioConfigs.map((cfg) => {
    const sim = run25YearCashFlow(
      core.estimatedCostAvgJod,
      core.annualSavingsJod,
      core.systemSizeKwp,
      annualGenerationKwh,
      cfg.rate
    );
    const yr1Net = sim.cashFlow[1]?.annualSavingsJod || core.annualSavingsJod;
    const scenarioPayback =
      yr1Net > 0 ? Number((core.estimatedCostAvgJod / yr1Net).toFixed(1)) : core.paybackYears;

    return {
      id: cfg.id,
      labelAr: cfg.labelAr,
      tariffEscalationPct: Number((cfg.rate * 100).toFixed(1)),
      paybackYears: scenarioPayback,
      npv25YearsJod: sim.npv25YearsJod,
      irrPercent: sim.irrPercent,
      totalSavings25YearsJod: sim.totalSavings25YearsJod,
    };
  });

  const availableRoofAreaM2 =
    input.availableRoofAreaM2 && input.availableRoofAreaM2 > 0
      ? Math.round(input.availableRoofAreaM2)
      : null;

  return {
    ...core,
    governorate,
    utility,
    panelWattage: input.panelWattage,
    performanceRatio: effectivePr,
    orientationEfficiencyPct: Math.round(orientationFactor * 100),
    shadingLossPct,
    azimuthDeg,
    tiltDeg,
    availableRoofAreaM2,
    roofFitsSystem:
      availableRoofAreaM2 !== null ? availableRoofAreaM2 >= core.requiredAreaM2 : null,
    siteLocation: input.siteLocation ?? null,
    monthlyGenerationKwh,
    annualGenerationKwh,
    monthlySavingsJod,
    postSolarMonthlyBillJod,
    paybackWholeYears: adjustedWholeYears,
    paybackRemainingMonths,
    breakEvenYear: baseSimulation.breakEvenYear,
    treesEquivalent: Math.round(core.co2SavedTonsPerYear * 46),
    npv25YearsJod: baseSimulation.npv25YearsJod,
    irrPercent: baseSimulation.irrPercent,
    twentyFiveYearNetProfitJod: baseSimulation.totalSavings25YearsJod - core.estimatedCostAvgJod,
    year25EfficiencyPct: baseSimulation.year25EfficiencyPct,
    totalDegradationImpactJod: baseSimulation.totalDegradationImpactJod,
    cashFlow25Years: baseSimulation.cashFlow,
    sensitivityScenarios,
  };
}

export interface TariffBracketItem {
  labelAr: string;
  rangeAr: string;
  kwhUsed: number;
  rateJodPerKwh: number;
  costJod: number;
}

export interface TariffBreakdownResult {
  brackets: TariffBracketItem[];
  fixedFeesJod: number;
  totalBillJod: number;
  effectiveAvgRateJod: number;
}

export function getTariffBracketBreakdown(
  monthlyKwh: number,
  sector: SectorType
): TariffBreakdownResult {
  const kwh = Math.max(0, Math.round(monthlyKwh));
  const brackets: TariffBracketItem[] = [];
  const fixedFeesJod = sector === 'commercial' ? 5.0 : 2.5;

  if (sector === 'residential_subsidized') {
    const b1 = Math.min(kwh, 300);
    const b2 = Math.min(Math.max(kwh - 300, 0), 300);
    const b3 = Math.max(kwh - 600, 0);

    brackets.push({
      labelAr: 'الشريحة الأولى (المدعومة)',
      rangeAr: '1 – 300 ك.و.س',
      kwhUsed: b1,
      rateJodPerKwh: 0.05,
      costJod: Number((b1 * 0.05).toFixed(2)),
    });
    brackets.push({
      labelAr: 'الشريحة الثانية',
      rangeAr: '301 – 600 ك.و.س',
      kwhUsed: b2,
      rateJodPerKwh: 0.1,
      costJod: Number((b2 * 0.1).toFixed(2)),
    });
    brackets.push({
      labelAr: 'الشريحة الثالثة (المرتفعة)',
      rangeAr: 'أكثر من 600 ك.و.س',
      kwhUsed: b3,
      rateJodPerKwh: 0.2,
      costJod: Number((b3 * 0.2).toFixed(2)),
    });
  } else if (sector === 'residential_unsubsidized') {
    const b1 = Math.min(kwh, 1000);
    const b2 = Math.max(kwh - 1000, 0);

    brackets.push({
      labelAr: 'الشريحة الأولى (غير مدعوم)',
      rangeAr: '1 – 1000 ك.و.س',
      kwhUsed: b1,
      rateJodPerKwh: 0.12,
      costJod: Number((b1 * 0.12).toFixed(2)),
    });
    brackets.push({
      labelAr: 'الشريحة الثانية (المرتفعة)',
      rangeAr: 'أكثر من 1000 ك.و.س',
      kwhUsed: b2,
      rateJodPerKwh: 0.15,
      costJod: Number((b2 * 0.15).toFixed(2)),
    });
  } else {
    const b1 = Math.min(kwh, 2000);
    const b2 = Math.max(kwh - 2000, 0);

    brackets.push({
      labelAr: 'الشريحة التجارية الأولى',
      rangeAr: '1 – 2000 ك.و.س',
      kwhUsed: b1,
      rateJodPerKwh: 0.12,
      costJod: Number((b1 * 0.12).toFixed(2)),
    });
    brackets.push({
      labelAr: 'الشريحة التجارية الثانية',
      rangeAr: 'أكثر من 2000 ك.و.س',
      kwhUsed: b2,
      rateJodPerKwh: 0.152,
      costJod: Number((b2 * 0.152).toFixed(2)),
    });
  }

  const energyTotal = brackets.reduce((sum, item) => sum + item.costJod, 0);
  const totalBillJod = Number((energyTotal + fixedFeesJod).toFixed(2));
  const effectiveAvgRateJod = kwh > 0 ? Number((totalBillJod / kwh).toFixed(3)) : 0;

  return {
    brackets,
    fixedFeesJod,
    totalBillJod,
    effectiveAvgRateJod,
  };
}

export interface MonthlyProductionPoint {
  monthIndex: number;
  monthNameAr: string;
  seasonFactor: number;
  daysInMonth: number;
  estimatedGenerationKwh: number;
  estimatedConsumptionKwh: number;
  netBalanceKwh: number;
}

const JORDAN_MONTHLY_SEASONALITY: Array<{ nameAr: string; days: number; factor: number }> = [
  { nameAr: 'كانون الثاني', days: 31, factor: 0.71 },
  { nameAr: 'شباط', days: 28, factor: 0.82 },
  { nameAr: 'آذار', days: 31, factor: 0.99 },
  { nameAr: 'نيسان', days: 30, factor: 1.11 },
  { nameAr: 'أيار', days: 31, factor: 1.19 },
  { nameAr: 'حزيران', days: 30, factor: 1.24 },
  { nameAr: 'تموز', days: 31, factor: 1.22 },
  { nameAr: 'آب', days: 31, factor: 1.17 },
  { nameAr: 'أيلول', days: 30, factor: 1.07 },
  { nameAr: 'تشرين الأول', days: 31, factor: 0.93 },
  { nameAr: 'تشرين الثاني', days: 30, factor: 0.79 },
  { nameAr: 'كانون الأول', days: 31, factor: 0.69 },
];

export function getMonthlyProductionSimulation(
  systemSizeKwp: number,
  psh: number,
  monthlyConsumptionKwh: number
): MonthlyProductionPoint[] {
  return JORDAN_MONTHLY_SEASONALITY.map((m, idx) => {
    const dailyKwh = systemSizeKwp * psh * PERFORMANCE_RATIO * m.factor;
    const estimatedGenerationKwh = Math.round(dailyKwh * m.days);
    const estimatedConsumptionKwh = Math.round(monthlyConsumptionKwh);
    return {
      monthIndex: idx + 1,
      monthNameAr: m.nameAr,
      seasonFactor: m.factor,
      daysInMonth: m.days,
      estimatedGenerationKwh,
      estimatedConsumptionKwh,
      netBalanceKwh: estimatedGenerationKwh - estimatedConsumptionKwh,
    };
  });
}

export function formatJod(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatNumber(val: number, decimals = 1): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(val);
}
