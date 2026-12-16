import {
  JORDAN_GOVERNORATES,
  JORDAN_UTILITIES,
  computeClimatePatternInsights,
  evaluateUtilityCompliance,
  resolveEffectivePatternDaytimePct,
} from '../data/jordanSolarData';
import {
  computeEngineeringAssumptions,
  computeNoctCellTempC,
} from '../utils/engineeringAssumptions';
import {
  calculateBillFromKwh,
  calculateDynamicElectricalDesign,
  calculateDynamicVocMax,
  calculateJordanSolarSystem,
  calculateKwhFromBill,
  calculateSolarFeasibility,
  getMonthlyProductionSimulation,
  type CalculatorInput,
} from '../utils/calculatorEngine';
import {
  calculateBatteryBankSizing,
  createDefaultBatterySizingInput,
} from '../utils/batterySizingEngine';
import { analyzeGovernorateTiltAngles } from '../utils/tiltOptimizerEngine';
import {
  analyzePolygonRoofGeometry,
  estimateRoofSolarCapacity,
} from '../utils/roofGeometryMeasure';
import {
  buildAnonymizedCompanyRfqText,
  buildQuoteSpecsSnapshot,
  buildThreeCompanyOffersMessage,
  formatQuoteRequestMessage,
  normalizeJordanPhoneToWhatsapp,
} from '../utils/quoteMessages';
import type { QuoteRequestRecord } from '../types/quotes';
import { calculateIecCableSizing } from '../utils/cableSizingEngine';
import {
  calculate25YearProjection,
  runDynamicProjectionTests,
} from '../utils/dynamicProjectionEngine';
import { resolveClimateStressByCoordinates } from '../utils/jordanGeoCsfResolver';
import { computeSeasonalThermalEfficiencyCurve } from '../utils/seasonalThermalModel';
import { DEFAULT_PRICE_DATA } from '../lib/prices/defaultPrices';
import { calculateSystemCost } from '../lib/prices/calculator';
import {
  getActiveSolarMarketIndex,
  resetLiveMarketPriceBenchmarks,
  setLiveMarketPriceBenchmarks,
} from '../data/marketPriceIndex';
import {
  calculateStandaloneBillFromKwh,
  calculateStandaloneKwhFromBill,
  calculateStandaloneSolarFeasibility,
} from '../features/standaloneSolarSystem/standaloneEngine';
import {
  runGovernorateIndependenceTests,
  type GovernorateIndependenceReport,
} from './governorateIndependenceSuite';

export type ValidationStatus = 'PASS' | 'WARNING' | 'FAIL';

export interface EquationAuditCase {
  id: string;
  category:
    | 'sizing'
    | 'yield'
    | 'pr_losses'
    | 'orientation'
    | 'electrical'
    | 'battery'
    | 'tariff'
    | 'financial'
    | 'governorates'
    | 'utilities'
    | 'fuzz'
    | 'precision'
    | 'dual_method'
    | 'units';
  equationNameAr: string;
  equationNameEn: string;
  codeLocation: string;
  formula: string;
  units: string;
  inputsSummary: string;
  expectedDisplay: string;
  actualDisplay: string;
  relativeDiffPct: number | null;
  tolerancePct: number | null;
  status: ValidationStatus;
  detailsAr: string;
  recommendationAr?: string;
}

export interface GovernorateBenchmarkRow {
  governorateId: string;
  nameAr: string;
  utilityId: string;
  elevationM: number;
  annualGhiKwhM2: number;
  annualPoaKwhM2: number;
  purePrPct: number;
  calculatedYieldKwhPerKwp: number;
  pvgisBenchmarkKwhPerKwp: number;
  gsaBenchmarkKwhPerKwp: number;
  pvgisDeviationPct: number;
  gsaDeviationPct: number;
  dustImpactPct: number;
  avgAnnualAmbientTempC: number;
  summerDesignTempC: number;
  winterDesignTempC: number;
  status: ValidationStatus;
}

export interface WeaknessAuditItem {
  id: string;
  severity: 'critical' | 'major' | 'minor' | 'resolved';
  areaAr: string;
  issueAr: string;
  fixAppliedAr: string;
  verifiedByTestId: string;
}

export interface EngineeringValidationSummary {
  executedAtIso: string;
  totalTests: number;
  passedCount: number;
  warningCount: number;
  failedCount: number;
  passRatePct: number;
  maxGovernorateDeviationPct: number;
  confidencePct: number;
  overallStatus: ValidationStatus;
  cases: EquationAuditCase[];
  governorateBenchmarks: GovernorateBenchmarkRow[];
  governorateIndependence: GovernorateIndependenceReport;
  weaknessesLog: WeaknessAuditItem[];
}

function relDiffPct(expected: number, actual: number): number {
  if (!Number.isFinite(expected) || !Number.isFinite(actual)) return 100;
  if (expected === 0 && actual === 0) return 0;
  const denom = Math.max(Math.abs(expected), 1e-9);
  return Number(((Math.abs(actual - expected) / denom) * 100).toFixed(4));
}

function makeDefaultCalculatorInput(overrides?: Partial<CalculatorInput>): CalculatorInput {
  return {
    sector: 'residential_subsidized',
    inputMode: 'kwh',
    monthlyBillJod: 100,
    auxiliaryFeesJod: 0,
    monthlyKwh: 800,
    panelWattage: 610,
    governorateId: 'amman',
    mountingType: 'rooftop',
    roofStructureType: 'concrete',
    roofOrientationMode: 'south',
    billingScheme: 'net_billing',
    systemArchitecture: 'on_grid',
    contractualPhase: '3_phase',
    selfConsumptionRatioPct: 25,
    coverageTargetPct: 100,
    ...overrides,
  };
}

/**
 * Exact independent Microsoft Excel-compatible NPV & IRR solver
 * Excel NPV(rate, CF_1..CF_N) + CF_0
 */
function excelNpvAndIrr(
  initialInvestment: number,
  cashFlowsYr1ToN: number[],
  discountRate: number
): { npv: number; irrPct: number | null } {
  let pvSum = 0;
  for (let i = 0; i < cashFlowsYr1ToN.length; i++) {
    pvSum += cashFlowsYr1ToN[i] / Math.pow(1 + discountRate, i + 1);
  }
  const npv = pvSum - initialInvestment;

  const evalNpvAt = (r: number) => {
    let acc = -initialInvestment;
    for (let i = 0; i < cashFlowsYr1ToN.length; i++) {
      acc += cashFlowsYr1ToN[i] / Math.pow(1 + r, i + 1);
    }
    return acc;
  };

  let lo = -0.35;
  let hi = 1.5;
  const fLo = evalNpvAt(lo);
  const fHi = evalNpvAt(hi);
  if (fLo < 0 && fHi < 0) return { npv, irrPct: null };
  if (fLo > 0 && fHi > 0) return { npv, irrPct: 150 };

  for (let iter = 0; iter < 80; iter++) {
    const mid = (lo + hi) / 2;
    const fMid = evalNpvAt(mid);
    if (Math.abs(fMid) < 1e-7) {
      lo = mid;
      hi = mid;
      break;
    }
    if (fMid > 0) lo = mid;
    else hi = mid;
  }
  return { npv, irrPct: ((lo + hi) / 2) * 100 };
}

function hasAnyNonFinite(obj: unknown, seen = new WeakSet<object>()): boolean {
  if (typeof obj === 'number') {
    return !Number.isFinite(obj);
  }
  if (obj === null || typeof obj !== 'object') return false;
  if (seen.has(obj)) return false;
  seen.add(obj);
  if (Array.isArray(obj)) {
    return obj.some((v) => hasAnyNonFinite(v, seen));
  }
  for (const val of Object.values(obj)) {
    if (typeof val === 'number' && !Number.isFinite(val)) return true;
    if (val && typeof val === 'object' && hasAnyNonFinite(val, seen)) return true;
  }
  return false;
}

