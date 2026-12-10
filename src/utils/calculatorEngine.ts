import {
  GovernorateData,
  InputMode,
  JORDAN_GOVERNORATES,
  JORDAN_UTILITIES,
  LOAD_PROFILE_OPTIONS,
  LoadProfileId,
  MountingType,
  PanelWattage,
  ROOF_OBSTACLE_OPTIONS,
  RoofObstacleId,
  RoofStructureType,
  SectorType,
  UtilityCompanyData,
  resolveSiteWinterMinTempC,
} from '../data/jordanSolarData';
import type {
  BatteryBrandSpec,
  InverterBrandSpec,
  PvModuleBrandSpec,
} from '../data/jordanEquipmentCatalog';
import {
  SolarMarketPriceIndex,
  getActiveSolarMarketIndex,
} from '../data/marketPriceIndex';
import type { ShadingSimulationUserState } from './solarShadingSimulation';
import {
  EngineeringAssumptionsResult,
  calculatePlaneOfArrayOrientation,
  computeEngineeringAssumptions,
} from './engineeringAssumptions';

export type { MountingType, RoofObstacleId, RoofStructureType, SectorType };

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
export type SystemArchitecture = 'on_grid' | 'hybrid' | 'off_grid';
export type GridLimitStatus =
  | 'single_phase_ok'
  | 'single_phase_borderline'
  | 'three_phase_required';

export interface SiteWeatherSnapshot {
  temperatureC: number;
  windSpeedKmh: number;
  humidityPct: number;
  cloudCoverPct: number;
  conditionAr: string;
  winterDesignMinTempC: number;
  summerDesignMaxTempC: number;
  source: 'live_open_meteo' | 'governorate_baseline';
}

export interface SolarCalculationInput {
  mode: 'bill' | 'kwh';
  value: number; // JOD if mode === 'bill', kWh if mode === 'kwh'
  psh: number; // Peak Sun Hours for selected Jordanian governorate
  sector: SectorType;
  mounting: MountingType;
  panelWattage?: number; // Default 610W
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
  municipalityAr?: string | null;
  source: 'gps' | 'search' | 'map_click';
  buildingAreaM2?: number | null;
  solarApiSunshineHours?: number | null;
  weather?: SiteWeatherSnapshot | null;
}

export type RoofOrientationMode = 'south' | 'east_west' | 'flat';

export interface CalculatorInput {
  inputMode: InputMode;
  monthlyBillJod: number;
  monthlyKwh: number;
  governorateId: string;
  municipalityAr?: string;
  sector: SectorType;
  mountingType: MountingType;
  roofStructureType?: RoofStructureType;
  roofOrientationMode?: RoofOrientationMode;
  hasPartialShading?: boolean;
  daytimeHeaterOrPump?: boolean;
  waterHeaterType?: 'solar_heater' | 'electric_heater';
  loadProfileId?: LoadProfileId;
  contractualPhase?: '1_phase' | '3_phase';
  obstacles?: RoofObstacleId[];
  panelWattage: PanelWattage;
  billingScheme?: BillingScheme;
  selfConsumptionRatioPct?: number;
  coverageTargetPct?: number;
  systemArchitecture?: SystemArchitecture;
  batteryKwh?: number;
  batteryDodPct?: number; // 80 or 90%
  dcCableLengthM?: number; // PV array to Inverter one-way distance (m)
  acCableLengthM?: number; // Inverter to Main DB one-way distance (m)
  inverterMaxDcLimitOverrideV?: number; // e.g., 600V or 1000V
  inverterBrandId?: string;
  mpptMinVOverride?: number;
  mpptMaxVOverride?: number;
  pvModuleBrandId?: string;
  vocStcOverride?: number; // e.g., 51.8V
  vmpStcOverride?: number; // e.g., 43.4V
  betaVocPctPerCOverride?: number; // e.g., -0.25 (%/°C)
  betaVmpPctPerCOverride?: number; // e.g., -0.34 (%/°C)
  tMinSiteCOverride?: number; // Optional override for minimum winter site temperature (°C)
  panelsPerStringOverride?: number; // Optional manual string sizing override to test String Voltage Limit
  panelTempCoeffPmaxPctPerC?: number; // e.g., -0.40%/°C standard (-0.29%/°C N-Type)
  cellSummerMaxTempC?: number; // e.g., 65°C
  cableLossPct?: number; // 2-3% (default 2.5%)
  inverterLossPct?: number; // 3-5% (default 3.5%)
  dustLossPct?: number; // 5-10% (default 6.0%)
  mismatchLossPct?: number; // 2-3% (default 2.5%)
  azimuthDeg?: number;
  tiltDeg?: number;
  shadingLossPct?: number;
  shadingSimConfig?: ShadingSimulationUserState;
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
  omCostJod?: number;
  replacementCostJod?: number;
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

export interface StringLengthOptionRow {
  panelsPerString: number;
  numberOfStrings: number;
  hasUnevenRemainder: boolean;
  remainderLabelAr: string;
  vocMaxColdV: number;
  safetyMarginV: number;
  safetyMarginPct: number;
  vmpHotV: number;
  vmpStcV: number;
  vocStatus: 'safe' | 'near_limit' | 'exceeded';
  mpptStatus: 'within_window' | 'below_min' | 'above_max';
  isRecommended: boolean;
  isSelected: boolean;
}

export interface DynamicElectricalDesignResult {
  tMinSiteC: number;
  cellSummerMaxTempC: number;
  vocStcPerPanel: number;
  vocColdPerPanel: number;
  vocMaxPerPanelV: number;
  vmpStcPerPanel: number;
  vmpHotPerPanel: number;
  betaVocPctPerC: number;
  betaVmpPctPerC: number;
  inverterMaxDcLimitV: number;
  mpptMinV: number;
  mpptMaxV: number;
  numberOfStrings: number;
  recommendedPanelsPerString: number;
  autoRecommendedPanelsPerString: number;
  minMpptPanelsPerString: number;
  maxSafePanelsPerString: number;
  hasUnevenStringSplit: boolean;
  stringDivisionLabelAr: string;
  unevenStringWarningAr: string | null;
  stringLengthOptions: StringLengthOptionRow[];
  totalStringVocColdV: number;
  stringVocMaxV: number;
  singleSeriesVocColdV: number;
  vocSafetyMarginPct: number;
  isWithinInverterVocLimit: boolean;
  stringVoltageLimitStatus: 'safe' | 'near_limit' | 'exceeded';
  vocColdFormulaBreakdownAr: string;
  vocAlertAr: string | null;
  totalStringVmpStcV: number;
  totalStringVmpHotV: number;
  isWithinMpptWindow: boolean;
  mpptStatus: 'within_window' | 'below_min' | 'above_max';
  mpptAlertAr: string;
  dcCableLengthM: number;
  dcStringCurrentA: number;
  dcCableMm2: 4 | 6 | 10 | 16;
  dcVoltageDropV: number;
  dcVoltageDropPct: number;
  dcLossCompliant: boolean;
  acCableLengthM: number;
  acMaxCurrentA: number;
  acCableMm2: 4 | 6 | 10 | 16 | 25 | 35;
  acVoltageDropV: number;
  acVoltageDropPct: number;
  acLossCompliant: boolean;
  dcBreakerAmp: 32 | 40;
  dcBreakerSpecAr: string;
}

export interface DynamicWindStructuralResult {
  designWindKmh: number;
  windPressureKpa: number;
  roofStructureType: RoofStructureType;
  recommendedMethod: 'concrete_ballast' | 'chemical_anchor' | 'sandwich_clamp' | 'ground_pile';
  ballastKgPerLeg: number;
  legCountEstimate: number;
  totalBallastKg: number;
  anchorBoltSpecAr: string;
  anchorBoltsCount: number;
  chemicalAdhesiveAr: string;
  steelGrade: 'SS 316 Marine Grade' | 'SS 304 Stainless Steel';
  engineeringNoteAr: string;
}

export interface ThermalAndPrBreakdown {
  baseSystemPrPct: number; // 81%
  baseNonThermalPrPct: number; // 86.5% before annual thermal loss
  panelTempCoeffPmaxPctPerC: number; // -0.29%/°C
  cellSummerMaxTempC: number; // 65°C
  summerPeakThermalLossPct: number; // e.g., 11.6% at 65°C
  annualThermalLossPct: number; // ~5.5% annual weighted thermal derating in Jordan
  orientationLossPct: number;
  shadingLossPct: number;
  effectivePrPct: number; // e.g., 81 - 8 = 73%
}

export interface BatteryLifecycleSpec {
  dodPct: number;
  nominalKwh: number;
  usableKwh: number;
  roundTripEfficiencyPct: number;
  cycleLife: number;
  dailyCyclesEstimate: number;
  estimatedLifeYears: number;
  replacementYear: number;
  replacementCostJod: number;
}

export interface FullSolarFeasibilityResult extends SolarCalculationResult {
  governorate: GovernorateData;
  utility: UtilityCompanyData;
  panelWattage: PanelWattage;
  performanceRatio: number;
  billingScheme: BillingScheme;
  loadProfileId: LoadProfileId;
  selfConsumptionRatioPct: number;
  coverageTargetPct: number;
  systemArchitecture: SystemArchitecture;
  inverterCapacityKw: number;
  dcAcRatio: number;
  isThreePhaseSystem: boolean;
  baseRatePerKwpJod: number;
  gridConnectionFeeJod: number;
  annualOmCostJod: number;
  year12InverterReplacementJod: number;
  year12BatteryReplacementJod: number;
  batteryReplacementYear: number;
  batteryReplacementCostJod: number;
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
  dcCableLengthM: number;
  acCableLengthM: number;
  electricalDesign: DynamicElectricalDesignResult;
  windStructural: DynamicWindStructuralResult;
  thermalPrBreakdown: ThermalAndPrBreakdown;
  engineeringAssumptions: EngineeringAssumptionsResult;
  batteryLifecycle: BatteryLifecycleSpec;
  availableRoofAreaM2: number | null;
  roofFitsSystem: boolean | null;
  siteLocation: SiteLocationInfo | null;
  monthlyGenerationKwh: number;
  annualGenerationKwh: number;
  annualDegradationRatePct: number;
  effectiveTariffJodPerKwh: number;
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
  marketPriceIndex: SolarMarketPriceIndex;
  cashFlow25Years: YearlyCashFlowPoint[];
  sensitivityScenarios: SensitivityScenario[];
}

const PERFORMANCE_RATIO = 0.79;
const ANNUAL_DEGRADATION_RATE = 0.005; // 0.5% annual panel degradation
const BASE_TARIFF_ESCALATION = 0.02; // Conservative 2% annual tariff/consumption drift
const DISCOUNT_RATE = 0.06;
const ANNUAL_OM_PER_KWP_JOD = 12; // 12 JOD / kWp / year (washing & preventive maintenance)
const INVERTER_REPLACEMENT_PER_KW_JOD = 115; // Year 12 inverter replacement cost per kW (110-120 JOD contingency margin)
const BATTERY_REPLACEMENT_PER_KWH_JOD = 140; // Year 12 LiFePO4 battery refresh cost per kWh

// EMRC Jordan Net Billing buyback credit rate (JOD / exported kWh)
export function getExportTariffRateJod(
  sector: SectorType,
  systemArchitecture: SystemArchitecture = 'on_grid'
): number {
  if (systemArchitecture === 'off_grid') return 0;
  if (sector === 'commercial' || sector === 'industrial') return 0.055;
  return 0.045;
}

// 1. حساب الفاتورة بالدينار الأردني من الاستهلاك (kWh)
export function calculateBillFromKwh(kwh: number, sector: SectorType): number {
  const fixedFees = sector === 'industrial' ? 15.0 : sector === 'commercial' ? 5.0 : 2.5;
  if (kwh <= 0) return fixedFees;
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
  } else if (sector === 'industrial') {
    // Medium/Small Industrial Tariff in Jordan (~105-125 fils/kWh)
    if (kwh <= 5000) {
      energyCost = kwh * 0.11;
    } else {
      energyCost = 5000 * 0.11 + (kwh - 5000) * 0.125;
    }
  } else {
    // Commercial
    if (kwh <= 2000) {
      energyCost = kwh * 0.12;
    } else {
      energyCost = 2000 * 0.12 + (kwh - 2000) * 0.152;
    }
  }

  return Number((energyCost + fixedFees).toFixed(2));
}

