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

export type Governorate =
  | 'amman'
  | 'irbid'
  | 'zarqa'
  | 'aqaba'
  | 'mafraq'
  | 'balqa'
  | 'madaba'
  | 'karak'
  | 'jerash'
  | 'ajloun'
  | 'tafilah'
  | 'maan';
export type BillingScheme = 'net_billing' | 'net_metering';
export type SystemArchitecture = 'on_grid' | 'hybrid';
export type GridLimitStatus =
  | 'single_phase_ok'
  | 'single_phase_borderline'
  | 'three_phase_required';

export interface SolarCalculationInput {
  mode: 'bill' | 'kwh';
  value: number; // JOD if mode === 'bill', kWh if mode === 'kwh'
  psh: number; // Peak Sun Hours for selected Jordanian governorate
  sector: SectorType;
  mounting: MountingType;
  panelWattage?: number; // Default 580W
  effectivePrOverride?: number;
  coverageTargetPct?: number; // 40..100%
  billingScheme?: BillingScheme;
  selfConsumptionRatioPct?: number;
  systemArchitecture?: SystemArchitecture;
  batteryKwh?: number;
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
  billingScheme?: BillingScheme;
  selfConsumptionRatioPct?: number;
  coverageTargetPct?: number;
  systemArchitecture?: SystemArchitecture;
  batteryKwh?: number;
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
  annualCostWithoutSolarJod: number;
  annualCostWithSolarJod: number;
  cumulativeCostWithoutSolarJod: number;
  cumulativeCostWithSolarJod: number;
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

export interface OnGridVsHybridComparison {
  onGridCostAvgJod: number;
  onGridPaybackYears: number;
  onGridAnnualSavingsJod: number;
  onGridSelfSufficiencyPct: number;
  hybridCostAvgJod: number;
  hybridPaybackYears: number;
  hybridAnnualSavingsJod: number;
  hybridBatteryKwh: number;
  hybridSelfSufficiencyPct: number;
  hybridBackupAutonomyHours: number;
  costDeltaJod: number;
  paybackDeltaYears: number;
}

export interface FullSolarFeasibilityResult extends SolarCalculationResult {
  governorate: GovernorateData;
  utility: UtilityCompanyData;
  panelWattage: PanelWattage;
  performanceRatio: number;
  billingScheme: BillingScheme;
  selfConsumptionRatioPct: number;
  coverageTargetPct: number;
  systemArchitecture: SystemArchitecture;
  inverterCapacityKw: number;
  hybridInverterExtraCostJod: number;
  batteryKwh: number;
  batteryUsableKwh: number;
  batteryCostJod: number;
  selfSufficiencyPct: number;
  backupAutonomyHours: number;
  gridLimitStatus: GridLimitStatus;
  threePhaseUpgradeCostJod: number;
  exportTariffJodPerKwh: number;
  selfConsumedKwhPerYear: number;
  exportedKwhPerYear: number;
  gridImportKwhPerYear: number;
  annualExportCreditJod: number;
  onGridComparison: OnGridVsHybridComparison;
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
  roi25YearsPercentage: number;
  year25EfficiencyPct: number;
  totalDegradationImpactJod: number;
  cashFlow25Years: YearlyCashFlowPoint[];
  sensitivityScenarios: SensitivityScenario[];
}

const PERFORMANCE_RATIO = 0.81;
const ANNUAL_DEGRADATION_RATE = 0.005; // 0.5% annual panel degradation
const BASE_TARIFF_ESCALATION = 0.02; // Conservative 2% annual tariff/consumption drift
const DISCOUNT_RATE = 0.06;

// EMRC Jordan Net Billing indicative buyback credit rate (JOD / exported kWh)
export function getExportTariffRateJod(sector: SectorType): number {
  return sector === 'commercial' ? 0.065 : 0.055;
}

// 1. حساب الفاتورة بالدينار الأردني من الاستهلاك (kWh)
export function calculateBillFromKwh(kwh: number, sector: SectorType): number {
  if (kwh <= 0) return sector === 'commercial' ? 5.0 : 2.5;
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
    if (netBill <= 15) {
      return Math.round(netBill / 0.05);
    }
    if (netBill <= 45) {
      return Math.round(300 + (netBill - 15) / 0.1);
    }
    return Math.round(600 + (netBill - 45) / 0.2);
  } else if (sector === 'residential_unsubsidized') {
    if (netBill <= 120) {
      return Math.round(netBill / 0.12);
    }
    return Math.round(1000 + (netBill - 120) / 0.15);
  } else {
    if (netBill <= 240) {
      return Math.round(netBill / 0.12);
    }
    return Math.round(2000 + (netBill - 240) / 0.152);
  }
}

