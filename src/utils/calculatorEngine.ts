import {
  ClimatePatternInsights,
  DAYS_IN_MONTH,
  DynamicEngineeringRecommendation,
  GovernorateData,
  HouseholdConsumptionPatternId,
  InputMode,
  JORDAN_GOVERNORATES,
  JORDAN_MONTH_NAMES_AR,
  JORDAN_UTILITIES,
  LOAD_PROFILE_OPTIONS,
  LoadProfileId,
  MountingType,
  PanelWattage,
  PeakConsumptionPeriodId,
  ROOF_OBSTACLE_OPTIONS,
  RoofObstacleId,
  RoofStructureType,
  SeasonProfileId,
  SectorType,
  UtilityCompanyData,
  UtilityComplianceEvaluation,
  buildDynamicPatternRecommendation,
  computeClimatePatternInsights,
  evaluateUtilityCompliance,
  getHouseholdPatternOption,
  resolveEffectivePatternDaytimePct,
  resolveSiteWinterMinTempC,
} from '../data/jordanSolarData';
import {
  JORDAN_INVERTERS_CATALOG,
  JORDAN_PV_MODULES_CATALOG,
  type BatteryBrandSpec,
  type InverterBrandSpec,
  type PvModuleBrandSpec,
} from '../data/jordanEquipmentCatalog';
import {
  SolarMarketPriceIndex,
  getActiveSolarMarketIndex,
} from '../data/marketPriceIndex';
import type { ShadingSimulationUserState } from './solarShadingSimulation';
import {
  EngineeringAssumptionsResult,
  PanelTechnologyId,
  calculatePlaneOfArrayOrientation,
  computeEngineeringAssumptions,
  getPanelTechnologyPreset,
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
  annualMeanTempC?: number | null;
  monthlyAmbientTempC?: number[] | null;
  annualDustImpactPct?: number | null;
  pm10UgM3?: number | null;
  dustUgM3?: number | null;
  csfPct?: number | null;
  elevationM?: number | null;
}

export interface SolarCalculationInput {
  mode: 'bill' | 'kwh';
  value: number; // JOD if mode === 'bill', kWh if mode === 'kwh'
  auxiliaryFeesJod?: number; // Non-energy fees (municipal waste, TV, rural fils)
  psh: number; // Peak Sun Hours for selected Jordanian governorate
  specificIrradiationPoaKwhM2?: number; // Annual POA irradiation on tilted plane (kWh/m²/yr)
  sector: SectorType;
  mounting: MountingType;
  panelWattage?: number; // Default 610W
  effectivePrOverride?: number;
  pureSystemPrOverride?: number;
  coverageTargetPct?: number; // 40..100%
  billingScheme?: BillingScheme;
  selfConsumptionRatioPct?: number;
  systemArchitecture?: SystemArchitecture;
  batteryKwh?: number;
  contractualPhase?: '1_phase' | '3_phase';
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
  paybackYears: number | null;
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

export interface FinancialAssumptionsConfig {
  discountRatePct?: number;
  inflationRatePct?: number;
  tariffEscalationPct?: number;
  annualDegradationPct?: number;
  annualOmPerKwpJod?: number;
}

export interface CalculatorInput {
  inputMode: InputMode;
  monthlyBillJod: number;
  auxiliaryFeesJod?: number; // Optional non-energy bill charges (waste/TV/rural)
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
  householdPattern?: HouseholdConsumptionPatternId;
  peakConsumptionPeriod?: PeakConsumptionPeriodId;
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
  panelTempCoeffPmaxPctPerC?: number; // e.g., -0.36%/°C baseline (-0.30%/°C N-Type, -0.20%/°C Thin-Film)
  panelTechnology?: PanelTechnologyId;
  panelNoctC?: number; // Datasheet NOCT (°C), typically 44–48°C
  seasonMode?: SeasonProfileId;
  householdSize?: number;
  tiltOptimizationMode?: 'annual' | 'winter' | 'summer';
  usesMicroInvertersOrOptimizers?: boolean;
  cellSummerMaxTempC?: number; // e.g., 65°C
  cableLossPct?: number; // Wiring loss (calculated dynamically from cable lengths when omitted)
  inverterLossPct?: number; // Inverter loss (default 2.5%)
  dustLossPct?: number; // Soiling loss (defaults to governorate.dustImpactPct)
  mismatchLossPct?: number; // Mismatch loss (2.0% string, 0.5% micro-inverters/optimizers)
  availabilityLossPct?: number; // Availability loss (default 1.2%)
  azimuthDeg?: number;
  tiltDeg?: number;
  shadingLossPct?: number;
  shadingSimConfig?: ShadingSimulationUserState;
  availableRoofAreaM2?: number | null;
  siteLocation?: SiteLocationInfo | null;
  financialAssumptions?: FinancialAssumptionsConfig;
}

export interface YearlyCashFlowPoint {
  year: number;
  yearLabel: string;
  panelEfficiencyPct: number;
  annualSavingsJod: number;
  cumulativeSavingsJod: number;
  cumulativeIdealSavingsJod: number;
  discountedCumulativeSavingsJod: number;
  systemCostBaselineJod: number;
  netPositionJod: number;
  discountedNetPositionJod: number;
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
  paybackYears: number | null;
  discountedPaybackYears: number | null;
  npv25YearsJod: number;
  irrPercent: number | null;
  totalSavings25YearsJod: number;
}

export interface OnGridVsHybridComparison {
  onGridCostAvgJod: number;
  onGridPaybackYears: number | null;
  onGridAnnualSavingsJod: number;
  onGridSelfSufficiencyPct: number;
  hybridCostAvgJod: number;
  hybridPaybackYears: number | null;
  hybridAnnualSavingsJod: number;
  hybridBatteryKwh: number;
  hybridSelfSufficiencyPct: number;
  hybridBackupAutonomyHours: number;
  costDeltaJod: number;
  paybackDeltaYears: number | null;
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

export interface IndividualStringCheck {
  stringNo: number;
  panelsCount: number;
  assignedMppt: number;
  vocWinterV: number;
  vmpSummerV: number;
  vmpStcV: number;
  impA: number;
  iscA: number;
  isVocValid: boolean;
  isMpptMinValid: boolean;
  isMpptMaxValid: boolean;
  isValid: boolean;
  errorsAr: string[];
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
  mpptCount: number;
  maxMpptCurrentA: number;
  maxMpptIscA: number;
  maxDcInputPowerKw: number;
  isPowerWithinInverterLimit: boolean;
  maxPowerAlertAr: string | null;
  pvImpA: number;
  pvIscA: number;
  stringsPerMppt: number;
  totalImpPerMpptA: number;
  totalIscPerMpptA: number;
  isCurrentWithinMpptLimit: boolean;
  isIscWithinLimit: boolean;
  currentAlertAr: string | null;
  iscAlertAr: string | null;
  numberOfStrings: number;
  recommendedPanelsPerString: number;
  autoRecommendedPanelsPerString: number;
  minMpptPanelsPerString: number;
  maxSafePanelsPerString: number;
  impossibleStringWindow: boolean;
  impossibleWindowAlertAr: string | null;
  hasUnevenStringSplit: boolean;
  stringDivisionLabelAr: string;
  unevenStringWarningAr: string | null;
  stringDetails: IndividualStringCheck[];
  invalidStringsCount: number;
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
  dcAcRatio: number;
  dcAcStatus: 'optimal' | 'underloaded' | 'high_overload';
  dcAcAlertAr: string | null;
  overallDesignCompliant: boolean;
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
  utilityCompliance: UtilityComplianceEvaluation;
  panelWattage: PanelWattage;
  performanceRatio: number; // Combined yield factor = orientationFactor * pureSystemPr
  pureSystemPr: number; // Dynamic 7-loss IEC 61724 PR = 1 - totalLossesPct/100
  pureSystemPrPct: number;
  specificYieldPoaKwhPerKwp: number; // Incident POA irradiation H_POA (kWh/m²/yr)
  calibratedSpecificYieldKwhPerKwp: number; // Net output kWh/kWp/yr = H_POA × pureSystemPr
  pvgisDeviationPct: number; // |calibrated - PVGIS| / PVGIS * 100
  gsaDeviationPct: number; // |calibrated - GSA| / GSA * 100
  billingScheme: BillingScheme;
  loadProfileId: LoadProfileId;
  householdPattern: HouseholdConsumptionPatternId;
  peakConsumptionPeriod?: PeakConsumptionPeriodId;
  seasonMode: SeasonProfileId;
  climatePatternInsights: ClimatePatternInsights;
  usesMicroInvertersOrOptimizers: boolean;
  selfConsumptionRatioPct: number;
  monthlyDaytimeDirectKwh: number;
  monthlyNighttimeOrGridKwh: number;
  dynamicEngineeringRecommendation: DynamicEngineeringRecommendation;
  coverageTargetPct: number;
  systemArchitecture: SystemArchitecture;
  contractualPhase: '1_phase' | '3_phase';
  phaseMismatchAlertAr: string | null;
  phaseContractStatusAr: string;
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
  simplePaybackYears: number | null;
  discountedPaybackYears: number | null;
  discountedPaybackYear: number | null;
  breakEvenYear: number | null;
  treesEquivalent: number;
  npv25YearsJod: number;
  irrPercent: number | null;
  lcoeJodPerKwh: number;
  lcoeFilsPerKwh: number;
  twentyFiveYearNetProfitJod: number;
  roi25YearsPercentage: number;
  annualRoiPct: number;
  year25EfficiencyPct: number;
  totalDegradationImpactJod: number;
  marketPriceIndex: SolarMarketPriceIndex;
  cashFlow25Years: YearlyCashFlowPoint[];
  sensitivityScenarios: SensitivityScenario[];
}

const DEFAULT_SOLAR_PR = 0.793; // Amman dynamic 7-loss baseline (used only when no governorate PR supplied)
const ANNUAL_DEGRADATION_RATE = 0.005; // 0.5% annual panel degradation
const BASE_TARIFF_ESCALATION = 0.02; // Conservative 2% annual tariff/consumption drift
const INFLATION_RATE = 0.025; // 2.5% Jordan O&M & equipment CPI inflation baseline
const DISCOUNT_RATE = 0.06; // 6.0% real WACC / opportunity cost of capital
const ANNUAL_OM_PER_KWP_JOD = 12; // 12 JOD / kWp / year (washing & preventive maintenance)
const INVERTER_REPLACEMENT_PER_KW_JOD = 115; // Year 12 inverter replacement cost per kW (110-120 JOD contingency margin)
const BATTERY_REPLACEMENT_PER_KWH_JOD = 140; // Year 10-12 LiFePO4 battery refresh cost per kWh

export function finiteOr(val: unknown, fallback: number): number {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : fallback;
  }
  if (typeof val === 'string' && val.trim().length > 0) {
    const parsed = Number(val);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}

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
  const safeKwh = Math.max(0, finiteOr(kwh, 0));
  const fixedFees = sector === 'industrial' ? 15.0 : sector === 'commercial' ? 5.0 : 2.5;
  if (safeKwh <= 0) return fixedFees;
  let energyCost = 0;