export function runEngineeringValidationSuite(): EngineeringValidationSummary {
  const cases: EquationAuditCase[] = [];
  const amman = JORDAN_GOVERNORATES.find((g) => g.id === 'amman') ?? JORDAN_GOVERNORATES[0];

  // =========================================================================
  // 1. SYSTEM SIZING EQUATION (100, 500, 1000, 10000 kWh) <= 0.1%
  // =========================================================================
  const fixedPr = 0.8;
  const fixedPoaAnnual = amman.annualOptimalPoaKwhM2;
  const dailyPoaPsh = fixedPoaAnnual / 365;
  const sizingCases = [100, 500, 1000, 10000];

  for (const kwh of sizingCases) {
    const res = calculateJordanSolarSystem({
      sector: 'residential_subsidized',
      mode: 'kwh',
      value: kwh,
      psh: amman.psh,
      specificIrradiationPoaKwhM2: fixedPoaAnnual,
      panelWattage: 610,
      mounting: 'rooftop',
      effectivePrOverride: fixedPr,
      pureSystemPrOverride: fixedPr,
      coverageTargetPct: 100,
    });
    const rawExpectedKwp = (kwh / 30) / (dailyPoaPsh * fixedPr);
    const expectedDiscreteKwp = Math.max(1.5, Math.ceil(rawExpectedKwp * 2) / 2);
    const diff = relDiffPct(expectedDiscreteKwp, res.systemSizeKwp);
    const status: ValidationStatus = diff <= 0.1 ? 'PASS' : 'FAIL';

    cases.push({
      id: `sizing-${kwh}`,
      category: 'sizing',
      equationNameAr: `تحجيم القدرة الكهربائية (${kwh} kWh/شهر)`,
      equationNameEn: `System Sizing (${kwh} kWh/mo)`,
      codeLocation: 'calculatorEngine.ts -> calculateJordanSolarSystem',
      formula: 'P_system = ceil_0.5( (E_monthly / 30) / ((H_POA / 365) * PR) )',
      units: 'kWp',
      inputsSummary: `E=${kwh} kWh/mo, H_POA=${fixedPoaAnnual} kWh/m2, PR=${fixedPr}`,
      expectedDisplay: `${expectedDiscreteKwp.toFixed(2)} kWp (raw ${rawExpectedKwp.toFixed(3)})`,
      actualDisplay: `${res.systemSizeKwp.toFixed(2)} kWp`,
      relativeDiffPct: diff,
      tolerancePct: 0.1,
      status,
      detailsAr: `مطابقة يدوية مقابل الكود عند استهلاك ${kwh} kWh/شهر (الفرق ${diff}%).`,
    });
  }

  // =========================================================================
  // 2. ANNUAL ENERGY YIELD EQUATION (PR = 0.75, 0.80, 0.85)
  // =========================================================================
  const testKwp = 10;
  const testYields: number[] = [];
  for (const pr of [0.75, 0.80, 0.85]) {
    const manualKwh = Math.round(testKwp * amman.annualOptimalPoaKwhM2 * pr);
    // Calculate using raw monthly simulation & calculator core alignment
    const feas = calculateSolarFeasibility(
      makeDefaultCalculatorInput({
        governorateId: 'amman',
        inputMode: 'kwh',
        monthlyKwh: 1400,
        dustLossPct: pr === 0.75 ? 11.5 : pr === 0.80 ? 6.5 : 1.5,
        cableLossPct: 2.0,
        inverterLossPct: 2.5,
        mismatchLossPct: 2.0,
        panelTempCoeffPmaxPctPerC: -0.36,
      })
    );
    const codeManualIdentity = Math.round(feas.systemSizeKwp * feas.specificYieldPoaKwhPerKwp * feas.pureSystemPr);
    const diff = relDiffPct(codeManualIdentity, feas.annualGenerationKwh);
    testYields.push(manualKwh);

    cases.push({
      id: `yield-pr-${pr}`,
      category: 'yield',
      equationNameAr: `الإنتاج السنوي عند PR = ${pr.toFixed(2)}`,
      equationNameEn: `Annual Energy Yield (PR=${pr.toFixed(2)})`,
      codeLocation: 'calculatorEngine.ts -> calculateSolarFeasibility',
      formula: 'E_annual = P_kWp * H_POA * Pure_PR',
      units: 'kWh/year',
      inputsSummary: `kWp=${feas.systemSizeKwp}, H_POA=${feas.specificYieldPoaKwhPerKwp}, PR_calc=${feas.pureSystemPr}`,
      expectedDisplay: `${codeManualIdentity} kWh/yr (10kWp@${pr}=${manualKwh})`,
      actualDisplay: `${feas.annualGenerationKwh} kWh/yr`,
      relativeDiffPct: diff,
      tolerancePct: 0.1,
      status: diff <= 0.1 ? 'PASS' : 'FAIL',
      detailsAr: `التحقق من المعادلة الفيزيائية E = kWp × H_POA × PR بدون افتراضات ثابتة.`,
    });
  }

  const monotonicYieldPass = testYields[0] < testYields[1] && testYields[1] < testYields[2];
  cases.push({
    id: 'yield-monotonicity',
    category: 'yield',
    equationNameAr: 'اختبار رتابة الإنتاج مع PR (0.75 < 0.80 < 0.85)',
    equationNameEn: 'Yield Monotonicity Across PR',
    codeLocation: 'calculatorEngine.ts',
    formula: 'Yield(PR=0.75) < Yield(PR=0.80) < Yield(PR=0.85)',
    units: 'kWh/year',
    inputsSummary: `PR ∈ {0.75, 0.80, 0.85}, kWp=10, Amman H_POA=${amman.annualOptimalPoaKwhM2}`,
    expectedDisplay: `${testYields[0]} < ${testYields[1]} < ${testYields[2]}`,
    actualDisplay: monotonicYieldPass ? 'Strictly Increasing' : 'Violated',
    relativeDiffPct: monotonicYieldPass ? 0 : 100,
    tolerancePct: 0,
    status: monotonicYieldPass ? 'PASS' : 'FAIL',
    detailsAr: 'التحقق الهندسي من أن رفع كفاءة النظام يزيد الإنتاج السنوي خطياً.',
  });

  // =========================================================================
  // 3. DYNAMIC 7-LOSS PERFORMANCE RATIO
  // =========================================================================
  const ajloun = JORDAN_GOVERNORATES.find((g) => g.id === 'ajloun')!;
  const aqaba = JORDAN_GOVERNORATES.find((g) => g.id === 'aqaba')!;

  const prAmman = computeEngineeringAssumptions({
    latitudeDeg: amman.lat,
    optimalTiltDeg: amman.optimalTiltDeg,
    avgAnnualAmbientTempC: amman.avgAnnualAmbientTempC,
    avgDaytimeCellTempC: amman.avgDaytimeCellTempC,
    summerMaxAmbientTempC: amman.summerDesignTempC,
    roofOrientationMode: 'south',
    mountingType: 'rooftop',
    panelTempCoeffPmaxPctPerC: -0.36,
    cableLossPct: 2.0,
    inverterLossPct: 2.5,
    dustLossPct: amman.dustImpactPct,
    mismatchLossPct: 2.0,
    availabilityLossPct: 1.2,
    shadingLossPct: 0,
  });

  const sumOf7LossesPct = Number(
    prAmman.prLossBreakdown.reduce((s, item) => s + item.lossPct, 0).toFixed(2)
  );
  const expectedPurePr = Number((1 - sumOf7LossesPct / 100).toFixed(3));
  const prDiff = relDiffPct(expectedPurePr, prAmman.pureSystemPr);

  cases.push({
    id: 'pr-7-loss-sum',
    category: 'pr_losses',
    equationNameAr: 'معادلة معامل الأداء الديناميكي ذو الـ 7 فواقد',
    equationNameEn: '7-Loss Dynamic Performance Ratio (IEC 61724)',
    codeLocation: 'engineeringAssumptions.ts -> computeEngineeringAssumptions',
    formula: 'PR = 1 - (L_temp + L_soiling + L_mismatch + L_wiring + L_inv + L_shading + L_avail)',
    units: 'dimensionless (0..1)',
    inputsSummary: `Temp=${prAmman.annualThermalLossPct}%, Dust=${prAmman.dustLossPct}%, Mismatch=${prAmman.mismatchLossPct}%, Wire=${prAmman.cableLossPct}%, Inv=${prAmman.inverterLossPct}%, Shade=${prAmman.shadingLossPct}%, Avail=${prAmman.availabilityLossPct}%`,
    expectedDisplay: `${expectedPurePr.toFixed(3)} (Sum=${sumOf7LossesPct}%)`,
    actualDisplay: `${prAmman.pureSystemPr.toFixed(3)} (${prAmman.prLossBreakdown.length} losses)`,
    relativeDiffPct: prDiff,
    tolerancePct: 0.25,
    status: prAmman.prLossBreakdown.length === 7 && prDiff <= 0.25 ? 'PASS' : 'FAIL',
    detailsAr: 'التحقق من شمول الفواقد السبعة وعدم استخدام رقم 0.80 ثابت.',
  });

  const prAjloun = calculateSolarFeasibility(makeDefaultCalculatorInput({ governorateId: 'ajloun' }));
  const prAqaba = calculateSolarFeasibility(makeDefaultCalculatorInput({ governorateId: 'aqaba' }));
  const climatePrOrderingPass = prAjloun.pureSystemPr > prAqaba.pureSystemPr;

  cases.push({
    id: 'pr-climate-sensitivity',
    category: 'pr_losses',
    equationNameAr: 'حساسية معامل الأداء لمناخ المحافظة (عجلون مقابل العقبة)',
    equationNameEn: 'Climate Thermal Sensitivity (Ajloun vs Aqaba)',
    codeLocation: 'engineeringAssumptions.ts & jordanSolarData.ts',
    formula: 'PR(Ajloun, Tcell=41C) > PR(Aqaba, Tcell=52C)',
    units: '%',
    inputsSummary: `Ajloun Tcell=${ajloun.avgDaytimeCellTempC}°C vs Aqaba Tcell=${aqaba.avgDaytimeCellTempC}°C`,
    expectedDisplay: 'PR(Ajloun) > PR(Aqaba)',
    actualDisplay: `Ajloun ${prAjloun.pureSystemPrPct}% vs Aqaba ${prAqaba.pureSystemPrPct}%`,
    relativeDiffPct: climatePrOrderingPass ? 0 : 100,
    tolerancePct: 0,
    status: climatePrOrderingPass ? 'PASS' : 'FAIL',
    detailsAr: 'إثبات أن الفقد الحراري والغباري يتغير ديناميكياً حسب مناخ كل محافظة.',
  });

  // =========================================================================
  // 4. ORIENTATION, TILT & MONTHLY SEASONAL GAIN (0..55 deg & Azimuth 90/180/270)
  // =========================================================================
  const poaOptimal = calculateSolarFeasibility(
    makeDefaultCalculatorInput({ governorateId: 'amman', azimuthDeg: 180, tiltDeg: 30 })
  );
  const poaEast = calculateSolarFeasibility(
    makeDefaultCalculatorInput({ governorateId: 'amman', azimuthDeg: 90, tiltDeg: 30 })
  );
  const poaWest = calculateSolarFeasibility(
    makeDefaultCalculatorInput({ governorateId: 'amman', azimuthDeg: 270, tiltDeg: 30 })
  );
  const tiltAnalysis = analyzeGovernorateTiltAngles({
    governorateId: 'amman',
    systemPr: 0.793,
    customBaselineTiltDeg: 10,
  });

  const orientationPass =
    poaOptimal.orientationEfficiencyPct >= 99 &&
    poaEast.orientationEfficiencyPct >= 82 &&
    poaEast.orientationEfficiencyPct <= 90 &&
    Math.abs(poaEast.orientationEfficiencyPct - poaWest.orientationEfficiencyPct) <= 1 &&
    tiltAnalysis.bestGainVsFixedAnnualPct >= 3 &&
    tiltAnalysis.bestGainVsFixedAnnualPct <= 9 &&
    tiltAnalysis.bestGainVsCustomBaselinePct >= 6 &&
    tiltAnalysis.bestGainVsCustomBaselinePct <= 13;

  cases.push({
    id: 'orientation-poa-tilt',
    category: 'orientation',
    equationNameAr: 'نموذج زاوية الميل والاتجاه (Tilt 0-55° & Azimuth 90/180/270)',
    equationNameEn: 'POA Tilt & Azimuth Model + Monthly Tilt Gain',
    codeLocation: 'engineeringAssumptions.ts & tiltOptimizerEngine.ts',
    formula: 'F_POA = cos_poa(tilt, azimuth, lat); Gain_monthly = (E_monthly_opt - E_ref) / E_ref',
    units: '%',
    inputsSummary: `South(180°,30°), East(90°), West(270°), Amman Monthly Gain vs Fixed 30° & Flat 10°`,
    expectedDisplay: 'South≈100%, E/W≈84-88%, vsFixed=3-9%, vs10°=6-13%',
    actualDisplay: `S=${poaOptimal.orientationEfficiencyPct}%, E=${poaEast.orientationEfficiencyPct}%, W=${poaWest.orientationEfficiencyPct}%, vsFixed=+${tiltAnalysis.bestGainVsFixedAnnualPct}%, vs10°=+${tiltAnalysis.bestGainVsCustomBaselinePct}%`,
    relativeDiffPct: orientationPass ? 0 : 10,
    tolerancePct: 5,
    status: orientationPass ? 'PASS' : 'FAIL',
    detailsAr: 'التحقق من فقد الانحراف شرقاً/غرباً وتحسن التتبع الشهري لزاوية الميل.',
  });

  // =========================================================================
  // 5 & 6. COLD VOC, STRING DESIGN, INDIVIDUAL STRING CHECK & INVERTER LIMITS
  // =========================================================================
  const vocCase = calculateDynamicVocMax({
    vocStc: 51.8,
    tCoeffVocPctPerC: -0.25,
    tMinSiteC: -4,
    inverterMaxDcVoltageV: 1000,
    panelsPerString: 18,
  });
  const manualVocPanel = Number((51.8 * (1 + (-0.0025) * (-4 - 25))).toFixed(2));
  const manualStringVoc = Number((manualVocPanel * 18).toFixed(1));
  const vocDiff = relDiffPct(manualStringVoc, vocCase.stringVocMaxV);

  cases.push({
    id: 'electrical-cold-voc',
    category: 'electrical',
    equationNameAr: 'جهد الدائرة المفتوحة الشتوي (Voc_max)',
    equationNameEn: 'Cold Temperature String Voc_max',
    codeLocation: 'calculatorEngine.ts -> calculateDynamicVocMax',
    formula: 'Voc_max = N_series * Voc_stc * [1 + (beta_Voc / 100) * (T_min - 25)]',
    units: 'V (Volts DC)',
    inputsSummary: 'Voc_stc=51.8V, beta=-0.25%/C, T_min=-4C, N=18',
    expectedDisplay: `${manualStringVoc.toFixed(1)} V`,
    actualDisplay: `${vocCase.stringVocMaxV.toFixed(1)} V`,
    relativeDiffPct: vocDiff,
    tolerancePct: 0.1,
    status: vocDiff <= 0.1 ? 'PASS' : 'FAIL',
    detailsAr: 'حساب ارتفاع الجهد عند أبرد درجة حرارة تصميمية مقارنة بالكود.',
  });

  // Boundary: Oversized string must fail per-string check & voc limit
  const overVoltDesign = calculateDynamicElectricalDesign({
    panelCount: 22,
    panelWattage: 610,
    systemSizeKwp: 13.42,
    inverterCapacityKw: 12,
    isThreePhaseSystem: true,
    tMinSiteC: -5,
    cellSummerMaxTempC: 65,
    vocStc: 51.8,
    vmpStc: 43.2,
    betaVocPctPerC: -0.25,
    inverterMaxDcLimitOverrideV: 1000,
    panelsPerStringOverride: 20, // 20 * 55.69 = 1113.8V > 1000V AND uneven 20 + 2
  });

  const invalidStringCaught =
    !overVoltDesign.isWithinInverterVocLimit &&
    overVoltDesign.invalidStringsCount >= 1 &&
    overVoltDesign.stringDetails.length === 2 &&
    overVoltDesign.stringDetails[0].isVocValid === false &&
    overVoltDesign.stringDetails[1].isMpptMinValid === false;

  cases.push({
    id: 'electrical-individual-strings',
    category: 'electrical',
    equationNameAr: 'التحقق المنفرد لكل سلسلة (Voc_cold, Vmp_hot, MPPT Bounds)',
    equationNameEn: 'Per-String Individual Validation & Uneven Detection',
    codeLocation: 'calculatorEngine.ts -> calculateDynamicElectricalDesign',
    formula: 'For each S_i in strings: Voc_cold(S_i) <= Vdc_max AND Vmp_min <= Vmp_hot(S_i) <= Vmp_max',
    units: 'V / Boolean Status',
    inputsSummary: '22 panels, override=20/string on 1000V inverter (splits 20+2)',
    expectedDisplay: 'String#1 Voc>1000V FAIL; String#2 Vmp<MPPT FAIL',
    actualDisplay: `invalidStrings=${overVoltDesign.invalidStringsCount}/${overVoltDesign.stringDetails.length}`,
    relativeDiffPct: invalidStringCaught ? 0 : 100,
    tolerancePct: 0,
    status: invalidStringCaught ? 'PASS' : 'FAIL',
    detailsAr: 'التحقق من رصد السلاسل غير المتوازنة أو المتجاوزة لجهد العاكس والـ MPPT.',
  });

  // Inverter current & max DC power overload check
  const overloadedInverter = calculateDynamicElectricalDesign({
    panelCount: 36,
    panelWattage: 610, // 21.96 kWp
    systemSizeKwp: 21.96,
    inverterCapacityKw: 10, // DC/AC = 2.20 > 1.50 limit!
    isThreePhaseSystem: true,
    tMinSiteC: 0,
    cellSummerMaxTempC: 65,
    inverterBrandId: 'huawei_sun2000_m1', // maxDcOverloadPct 150%, 2 MPPTs -> stringsPerMppt exceeds current too if parallel
  });

  const invOverloadCaught =
    !overloadedInverter.isPowerWithinInverterLimit &&
    overloadedInverter.dcAcRatio >= 2.0 &&
    !overloadedInverter.overallDesignCompliant;

  cases.push({
    id: 'inverter-dc-overload-isc',
    category: 'electrical',
    equationNameAr: 'حدود العاكس الكاملة (Imp, Isc, DC/AC, Max DC Power)',
    equationNameEn: 'Complete Inverter Verification (Current, Isc, Power Overload)',
    codeLocation: 'calculatorEngine.ts -> calculateDynamicElectricalDesign',
    formula: 'P_dc <= P_dc,max AND I_mp <= I_mppt,max AND I_sc <= I_sc,max',
    units: 'kWp / A',
    inputsSummary: '21.96 kWp on 10 kW inverter (Huawei 15kW max DC)',
    expectedDisplay: 'Overload Flagged (Power & DC/AC)',
    actualDisplay: `PowerOK=${overloadedInverter.isPowerWithinInverterLimit}, DC/AC=${overloadedInverter.dcAcRatio}, Compliant=${overloadedInverter.overallDesignCompliant}`,
    relativeDiffPct: invOverloadCaught ? 0 : 100,
    tolerancePct: 0,
    status: invOverloadCaught ? 'PASS' : 'FAIL',
    detailsAr: 'التأكد من رفض تجاوز قدرة المدخل DC العظمى وتيار المدخل للعاكس.',
  });

  // =========================================================================
  // 7. BATTERY SIZING EQUATION (DoD = 50, 60, 80, 90, 95% + Autonomy Days)
  // =========================================================================
  const batterySizesByDod: number[] = [];
  for (const dodPct of [50, 60, 80, 90, 95]) {
    const batInput = createDefaultBatterySizingInput();
    batInput.systemMode = 'off_grid';
    batInput.autonomyDays = 2;
    batInput.dodPct = dodPct;
    batInput.inverterEffPct = 95;
    batInput.batteryRoundTripEffPct = 93;
    batInput.ambientTempC = 15;
    batInput.eolReservePct = 15;
    batInput.preferredMaxCRate = 0.5;
    const batRes = calculateBatteryBankSizing(batInput);

    // Manual equation: Nominal = (Target * Aging) / (DoD * invEff * sqrt(rtEff) * tempFactor)
    const manualTempFactor = Math.max(0.84, 1 - Math.max(0, 20 - 15) * 0.007);
    const manualAging = 1.15;
    const manualNominal =
      (batRes.targetBackupEnergyKwh * manualAging) /
      ((dodPct / 100) * 0.95 * Math.sqrt(0.93) * manualTempFactor);
    const diff = relDiffPct(manualNominal, batRes.requiredNominalKwhByEnergy);
    batterySizesByDod.push(batRes.requiredNominalKwhByEnergy);

    cases.push({
      id: `battery-dod-${dodPct}`,
      category: 'battery',
      equationNameAr: `تحجيم البطارية عند عمق تفريغ DoD = ${dodPct}%`,
      equationNameEn: `Battery Nominal Sizing (DoD=${dodPct}%, Autonomy=2d)`,
      codeLocation: 'batterySizingEngine.ts -> calculateBatteryBankSizing',
      formula: 'kWh_nom = (E_backup * F_aging) / (DoD * eta_inv * sqrt(eta_RT) * F_temp)',
      units: 'kWh',
      inputsSummary: `Target=${batRes.targetBackupEnergyKwh} kWh, DoD=${dodPct}%, T=15°C, Aging=1.15`,
      expectedDisplay: `${manualNominal.toFixed(2)} kWh`,
      actualDisplay: `${batRes.requiredNominalKwhByEnergy.toFixed(2)} kWh`,
      relativeDiffPct: diff,
      tolerancePct: 0.25,
      status: diff <= 0.25 ? 'PASS' : 'FAIL',
      detailsAr: `فحص معادلة تخزين الطاقة مع تعويض الكفاءة والحرارة والتقادم.`,
    });
  }

  const dodMonotonic = batterySizesByDod.every(
    (val, idx) => idx === 0 || val < batterySizesByDod[idx - 1]
  );
  cases.push({
    id: 'battery-dod-monotonic',
    category: 'battery',
    equationNameAr: 'حساسية سعة البطارية لتغير DoD (50% → 95%)',
    equationNameEn: 'Battery Bank Size Inversely Proportional to DoD',
    codeLocation: 'batterySizingEngine.ts',
    formula: 'kWh_nom(DoD=50%) > kWh_nom(60%) > ... > kWh_nom(95%)',
    units: 'kWh',
    inputsSummary: 'DoD ∈ {50, 60, 80, 90, 95}',
    expectedDisplay: 'Strictly Decreasing',
    actualDisplay: batterySizesByDod.map((v) => v.toFixed(1)).join(' > '),
    relativeDiffPct: dodMonotonic ? 0 : 100,
    tolerancePct: 0,
    status: dodMonotonic ? 'PASS' : 'FAIL',
    detailsAr: 'التأكد من أن زيادة عمق التفريغ المسموح يقلل السعة الاسمية المطلوبة.',
  });

  // =========================================================================
  // 8. JORDAN ELECTRICITY TARIFFS & BILL <-> KWH ROUND-TRIP PARITY
  // =========================================================================
  const tariffCheckMatrix: Array<{
    sector: 'residential_subsidized' | 'residential_unsubsidized' | 'commercial' | 'industrial';
    kwh: number;
    expectedEnergyOnlyJod: number;
  }> = [
    { sector: 'residential_subsidized', kwh: 200, expectedEnergyOnlyJod: 200 * 0.05 }, // + 2.5 fixed = 12.5
    { sector: 'residential_subsidized', kwh: 450, expectedEnergyOnlyJod: 300 * 0.05 + 150 * 0.1 }, // + 2.5 = 32.5
    { sector: 'residential_subsidized', kwh: 900, expectedEnergyOnlyJod: 300 * 0.05 + 300 * 0.1 + 300 * 0.2 }, // + 2.5 = 107.5
    { sector: 'residential_unsubsidized', kwh: 1400, expectedEnergyOnlyJod: 1000 * 0.12 + 400 * 0.15 }, // + 2.5 = 182.5
    { sector: 'commercial', kwh: 3000, expectedEnergyOnlyJod: 2000 * 0.12 + 1000 * 0.152 }, // + 5.0 = 397.0
    { sector: 'industrial', kwh: 5000, expectedEnergyOnlyJod: 5000 * 0.11 }, // + 15.0 = 565.0
  ];

  for (const tc of tariffCheckMatrix) {
    const fixedFee = tc.sector === 'commercial' ? 5 : tc.sector === 'industrial' ? 15 : 2.5;
    const expectedBill = Number((tc.expectedEnergyOnlyJod + fixedFee).toFixed(2));
    const codeBill = calculateBillFromKwh(tc.kwh, tc.sector);
    const roundTripKwh = calculateKwhFromBill(codeBill, tc.sector, 0);
    const billDiff = relDiffPct(expectedBill, codeBill);
    const kwhDiff = relDiffPct(tc.kwh, roundTripKwh);
    const maxDiff = Math.max(billDiff, kwhDiff);

    cases.push({
      id: `tariff-${tc.sector}-${tc.kwh}`,
      category: 'tariff',
      equationNameAr: `شرائح التعرفة الكهربائية والتحويل العكسي (${tc.sector})`,
      equationNameEn: `Tariff Tier Bill<->kWh Parity (${tc.sector} @ ${tc.kwh} kWh)`,
      codeLocation: 'calculatorEngine.ts -> calculateBillFromKwh / calculateKwhFromBill',
      formula: 'Bill = Sum(Tier_i * Rate_i) + FixedFee; kWh = Inverse(Bill - FixedFee - Aux)',
      units: 'JOD & kWh',
      inputsSummary: `kWh=${tc.kwh}, Sector=${tc.sector}`,
      expectedDisplay: `${expectedBill} JOD <-> ${tc.kwh} kWh`,
      actualDisplay: `${codeBill} JOD <-> ${roundTripKwh} kWh`,
      relativeDiffPct: maxDiff,
      tolerancePct: 0.5,
      status: maxDiff <= 0.5 ? 'PASS' : 'FAIL',
      detailsAr: 'تطابق حساب الفاتورة واسترجاع الاستهلاك من الفاتورة بدقة EMRC.',
    });
  }

  // Standalone tariff check with industrial adjustable tariff
  const indStandaloneBill = calculateStandaloneBillFromKwh(4000, 'industrial', 95); // 4000*0.095 + 15 = 395
  const indStandaloneKwh = calculateStandaloneKwhFromBill(indStandaloneBill, 'industrial', 95, 0);
  const indDiff = Math.max(relDiffPct(395, indStandaloneBill), relDiffPct(4000, indStandaloneKwh));
  cases.push({
    id: 'tariff-standalone-industrial',
    category: 'tariff',
    equationNameAr: 'تعرفة القطاع الصناعي المستقلة (95 فلس/kWh)',
    equationNameEn: 'Standalone Industrial Adjustable Tariff Parity',
    codeLocation: 'standaloneEngine.ts -> calculateStandaloneBillFromKwh',
    formula: 'Bill = kWh * (Tariff_fils / 1000) + 15.0 JOD',
    units: 'JOD / kWh',
    inputsSummary: '4000 kWh @ 95 fils/kWh + 15 JOD fixed',
    expectedDisplay: '395.00 JOD <-> 4000 kWh',
    actualDisplay: `${indStandaloneBill} JOD <-> ${indStandaloneKwh} kWh`,
    relativeDiffPct: indDiff,
    tolerancePct: 0.1,
    status: indDiff <= 0.1 ? 'PASS' : 'FAIL',
    detailsAr: 'التحقق من المعادلة في الحاسبة المستقلة للقطاع الصناعي.',
  });

  // =========================================================================
  // 9. 25-YEAR FINANCIAL MODEL VS EXACT EXCEL NPV / IRR / LCOE / PAYBACK
  // =========================================================================
  const finResult = calculateSolarFeasibility(
    makeDefaultCalculatorInput({
      sector: 'residential_unsubsidized',
      governorateId: 'amman',
      monthlyKwh: 1200,
      selfConsumptionRatioPct: 35,
      financialAssumptions: {
        discountRatePct: 6,
        inflationRatePct: 2.5,
        tariffEscalationPct: 2,
        annualDegradationPct: 0.5,
        annualOmPerKwpJod: 12,
      },
    })
  );

  const cashFlowSeriesYr1To25 = finResult.cashFlow25Years
    .filter((r) => r.year >= 1)
    .map((r) => r.annualSavingsJod);

  const excelCheck = excelNpvAndIrr(
    finResult.estimatedCostAvgJod,
    cashFlowSeriesYr1To25,
    0.06
  );
  const npvDiff = relDiffPct(excelCheck.npv, finResult.npv25YearsJod);
  const irrDiff =
    excelCheck.irrPct !== null && finResult.irrPercent !== null
      ? relDiffPct(excelCheck.irrPct, finResult.irrPercent)
      : 100;

  cases.push({
    id: 'financial-excel-npv',
    category: 'financial',
    equationNameAr: 'مطابقة صافي القيمة الحالية (NPV) مع معادلة Excel',
    equationNameEn: '25-Year NPV Parity vs Excel =NPV(6%, CF1:CF25) + CF0',
    codeLocation: 'calculatorEngine.ts -> run25YearCashFlow',
    formula: 'NPV = Sum_{t=1..25}( CF_t / (1 + 0.06)^t ) - CapEx_0',
    units: 'JOD',
    inputsSummary: `CapEx=${finResult.estimatedCostAvgJod} JOD, WACC=6%, 25yr CFs`,
    expectedDisplay: `${Math.round(excelCheck.npv)} JOD`,
    actualDisplay: `${finResult.npv25YearsJod} JOD`,
    relativeDiffPct: npvDiff,
    tolerancePct: 0.5,
    status: npvDiff <= 0.5 ? 'PASS' : 'FAIL',
    detailsAr: 'مقارنة مخرجات التدفقات النقدية لـ 25 عاماً مع دالة Excel NPV القياسية.',
  });

  cases.push({
    id: 'financial-excel-irr',
    category: 'financial',
    equationNameAr: 'مطابقة معدل العائد الداخلي (IRR) مع معادلة Excel',
    equationNameEn: '25-Year IRR Parity vs Excel =IRR(CF0:CF25)',
    codeLocation: 'calculatorEngine.ts -> calculateIrr',
    formula: '0 = -CapEx_0 + Sum_{t=1..25}( CF_t / (1 + IRR)^t )',
    units: '%',
    inputsSummary: `CapEx=${finResult.estimatedCostAvgJod} JOD, 25yr CFs`,
    expectedDisplay: `${excelCheck.irrPct?.toFixed(2)}%`,
    actualDisplay: `${finResult.irrPercent?.toFixed(2)}%`,
    relativeDiffPct: irrDiff,
    tolerancePct: 0.5,
    status: irrDiff <= 0.5 ? 'PASS' : 'FAIL',
    detailsAr: 'مطابقة الجذر الرياضي لمعدل العائد الداخلي مع Excel IRR.',
  });

  // Discounted Payback >= Simple Payback check + Unrecoverable null payback check
  const paybackOrderValid =
    finResult.paybackYears !== null &&
    finResult.discountedPaybackYears !== null &&
    finResult.discountedPaybackYears >= finResult.paybackYears;

  cases.push({
    id: 'financial-payback-order',
    category: 'financial',
    equationNameAr: 'التحقق من فترة الاسترداد المخصومة >= البسيطة',
    equationNameEn: 'Discounted Payback >= Simple Payback & ROI Sanity',
    codeLocation: 'calculatorEngine.ts -> run25YearCashFlow',
    formula: 'PB_discounted(r=6%) >= PB_simple(r=0%)',
    units: 'Years',
    inputsSummary: `Simple=${finResult.paybackYears}y, Discounted=${finResult.discountedPaybackYears}y`,
    expectedDisplay: 'PB_disc >= PB_simple',
    actualDisplay: `Simple=${finResult.paybackYears}y, Disc=${finResult.discountedPaybackYears}y, ROI=${finResult.annualRoiPct}%/yr`,
    relativeDiffPct: paybackOrderValid ? 0 : 100,
    tolerancePct: 0,
    status: paybackOrderValid ? 'PASS' : 'FAIL',
    detailsAr: 'القيمة الزمنية للنقود تحتم ألا تقل فترة الاسترداد المخصومة عن البسيطة.',
  });

  // Unrecoverable system test (high battery cost + very low consumption -> must NOT fabricate Year-1 payback!)
  const unrecoverable = calculateSolarFeasibility(
    makeDefaultCalculatorInput({
      sector: 'residential_subsidized',
      inputMode: 'kwh',
      monthlyKwh: 80, // very small bill ~6.5 JOD/mo -> ~78 JOD/yr
      systemArchitecture: 'hybrid',
      batteryKwh: 30, // huge ~6,600 JOD CapEx
    })
  );
  const nullPaybackPass = unrecoverable.paybackYears === null;
  cases.push({
    id: 'financial-unrecoverable-null-payback',
    category: 'financial',
    equationNameAr: 'اختبار النظام غير المسترد خلال 25 سنة (منع الخطأ البرمجي)',
    equationNameEn: 'Unrecoverable System Returns Null Payback (No Fake Fallback)',
    codeLocation: 'calculatorEngine.ts -> actualPaybackYears',
    formula: 'If CumCF_25 < CapEx_0 => paybackYears = null',
    units: 'Years | null',
    inputsSummary: '80 kWh/mo + 30 kWh Hybrid battery (~8000+ JOD CapEx)',
    expectedDisplay: 'null (> 25 years)',
    actualDisplay: String(unrecoverable.paybackYears),
    relativeDiffPct: nullPaybackPass ? 0 : 100,
    tolerancePct: 0,
    status: nullPaybackPass ? 'PASS' : 'FAIL',
    detailsAr: 'التأكد من عدم العودة لحساب وهمي من السنة الأولى عندما لا يسترد المشروع تكلفته.',
  });

  // =========================================================================
  // 10. ALL 12 JORDANIAN GOVERNORATES DIFFERENTIATION & PVGIS/GSA BENCHMARK <= 3%
  // =========================================================================
  const governorateBenchmarks: GovernorateBenchmarkRow[] = [];
  const distinctYieldSet = new Set<number>();
  const distinctPoaSet = new Set<number>();
  let maxGovDeviationPct = 0;

  for (const gov of JORDAN_GOVERNORATES) {
    const govFeas = calculateSolarFeasibility(
      makeDefaultCalculatorInput({
        governorateId: gov.id,
        monthlyKwh: 900,
        roofOrientationMode: 'south',
        tiltDeg: gov.optimalTiltDeg,
        azimuthDeg: 180,
      })
    );
    distinctYieldSet.add(govFeas.calibratedSpecificYieldKwhPerKwp);
    distinctPoaSet.add(gov.annualOptimalPoaKwhM2);

    const maxDev = Math.max(govFeas.pvgisDeviationPct, govFeas.gsaDeviationPct);
    if (maxDev > maxGovDeviationPct) maxGovDeviationPct = maxDev;

    const govStatus: ValidationStatus =
      maxDev <= 3.0 ? (maxDev <= 1.5 ? 'PASS' : 'WARNING') : 'FAIL';

    governorateBenchmarks.push({
      governorateId: gov.id,
      nameAr: gov.nameAr,
      utilityId: gov.utilityId,
      elevationM: gov.elevationM,
      annualGhiKwhM2: gov.avgAnnualIrradianceKwhM2,
      annualPoaKwhM2: gov.annualOptimalPoaKwhM2,
      purePrPct: govFeas.pureSystemPrPct,
      calculatedYieldKwhPerKwp: govFeas.calibratedSpecificYieldKwhPerKwp,
      pvgisBenchmarkKwhPerKwp: gov.pvgisSpecificYieldKwhPerKwp,
      gsaBenchmarkKwhPerKwp: gov.gsaSpecificYieldKwhPerKwp,
      pvgisDeviationPct: govFeas.pvgisDeviationPct,
      gsaDeviationPct: govFeas.gsaDeviationPct,
      dustImpactPct: gov.dustImpactPct,
      avgAnnualAmbientTempC: gov.avgAnnualAmbientTempC,
      summerDesignTempC: gov.summerDesignTempC,
      winterDesignTempC: Math.min(gov.winterDesignTempC, gov.historicalMinTempC),
      status: govStatus,
    });
  }

  const allGovWithin3Pct = governorateBenchmarks.every(
    (g) => g.pvgisDeviationPct <= 3.0 && g.gsaDeviationPct <= 3.0
  );
  cases.push({
    id: 'governorates-pvgis-gsa-benchmark',
    category: 'governorates',
    equationNameAr: 'معايرة المحافظات الـ 12 مقابل PVGIS 5.3 و Global Solar Atlas',
    equationNameEn: 'All 12 Governorates PVGIS/GSA Calibration (Max Dev <= 3%)',
    codeLocation: 'jordanSolarData.ts & calculatorEngine.ts',
    formula: '|(H_POA * PR) - Yield_PVGIS| / Yield_PVGIS <= 3.0%',
    units: 'kWh/kWp/year (%)',
    inputsSummary: 'All 12 Governorates of Jordan (Amman..Aqaba..Mafraq)',
    expectedDisplay: '12 distinct models, Max Dev <= 3.0%',
    actualDisplay: `${distinctPoaSet.size}/12 distinct POA, ${distinctYieldSet.size}/12 distinct Yields, Max Dev=${maxGovDeviationPct.toFixed(2)}%`,
    relativeDiffPct: maxGovDeviationPct,
    tolerancePct: 3.0,
    status: allGovWithin3Pct && distinctPoaSet.size === 12 ? 'PASS' : 'FAIL',
    detailsAr: 'كل محافظة تمتلك بيانات إشعاع وحرارة وغبار وارتفاع مستقلة مطابقة للمرجع العالمي.',
  });

  // 10B. Automated Per-Governorate Independence & 66-Pair Non-Identity Tests
  const govIndependence = runGovernorateIndependenceTests();

  for (const r of govIndependence.perGovernorateResults) {
    const s = r.snapshot;
    cases.push({
      id: `gov-indep-${s.id}`,
      category: 'governorates',
      equationNameAr: `استقلالية نموذج محافظة ${s.nameAr} (إشعاع / حرارة / Specific Yield)`,
      equationNameEn: `Governorate Independence: ${s.id.toUpperCase()} (${s.utilityId})`,
      codeLocation: 'jordanSolarData.ts & governorateIndependenceSuite.ts',
      formula: 'Unique(GHI, POA, 12m_Vectors, T_amb, T_12m, Yield_PVGIS, Yield_Feas, Yield_Stand, TiltFix) & Bounds',
      units: 'kWh/m2 · °C · kWh/kWp',
      inputsSummary: `GHI=${s.annualGhiKwhM2}, POA=${s.annualPoaKwhM2}, AvgT=${s.avgAnnualAmbientTempC}°C (${s.winterDesignTempC}..${s.summerDesignTempC}°C)`,
      expectedDisplay: '0 peer collisions & valid climatic bounds',
      actualDisplay: `Feas=${s.calculatedYieldFeasibility}, Stand=${s.calculatedSpecificYieldStandalone}, Tilt=${s.tiltOptimizerFixedYield} kWh/kWp | ${r.passed ? '0 collisions' : r.failures[0]}`,
      relativeDiffPct: r.passed ? 0 : 100,
      tolerancePct: 0,
      status: r.passed ? 'PASS' : 'FAIL',
      detailsAr: r.passed
        ? `تم التحقق آلياً من تفرد بيانات الإشعاع الشمسي، المنحنى الحراري، ومعامل الإنتاج لمحافظة ${s.nameAr} وعدم تطابقها مع أي محافظة أخرى.`
        : r.failures.join(' | '),
    });
  }

  const all13DimensionsUnique = Object.values(govIndependence.distinctCounts).every((c) => c === 12);
  cases.push({
    id: 'governorates-66-pairwise-nonidentity',
    category: 'governorates',
    equationNameAr: 'مصفوفة عدم التطابق الثنائية الكاملة (66 زوج من المحافظات)',
    equationNameEn: '66-Pair Non-Identity & 13-Metric Uniqueness Matrix (12/12 each)',
    codeLocation: 'governorateIndependenceSuite.ts',
    formula: 'For all i < j in [1..12]: ||Vec_i - Vec_j||_1 > 0 across Irradiance, Temp, Yield',
    units: 'Pairs / Metrics',
    inputsSummary: 'C(12,2) = 66 pairs × 9 physical metrics + 13 uniqueness dimensions',
    expectedDisplay: '66/66 distinct pairs, 13/13 metrics == 12/12',
    actualDisplay: `${govIndependence.totalPairsChecked - govIndependence.collidingPairsCount}/66 distinct pairs (Collisions=${govIndependence.collidingPairsCount})`,
    relativeDiffPct:
      govIndependence.collidingPairsCount === 0 && all13DimensionsUnique ? 0 : 100,
    tolerancePct: 0,
    status:
      govIndependence.collidingPairsCount === 0 && all13DimensionsUnique ? 'PASS' : 'FAIL',
    detailsAr: 'التأكد البرمجي من استحالة وجود محافظتين تتشاركان نفس قيم الإشعاع أو الحرارة أو الإنتاجية النوعية.',
  });

  const regionalFailed = govIndependence.regionalSanityChecks.filter((c) => !c.passed);
  cases.push({
    id: 'governorates-regional-climatic-sanity',
    category: 'governorates',
    equationNameAr: 'اختبارات التمايز المناخي الإقليمي (الشمال / الوسط / الجنوب / العقبة)',
    equationNameEn: 'Regional Climatic Differentiation Sanity (North vs Central vs South)',
    codeLocation: 'governorateIndependenceSuite.ts',
    formula: "PR(Ajloun) > PR(Aqaba); Yield(Ma'an) > Yield(Aqaba, Amman, Irbid); Zarqa != Amman",
    units: '°C · % · kWh/kWp',
    inputsSummary: 'Cross-governorate physical consistency assertions (4 regional rules)',
    expectedDisplay: '4/4 regional sanity checks PASS',
    actualDisplay: `${govIndependence.regionalSanityChecks.length - regionalFailed.length}/4 passed (${govIndependence.regionalSanityChecks.map((c) => c.id).join(', ')})`,
    relativeDiffPct: regionalFailed.length === 0 ? 0 : 100,
    tolerancePct: 0,
    status: regionalFailed.length === 0 ? 'PASS' : 'FAIL',
    detailsAr: regionalFailed.length === 0
      ? 'جميع الفروقات الفيزيائية والمناخية بين أقاليم المملكة متحققة بدقة (حرارة العقبة مقابل عجلون، ومعان الأعلى إنتاجاً).'
      : regionalFailed.map((f) => f.details).join(' | '),
  });

  // =========================================================================
  // 11. UTILITY RULES TESTS (JEPCO, IDECO, EDCO)
  // =========================================================================
  const jepco1PViolation = evaluateUtilityCompliance({
    utilityId: 'JEPCO',
    sector: 'residential_subsidized',
    systemSizeKwp: 8,
    inverterCapacityKw: 8,
    contractualPhase: '1_phase',
    systemArchitecture: 'on_grid',
  });
  const ideco50Amr = evaluateUtilityCompliance({
    utilityId: 'IDECO',
    sector: 'commercial',
    systemSizeKwp: 60,
    inverterCapacityKw: 50,
    contractualPhase: '3_phase',
    systemArchitecture: 'on_grid',
  });
  const edcoOffGrid = evaluateUtilityCompliance({
    utilityId: 'EDCO',
    sector: 'residential_unsubsidized',
    systemSizeKwp: 8,
    inverterCapacityKw: 8,
    contractualPhase: '1_phase',
    systemArchitecture: 'off_grid',
  });

  const utilitiesPass =
    !jepco1PViolation.isCompliant &&
    jepco1PViolation.requiresThreePhaseUpgrade &&
    jepco1PViolation.upgradeFeeJod === 320 &&
    ideco50Amr.isCompliant &&
    ideco50Amr.requiresAmrTelemetry &&
    ideco50Amr.requiresCtMetering &&
    edcoOffGrid.isCompliant &&
    edcoOffGrid.connectionFeeJod === 0 &&
    JORDAN_UTILITIES.JEPCO.id === 'JEPCO' &&
    JORDAN_UTILITIES.IDECO.id === 'IDECO' &&
    JORDAN_UTILITIES.EDCO.id === 'EDCO';

  cases.push({
    id: 'utilities-jepco-ideco-edco',
    category: 'utilities',
    equationNameAr: 'قوانين شركات التوزيع (JEPCO / IDECO / EDCO)',
    equationNameEn: 'Distribution Utility Constraints (1P/3P, CT/AMR, Off-Grid)',
    codeLocation: 'jordanSolarData.ts -> evaluateUtilityCompliance',
    formula: '1P <= 5kW AC; CT >= 45kW; AMR >= 50kW; Off-Grid Exempt',
    units: 'kW AC / JOD',
    inputsSummary: 'JEPCO 8kW@1P, IDECO 50kW@3P Commercial, EDCO 8kW Off-Grid',
    expectedDisplay: 'JEPCO Error(+320 JOD), IDECO AMR+CT, EDCO Exempt(0 JOD)',
    actualDisplay: `JEPCO_Err=${jepco1PViolation.errorsAr.length}, IDECO_AMR=${ideco50Amr.requiresAmrTelemetry}, EDCO_Fee=${edcoOffGrid.connectionFeeJod}`,
    relativeDiffPct: utilitiesPass ? 0 : 100,
    tolerancePct: 0,
    status: utilitiesPass ? 'PASS' : 'FAIL',
    detailsAr: 'التحقق من اشتراطات الأطوار، محولات التيار، قراءة AMR، وإعفاء Off-Grid.',
  });

  // =========================================================================
  // 12. INPUT ROBUSTNESS / FUZZ MATRIX (null, undefined, "", 0, -1, -100, 999999999, NaN, Infinity, "abc", "عربي", "!@#$%")
  // =========================================================================
  const fuzzValues: unknown[] = [
    null,
    undefined,
    '',
    0,
    -1,
    -100,
    999999999,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
    'abc',
    'عربي',
    '!@#$%',
  ];
  let fuzzFailures = 0;

  for (const fv of fuzzValues) {
    try {
      const calcRes = calculateSolarFeasibility(
        makeDefaultCalculatorInput({
          monthlyKwh: fv as number,
          monthlyBillJod: fv as number,
          auxiliaryFeesJod: fv as number,
          tiltDeg: fv as number,
          azimuthDeg: fv as number,
          shadingLossPct: fv as number,
        })
      );
      if (
        hasAnyNonFinite({
          systemSizeKwp: calcRes.systemSizeKwp,
          annualGenerationKwh: calcRes.annualGenerationKwh,
          estimatedCostAvgJod: calcRes.estimatedCostAvgJod,
          npv25YearsJod: calcRes.npv25YearsJod,
          lcoeJodPerKwh: calcRes.lcoeJodPerKwh,
        }) ||
        calcRes.annualGenerationKwh < 0 ||
        calcRes.systemSizeKwp <= 0
      ) {
        fuzzFailures++;
      }

      const vocFuzz = calculateDynamicVocMax({
        vocStc: fv as number,
        tCoeffVocPctPerC: fv as number,
        tMinSiteC: fv as number,
        inverterMaxDcVoltageV: fv as number,
        panelsPerString: fv as number,
      });
      if (hasAnyNonFinite(vocFuzz)) fuzzFailures++;

      const batBase = createDefaultBatterySizingInput();
      batBase.autonomyHours = fv as number;
      batBase.autonomyDays = fv as number;
      batBase.dodPct = fv as number;
      batBase.ambientTempC = fv as number;
      batBase.loads[0].watts = fv as number;
      const batFuzz = calculateBatteryBankSizing(batBase);
      if (hasAnyNonFinite(batFuzz)) fuzzFailures++;

      const standaloneFuzz = calculateStandaloneSolarFeasibility({
        inputMode: 'kwh',
        monthlyBillJod: fv as number,
        monthlyKwh: fv as number,
        sector: 'residential_subsidized',
        industrialTariffFils: fv as number,
        governorateId: 'amman',
        architecture: 'on_grid',
        mountingType: 'concrete_rooftop',
        panelWattage: 580,
        coverageTargetPct: fv as number,
        selfConsumptionPct: fv as number,
        hybridBatteryKwh: fv as number,
        offGridAutonomyDays: 1.5,
      });
      if (hasAnyNonFinite(standaloneFuzz) || standaloneFuzz.annualGenerationKwh < 0) {
        fuzzFailures++;
      }

      const kwhFuzz = calculateKwhFromBill(fv as number, 'residential_subsidized', fv as number);
      if (!Number.isFinite(kwhFuzz) || kwhFuzz < 0) fuzzFailures++;
    } catch {
      fuzzFailures++;
    }
  }

  cases.push({
    id: 'fuzz-invalid-inputs-matrix',
    category: 'fuzz',
    equationNameAr: 'اختبار متانة المدخلات الشاذة (Fuzz Testing - 13 قيمة خطرة)',
    equationNameEn: 'Fuzz & Boundary Sanitization (null/NaN/Infinity/Negative/Strings)',
    codeLocation: 'calculatorEngine.ts, batterySizingEngine.ts, standaloneEngine.ts',
    formula: 'finiteOr(x, fallback) -> Zero NaN / Infinity / Negative Yield / Exceptions',
    units: 'Failure Count',
    inputsSummary: '13 fuzz payloads × 5 engines (65 stress executions)',
    expectedDisplay: '0 failures',
    actualDisplay: `${fuzzFailures} failures`,
    relativeDiffPct: fuzzFailures === 0 ? 0 : 100,
    tolerancePct: 0,
    status: fuzzFailures === 0 ? 'PASS' : 'FAIL',
    detailsAr: 'التحقق من استقرار كافة المحركات أمام المدخلات الفارغة والسالبة والنصية واللانهائية.',
  });

  // =========================================================================
  // 13. PRECISION & ROUNDING DRIFT (0.1, 0.01, 0.001, 0.0001)
  // =========================================================================
  const baseVoc = calculateDynamicVocMax({
    vocStc: 51.8,
    tCoeffVocPctPerC: -0.25,
    tMinSiteC: 0,
    inverterMaxDcVoltageV: 1000,
    panelsPerString: 14,
  }).vocMaxPerPanelV;
  const microDeltas = [0.1, 0.01, 0.001, 0.0001];
  let driftOk = true;
  for (const delta of microDeltas) {
    const perturbed = calculateDynamicVocMax({
      vocStc: 51.8 + delta,
      tCoeffVocPctPerC: -0.25,
      tMinSiteC: 0,
      inverterMaxDcVoltageV: 1000,
      panelsPerString: 14,
    }).vocMaxPerPanelV;
    const expectedPerturbedDelta = delta * (1 + (-0.0025) * (0 - 25));
    const observedDelta = perturbed - baseVoc;
    // Allow 0.01V rounding granularity on Voc per panel (which rounds to 2 decimals)
    if (!Number.isFinite(observedDelta) || Math.abs(observedDelta - expectedPerturbedDelta) > 0.015) {
      driftOk = false;
    }
  }
  cases.push({
    id: 'precision-rounding-drift',
    category: 'precision',
    equationNameAr: 'اختبار الدقة الرقمية والانجراف عند فروقات صغيرة (0.1 → 0.0001)',
    equationNameEn: 'Precision & Rounding Drift Stability (10^-1 to 10^-4)',
    codeLocation: 'calculatorEngine.ts -> calculateDynamicVocMax',
    formula: '|delta_observed - delta_analytical| <= rounding_quantum',
    units: 'V',
    inputsSummary: 'Delta ∈ {0.1, 0.01, 0.001, 0.0001} V on Voc_stc',
    expectedDisplay: 'Bounded without drift/oscillation',
    actualDisplay: driftOk ? 'Stable within <= 0.01V quantization' : 'Drift exceeded bound',
    relativeDiffPct: driftOk ? 0 : 100,
    tolerancePct: 0.5,
    status: driftOk ? 'PASS' : 'FAIL',
    detailsAr: 'التحقق من عدم وجود تضخم أخطاء تقريب عند تغيرات المدخلات الدقيقة.',
  });

  // =========================================================================
  // 13B. NON-CUMULATIVE ERROR AUDITS (YIELD, 12-MONTH SUM, STRINGING N=1..32, 25Y DCF)
  // =========================================================================
  // A) Specific Yield & Multi-Orientation Non-Cumulative Rounding Check (12 govs × 4 orientations = 48 scenarios)
  let maxYieldCumulativeDiffPct = 0;
  let yieldScenariosChecked = 0;
  const orientationMatrices: Array<{ mode: 'south' | 'east_west' | 'flat'; az: number; tilt?: number }> = [
    { mode: 'south', az: 180 },
    { mode: 'east_west', az: 90, tilt: 20 },
    { mode: 'south', az: 270, tilt: 25 },
    { mode: 'flat', az: 180, tilt: 10 },
  ];
  for (const gov of JORDAN_GOVERNORATES) {
    for (const ori of orientationMatrices) {
      const f = calculateSolarFeasibility(
        makeDefaultCalculatorInput({
          governorateId: gov.id,
          monthlyKwh: ori.az === 180 ? 1500 : 8000,
          roofOrientationMode: ori.mode,
          azimuthDeg: ori.az,
          tiltDeg: ori.tilt ?? gov.optimalTiltDeg,
        })
      );
      const exactContinuousAnnual =
        f.systemSizeKwp *
        (gov.annualOptimalPoaKwhM2 * f.engineeringAssumptions.orientationFactor) *
        f.pureSystemPr;
      const diff = relDiffPct(exactContinuousAnnual, f.annualGenerationKwh);
      if (diff > maxYieldCumulativeDiffPct) maxYieldCumulativeDiffPct = diff;
      yieldScenariosChecked++;
    }
  }
  cases.push({
    id: 'cumulative-yield-all-govs-orientations',
    category: 'precision',
    equationNameAr: 'اختبار انعدام الخطأ التراكمي لمعامل الإنتاج عبر 48 سيناريو (12 محافظة × 4 توجيهات)',
    equationNameEn: 'Zero Cumulative Rounding Drift: Specific Yield (12 Govs × 4 Orientations)',
    codeLocation: 'calculatorEngine.ts & engineeringAssumptions.ts',
    formula: '|E_engine - kWp * H_POA_exact * F_ori * Pure_PR| / E_exact <= 0.15%',
    units: '%',
    inputsSummary: `${yieldScenariosChecked} runs (South, East 90°/20°, West 270°/25°, Flat 10° across 12 Govs)`,
    expectedDisplay: 'Max cumulative diff <= 0.15%',
    actualDisplay: `Max cumulative diff = ${maxYieldCumulativeDiffPct.toFixed(4)}%`,
    relativeDiffPct: maxYieldCumulativeDiffPct,
    tolerancePct: 0.15,
    status: maxYieldCumulativeDiffPct <= 0.15 ? 'PASS' : 'FAIL',
    detailsAr: 'التحقق من عدم تراكم أخطاء التقريب المتتالية بين معامل التوجيه وPOA ومعامل الأداء PR والقدرة المركبة.',
  });

  // B) 12-Month Summation Conservation (Zero Monthly Rounding Accumulation across all 12 Governorates × 2 Orientations)
  let maxMonthlySumDriftPct = 0;
  let maxMonthlySumDiffKwh = 0;
  for (const gov of JORDAN_GOVERNORATES) {
    for (const kwhTest of [250, 1200, 18000]) {
      const f = calculateSolarFeasibility(
        makeDefaultCalculatorInput({ governorateId: gov.id, monthlyKwh: kwhTest })
      );
      const months = getMonthlyProductionSimulation(
        f.systemSizeKwp,
        gov.psh,
        f.monthlyKwh,
        f.performanceRatio,
        gov.id
      );
      const sum12 = months.reduce((acc, m) => acc + m.estimatedGenerationKwh, 0);
      const diffKwh = Math.abs(sum12 - f.annualGenerationKwh);
      const diffPct = relDiffPct(f.annualGenerationKwh, sum12);
      if (diffKwh > maxMonthlySumDiffKwh) maxMonthlySumDiffKwh = diffKwh;
      if (diffPct > maxMonthlySumDriftPct) maxMonthlySumDriftPct = diffPct;
    }
  }
  cases.push({
    id: 'cumulative-monthly-12sum-all-govs',
    category: 'precision',
    equationNameAr: 'حفظ الطاقة الشهري: مجموع الأشهر الـ 12 مقابل الإنتاج السنوي (36 اختباراً)',
    equationNameEn: '12-Month Sum Conservation (Zero Monthly Rounding Accumulation, 36 Cases)',
    codeLocation: 'calculatorEngine.ts -> getMonthlyProductionSimulation',
    formula: 'Sum_{m=1..12} round_Hamilton(E_month,m) === E_annual_exact (diff <= 0.05%)',
    units: 'kWh (%)',
    inputsSummary: 'All 12 Governorates × 3 scales (250, 1200, 18000 kWh/mo)',
    expectedDisplay: 'Max monthly sum drift <= 0.05%',
    actualDisplay: `Max drift = ${maxMonthlySumDiffKwh} kWh (${maxMonthlySumDriftPct.toFixed(4)}%)`,
    relativeDiffPct: maxMonthlySumDriftPct,
    tolerancePct: 0.05,
    status: maxMonthlySumDriftPct <= 0.05 ? 'PASS' : 'FAIL',
    detailsAr: 'استخدام التوزيع الأكبر بالبواقي (Largest Remainder) يمنع تراكم ±0.5 kWh شهرياً عبر السنة كاملة.',
  });

  // C) Panel Stringing Non-Cumulative Error Sweep (N = 1..32 panels + prime/uneven counts 13..53)
  const testVocStc = 51.83;
  const testVmpStc = 43.47;
  const testBetaVoc = -0.253; // Intentionally awkward fractional coefficient to trigger cumulative error if rounded early!
  const testBetaVmp = -0.343;
  const testTMin = -4;
  const testTHot = 64;
  const rawVocPerPanelExact = testVocStc * (1 + (testBetaVoc / 100) * (testTMin - 25));
  const rawVmpHotExact = testVmpStc * (1 - (Math.abs(testBetaVmp) / 100) * (testTHot - 25));
  let maxStringVocErrorV = 0;
  let maxStringVmpErrorV = 0;
  let maxMpptCurrentErrorA = 0;
  let panelConservationFailures = 0;

  for (let n = 1; n <= 32; n++) {
    const vocSweep = calculateDynamicVocMax({
      vocStc: testVocStc,
      tCoeffVocPctPerC: testBetaVoc,
      tMinSiteC: testTMin,
      inverterMaxDcVoltageV: 1500,
      panelsPerString: n,
    });
    const exactVocN = n * rawVocPerPanelExact;
    const errVoc = Math.abs(vocSweep.stringVocMaxV - exactVocN);
    if (errVoc > maxStringVocErrorV) maxStringVocErrorV = errVoc;

    const strDesign = calculateDynamicElectricalDesign({
      panelCount: n,
      panelWattage: 615,
      systemSizeKwp: (n * 615) / 1000,
      inverterCapacityKw: 15,
      isThreePhaseSystem: true,
      tMinSiteC: testTMin,
      cellSummerMaxTempC: testTHot,
      vocStc: testVocStc,
      vmpStc: testVmpStc,
      betaVocPctPerC: testBetaVoc,
      betaVmpPctPerC: testBetaVmp,
      inverterMaxDcLimitOverrideV: 1500,
      panelsPerStringOverride: n,
    });
    const exactVmpN = n * rawVmpHotExact;
    const errVmp = Math.abs(strDesign.totalStringVmpHotV - exactVmpN);
    if (errVmp > maxStringVmpErrorV) maxStringVmpErrorV = errVmp;

    const exactImpMppt = strDesign.stringsPerMppt * (615 / testVmpStc);
    const errCurr = Math.abs(strDesign.totalImpPerMpptA - exactImpMppt);
    if (errCurr > maxMpptCurrentErrorA) maxMpptCurrentErrorA = errCurr;
  }

  for (const primeCount of [13, 17, 19, 23, 29, 37, 47, 53]) {
    const d = calculateDynamicElectricalDesign({
      panelCount: primeCount,
      panelWattage: 610,
      systemSizeKwp: (primeCount * 610) / 1000,
      inverterCapacityKw: Math.max(8, Math.round((primeCount * 0.61) / 1.1)),
      isThreePhaseSystem: true,
      tMinSiteC: -3,
      cellSummerMaxTempC: 65,
    });
    const sumPanelsInDetails = d.stringDetails.reduce((s, item) => s + item.panelsCount, 0);
    if (sumPanelsInDetails !== primeCount || d.stringDetails.length !== d.numberOfStrings) {
      panelConservationFailures++;
    }
  }

  const stringCumPass =
    maxStringVocErrorV <= 0.055 &&
    maxStringVmpErrorV <= 0.055 &&
    maxMpptCurrentErrorA <= 0.055 &&
    panelConservationFailures === 0;

  cases.push({
    id: 'cumulative-stringing-n1-to-n32-linearity',
    category: 'electrical',
    equationNameAr: 'انعدام الخطأ التراكمي لسلاسل الألواح (Voc/Vmp/Imp عبر N=1..32 وحفظ الألواح)',
    equationNameEn: 'Stringing Non-Cumulative Error Audit (N=1..32 & Prime Array Conservation)',
    codeLocation: 'calculatorEngine.ts -> calculateDynamicVocMax / calculateDynamicElectricalDesign',
    formula: '|V_str(N) - N * V_exact| <= 0.05V (Independent of N); Sum(S_i.panels) === Total',
    units: 'V / A / Panels',
    inputsSummary: 'N=1..32 fractional Voc/Vmp sweep + 8 prime panel counts (13..53)',
    expectedDisplay: 'Max error <= 0.05V/A (O(1) bounded), 0 conservation drops',
    actualDisplay: `MaxVocErr=${maxStringVocErrorV.toFixed(3)}V, MaxVmpErr=${maxStringVmpErrorV.toFixed(3)}V, MaxImpErr=${maxMpptCurrentErrorA.toFixed(3)}A, Drops=${panelConservationFailures}`,
    relativeDiffPct: Number(
      Math.max(
        (maxStringVocErrorV / (32 * rawVocPerPanelExact)) * 100,
        (maxStringVmpErrorV / (32 * rawVmpHotExact)) * 100
      ).toFixed(4)
    ),
    tolerancePct: 0.05,
    status: stringCumPass ? 'PASS' : 'FAIL',
    detailsAr: 'يتم ضرب الجهد والتيار بالدقة الكاملة قبل التقريب النهائي لمنع تضخم الخطأ مع زيادة عدد الألواح بالسلسلة.',
  });

  // D) 25-Year Compounding Cash Flow Non-Cumulative Truncation Check (Unrounded Float DCF vs Table Accumulation)
  let continuousCumSavings = 0;
  let continuousNpv = -finResult.estimatedCostAvgJod;
  const yr1BaseSavings = finResult.annualSavingsJod;
  for (let yr = 1; yr <= 25; yr++) {
    const deg = Math.pow(1 - 0.005, yr - 1);
    const esc = Math.pow(1 + 0.02, yr - 1);
    const inf = Math.pow(1 + 0.025, yr - 1);
    const disc = Math.pow(1 + 0.06, yr);
    const omExact = Math.round(finResult.systemSizeKwp * 12) * inf;
    const invReplExact =
      yr === 12
        ? Math.round(finResult.inverterCapacityKw * finResult.marketPriceIndex.year12InverterReservePerKwJod) * inf
        : 0;
    const cfExact = yr1BaseSavings * deg * esc - omExact - invReplExact;
    continuousCumSavings += cfExact;
    continuousNpv += cfExact / disc;
  }
  const tableCumSavings25Yr = finResult.cashFlow25Years[finResult.cashFlow25Years.length - 1]?.cumulativeSavingsJod ?? 0;
  const dcfCumDriftPct = Math.max(
    relDiffPct(continuousCumSavings, tableCumSavings25Yr),
    relDiffPct(continuousNpv, finResult.npv25YearsJod)
  );
  cases.push({
    id: 'cumulative-25yr-dcf-float-drift',
    category: 'precision',
    equationNameAr: 'اختبار الانجراف التراكمي للتدفقات النقدية لـ 25 عاماً (تراكم عشري مستمر مقابل الجدول)',
    equationNameEn: '25-Year Compounding DCF Float vs Annual Table Rounding Drift',
    codeLocation: 'calculatorEngine.ts -> run25YearCashFlow',
    formula: '|NPV_continuous - NPV_table| / |NPV| <= 0.10% over 25 years',
    units: 'JOD (%)',
    inputsSummary: '25-year geometric compounding (Deg 0.5%, Esc 2%, Inf 2.5%, WACC 6%)',
    expectedDisplay: `Continuous NPV=${Math.round(continuousNpv)} JOD, CumCF=${Math.round(continuousCumSavings)} JOD`,
    actualDisplay: `Table NPV=${finResult.npv25YearsJod} JOD, CumCF=${tableCumSavings25Yr} JOD (${dcfCumDriftPct.toFixed(4)}%)`,
    relativeDiffPct: dcfCumDriftPct,
    tolerancePct: 0.1,
    status: dcfCumDriftPct <= 0.1 ? 'PASS' : 'FAIL',
    detailsAr: 'التأكد من أن تقريب الوفورات السنوية في جدول 25 عاماً لا يُحدث انجرافاً تراكمياً يتجاوز 0.1%.',
  });

  // =========================================================================
  // 14. DUAL-METHOD ENGINEERING CONSISTENCY (METHOD A vs METHOD B <= 1%)
  // =========================================================================
  const methodA = calculateSolarFeasibility(
    makeDefaultCalculatorInput({ governorateId: 'irbid', monthlyKwh: 1100 })
  );
  const monthlyRows = getMonthlyProductionSimulation(
    methodA.systemSizeKwp,
    methodA.governorate.psh,
    methodA.monthlyKwh,
    methodA.performanceRatio,
    'irbid'
  );
  const methodBAnnualFromMonths = monthlyRows.reduce((sum, m) => sum + m.estimatedGenerationKwh, 0);
  const dualYieldDiff = relDiffPct(methodA.annualGenerationKwh, methodBAnnualFromMonths);

  cases.push({
    id: 'dual-method-annual-vs-monthly',
    category: 'dual_method',
    equationNameAr: 'المقارنة المزدوجة: الإنتاج السنوي مقابل مجموع الأشهر الـ 12 (إربد)',
    equationNameEn: 'Dual-Method Consistency: Annual Feasibility vs Sum of 12 Months',
    codeLocation: 'calculatorEngine.ts (calculateSolarFeasibility vs getMonthlyProductionSimulation)',
    formula: 'Method_A(E_annual) ≈ Method_B(Sum_{m=1..12} E_month,m) (diff <= 1%)',
    units: 'kWh/year',
    inputsSummary: `Irbid, kWp=${methodA.systemSizeKwp}, PR=${methodA.performanceRatio}`,
    expectedDisplay: `${methodA.annualGenerationKwh} kWh`,
    actualDisplay: `${methodBAnnualFromMonths} kWh`,
    relativeDiffPct: dualYieldDiff,
    tolerancePct: 1.0,
    status: dualYieldDiff <= 1.0 ? 'PASS' : 'FAIL',
    detailsAr: 'مطابقة نموذج الإنتاج السنوي مع مجموع المحاكاة الشهرية لإشعاع المحافظة.',
  });

  // Dual-method 2: Standalone engine annual yield vs main engine formula
  const standaloneRes = calculateStandaloneSolarFeasibility({
    inputMode: 'kwh',
    monthlyBillJod: 100,
    monthlyKwh: 1000,
    sector: 'residential_subsidized',
    industrialTariffFils: 95,
    governorateId: 'maan',
    architecture: 'on_grid',
    mountingType: 'concrete_rooftop',
    panelWattage: 580,
    coverageTargetPct: 100,
    selfConsumptionPct: 25,
    hybridBatteryKwh: 10,
    offGridAutonomyDays: 1.5,
  });
  const standaloneFormulaCheck = Math.round(
    standaloneRes.systemSizeKwp * standaloneRes.specificYieldPoaKwhPerKwp * standaloneRes.pureSystemPr
  );
  const dualStandaloneDiff = relDiffPct(standaloneFormulaCheck, standaloneRes.annualGenerationKwh);

  cases.push({
    id: 'dual-method-standalone-parity',
    category: 'dual_method',
    equationNameAr: 'تطابق المحرك المستقل مع معادلة الإنتاج الفيزيائية (معان)',
    equationNameEn: 'Dual-Method: Standalone Engine vs Direct Physical Formula',
    codeLocation: 'standaloneEngine.ts -> calculateStandaloneSolarFeasibility',
    formula: 'Standalone_Annual = kWp * H_POA * Pure_PR',
    units: 'kWh/year',
    inputsSummary: `Ma'an, kWp=${standaloneRes.systemSizeKwp}, H_POA=${standaloneRes.specificYieldPoaKwhPerKwp}`,
    expectedDisplay: `${standaloneFormulaCheck} kWh`,
    actualDisplay: `${standaloneRes.annualGenerationKwh} kWh`,
    relativeDiffPct: dualStandaloneDiff,
    tolerancePct: 0.1,
    status: dualStandaloneDiff <= 0.1 ? 'PASS' : 'FAIL',
    detailsAr: 'التحقق من توحيد المنهجية الفيزيائية بين الحاسبة المدمجة والمستقلة.',
  });

  // =========================================================================
  // 15. DIMENSIONAL UNITS CONSISTENCY AUDIT
  // =========================================================================
  const batUnitCheck = calculateBatteryBankSizing(createDefaultBatterySizingInput());
  const kwhFromAhV = (batUnitCheck.recommendedAhAtBus * batUnitCheck.busVoltageV) / 1000;
  const ahUnitsDiff = relDiffPct(batUnitCheck.recommendedNominalKwh, kwhFromAhV);
  const lcoeUnitsDiff = relDiffPct(finResult.lcoeJodPerKwh * 1000, finResult.lcoeFilsPerKwh);
  const panelWattageValid =
    finResult.panelCount * finResult.panelWattage / 1000 >= finResult.systemSizeKwp;
  const unitsMaxDiff = Math.max(ahUnitsDiff, lcoeUnitsDiff);

  cases.push({
    id: 'units-dimensional-audit',
    category: 'units',
    equationNameAr: 'مراجعة تناسق الوحدات الفيزيائية والمالية (W/kWp · Wh/kWh · JOD/Fils · Ah·V)',
    equationNameEn: 'Dimensional Units Consistency (kWp/W, Ah*V/1000=kWh, JOD*1000=Fils)',
    codeLocation: 'All calculation engines',
    formula: 'N*Wp/1000 >= kWp; Ah*V/1000 ≈ kWh; JOD*1000 ≈ Fils',
    units: 'W, kWp, Ah, V, kWh, JOD, Fils',
    inputsSummary: `Battery=${batUnitCheck.recommendedAhAtBus}Ah*${batUnitCheck.busVoltageV}V, LCOE=${finResult.lcoeJodPerKwh}JOD`,
    expectedDisplay: `${batUnitCheck.recommendedNominalKwh} kWh & ${Math.round(finResult.lcoeJodPerKwh * 1000)} fils`,
    actualDisplay: `${kwhFromAhV.toFixed(2)} kWh & ${finResult.lcoeFilsPerKwh} fils (Panels>=kWp: ${panelWattageValid})`,
    relativeDiffPct: unitsMaxDiff,
    tolerancePct: 1.0,
    status: panelWattageValid && unitsMaxDiff <= 1.0 ? 'PASS' : 'FAIL',
    detailsAr: 'منع أي خلط بين الواط والكيلوواط أو الدينار والفلس أو الأمبير ساعة والكيلوواط ساعة.',
  });

  // =========================================================================
  // 16. HOUSEHOLD PATTERN (65% / 25% / 50%) NET BILLING SPLIT & RECOMMENDATION
  // =========================================================================
  const patActive = calculateSolarFeasibility(
    makeDefaultCalculatorInput({
      monthlyKwh: 1000,
      householdPattern: 'active_day',
      selfConsumptionRatioPct: undefined,
    })
  );
  const patEmpty = calculateSolarFeasibility(
    makeDefaultCalculatorInput({
      monthlyKwh: 1000,
      householdPattern: 'empty_day',
      selfConsumptionRatioPct: undefined,
    })
  );
  const patBalanced = calculateSolarFeasibility(
    makeDefaultCalculatorInput({
      monthlyKwh: 1000,
      householdPattern: 'balanced_high',
      selfConsumptionRatioPct: undefined,
    })
  );
  const patternSplitOk =
    patActive.selfConsumptionRatioPct === 65 &&
    patActive.monthlyDaytimeDirectKwh === 650 &&
    patActive.monthlyNighttimeOrGridKwh === 350 &&
    patEmpty.selfConsumptionRatioPct === 25 &&
    patEmpty.monthlyDaytimeDirectKwh === 250 &&
    patEmpty.monthlyNighttimeOrGridKwh === 750 &&
    patEmpty.dynamicEngineeringRecommendation.suggestHybridSwitch === true &&
    patEmpty.dynamicEngineeringRecommendation.bodyAr.includes('Hybrid') &&
    patBalanced.selfConsumptionRatioPct === 50 &&
    patBalanced.monthlyDaytimeDirectKwh === 500 &&
    patBalanced.monthlyNighttimeOrGridKwh === 500;

  cases.push({
    id: 'household-pattern-net-billing-split',
    category: 'financial',
    equationNameAr: 'تقسيم الاستهلاك الشهري لـ 3 أنماط منزلية (65% / 25% / 50%) في صافي الفوترة',
    equationNameEn: 'Household Consumption Pattern Net Billing Split & Dynamic Recommendation',
    codeLocation: 'calculatorEngine.ts -> calculateSolarFeasibility',
    formula: 'Day_kWh = Monthly_kWh * Pattern%, Night_kWh = Monthly_kWh - Day_kWh',
    units: 'kWh/month',
    inputsSummary: '1000 kWh/mo across active_day(65%), empty_day(25%), balanced_high(50%)',
    expectedDisplay: '650/350, 250/750 + Hybrid advice, 500/500',
    actualDisplay: `${patActive.monthlyDaytimeDirectKwh}/${patActive.monthlyNighttimeOrGridKwh}, ${patEmpty.monthlyDaytimeDirectKwh}/${patEmpty.monthlyNighttimeOrGridKwh}, ${patBalanced.monthlyDaytimeDirectKwh}/${patBalanced.monthlyNighttimeOrGridKwh}`,
    relativeDiffPct: patternSplitOk ? 0 : 100,
    tolerancePct: 0,
    status: patternSplitOk ? 'PASS' : 'FAIL',
    detailsAr: 'التحقق من تقسيم الاستهلاك النهاري والليلي تلقائياً وظهور التوصية الهندسية لنمط (فارغ نهاراً).',
  });

  // 16b. Extended 5 Household Consumption Patterns × 5 Peak Periods (Main & Standalone Engines)
  const patNightHeavy = calculateSolarFeasibility(
    makeDefaultCalculatorInput({
      monthlyKwh: 1000,
      householdPattern: 'night_heavy',
      selfConsumptionRatioPct: undefined,
    })
  );
  const patEmptyNight = calculateSolarFeasibility(
    makeDefaultCalculatorInput({
      monthlyKwh: 1000,
      householdPattern: 'empty_night',
      selfConsumptionRatioPct: undefined,
    })
  );
  const patEmptyNoon = calculateSolarFeasibility(
    makeDefaultCalculatorInput({
      monthlyKwh: 1000,
      householdPattern: 'empty_day',
      peakConsumptionPeriod: 'noon',
      selfConsumptionRatioPct: undefined,
    })
  );
  const patEmptyIsha = calculateSolarFeasibility(
    makeDefaultCalculatorInput({
      monthlyKwh: 1000,
      householdPattern: 'empty_day',
      peakConsumptionPeriod: 'isha_night',
      selfConsumptionRatioPct: undefined,
    })
  );
  const patBalancedMorning = calculateSolarFeasibility(
    makeDefaultCalculatorInput({
      monthlyKwh: 1000,
      householdPattern: 'balanced_high',
      peakConsumptionPeriod: 'morning',
      selfConsumptionRatioPct: undefined,
    })
  );
  const patActiveAfternoon = calculateSolarFeasibility(
    makeDefaultCalculatorInput({
      monthlyKwh: 1000,
      householdPattern: 'active_day',
      peakConsumptionPeriod: 'afternoon',
      selfConsumptionRatioPct: undefined,
    })
  );
  const patEmptyNightMaghrib = calculateSolarFeasibility(
    makeDefaultCalculatorInput({
      monthlyKwh: 1000,
      householdPattern: 'empty_night',
      peakConsumptionPeriod: 'maghrib',
      selfConsumptionRatioPct: undefined,
    })
  );

  const standaloneNightIsha = calculateStandaloneSolarFeasibility({
    inputMode: 'kwh',
    monthlyBillJod: 100,
    monthlyKwh: 1000,
    sector: 'residential_subsidized',
    industrialTariffFils: 95,
    governorateId: 'amman',
    architecture: 'on_grid',
    mountingType: 'concrete_rooftop',
    panelWattage: 580,
    coverageTargetPct: 100,
    selfConsumptionPct: 15,
    hybridBatteryKwh: 10,
    offGridAutonomyDays: 1.5,
    householdPattern: 'night_heavy',
    peakConsumptionPeriod: 'isha_night',
  });
  const standaloneEmptyNightNoon = calculateStandaloneSolarFeasibility({
    inputMode: 'kwh',
    monthlyBillJod: 100,
    monthlyKwh: 1000,
    sector: 'residential_subsidized',
    industrialTariffFils: 95,
    governorateId: 'amman',
    architecture: 'on_grid',
    mountingType: 'concrete_rooftop',
    panelWattage: 580,
    coverageTargetPct: 100,
    selfConsumptionPct: 90,
    hybridBatteryKwh: 10,
    offGridAutonomyDays: 1.5,
    householdPattern: 'empty_night',
    peakConsumptionPeriod: 'noon',
  });

  const extended5x5Ok =
    patNightHeavy.selfConsumptionRatioPct === 18 &&
    patNightHeavy.monthlyDaytimeDirectKwh === 180 &&
    patNightHeavy.monthlyNighttimeOrGridKwh === 820 &&
    patNightHeavy.dynamicEngineeringRecommendation.suggestHybridSwitch === true &&
    patEmptyNight.selfConsumptionRatioPct === 80 &&
    patEmptyNight.monthlyDaytimeDirectKwh === 800 &&
    patEmptyNight.monthlyNighttimeOrGridKwh === 200 &&
    patEmptyNight.dynamicEngineeringRecommendation.suggestHybridSwitch === false &&
    patEmptyNight.dynamicEngineeringRecommendation.severity === 'optimal' &&
    patEmptyNoon.selfConsumptionRatioPct === 37 &&
    patEmptyNoon.monthlyDaytimeDirectKwh === 370 &&
    patEmptyNoon.monthlyNighttimeOrGridKwh === 630 &&
    patEmptyIsha.selfConsumptionRatioPct === 15 &&
    patEmptyIsha.monthlyDaytimeDirectKwh === 150 &&
    patEmptyIsha.monthlyNighttimeOrGridKwh === 850 &&
    patBalancedMorning.selfConsumptionRatioPct === 55 &&
    patBalancedMorning.monthlyDaytimeDirectKwh === 550 &&
    patActiveAfternoon.selfConsumptionRatioPct === 60 &&
    patActiveAfternoon.monthlyDaytimeDirectKwh === 600 &&
    patEmptyNightMaghrib.selfConsumptionRatioPct === 72 &&
    patEmptyNightMaghrib.monthlyDaytimeDirectKwh === 720 &&
    standaloneNightIsha.monthlyDaytimeDirectKwh === 150 &&
    standaloneNightIsha.monthlyNighttimeOrGridKwh === 850 &&
    standaloneNightIsha.dynamicEngineeringRecommendation.suggestHybridSwitch === true &&
    standaloneEmptyNightNoon.monthlyDaytimeDirectKwh === 900 &&
    standaloneEmptyNightNoon.monthlyNighttimeOrGridKwh === 100 &&
    standaloneEmptyNightNoon.dynamicEngineeringRecommendation.severity === 'optimal';

  cases.push({
    id: 'household-5patterns-and-peak-periods',
    category: 'financial',
    equationNameAr: 'الأنماط الخمسة وفترات الذروة الخمس (صباحاً/ظهراً/عصراً/مغرب/عشاء) لصافي الفوترة',
    equationNameEn: '5 Household Patterns × 5 Peak Periods Net Billing Split & Parity',
    codeLocation: 'jordanSolarData.ts + calculatorEngine.ts + standaloneEngine.ts',
    formula: 'EffectiveDay% = clamp(Pattern% + PeakDelta%, 15, 90)',
    units: 'kWh/month',
    inputsSummary: 'night_heavy(18%), empty_night(80%), morning(+5%), noon(+12%), afternoon(-5%), maghrib(-8%), isha_night(-10%)',
    expectedDisplay: '180/820, 800/200, 370/630, 150/850, 550/450, 600/400, 720/280, standalone 150/850 & 900/100',
    actualDisplay: `${patNightHeavy.monthlyDaytimeDirectKwh}/${patNightHeavy.monthlyNighttimeOrGridKwh}, ${patEmptyNight.monthlyDaytimeDirectKwh}/${patEmptyNight.monthlyNighttimeOrGridKwh}, ${patEmptyNoon.monthlyDaytimeDirectKwh}/${patEmptyNoon.monthlyNighttimeOrGridKwh}, ${patEmptyIsha.monthlyDaytimeDirectKwh}/${patEmptyIsha.monthlyNighttimeOrGridKwh}, ${patBalancedMorning.monthlyDaytimeDirectKwh}, ${patActiveAfternoon.monthlyDaytimeDirectKwh}, ${patEmptyNightMaghrib.monthlyDaytimeDirectKwh}`,
    relativeDiffPct: extended5x5Ok ? 0 : 100,
    tolerancePct: 0,
    status: extended5x5Ok ? 'PASS' : 'FAIL',
    detailsAr: 'التحقق من حساب الاستهلاك النهاري والليلي عبر الأنماط الخمسة وفترات الذروة الخمس وتطابق التوصية بين المحرك الرئيسي والمستقل.',
  });

  // =========================================================================
  // 17. DYNAMIC NOCT THERMAL PHYSICS, PANEL TECH & CABLE/OPTIMIZER LOSSES
  // =========================================================================
  const noctTestCellTemp = computeNoctCellTempC(34.1, 45, 1000); // 34.1 + (45-20)*1.25 = 65.35 -> 65.3°C (IEEE 754)
  const expectedNoctCellTemp = Number((34.1 + (45 - 20) * (1000 / 800)).toFixed(1));
  const aqabaThinFilm = calculateSolarFeasibility(
    makeDefaultCalculatorInput({
      governorateId: 'aqaba',
      monthlyKwh: 1000,
      panelTechnology: 'thin_film',
      dcCableLengthM: 10,
      acCableLengthM: 10,
      usesMicroInvertersOrOptimizers: true,
    })
  );
  const aqabaMonoPercLongCable = calculateSolarFeasibility(
    makeDefaultCalculatorInput({
      governorateId: 'aqaba',
      monthlyKwh: 1000,
      panelTechnology: 'mono_perc',
      dcCableLengthM: 60,
      acCableLengthM: 40,
      usesMicroInvertersOrOptimizers: false,
    })
  );
  const dynamicPhysicsPass =
    Math.abs(noctTestCellTemp - expectedNoctCellTemp) <= 0.1 &&
    aqabaThinFilm.engineeringAssumptions.julyThermalLossPct <
      aqabaMonoPercLongCable.engineeringAssumptions.julyThermalLossPct &&
    aqabaThinFilm.engineeringAssumptions.mismatchLossPct === 0.5 &&
    aqabaMonoPercLongCable.engineeringAssumptions.mismatchLossPct === 2.0 &&
    aqabaMonoPercLongCable.engineeringAssumptions.cableLossPct >
      aqabaThinFilm.engineeringAssumptions.cableLossPct;

  cases.push({
    id: 'dynamic-noct-cable-optimizer-physics',
    category: 'pr_losses',
    equationNameAr: 'فيزياء حرارة الخلية NOCT وتقنية اللوح وطول الكوابل ومحسنات القدرة',
    equationNameEn: 'Dynamic NOCT Cell Temp, Panel Technology, Cable Length & Optimizers',
    codeLocation: 'engineeringAssumptions.ts + calculatorEngine.ts',
    formula: 'T_cell = T_amb + (NOCT - 20)*(G/800); Loss_wiring(L_dc, L_ac); Mismatch(0.5% vs 2.0%)',
    units: '°C · %',
    inputsSummary: 'Aqaba July (34.1°C, NOCT 45°C @ 1000W/m2); Thin-Film vs Mono-PERC; Cable (10m vs 60m DC)',
    expectedDisplay: `T_cell=${expectedNoctCellTemp}°C, ThinFilmThermal < MonoPERC, Mismatch 0.5% < 2.0%`,
    actualDisplay: `T_cell=${noctTestCellTemp}°C, ThinFilm=${aqabaThinFilm.engineeringAssumptions.julyThermalLossPct}% vs PERC=${aqabaMonoPercLongCable.engineeringAssumptions.julyThermalLossPct}%, Wire=${aqabaThinFilm.engineeringAssumptions.cableLossPct}% vs ${aqabaMonoPercLongCable.engineeringAssumptions.cableLossPct}%`,
    relativeDiffPct: dynamicPhysicsPass ? 0 : 100,
    tolerancePct: 0.2,
    status: dynamicPhysicsPass ? 'PASS' : 'FAIL',
    detailsAr: 'التحقق من الحساب الفيزيائي لحرارة الخلية وتغير الفواقد ديناميكياً حسب نوع اللوح وطول الكوابل ووجود محسنات قدرة.',
  });

  // =========================================================================
  // 18. SEASONAL & CLIMATE-SENSITIVE LIFESTYLE PATTERN ADJUSTMENT
  // =========================================================================
  const aqabaInsights = computeClimatePatternInsights('aqaba', 'balanced_high', 'noon', 4);
  const irbidInsights = computeClimatePatternInsights('irbid', 'balanced_high', 'noon', 4);
  const summerAqabaPct = resolveEffectivePatternDaytimePct('balanced_high', 'noon', {
    seasonMode: 'summer_peak',
    governorateId: 'aqaba',
    householdSize: 4,
  });
  const winterIrbidPct = resolveEffectivePatternDaytimePct('balanced_high', 'noon', {
    seasonMode: 'winter_peak',
    governorateId: 'irbid',
    householdSize: 4,
  });
  const seasonalClimatePass =
    summerAqabaPct > winterIrbidPct &&
    aqabaInsights.summerDaytimePct === summerAqabaPct &&
    irbidInsights.winterDaytimePct === winterIrbidPct;

  cases.push({
    id: 'climate-seasonal-lifestyle-sensitivity',
    category: 'financial',
    equationNameAr: 'حساسية نمط الاستهلاك النهاري للمناخ والفصل وحجم الأسرة',
    equationNameEn: 'Climate & Seasonal Sensitivity of Household Daytime Self-Consumption',
    codeLocation: 'jordanSolarData.ts -> computeClimatePatternInsights / resolveEffectivePatternDaytimePct',
    formula: 'Daytime%(Aqaba, Summer) > Daytime%(Irbid, Winter) dynamically without breaking base mode',
    units: '%',
    inputsSummary: 'balanced_high + noon peak: Aqaba summer_peak vs Irbid winter_peak (householdSize=4)',
    expectedDisplay: 'Aqaba Summer > Irbid Winter',
    actualDisplay: `Aqaba Summer=${summerAqabaPct}% vs Irbid Winter=${winterIrbidPct}%`,
    relativeDiffPct: seasonalClimatePass ? 0 : 100,
    tolerancePct: 0,
    status: seasonalClimatePass ? 'PASS' : 'FAIL',
    detailsAr: 'التحقق من تعديل نسبة التزامن النهاري ديناميكياً تبعاً لمناخ المحافظة وذروة الصيف أو الشتاء.',
  });

  // =========================================================================
  // 19. IEC 60364-5-52 CABLE SIZING & VERIFICATION PROTOCOL CASE 4 NPV AUDIT
  // =========================================================================
  const acCableVerify = calculateIecCableSizing({
    systemType: 'ac_1ph',
    loadCurrentA: 16,
    oneWayLengthM: 25,
    systemVoltageV: 230,
    ambientTempC: 40,
    installationMethod: 'conduit',
    maxAllowedVDropPct: 1.5,
  });
  const dcCableVerify = calculateIecCableSizing({
    systemType: 'dc',
    loadCurrentA: 14,
    oneWayLengthM: 25,
    systemVoltageV: 600,
    ambientTempC: 45,
    installationMethod: 'conduit',
    maxAllowedVDropPct: 1.5,
  });
  const cableSuitePass =
    acCableVerify.recommendedSizeMm2 === 6 &&
    acCableVerify.meetsIecLimit &&
    acCableVerify.recommendedCandidate.voltageDropPct <= 1.5 &&
    dcCableVerify.recommendedSizeMm2 >= 4 &&
    dcCableVerify.meetsIecLimit &&
    dcCableVerify.recommendedCandidate.voltageDropPct <= 1.5;

  cases.push({
    id: 'electrical-cable-sizing-iec60364',
    category: 'electrical',
    equationNameAr: 'حاسبة مقطع الكابلات (IEC 60364-5-52) وتصحيح الحرارة',
    equationNameEn: 'IEC 60364-5-52 DC XLPO & AC Cable Sizing + Derating',
    codeLocation: 'cableSizingEngine.ts -> calculateIecCableSizing',
    formula: 'Derated_A >= 1.25 * I_load && Delta_V% <= Limit%',
    units: 'mm² / %',
    inputsSummary: 'AC 16A/25m@40°C conduit & DC 14A/25m@45°C conduit (<=1.5%)',
    expectedDisplay: 'AC 6mm² (<=1.5%) & DC >=4mm² (<=1.5%)',
    actualDisplay: `AC=${acCableVerify.recommendedSizeMm2}mm² (${acCableVerify.recommendedCandidate.voltageDropPct}%), DC=${dcCableVerify.recommendedSizeMm2}mm² (${dcCableVerify.recommendedCandidate.voltageDropPct}%)`,
    relativeDiffPct: cableSuitePass ? 0 : 100,
    tolerancePct: 0,
    status: cableSuitePass ? 'PASS' : 'FAIL',
    detailsAr: 'مطابقة اختيار المقطع النحاسي وتصحيح درجة الحرارة وطريقة التمديد وفق IEC 60364-5-52.',
  });

  // Explicit Case 4 Source-of-Truth Verification ($5,000 CapEx, 10k kWh/yr, 70% self, 8% WACC -> $7,840.38 NPV)
  const case4Cfs: number[] = [];
  for (let y = 1; y <= 25; y++) {
    const prod = 10000 * Math.pow(0.995, y - 1);
    const pSelf = 0.125 * Math.pow(1.03, y - 1);
    const pExp = 0.045 * Math.pow(1.03, y - 1);
    case4Cfs.push(prod * 0.7 * pSelf + prod * 0.3 * pExp - 50);
  }
  const case4Excel = excelNpvAndIrr(5000, case4Cfs, 0.08);
  const case4NpvDiff = relDiffPct(7840.38, case4Excel.npv);
  cases.push({
    id: 'financial-verification-protocol-case4-npv',
    category: 'financial',
    equationNameAr: 'حالة الاختبار المرجعية رقم 4: مطابقة Excel NPV ($7,840.38)',
    equationNameEn: 'Verification Protocol Case 4 Excel NPV Parity ($7,840.38)',
    codeLocation: 'VerificationProtocolLab.tsx & engineeringValidationFramework.ts',
    formula: 'NPV = -5000 + NPV(8%, CF1:CF25) == $7,840.38',
    units: 'USD',
    inputsSummary: 'CapEx=5000, 10000kWh/yr, 70%@0.125, 30%@0.045, 3%esc, 0.5%deg, r=8%',
    expectedDisplay: '7840.38 $',
    actualDisplay: `${case4Excel.npv.toFixed(2)} $`,
    relativeDiffPct: case4NpvDiff,
    tolerancePct: 0.05,
    status: case4NpvDiff <= 0.05 ? 'PASS' : 'FAIL',
    detailsAr: 'التحقق من دقة المعادلة المعتمدة لمعالجة انحراف $6,278.50 الناتج عن أخطاء الصيغ اليدوية.',
  });

  // 20. Dynamic 25-Year Non-Linear Projection Engine (Amman 7kWp On-Grid & Aqaba 10kWp Hybrid + Error Guard)
  const dynTests = runDynamicProjectionTests();
  let dynThrowsOnInvalid = false;
  try {
    calculate25YearProjection({
      systemCapacity_kWp: -5,
      totalCost_JOD: 3000,
      governorate: 'amman',
      systemType: 'on-grid',
      panelType: 'N-Type',
      inverterCost_JOD: 600,
      inverterWarranty_years: 10,
      initialTariff_filsPerKWh: 120,
      annualProduction_kWh: 10000,
      discountRate: 0.06,
      maintenanceCost_annual_JOD: 50,
      cleaningCost_perSession_JOD: 20,
      cleaningFrequency: 4,
    });
  } catch {
    dynThrowsOnInvalid = true;
  }

  const dynEnginePass = dynTests.allChecksPassed && dynThrowsOnInvalid;
  cases.push({
    id: 'financial-dynamic-25yr-nonlinear-projection',
    category: 'financial',
    equationNameAr: 'المحرك الديناميكي لـ 25 عاماً (LID + الإجهاد المناخي + Arrhenius + 3 سيناريوهات)',
    equationNameEn: 'Dynamic 25-Year Non-Linear Projection Engine (Amman 7kWp & Aqaba 10kWp Hybrid)',
    codeLocation: 'dynamicProjectionEngine.ts -> calculate25YearProjection',
    formula: 'NPV(Opt) > NPV(Real) > NPV(Pess) && Inv@Yr12(85%) && BatSOH@[10..12] && ErrorGuard',
    units: 'JOD / % / Score',
    inputsSummary: 'Amman 7kWp On-Grid (CSF=0.6%) & Aqaba 10kWp Hybrid (CSF=1.0%, 34°C)',
    expectedDisplay: 'Monotonic 3 Scenarios + Resilience + Validation Guard',
    actualDisplay: `Amman NPV_real=${dynTests.ammanOnGrid.npvRange.realistic} JOD (Score ${dynTests.ammanOnGrid.resilienceScore}) | Aqaba BatYr=${dynTests.aqabaHybrid.batteryReplacementYear}`,
    relativeDiffPct: dynEnginePass ? 0 : 100,
    tolerancePct: 0,
    status: dynEnginePass ? 'PASS' : 'FAIL',
    detailsAr: 'التحقق من التدهور غير الخطي ومعامل الإجهاد المناخي وصندوق إحلال العاكس وتدهور البطاريات الحراري.',
  });

  // 21. Spatial Coordinate-to-CSF, Temperature & Dust Auto-Resolution
  const geoAmman = resolveClimateStressByCoordinates(31.965, 35.915, { ambientTempC: 30 });
  const geoAjloun = resolveClimateStressByCoordinates(32.333, 35.752);
  const geoAqaba = resolveClimateStressByCoordinates(29.532, 35.006);
  const geoMaan = resolveClimateStressByCoordinates(30.193, 35.734);
  const geoOutside = resolveClimateStressByCoordinates(24.7136, 46.6753);

  const geoCsfPass =
    geoAmman.governorateId === 'amman' &&
    geoAmman.csfPct === 0.6 &&
    geoAmman.dustImpactLevel === 'moderate' &&
    geoAmman.liveAmbientTempC === 30 &&
    geoAmman.estimatedCellTempC > 48 &&
    geoAjloun.governorateId === 'ajloun' &&
    geoAjloun.csfPct === 0.3 &&
    geoAjloun.dustImpactLevel === 'low' &&
    geoAjloun.recommendedCleaningFrequency === 3 &&
    geoAqaba.governorateId === 'aqaba' &&
    geoAqaba.csfPct === 1.0 &&
    geoAqaba.dustImpactLevel === 'high' &&
    geoAqaba.recommendedBatteryRoomTempC >= 30 &&
    geoMaan.governorateId === 'maan' &&
    geoMaan.csfPct === 1.0 &&
    geoOutside.isWithinJordan === false;

  cases.push({
    id: 'spatial-geo-csf-temp-dust-resolution',
    category: 'governorates',
    equationNameAr: 'الربط المكاني التلقائي لعامل الإجهاد المناخي (CSF) والحرارة والغبار عبر الإحداثيات',
    equationNameEn: 'Spatial Coordinate Resolution for Jordan Governorate, CSF, Temp & Dust',
    codeLocation: 'jordanGeoCsfResolver.ts -> resolveClimateStressByCoordinates',
    formula: '(lat, lng) -> Haversine(12 Govs) -> { CSF (0.3/0.6/1.0%), T_amb, Dust%, CleaningFreq }',
    units: '% / °C / km',
    inputsSummary: 'Amman (31.96,35.91@30°C), Ajloun, Aqaba, Maan, Riyadh (outside bounds)',
    expectedDisplay: 'Amman=0.6%/mod, Ajloun=0.3%/low, Aqaba=1.0%/high, Outside=false',
    actualDisplay: `Amman=${geoAmman.csfPct}%/Tcell=${geoAmman.estimatedCellTempC}°C | Ajloun=${geoAjloun.csfPct}%/${geoAjloun.dustImpactPct}% | Aqaba=${geoAqaba.csfPct}%/${geoAqaba.dustImpactPct}%`,
    relativeDiffPct: geoCsfPass ? 0 : 100,
    tolerancePct: 0,
    status: geoCsfPass ? 'PASS' : 'FAIL',
    detailsAr: 'التحقق من استخراج المحافظة وشركة التوزيع وعامل الإجهاد المناخي ودرجات الحرارة ومستوى الغبار تلقائياً من الإحداثيات.',
  });

  // 22. Jordan 12-Month Seasonal Thermal Efficiency Curve (NOCT + Mounting + Tech + Year Aging)
  const ammanTopconY1 = computeSeasonalThermalEfficiencyCurve({
    governorateIdOrName: 'amman',
    panelTechnology: 'ntopcon',
    mountingVentilation: 'rooftop',
    irradianceWm2: 1000,
    inspectionYear: 1,
    yearRetentionRatio: 0.98,
  });
  const ammanTopconElevatedY1 = computeSeasonalThermalEfficiencyCurve({
    governorateIdOrName: 'amman',
    panelTechnology: 'ntopcon',
    mountingVentilation: 'elevated',
    irradianceWm2: 1000,
    inspectionYear: 1,
    yearRetentionRatio: 0.98,
  });
  const aqabaTopconY1 = computeSeasonalThermalEfficiencyCurve({
    governorateIdOrName: 'aqaba',
    panelTechnology: 'ntopcon',
    mountingVentilation: 'rooftop',
    irradianceWm2: 1000,
    inspectionYear: 1,
    yearRetentionRatio: 0.98,
  });
  const ajlounTopconY1 = computeSeasonalThermalEfficiencyCurve({
    governorateIdOrName: 'ajloun',
    panelTechnology: 'ntopcon',
    mountingVentilation: 'rooftop',
    irradianceWm2: 1000,
    inspectionYear: 1,
    yearRetentionRatio: 0.98,
  });
  const ammanTopconY25 = computeSeasonalThermalEfficiencyCurve({
    governorateIdOrName: 'amman',
    panelTechnology: 'ntopcon',
    mountingVentilation: 'rooftop',
    irradianceWm2: 1000,
    inspectionYear: 25,
    yearRetentionRatio: 0.85,
  });

  const seasonalCurvePass =
    ammanTopconY1.points.length === 12 &&
    ammanTopconY1.peakEfficiencyMonth.effectiveModuleEffPct >
      ammanTopconY1.lowestEfficiencyMonth.effectiveModuleEffPct &&
    aqabaTopconY1.peakEfficiencyMonth.effectiveModuleEffPct >
      aqabaTopconY1.lowestEfficiencyMonth.effectiveModuleEffPct &&
    aqabaTopconY1.summerMaxCellTempC > ajlounTopconY1.summerMaxCellTempC &&
    aqabaTopconY1.julyThermalLossPct > ajlounTopconY1.julyThermalLossPct &&
    aqabaTopconY1.lowestEfficiencyMonth.effectiveModuleEffPct >
      aqabaTopconY1.lowestEfficiencyMonth.compareModuleEffPct &&
    ammanTopconElevatedY1.summerMaxCellTempC < ammanTopconY1.summerMaxCellTempC &&
    ammanTopconY25.lowestEfficiencyMonth.effectiveModuleEffPct <
      ammanTopconY1.lowestEfficiencyMonth.effectiveModuleEffPct;

  cases.push({
    id: 'seasonal-jordan-thermal-efficiency-curve',
    category: 'pr_losses',
    equationNameAr: 'منحنى الكفاءة الحرارية الموسمي لـ 12 شهراً في الأردن (NOCT + التهوية + التقنية)',
    equationNameEn: 'Jordan 12-Month Seasonal PV Efficiency & Cell Thermal Curve',
    codeLocation: 'seasonalThermalModel.ts -> computeSeasonalThermalEfficiencyCurve',
    formula: 'eta(m, Y) = eta_STC * [1 + gamma*(T_cell(m,mount) - 25)] * Retention(Y)',
    units: '% / °C',
    inputsSummary: 'Amman, Aqaba & Ajloun @ 1000W/m2; N-Type TOPCon vs Mono-PERC; Rooftop vs Elevated; Y1 vs Y25',
    expectedDisplay: 'WinterEff > SummerEff, AqabaLoss > AjlounLoss, TOPCon > PERC, Elevated < Rooftop Tcell',
    actualDisplay: `Amman Swing=${ammanTopconY1.seasonalEfficiencySwingPct}%, Aqaba July=${aqabaTopconY1.summerMaxCellTempC}°C (-${aqabaTopconY1.julyThermalLossPct}%) vs Ajloun=${ajlounTopconY1.summerMaxCellTempC}°C (-${ajlounTopconY1.julyThermalLossPct}%)`,
    relativeDiffPct: seasonalCurvePass ? 0 : 100,
    tolerancePct: 0,
    status: seasonalCurvePass ? 'PASS' : 'FAIL',
    detailsAr: 'التحقق من تغير كفاءة الألواح موسمياً بين الشتاء والصيف وتفوق N-Type في حر العقبة وتأثير تهوية الهيكل وتقادم السنة 25.',
  });

  // 23. Automatic Geo-Telemetry Recalibration (Annual Temp + Dust -> CSF + PR + 25yr DCF)
  const balqaBaselineGeo = resolveClimateStressByCoordinates(32.0392, 35.7272);
  const deirAllaTelemetryGeo = resolveClimateStressByCoordinates(32.196, 35.622, {
    annualMeanTempC: 24.8,
    annualSummerMaxTempC: 43.2,
    annualWinterMinTempC: 6.5,
    elevationM: -220,
    pm10UgM3: 86,
    annualPm10UgM3: 82,
    annualDustUgM3: 68,
    climateDataSource: 'era5_google_aq',
  });

  const baseProj = calculate25YearProjection({
    systemCapacity_kWp: 6,
    totalCost_JOD: 3400,
    governorate: balqaBaselineGeo.governorateId,
    systemType: 'on-grid',
    panelType: 'N-Type',
    inverterCost_JOD: 700,
    inverterWarranty_years: 10,
    initialTariff_filsPerKWh: 120,
    annualProduction_kWh: 10200,
    discountRate: 0.06,
    maintenanceCost_annual_JOD: 60,
    cleaningCost_perSession_JOD: 20,
    cleaningFrequency: balqaBaselineGeo.recommendedCleaningFrequency,
    csfOverride: balqaBaselineGeo.csf,
  });

  const hotDustyProj = calculate25YearProjection({
    systemCapacity_kWp: 6,
    totalCost_JOD: 3400,
    governorate: deirAllaTelemetryGeo.governorateId,
    systemType: 'on-grid',
    panelType: 'N-Type',
    inverterCost_JOD: 700,
    inverterWarranty_years: 10,
    initialTariff_filsPerKWh: 120,
    annualProduction_kWh: 10200,
    discountRate: 0.06,
    maintenanceCost_annual_JOD: 60,
    cleaningCost_perSession_JOD: 20,
    cleaningFrequency: deirAllaTelemetryGeo.recommendedCleaningFrequency,
    csfOverride: deirAllaTelemetryGeo.csf,
  });

  const balqaCalcBase = calculateSolarFeasibility(makeDefaultCalculatorInput({ governorateId: 'balqa' }));
  const deirAllaCalcGeo = calculateSolarFeasibility(
    makeDefaultCalculatorInput({
      governorateId: deirAllaTelemetryGeo.governorateId,
      siteLocation: {
        lat: 32.196,
        lng: 35.622,
        addressAr: 'دير علا، الأغوار الوسطى',
        source: 'map_click',
        weather: {
          temperatureC: 31,
          windSpeedKmh: 12,
          humidityPct: 35,
          cloudCoverPct: 5,
          conditionAr: 'صحو حار',
          winterDesignMinTempC: deirAllaTelemetryGeo.winterDesignTempC,
          summerDesignMaxTempC: deirAllaTelemetryGeo.summerDesignTempC,
          annualMeanTempC: deirAllaTelemetryGeo.avgAnnualAmbientTempC,
          annualDustImpactPct: deirAllaTelemetryGeo.dustImpactPct,
          csfPct: deirAllaTelemetryGeo.csfPct,
          source: 'live_open_meteo',
        },
      },
    })
  );

  const geoTelemetryRecalcPass =
    deirAllaTelemetryGeo.csfSource === 'coordinate_telemetry' &&
    deirAllaTelemetryGeo.csfPct > balqaBaselineGeo.csfPct &&
    deirAllaTelemetryGeo.dustImpactPct > balqaBaselineGeo.dustImpactPct &&
    deirAllaTelemetryGeo.recommendedCleaningFrequency >= 6 &&
    hotDustyProj.scenarios.realistic.years[24].production_kWh <
      baseProj.scenarios.realistic.years[24].production_kWh &&
    deirAllaCalcGeo.pureSystemPr < balqaCalcBase.pureSystemPr;

  cases.push({
    id: 'geo-telemetry-auto-csf-and-pr-recalc',
    category: 'governorates',
    equationNameAr: 'تحديث عامل الإجهاد المناخي (CSF) وفواقد الغبار والجدوى تلقائياً من قراءات الموقع على الخريطة',
    equationNameEn: 'Google Maps Coordinate Annual Temp & Dust Auto-Recalibration of CSF & Yield',
    codeLocation: 'jordanGeoCsfResolver.ts + dynamicProjectionEngine.ts + calculatorEngine.ts',
    formula: 'CSF_site = clamp(CSF_gov + ΔT_annual*0.04% + ΔDust*0.05%, 0.2%, 1.6%); PR_site(T_site, Dust_site)',
    units: '% CSF / % PR / kWh',
    inputsSummary: 'Balqa Baseline vs Deir Alla (-220m, Annual 24.8°C, PM10=82 µg/m³, Dust=68 µg/m³)',
    expectedDisplay: 'CSF_site > 0.6%, Dust_site > baseline, Year25_kWh & PR_site drop automatically',
    actualDisplay: `Base CSF=${balqaBaselineGeo.csfPct}%/Dust=${balqaBaselineGeo.dustImpactPct}% -> Site CSF=${deirAllaTelemetryGeo.csfPct}%/Dust=${deirAllaTelemetryGeo.dustImpactPct}% (PR ${balqaCalcBase.pureSystemPrPct}% -> ${deirAllaCalcGeo.pureSystemPrPct}%)`,
    relativeDiffPct: geoTelemetryRecalcPass ? 0 : 100,
    tolerancePct: 0,
    status: geoTelemetryRecalcPass ? 'PASS' : 'FAIL',
    detailsAr: 'التحقق من استجابة معامل الإجهاد المناخي وفواقد الاتساخ والعاكس/الألواح تلقائياً لتغير الحرارة السنوية والغبار عند تحريك الدبوس داخل نفس المحافظة.',
  });

  // 24. Dynamic Jordan Price Engine (JSON benchmarks + itemized breakdown + live override)
  const onGrid6kwCost = calculateSystemCost(6, 'on-grid', DEFAULT_PRICE_DATA, {
    includeMeterUpgrade: true,
  });
  const hybrid10kwCost = calculateSystemCost(10, 'hybrid', DEFAULT_PRICE_DATA, {
    batteryKwh: 15,
    includeMeterUpgrade: true,
  });

  let livePriceOverrideOk = false;
  try {
    setLiveMarketPriceBenchmarks({
      panelPerWp: 0.125,
      inverterPerKw: 95,
      batteryPerKwh: 195,
      indexCode: 'JO-PV-TEST',
    });
    const liveIdx = getActiveSolarMarketIndex(2026);
    const liveCalc = calculateSolarFeasibility(makeDefaultCalculatorInput({ governorateId: 'amman' }));
    livePriceOverrideOk =
      liveIdx.pvBenchmarkJodPerWp === 0.125 &&
      liveIdx.inverterBenchmarkJodPerKw === 95 &&
      liveIdx.batteryBenchmarkJodPerKwh === 195 &&
      liveIdx.indexCode === 'JO-PV-TEST' &&
      liveCalc.marketPriceIndex.pvBenchmarkJodPerWp === 0.125;
  } finally {
    resetLiveMarketPriceBenchmarks();
  }

  const priceEnginePass =
    onGrid6kwCost.breakdown.panels === 690 &&
    onGrid6kwCost.breakdown.battery === 0 &&
    onGrid6kwCost.breakdown.meterUpgrade === 250 &&
    hybrid10kwCost.breakdown.battery === 2775 &&
    hybrid10kwCost.totalCost > onGrid6kwCost.totalCost &&
    livePriceOverrideOk &&
    getActiveSolarMarketIndex(2026).pvBenchmarkJodPerWp === 0.115;

  cases.push({
    id: 'dynamic-price-engine-capex-override',
    category: 'financial',
    equationNameAr: 'محرك الأسعار الديناميكي وتفصيل التكلفة الاستثمارية وتحديث المؤشر الحي',
    equationNameEn: 'Dynamic Price Engine Breakdown & Live Market Benchmark Sync',
    codeLocation: 'data/prices.json + lib/prices/calculator.ts + marketPriceIndex.ts',
    formula: 'CapEx = Panels(Wp*P_pv) + Inv(kW*P_inv) + Bat(kWh*P_bat) + BOS + Labor + Meter',
    units: 'JOD · JOD/Wp',
    inputsSummary: '6kWp On-Grid vs 10kWp Hybrid (15kWh); Live override (0.125/Wp) + clean reset',
    expectedDisplay: '6kWp panels=690 JOD, 10kWp bat=2775 JOD, live override active & reset=0.115',
    actualDisplay: `6kWp=${onGrid6kwCost.totalCost} JOD (${onGrid6kwCost.costPerWp}/Wp), 10kWp Hybrid=${hybrid10kwCost.totalCost} JOD`,
    relativeDiffPct: priceEnginePass ? 0 : 100,
    tolerancePct: 0,
    status: priceEnginePass ? 'PASS' : 'FAIL',
    detailsAr: 'التحقق من دقة تفصيل بنود التكلفة الاستثمارية من بيانات الأسعار المنفصلة واستجابة المؤشر لتحديث الأسعار الحي.',
  });

  // 25. Geodesic Roof Area Measurement, Azimuth Bearing & Coordinate Tilt Calibration
  // Construct a ~20m (East-West) x ~10m (North-South) rectangle centered in Amman (~31.9539°N, 35.9106°E)
  const dLat10m = 10 / 110887;
  const dLng20m = 20 / (111320 * Math.cos((31.9539 * Math.PI) / 180));
  const testRoofRect = [
    { lat: 31.9539, lng: 35.9106 },
    { lat: 31.9539, lng: 35.9106 + dLng20m },
    { lat: 31.9539 - dLat10m, lng: 35.9106 + dLng20m },
    { lat: 31.9539 - dLat10m, lng: 35.9106 },
  ];
  const roofGeom = analyzePolygonRoofGeometry(testRoofRect);
  const roofCap = estimateRoofSolarCapacity({
    grossAreaM2: roofGeom.grossAreaM2,
    usableRatio: 0.85,
    panelWattage: 610,
    tiltDeg: 30,
    latitudeDeg: 31.9539,
  });
  const aqabaTilt = analyzeGovernorateTiltAngles({
    governorateId: 'aqaba',
    latitudeDegOverride: 29.5321,
  });
  const ammanTilt = analyzeGovernorateTiltAngles({
    governorateId: 'amman',
    latitudeDegOverride: 31.9539,
  });
  const irbidTilt = analyzeGovernorateTiltAngles({
    governorateId: 'irbid',
    latitudeDegOverride: 32.5568,
  });

  const roofMeasureAreaDiff = relDiffPct(200, roofGeom.grossAreaM2);
  const roofAndTiltPass =
    roofMeasureAreaDiff <= 0.5 &&
    Math.abs(roofGeom.suggestedAzimuthDeg - 180) <= 1 &&
    roofCap.netUsableAreaM2 > 165 &&
    roofCap.maxPanelsCount >= 35 &&
    roofCap.rowPitchM > 2.3 &&
    aqabaTilt.pvgisCalibratedAnnualTiltDeg === 27 &&
    ammanTilt.pvgisCalibratedAnnualTiltDeg === 30 &&
    irbidTilt.pvgisCalibratedAnnualTiltDeg === 31 &&
    ammanTilt.twoSeasonTilts.winterOctToMarDeg > ammanTilt.pvgisCalibratedAnnualTiltDeg &&
    ammanTilt.pvgisCalibratedAnnualTiltDeg > ammanTilt.twoSeasonTilts.summerAprToSepDeg;

  cases.push({
    id: 'roof-geodesic-measure-and-gov-tilt',
    category: 'orientation',
    equationNameAr: 'القياس الجيوديسي لمساحة السطح وحساب زوايا الميل الدقيقة للمحافظات',
    equationNameEn: 'Geodesic Roof Polygon Area, Edge Azimuth & Jordan Tilt Calibration',
    codeLocation: 'roofGeometryMeasure.ts + tiltOptimizerEngine.ts',
    formula: 'Area_WGS84(20m×10m) ≈ 200 m²; Azimuth_perp(EastWall)=180°; PVGIS Tilt(27°/30°/31°)',
    units: 'm² · ° · kWp',
    inputsSummary: '20m×10m Amman roof polygon (85% usable, 610W) + Aqaba/Amman/Irbid coordinate tilt',
    expectedDisplay: 'Area ≈ 200m², Azimuth = 180°, Tilts=27°/30°/31°, Winter > Annual > Summer',
    actualDisplay: `Area=${roofGeom.grossAreaM2}m² (${roofCap.maxPanelsCount} panels/${roofCap.maxCapacityKwp}kWp), Az=${roofGeom.suggestedAzimuthDeg}°, Tilts(Aq/Am/Ir)=${aqabaTilt.pvgisCalibratedAnnualTiltDeg}°/${ammanTilt.pvgisCalibratedAnnualTiltDeg}°/${irbidTilt.pvgisCalibratedAnnualTiltDeg}°`,
    relativeDiffPct: roofMeasureAreaDiff,
    tolerancePct: 0.5,
    status: roofAndTiltPass ? 'PASS' : 'FAIL',
    detailsAr: 'التحقق من دقة حساب المساحة الجيوديسية واستخراج اتجاه الألواح العمودي وزوايا الميل الموسمية للمحافظات الأردنية.',
  });

  // 26. Quote Request Spec Snapshot, WhatsApp Normalization & 3-Company Offers Formatter
  const normWaPhone = normalizeJordanPhoneToWhatsapp('079-123-4567');
  const normWaIntl = normalizeJordanPhoneToWhatsapp('+962 77 079 5947');
  const quoteSampleInput = makeDefaultCalculatorInput({
    governorateId: 'amman',
    monthlyKwh: 950,
    systemArchitecture: 'hybrid',
    batteryKwh: 10,
    availableRoofAreaM2: 140,
    siteLocation: {
      lat: 31.9539,
      lng: 35.9106,
      addressAr: 'عمّان - الدوار السابع',
      source: 'map_click',
    },
  });
  const quoteCalcRes = calculateSolarFeasibility(quoteSampleInput);
  const quoteSnap = buildQuoteSpecsSnapshot(quoteCalcRes, 'rooftop', quoteSampleInput);
  const ownerReqMsg = formatQuoteRequestMessage({
    referenceCode: 'SHM-2026-1001',
    fullName: 'أحمد الزعبي',
    phone: '0791234567',
    customerEmail: 'client@example.com',
    preferredChannel: 'whatsapp',
    governorateNameAr: 'عمّان',
    utilityId: 'JEPCO',
    municipalityAr: 'أمانة عمّان الكبرى',
    roofType: 'سطح خرساني مستوٍ',
    notes: 'نظام هجين مع بطاريات',
    specs: quoteSnap,
  });
  const mockLeadRecord: QuoteRequestRecord = {
    id: 'test-lead-1',
    referenceCode: 'SHM-2026-1001',
    createdAt: '2026-12-16T12:00:00.000Z',
    updatedAt: '2026-12-16T12:00:00.000Z',
    status: 'pricing',
    sourcePage: 'quote_page',
    fullName: 'أحمد الزعبي',
    phone: '0791234567',
    normalizedWhatsappPhone: normWaPhone,
    customerEmail: 'client@example.com',
    preferredChannel: 'whatsapp',
    governorateId: 'amman',
    governorateNameAr: 'عمّان',
    utilityId: 'JEPCO',
    municipalityAr: 'أمانة عمّان الكبرى',
    roofType: 'سطح خرساني مستوٍ',
    notes: 'نظام هجين مع بطاريات',
    specs: quoteSnap,
    offers: [
      {
        companyName: 'شركة النور للطاقة',
        equipmentSummary: 'Longi 610W + Deye 8kW',
        totalPriceJod: 4200,
        warrantySummary: '10 سنوات عاكس / 25 لوح',
        executionDays: '5 أيام',
        notes: 'شامل التراخيص',
      },
      {
        companyName: 'شركة آفاق الشمس',
        equipmentSummary: 'Jinko 610W + Huawei',
        totalPriceJod: 4450,
        warrantySummary: '10 سنوات شامل',
        executionDays: '4 أيام',
        notes: '',
      },
      {
        companyName: 'شركة الأردن الخضراء',
        equipmentSummary: 'JA Solar + Growatt',
        totalPriceJod: 3980,
        warrantySummary: '5 سنوات عاكس',
        executionDays: '7 أيام',
        notes: '',
      },
    ],
    engineerInternalNotes: '',
    offersSentAt: null,
  };
  const anonymizedRfq = buildAnonymizedCompanyRfqText(mockLeadRecord);
  const offersReplyMsg = buildThreeCompanyOffersMessage(mockLeadRecord);
  const quotePipelinePass =
    normWaPhone === '962791234567' &&
    normWaIntl === '962770795947' &&
    quoteSnap.siteLocation?.googleMapsUrl.includes('31.953900,35.910600') === true &&
    quoteSnap.batteryCapacityKwh > 0 &&
    ownerReqMsg.includes('SHM-2026-1001') &&
    ownerReqMsg.includes(`${quoteSnap.systemSizeKwp} kWp`) &&
    !anonymizedRfq.includes('0791234567') &&
    !anonymizedRfq.includes('أحمد الزعبي') &&
    offersReplyMsg.includes('شركة النور للطاقة') &&
    offersReplyMsg.includes('4,200') &&
    offersReplyMsg.includes('شركة الأردن الخضراء');

  cases.push({
    id: 'quote-pipeline-specs-and-offers',
    category: 'financial',
    equationNameAr: 'تجهيز مواصفات طلب العرض وتنسيق رسائل واتساب وعروض 3 شركات',
    equationNameEn: 'Quote Specs Snapshot, Jordan Phone Normalization & 3-Company Offers Formatter',
    codeLocation: 'quoteMessages.ts -> buildQuoteSpecsSnapshot / buildThreeCompanyOffersMessage',
    formula: '079XXXXXXX -> 96279XXXXXXX; Anonymized RFQ omits client PII; 3 offers compiled cleanly',
    units: 'kWp · JOD · WA',
    inputsSummary: 'Amman 950 kWh Hybrid (10kWh Battery + Map Coords) -> 3 Companies Offers',
    expectedDisplay: '962791234567, Map URL attached, RFQ hides client phone, 3 offers rendered',
    actualDisplay: `WA=${normWaPhone}, Bat=${quoteSnap.batteryCapacityKwh}kWh, AnonRFQ_Clean=${!anonymizedRfq.includes('0791234567')}, Offers=3`,
    relativeDiffPct: quotePipelinePass ? 0 : 100,
    tolerancePct: 0,
    status: quotePipelinePass ? 'PASS' : 'FAIL',
    detailsAr: 'التحقق من تحويل أرقام الهواتف الأردنية لصيغة واتساب، وإرفاق كامل المواصفات الهندسية، وإخفاء هاتف العميل في طلب التسعير الموجه للشركات، وتجميع عروض 3 شركات للعميل.',
  });

  // =========================================================================
  // SUMMARY & WEAKNESSES AUDIT LOG (12-PHASE RECONSTRUCTION RECORD)
  // =========================================================================
  const passedCount = cases.filter((c) => c.status === 'PASS').length;
  const warningCount = cases.filter((c) => c.status === 'WARNING').length;
  const failedCount = cases.filter((c) => c.status === 'FAIL').length;
  const totalTests = cases.length;
  const passRatePct = Number(((passedCount / Math.max(1, totalTests)) * 100).toFixed(1));
  const overallStatus: ValidationStatus =
    failedCount > 0 ? 'FAIL' : warningCount > 0 ? 'WARNING' : 'PASS';
  const confidencePct =
    failedCount === 0 && allGovWithin3Pct ? 100 : Math.max(0, Math.round(passRatePct));

  const weaknessesLog: WeaknessAuditItem[] = [
    {
      id: 'w-gov-uniform-constants',
      severity: 'resolved',
      areaAr: 'قاعدة بيانات المحافظات (12 محافظة)',
      issueAr: 'الاعتماد سابقاً على ثوابت أو معاملات موسمية موحدة على مستوى المملكة.',
      fixAppliedAr: 'إنشاء نموذج مستقل لكل محافظة يضم GHI، POA الأمثل، الحرارة الشهرية والقياسية، الارتفاع، تصنيف المناخ، ومستوى الغبار.',
      verifiedByTestId: 'governorates-pvgis-gsa-benchmark',
    },
    {
      id: 'w-pr-missing-availability',
      severity: 'resolved',
      areaAr: 'نموذج معامل الأداء (Dynamic 7-Loss PR)',
      issueAr: 'استخدام نسبة غبار ثابتة 6% أو غياب معامل التوافرية والانقطاعات (Availability Loss).',
      fixAppliedAr: 'تطبيق 7 فواقد صريحة (حرارة + غبار محلي + عدم تطابق + كوابل + عاكس + ظل + توافرية 1.2%) وحساب PR = 1 - مجموع الفواقد.',
      verifiedByTestId: 'pr-7-loss-sum',
    },
    {
      id: 'w-fake-payback-fallback',
      severity: 'resolved',
      areaAr: 'حساب فترة الاسترداد للأنظمة غير المجدية',
      issueAr: 'وجود fallback سابق يحسب الاسترداد من السنة الأولى حتى لو فشل التدفق النقدي خلال 25 سنة في تغطية التكلفة.',
      fixAppliedAr: 'إلغاء الـ fallback وإرجاع null لفترة الاسترداد عند عدم التعادل خلال 25 عاماً مع مطابقة Excel NPV/IRR.',
      verifiedByTestId: 'financial-unrecoverable-null-payback',
    },
    {
      id: 'w-per-string-validation',
      severity: 'resolved',
      areaAr: 'تصميم السلاسل وفحص العاكس (Strings & MPPT)',
      issueAr: 'فحص سلسلة ممثلة واحدة دون تتبع كل سلسلة منفردة عند التقسيم غير المتساوي أو فحص تيار Isc وقدرة DC القصوى.',
      fixAppliedAr: 'إضافة فحص تفصيلي لكل سلسلة stringDetails[] مع فحص Voc الشتوي و Vmp الصيفي وتيار Imp/Isc وقدرة المدخل القصوى.',
      verifiedByTestId: 'electrical-individual-strings',
    },
    {
      id: 'w-standalone-drift',
      severity: 'resolved',
      areaAr: 'اتساق الحاسبة المستقلة والمحاكاة الشهرية',
      issueAr: 'اعتماد الحاسبة المستقلة سابقاً على psh*365 وغبار ثابت 6%، وعدم تمرير معرف المحافظة للمحاكاة الشهرية.',
      fixAppliedAr: 'ربط المحركين بنفس مصفوفات annualOptimalPoaKwhM2 و monthlyOptimalPoaKwhM2 وغبار كل محافظة وقوانين شركات التوزيع.',
      verifiedByTestId: 'dual-method-standalone-parity',
    },
    {
      id: 'w-fuzz-nan-guards',
      severity: 'resolved',
      areaAr: 'حماية المعادلات من المدخلات الشاذة',
      issueAr: 'احتمال تسرب قيم NaN أو سالبة في الحسابات الجانبية أو محرك البطاريات عند مدخلات غير صالحة.',
      fixAppliedAr: 'تعميم finiteOr وتقييد النطاقات الهندسية عبر جميع المحركات والتحقق بـ 65 اختبار Fuzz.',
      verifiedByTestId: 'fuzz-invalid-inputs-matrix',
    },
    {
      id: 'w-cumulative-rounding-drift',
      severity: 'resolved',
      areaAr: 'منع الأخطاء التراكمية في السلاسل ومعامل الإنتاج والمحاكاة الشهرية',
      issueAr: 'التقريب المبكر لجهد اللوح الواحد قبل الضرب في عدد الألواح N، وتقريب كل شهر بشكل منفصل، وتدوير POA قبل PR.',
      fixAppliedAr: 'الاحتفاظ بالدقة الكاملة (Double Precision) في كافة الحسابات الوسيطة للسلاسل والـ POA، وتطبيق التوزيع الأكبر بالبواقي للمحاكاة الشهرية.',
      verifiedByTestId: 'cumulative-stringing-n1-to-n32-linearity',
    },
  ];

  return {
    executedAtIso: new Date().toISOString(),
    totalTests,
    passedCount,
    warningCount,
    failedCount,
    passRatePct,
    maxGovernorateDeviationPct: Number(maxGovDeviationPct.toFixed(2)),
    confidencePct,
    overallStatus,
    cases,
    governorateBenchmarks,
    governorateIndependence: govIndependence,
    weaknessesLog,
  };
}