const BATTERY_DOD = 0.9; // عمق التفريغ الآمن لبطاريات LiFePO4 (90%)
const BATTERY_EFFICIENCY = 0.95; // كفاءة الشحن والتفريغ (95%)
const LITHIUM_COST_PER_KWH_JOD = 185; // متوسط سعر بطارية الليثيوم في الأردن (د.أ/ك.و.س)
const HYBRID_INVERTER_EXTRA_1P_JOD = 450; // فرق الإنفيرتر الهجين 1 فاز (<= 6 kW)
const HYBRID_INVERTER_EXTRA_3P_JOD = 750; // فرق الإنفيرتر الهجين 3 فاز (> 6 kW)

export function suggestBatteryCapacity(monthlyKwh: number): number {
  if (monthlyKwh <= 450) return 5;
  if (monthlyKwh <= 850) return 10;
  return 15;
}

export function getRecommendedBatteryKwh(systemSizeKwp: number, monthlyKwh?: number): number {
  if (typeof monthlyKwh === 'number' && monthlyKwh > 0) {
    return suggestBatteryCapacity(monthlyKwh);
  }
  if (systemSizeKwp <= 4.5) return 5;
  if (systemSizeKwp <= 8.5) return 10;
  return 15;
}

export function getStandardInverterSizeKw(systemSizeKwp: number): number {
  const standardInverters = [3.6, 5, 6, 8, 10, 12, 15, 20, 25, 30];
  return (
    standardInverters.find((size) => size >= systemSizeKwp * 0.9) ??
    Math.ceil(systemSizeKwp)
  );
}

export function computeBatteryUsableKwh(batteryNominalKwh: number): number {
  if (batteryNominalKwh <= 0) return 0;
  return Number((batteryNominalKwh * BATTERY_DOD * BATTERY_EFFICIENCY).toFixed(2));
}

export function computeHybridSelfSufficiencyPct(
  monthlyKwh: number,
  batteryUsableKwh: number,
  sector: SectorType
): number {
  const baseDirect = sector === 'commercial' ? 0.5 : 0.35;
  if (batteryUsableKwh <= 0) return Math.round(baseDirect * 100);
  const dailyConsumption = Math.max(1, monthlyKwh / 30);
  const batteryBoost = Math.min(0.55, batteryUsableKwh / dailyConsumption);
  return Math.round(Math.min(0.92, baseDirect + batteryBoost) * 100);
}