  if (sector === 'residential_subsidized') {
    if (safeKwh <= 300) {
      energyCost = safeKwh * 0.05;
    } else if (safeKwh <= 600) {
      energyCost = 300 * 0.05 + (safeKwh - 300) * 0.1;
    } else {
      energyCost = 300 * 0.05 + 300 * 0.1 + (safeKwh - 600) * 0.2;
    }
  } else if (sector === 'residential_unsubsidized') {
    if (safeKwh <= 1000) {
      energyCost = safeKwh * 0.12;
    } else {
      energyCost = 1000 * 0.12 + (safeKwh - 1000) * 0.15;
    }
  } else if (sector === 'industrial') {
    // Medium/Small Industrial Tariff in Jordan (~110-125 fils/kWh)
    if (safeKwh <= 5000) {
      energyCost = safeKwh * 0.11;
    } else {
      energyCost = 5000 * 0.11 + (safeKwh - 5000) * 0.125;
    }
  } else {
    // Commercial
    if (safeKwh <= 2000) {
      energyCost = safeKwh * 0.12;
    } else {
      energyCost = 2000 * 0.12 + (safeKwh - 2000) * 0.152;
    }
  }

  return Number((energyCost + fixedFees).toFixed(2));
}

// 2. حساب الاستهلاك (kWh) عكسياً من قيمة الفاتورة بالدينار الأردني (مع خصم الرسوم الثابتة والإضافية غير الكهربائية)
export function calculateKwhFromBill(
  billJod: number,
  sector: SectorType,
  auxiliaryFeesJod = 0
): number {
  const safeBill = Math.max(0, finiteOr(billJod, 0));
  const safeAux = Math.max(0, finiteOr(auxiliaryFeesJod, 0));
  const fixedFees = sector === 'industrial' ? 15.0 : sector === 'commercial' ? 5.0 : 2.5;
  const netBill = Math.max(0, safeBill - fixedFees - safeAux);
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
  if (systemSizeKwp < 3) {
    raw = { baseRate: 585, minRate: 555, maxRate: 615 };
  } else if (systemSizeKwp <= 5) {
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

  // EMRC Jordan Net Billing: Split user's total monthly consumption (monthlyKwh) into direct daytime load vs nighttime/grid load
  const monthlyGenerationKwh = annualGenerationKwh / 12;
  const ratio = Math.max(0.15, Math.min(0.95, selfConsumptionRatioPct / 100));
  const daytimeConsumptionMonthlyKwh = monthlyKwh * ratio;
  const selfConsumedMonthlyKwh = Math.min(
    monthlyKwh,
    monthlyGenerationKwh,
    daytimeConsumptionMonthlyKwh
  );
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
  const performanceRatio = Math.max(0.25, Math.min(0.92, finiteOr(input.effectivePrOverride, DEFAULT_SOLAR_PR)));
  const pureSystemPr = Math.max(0.25, Math.min(0.92, finiteOr(input.pureSystemPrOverride, performanceRatio)));
  const safePsh = Math.max(2.5, Math.min(8.5, finiteOr(input.psh, 5.45)));
  const specificPoaIrradiation =
    typeof input.specificIrradiationPoaKwhM2 === 'number' &&
    Number.isFinite(input.specificIrradiationPoaKwhM2) &&
    input.specificIrradiationPoaKwhM2 > 100
      ? input.specificIrradiationPoaKwhM2
      : safePsh * 365 * 1.11;
  const effectivePoaDailyPsh = specificPoaIrradiation / 365;
  const panelWatt = Math.max(250, Math.min(900, finiteOr(input.panelWattage, 610)));
  const coverageRatio = Math.max(0.3, Math.min(1.0, finiteOr(input.coverageTargetPct, 100) / 100));
  const billingScheme: BillingScheme = input.billingScheme ?? 'net_billing';
  const systemArchitecture: SystemArchitecture = input.systemArchitecture ?? 'on_grid';
  const safeInputValue = Math.max(0, finiteOr(input.value, 0));
  const auxFees = Math.max(0, finiteOr(input.auxiliaryFeesJod, 0));

  const monthlyKwh = Math.max(
    50,
    Math.min(
      5000000,
      input.mode === 'bill'
        ? calculateKwhFromBill(safeInputValue, input.sector, auxFees)
        : Math.round(safeInputValue)
    )
  );

  const monthlyBillJod =
    input.mode === 'bill'
      ? Math.max(2.5, Number(Math.max(0, safeInputValue - auxFees).toFixed(2)))
      : calculateBillFromKwh(monthlyKwh, input.sector);

  const targetDailyKwh = (monthlyKwh * coverageRatio) / 30;
  const offGridMargin = systemArchitecture === 'off_grid' ? 1.15 : 1.0;
  const rawKwp = (targetDailyKwh * offGridMargin) / Math.max(0.5, effectivePoaDailyPsh * pureSystemPr);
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
    ? Math.max(0, finiteOr(input.batteryKwh, getRecommendedBatteryKwh(systemSizeKwp, monthlyKwh, systemArchitecture)))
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
  // Up to 5 kW AC (6.0 kWp DC at DC/AC <= 1.20) fits 1-Phase; above 5 kW AC requires 3-Phase
  const isThreePhaseRequired = systemArchitecture !== 'off_grid' && inverterCapacityKw > 5.0;
  const needs1PTo3PUpgrade = isThreePhaseRequired && input.contractualPhase !== '3_phase';
  const threePhaseUpgrade = needs1PTo3PUpgrade ? 320 : 0;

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
    systemArchitecture === 'off_grid'
      ? 100
      : Math.max(10, Math.min(96, finiteOr(input.selfConsumptionRatioPct, defaultSelfRatio)));

  const annualGenerationKwh = Math.round(systemSizeKwp * specificPoaIrradiation * pureSystemPr);
  const billingCalc = computeNetBillingAnnualSavings({
    monthlyKwh,
    monthlyBillJod,
    annualGenerationKwh,
    sector: input.sector,
    billingScheme,
    selfConsumptionRatioPct: selfRatio,
    systemArchitecture,
  });

  const yr1OmJod = Math.round(systemSizeKwp * ANNUAL_OM_PER_KWP_JOD);
  const yr1NetSavingsJod = billingCalc.annualSavingsJod - yr1OmJod;
  const paybackYears =
    yr1NetSavingsJod > 0
      ? Number((estimatedCostAvgJod / yr1NetSavingsJod).toFixed(1))
      : null;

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

function calculateIrr(initialOutflow: number, annualInflows: number[]): number | null {
  if (!Number.isFinite(initialOutflow) || initialOutflow <= 0 || annualInflows.length === 0) {
    return null;
  }
  const totalInflow = annualInflows.reduce((s, v) => s + (Number.isFinite(v) ? v : 0), 0);
  if (totalInflow <= 0) return null;

  const evalNpv = (rate: number): number => {
    let npv = -initialOutflow;
    for (let i = 0; i < annualInflows.length; i++) {
      npv += annualInflows[i] / Math.pow(1 + rate, i + 1);
    }
    return npv;
  };

  let low = -0.35;
  let high = 1.5;
  const fLow = evalNpv(low);
  const fHigh = evalNpv(high);

  // Ensure a valid bracket exists (fLow >= 0 >= fHigh for monotonic DCF)
  if (!Number.isFinite(fLow) || !Number.isFinite(fHigh)) return null;
  if (fLow < 0 && fHigh < 0) return null; // Never recovers capital even at -35% IRR
  if (fLow > 0 && fHigh > 0) return 150.0; // Exceeds 150% upper search bound

  for (let iter = 0; iter < 60; iter++) {
    const mid = (low + high) / 2;
    const npvMid = evalNpv(mid);
    if (Math.abs(npvMid) < 1e-4) {
      low = mid;
      high = mid;
      break;
    }
    if (npvMid > 0) {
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
  batteryReplacementYear: number = 12,
  inflationRate: number = INFLATION_RATE,
  discountRate: number = DISCOUNT_RATE,
  annualDegradationRate: number = ANNUAL_DEGRADATION_RATE,
  annualOmPerKwpJod: number = ANNUAL_OM_PER_KWP_JOD,
  hybridInverterExtraCostJod: number = 0
) {
  const safeCapex = Math.max(1, finiteOr(initialCostJod, 1));
  const safeDiscount = Math.max(0.005, Math.min(0.25, finiteOr(discountRate, DISCOUNT_RATE)));
  const safeInflation = Math.max(0, Math.min(0.15, finiteOr(inflationRate, INFLATION_RATE)));
  const safeDegradation = Math.max(0, Math.min(0.03, finiteOr(annualDegradationRate, ANNUAL_DEGRADATION_RATE)));
  const safeOmPerKwp = Math.max(0, finiteOr(annualOmPerKwpJod, ANNUAL_OM_PER_KWP_JOD));
  const safeEscalation = Math.max(-0.05, Math.min(0.15, finiteOr(escalationRate, BASE_TARIFF_ESCALATION)));

  const cashFlow: YearlyCashFlowPoint[] = [
    {
      year: 0,
      yearLabel: 'السنة 0',
      panelEfficiencyPct: 100,
      annualSavingsJod: 0,
      cumulativeSavingsJod: 0,
      cumulativeIdealSavingsJod: 0,
      discountedCumulativeSavingsJod: 0,
      systemCostBaselineJod: safeCapex,
      netPositionJod: -safeCapex,
      discountedNetPositionJod: -safeCapex,
      generationKwh: 0,
      omCostJod: 0,
      replacementCostJod: 0,
      annualCostWithoutSolarJod: 0,
      annualCostWithSolarJod: safeCapex,
      cumulativeCostWithoutSolarJod: 0,
      cumulativeCostWithSolarJod: safeCapex,
    },
  ];

  let cumulativeSavings = 0;
  let cumulativeIdealSavings = 0;
  let discountedCumulativeSavings = 0;
  let cumulativeCostWithoutSolar = 0;
  let cumulativeCostWithSolar = safeCapex;
  let npv = -safeCapex;
  let pvTotalCosts = safeCapex;
  let pvTotalEnergyKwh = 0;
  const annualInflows: number[] = [];
  let breakEvenYear: number | null = null;
  let simplePaybackYears: number | null = null;
  let discountedPaybackYear: number | null = null;
  let discountedPaybackYears: number | null = null;

  const activeMarketIndex = getActiveSolarMarketIndex();
  const baseAnnualOmCost = Math.round(systemSizeKwp * safeOmPerKwp);
  const baseYear12InverterCost = Math.round(
    inverterCapacityKw * activeMarketIndex.year12InverterReservePerKwJod +
      (hasBatteries ? Math.max(0, hybridInverterExtraCostJod) : 0)
  );
  const baseBatteryRefreshCost =
    hasBatteries && batteryKwh > 0
      ? Math.round(batteryKwh * BATTERY_REPLACEMENT_PER_KWH_JOD * activeMarketIndex.batteryFactor)
      : 0;

  for (let year = 1; year <= 25; year++) {
    const degradationFactor = Math.pow(1 - safeDegradation, year - 1);
    const panelEfficiencyPct = Number((degradationFactor * 100).toFixed(1));
    const tariffFactor = Math.pow(1 + safeEscalation, year - 1);
    const inflationFactor = Math.pow(1 + safeInflation, year - 1);
    const discountFactor = Math.pow(1 + safeDiscount, year);

    const maintenanceCost = Math.round(baseAnnualOmCost * inflationFactor);
    const inverterReplacement =
      year === 12 ? Math.round(baseYear12InverterCost * inflationFactor) : 0;
    const batteryRefresh =
      year === batteryReplacementYear ? Math.round(baseBatteryRefreshCost * inflationFactor) : 0;
    const totalReplacementCost = inverterReplacement + batteryRefresh;

    const yearGenKwh = Math.round(annualGenerationKwh * degradationFactor);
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

    const prevCumSavings = cumulativeSavings;
    const prevDiscountedCum = discountedCumulativeSavings;

    // Signed cash flow includes escalated savings minus inflated O&M & equipment replacements
    const netYearSavings = Math.round(grossSavings - maintenanceCost - totalReplacementCost);
    const netIdealYearSavings = Math.round(idealGrossSavings - maintenanceCost - totalReplacementCost);
    const discountedYearSavings = netYearSavings / discountFactor;

    cumulativeSavings += netYearSavings;
    cumulativeIdealSavings += netIdealYearSavings;
    discountedCumulativeSavings += discountedYearSavings;
    annualInflows.push(netYearSavings);
    npv += discountedYearSavings;

    // LCOE accumulators (Levelized Cost of Energy in JOD/kWh)
    pvTotalCosts += (maintenanceCost + totalReplacementCost) / discountFactor;
    pvTotalEnergyKwh += yearGenKwh / discountFactor;

    if (breakEvenYear === null && cumulativeSavings >= safeCapex && netYearSavings > 0) {
      breakEvenYear = year;
      const shortfall = safeCapex - prevCumSavings;
      const frac = Math.max(0, Math.min(1, shortfall / Math.max(1, netYearSavings)));
      simplePaybackYears = Number(((year - 1) + frac).toFixed(1));
    }

    if (
      discountedPaybackYear === null &&
      discountedCumulativeSavings >= safeCapex &&
      discountedYearSavings > 0
    ) {
      discountedPaybackYear = year;
      const dShortfall = safeCapex - prevDiscountedCum;
      const dFrac = Math.max(0, Math.min(1, dShortfall / Math.max(1e-6, discountedYearSavings)));
      discountedPaybackYears = Number(((year - 1) + dFrac).toFixed(1));
    }

    cashFlow.push({
      year,
      yearLabel: `سنة ${year}`,
      panelEfficiencyPct,
      annualSavingsJod: netYearSavings,
      cumulativeSavingsJod: cumulativeSavings,
      cumulativeIdealSavingsJod: cumulativeIdealSavings,
      discountedCumulativeSavingsJod: Math.round(discountedCumulativeSavings),
      systemCostBaselineJod: safeCapex,
      netPositionJod: cumulativeSavings - safeCapex,
      discountedNetPositionJod: Math.round(discountedCumulativeSavings - safeCapex),
      generationKwh: yearGenKwh,
      omCostJod: maintenanceCost,
      replacementCostJod: totalReplacementCost,
      annualCostWithoutSolarJod: annualWithoutSolar,
      annualCostWithSolarJod: annualWithSolar,
      cumulativeCostWithoutSolarJod: cumulativeCostWithoutSolar,
      cumulativeCostWithSolarJod: cumulativeCostWithSolar,
    });
  }

  const lcoeJodPerKwh =
    pvTotalEnergyKwh > 0 ? Number((pvTotalCosts / pvTotalEnergyKwh).toFixed(4)) : 0;

  return {
    cashFlow,
    npv25YearsJod: Math.round(npv),
    irrPercent: calculateIrr(safeCapex, annualInflows),
    breakEvenYear,
    simplePaybackYears,
    discountedPaybackYear,
    discountedPaybackYears,
    lcoeJodPerKwh,
    lcoeFilsPerKwh: Math.round(lcoeJodPerKwh * 1000),
    totalSavings25YearsJod: cumulativeSavings,
    year25EfficiencyPct: cashFlow[cashFlow.length - 1]?.panelEfficiencyPct ?? 88.7,
    totalDegradationImpactJod: Math.max(0, cumulativeIdealSavings - cumulativeSavings),
    annualOmCost: baseAnnualOmCost,
    year12InverterCost: Math.round(baseYear12InverterCost * Math.pow(1 + safeInflation, 11)),
    year12BatteryCost: Math.round(
      baseBatteryRefreshCost * Math.pow(1 + safeInflation, Math.max(0, batteryReplacementYear - 1))
    ),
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
  const vocStcV = Math.max(1, Math.min(120, finiteOr(input.vocStc, 51.8)));
  // Normalize coefficient whether caller passes -0.25 (%/°C) or -0.0025 (decimal/°C)
  const absRaw = Math.abs(finiteOr(input.tCoeffVocPctPerC, -0.25));
  const tCoeffDecimal = -(absRaw <= 0.02 ? absRaw : absRaw / 100);
  const tCoeffVocPctPerC = Number((tCoeffDecimal * 100).toFixed(3));
  const tMinSiteC = Math.max(-30, Math.min(45, finiteOr(input.tMinSiteC, -2)));
  const inverterMaxDcVoltageV = Math.max(100, Math.min(2000, finiteOr(input.inverterMaxDcVoltageV, 1000)));
  const panelsPerString = Math.max(1, Math.min(100, Math.round(finiteOr(input.panelsPerString, 10))));

  // Core equation at full double precision first to prevent O(N) cumulative rounding drift across string length N:
  // V_oc_max = V_oc_stc * [1 + (T_coeff_Voc * (T_min_site - 25))]
  const rawVocMaxPerPanelV = vocStcV * (1 + tCoeffDecimal * (tMinSiteC - 25));
  const vocMaxPerPanelV = Number(rawVocMaxPerPanelV.toFixed(2));
  const stringVocMaxV = Number((panelsPerString * rawVocMaxPerPanelV).toFixed(1));

  // 2% engineering headroom below Inverter Max DC Limit for safe string sizing
  const maxSafePanelsPerString = Math.max(
    1,
    Math.floor((inverterMaxDcVoltageV * 0.98) / Math.max(1e-6, rawVocMaxPerPanelV))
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

function resolveInverterCurrentAndMpptLimits(
  inverterId: string | undefined,
  isThreePhaseSystem: boolean
): { maxMpptCurrentA: number; maxMpptIscA: number; mpptCount: number; maxDcOverloadPct: number } {
  const defaultCurrent = isThreePhaseSystem ? 22 : 16;
  const defaultIsc = isThreePhaseSystem ? 30 : 20;
  const defaultCount = 2;
  const defaultOverloadPct = 135;
  if (!inverterId || inverterId === 'auto' || inverterId === 'custom') {
    return {
      maxMpptCurrentA: defaultCurrent,
      maxMpptIscA: defaultIsc,
      mpptCount: defaultCount,
      maxDcOverloadPct: defaultOverloadPct,
    };
  }
  switch (inverterId) {
    case 'huawei_fusionsolar':
      return {
        maxMpptCurrentA: isThreePhaseSystem ? 26 : 13.5,
        maxMpptIscA: isThreePhaseSystem ? 36 : 18,
        mpptCount: 2,
        maxDcOverloadPct: 150,
      };
    case 'sungrow_sg_sh':
      return {
        maxMpptCurrentA: isThreePhaseSystem ? 25 : 16,
        maxMpptIscA: isThreePhaseSystem ? 34 : 20,
        mpptCount: 2,
        maxDcOverloadPct: 150,
      };
    case 'goodwe_solis':
      return {
        maxMpptCurrentA: 16,
        maxMpptIscA: 20,
        mpptCount: 2,
        maxDcOverloadPct: 150,
      };
    case 'sma_sunny':
      return {
        maxMpptCurrentA: isThreePhaseSystem ? 20 : 15,
        maxMpptIscA: isThreePhaseSystem ? 30 : 20,
        mpptCount: 2,
        maxDcOverloadPct: 150,
      };
    case 'deye_hybrid':
      return {
        maxMpptCurrentA: isThreePhaseSystem ? 26 : 16,
        maxMpptIscA: isThreePhaseSystem ? 34 : 22,
        mpptCount: 2,
        maxDcOverloadPct: 130,
      };
    case 'growatt_solis':
      return {
        maxMpptCurrentA: isThreePhaseSystem ? 20 : 16,
        maxMpptIscA: isThreePhaseSystem ? 26 : 20,
        mpptCount: 2,
        maxDcOverloadPct: 140,
      };
    default:
      return {
        maxMpptCurrentA: defaultCurrent,
        maxMpptIscA: defaultIsc,
        mpptCount: defaultCount,
        maxDcOverloadPct: defaultOverloadPct,
      };
  }
}

export function calculateDynamicElectricalDesign(params: {
  panelCount: number;
  panelWattage: number;
  systemSizeKwp: number;
  inverterCapacityKw: number;
  isThreePhaseSystem: boolean;
  tMinSiteC: number;
  cellSummerMaxTempC?: number;
  inverterBrandId?: string;
  pvModuleBrandId?: string;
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
  const invCatalog = params.inverterBrandId
    ? JORDAN_INVERTERS_CATALOG.find((i) => i.id === params.inverterBrandId)
    : undefined;
  const pvCatalog = params.pvModuleBrandId
    ? JORDAN_PV_MODULES_CATALOG.find((p) => p.id === params.pvModuleBrandId)
    : undefined;

  const panelCount = Math.max(1, Math.round(finiteOr(params.panelCount, 6)));
  const panelWattage = Math.max(250, Math.min(900, finiteOr(params.panelWattage, pvCatalog?.recommendedWattage ?? 610)));
  const systemSizeKwp = Math.max(0.5, finiteOr(params.systemSizeKwp, (panelCount * panelWattage) / 1000));
  const inverterCapacityKw = Math.max(1, finiteOr(params.inverterCapacityKw, 5));
  const isThreePhaseSystem = params.isThreePhaseSystem;
  const tMinSiteC = Math.max(-20, Math.min(25, finiteOr(params.tMinSiteC, -2)));
  const cellSummerMaxTempC = Math.max(40, Math.min(85, finiteOr(params.cellSummerMaxTempC, 65)));
  const vocStc = Math.max(25, Math.min(85, finiteOr(params.vocStc, pvCatalog?.vocStc ?? 51.8)));
  const vmpStc = Math.max(20, Math.min(75, finiteOr(params.vmpStc, pvCatalog?.vmpStc ?? 43.4)));
  const betaVocPctPerC = finiteOr(params.betaVocPctPerC, pvCatalog?.betaVocPctPerC ?? -0.25);
  const betaVmpPctPerC = finiteOr(params.betaVmpPctPerC, pvCatalog?.betaVmpPctPerC ?? -0.34);
  const panelsPerStringOverride = params.panelsPerStringOverride;
  const dcCableLengthM = finiteOr(params.dcCableLengthM, 25);
  const acCableLengthM = finiteOr(params.acCableLengthM, 20);

  const inverterMaxDcLimitV = Math.max(
    250,
    finiteOr(
      params.inverterMaxDcLimitOverrideV,
      invCatalog
        ? isThreePhaseSystem
          ? invCatalog.maxDcInputVoltageV
          : invCatalog.maxDcInputVoltage1P_V
        : isThreePhaseSystem
          ? 1000
          : 600
    )
  );
  const mpptMinV = Math.max(
    60,
    finiteOr(
      params.mpptMinV,
      invCatalog
        ? isThreePhaseSystem
          ? invCatalog.mpptMinV_3P
          : invCatalog.mpptMinV_1P
        : isThreePhaseSystem
          ? 160
          : 90
    )
  );
  const mpptMaxV = Math.max(
    mpptMinV + 50,
    finiteOr(
      params.mpptMaxV,
      invCatalog
        ? isThreePhaseSystem
          ? invCatalog.mpptMaxV_3P
          : invCatalog.mpptMaxV_1P
        : isThreePhaseSystem
          ? 850
          : 550
    )
  );

  // Compute baseline per-panel Dynamic Voc_max & Vmp_hot at full precision first (avoids O(N) string drift)
  const tCoeffVocDecimal = -(
    Math.abs(betaVocPctPerC) <= 0.02 ? Math.abs(betaVocPctPerC) : Math.abs(betaVocPctPerC) / 100
  );
  const rawVocColdPerPanel = vocStc * (1 + tCoeffVocDecimal * (tMinSiteC - 25));
  const baseVocCheck = calculateDynamicVocMax({
    vocStc,
    tCoeffVocPctPerC: betaVocPctPerC,
    tMinSiteC,
    panelsPerString: 1,
    inverterMaxDcVoltageV: inverterMaxDcLimitV,
  });
  const vocColdPerPanel = baseVocCheck.vocMaxPerPanelV;
  const maxSafePanelsPerString = baseVocCheck.maxSafePanelsPerString;

  const absBetaVmp = Math.abs(betaVmpPctPerC) <= 0.02 ? Math.abs(betaVmpPctPerC) * 100 : Math.abs(betaVmpPctPerC);
  const rawVmpHotPerPanel = Math.max(
    10,
    vmpStc * (1 - (absBetaVmp / 100) * (cellSummerMaxTempC - 25))
  );
  const vmpHotPerPanel = Number(rawVmpHotPerPanel.toFixed(2));

  const minMpptPanelsPerString = Math.max(
    1,
    Math.ceil(mpptMinV / Math.max(1, rawVmpHotPerPanel))
  );

  const impossibleStringWindow = minMpptPanelsPerString > maxSafePanelsPerString;
  const impossibleWindowAlertAr = impossibleStringWindow
    ? `تعارض كهربائي حرج: نافذة MPPT تتطلب ${minMpptPanelsPerString} لوح كحد أدنى صيفاً بينما حد الجهد البارد V_dc,max لا يسمح بأكثر من ${maxSafePanelsPerString} لوح شتاءً! هذا اللوح والعاكس غير متوافقين معاً.`
    : null;

  let autoStrings = Math.max(1, Math.ceil(panelCount / maxSafePanelsPerString));
  let autoRecommendedPanelsPerString = Math.max(1, Math.ceil(panelCount / autoStrings));

  if (
    autoRecommendedPanelsPerString * rawVmpHotPerPanel < mpptMinV &&
    autoStrings > 1 &&
    Math.ceil(panelCount / (autoStrings - 1)) * rawVocColdPerPanel <= inverterMaxDcLimitV
  ) {
    // Ensure hot Vmp stays safely above mpptMinV if possible without exceeding String Voltage Limit
    autoStrings -= 1;
    autoRecommendedPanelsPerString = Math.ceil(panelCount / autoStrings);
  }

  let numberOfStrings = autoStrings;
  let recommendedPanelsPerString = autoRecommendedPanelsPerString;

  if (panelsPerStringOverride && Number.isFinite(panelsPerStringOverride) && panelsPerStringOverride > 0) {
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
  const totalStringVmpHotV = Number((recommendedPanelsPerString * rawVmpHotPerPanel).toFixed(1));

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

  // MPPT Current, Isc, Max DC Power Input & DC/AC Ratio Validation (IEC 62548)
  const rawPvImpA = panelWattage / Math.max(25, vmpStc);
  const rawPvIscA = rawPvImpA * 1.065;
  const pvImpA = Number(rawPvImpA.toFixed(2));
  const pvIscA = Number(rawPvIscA.toFixed(2));
  const { maxMpptCurrentA, maxMpptIscA, mpptCount, maxDcOverloadPct } =
    resolveInverterCurrentAndMpptLimits(params.inverterBrandId, isThreePhaseSystem);
  const stringsPerMppt = Math.max(1, Math.ceil(numberOfStrings / mpptCount));
  const totalImpPerMpptA = Number((rawPvImpA * stringsPerMppt).toFixed(1));
  const totalIscPerMpptA = Number((rawPvIscA * stringsPerMppt).toFixed(1));
  const isCurrentWithinMpptLimit = totalImpPerMpptA <= maxMpptCurrentA + 0.3;
  const isIscWithinLimit = totalIscPerMpptA <= maxMpptIscA + 0.2;
  const currentAlertAr = !isCurrentWithinMpptLimit
    ? `تحذير تيار دخل MPPT: تيار التشغيل (${totalImpPerMpptA}A عند ${stringsPerMppt} سلسلة/MPPT) يتجاوز حد الدخل التشغيلي للعاكس (${maxMpptCurrentA}A لكل MPPT) مما يسبب قصاً للتيار (Current Clipping).`
    : null;
  const iscAlertAr = !isIscWithinLimit
    ? `تحذير سلامة Isc: تيار القصر الأقصى على مدخل MPPT (${totalIscPerMpptA}A) يتجاوز حد الحماية Isc_max للعاكس (${maxMpptIscA}A) وفق معيار IEC 62548.`
    : null;

  const maxDcInputPowerKw = Number(((inverterCapacityKw * maxDcOverloadPct) / 100).toFixed(2));
  const isPowerWithinInverterLimit = systemSizeKwp <= maxDcInputPowerKw + 0.05;
  const maxPowerAlertAr = !isPowerWithinInverterLimit
    ? `تحذير تجاوز قدرة الدخل القصوى للعاكس: قدرة الألواح (${systemSizeKwp} kWp) تتجاوز سقف التحميل المسموح (${maxDcInputPowerKw} kWp / ${maxDcOverloadPct}% من ${inverterCapacityKw} kW AC).`
    : null;

  const dcAcRatio = Number((systemSizeKwp / Math.max(0.5, inverterCapacityKw)).toFixed(2));
  const dcAcStatus: DynamicElectricalDesignResult['dcAcStatus'] =
    dcAcRatio > 1.3
      ? 'high_overload'
      : dcAcRatio < 0.85
        ? 'underloaded'
        : 'optimal';
  const dcAcAlertAr =
    dcAcStatus === 'high_overload'
      ? `تحذير نسبة DC/AC المرتفعة (${dcAcRatio}): تجاوز نسبة التحميل 1.30 يؤدي إلى قص الإنتاج ظهراً (Inverter Clipping) في أيام الربيع الصافية؛ يُوصى بترقية سعة العاكس.`
      : dcAcStatus === 'underloaded'
        ? `ملاحظة نسبة DC/AC المنخفضة (${dcAcRatio}): العاكس أكبر من سعة الألواح، ما يخفض كفاءة الحمل الجزئي صباحاً ومساءً.`
        : null;

  // IEC 60364 Copper Resistivity rho = 0.0178 Ohm·mm²/m (operating temp ~50-60°C factor ~0.021)
  const rhoCopperHot = 0.021;
  const safeDcLen = Math.max(2, Math.min(250, Math.round(dcCableLengthM)));
  const safeAcLen = Math.max(2, Math.min(250, Math.round(acCableLengthM)));

  const dcStringCurrentA = Number(pvImpA.toFixed(1));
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

  const dcBreakerAmp: 32 | 40 = pvIscA * 1.56 > 24 || panelWattage >= 650 ? 40 : 32;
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
      const vmpHotV = Number((n * rawVmpHotPerPanel).toFixed(1));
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

  // Validate EVERY individual string in the array (Phase 4)
  const stringDetails: IndividualStringCheck[] = [];
  let remainingPanels = panelCount;
  for (let sIdx = 1; sIdx <= numberOfStrings; sIdx++) {
    const count = Math.min(recommendedPanelsPerString, remainingPanels);
    remainingPanels = Math.max(0, remainingPanels - count);
    if (count <= 0) break;

    const assignedMppt = ((sIdx - 1) % mpptCount) + 1;
    const strVocCheck = calculateDynamicVocMax({
      vocStc,
      tCoeffVocPctPerC: betaVocPctPerC,
      tMinSiteC,
      panelsPerString: count,
      inverterMaxDcVoltageV: inverterMaxDcLimitV,
    });
    const strVmpHot = Number((count * rawVmpHotPerPanel).toFixed(1));
    const strVmpStc = Number((count * vmpStc).toFixed(1));
    const isVocValid = !strVocCheck.exceedsStringVoltageLimit;
    const isMpptMinValid = strVmpHot >= mpptMinV;
    const isMpptMaxValid = strVmpHot <= mpptMaxV;
    const errorsAr: string[] = [];
    if (!isVocValid) {
      errorsAr.push(
        `الجهد البارد ${strVocCheck.stringVocMaxV}V يتجاوز حد العاكس ${inverterMaxDcLimitV}V`
      );
    }
    if (!isMpptMinValid) {
      errorsAr.push(`جهد الصيف ${strVmpHot}V أقل من أدنى نافذة MPPT (${mpptMinV}V)`);
    }
    if (!isMpptMaxValid) {
      errorsAr.push(`جهد الصيف ${strVmpHot}V أعلى من سقف نافذة MPPT (${mpptMaxV}V)`);
    }
    stringDetails.push({
      stringNo: sIdx,
      panelsCount: count,
      assignedMppt,
      vocWinterV: strVocCheck.stringVocMaxV,
      vmpSummerV: strVmpHot,
      vmpStcV: strVmpStc,
      impA: pvImpA,
      iscA: pvIscA,
      isVocValid,
      isMpptMinValid,
      isMpptMaxValid,
      isValid: isVocValid && isMpptMinValid && isMpptMaxValid,
      errorsAr,
    });
  }
  const invalidStringsCount = stringDetails.filter((s) => !s.isValid).length;

  const overallDesignCompliant =
    isWithinInverterVocLimit &&
    isWithinMpptWindow &&
    isCurrentWithinMpptLimit &&
    isIscWithinLimit &&
    isPowerWithinInverterLimit &&
    !impossibleStringWindow &&
    invalidStringsCount === 0;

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
    mpptCount,
    maxMpptCurrentA,
    maxMpptIscA,
    maxDcInputPowerKw,
    isPowerWithinInverterLimit,
    maxPowerAlertAr,
    pvImpA,
    pvIscA,
    stringsPerMppt,
    totalImpPerMpptA,
    totalIscPerMpptA,
    isCurrentWithinMpptLimit,
    isIscWithinLimit,
    currentAlertAr,
    iscAlertAr,
    numberOfStrings,
    recommendedPanelsPerString,
    autoRecommendedPanelsPerString,
    minMpptPanelsPerString,
    maxSafePanelsPerString,
    impossibleStringWindow,
    impossibleWindowAlertAr,
    hasUnevenStringSplit,
    stringDivisionLabelAr,
    unevenStringWarningAr,
    stringDetails,
    invalidStringsCount,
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
    dcAcRatio,
    dcAcStatus,
    dcAcAlertAr,
    overallDesignCompliant,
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

  const invCatalog = input.inverterBrandId
    ? JORDAN_INVERTERS_CATALOG.find((i) => i.id === input.inverterBrandId)
    : undefined;
  const pvCatalog = input.pvModuleBrandId
    ? JORDAN_PV_MODULES_CATALOG.find((p) => p.id === input.pvModuleBrandId)
    : undefined;

  const defaultInverterLoss = invCatalog
    ? Number((100 - invCatalog.euroEfficiencyPct).toFixed(1))
    : 2.5;
  const selectedTechPreset = input.panelTechnology
    ? getPanelTechnologyPreset(input.panelTechnology)
    : undefined;
  const defaultTempCoeff = pvCatalog
    ? pvCatalog.betaPmaxPctPerC
    : selectedTechPreset
      ? selectedTechPreset.defaultTempCoeffPctPerC
      : -0.36;

  // Dynamic cable wiring loss based on actual DC/AC cable run distances (25m DC + 20m AC = 2.0% nominal)
  const effectiveDcLenInput = Math.max(2, Math.round(finiteOr(input.dcCableLengthM, 25)));
  const effectiveAcLenInput = Math.max(2, Math.round(finiteOr(input.acCableLengthM, 20)));
  const hasExplicitCableRun =
    typeof input.dcCableLengthM === 'number' || typeof input.acCableLengthM === 'number';
  const computedCableLossPct = hasExplicitCableRun
    ? Number(
        Math.max(
          0.7,
          Math.min(5.5, (effectiveDcLenInput / 25) * 0.8 + (effectiveAcLenInput / 20) * 1.2)
        ).toFixed(1)
      )
    : 2.0;

  const usesMicroInvertersOrOptimizers = Boolean(input.usesMicroInvertersOrOptimizers);
  const resolvedMismatchLossPct =
    input.mismatchLossPct ?? (usesMicroInvertersOrOptimizers ? 0.5 : 2.0);

  const siteAnnualMeanTempC =
    typeof input.siteLocation?.weather?.annualMeanTempC === 'number' &&
    Number.isFinite(input.siteLocation.weather.annualMeanTempC)
      ? input.siteLocation.weather.annualMeanTempC
      : governorate.avgAnnualAmbientTempC;
  const siteAnnualTempDeltaC = siteAnnualMeanTempC - governorate.avgAnnualAmbientTempC;
  const siteJulyAmbientTempC =
    Array.isArray(input.siteLocation?.weather?.monthlyAmbientTempC) &&
    input.siteLocation.weather.monthlyAmbientTempC.length === 12 &&
    Number.isFinite(input.siteLocation.weather.monthlyAmbientTempC[6])
      ? input.siteLocation.weather.monthlyAmbientTempC[6]
      : governorate.monthlyAmbientTempC[6];
  const siteDustLossPct =
    input.dustLossPct ??
    (typeof input.siteLocation?.weather?.annualDustImpactPct === 'number' &&
    Number.isFinite(input.siteLocation.weather.annualDustImpactPct)
      ? input.siteLocation.weather.annualDustImpactPct
      : governorate.dustImpactPct);

  const engineeringAssumptions = computeEngineeringAssumptions({
    latitudeDeg: input.siteLocation?.lat ?? governorate.lat,
    optimalTiltDeg: governorate.optimalTiltDeg,
    avgAnnualAmbientTempC: siteAnnualMeanTempC,
    avgDaytimeCellTempC: Number((governorate.avgDaytimeCellTempC + siteAnnualTempDeltaC).toFixed(1)),
    summerMaxAmbientTempC:
      input.siteLocation?.weather?.summerDesignMaxTempC ?? governorate.summerDesignTempC,
    julyAmbientTempC: siteJulyAmbientTempC,
    panelTechnology: input.panelTechnology,
    panelNoctC: input.panelNoctC,
    roofOrientationMode,
    mountingType: input.mountingType,
    roofStructureType: input.roofStructureType ?? 'concrete',
    tiltDeg: input.tiltDeg,
    azimuthDeg: input.azimuthDeg,
    panelTempCoeffPmaxPctPerC: input.panelTempCoeffPmaxPctPerC ?? defaultTempCoeff,
    cellSummerMaxTempC: input.cellSummerMaxTempC,
    cableLossPct: input.cableLossPct ?? computedCableLossPct,
    inverterLossPct: input.inverterLossPct ?? defaultInverterLoss,
    dustLossPct: siteDustLossPct,
    mismatchLossPct: resolvedMismatchLossPct,
    shadingLossPct,
    availabilityLossPct: input.availabilityLossPct ?? 1.2,
  });

  const azimuthDeg = engineeringAssumptions.activeAzimuthDeg;
  const tiltDeg = engineeringAssumptions.activeTiltDeg;
  const orientationFactor = engineeringAssumptions.orientationFactor;
  const pureSystemPr = engineeringAssumptions.pureSystemPr;
  const pureSystemPrPct = engineeringAssumptions.pureSystemPrPct;
  const effectivePr = engineeringAssumptions.effectivePr;
  // Incident Tilted Plane Irradiation (H_POA) from governorate's PVGIS/GSA optimal-tilt model
  // Keep unrounded continuous POA before multiplying by PR and kWp to eliminate double rounding drift
  const specificYieldPoaExact = governorate.annualOptimalPoaKwhM2 * orientationFactor;
  const specificYieldPoaKwhPerKwp = Math.round(specificYieldPoaExact);
  const calibratedSpecificYieldKwhPerKwp = Math.round(specificYieldPoaExact * pureSystemPr);
  const pvgisDeviationPct = Number(
    (
      (Math.abs(calibratedSpecificYieldKwhPerKwp - governorate.pvgisSpecificYieldKwhPerKwp) /
        Math.max(1, governorate.pvgisSpecificYieldKwhPerKwp)) *
      100
    ).toFixed(2)
  );
  const gsaDeviationPct = Number(
    (
      (Math.abs(calibratedSpecificYieldKwhPerKwp - governorate.gsaSpecificYieldKwhPerKwp) /
        Math.max(1, governorate.gsaSpecificYieldKwhPerKwp)) *
      100
    ).toFixed(2)
  );
  const panelTempCoeffPmaxPctPerC = engineeringAssumptions.panelTempCoeffPmaxPctPerC;
  const cellSummerMaxTempC = engineeringAssumptions.cellSummerMaxTempC;
  const summerPeakThermalLossPct = engineeringAssumptions.summerPeakThermalLossPct;
  const annualThermalLossPct = engineeringAssumptions.annualThermalLossPct;
  const orientationLossPct = engineeringAssumptions.orientationLossPct;

  const thermalPrBreakdown: ThermalAndPrBreakdown = {
    baseSystemPrPct: engineeringAssumptions.cleanNominalPrPct,
    baseNonThermalPrPct: Number((engineeringAssumptions.nonThermalSystemFactor * 100).toFixed(1)),
    panelTempCoeffPmaxPctPerC,
    cellSummerMaxTempC,
    summerPeakThermalLossPct,
    annualThermalLossPct,
    orientationLossPct,
    shadingLossPct: engineeringAssumptions.shadingLossPct,
    effectivePrPct: engineeringAssumptions.effectivePrPct,
  };

  const auxFeesJod = Math.max(0, finiteOr(input.auxiliaryFeesJod, 0));
  const baseInputValue =
    input.inputMode === 'bill'
      ? Math.max(2.5, finiteOr(input.monthlyBillJod, 120))
      : Math.max(50, finiteOr(input.monthlyKwh, 950));
  const provisionalKwh = Math.max(
    50,
    input.inputMode === 'bill'
      ? calculateKwhFromBill(baseInputValue, input.sector, auxFeesJod)
      : Math.round(baseInputValue)
  );
  const recommendedBattery = suggestBatteryCapacity(provisionalKwh, systemArchitecture);
  const hasBatteries = systemArchitecture === 'hybrid' || systemArchitecture === 'off_grid';
  const activeBatteryKwh = hasBatteries
    ? input.batteryKwh ?? recommendedBattery
    : 0;
  const batteryDodPct = input.batteryDodPct ?? 90;
  const batteryUsableKwh = computeBatteryUsableKwh(activeBatteryKwh, batteryDodPct);

  // Dynamic Load Profile & Standard Household Consumption Pattern Integration
  const isElectricHeaterOrDaytimeLoad =
    input.waterHeaterType === 'electric_heater' || Boolean(input.daytimeHeaterOrPump);
  const resolvedHouseholdPattern: HouseholdConsumptionPatternId =
    input.householdPattern ??
    (typeof input.selfConsumptionRatioPct === 'number' && input.selfConsumptionRatioPct >= 76
      ? 'empty_night'
      : input.loadProfileId === 'commercial_workshop' ||
          (typeof input.selfConsumptionRatioPct === 'number' && input.selfConsumptionRatioPct >= 58)
        ? 'active_day'
        : input.loadProfileId === 'residential_daytime' ||
            (typeof input.selfConsumptionRatioPct === 'number' && input.selfConsumptionRatioPct >= 40)
          ? 'balanced_high'
          : typeof input.selfConsumptionRatioPct === 'number' && input.selfConsumptionRatioPct <= 20
            ? 'night_heavy'
            : 'empty_day');
  const seasonMode: SeasonProfileId = input.seasonMode ?? 'annual_balanced';
  const climatePatternInsights = computeClimatePatternInsights(
    governorate.id,
    resolvedHouseholdPattern,
    input.peakConsumptionPeriod,
    input.householdSize
  );
  const householdPatternOption = getHouseholdPatternOption(resolvedHouseholdPattern);
  const patternEffectiveDayPct = resolveEffectivePatternDaytimePct(
    resolvedHouseholdPattern,
    input.peakConsumptionPeriod,
    seasonMode !== 'annual_balanced' || typeof input.householdSize === 'number'
      ? {
          seasonMode,
          governorateId: governorate.id,
          householdSize: input.householdSize,
        }
      : undefined
  );
  const defaultLoadProfileId: LoadProfileId =
    input.loadProfileId ??
    (input.sector === 'industrial' || input.sector === 'commercial'
      ? 'commercial_workshop'
      : householdPatternOption.mappedLoadProfileId);
  const selectedProfile =
    LOAD_PROFILE_OPTIONS.find((p) => p.id === defaultLoadProfileId) ?? LOAD_PROFILE_OPTIONS[0];

  const profileSelfConsumptionPct =
    input.householdPattern || input.peakConsumptionPeriod || seasonMode !== 'annual_balanced'
      ? input.sector === 'industrial'
        ? 82
        : patternEffectiveDayPct
      : defaultLoadProfileId === 'residential_evening'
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
      : Math.max(15, Math.min(95, finiteOr(input.selfConsumptionRatioPct, defaultSelfRatio)));

  const contractualPhase: '1_phase' | '3_phase' = input.contractualPhase ?? '1_phase';

  const core = calculateJordanSolarSystem({
    mode: input.inputMode,
    value: baseInputValue,
    auxiliaryFeesJod: input.inputMode === 'bill' ? auxFeesJod : 0,
    psh: governorate.psh,
    specificIrradiationPoaKwhM2: specificYieldPoaExact,
    sector: input.sector,
    mounting: input.mountingType,
    panelWattage: input.panelWattage,
    effectivePrOverride: effectivePr,
    pureSystemPrOverride: pureSystemPr,
    coverageTargetPct,
    billingScheme,
    selfConsumptionRatioPct,
    systemArchitecture,
    batteryKwh: activeBatteryKwh,
    contractualPhase,
  });

  const marketPriceIndex = getActiveSolarMarketIndex();
  const inverterCapacityKw = getStandardInverterSizeKw(core.systemSizeKwp);
  const dcAcRatio = Number((core.systemSizeKwp / Math.max(0.5, inverterCapacityKw)).toFixed(2));
  const isThreePhaseSystem = inverterCapacityKw > 5.0;
  const { baseRate: baseRatePerKwpJod } = getTieredOnGridPricingJod(
    core.systemSizeKwp,
    marketPriceIndex
  );

  // Evaluate Independent Utility Rules (JEPCO / IDECO / EDCO)
  const utilityCompliance = evaluateUtilityCompliance({
    utilityId: utility.id,
    sector: input.sector,
    systemSizeKwp: core.systemSizeKwp,
    inverterCapacityKw,
    contractualPhase,
    systemArchitecture,
  });

  const gridConnectionFeeJod = utilityCompliance.connectionFeeJod;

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
      : !isThreePhaseSystem
        ? 'single_phase_borderline'
        : 'three_phase_required';
  const threePhaseUpgradeCostJod = utilityCompliance.upgradeFeeJod;

  const phaseMismatchAlertAr =
    systemArchitecture !== 'off_grid' && utilityCompliance.requiresThreePhaseUpgrade
      ? `تعارض الطور التعاقدي: اشتراكك الحالي 1 فاز بينما قدرة العاكس المطلوبة (${inverterCapacityKw} kW / ${core.systemSizeKwp} kWp) تتجاوز سقف الربط أحادي الطور لدى ${utility.shortName} (${utility.technicalConstraints.singlePhaseMaxAcKw} kW AC). يجب تقديم معاملة ترقية العداد إلى 3 فاز (مخصص ${threePhaseUpgradeCostJod} د.أ) قبل التوصيل.`
      : null;

  const phaseContractStatusAr =
    systemArchitecture === 'off_grid'
      ? 'مستقل عن الشبكة (لا يخضع لقيود 1 فاز / 3 فاز)'
      : isThreePhaseSystem
        ? contractualPhase === '3_phase'
          ? `متطابق: اشتراكك 3 فاز يغطي عاكس ${inverterCapacityKw} kW (معفى من رسوم التحويل ${utility.meteringRequirements.meterUpgradeFee1PTo3PJod} د.أ)`
          : `يتطلب ترقية من 1 فاز إلى 3 فاز لدى ${utility.shortName} (+${threePhaseUpgradeCostJod} د.أ)`
        : contractualPhase === '3_phase'
          ? `يعمل على طور واحد متوازن من اشتراكك 3 فاز (${inverterCapacityKw} kW ≤ ${utility.technicalConstraints.singlePhaseMaxAcKw} kW)`
          : `متوافق تماماً مع اشتراك 1 فاز (عاكس ${inverterCapacityKw} kW ≤ ${utility.technicalConstraints.singlePhaseMaxAcKw} kW AC)`;

  // Annual Energy = Installed Capacity (kWp) × Exact Incident POA (kWh/m²) × Calculated 7-Loss PR
  const annualGenerationKwh = Math.round(
    core.systemSizeKwp * specificYieldPoaExact * pureSystemPr
  );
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

  // Compute On-Grid vs. Hybrid comparison snapshot independently (BUG-01 fix: each uses its own generation!)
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
    auxiliaryFeesJod: input.inputMode === 'bill' ? auxFeesJod : 0,
    psh: governorate.psh,
    specificIrradiationPoaKwhM2: specificYieldPoaKwhPerKwp,
    sector: input.sector,
    mounting: input.mountingType,
    panelWattage: input.panelWattage,
    effectivePrOverride: effectivePr,
    pureSystemPrOverride: pureSystemPr,
    coverageTargetPct,
    billingScheme,
    selfConsumptionRatioPct: onGridCompareRatio,
    systemArchitecture: 'on_grid',
    contractualPhase,
  });
  const onGridAnnualGenKwh = Math.round(
    onGridCore.systemSizeKwp * specificYieldPoaKwhPerKwp * pureSystemPr
  );
  const onGridSavings = computeNetBillingAnnualSavings({
    monthlyKwh: core.monthlyKwh,
    monthlyBillJod: core.monthlyBillJod,
    annualGenerationKwh: onGridAnnualGenKwh,
    sector: input.sector,
    billingScheme,
    selfConsumptionRatioPct: onGridCompareRatio,
    systemArchitecture: 'on_grid',
  });
  const onGridYr1NetSavings =
    onGridSavings.annualSavingsJod - Math.round(onGridCore.systemSizeKwp * ANNUAL_OM_PER_KWP_JOD);
  const onGridPaybackYears =
    onGridYr1NetSavings > 0
      ? Number((onGridCore.estimatedCostAvgJod / onGridYr1NetSavings).toFixed(1))
      : null;

  const hybridCompareBatteryKwh =
    systemArchitecture === 'hybrid' ? batteryKwh : recommendedBattery;
  const hybridCompareUsableKwh = computeBatteryUsableKwh(hybridCompareBatteryKwh, batteryDodPct);
  const hybridCompareRatio = Math.max(
    85,
    computeHybridSelfSufficiencyPct(core.monthlyKwh, hybridCompareUsableKwh, input.sector)
  );
  const hybridCore = calculateJordanSolarSystem({
    mode: input.inputMode,
    value: baseInputValue,
    auxiliaryFeesJod: input.inputMode === 'bill' ? auxFeesJod : 0,
    psh: governorate.psh,
    specificIrradiationPoaKwhM2: specificYieldPoaKwhPerKwp,
    sector: input.sector,
    mounting: input.mountingType,
    panelWattage: input.panelWattage,
    effectivePrOverride: effectivePr,
    pureSystemPrOverride: pureSystemPr,
    coverageTargetPct,
    billingScheme,
    selfConsumptionRatioPct: hybridCompareRatio,
    systemArchitecture: 'hybrid',
    batteryKwh: hybridCompareBatteryKwh,
    contractualPhase,
  });
  const hybridAnnualGenKwh = Math.round(
    hybridCore.systemSizeKwp * specificYieldPoaKwhPerKwp * pureSystemPr
  );
  const hybridSavings = computeNetBillingAnnualSavings({
    monthlyKwh: core.monthlyKwh,
    monthlyBillJod: core.monthlyBillJod,
    annualGenerationKwh: hybridAnnualGenKwh,
    sector: input.sector,
    billingScheme,
    selfConsumptionRatioPct: hybridCompareRatio,
    systemArchitecture: 'hybrid',
  });
  const hybridYr1NetSavings =
    hybridSavings.annualSavingsJod - Math.round(hybridCore.systemSizeKwp * ANNUAL_OM_PER_KWP_JOD);
  const hybridPaybackYears =
    hybridYr1NetSavings > 0
      ? Number((hybridCore.estimatedCostAvgJod / hybridYr1NetSavings).toFixed(1))
      : null;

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
    paybackDeltaYears:
      hybridPaybackYears !== null && onGridPaybackYears !== null
        ? Number(Math.max(0, hybridPaybackYears - onGridPaybackYears).toFixed(1))
        : null,
  };

  const monthlySavingsJod = Math.round((billingCalc.annualSavingsJod / 12) * 10) / 10;
  const postSolarMonthlyBillJod = Math.min(core.monthlyBillJod, billingCalc.postSolarMonthlyBillJod);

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
  const dcCableLengthM = Math.max(2, Math.round(finiteOr(input.dcCableLengthM, 25)));
  const acCableLengthM = Math.max(2, Math.round(finiteOr(input.acCableLengthM, 20)));
  const electricalDesign = calculateDynamicElectricalDesign({
    panelCount: core.panelCount,
    panelWattage: input.panelWattage,
    systemSizeKwp: core.systemSizeKwp,
    inverterCapacityKw,
    isThreePhaseSystem,
    tMinSiteC,
    cellSummerMaxTempC,
    inverterBrandId: input.inverterBrandId,
    pvModuleBrandId: input.pvModuleBrandId,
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

  const fin = input.financialAssumptions;
  const discountRateDec = finiteOr(fin?.discountRatePct, DISCOUNT_RATE * 100) / 100;
  const inflationRateDec = finiteOr(fin?.inflationRatePct, INFLATION_RATE * 100) / 100;
  const escalationRateDec = finiteOr(fin?.tariffEscalationPct, BASE_TARIFF_ESCALATION * 100) / 100;
  const degradationRateDec =
    finiteOr(
      fin?.annualDegradationPct,
      pvCatalog
        ? pvCatalog.annualDegradationPct
        : selectedTechPreset
          ? selectedTechPreset.degradationPctPerYear
          : ANNUAL_DEGRADATION_RATE * 100
    ) / 100;
  const annualOmPerKwp = finiteOr(fin?.annualOmPerKwpJod, ANNUAL_OM_PER_KWP_JOD);

  const baseSimulation = run25YearCashFlow(
    core.estimatedCostAvgJod,
    billingCalc.annualSavingsJod,
    core.systemSizeKwp,
    inverterCapacityKw,
    annualGenerationKwh,
    escalationRateDec,
    hasBatteries,
    batteryKwh,
    annualBillJod,
    batteryReplacementYear,
    inflationRateDec,
    discountRateDec,
    degradationRateDec,
    annualOmPerKwp,
    hybridInverterExtraCostJod
  );

  // Strictly report null when 25-year net cashflows fail to recover CapEx (no Year-1 naive fallback)
  const actualPaybackYears = baseSimulation.simplePaybackYears;

  const safePaybackForSplit = actualPaybackYears ?? 0;
  const paybackWholeYears = Math.floor(safePaybackForSplit);
  let paybackRemainingMonths = Math.round((safePaybackForSplit - paybackWholeYears) * 12);
  let adjustedWholeYears = paybackWholeYears;
  if (paybackRemainingMonths === 12) {
    adjustedWholeYears += 1;
    paybackRemainingMonths = 0;
  }

  const scenarioConfigs = [
    { id: 'flat', labelAr: 'ثبات التعرفة الكهربائية (0% سنوياً)', rate: 0 },
    { id: 'base', labelAr: 'السيناريو الأساسي (+2% سنوياً)', rate: escalationRateDec },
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
      batteryReplacementYear,
      inflationRateDec,
      discountRateDec,
      degradationRateDec,
      annualOmPerKwp,
      hybridInverterExtraCostJod
    );

    return {
      id: cfg.id,
      labelAr: cfg.labelAr,
      tariffEscalationPct: Number((cfg.rate * 100).toFixed(1)),
      paybackYears: sim.simplePaybackYears,
      discountedPaybackYears: sim.discountedPaybackYears,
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
  const annualRoiPct =
    core.estimatedCostAvgJod > 0
      ? Number((((billingCalc.annualSavingsJod - baseSimulation.annualOmCost) / core.estimatedCostAvgJod) * 100).toFixed(1))
      : 0;

  return {
    ...core,
    annualSavingsJod: billingCalc.annualSavingsJod,
    paybackYears: actualPaybackYears,
    governorate,
    utility,
    utilityCompliance,
    panelWattage: input.panelWattage,
    performanceRatio: effectivePr,
    pureSystemPr,
    pureSystemPrPct,
    specificYieldPoaKwhPerKwp,
    calibratedSpecificYieldKwhPerKwp,
    pvgisDeviationPct,
    gsaDeviationPct,
    billingScheme,
    loadProfileId: defaultLoadProfileId,
    householdPattern: resolvedHouseholdPattern,
    peakConsumptionPeriod: input.peakConsumptionPeriod,
    seasonMode,
    climatePatternInsights,
    usesMicroInvertersOrOptimizers,
    selfConsumptionRatioPct,
    monthlyDaytimeDirectKwh: Math.round(
      core.monthlyKwh *
        ((systemArchitecture === 'on_grid' ? selfConsumptionRatioPct : patternEffectiveDayPct) /
          100)
    ),
    monthlyNighttimeOrGridKwh: Math.max(
      0,
      core.monthlyKwh -
        Math.round(
          core.monthlyKwh *
            ((systemArchitecture === 'on_grid' ? selfConsumptionRatioPct : patternEffectiveDayPct) /
              100)
        )
    ),
    dynamicEngineeringRecommendation: (() => {
      const patternDayPct =
        systemArchitecture === 'on_grid' ? selfConsumptionRatioPct : patternEffectiveDayPct;
      const directKwh = Math.round(core.monthlyKwh * (patternDayPct / 100));
      const nightKwh = Math.max(0, core.monthlyKwh - directKwh);
      return buildDynamicPatternRecommendation({
        patternId: resolvedHouseholdPattern,
        peakPeriodId: input.peakConsumptionPeriod,
        daytimePct: patternDayPct,
        directKwh,
        nightKwh,
        systemArchitecture,
      });
    })(),
    coverageTargetPct,
    systemArchitecture,
    contractualPhase,
    phaseMismatchAlertAr,
    phaseContractStatusAr,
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
    annualDegradationRatePct: Number((degradationRateDec * 100).toFixed(2)),
    effectiveTariffJodPerKwh:
      core.monthlyKwh > 0
        ? Number((core.monthlyBillJod / core.monthlyKwh).toFixed(3))
        : 0,
    monthlySavingsJod,
    postSolarMonthlyBillJod,
    paybackWholeYears: adjustedWholeYears,
    paybackRemainingMonths,
    simplePaybackYears: baseSimulation.simplePaybackYears,
    discountedPaybackYears: baseSimulation.discountedPaybackYears,
    discountedPaybackYear: baseSimulation.discountedPaybackYear,
    breakEvenYear: baseSimulation.breakEvenYear,
    treesEquivalent: Math.round(core.co2SavedTonsPerYear * 46),
    npv25YearsJod: baseSimulation.npv25YearsJod,
    irrPercent: baseSimulation.irrPercent,
    lcoeJodPerKwh: baseSimulation.lcoeJodPerKwh,
    lcoeFilsPerKwh: baseSimulation.lcoeFilsPerKwh,
    twentyFiveYearNetProfitJod,
    roi25YearsPercentage,
    annualRoiPct,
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
  effectivePr = DEFAULT_SOLAR_PR,
  governorateId?: string
): MonthlyProductionPoint[] {
  const safeKwp = Math.max(0, finiteOr(systemSizeKwp, 0));
  const safePsh = Math.max(0, finiteOr(psh, 5.45));
  const safePr = Math.max(0.1, Math.min(0.95, finiteOr(effectivePr, DEFAULT_SOLAR_PR)));
  const safeConsumption = Math.max(0, finiteOr(monthlyConsumptionKwh, 0));
  const gov = governorateId
    ? JORDAN_GOVERNORATES.find((g) => g.id === governorateId)
    : undefined;

  const estimatedConsumptionKwh = Math.round(safeConsumption);
  const rawEntries = JORDAN_MONTH_NAMES_AR.map((nameAr, idx) => {
    const days = DAYS_IN_MONTH[idx];
    const monthlyOptimalPoa = gov?.monthlyOptimalPoaKwhM2?.[idx];
    const avgMonthlyPoa = gov ? gov.annualOptimalPoaKwhM2 / 12 : safePsh * (365 / 12);
    const seasonFactor =
      typeof monthlyOptimalPoa === 'number' && avgMonthlyPoa > 0
        ? Number((monthlyOptimalPoa / avgMonthlyPoa).toFixed(2))
        : JORDAN_MONTHLY_SEASONALITY[idx].factor;

    const rawGenKwh =
      typeof monthlyOptimalPoa === 'number'
        ? safeKwp * monthlyOptimalPoa * safePr
        : safeKwp * safePsh * safePr * seasonFactor * days;

    return {
      monthIndex: idx + 1,
      monthNameAr: nameAr,
      seasonFactor,
      daysInMonth: days,
      rawGenKwh,
    };
  });

  // Largest-remainder integer apportionment so 12 rounded months sum to the exact unrounded annual total (zero cumulative drift)
  const targetAnnualKwh =
    gov && typeof gov.annualOptimalPoaKwhM2 === 'number'
      ? Math.round(safeKwp * gov.annualOptimalPoaKwhM2 * safePr)
      : Math.round(rawEntries.reduce((s, r) => s + r.rawGenKwh, 0));

  const rawTotal = rawEntries.reduce((s, r) => s + r.rawGenKwh, 0);
  const scaleToAnnual = rawTotal > 0 ? (safeKwp * (gov ? gov.annualOptimalPoaKwhM2 * safePr : rawTotal / safeKwp)) / rawTotal : 1;

  const floored = rawEntries.map((r) => {
    const scaled = r.rawGenKwh * scaleToAnnual;
    const base = Math.floor(scaled);
    return {
      ...r,
      base,
      frac: scaled - base,
    };
  });

  const baseSum = floored.reduce((s, r) => s + r.base, 0);
  const delta = targetAnnualKwh - baseSum;
  if (delta > 0) {
    const sorted = [...floored].sort((a, b) => b.frac - a.frac);
    for (let i = 0; i < delta && i < sorted.length; i++) {
      sorted[i].base += 1;
    }
  } else if (delta < 0) {
    const sorted = [...floored].sort((a, b) => a.frac - b.frac);
    for (let i = 0; i < Math.abs(delta) && i < sorted.length; i++) {
      if (sorted[i].base > 0) sorted[i].base -= 1;
    }
  }

  return floored.map((item) => ({
    monthIndex: item.monthIndex,
    monthNameAr: item.monthNameAr,
    seasonFactor: item.seasonFactor,
    daysInMonth: item.daysInMonth,
    estimatedGenerationKwh: item.base,
    estimatedConsumptionKwh,
    netBalanceKwh: item.base - estimatedConsumptionKwh,
  }));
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
  const rawVocColdPerPanel = vocStc * (1 + betaDecimal * (tMinC - 25));
  const vocColdPerPanel = Number(rawVocColdPerPanel.toFixed(2));
  // 2% design headroom below inverter Vmax
  const effectiveMaxV = inverterMaxDcV * 0.98;
  const maxPanelsPerStringSafe = Math.max(1, Math.floor(effectiveMaxV / Math.max(1e-6, rawVocColdPerPanel)));

  let numberOfStrings = Math.max(1, Math.ceil(panelCount / maxPanelsPerStringSafe));
  // Prefer balanced even strings when panelCount >= 12
  if (panelCount >= 12 && numberOfStrings === 1 && maxPanelsPerStringSafe >= panelCount) {
    numberOfStrings = 1;
  }
  const recommendedPanelsPerString = Math.ceil(panelCount / numberOfStrings);
  const totalStringVocColdV = Number(
    (recommendedPanelsPerString * rawVocColdPerPanel).toFixed(1)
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