// 2. حساب الاستهلاك (kWh) عكسياً من قيمة الفاتورة بالدينار الأردني
export function calculateKwhFromBill(billJod: number, sector: SectorType): number {
  const fixedFees = sector === 'industrial' ? 15.0 : sector === 'commercial' ? 5.0 : 2.5;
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
  } else if (sector === 'industrial') {
    if (netBill <= 550) {
      return Math.round(netBill / 0.11);
    }
    return Math.round(5000 + (netBill - 550) / 0.125);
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

export function suggestBatteryCapacity(
  monthlyKwh: number,
  architecture: SystemArchitecture = 'hybrid'
): number {
  if (architecture === 'off_grid') {
    const dailyKwh = Math.max(2, monthlyKwh / 30);
    // 1.35x daily load rounded up to nearest 5 kWh module for autonomy
    return Math.max(10, Math.ceil((dailyKwh * 1.35) / 5) * 5);
  }
  // Hybrid residential sizing based on Basic Critical Loads (lighting, fridge, internet = 4-8 hours)
  if (monthlyKwh <= 700) return 5;
  if (monthlyKwh <= 1500) return 10;
  return 15;
}

export function getRecommendedBatteryKwh(
  systemSizeKwp: number,
  monthlyKwh?: number,
  architecture: SystemArchitecture = 'hybrid'
): number {
  if (typeof monthlyKwh === 'number' && monthlyKwh > 0) {
    return suggestBatteryCapacity(monthlyKwh, architecture);
  }
  if (systemSizeKwp <= 4.5) return architecture === 'off_grid' ? 10 : 5;
  if (systemSizeKwp <= 8.5) return architecture === 'off_grid' ? 15 : 10;
  return architecture === 'off_grid' ? 25 : 15;
}

export function getStandardInverterSizeKw(systemSizeKwp: number): number {
  // Allow DC/AC overloading up to 1.20 (e.g. 6.0 kWp on a 5 kW 1-Phase inverter)
  const standardInverters = [3.6, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 80, 100];
  return (
    standardInverters.find((size) => size >= systemSizeKwp / 1.2 - 1e-6) ??
    Math.ceil(systemSizeKwp / 1.2)
  );
}

export function getTieredOnGridPricingJod(
  systemSizeKwp: number,
  marketIndex: SolarMarketPriceIndex = getActiveSolarMarketIndex()
): {
  baseRate: number;
  minRate: number;
  maxRate: number;
} {
  let raw = { baseRate: 345, minRate: 325, maxRate: 365 };
  if (systemSizeKwp <= 5) {
    raw = { baseRate: 520, minRate: 495, maxRate: 545 };
  } else if (systemSizeKwp <= 15) {
    raw = { baseRate: 440, minRate: 415, maxRate: 465 };
  } else if (systemSizeKwp <= 40) {
    raw = { baseRate: 380, minRate: 355, maxRate: 405 };
  }
  const f = marketIndex.systemKwpIndexFactor;
  return {
    baseRate: Math.round(raw.baseRate * f),
    minRate: Math.round(raw.minRate * f),
    maxRate: Math.round(raw.maxRate * f),
  };
}

export function getGridConnectionAndMeterFeeJod(
  systemSizeKwp: number,
  systemArchitecture: SystemArchitecture = 'on_grid'
): number {
  if (systemArchitecture === 'off_grid') return 0;
  return systemSizeKwp <= 5 ? 120 : 220;
}

export function computeBatteryUsableKwh(
  batteryNominalKwh: number,
  dodPct: number = 90
): number {
  if (batteryNominalKwh <= 0) return 0;
  const dod = Math.max(0.5, Math.min(0.95, dodPct / 100));
  return Number((batteryNominalKwh * dod * BATTERY_EFFICIENCY).toFixed(2));
}

export function computeHybridSelfSufficiencyPct(
  monthlyKwh: number,
  batteryUsableKwh: number,
  sector: SectorType
): number {
  const baseDirect = sector === 'industrial' ? 0.82 : sector === 'commercial' ? 0.55 : 0.18;
  if (batteryUsableKwh <= 0) return Math.round(baseDirect * 100);
  const dailyConsumption = Math.max(1, monthlyKwh / 30);
  // Hybrid baseline centers around ~85% for standard matched LiFePO4 storage and scales with larger banks
  const batteryRatio = batteryUsableKwh / dailyConsumption;
  const hybridPct =
    sector === 'industrial'
      ? 82 + batteryRatio * 20
      : 78 + batteryRatio * 20;
  return Math.round(Math.min(95, Math.max(Math.round(baseDirect * 100) + 25, hybridPct)));
}

export function computeNetBillingAnnualSavings(params: {
  monthlyKwh: number;
  monthlyBillJod: number;
  annualGenerationKwh: number;
  sector: SectorType;
  billingScheme: BillingScheme;
  selfConsumptionRatioPct: number;
  systemArchitecture?: SystemArchitecture;
}) {
  const {
    monthlyKwh,
    monthlyBillJod,
    annualGenerationKwh,
    sector,
    billingScheme,
    selfConsumptionRatioPct,
    systemArchitecture = 'on_grid',
  } = params;

  const fixedFeesMonthly = sector === 'industrial' ? 15.0 : sector === 'commercial' ? 5.0 : 2.5;
  const minAnnualBill = fixedFeesMonthly * 12;
  const annualBillBefore = monthlyBillJod * 12;
  const annualConsumptionKwh = monthlyKwh * 12;
  const exportTariffJodPerKwh = getExportTariffRateJod(sector, systemArchitecture);

  if (systemArchitecture === 'off_grid') {
    const selfConsumedKwhPerYear = Math.min(annualConsumptionKwh, annualGenerationKwh);
    return {
      annualSavingsJod: Math.round(annualBillBefore),
      postSolarMonthlyBillJod: 0,
      selfConsumedKwhPerYear: Math.round(selfConsumedKwhPerYear),
      exportedKwhPerYear: 0,
      gridImportKwhPerYear: 0,
      annualExportCreditJod: 0,
      exportTariffJodPerKwh: 0,
    };
  }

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

  // EMRC Jordan Net Billing: Separate direct daytime Self-Consumption from Exported Surplus & Nighttime Grid Import
  const monthlyGenerationKwh = annualGenerationKwh / 12;
  const ratio = Math.max(0.15, Math.min(0.95, selfConsumptionRatioPct / 100));
  const selfConsumedMonthlyKwh = Math.min(monthlyKwh, monthlyGenerationKwh * ratio);
  const exportedMonthlyKwh = Math.max(0, monthlyGenerationKwh - selfConsumedMonthlyKwh);
  const importedFromGridMonthlyKwh = Math.max(0, monthlyKwh - selfConsumedMonthlyKwh);

  const gridImportCostMonthlyJod =
    importedFromGridMonthlyKwh > 0
      ? calculateBillFromKwh(importedFromGridMonthlyKwh, sector)
      : fixedFeesMonthly;

  const monthlyExportCreditJod = exportedMonthlyKwh * exportTariffJodPerKwh;
  const newMonthlyBillJod = Math.max(
    fixedFeesMonthly,
    gridImportCostMonthlyJod - monthlyExportCreditJod
  );
  const monthlySavingsJod = Math.max(0, monthlyBillJod - newMonthlyBillJod);

  return {
    annualSavingsJod: Math.round(monthlySavingsJod * 12),
    postSolarMonthlyBillJod: Number(newMonthlyBillJod.toFixed(1)),
    selfConsumedKwhPerYear: Math.round(selfConsumedMonthlyKwh * 12),
    exportedKwhPerYear: Math.round(exportedMonthlyKwh * 12),
    gridImportKwhPerYear: Math.round(importedFromGridMonthlyKwh * 12),
    annualExportCreditJod: Math.round(monthlyExportCreditJod * 12),
    exportTariffJodPerKwh,
  };
}

// 3. المحرك الهندسي والمالي الأساسي
export function calculateJordanSolarSystem(input: SolarCalculationInput): SolarCalculationResult {
  const performanceRatio = input.effectivePrOverride ?? PERFORMANCE_RATIO;
  const panelWatt = input.panelWattage || 610;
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
  const offGridMargin = systemArchitecture === 'off_grid' ? 1.15 : 1.0;
  const rawKwp = (targetDailyKwh * offGridMargin) / (input.psh * performanceRatio);
  const systemSizeKwp = Math.max(1.5, Math.ceil(rawKwp * 2) / 2);

  const panelCount = Math.ceil((systemSizeKwp * 1000) / panelWatt);
  const requiredAreaM2 = Math.round(panelCount * (input.mounting === 'elevated' ? 2.35 : 2.7));

  const marketIndex = getActiveSolarMarketIndex();
  const { minRate: minRatePerKwp, maxRate: maxRatePerKwp } =
    getTieredOnGridPricingJod(systemSizeKwp, marketIndex);

  const elevationAdder = Math.round(
    (input.mounting === 'elevated' ? 75 : 0) * marketIndex.bosStructureFactor
  );
  const hasBatteries = systemArchitecture === 'hybrid' || systemArchitecture === 'off_grid';
  const batteryKwh = hasBatteries
    ? input.batteryKwh ?? getRecommendedBatteryKwh(systemSizeKwp, monthlyKwh, systemArchitecture)
    : 0;
  const batteryUsableKwh = computeBatteryUsableKwh(batteryKwh);
  const inverterCapacityKw = getStandardInverterSizeKw(systemSizeKwp);
  const hybridInverterDelta = hasBatteries
    ? Math.round(
        (inverterCapacityKw <= 5 ? HYBRID_INVERTER_EXTRA_1P_JOD : HYBRID_INVERTER_EXTRA_3P_JOD) *
          marketIndex.inverterFactor
      )
    : 0;
  const batteryCostExact = batteryKwh * marketIndex.batteryBenchmarkJodPerKwh;
  const batteryMinCost = Math.round(batteryCostExact * 0.92);
  const batteryMaxCost = Math.round(batteryCostExact * 1.08);
  const gridConnectionFeeJod = getGridConnectionAndMeterFeeJod(systemSizeKwp, systemArchitecture);
  // Up to 6.0 kWp uses 5 kW 1-Phase inverter (DC/AC <= 1.20), avoiding mandatory 3-phase conversion
  const isThreePhaseRequired = systemArchitecture !== 'off_grid' && systemSizeKwp > 6.0;
  const threePhaseUpgrade = isThreePhaseRequired ? 320 : 0;

  const estimatedCostMinJod = Math.round(
    systemSizeKwp * (minRatePerKwp + elevationAdder) +
      hybridInverterDelta +
      batteryMinCost +
      gridConnectionFeeJod +
      threePhaseUpgrade
  );
  const estimatedCostMaxJod = Math.round(
    systemSizeKwp * (maxRatePerKwp + elevationAdder) +
      hybridInverterDelta +
      batteryMaxCost +
      gridConnectionFeeJod +
      threePhaseUpgrade
  );
  const estimatedCostAvgJod = Math.round(
    systemSizeKwp * ((minRatePerKwp + maxRatePerKwp) / 2 + elevationAdder) +
      hybridInverterDelta +
      batteryCostExact +
      gridConnectionFeeJod +
      threePhaseUpgrade
  );

  const defaultSelfRatio =
    systemArchitecture === 'off_grid'
      ? 100
      : systemArchitecture === 'hybrid'
        ? Math.max(85, computeHybridSelfSufficiencyPct(monthlyKwh, batteryUsableKwh, input.sector))
        : input.sector === 'industrial'
          ? 82
          : input.sector === 'commercial'
            ? 55
            : 18;
  const selfRatio =
    systemArchitecture === 'off_grid' ? 100 : input.selfConsumptionRatioPct ?? defaultSelfRatio;

  const annualGenerationKwh = Math.round(systemSizeKwp * input.psh * 365 * performanceRatio);
  const billingCalc = computeNetBillingAnnualSavings({
    monthlyKwh,
    monthlyBillJod,
    annualGenerationKwh,
    sector: input.sector,
    billingScheme,
    selfConsumptionRatioPct: selfRatio,
    systemArchitecture,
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
  inverterCapacityKw: number,
  annualGenerationKwh: number,
  escalationRate: number,
  hasBatteries: boolean,
  batteryKwh: number,
  baseAnnualBillJod: number = baseAnnualSavingsJod,
  batteryReplacementYear: number = 12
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
      omCostJod: 0,
      replacementCostJod: 0,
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

  const activeMarketIndex = getActiveSolarMarketIndex();
  const annualOmCost = Math.round(systemSizeKwp * ANNUAL_OM_PER_KWP_JOD);
  const year12InverterCost = Math.round(
    inverterCapacityKw * activeMarketIndex.year12InverterReservePerKwJod
  );
  const year12BatteryCost =
    hasBatteries && batteryKwh > 0
      ? Math.round(batteryKwh * BATTERY_REPLACEMENT_PER_KWH_JOD * activeMarketIndex.batteryFactor)
      : 0;

  for (let year = 1; year <= 25; year++) {
    const degradationFactor = Math.pow(1 - ANNUAL_DEGRADATION_RATE, year - 1);
    const panelEfficiencyPct = Number((degradationFactor * 100).toFixed(1));
    const tariffFactor = Math.pow(1 + escalationRate, year - 1);
    const maintenanceCost = annualOmCost;
    const inverterReplacement = year === 12 ? year12InverterCost : 0;
    const batteryRefresh = year === batteryReplacementYear ? year12BatteryCost : 0;
    const totalReplacementCost = inverterReplacement + batteryRefresh;

    const grossSavings = baseAnnualSavingsJod * degradationFactor * tariffFactor;
    const idealGrossSavings = baseAnnualSavingsJod * tariffFactor;

    const annualWithoutSolar = Math.round(baseAnnualBillJod * tariffFactor);
    const annualWithSolar = Math.max(
      0,
      Math.round(
        baseAnnualBillJod * tariffFactor -
          grossSavings +
          maintenanceCost +
          totalReplacementCost
      )
    );
    cumulativeCostWithoutSolar += annualWithoutSolar;
    cumulativeCostWithSolar += annualWithSolar;

    // Allow signed cash flow in Year 12 so inverter + battery replacements accurately impact NPV/IRR
    const netYearSavings = Math.round(grossSavings - maintenanceCost - totalReplacementCost);
    const netIdealYearSavings = Math.round(idealGrossSavings - maintenanceCost - totalReplacementCost);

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
      omCostJod: maintenanceCost,
      replacementCostJod: totalReplacementCost,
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
    annualOmCost,
    year12InverterCost,
    year12BatteryCost,
  };
}

export function estimateOrientationEfficiency(
  azimuthDeg: number,
  tiltDeg: number,
  optimalTiltDeg: number
): number {
  return calculatePlaneOfArrayOrientation({
    azimuthDeg,
    tiltDeg,
    optimalTiltDeg,
  }).orientationFactor;
}

export interface DynamicVocMaxInput {
  vocStc: number; // V_oc_stc (V)
  tCoeffVocPctPerC: number; // T_coeff_Voc (%/°C, e.g. -0.25 or -0.35)
  tMinSiteC: number; // T_min_site (°C) resolved per governorate/weather
  panelsPerString: number;
  inverterMaxDcVoltageV: number; // Inverter String Voltage Limit (e.g. 600V or 1000V)
}

export interface DynamicVocMaxResult {
  vocStcV: number;
  tCoeffVocPctPerC: number;
  tMinSiteC: number;
  vocMaxPerPanelV: number; // V_oc_max = V_oc_stc × [1 + (T_coeff_Voc × (T_min_site - 25))]
  panelsPerString: number;
  stringVocMaxV: number; // panelsPerString × vocMaxPerPanelV
  inverterMaxDcVoltageV: number;
  maxSafePanelsPerString: number;
  safetyMarginV: number;
  safetyMarginPct: number;
  exceedsStringVoltageLimit: boolean;
  limitStatus: 'safe' | 'near_limit' | 'exceeded';
  formulaBreakdownAr: string;
  alertMessageAr: string | null;
}

/**
 * Resolves T_min_site (°C) automatically from governorate climate baseline,
 * highland municipality (e.g. الشوبك / المفرق = -5°C), and optional weather snapshot.
 */
export function getGovernorateTMinSiteC(
  governorateId: string,
  municipalityAr?: string | null,
  weatherMinTempC?: number | null
): number {
  const gov =
    JORDAN_GOVERNORATES.find((g) => g.id === governorateId) ?? JORDAN_GOVERNORATES[0];
  return resolveSiteWinterMinTempC(gov, municipalityAr, weatherMinTempC);
}

/**
 * Dynamic Cold-Weather Voc_max calculator & String Voltage Limit verifier:
 * V_oc_max = V_oc_stc × [1 + (T_coeff_Voc × (T_min_site - 25))]
 */
export function calculateDynamicVocMax(input: DynamicVocMaxInput): DynamicVocMaxResult {
  const vocStcV = Math.max(1, input.vocStc);
  // Normalize coefficient whether caller passes -0.25 (%/°C) or -0.0025 (decimal/°C)
  const absRaw = Math.abs(input.tCoeffVocPctPerC);
  const tCoeffDecimal = -(absRaw <= 0.02 ? absRaw : absRaw / 100);
  const tCoeffVocPctPerC = Number((tCoeffDecimal * 100).toFixed(3));
  const tMinSiteC = input.tMinSiteC;
  const inverterMaxDcVoltageV = Math.max(100, input.inverterMaxDcVoltageV);
  const panelsPerString = Math.max(1, Math.round(input.panelsPerString));

  // Core equation: V_oc_max = V_oc_stc * [1 + (T_coeff_Voc * (T_min_site - 25))]
  const vocMaxPerPanelV = Number(
    (vocStcV * (1 + tCoeffDecimal * (tMinSiteC - 25))).toFixed(2)
  );
  const stringVocMaxV = Number((panelsPerString * vocMaxPerPanelV).toFixed(1));

  // 2% engineering headroom below Inverter Max DC Limit for safe string sizing
  const maxSafePanelsPerString = Math.max(
    1,
    Math.floor((inverterMaxDcVoltageV * 0.98) / vocMaxPerPanelV)
  );

  const safetyMarginV = Number((inverterMaxDcVoltageV - stringVocMaxV).toFixed(1));
  const safetyMarginPct = Number(
    (((inverterMaxDcVoltageV - stringVocMaxV) / inverterMaxDcVoltageV) * 100).toFixed(1)
  );

  const exceedsStringVoltageLimit = stringVocMaxV > inverterMaxDcVoltageV;
  const limitStatus: DynamicVocMaxResult['limitStatus'] = exceedsStringVoltageLimit
    ? 'exceeded'
    : safetyMarginPct < 5
      ? 'near_limit'
      : 'safe';

  const formulaBreakdownAr = `${vocStcV}V × [1 + (${tCoeffVocPctPerC}%/°C × (${tMinSiteC} − 25))] = ${vocMaxPerPanelV}V/لوح`;

  const alertMessageAr = exceedsStringVoltageLimit
    ? `تحذير حرج (تجاوز String Voltage Limit): جهد الدائرة المفتوحة البارد عند ${tMinSiteC}°C يصل إلى ${stringVocMaxV}V ويتجاوز الحد الأقصى للعاكس (${inverterMaxDcVoltageV}V)! الحد الأقصى الآمن هو ${maxSafePanelsPerString} لوح/سلسلة — يجب تقسيم السلاسل أو ترقية العاكس.`
    : limitStatus === 'near_limit'
      ? `تنبيه هامش أمان ضيق: جهد السلسلة البارد عند ${tMinSiteC}°C (${stringVocMaxV}V) قريب جداً من سقف العاكس (${inverterMaxDcVoltageV}V · هامش ${safetyMarginPct}% فقط).`
      : null;

  return {
    vocStcV,
    tCoeffVocPctPerC,
    tMinSiteC,
    vocMaxPerPanelV,
    panelsPerString,
    stringVocMaxV,
    inverterMaxDcVoltageV,
    maxSafePanelsPerString,
    safetyMarginV,
    safetyMarginPct,
    exceedsStringVoltageLimit,
    limitStatus,
    formulaBreakdownAr,
    alertMessageAr,
  };
}

export function calculateDynamicElectricalDesign(params: {
  panelCount: number;
  panelWattage: number;
  systemSizeKwp: number;
  inverterCapacityKw: number;
  isThreePhaseSystem: boolean;
  tMinSiteC: number;
  cellSummerMaxTempC?: number;
  vocStc?: number;
  vmpStc?: number;
  betaVocPctPerC?: number;
  betaVmpPctPerC?: number;
  inverterMaxDcLimitOverrideV?: number;
  panelsPerStringOverride?: number;
  mpptMinV?: number;
  mpptMaxV?: number;
  dcCableLengthM?: number;
  acCableLengthM?: number;
}): DynamicElectricalDesignResult {
  const {
    panelCount,
    panelWattage,
    inverterCapacityKw,
    isThreePhaseSystem,
    tMinSiteC,
    cellSummerMaxTempC = 65,
    vocStc = 51.8,
    vmpStc = 43.4,
    betaVocPctPerC = -0.25,
    betaVmpPctPerC = -0.34,
    panelsPerStringOverride,
    dcCableLengthM = 25,
    acCableLengthM = 20,
  } = params;

  const inverterMaxDcLimitV =
    params.inverterMaxDcLimitOverrideV ?? (isThreePhaseSystem ? 1000 : 600);
  const mpptMinV = params.mpptMinV ?? (isThreePhaseSystem ? 160 : 90);
  const mpptMaxV = params.mpptMaxV ?? (isThreePhaseSystem ? 850 : 550);

  // Compute baseline per-panel Dynamic Voc_max at site T_min_site
  const baseVocCheck = calculateDynamicVocMax({
    vocStc,
    tCoeffVocPctPerC: betaVocPctPerC,
    tMinSiteC,
    panelsPerString: 1,
    inverterMaxDcVoltageV: inverterMaxDcLimitV,
  });
  const vocColdPerPanel = baseVocCheck.vocMaxPerPanelV;
  const maxSafePanelsPerString = baseVocCheck.maxSafePanelsPerString;

  const vmpHotPerPanel = Number(
    (vmpStc * (1 + (betaVmpPctPerC / 100) * (cellSummerMaxTempC - 25))).toFixed(2)
  );

  const minMpptPanelsPerString = Math.max(
    1,
    Math.ceil(mpptMinV / Math.max(1, vmpHotPerPanel))
  );

  let autoStrings = Math.max(1, Math.ceil(panelCount / maxSafePanelsPerString));
  let autoRecommendedPanelsPerString = Math.ceil(panelCount / autoStrings);

  if (
    autoRecommendedPanelsPerString * vmpHotPerPanel < mpptMinV &&
    autoStrings > 1 &&
    Math.ceil(panelCount / (autoStrings - 1)) * vocColdPerPanel <= inverterMaxDcLimitV
  ) {
    // Ensure hot Vmp stays safely above mpptMinV if possible without exceeding String Voltage Limit
    autoStrings -= 1;
    autoRecommendedPanelsPerString = Math.ceil(panelCount / autoStrings);
  }

  let numberOfStrings = autoStrings;
  let recommendedPanelsPerString = autoRecommendedPanelsPerString;

  if (panelsPerStringOverride && panelsPerStringOverride > 0) {
    recommendedPanelsPerString = Math.max(1, Math.min(panelCount, Math.round(panelsPerStringOverride)));
    numberOfStrings = Math.max(1, Math.ceil(panelCount / recommendedPanelsPerString));
  }

  // Verify String Voltage Limit using the active string configuration
  const activeStringVocCheck = calculateDynamicVocMax({
    vocStc,
    tCoeffVocPctPerC: betaVocPctPerC,
    tMinSiteC,
    panelsPerString: recommendedPanelsPerString,
    inverterMaxDcVoltageV: inverterMaxDcLimitV,
  });

  // Also check what happens if all panels were mistakenly wired as 1 series string
  const singleSeriesCheck = calculateDynamicVocMax({
    vocStc,
    tCoeffVocPctPerC: betaVocPctPerC,
    tMinSiteC,
    panelsPerString: panelCount,
    inverterMaxDcVoltageV: inverterMaxDcLimitV,
  });

  const totalStringVocColdV = activeStringVocCheck.stringVocMaxV;
  const singleSeriesVocColdV = singleSeriesCheck.stringVocMaxV;
  const vocSafetyMarginPct = activeStringVocCheck.safetyMarginPct;
  const isWithinInverterVocLimit = !activeStringVocCheck.exceedsStringVoltageLimit;
  const stringVoltageLimitStatus = activeStringVocCheck.limitStatus;

  const vocAlertAr = activeStringVocCheck.alertMessageAr
    ? activeStringVocCheck.alertMessageAr
    : singleSeriesCheck.exceedsStringVoltageLimit && numberOfStrings > 1
      ? `تنبيه أمان السلاسل: ربط جميع الألواح (${panelCount}) على سلسلة واحدة يرفع الجهد البارد عند ${tMinSiteC}°C إلى ${singleSeriesVocColdV}V (> ${inverterMaxDcLimitV}V)، لذا يُلزم التوزيع على ${numberOfStrings} سلاسل مستقلة (${totalStringVocColdV}V/سلسلة).`
      : null;

  const totalStringVmpStcV = Number((recommendedPanelsPerString * vmpStc).toFixed(1));
  const totalStringVmpHotV = Number((recommendedPanelsPerString * vmpHotPerPanel).toFixed(1));

  let mpptStatus: DynamicElectricalDesignResult['mpptStatus'] = 'within_window';
  if (totalStringVmpHotV < mpptMinV) mpptStatus = 'below_min';
  else if (totalStringVmpHotV > mpptMaxV) mpptStatus = 'above_max';
  const isWithinMpptWindow = mpptStatus === 'within_window';
  const mpptAlertAr =
    mpptStatus === 'within_window'
      ? `جهد التشغيل الصيفي عند ${cellSummerMaxTempC}°C (${totalStringVmpHotV}V) يقع بأمان داخل نافذة MPPT الفعالة (${mpptMinV}–${mpptMaxV}V) دون قص أو توقف (Clipping/Shutdown).`
      : mpptStatus === 'below_min'
        ? `تحذير MPPT: جهد التشغيل ظهراً عند ${cellSummerMaxTempC}°C (${totalStringVmpHotV}V) قد يهبط عن الحد الأدنى لنافذة MPPT (${mpptMinV}V)؛ يُنصح بزيادة عدد الألواح في السلسلة.`
        : `تحذير MPPT: جهد التشغيل (${totalStringVmpHotV}V) أعلى من سقف MPPT (${mpptMaxV}V) وقد يؤدي إلى Clipping ظهراً؛ قلل عدد الألواح بالسلسلة.`;

  // IEC 60364 Copper Resistivity rho = 0.0178 Ohm·mm²/m (operating temp ~50-60°C factor ~0.021)
  const rhoCopperHot = 0.021;
  const safeDcLen = Math.max(2, Math.min(250, Math.round(dcCableLengthM)));
  const safeAcLen = Math.max(2, Math.min(250, Math.round(acCableLengthM)));

  const dcStringCurrentA = Number(((panelWattage / Math.max(30, vmpStc)) * 1.05).toFixed(1));
  const dcStdSizes: Array<4 | 6 | 10 | 16> = [4, 6, 10, 16];
  const calcDcDropPct = (mm2: number) => {
    const vDrop = (2 * safeDcLen * dcStringCurrentA * rhoCopperHot) / mm2;
    return Number(((vDrop / Math.max(120, totalStringVmpHotV)) * 100).toFixed(2));
  };
  let dcCableMm2: 4 | 6 | 10 | 16 = 6;
  for (const s of dcStdSizes) {
    if (calcDcDropPct(s) < 1.0 && (s >= 6 || safeDcLen <= 15)) {
      dcCableMm2 = s;
      break;
    }
    dcCableMm2 = s;
  }
  const dcVoltageDropPct = calcDcDropPct(dcCableMm2);
  const dcVoltageDropV = Number(((dcVoltageDropPct / 100) * totalStringVmpHotV).toFixed(2));

  // AC Voltage Drop (< 2% per IEC 60364)
  const acNominalV = isThreePhaseSystem ? 400 : 230;
  const acMaxCurrentA = Number(
    (isThreePhaseSystem
      ? (inverterCapacityKw * 1000) / (Math.sqrt(3) * 400 * 0.98)
      : (inverterCapacityKw * 1000) / (230 * 0.98)
    ).toFixed(1)
  );
  const acStdSizes: Array<4 | 6 | 10 | 16 | 25 | 35> = [4, 6, 10, 16, 25, 35];
  const calcAcDropPct = (mm2: number) => {
    const kFactor = isThreePhaseSystem ? Math.sqrt(3) : 2;
    const vDrop = (kFactor * safeAcLen * acMaxCurrentA * rhoCopperHot) / mm2;
    return Number(((vDrop / acNominalV) * 100).toFixed(2));
  };
  const minAmpacityAcSize: 4 | 6 | 10 | 16 | 25 | 35 =
    acMaxCurrentA <= 25 ? 6 : acMaxCurrentA <= 40 ? 10 : acMaxCurrentA <= 63 ? 16 : 25;
  let acCableMm2: 4 | 6 | 10 | 16 | 25 | 35 = minAmpacityAcSize;
  for (const s of acStdSizes) {
    if (s >= minAmpacityAcSize && calcAcDropPct(s) < 2.0) {
      acCableMm2 = s;
      break;
    }
    acCableMm2 = s;
  }
  const acVoltageDropPct = calcAcDropPct(acCableMm2);
  const acVoltageDropV = Number(((acVoltageDropPct / 100) * acNominalV).toFixed(2));

  const dcBreakerAmp: 32 | 40 = dcStringCurrentA * 1.56 > 24 || panelWattage >= 650 ? 40 : 32;
  const dcBreakerSpecAr = `قاطع DC ثنائي القطب (2-Pole) بجهد 1000V DC وتيار ${dcBreakerAmp}A`;

  const activeRemainder = panelCount % recommendedPanelsPerString;
  const fullStringsCount = Math.floor(panelCount / recommendedPanelsPerString);
  const hasUnevenStringSplit = activeRemainder !== 0 && numberOfStrings > 1;
  const stringDivisionLabelAr =
    numberOfStrings === 1
      ? `سلسلة واحدة × ${panelCount} لوح`
      : activeRemainder === 0
        ? `${numberOfStrings} سلاسل × ${recommendedPanelsPerString} ألواح (توزيع متساوٍ 100%)`
        : `${fullStringsCount} سلسلة × ${recommendedPanelsPerString} ألواح + سلسلة × ${activeRemainder} ألواح`;

  const unevenStringWarningAr = hasUnevenStringSplit
    ? `تنبيه موازنة السلاسل (String Balance): إجمالي الألواح (${panelCount}) لا ينقسم بالتساوي على ${recommendedPanelsPerString} لوح/سلسلة (${stringDivisionLabelAr}). يُمنع ربط سلاسل غير متساوية الجهد على التوازي في نفس مدخل MPPT؛ يلزم فصلها على مداخل MPPT مستقلة أو تعديل طول السلسلة.`
    : null;

  const candidateLow = Math.max(
    1,
    Math.min(minMpptPanelsPerString - 1, autoRecommendedPanelsPerString - 2, recommendedPanelsPerString - 1)
  );
  const candidateHigh = Math.min(
    panelCount,
    Math.max(maxSafePanelsPerString + 2, autoRecommendedPanelsPerString + 1, recommendedPanelsPerString + 1)
  );
  const candidateSet = new Set<number>();
  if (candidateHigh - candidateLow + 1 <= 9) {
    for (let n = candidateLow; n <= candidateHigh; n++) {
      candidateSet.add(n);
    }
  } else {
    for (let n = Math.max(2, minMpptPanelsPerString - 1); n <= Math.min(panelCount, maxSafePanelsPerString + 1); n++) {
      if (panelCount % n === 0) candidateSet.add(n);
    }
    [
      Math.max(1, minMpptPanelsPerString - 1),
      minMpptPanelsPerString,
      Math.round((minMpptPanelsPerString + maxSafePanelsPerString) / 2),
      autoRecommendedPanelsPerString,
      recommendedPanelsPerString,
      Math.max(1, maxSafePanelsPerString - 1),
      maxSafePanelsPerString,
      Math.min(panelCount, maxSafePanelsPerString + 1),
      Math.min(panelCount, maxSafePanelsPerString + 2),
    ].forEach((n) => {
      if (n >= 1 && n <= panelCount) candidateSet.add(n);
    });
  }

  const stringLengthOptions: StringLengthOptionRow[] = Array.from(candidateSet)
    .sort((a, b) => a - b)
    .map((n) => {
      const check = calculateDynamicVocMax({
        vocStc,
        tCoeffVocPctPerC: betaVocPctPerC,
        tMinSiteC,
        panelsPerString: n,
        inverterMaxDcVoltageV: inverterMaxDcLimitV,
      });
      const vmpHotV = Number((n * vmpHotPerPanel).toFixed(1));
      const vmpStcV = Number((n * vmpStc).toFixed(1));
      const rowMpptStatus: StringLengthOptionRow['mpptStatus'] =
        vmpHotV < mpptMinV ? 'below_min' : vmpHotV > mpptMaxV ? 'above_max' : 'within_window';
      const rowStrings = Math.max(1, Math.ceil(panelCount / n));
      const rowRem = panelCount % n;
      const rowFull = Math.floor(panelCount / n);
      const hasUnevenRemainder = rowRem !== 0 && rowStrings > 1;
      const remainderLabelAr =
        rowStrings === 1
          ? `1 × ${panelCount}`
          : hasUnevenRemainder
            ? `${rowFull}×${n} + 1×${rowRem}`
            : `${rowStrings} × ${n} متوازن`;

      return {
        panelsPerString: n,
        numberOfStrings: rowStrings,
        hasUnevenRemainder,
        remainderLabelAr,
        vocMaxColdV: check.stringVocMaxV,
        safetyMarginV: check.safetyMarginV,
        safetyMarginPct: check.safetyMarginPct,
        vmpHotV,
        vmpStcV,
        vocStatus: check.limitStatus,
        mpptStatus: rowMpptStatus,
        isRecommended: n === autoRecommendedPanelsPerString,
        isSelected: n === recommendedPanelsPerString,
      };
    });

  return {
    tMinSiteC,
    cellSummerMaxTempC,
    vocStcPerPanel: vocStc,
    vocColdPerPanel,
    vocMaxPerPanelV: vocColdPerPanel,
    vmpStcPerPanel: vmpStc,
    vmpHotPerPanel,
    betaVocPctPerC,
    betaVmpPctPerC,
    inverterMaxDcLimitV,
    mpptMinV,
    mpptMaxV,
    numberOfStrings,
    recommendedPanelsPerString,
    autoRecommendedPanelsPerString,
    minMpptPanelsPerString,
    maxSafePanelsPerString,
    hasUnevenStringSplit,
    stringDivisionLabelAr,
    unevenStringWarningAr,
    stringLengthOptions,
    totalStringVocColdV,
    stringVocMaxV: totalStringVocColdV,
    singleSeriesVocColdV,
    vocSafetyMarginPct,
    isWithinInverterVocLimit,
    stringVoltageLimitStatus,
    vocColdFormulaBreakdownAr: activeStringVocCheck.formulaBreakdownAr,
    vocAlertAr,
    totalStringVmpStcV,
    totalStringVmpHotV,
    isWithinMpptWindow,
    mpptStatus,
    mpptAlertAr,
    dcCableLengthM: safeDcLen,
    dcStringCurrentA,
    dcCableMm2,
    dcVoltageDropV,
    dcVoltageDropPct,
    dcLossCompliant: dcVoltageDropPct < 1.0,
    acCableLengthM: safeAcLen,
    acMaxCurrentA,
    acCableMm2,
    acVoltageDropV,
    acVoltageDropPct,
    acLossCompliant: acVoltageDropPct < 2.0,
    dcBreakerAmp,
    dcBreakerSpecAr,
  };
}

export function calculateDynamicWindAndStructural(params: {
  governorate: GovernorateData;
  panelCount: number;
  tiltDeg: number;
  roofStructureType?: RoofStructureType;
  mountingType: MountingType;
}): DynamicWindStructuralResult {
  const { governorate, panelCount, tiltDeg, roofStructureType = 'concrete', mountingType } = params;
  const designWindKmh = governorate.designWindKmh;
  const windMs = designWindKmh / 3.6;
  const windPressureKpa = Number(((0.613 * windMs * windMs) / 1000).toFixed(2));
  const isCoastal = governorate.isCoastalMarine || governorate.id === 'aqaba';
  const steelGrade: DynamicWindStructuralResult['steelGrade'] = isCoastal
    ? 'SS 316 Marine Grade'
    : 'SS 304 Stainless Steel';

  const legCountEstimate = Math.max(6, Math.ceil(panelCount * 1.25));
  const tiltFactor = 0.8 + Math.sin((Math.max(10, tiltDeg) * Math.PI) / 180) * 0.65;
  const upliftMultiplier = mountingType === 'elevated' ? 1.25 : 1.0;
  // Wind pressure squared scaling relative to 130 km/h baseline (~55 kg/leg in Amman)
  const rawKgPerLeg =
    55 * Math.pow(designWindKmh / 130, 2) * tiltFactor * upliftMultiplier;
  const ballastKgPerLeg = Math.max(40, Math.ceil(rawKgPerLeg / 5) * 5);
  const totalBallastKg = ballastKgPerLeg * legCountEstimate;

  const recommendedMethod: DynamicWindStructuralResult['recommendedMethod'] =
    roofStructureType === 'sandwich_panel'
      ? 'sandwich_clamp'
      : roofStructureType === 'ground'
        ? 'ground_pile'
        : roofStructureType === 'tile' || mountingType === 'elevated' || designWindKmh >= 150
          ? 'chemical_anchor'
          : 'concrete_ballast';

  const anchorBoltsCount = legCountEstimate * 2;
  const anchorBoltSpecAr =
    designWindKmh >= 150 || mountingType === 'elevated'
      ? `براغي تثبيت M12×120 (${steelGrade}) بواقع ${anchorBoltsCount} نقطة تثبيت`
      : `براغي تثبيت M10×100 (${steelGrade}) بواقع ${anchorBoltsCount} نقطة تثبيت`;
  const chemicalAdhesiveAr =
    'إيبوكسي تثبيت كيميائي Hilti HIT-HY 200 (أو Fischer FIS V) + طبقتين عزل بولي يوريثان مانع لتسرب المياه';

  const engineeringNoteAr =
    recommendedMethod === 'concrete_ballast'
      ? `للسطح الخرساني المسطح بسرعة رياح ${designWindKmh} كم/س، يُعتمد تثبيت بأوزان خرسانية ${ballastKgPerLeg} كغم لكل رجل تثبيت (إجمالي ${totalBallastKg} كغم) أو التثبيت الكيميائي مع عزل مائي.`
      : recommendedMethod === 'chemical_anchor'
        ? `نظراً لسرعة الرياح المرتفعة (${designWindKmh} كم/س) أو طبيعة التثبيت، يُلزم استخدام ${anchorBoltSpecAr} مع ${chemicalAdhesiveAr}.`
        : roofStructureType === 'sandwich_panel'
          ? `أسطح الساندوتش بانل تتطلب مرابط Standing Seam / Bi-Metal مع وردات EPDM لتفادي التخريم ومقاومة رياح ${designWindKmh} كم/س.`
          : `التركيب الأرضي يتطلب قواعد خرسانية عميقة (Pad/Pile) مع مقاطع HDG ≥ 85µm لمقاومة رياح ${designWindKmh} كم/س.`;

  return {
    designWindKmh,
    windPressureKpa,
    roofStructureType,
    recommendedMethod,
    ballastKgPerLeg,
    legCountEstimate,
    totalBallastKg,
    anchorBoltSpecAr,
    anchorBoltsCount,
    chemicalAdhesiveAr,
    steelGrade,
    engineeringNoteAr,
  };
}

export function calculateSolarFeasibility(input: CalculatorInput): FullSolarFeasibilityResult {
  const governorate =
    JORDAN_GOVERNORATES.find((g) => g.id === input.governorateId) ?? JORDAN_GOVERNORATES[0];
  const utility = JORDAN_UTILITIES[governorate.utilityId];

  const billingScheme: BillingScheme = input.billingScheme ?? 'net_billing';
  const systemArchitecture: SystemArchitecture = input.systemArchitecture ?? 'on_grid';
  const coverageTargetPct = Math.max(40, Math.min(100, input.coverageTargetPct ?? 100));

  const roofOrientationMode: RoofOrientationMode = input.roofOrientationMode ?? 'south';
  const hasExplicitShadingPct =
    typeof input.shadingLossPct === 'number' && input.shadingLossPct > 0;
  const hasPartialShading =
    input.hasPartialShading ?? hasExplicitShadingPct;
  const shadingLossPct = hasExplicitShadingPct
    ? Math.max(0, Math.min(40, Number(input.shadingLossPct)))
    : hasPartialShading
      ? 6.2
      : 0;

  const engineeringAssumptions = computeEngineeringAssumptions({
    latitudeDeg: input.siteLocation?.lat ?? governorate.lat,
    optimalTiltDeg: governorate.optimalTiltDeg,
    avgAnnualAmbientTempC: governorate.avgAnnualAmbientTempC,
    avgDaytimeCellTempC: governorate.avgDaytimeCellTempC,
    summerMaxAmbientTempC:
      input.siteLocation?.weather?.summerDesignMaxTempC ?? governorate.summerMaxTempC,
    roofOrientationMode,
    tiltDeg: input.tiltDeg,
    azimuthDeg: input.azimuthDeg,
    panelTempCoeffPmaxPctPerC: input.panelTempCoeffPmaxPctPerC ?? -0.4,
    cellSummerMaxTempC: input.cellSummerMaxTempC ?? Math.max(62, governorate.summerMaxTempC + 25),
    cableLossPct: input.cableLossPct ?? 2.5,
    inverterLossPct: input.inverterLossPct ?? 3.5,
    dustLossPct: input.dustLossPct ?? 6.0,
    mismatchLossPct: input.mismatchLossPct ?? 2.5,
    shadingLossPct,
  });

  const azimuthDeg = engineeringAssumptions.activeAzimuthDeg;
  const tiltDeg = engineeringAssumptions.activeTiltDeg;
  const orientationFactor = engineeringAssumptions.orientationFactor;
  const effectivePr = engineeringAssumptions.effectivePr;
  const panelTempCoeffPmaxPctPerC = engineeringAssumptions.panelTempCoeffPmaxPctPerC;
  const cellSummerMaxTempC = engineeringAssumptions.cellSummerMaxTempC;
  const summerPeakThermalLossPct = engineeringAssumptions.summerPeakThermalLossPct;
  const annualThermalLossPct = engineeringAssumptions.annualThermalLossPct;
  const orientationLossPct = engineeringAssumptions.orientationLossPct;

  const thermalPrBreakdown: ThermalAndPrBreakdown = {
    baseSystemPrPct: engineeringAssumptions.cleanNominalPrPct,
    baseNonThermalPrPct: Number(
      (engineeringAssumptions.cleanNominalPrPct + annualThermalLossPct).toFixed(1)
    ),
    panelTempCoeffPmaxPctPerC,
    cellSummerMaxTempC,
    summerPeakThermalLossPct,
    annualThermalLossPct,
    orientationLossPct,
    shadingLossPct: engineeringAssumptions.shadingLossPct,
    effectivePrPct: engineeringAssumptions.effectivePrPct,
  };

  const baseInputValue = input.inputMode === 'bill' ? input.monthlyBillJod : input.monthlyKwh;
  const provisionalKwh =
    input.inputMode === 'bill'
      ? calculateKwhFromBill(baseInputValue, input.sector)
      : Math.round(baseInputValue);
  const recommendedBattery = suggestBatteryCapacity(provisionalKwh, systemArchitecture);
  const hasBatteries = systemArchitecture === 'hybrid' || systemArchitecture === 'off_grid';
  const activeBatteryKwh = hasBatteries
    ? input.batteryKwh ?? recommendedBattery
    : 0;
  const batteryDodPct = input.batteryDodPct ?? 90;
  const batteryUsableKwh = computeBatteryUsableKwh(activeBatteryKwh, batteryDodPct);

  // Dynamic Load Profile & Water Heater Integration
  const isElectricHeaterOrDaytimeLoad =
    input.waterHeaterType === 'electric_heater' || Boolean(input.daytimeHeaterOrPump);
  const defaultLoadProfileId: LoadProfileId =
    input.loadProfileId ??
    (input.sector === 'industrial' || input.sector === 'commercial'
      ? 'commercial_workshop'
      : 'residential_evening');
  const selectedProfile =
    LOAD_PROFILE_OPTIONS.find((p) => p.id === defaultLoadProfileId) ?? LOAD_PROFILE_OPTIONS[0];

  const profileSelfConsumptionPct =
    defaultLoadProfileId === 'residential_evening'
      ? isElectricHeaterOrDaytimeLoad
        ? selectedProfile.withElectricHeaterPct
        : selectedProfile.defaultSelfConsumptionPct
      : defaultLoadProfileId === 'residential_daytime'
        ? isElectricHeaterOrDaytimeLoad
          ? selectedProfile.withElectricHeaterPct
          : selectedProfile.defaultSelfConsumptionPct
        : input.sector === 'industrial'
          ? 82
          : selectedProfile.defaultSelfConsumptionPct;

  const selfSufficiencyPct =
    systemArchitecture === 'off_grid'
      ? 100
      : systemArchitecture === 'hybrid'
        ? Math.max(85, computeHybridSelfSufficiencyPct(provisionalKwh, batteryUsableKwh, input.sector))
        : profileSelfConsumptionPct;

  const defaultSelfRatio =
    systemArchitecture === 'off_grid'
      ? 100
      : systemArchitecture === 'hybrid'
        ? selfSufficiencyPct
        : profileSelfConsumptionPct;
  const selfConsumptionRatioPct =
    systemArchitecture === 'off_grid'
      ? 100
      : Math.max(15, Math.min(95, input.selfConsumptionRatioPct ?? defaultSelfRatio));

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

  const marketPriceIndex = getActiveSolarMarketIndex();
  const inverterCapacityKw = getStandardInverterSizeKw(core.systemSizeKwp);
  const dcAcRatio = Number((core.systemSizeKwp / Math.max(0.5, inverterCapacityKw)).toFixed(2));
  const isThreePhaseSystem = core.systemSizeKwp > 6.0;
  const { baseRate: baseRatePerKwpJod } = getTieredOnGridPricingJod(
    core.systemSizeKwp,
    marketPriceIndex
  );
  const gridConnectionFeeJod = getGridConnectionAndMeterFeeJod(
    core.systemSizeKwp,
    systemArchitecture
  );

  const hybridInverterExtraCostJod = hasBatteries
    ? Math.round(
        (inverterCapacityKw <= 5 ? HYBRID_INVERTER_EXTRA_1P_JOD : HYBRID_INVERTER_EXTRA_3P_JOD) *
          marketPriceIndex.inverterFactor
      )
    : 0;
  const batteryKwh = activeBatteryKwh;
  const batteryCostJod = hasBatteries
    ? Math.round(batteryKwh * marketPriceIndex.batteryBenchmarkJodPerKwh)
    : 0;
  const basicCriticalLoadKw =
    systemArchitecture === 'off_grid'
      ? Math.max(0.45, core.monthlyKwh / 720)
      : Math.max(0.75, Math.min(1.25, (core.monthlyKwh / 720) * 0.72));
  const backupAutonomyHours = hasBatteries
    ? Number((batteryUsableKwh / basicCriticalLoadKw).toFixed(1))
    : 0;

  const gridLimitStatus: GridLimitStatus =
    core.systemSizeKwp <= 3.6
      ? 'single_phase_ok'
      : core.systemSizeKwp <= 6.0
        ? 'single_phase_borderline'
        : 'three_phase_required';
  const threePhaseUpgradeCostJod =
    systemArchitecture !== 'off_grid' && isThreePhaseSystem ? 320 : 0;

  const annualGenerationKwh = Math.round(core.systemSizeKwp * governorate.psh * 365 * effectivePr);
  const monthlyGenerationKwh = Math.round(annualGenerationKwh / 12);

  const billingCalc = computeNetBillingAnnualSavings({
    monthlyKwh: core.monthlyKwh,
    monthlyBillJod: core.monthlyBillJod,
    annualGenerationKwh,
    sector: input.sector,
    billingScheme,
    selfConsumptionRatioPct,
    systemArchitecture,
  });

  const actualPaybackYears =
    billingCalc.annualSavingsJod > 0
      ? Number((core.estimatedCostAvgJod / billingCalc.annualSavingsJod).toFixed(1))
      : core.paybackYears;

  // Compute On-Grid vs. Hybrid comparison snapshot for the results comparison card
  const onGridCompareRatio =
    systemArchitecture === 'on_grid'
      ? selfConsumptionRatioPct
      : input.sector === 'industrial'
        ? 82
        : input.sector === 'commercial'
          ? 55
          : isElectricHeaterOrDaytimeLoad
            ? 25
            : 18;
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
    systemArchitecture: 'on_grid',
  });
  const onGridPaybackYears =
    onGridSavings.annualSavingsJod > 0
      ? Number((onGridCore.estimatedCostAvgJod / onGridSavings.annualSavingsJod).toFixed(1))
      : onGridCore.paybackYears;

  const hybridCompareBatteryKwh =
    systemArchitecture === 'hybrid' ? batteryKwh : recommendedBattery;
  const hybridCompareUsableKwh = computeBatteryUsableKwh(hybridCompareBatteryKwh);
  const hybridCompareRatio = Math.max(
    85,
    computeHybridSelfSufficiencyPct(core.monthlyKwh, hybridCompareUsableKwh, input.sector)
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
    systemArchitecture: 'hybrid',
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
    hybridBackupAutonomyHours: Number(
      (hybridCompareUsableKwh / Math.max(0.85, Math.min(1.25, (core.monthlyKwh / 720) * 0.72))).toFixed(1)
    ),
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

  // Dynamic Battery Lifecycle (DoD 80% vs 90%, 6000 Cycles, Year 10 or Year 12 replacement)
  const dailyBatteryCycles =
    systemArchitecture === 'off_grid' ? 1.25 : batteryDodPct <= 80 ? 0.95 : 1.1;
  const batteryReplacementYear =
    hasBatteries && batteryKwh > 0
      ? systemArchitecture === 'off_grid' || batteryDodPct >= 90
        ? 10
        : 12
      : 12;
  const batteryReplacementCostEst =
    hasBatteries && batteryKwh > 0
      ? Math.round(batteryKwh * BATTERY_REPLACEMENT_PER_KWH_JOD * marketPriceIndex.batteryFactor)
      : 0;
  const batteryLifecycle: BatteryLifecycleSpec = {
    dodPct: batteryDodPct,
    nominalKwh: batteryKwh,
    usableKwh: batteryUsableKwh,
    roundTripEfficiencyPct: Math.round(BATTERY_EFFICIENCY * 100),
    cycleLife: 6000,
    dailyCyclesEstimate: dailyBatteryCycles,
    estimatedLifeYears: batteryReplacementYear,
    replacementYear: batteryReplacementYear,
    replacementCostJod: batteryReplacementCostEst,
  };

  // Dynamic Electrical & Wind Structural Design
  const tMinSiteC =
    typeof input.tMinSiteCOverride === 'number' && Number.isFinite(input.tMinSiteCOverride)
      ? input.tMinSiteCOverride
      : resolveSiteWinterMinTempC(
          governorate,
          input.municipalityAr ?? input.siteLocation?.municipalityAr,
          input.siteLocation?.weather?.winterDesignMinTempC
        );
  const dcCableLengthM = Math.max(2, Math.round(input.dcCableLengthM ?? 25));
  const acCableLengthM = Math.max(2, Math.round(input.acCableLengthM ?? 20));
  const electricalDesign = calculateDynamicElectricalDesign({
    panelCount: core.panelCount,
    panelWattage: input.panelWattage,
    systemSizeKwp: core.systemSizeKwp,
    inverterCapacityKw,
    isThreePhaseSystem,
    tMinSiteC,
    cellSummerMaxTempC,
    vocStc: input.vocStcOverride,
    vmpStc: input.vmpStcOverride,
    betaVocPctPerC: input.betaVocPctPerCOverride,
    betaVmpPctPerC: input.betaVmpPctPerCOverride,
    inverterMaxDcLimitOverrideV: input.inverterMaxDcLimitOverrideV,
    mpptMinV: input.mpptMinVOverride,
    mpptMaxV: input.mpptMaxVOverride,
    panelsPerStringOverride: input.panelsPerStringOverride,
    dcCableLengthM,
    acCableLengthM,
  });
  const windStructural = calculateDynamicWindAndStructural({
    governorate,
    panelCount: core.panelCount,
    tiltDeg,
    roofStructureType: input.roofStructureType ?? 'concrete',
    mountingType: input.mountingType,
  });

  const baseSimulation = run25YearCashFlow(
    core.estimatedCostAvgJod,
    billingCalc.annualSavingsJod,
    core.systemSizeKwp,
    inverterCapacityKw,
    annualGenerationKwh,
    BASE_TARIFF_ESCALATION,
    hasBatteries,
    batteryKwh,
    annualBillJod,
    batteryReplacementYear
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
      inverterCapacityKw,
      annualGenerationKwh,
      cfg.rate,
      hasBatteries,
      batteryKwh,
      annualBillJod,
      batteryReplacementYear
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
    loadProfileId: defaultLoadProfileId,
    selfConsumptionRatioPct,
    coverageTargetPct,
    systemArchitecture,
    inverterCapacityKw,
    dcAcRatio,
    isThreePhaseSystem,
    baseRatePerKwpJod,
    gridConnectionFeeJod,
    annualOmCostJod: baseSimulation.annualOmCost,
    year12InverterReplacementJod: baseSimulation.year12InverterCost,
    year12BatteryReplacementJod: baseSimulation.year12BatteryCost,
    batteryReplacementYear,
    batteryReplacementCostJod: baseSimulation.year12BatteryCost,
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
    dcCableLengthM,
    acCableLengthM,
    electricalDesign,
    windStructural,
    thermalPrBreakdown,
    engineeringAssumptions,
    batteryLifecycle,
    availableRoofAreaM2,
    roofFitsSystem:
      availableRoofAreaM2 !== null ? availableRoofAreaM2 >= core.requiredAreaM2 : null,
    siteLocation: input.siteLocation ?? null,
    monthlyGenerationKwh,
    annualGenerationKwh,
    annualDegradationRatePct: Number((ANNUAL_DEGRADATION_RATE * 100).toFixed(1)),
    effectiveTariffJodPerKwh:
      core.monthlyKwh > 0
        ? Number((core.monthlyBillJod / core.monthlyKwh).toFixed(3))
        : 0,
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
    marketPriceIndex,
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
  const fixedFeesJod = sector === 'industrial' ? 15.0 : sector === 'commercial' ? 5.0 : 2.5;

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
  } else if (sector === 'industrial') {
    const b1 = Math.min(kwh, 5000);
    const b2 = Math.max(kwh - 5000, 0);

    brackets.push({
      labelAr: 'الشريحة الصناعية الأساسية',
      rangeAr: '1 – 5000 ك.و.س',
      kwhUsed: b1,
      rateJodPerKwh: 0.11,
      costJod: Number((b1 * 0.11).toFixed(2)),
    });
    brackets.push({
      labelAr: 'الشريحة الصناعية العليا',
      rangeAr: 'أكثر من 5000 ك.و.س',
      kwhUsed: b2,
      rateJodPerKwh: 0.125,
      costJod: Number((b2 * 0.125).toFixed(2)),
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

// =========================================================================
// Jordanian Solar PV Engineering Sizing, String Voc, Spacing & Granular BOQ
// =========================================================================

export interface ColdVocStringSizingResult {
  tMinC: number;
  vocStcPerPanel: number;
  vocColdPerPanel: number;
  inverterMaxDcVoltage: number;
  maxPanelsPerStringSafe: number;
  recommendedPanelsPerString: number;
  numberOfStrings: number;
  totalStringVocColdV: number;
  safetyMarginPct: number;
  isWithinInverterLimit: boolean;
}

export function calculateColdVocStringSizing(params: {
  panelCount: number;
  vocStc: number;
  betaVocPctPerC: number; // e.g. -0.25
  tMinC: number; // e.g. -2
  inverterMaxDcV: number; // e.g. 600 for 1P or 1000-1100 for 3P
}): ColdVocStringSizingResult {
  const { panelCount, vocStc, betaVocPctPerC, tMinC, inverterMaxDcV } = params;
  const betaDecimal = betaVocPctPerC / 100; // e.g., -0.0025
  const vocColdPerPanel = Number(
    (vocStc * (1 + betaDecimal * (tMinC - 25))).toFixed(2)
  );
  // 2% design headroom below inverter Vmax
  const effectiveMaxV = inverterMaxDcV * 0.98;
  const maxPanelsPerStringSafe = Math.max(1, Math.floor(effectiveMaxV / vocColdPerPanel));

  let numberOfStrings = Math.max(1, Math.ceil(panelCount / maxPanelsPerStringSafe));
  // Prefer balanced even strings when panelCount >= 12
  if (panelCount >= 12 && numberOfStrings === 1 && maxPanelsPerStringSafe >= panelCount) {
    numberOfStrings = 1;
  }
  const recommendedPanelsPerString = Math.ceil(panelCount / numberOfStrings);
  const totalStringVocColdV = Number(
    (recommendedPanelsPerString * vocColdPerPanel).toFixed(1)
  );
  const safetyMarginPct = Number(
    (((inverterMaxDcV - totalStringVocColdV) / inverterMaxDcV) * 100).toFixed(1)
  );

  return {
    tMinC,
    vocStcPerPanel: vocStc,
    vocColdPerPanel,
    inverterMaxDcVoltage: inverterMaxDcV,
    maxPanelsPerStringSafe,
    recommendedPanelsPerString,
    numberOfStrings,
    totalStringVocColdV,
    safetyMarginPct,
    isWithinInverterLimit: totalStringVocColdV <= inverterMaxDcV,
  };
}

export interface InterRowSpacingResult {
  winterSunElevDeg: number;
  panelTiltDeg: number;
  panelLengthM: number;
  rowVerticalHeightM: number;
  horizontalShadowM: number;
  recommendedClearGapM: number;
  rowPitchM: number;
  obstacleSetbacks: Array<{
    id: RoofObstacleId;
    labelAr: string;
    heightM: number;
    recommendedSetbackM: number;
    noteAr: string;
  }>;
}

export function calculateInterRowSpacing(params: {
  lat: number;
  tiltDeg: number;
  panelLengthM?: number;
  obstacles?: RoofObstacleId[];
}): InterRowSpacingResult {
  const absLat = Math.abs(params.lat || 31.9539);
  const winterSunElevDeg = Number((90 - absLat - 23.44).toFixed(1)); // ~34.6° Amman Dec 21 noon
  const tiltRad = (params.tiltDeg * Math.PI) / 180;
  const elevRad = (Math.max(15, winterSunElevDeg) * Math.PI) / 180;
  const panelLengthM = params.panelLengthM ?? 2.278;

  const rowVerticalHeightM = Number((panelLengthM * Math.sin(tiltRad)).toFixed(2));
  const horizontalShadowM = Number((rowVerticalHeightM / Math.tan(elevRad)).toFixed(2));
  const recommendedClearGapM = Number(Math.max(0.75, horizontalShadowM).toFixed(2));
  const rowPitchM = Number(
    (panelLengthM * Math.cos(tiltRad) + recommendedClearGapM).toFixed(2)
  );

  const selectedObstacles = params.obstacles ?? ['parapet', 'water_tank'];
  const obstacleSetbacks = ROOF_OBSTACLE_OPTIONS.filter((o) =>
    selectedObstacles.includes(o.id)
  ).map((o) => ({
    id: o.id,
    labelAr: o.labelAr,
    heightM: o.typicalHeightM,
    recommendedSetbackM: Number((o.typicalHeightM * 1.8).toFixed(2)),
    noteAr: o.setbackNoteAr,
  }));

  return {
    winterSunElevDeg,
    panelTiltDeg: params.tiltDeg,
    panelLengthM,
    rowVerticalHeightM,
    horizontalShadowM,
    recommendedClearGapM,
    rowPitchM,
    obstacleSetbacks,
  };
}

export type BomCategoryId = 'core' | 'structure' | 'fasteners' | 'electrical_earthing';

export interface GranularBomItem {
  lineNo: number;
  category: BomCategoryId;
  categoryAr: string;
  itemNameAr: string;
  specAr: string;
  quantity: number | string;
  unitAr: string;
  notesAr: string;
  estimatedTotalJod: number;
}

export interface GranularBomReport {
  steelGrade: 'SS 316 Marine Grade' | 'SS 304 Stainless Steel';
  dcCableMm2: 4 | 6 | 10 | 16;
  acCableMm2: number;
  earthingTargetOhm: '< 2 Ω (مصانع)' | '< 5 Ω (قياسي)';
  rowCount: number;
  panelsPerRow: number;
  items: GranularBomItem[];
  totalEstimatedMaterialsJod: number;
}

export function generateGranularBom(params: {
  systemSizeKwp: number;
  panelCount: number;
  panelWattage: number;
  inverterCapacityKw: number;
  batteryKwh: number;
  architecture: SystemArchitecture;
  sector: SectorType;
  roofStructureType: RoofStructureType;
  governorate: GovernorateData;
  tiltDeg: number;
  stringsCount: number;
  pvModule: PvModuleBrandSpec;
  inverter: InverterBrandSpec;
  battery: BatteryBrandSpec | null;
  dcCableLengthM?: number;
  acCableLengthM?: number;
  dcCableMm2Override?: 4 | 6 | 10 | 16;
  acCableMm2Override?: number;
  dcVoltageDropPct?: number;
  acVoltageDropPct?: number;
  dcBreakerAmp?: 32 | 40;
  ballastKgPerLeg?: number;
}): GranularBomReport {
  const {
    systemSizeKwp,
    panelCount,
    panelWattage,
    inverterCapacityKw,
    batteryKwh,
    architecture,
    sector,
    roofStructureType,
    governorate,
    tiltDeg,
    stringsCount,
    pvModule,
    inverter,
    battery,
  } = params;

  const isCoastal = governorate.isCoastalMarine || governorate.id === 'aqaba';
  const steelGrade: GranularBomReport['steelGrade'] = isCoastal
    ? 'SS 316 Marine Grade'
    : 'SS 304 Stainless Steel';
  const dcCableMm2: 4 | 6 | 10 | 16 = params.dcCableMm2Override ?? 6;
  const acCableMm2 =
    params.acCableMm2Override ??
    (systemSizeKwp <= 5 ? 6 : systemSizeKwp <= 15 ? 10 : systemSizeKwp <= 35 ? 16 : 25);
  const dcVoltageDropPct = params.dcVoltageDropPct ?? 0.7;
  const acVoltageDropPct = params.acVoltageDropPct ?? 1.4;
  const dcBreakerAmp: 32 | 40 = params.dcBreakerAmp ?? (panelWattage >= 650 ? 40 : 32);
  const ballastKgPerLeg = params.ballastKgPerLeg ?? Math.max(45, Math.ceil((55 * Math.pow(governorate.designWindKmh / 130, 2)) / 5) * 5);

  const earthingTargetOhm: GranularBomReport['earthingTargetOhm'] =
    sector === 'industrial' ? '< 2 Ω (مصانع)' : '< 5 Ω (قياسي)';

  const rowCount = panelCount <= 6 ? 1 : panelCount <= 16 ? 2 : Math.ceil(panelCount / 8);
  const panelsPerRow = Math.ceil(panelCount / rowCount);

  // Exact fastener & clamp engineering quantities
  const midClampsQty = Math.max(0, (panelCount - rowCount) * 2);
  const endClampsQty = rowCount * 4;
  const structuralBoltSetsQty = Math.max(24, panelCount * 6);
  const concreteOrAnchorPoints = Math.max(6, Math.ceil(panelCount * 1.25));
  // 2 conductors (+ & -) per run from array to inverter
  const dcRunOneWayM = Math.max(5, Math.round(params.dcCableLengthM ?? 25));
  const dcCableMeters = Math.max(40, Math.round(stringsCount * dcRunOneWayM * 2 + panelCount * 1.2));
  const mc4PairsQty = Math.max(2, stringsCount * 2 + 2);
  const acCableMeters = Math.max(5, Math.round(params.acCableLengthM ?? (sector === 'industrial' ? 40 : 25)));
  const conduitMeters = Math.round(dcCableMeters * 0.45 + acCableMeters);
  const groundingLugsQty = rowCount * 2 + 2;

  // Pricing estimates in JOD
  const panelsTotalJod = Math.round(panelCount * panelWattage * pvModule.pricePerWattJod);
  const inverterTotalJod = Math.round(
    inverterCapacityKw * inverter.estimatedPricePerKwJod +
      (architecture !== 'on_grid' ? 220 : 0)
  );
  const batteryTotalJod =
    architecture !== 'on_grid' && battery && batteryKwh > 0
      ? Math.round(batteryKwh * battery.pricePerKwhJod)
      : 0;

  const structureRate =
    roofStructureType === 'concrete'
      ? 45
      : roofStructureType === 'ground'
        ? 62
        : roofStructureType === 'tile'
          ? 58
          : 38;
  const structureCostJod = Math.round(systemSizeKwp * structureRate);
  const midClampCostJod = Math.round(midClampsQty * (isCoastal ? 1.85 : 1.35));
  const endClampCostJod = Math.round(endClampsQty * (isCoastal ? 1.95 : 1.45));
  const boltsCostJod = Math.round(structuralBoltSetsQty * (isCoastal ? 0.85 : 0.55));
  const baseFixingCostJod = Math.round(
    concreteOrAnchorPoints * (roofStructureType === 'concrete' ? 10 : 8)
  );
  const dcCableCostJod = Math.round(
    dcCableMeters * (dcCableMm2 >= 10 ? 1.85 : dcCableMm2 === 6 ? 1.35 : 1.05)
  );
  const mc4CostJod = Math.round(mc4PairsQty * 4.5);
  const dcBoxCostJod = Math.round(145 + stringsCount * 38);
  const acBoxCostJod = Math.round(systemSizeKwp > 5 ? 195 : 125);
  const acCableCostJod = Math.round(acCableMeters * (acCableMm2 >= 16 ? 6.5 : acCableMm2 >= 10 ? 3.8 : 2.5));
  const conduitCostJod = Math.round(conduitMeters * 1.8);
  const earthingCostJod = sector === 'industrial' ? 240 : 120;

  const structureSpec =
    roofStructureType === 'sandwich_panel'
      ? 'سكك ألمنيوم قصيرة Mini Rails 6005-T5 + شريط عزل مطاطي EPDM ومشابك Standing Seam/Bi-Metal'
      : roofStructureType === 'tile'
        ? `خطافات قرميد ${steelGrade} + سكك ألمنيوم مؤكسد 6005-T5 (15–20µm)`
        : roofStructureType === 'ground'
          ? `هيكل أرضي HDG ASTM A123 (≥85µm) سماكة C-Channel 2.5–3.0 ملم لمقاومة رياح ${governorate.designWindKmh} كم/س`
          : `حديد مجلفن على الساخن HDG ASTM A123 (≥85µm) مقاطع C-Channel سماكة 2.5 ملم بزاوية ميل ${tiltDeg}° (يُمنع استخدام 1.2–1.5 ملم)`;

  const fixingSpec =
    roofStructureType === 'concrete'
      ? `أوزان تثبيت خرسانية (${ballastKgPerLeg} كغم/رجل لسرعة رياح ${governorate.designWindKmh} كم/س) أو براغي تثبيت ${steelGrade} M10/M12 + مادة تثبيت كيميائي Hilti HIT-HY 200 + طبقتين بولي يوريثان مانع لتسرب المياه (يُمنع السيليكون)`
      : roofStructureType === 'sandwich_panel'
        ? 'براغي Self-Drilling Bi-Metal/SS304 على مدادات الصاج الرئيسية + وردات EPDM مانعة للتسرب'
        : `قواعد خرسانية عميقة + Anchor Bolts ${steelGrade} مع مادة تثبيت كيميائي Hilti HIT-HY 200 وعزل مائي متكامل`;

  const items: GranularBomItem[] = [
    {
      lineNo: 1,
      category: 'core',
      categoryAr: 'المكونات الرئيسية',
      itemNameAr: `ألواح شمسية ${pvModule.brand} (${panelWattage}W)`,
      specAr: `${pvModule.modelSeries} — ${pvModule.technologyAr} · ${pvModule.glassTypeAr} (${pvModule.standardsAr})`,
      quantity: panelCount,
      unitAr: 'لوح',
      notesAr: `توزع على ${stringsCount} سلسلة/سلاسل (${rowCount} صفوف × ${panelsPerRow} ألواح)`,
      estimatedTotalJod: panelsTotalJod,
    },
    {
      lineNo: 2,
      category: 'core',
      categoryAr: 'المكونات الرئيسية',
      itemNameAr: `عاكس (Inverter) ${inverter.brand}`,
      specAr: `${inverter.modelSeries} بقدرة ${inverterCapacityKw} kW (${inverterCapacityKw > 5 ? '3 فاز (3-Phase)' : '1 فاز'}) · Max DC ${inverter.maxDcInputVoltageV}V · ${
        architecture === 'on_grid' ? 'On-Grid' : architecture === 'hybrid' ? 'Hybrid <10ms' : 'Off-Grid'
      }`,
      quantity: 1,
      unitAr: 'جهاز',
      notesAr: `الوكيل في الأردن: ${inverter.jordanAgentsAr}`,
      estimatedTotalJod: inverterTotalJod,
    },
  ];

  if (architecture !== 'on_grid' && battery && batteryKwh > 0) {
    items.push({
      lineNo: 3,
      category: 'core',
      categoryAr: 'المكونات الرئيسية',
      itemNameAr: `بنك بطاريات ${battery.brand} (${batteryKwh} kWh)`,
      specAr: `${battery.modelSeries} · كيمياء ${battery.chemistry} (${battery.voltageClassAr}) · DoD ${battery.dodPct}% · ${battery.cycleLife} دورة`,
      quantity: Math.max(1, Math.round(batteryKwh / 5)),
      unitAr: 'وحدة (5 kWh)',
      notesAr: `ضمان ${battery.warrantyYears} سنوات — الوكيل: ${battery.jordanAgentsAr}`,
      estimatedTotalJod: batteryTotalJod,
    });
  }

  let nextNo = items.length + 1;
  items.push(
    {
      lineNo: nextNo++,
      category: 'structure',
      categoryAr: 'الهيكل والتثبيت',
      itemNameAr: 'هيكل تثبيت الألواح المعدني',
      specAr: structureSpec,
      quantity: 1,
      unitAr: `طقم (${panelCount} لوح)`,
      notesAr: `مصمم لمقاومة رياح ${governorate.designWindKmh} كم/س وفق STAAD.Pro مع تهوية 15–20 سم خلف الألواح`,
      estimatedTotalJod: structureCostJod,
    },
    {
      lineNo: nextNo++,
      category: 'structure',
      categoryAr: 'الهيكل والتثبيت',
      itemNameAr: 'نقاط التثبيت والخرسانة والمادة الكيميائية',
      specAr: fixingSpec,
      quantity: concreteOrAnchorPoints,
      unitAr: 'قاعدة/نقطة',
      notesAr: `إجمالي ثقل موازن تقديري للسطح المستوي: ${ballastKgPerLeg * concreteOrAnchorPoints} كغم`,
      estimatedTotalJod: baseFixingCostJod,
    },
    {
      lineNo: nextNo++,
      category: 'fasteners',
      categoryAr: 'البراغي والمرابط',
      itemNameAr: 'مرابط وسطية (Mid Clamps)',
      specAr: `ألمنيوم مؤكسد 6005-T5 طول 40–50 ملم + برغي Allen M8×45 (${steelGrade}) + T-Nut + وردة تأريض مسننة SS304`,
      quantity: midClampsQty,
      unitAr: 'حبة',
      notesAr: `عزم الشد المعتمد: 14–16 N·m (${isCoastal ? 'ترقية تلقائية SS316 للعقبة' : 'ستانلس SS304 مقاوم للصدأ'})`,
      estimatedTotalJod: midClampCostJod,
    },
    {
      lineNo: nextNo++,
      category: 'fasteners',
      categoryAr: 'البراغي والمرابط',
      itemNameAr: 'مرابط طرفية (End Clamps)',
      specAr: `ألمنيوم مؤكسد 6005-T5 بارتفاع 30/35 ملم + برغي Allen M8×35 (${steelGrade}) + Spring Washer`,
      quantity: endClampsQty,
      unitAr: 'حبة',
      notesAr: '4 مرابط طرفية لكل صف لضمان عدم انزلاق الألواح الطرفية',
      estimatedTotalJod: endClampCostJod,
    },
    {
      lineNo: nextNo++,
      category: 'fasteners',
      categoryAr: 'البراغي والمرابط',
      itemNameAr: 'براغي تجميع الهيكل والصواميل',
      specAr: `${steelGrade} قياس ${
        sector === 'industrial' ? 'M12×35' : 'M10×25/30'
      } سداسي + صامولة Hex/Nyloc + Flat Washer + Spring Washer`,
      quantity: structuralBoltSetsQty,
      unitAr: 'طقم برغي',
      notesAr: `عزم الشد الهندسي: ${sector === 'industrial' ? '40–45 N·m' : '25–30 N·m'} بمفتاح العزم (Torque Wrench)`,
      estimatedTotalJod: boltsCostJod,
    },
    {
      lineNo: nextNo++,
      category: 'electrical_earthing',
      categoryAr: 'الكوابل والحماية والتأريض',
      itemNameAr: `كابلات شمسية PV1-F / H1Z2Z2-K (${dcCableMm2}mm²)`,
      specAr: `كابل PV1-F / H1Z2Z2-K معتمد TÜV نحاس مقصدر معزول XLPO مزدوج (أحمر + / أسود -) مقطع ${dcCableMm2} ملم² (≥ 6mm²)`,
      quantity: dcCableMeters,
      unitAr: 'متر',
      notesAr: `مسار ذهاب ${dcRunOneWayM}م · هبوط الجهد المحسوب ${dcVoltageDropPct}% (< 1% IEC 60364) · مرابط UV سوداء`,
      estimatedTotalJod: dcCableCostJod,
    },
    {
      lineNo: nextNo++,
      category: 'electrical_earthing',
      categoryAr: 'الكوابل والحماية والتأريض',
      itemNameAr: 'موصلات MC4 الأصلية (Stäubli) وأداة الكبس المعيارية',
      specAr: 'موصلات Stäubli MC4 الأصلية IP68 (ذكر + أنثى) + إلزامية الكبس باستخدام أداة الكبس المعيارية (MC4 Crimping Tool)',
      quantity: mc4PairsQty,
      unitAr: 'زوج',
      notesAr: 'يُحظر الكبس بالزردية العادية لمنع ارتفاع المقاومة والحرائق؛ تُرفع أسفل الإطار بعيداً عن الماء',
      estimatedTotalJod: mc4CostJod,
    },
    {
      lineNo: nextNo++,
      category: 'electrical_earthing',
      categoryAr: 'الكوابل والحماية والتأريض',
      itemNameAr: `لوحة حماية التيار المستمر (DC Box · 2-Pole 1000V ${dcBreakerAmp}A)`,
      specAr: `صندوق IP66 + قاطع تيار مستمر 2-Pole بجهد 1000V DC وتيار ${dcBreakerAmp}A + فيوزات 15–20A + مانع صواعق DC SPD Type 2${
        sector === 'industrial' ? ' + Rapid Shutdown' : ''
      }`,
      quantity: 1,
      unitAr: 'لوحة',
      notesAr: 'تُركب مع حلقات تنقيط (Drip Loops) في مكان مظلل بجانب العاكس',
      estimatedTotalJod: dcBoxCostJod,
    },
    {
      lineNo: nextNo++,
      category: 'electrical_earthing',
      categoryAr: 'الكوابل والحماية والتأريض',
      itemNameAr: 'لوحة حماية التيار المتردد (AC Box + SPD Type 2)',
      specAr: `صندوق IP65 + قاطع Schneider/ABB/Hager (${inverterCapacityKw > 5 ? '3 فاز (3-Phase)' : '1 فاز'}) + مانع صواعق AC SPD Type 2 + قاطع تسرب RCCB + مرحل حماية جهد وتردد`,
      quantity: 1,
      unitAr: 'لوحة',
      notesAr: 'تضم قاطع عزل خارجي (AC Isolator) بجانب عداد التوزيع للوصول السريع',
      estimatedTotalJod: acBoxCostJod,
    },
    {
      lineNo: nextNo++,
      category: 'electrical_earthing',
      categoryAr: 'الكوابل والحماية والتأريض',
      itemNameAr: `كابل تيار متردد (AC Cable ${acCableMm2}mm²)`,
      specAr: `كابل نحاسي معزول XLPE/PVC (${inverterCapacityKw > 5 ? '4×' : '3×'}${acCableMm2} ملم²) من العاكس إلى اللوحة الرئيسية`,
      quantity: acCableMeters,
      unitAr: 'متر',
      notesAr: `مسافة ${acCableMeters}م · هبوط الجهد ${acVoltageDropPct}% (< 2% IEC 60364) لتفادي فصل العاكس (> 253V) ظهراً`,
      estimatedTotalJod: acCableCostJod,
    },
    {
      lineNo: nextNo++,
      category: 'electrical_earthing',
      categoryAr: 'الكوابل والحماية والتأريض',
      itemNameAr: 'مواسير ومسارات حماية الكوابل',
      specAr:
        sector === 'industrial' || systemSizeKwp >= 15
          ? 'جسر كوابل مجلفن على الساخن (HDG Cable Tray) + مواسير EMT/IMC بمسار منفصل لـ DC عن AC'
          : 'مواسير PVC ثقيل مقاوم للشمس (UV-PVC 25mm) / EMT مع فصل مسار DC عن AC',
      quantity: conduitMeters,
      unitAr: 'متر',
      notesAr: 'تثبيت كل 1 متر بمرابط مجلفنة مع فواصل تمدد حراري',
      estimatedTotalJod: conduitCostJod,
    },
    {
      lineNo: nextNo++,
      category: 'electrical_earthing',
      categoryAr: 'الكوابل والحماية والتأريض',
      itemNameAr: 'منظومة التأريض الشاملة (Earthing System)',
      specAr: `قضيب نحاسي 16ملم × 1.5م + منهول فحص + كابل تأريض نحاس ${
        sector === 'industrial' ? '35' : '16'
      } ملم² + ${groundingLugsQty} قطعة Grounding Lugs + وردات SS304 مسننة`,
      quantity: 1,
      unitAr: 'منظومة كاملة',
      notesAr: `مقاومة الأرضي المطلوبة للفحص: ${earthingTargetOhm}`,
      estimatedTotalJod: earthingCostJod,
    }
  );

  if (architecture !== 'on_grid' && batteryKwh > 0) {
    const isHighVoltage =
      battery?.voltageArchitecture === 'HV' ||
      (!battery && inverter.id === 'huawei_fusionsolar');
    const batCableMm2 = isHighVoltage ? 6 : batteryKwh >= 15 ? 35 : 25;
    const dcBreakerAmp = isHighVoltage ? 40 : batteryKwh >= 15 ? 200 : 125;

    items.push(
      {
        lineNo: nextNo++,
        category: 'electrical_earthing',
        categoryAr: 'التخزين والحماية الهجينة',
        itemNameAr: isHighVoltage
          ? `كابل البطارية عالي الجهد HV (${batCableMm2}mm²) + وحدة فصل BDU`
          : `كابل البطارية LV 48V (${batCableMm2}mm²) + قاطع حماية (${dcBreakerAmp}A)`,
        specAr: isHighVoltage
          ? `كابل DC قياسي ${batCableMm2} ملم² (جهد 350–450V · تيار منخفض) + قاطع BDU ثنائي القطب ${dcBreakerAmp}A 1000VDC + كابل اتصال CAN معزول`
          : `كابل نحاس مرن عالي الجودة مقطع ${batCableMm2}–50 ملم² (≤ 2 متر) + قاطع DC Breaker / NH Fuse بقدرة ${dcBreakerAmp}A + كابل اتصال BMS CAT6 معزول (CAN/RS485)`,
        quantity: 1,
        unitAr: 'طقم ربط بطارية',
        notesAr: isHighVoltage
          ? 'فقد حراري I²R أقل > 90% مع إلزامية عزل BDU قبل الصيانة · ضبط SOC Cutoff 20%/10%'
          : 'ضبط On-Grid SOC Cutoff عند 20% و Blackout SOC عند 10% للحفاظ على الضمان',
        estimatedTotalJod: isHighVoltage ? 95 : 135,
      },
      {
        lineNo: nextNo++,
        category: 'electrical_earthing',
        categoryAr: 'التخزين والحماية الهجينة',
        itemNameAr: 'لوحة التحويل والتأريض الهجينة (Manual Bypass I-0-II / ATS + N-PE)',
        specAr:
          'مفتاح Bypass يدوي (I-0-II) لفصل العاكس عند الصيانة + كونتاكتورين مع Interlock + مؤقت زمني 5–10 ثوانٍ + خاصية ربط N-PE Bonding في وضع الجزيرة',
        quantity: 1,
        unitAr: 'لوحة ATS/Bypass',
        notesAr: 'يمنع جهد المحايد العائم (80–110V) ويحمي الغسالات والسخانات عند انقطاع الشبكة',
        estimatedTotalJod: 165,
      }
    );
  }

  const totalEstimatedMaterialsJod = items.reduce((s, i) => s + i.estimatedTotalJod, 0);

  return {
    steelGrade,
    dcCableMm2,
    acCableMm2,
    earthingTargetOhm,
    rowCount,
    panelsPerRow,
    items,
    totalEstimatedMaterialsJod,
  };
}

export interface HybridBatteryEngineeringResult {
  voltageArchitecture: 'LV' | 'HV';
  criticalLoadKw: number;
  backupEnergyKwh: number;
  autonomyDays: number;
  dodPct: number;
  roundTripEfficiencyPct: number;
  requiredNominalKwh: number;
  recommendedModulesCount5Kwh: number;
  selectedBankNominalKwh: number;
  selectedBankAh51V: number;
  peakDischargeCurrent48V: number;
  hvPeakCurrent400V: number;
  moduleContinuousCurrent05C: number;
  totalBankContinuousCurrent05C: number;
  cRateSafe: boolean;
  recommendedChargeCurrentA: number;
  batteryCableMm2: 6 | 25 | 35 | 50;
  batteryDcBreakerA: 40 | 125 | 200;
  lvCableRangeAr: string;
  hvCableRangeAr: string;
  recommendedArchitecture: 'LV' | 'HV';
  recommendedArchitectureReasonAr: string;
  onGridSocCutoffPct: number;
  offGridSocCutoffPct: number;
}

export function calculateHybridBatteryEngineering(params: {
  criticalPeakLoadKw: number;
  nightlyOrBackupEnergyKwh: number;
  autonomyDays?: number;
  dodPct?: number;
  conversionEfficiencyPct?: number;
  voltageArchitecture?: 'LV' | 'HV';
  systemSizeKwp?: number;
}): HybridBatteryEngineeringResult {
  const voltageArchitecture: 'LV' | 'HV' = params.voltageArchitecture ?? 'LV';
  const criticalLoadKw = Math.max(1, params.criticalPeakLoadKw);
  const backupEnergyKwh = Math.max(1, params.nightlyOrBackupEnergyKwh);
  const autonomyDays = Math.max(0.5, Math.min(3, params.autonomyDays ?? 1));
  const dodPct = params.dodPct ?? (voltageArchitecture === 'HV' ? 95 : 90);
  const conversionEfficiencyPct =
    params.conversionEfficiencyPct ?? (voltageArchitecture === 'HV' ? 96 : 92);

  const dod = dodPct / 100;
  const eff = conversionEfficiencyPct / 100;
  const requiredNominalKwh = Number(
    ((backupEnergyKwh * autonomyDays) / (dod * eff)).toFixed(2)
  );

  // Peak discharge currents comparison: LV (48V/51.2V) vs HV (~400V bus)
  const lvEff = 0.92;
  const hvEff = 0.96;
  const peakDischargeCurrent48V = Number(
    ((criticalLoadKw * 1000) / (48 * lvEff)).toFixed(1)
  );
  const hvPeakCurrent400V = Number(
    ((criticalLoadKw * 1000) / (400 * hvEff)).toFixed(1)
  );

  const moduleKwh = 5.12;
  const moduleContinuousCurrent05C = 50; // 100Ah * 0.5C = 50A (~2.5 kW per 5.12kWh LV module)
  const modulesForEnergy = Math.ceil(requiredNominalKwh / moduleKwh);
  const modulesForCRate =
    voltageArchitecture === 'HV'
      ? Math.ceil(criticalLoadKw / 2.5)
      : Math.ceil(peakDischargeCurrent48V / moduleContinuousCurrent05C);
  const recommendedModulesCount5Kwh = Math.max(1, modulesForEnergy, modulesForCRate);

  const selectedBankNominalKwh = Number(
    (recommendedModulesCount5Kwh * moduleKwh).toFixed(2)
  );
  const selectedBankAh51V = Math.round((selectedBankNominalKwh * 1000) / 51.2);
  const totalBankContinuousCurrent05C =
    recommendedModulesCount5Kwh * moduleContinuousCurrent05C;
  const cRateSafe =
    voltageArchitecture === 'HV' || totalBankContinuousCurrent05C >= peakDischargeCurrent48V;
  const recommendedChargeCurrentA =
    voltageArchitecture === 'HV'
      ? Math.round(hvPeakCurrent400V)
      : Math.round(selectedBankAh51V * 0.5);

  const batteryCableMm2: 6 | 25 | 35 | 50 =
    voltageArchitecture === 'HV'
      ? 6
      : peakDischargeCurrent48V > 160
        ? 50
        : peakDischargeCurrent48V > 105
          ? 35
          : 25;
  const batteryDcBreakerA: 40 | 125 | 200 =
    voltageArchitecture === 'HV' ? 40 : peakDischargeCurrent48V > 105 ? 200 : 125;

  const isLargeProject =
    (params.systemSizeKwp ?? 0) >= 15 || selectedBankNominalKwh >= 20 || criticalLoadKw >= 12;
  const recommendedArchitecture: 'LV' | 'HV' = isLargeProject ? 'HV' : 'LV';
  const recommendedArchitectureReasonAr = isLargeProject
    ? `بما أن قدرة المشروع أو بنك التخزين (${selectedBankNominalKwh} kWh / حمل ${criticalLoadKw} kW) تقع ضمن النطاق الكبير، يُوصى بالجهد العالي (HV) لتخفيض التيار (${hvPeakCurrent400V}A مقابل ${peakDischargeCurrent48V}A) ورفع الكفاءة فوق 95% وتقليل سماكة الكابلات والفواقد الحرارية.`
    : `بما أن المنظومة منزلية ضمن النطاق السكني (${selectedBankNominalKwh} kWh)، يُوصى بالجهد المنخفض (LV 48V) لتحقيق أقل تكلفة استثمارية في الأردن (165–210 د.أ/kWh)، وأمان كامل تحت 60V، ومرونة عالية للتوسعة على التوازي (توليفة Deye + Pylontech/Deye).`;

  return {
    voltageArchitecture,
    criticalLoadKw,
    backupEnergyKwh,
    autonomyDays,
    dodPct,
    roundTripEfficiencyPct: conversionEfficiencyPct,
    requiredNominalKwh,
    recommendedModulesCount5Kwh,
    selectedBankNominalKwh,
    selectedBankAh51V,
    peakDischargeCurrent48V,
    hvPeakCurrent400V,
    moduleContinuousCurrent05C,
    totalBankContinuousCurrent05C,
    cRateSafe,
    recommendedChargeCurrentA,
    batteryCableMm2,
    batteryDcBreakerA,
    lvCableRangeAr: peakDischargeCurrent48V > 150 ? '35 – 50 ملم²' : '25 – 35 ملم²',
    hvCableRangeAr: '4 – 6 ملم²',
    recommendedArchitecture,
    recommendedArchitectureReasonAr,
    onGridSocCutoffPct: 20,
    offGridSocCutoffPct: 10,
  };
}