export function computeNetBillingAnnualSavings(params: {
  monthlyKwh: number;
  monthlyBillJod: number;
  annualGenerationKwh: number;
  sector: SectorType;
  billingScheme: BillingScheme;
  selfConsumptionRatioPct: number;
}) {
  const {
    monthlyKwh,
    monthlyBillJod,
    annualGenerationKwh,
    sector,
    billingScheme,
    selfConsumptionRatioPct,
  } = params;

  const fixedFeesMonthly = sector === 'commercial' ? 5.0 : 2.5;
  const minAnnualBill = fixedFeesMonthly * 12;
  const annualBillBefore = monthlyBillJod * 12;
  const annualConsumptionKwh = monthlyKwh * 12;
  const exportTariffJodPerKwh = getExportTariffRateJod(sector);

  if (billingScheme === 'net_metering') {
    const netAnnualImportKwh = Math.max(0, annualConsumptionKwh - annualGenerationKwh);
    const residualMonthly =
      netAnnualImportKwh > 0
        ? calculateBillFromKwh(netAnnualImportKwh / 12, sector)
        : fixedFeesMonthly;
    const annualPostSolarBill = Math.max(minAnnualBill, residualMonthly * 12);
    const annualSavingsJod = Math.max(0, Math.round(annualBillBefore - annualPostSolarBill));
    const selfConsumedKwhPerYear = Math.min(annualConsumptionKwh, annualGenerationKwh);
    return {
      annualSavingsJod,
      postSolarMonthlyBillJod: Number((annualPostSolarBill / 12).toFixed(1)),
      selfConsumedKwhPerYear: Math.round(selfConsumedKwhPerYear),
      exportedKwhPerYear: Math.max(0, Math.round(annualGenerationKwh - selfConsumedKwhPerYear)),
      gridImportKwhPerYear: Math.round(netAnnualImportKwh),
      annualExportCreditJod: 0,
      exportTariffJodPerKwh,
    };
  }

  // EMRC Jordan Net Billing calculation
  // Daytime direct self-consumption offsets top brackets first
  const ratio = Math.max(0.15, Math.min(0.95, selfConsumptionRatioPct / 100));
  const selfConsumedKwhPerYear = Math.min(
    annualConsumptionKwh,
    Math.round(annualGenerationKwh * ratio)
  );
  const exportedKwhPerYear = Math.max(0, Math.round(annualGenerationKwh - selfConsumedKwhPerYear));
  const gridImportKwhPerYear = Math.max(0, Math.round(annualConsumptionKwh - selfConsumedKwhPerYear));

  const monthlyImportBill =
    gridImportKwhPerYear > 0
      ? calculateBillFromKwh(gridImportKwhPerYear / 12, sector)
      : fixedFeesMonthly;
  const annualImportBill = monthlyImportBill * 12;

  const annualExportCreditJod = Math.round(exportedKwhPerYear * exportTariffJodPerKwh);
  const annualPostSolarBill = Math.max(minAnnualBill, annualImportBill - annualExportCreditJod);
  const annualSavingsJod = Math.max(0, Math.round(annualBillBefore - annualPostSolarBill));

  return {
    annualSavingsJod,
    postSolarMonthlyBillJod: Number((annualPostSolarBill / 12).toFixed(1)),
    selfConsumedKwhPerYear,
    exportedKwhPerYear,
    gridImportKwhPerYear,
    annualExportCreditJod,
    exportTariffJodPerKwh,
  };
}

// 3. المحرك الهندسي والمالي الأساسي
export function calculateJordanSolarSystem(input: SolarCalculationInput): SolarCalculationResult {
  const performanceRatio = input.effectivePrOverride ?? PERFORMANCE_RATIO;
  const panelWatt = input.panelWattage || 580;
  const coverageRatio = Math.max(0.3, Math.min(1.0, (input.coverageTargetPct ?? 100) / 100));
  const billingScheme: BillingScheme = input.billingScheme ?? 'net_billing';
  const systemArchitecture: SystemArchitecture = input.systemArchitecture ?? 'on_grid';

  const monthlyKwh =
    input.mode === 'bill'
      ? calculateKwhFromBill(input.value, input.sector)
      : Math.round(input.value);

  const monthlyBillJod =
    input.mode === 'bill' ? input.value : calculateBillFromKwh(monthlyKwh, input.sector);

  const targetDailyKwh = (monthlyKwh * coverageRatio) / 30;
  const rawKwp = targetDailyKwh / (input.psh * performanceRatio);
  const systemSizeKwp = Math.max(1.5, Math.ceil(rawKwp * 2) / 2);

  const panelCount = Math.ceil((systemSizeKwp * 1000) / panelWatt);
  const requiredAreaM2 = Math.round(panelCount * (input.mounting === 'elevated' ? 2.3 : 2.6));

  let minRatePerKwp = 420;
  let maxRatePerKwp = 500;
  if (systemSizeKwp <= 5) {
    minRatePerKwp = 480;
    maxRatePerKwp = 580;
  } else if (systemSizeKwp > 12) {
    minRatePerKwp = 370;
    maxRatePerKwp = 440;
  }

  const elevationAdder = input.mounting === 'elevated' ? 75 : 0;
  const batteryKwh =
    systemArchitecture === 'hybrid'
      ? input.batteryKwh ?? getRecommendedBatteryKwh(systemSizeKwp, monthlyKwh)
      : 0;
  const batteryUsableKwh = computeBatteryUsableKwh(batteryKwh);
  const inverterCapacityKw = getStandardInverterSizeKw(systemSizeKwp);
  const hybridInverterDelta =
    systemArchitecture === 'hybrid'
      ? inverterCapacityKw <= 6
        ? HYBRID_INVERTER_EXTRA_1P_JOD
        : HYBRID_INVERTER_EXTRA_3P_JOD
      : 0;
  const batteryCostExact = batteryKwh * LITHIUM_COST_PER_KWH_JOD;
  const batteryMinCost = Math.round(batteryCostExact * 0.92);
  const batteryMaxCost = Math.round(batteryCostExact * 1.08);
  const threePhaseUpgrade = systemSizeKwp > 5 ? 320 : 0;

  const estimatedCostMinJod = Math.round(
    systemSizeKwp * (minRatePerKwp + elevationAdder) + hybridInverterDelta + batteryMinCost + threePhaseUpgrade
  );
  const estimatedCostMaxJod = Math.round(
    systemSizeKwp * (maxRatePerKwp + elevationAdder) + hybridInverterDelta + batteryMaxCost + threePhaseUpgrade
  );
  const estimatedCostAvgJod = Math.round(
    (systemSizeKwp * ((minRatePerKwp + maxRatePerKwp) / 2 + elevationAdder)) +
      hybridInverterDelta +
      batteryCostExact +
      threePhaseUpgrade
  );

  const defaultSelfRatio =
    systemArchitecture === 'hybrid'
      ? computeHybridSelfSufficiencyPct(monthlyKwh, batteryUsableKwh, input.sector)
      : input.sector === 'commercial'
        ? 55
        : 38;
  const selfRatio = input.selfConsumptionRatioPct ?? defaultSelfRatio;

  const annualGenerationKwh = Math.round(systemSizeKwp * input.psh * 360 * performanceRatio);
  const billingCalc = computeNetBillingAnnualSavings({
    monthlyKwh,
    monthlyBillJod,
    annualGenerationKwh,
    sector: input.sector,
    billingScheme,
    selfConsumptionRatioPct: selfRatio,
  });

  const paybackYears =
    billingCalc.annualSavingsJod > 0
      ? Number((estimatedCostAvgJod / billingCalc.annualSavingsJod).toFixed(1))
      : 0;

  const co2SavedTonsPerYear = Number(((annualGenerationKwh * 0.62) / 1000).toFixed(2));

  return {
    monthlyKwh,
    monthlyBillJod,
    systemSizeKwp,
    panelCount,
    requiredAreaM2,
    estimatedCostMinJod,
    estimatedCostMaxJod,
    estimatedCostAvgJod,
    annualSavingsJod: billingCalc.annualSavingsJod,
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
  escalationRate: number,
  isHybrid: boolean,
  batteryCostJod: number,
  baseAnnualBillJod: number = baseAnnualSavingsJod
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
      annualCostWithoutSolarJod: 0,
      annualCostWithSolarJod: initialCostJod,
      cumulativeCostWithoutSolarJod: 0,
      cumulativeCostWithSolarJod: initialCostJod,
    },
  ];

  let cumulativeSavings = 0;
  let cumulativeIdealSavings = 0;
  let cumulativeCostWithoutSolar = 0;
  let cumulativeCostWithSolar = initialCostJod;
  let npv = -initialCostJod;
  const annualInflows: number[] = [];
  let breakEvenYear = 25;
  let foundBreakEven = false;

  const pvCapexOnly = Math.max(0, initialCostJod - batteryCostJod);

  for (let year = 1; year <= 25; year++) {
    const degradationFactor = Math.pow(1 - ANNUAL_DEGRADATION_RATE, year - 1);
    const panelEfficiencyPct = Number((degradationFactor * 100).toFixed(1));
    const tariffFactor = Math.pow(1 + escalationRate, year - 1);
    const maintenanceCost = Math.round(systemSizeKwp * 8);
    const inverterReplacement = year === 12 ? Math.round(pvCapexOnly * 0.12) : 0;
    const batteryRefresh = isHybrid && year === 12 ? Math.round(batteryCostJod * 0.65) : 0;

    const grossSavings = baseAnnualSavingsJod * degradationFactor * tariffFactor;
    const idealGrossSavings = baseAnnualSavingsJod * tariffFactor;

    const annualWithoutSolar = Math.round(baseAnnualBillJod * tariffFactor);
    const annualWithSolar = Math.max(
      0,
      Math.round(
        baseAnnualBillJod * tariffFactor -
          grossSavings +
          maintenanceCost +
          inverterReplacement +
          batteryRefresh
      )
    );
    cumulativeCostWithoutSolar += annualWithoutSolar;
    cumulativeCostWithSolar += annualWithSolar;

    const netYearSavings = Math.max(
      0,
      Math.round(grossSavings - maintenanceCost - inverterReplacement - batteryRefresh)
    );
    const netIdealYearSavings = Math.max(
      0,
      Math.round(idealGrossSavings - maintenanceCost - inverterReplacement - batteryRefresh)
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
      annualCostWithoutSolarJod: annualWithoutSolar,
      annualCostWithSolarJod: annualWithSolar,
      cumulativeCostWithoutSolarJod: cumulativeCostWithoutSolar,
      cumulativeCostWithSolarJod: cumulativeCostWithSolar,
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
  const azDiff = Math.abs((((azimuthDeg - 180) + 540) % 360) - 180);
  const tiltDiff = Math.abs(tiltDeg - optimalTiltDeg);

  const azimuthPenalty = Math.pow(azDiff / 180, 1.35) * 0.28;
  const tiltPenalty = (tiltDiff / 45) * 0.08 * Math.max(0.4, 1 - azDiff / 180);

  return Math.max(0.62, Math.min(1.0, 1 - azimuthPenalty - tiltPenalty));
}

export function calculateSolarFeasibility(input: CalculatorInput): FullSolarFeasibilityResult {
  const governorate =
    JORDAN_GOVERNORATES.find((g) => g.id === input.governorateId) ?? JORDAN_GOVERNORATES[0];
  const utility = JORDAN_UTILITIES[governorate.utilityId];

  const billingScheme: BillingScheme = input.billingScheme ?? 'net_billing';
  const systemArchitecture: SystemArchitecture = input.systemArchitecture ?? 'on_grid';
  const coverageTargetPct = Math.max(40, Math.min(100, input.coverageTargetPct ?? 100));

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

  const baseInputValue = input.inputMode === 'bill' ? input.monthlyBillJod : input.monthlyKwh;
  const provisionalKwh =
    input.inputMode === 'bill'
      ? calculateKwhFromBill(baseInputValue, input.sector)
      : Math.round(baseInputValue);
  const recommendedBattery = suggestBatteryCapacity(provisionalKwh);
  const activeBatteryKwh =
    systemArchitecture === 'hybrid' ? input.batteryKwh ?? recommendedBattery : 0;
  const batteryUsableKwh = computeBatteryUsableKwh(activeBatteryKwh);
  const selfSufficiencyPct =
    systemArchitecture === 'hybrid'
      ? computeHybridSelfSufficiencyPct(provisionalKwh, batteryUsableKwh, input.sector)
      : input.sector === 'commercial'
        ? 50
        : 35;

  const defaultSelfRatio =
    systemArchitecture === 'hybrid'
      ? selfSufficiencyPct
      : input.sector === 'commercial'
        ? 55
        : 38;
  const selfConsumptionRatioPct = Math.max(
    15,
    Math.min(95, input.selfConsumptionRatioPct ?? defaultSelfRatio)
  );

  const core = calculateJordanSolarSystem({
    mode: input.inputMode,
    value: baseInputValue,
    psh: governorate.psh,
    sector: input.sector,
    mounting: input.mountingType,
    panelWattage: input.panelWattage,
    effectivePrOverride: effectivePr,
    coverageTargetPct,
    billingScheme,
    selfConsumptionRatioPct,
    systemArchitecture,
    batteryKwh: activeBatteryKwh,
  });

  const inverterCapacityKw = getStandardInverterSizeKw(core.systemSizeKwp);
  const hybridInverterExtraCostJod =
    systemArchitecture === 'hybrid'
      ? inverterCapacityKw <= 6
        ? HYBRID_INVERTER_EXTRA_1P_JOD
        : HYBRID_INVERTER_EXTRA_3P_JOD
      : 0;
  const batteryKwh = activeBatteryKwh;
  const batteryCostJod =
    systemArchitecture === 'hybrid' ? Math.round(batteryKwh * LITHIUM_COST_PER_KWH_JOD) : 0;
  const backupAutonomyHours =
    systemArchitecture === 'hybrid' ? Number((batteryUsableKwh / 0.6).toFixed(1)) : 0;

  const gridLimitStatus: GridLimitStatus =
    core.systemSizeKwp <= 3.6
      ? 'single_phase_ok'
      : core.systemSizeKwp <= 5.0
        ? 'single_phase_borderline'
        : 'three_phase_required';
  const threePhaseUpgradeCostJod = core.systemSizeKwp > 5.0 ? 320 : 0;

  const monthlyGenerationKwh = Math.round(core.systemSizeKwp * governorate.psh * 30 * effectivePr);
  const annualGenerationKwh = monthlyGenerationKwh * 12;

  const billingCalc = computeNetBillingAnnualSavings({
    monthlyKwh: core.monthlyKwh,
    monthlyBillJod: core.monthlyBillJod,
    annualGenerationKwh,
    sector: input.sector,
    billingScheme,
    selfConsumptionRatioPct,
  });

  const actualPaybackYears =
    billingCalc.annualSavingsJod > 0
      ? Number((core.estimatedCostAvgJod / billingCalc.annualSavingsJod).toFixed(1))
      : core.paybackYears;

  // Compute On-Grid vs. Hybrid comparison snapshot for the results comparison card
  const onGridCompareRatio =
    systemArchitecture === 'on_grid'
      ? selfConsumptionRatioPct
      : input.sector === 'commercial'
        ? 55
        : 38;
  const onGridCore = calculateJordanSolarSystem({
    mode: input.inputMode,
    value: baseInputValue,
    psh: governorate.psh,
    sector: input.sector,
    mounting: input.mountingType,
    panelWattage: input.panelWattage,
    effectivePrOverride: effectivePr,
    coverageTargetPct,
    billingScheme,
    selfConsumptionRatioPct: onGridCompareRatio,
    systemArchitecture: 'on_grid',
  });
  const onGridSavings = computeNetBillingAnnualSavings({
    monthlyKwh: core.monthlyKwh,
    monthlyBillJod: core.monthlyBillJod,
    annualGenerationKwh,
    sector: input.sector,
    billingScheme,
    selfConsumptionRatioPct: onGridCompareRatio,
  });
  const onGridPaybackYears =
    onGridSavings.annualSavingsJod > 0
      ? Number((onGridCore.estimatedCostAvgJod / onGridSavings.annualSavingsJod).toFixed(1))
      : onGridCore.paybackYears;

  const hybridCompareBatteryKwh =
    systemArchitecture === 'hybrid' ? batteryKwh : recommendedBattery;
  const hybridCompareUsableKwh = computeBatteryUsableKwh(hybridCompareBatteryKwh);
  const hybridCompareRatio = computeHybridSelfSufficiencyPct(
    core.monthlyKwh,
    hybridCompareUsableKwh,
    input.sector
  );
  const hybridCore = calculateJordanSolarSystem({
    mode: input.inputMode,
    value: baseInputValue,
    psh: governorate.psh,
    sector: input.sector,
    mounting: input.mountingType,
    panelWattage: input.panelWattage,
    effectivePrOverride: effectivePr,
    coverageTargetPct,
    billingScheme,
    selfConsumptionRatioPct: hybridCompareRatio,
    systemArchitecture: 'hybrid',
    batteryKwh: hybridCompareBatteryKwh,
  });
  const hybridSavings = computeNetBillingAnnualSavings({
    monthlyKwh: core.monthlyKwh,
    monthlyBillJod: core.monthlyBillJod,
    annualGenerationKwh,
    sector: input.sector,
    billingScheme,
    selfConsumptionRatioPct: hybridCompareRatio,
  });
  const hybridPaybackYears =
    hybridSavings.annualSavingsJod > 0
      ? Number((hybridCore.estimatedCostAvgJod / hybridSavings.annualSavingsJod).toFixed(1))
      : hybridCore.paybackYears;

  const onGridComparison: OnGridVsHybridComparison = {
    onGridCostAvgJod: onGridCore.estimatedCostAvgJod,
    onGridPaybackYears,
    onGridAnnualSavingsJod: onGridSavings.annualSavingsJod,
    onGridSelfSufficiencyPct: onGridCompareRatio,
    hybridCostAvgJod: hybridCore.estimatedCostAvgJod,
    hybridPaybackYears,
    hybridAnnualSavingsJod: hybridSavings.annualSavingsJod,
    hybridBatteryKwh: hybridCompareBatteryKwh,
    hybridSelfSufficiencyPct: hybridCompareRatio,
    hybridBackupAutonomyHours: Number((hybridCompareUsableKwh / 0.6).toFixed(1)),
    costDeltaJod: Math.max(0, hybridCore.estimatedCostAvgJod - onGridCore.estimatedCostAvgJod),
    paybackDeltaYears: Number(
      Math.max(0, hybridPaybackYears - onGridPaybackYears).toFixed(1)
    ),
  };

  const monthlySavingsJod = Math.round((billingCalc.annualSavingsJod / 12) * 10) / 10;
  const postSolarMonthlyBillJod = Math.min(core.monthlyBillJod, billingCalc.postSolarMonthlyBillJod);

  const paybackWholeYears = Math.floor(actualPaybackYears);
  let paybackRemainingMonths = Math.round((actualPaybackYears - paybackWholeYears) * 12);
  let adjustedWholeYears = paybackWholeYears;
  if (paybackRemainingMonths === 12) {
    adjustedWholeYears += 1;
    paybackRemainingMonths = 0;
  }

  const annualBillJod = core.monthlyBillJod * 12;

  const baseSimulation = run25YearCashFlow(
    core.estimatedCostAvgJod,
    billingCalc.annualSavingsJod,
    core.systemSizeKwp,
    annualGenerationKwh,
    BASE_TARIFF_ESCALATION,
    systemArchitecture === 'hybrid',
    batteryCostJod,
    annualBillJod
  );

  const scenarioConfigs = [
    { id: 'flat', labelAr: 'ثبات التعرفة الكهربائية (0% سنوياً)', rate: 0 },
    { id: 'base', labelAr: 'السيناريو الأساسي (+2% سنوياً)', rate: 0.02 },
    { id: 'high', labelAr: 'ارتفاع التعرفة أو الاستهلاك (+4.5% سنوياً)', rate: 0.045 },
  ];

  const sensitivityScenarios: SensitivityScenario[] = scenarioConfigs.map((cfg) => {
    const sim = run25YearCashFlow(
      core.estimatedCostAvgJod,
      billingCalc.annualSavingsJod,
      core.systemSizeKwp,
      annualGenerationKwh,
      cfg.rate,
      systemArchitecture === 'hybrid',
      batteryCostJod,
      annualBillJod
    );
    const yr1Net = sim.cashFlow[1]?.annualSavingsJod || billingCalc.annualSavingsJod;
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

  const twentyFiveYearNetProfitJod =
    baseSimulation.totalSavings25YearsJod - core.estimatedCostAvgJod;
  const roi25YearsPercentage =
    core.estimatedCostAvgJod > 0
      ? Math.round((twentyFiveYearNetProfitJod / core.estimatedCostAvgJod) * 100)
      : 0;

  return {
    ...core,
    annualSavingsJod: billingCalc.annualSavingsJod,
    paybackYears: actualPaybackYears,
    governorate,
    utility,
    panelWattage: input.panelWattage,
    performanceRatio: effectivePr,
    billingScheme,
    selfConsumptionRatioPct,
    coverageTargetPct,
    systemArchitecture,
    inverterCapacityKw,
    hybridInverterExtraCostJod,
    batteryKwh,
    batteryUsableKwh,
    batteryCostJod,
    selfSufficiencyPct,
    backupAutonomyHours,
    gridLimitStatus,
    threePhaseUpgradeCostJod,
    exportTariffJodPerKwh: billingCalc.exportTariffJodPerKwh,
    selfConsumedKwhPerYear: billingCalc.selfConsumedKwhPerYear,
    exportedKwhPerYear: billingCalc.exportedKwhPerYear,
    gridImportKwhPerYear: billingCalc.gridImportKwhPerYear,
    annualExportCreditJod: billingCalc.annualExportCreditJod,
    onGridComparison,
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
    twentyFiveYearNetProfitJod,
    roi25YearsPercentage,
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
  monthlyConsumptionKwh: number,
  effectivePr = PERFORMANCE_RATIO
): MonthlyProductionPoint[] {
  return JORDAN_MONTHLY_SEASONALITY.map((m, idx) => {
    const dailyKwh = systemSizeKwp * psh * effectivePr * m.factor;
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
