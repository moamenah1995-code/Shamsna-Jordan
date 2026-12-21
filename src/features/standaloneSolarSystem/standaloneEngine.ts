import {
  STANDALONE_GOVERNORATES,
  STANDALONE_SECTORS,
  StandaloneArchitecture,
  StandaloneGovernorate,
  StandaloneMountingType,
  StandalonePanelWattage,
  StandaloneSectorConfig,
  StandaloneSectorId,
} from './standaloneData';
import {
  SolarMarketPriceIndex,
  getActiveSolarMarketIndex,
} from '../../data/marketPriceIndex';
import type {
  RoofGridBlock,
  ShadingSimulationUserState,
} from '../../utils/solarShadingSimulation';
import {
  DynamicEngineeringRecommendation,
  HouseholdConsumptionPatternId,
  PeakConsumptionPeriodId,
  buildDynamicPatternRecommendation,
  evaluateUtilityCompliance,
  resolveEffectivePatternDaytimePct,
  type UtilityComplianceEvaluation,
} from '../../data/jordanSolarData';
import {
  EngineeringAssumptionsResult,
  computeEngineeringAssumptions,
} from '../../utils/engineeringAssumptions';
import { getStandardInverterSizeKw } from '../../utils/calculatorEngine';

export interface StandaloneCalculatorInput {
  inputMode: 'bill' | 'kwh';
  monthlyBillJod: number;
  auxiliaryFeesJod?: number;
  monthlyKwh: number;
  sector: StandaloneSectorId;
  industrialTariffFils: number; // default 95 fils/kWh (adjustable)
  governorateId: string;
  architecture: StandaloneArchitecture;
  mountingType: StandaloneMountingType;
  panelWattage: StandalonePanelWattage;
  contractualPhase?: '1_phase' | '3_phase';
  coverageTargetPct: number; // 50..100 for On-Grid
  selfConsumptionPct: number; // 20..95
  hybridBatteryKwh: number; // 5 | 10 | 15 | 20
  offGridAutonomyDays: 1.5 | 2.0; // 1.5 to 2 days autonomy
  roofOrientationMode?: 'south' | 'east_west' | 'flat';
  tiltDeg?: number;
  azimuthDeg?: number;
  panelTempCoeffPmaxPctPerC?: number;
  cableLossPct?: number;
  inverterLossPct?: number;
  dustLossPct?: number;
  mismatchLossPct?: number;
  hasPartialShading?: boolean;
  shadingLossPct?: number;
  gridBlocks?: RoofGridBlock[];
  shadingSimConfig?: ShadingSimulationUserState;
  daytimeHeaterOrPump?: boolean;
  waterHeaterType?: 'solar_heater' | 'electric_heater';
  householdPattern?: HouseholdConsumptionPatternId;
  peakConsumptionPeriod?: PeakConsumptionPeriodId;
}

export interface StandaloneCashFlowRow {
  year: number;
  yearLabel: string;
  cumulativeWithoutSolarJod: number;
  cumulativeWithSolarJod: number;
  annualSavingsJod: number;
  netPositionJod: number;
  discountedNetPositionJod: number;
  omCostJod: number;
  replacementCostJod: number;
}

export interface DynamicEngineeringSpecsResult {
  architectureAdviceTitleAr: string;
  architectureAdviceBodyAr: string;
  pvRecommendationAr: string;
  inverterAndBatteryAr: string;
  structureAndFastenersAr: string;
  fastenerGrade: 'SS316' | 'SS304';
  aqabaCoastalAlertAr: string | null;
  cablesAndProtectionAr: string;
  phaseAlertStatus: 'three_phase_required' | 'single_phase_ok' | 'off_grid_exempt';
  phaseAlertTitleAr: string;
  phaseAlertBodyAr: string;
  phaseMismatchAlertAr: string | null;
}

export interface StandaloneCalculationResult {
  governorate: StandaloneGovernorate;
  sectorConfig: StandaloneSectorConfig;
  architecture: StandaloneArchitecture;
  contractualPhase: '1_phase' | '3_phase';
  monthlyKwh: number;
  monthlyBillJod: number;
  effectiveTariffRateJod: number;
  systemSizeKwp: number;
  inverterKw: number;
  panelCount: number;
  requiredAreaM2: number;
  batteryKwh: number;
  batteryUsableKwh: number;
  backupAutonomyHours: number;
  selfSufficiencyPct: number;
  householdPattern: HouseholdConsumptionPatternId;
  peakConsumptionPeriod?: PeakConsumptionPeriodId;
  monthlyDaytimeDirectKwh: number;
  monthlyNighttimeOrGridKwh: number;
  dynamicEngineeringRecommendation: DynamicEngineeringRecommendation;
  baseRateMinPerKwp: number;
  baseRateMaxPerKwp: number;
  gridConnectionFeeJod: number;
  threePhaseUpgradeJod: number;
  estimatedCostMinJod: number;
  estimatedCostMaxJod: number;
  estimatedCostAvgJod: number;
  annualGenerationKwh: number;
  specificYieldPoaKwhPerKwp: number;
  selfConsumedKwh: number;
  exportedKwh: number;
  gridImportKwh: number;
  annualSavingsJod: number;
  monthlySavingsJod: number;
  postSolarMonthlyBillJod: number;
  annualOmCostJod: number;
  year12InverterReplacementJod: number;
  year12BatteryReplacementJod: number;
  paybackYears: number | null;
  breakEvenYear: number | null;
  discountedPaybackYears: number | null;
  discountedPaybackYear: number | null;
  npv25YearsJod: number;
  irrPercent: number | null;
  lcoeJodPerKwh: number;
  lcoeFilsPerKwh: number;
  roi25YearsPct: number;
  netProfit25YearsJod: number;
  co2SavedTonsPerYear: number;
  performanceRatio: number;
  pureSystemPr: number;
  pureSystemPrPct: number;
  orientationEfficiencyPct: number;
  shadingLossPct: number;
  annualDegradationPct: number;
  marketPriceIndex: SolarMarketPriceIndex;
  cashFlow25Years: StandaloneCashFlowRow[];
  engineeringSpecs: DynamicEngineeringSpecsResult;
  engineeringAssumptions: EngineeringAssumptionsResult;
  utilityCompliance: UtilityComplianceEvaluation;
}

const BATTERY_DOD = 0.9; // 90%
const BATTERY_EFF = 0.95; // 95%
const ANNUAL_DEGRADATION = 0.005;
const TARIFF_ESCALATION = 0.02;
const INFLATION_RATE = 0.025;
const DISCOUNT_RATE = 0.06;
const ANNUAL_OM_PER_KWP_JOD = 12;
const BATTERY_REPLACEMENT_PER_KWH_JOD = 140;

function finiteOr(val: unknown, fallback: number): number {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : fallback;
  }
  if (typeof val === 'string' && val.trim().length > 0) {
    const parsed = Number(val);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}

export function calculateStandaloneBillFromKwh(
  kwh: number,
  sector: StandaloneSectorId,
  industrialTariffFils = 95
): number {
  const safeKwh = Math.max(0, finiteOr(kwh, 0));
  const sectorCfg = STANDALONE_SECTORS.find((s) => s.id === sector) ?? STANDALONE_SECTORS[0];
  const fixed = sectorCfg.fixedFeeJod;

  if (safeKwh === 0) return fixed;

  let energyJod = 0;
  if (sector === 'residential_subsidized') {
    if (safeKwh <= 300) {
      energyJod = safeKwh * 0.05;
    } else if (safeKwh <= 600) {
      energyJod = 300 * 0.05 + (safeKwh - 300) * 0.1;
    } else {
      energyJod = 300 * 0.05 + 300 * 0.1 + (safeKwh - 600) * 0.2;
    }
  } else if (sector === 'residential_unsubsidized') {
    if (safeKwh <= 1000) {
      energyJod = safeKwh * 0.12;
    } else {
      energyJod = 1000 * 0.12 + (safeKwh - 1000) * 0.15;
    }
  } else if (sector === 'commercial') {
    if (safeKwh <= 2000) {
      energyJod = safeKwh * 0.12;
    } else {
      energyJod = 2000 * 0.12 + (safeKwh - 2000) * 0.152;
    }
  } else {
    const rateJod = Math.max(0.05, Math.min(0.2, finiteOr(industrialTariffFils, 95) / 1000));
    energyJod = safeKwh * rateJod;
  }

  return Number((energyJod + fixed).toFixed(2));
}

export function calculateStandaloneKwhFromBill(
  billJod: number,
  sector: StandaloneSectorId,
  industrialTariffFils = 95,
  auxiliaryFeesJod = 0
): number {
  const safeBill = Math.max(0, finiteOr(billJod, 0));
  const safeAux = Math.max(0, finiteOr(auxiliaryFeesJod, 0));
  const sectorCfg = STANDALONE_SECTORS.find((s) => s.id === sector) ?? STANDALONE_SECTORS[0];
  const netBill = Math.max(0, safeBill - sectorCfg.fixedFeeJod - safeAux);
  if (netBill <= 0) return 0;

  if (sector === 'residential_subsidized') {
    if (netBill <= 15) return Math.round(netBill / 0.05);
    if (netBill <= 45) return Math.round(300 + (netBill - 15) / 0.1);
    return Math.round(600 + (netBill - 45) / 0.2);
  }

  if (sector === 'residential_unsubsidized') {
    if (netBill <= 120) return Math.round(netBill / 0.12);
    return Math.round(1000 + (netBill - 120) / 0.15);
  }

  if (sector === 'commercial') {
    if (netBill <= 240) return Math.round(netBill / 0.12);
    return Math.round(2000 + (netBill - 240) / 0.152);
  }

  const rateJod = Math.max(0.05, Math.min(0.2, finiteOr(industrialTariffFils, 95) / 1000));
  return Math.round(netBill / rateJod);
}

function calculateStandaloneIrr(initialOutflow: number, annualInflows: number[]): number | null {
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
  if (!Number.isFinite(fLow) || !Number.isFinite(fHigh)) return null;
  if (fLow < 0 && fHigh < 0) return null;
  if (fLow > 0 && fHigh > 0) return 150.0;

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

function buildDynamicEngineeringSpecs(params: {
  sector: StandaloneSectorId;
  governorate: StandaloneGovernorate;
  architecture: StandaloneArchitecture;
  mountingType: StandaloneMountingType;
  systemSizeKwp: number;
  inverterKw: number;
  contractualPhase: '1_phase' | '3_phase';
  batteryKwh: number;
  paybackYears: number | null;
}): DynamicEngineeringSpecsResult {
  const {
    sector,
    governorate,
    architecture,
    mountingType,
    systemSizeKwp,
    inverterKw,
    contractualPhase,
    batteryKwh,
    paybackYears,
  } = params;

  const isAqaba = Boolean(governorate.isCoastalAqaba || governorate.id === 'aqaba');
  const fastenerGrade: 'SS316' | 'SS304' = isAqaba ? 'SS316' : 'SS304';
  const paybackDisplayAr = paybackYears !== null ? `${paybackYears} سنة` : 'تتجاوز 25 سنة';

  let architectureAdviceTitleAr = 'توصية اختيار النظام الأنسب (On-Grid)';
  let architectureAdviceBodyAr =
    `يُفضّل النظام المتصل بالشبكة (On-Grid) لتحقيق أفضل جدوى اقتصادية (فترة استرداد أولية ${paybackDisplayAr})، خاصة عند ترحيل الأحمال الثقيلة إلى ساعات الذروة (10 ص – 3 عصراً) لتقليل التصدير المخفض في صافي الفوترة.`;

  if (architecture === 'hybrid') {
    architectureAdviceTitleAr = 'توصية النظام الهجين للأحمال الأساسية (Hybrid + LiFePO4)';
    architectureAdviceBodyAr =
      `تم اختيار النظام الهجين بسعة تخزين ${batteryKwh} kWh؛ وهو خيار عملي لتغطية الأحمال الأساسية (الإضاءة، الثلاجة، والإنترنت) لنحو 4–8 ساعات عند انقطاع الكهرباء وتقليل السحب الليلي دون تضخيم التكلفة الرأسمالية.`;
  } else if (architecture === 'off_grid') {
    architectureAdviceTitleAr = 'توصية النظام المستقل خارج الشبكة (Off-Grid)';
    architectureAdviceBodyAr =
      `مخصص للمزارع والمنشآت خارج تغطية شبكة ${governorate.utilityId}؛ يعتمد كلياً على بنك بطاريات LiFePO4 (${batteryKwh} kWh) لتغطية الاستهلاك بدون فواتير أو معاملات ربط شبكي.`;
  }

  const pvRecommendationAr =
    sector === 'industrial' || systemSizeKwp >= 15
      ? 'ألواح N-Type TOPCon ثنائية الوجه (شهادات IEC 61215/61730، مصنّعون بملاءة مالية BNEF Tier 1) مثل Trina Vertex N أو Canadian Solar TOPBiHiKu (610W–700W)، أو Philadelphia Solar المصنعة محلياً في القسطل.'
      : 'ألواح N-Type TOPCon ثنائية الوجه (شهادات IEC 61215/61730) بقدرة 580W–610W مثل Jinko Tiger Neo أو LONGi Hi-MO 7 أو Philadelphia Solar الأردنية بضمان خطي 30 سنة.';

  const inverterAndBatteryAr =
    architecture === 'on_grid'
      ? sector === 'industrial' || sector === 'commercial' || systemSizeKwp >= 15
        ? 'عاكس On-Grid ثلاثي الطور: Sungrow SG-RT أو Huawei SUN2000 أو SMA Sunny Tripower (متعدد MPPT مع حماية من ارتفاع الجهد).'
        : 'عاكس On-Grid ذكي: Huawei SUN2000 أو SMA Sunny Boy أو Sungrow بكفاءة > 98.2% وحماية AFCI ضد القوس الكهربائي.'
      : `عاكس ${architecture === 'off_grid' ? 'Off-Grid / Hybrid' : 'Hybrid'} من Deye أو SolaX (تحويل < 10ms) مقترن ببطاريات LiFePO4 آمنة (DoD 90%، 6000+ دورة شحن).`;

  const isHangar = mountingType === 'industrial_hangar' || sector === 'industrial';
  const structurePrefix = isHangar
    ? 'سكك ألمنيوم قصيرة (Mini Rails 6005-T5) مع شرائط عزل مطاطي EPDM للهناجر المعدنية والساندوتش بانل'
    : mountingType === 'elevated_canopy'
      ? 'هيكل مظلة من حديد مجلفن على الساخن (HDG بسماكة جلفنة ≥ 85 ميكرون ومقاطع 2.5 ملم فأكثر) مقاوم للرياح'
      : 'هيكل حديد مجلفن على الساخن (HDG بسماكة جلفنة ≥ 85 ميكرون ومقاطع C-Channel بسماكة 2.5 ملم) للأسطح الخرسانية مع عزل نقاط التثبيت بالبولي يوريثان';

  const structureAndFastenersAr = `${structurePrefix} + براغي ومرابط ستانلس ستيل ${fastenerGrade}${
    isAqaba ? ' (مقاوم للملوحة والرطوبة الساحلية في العقبة)' : ' للمحافظات الداخلية'
  }.`;

  const aqabaCoastalAlertAr = isAqaba
    ? 'تنبيه محافظة العقبة التلقائي: بسبب القرب من البيئة البحرية وارتفاع الملوحة والرطوبة، يُلزم ترقية كافة البراغي والمرابط والصواميل من SS304 إلى SS316 المقاوم للتآكل والملوحة.'
    : null;

  const cablesAndProtectionAr =
    'يشمل العرض لوحات حماية DC و AC مزودة بمانعات صواعق (SPD Type 2) وقواطع تيار تسربي (RCCB) وهو شرط إلزامي لموافقة شركات التوزيع (JEPCO/IDECO/EDCO)، مع كابلات XLPO 6 ملم² وبئر تأريض < 5 أوم.';

  const requiresThreePhase = inverterKw > 5.0;
  let phaseAlertStatus: DynamicEngineeringSpecsResult['phaseAlertStatus'] = 'single_phase_ok';
  let phaseAlertTitleAr = `متوافق مع عداد 1 فاز (${governorate.utilityId})`;
  let phaseAlertBodyAr = `قدرة العاكس (${inverterKw} kW / الألواح ${systemSizeKwp} kWp) ضمن حدود الربط القياسية على عداد 1 فاز (حتى 5 kW AC / 6 kWp DC) لدى ${governorate.utilityNameAr}.`;
  let phaseMismatchAlertAr: string | null = null;

  if (architecture === 'off_grid') {
    phaseAlertStatus = 'off_grid_exempt';
    phaseAlertTitleAr = 'نظام مستقل Off-Grid (لا يتطلب ترقية عداد)';
    phaseAlertBodyAr = `بما أن المنظومة مستقلة عن الشبكة، لا تخضع لحدود 1 فاز أو 3 فاز ولا تتطلب معاملة ربط لدى ${governorate.utilityId}.`;
  } else if (requiresThreePhase) {
    if (contractualPhase === '3_phase') {
      phaseAlertStatus = 'single_phase_ok';
      phaseAlertTitleAr = `متطابق مع اشتراك 3 فاز الحالي (${governorate.utilityId})`;
      phaseAlertBodyAr = `القدرة المطلوبة (${inverterKw} kW AC / ${systemSizeKwp} kWp DC) تتوافق مع اشتراكك الحالي 3 فاز لدى ${governorate.utilityNameAr} دون احتساب رسوم تحويل عداد (320 د.أ).`;
    } else {
      phaseAlertStatus = 'three_phase_required';
      phaseAlertTitleAr = `تنبيه الفاز التلقائي: يتطلب ترقية إلى عداد 3 فاز لدى ${governorate.utilityId}`;
      phaseAlertBodyAr = `قدرة العاكس (${inverterKw} kW AC / ${systemSizeKwp} kWp DC) تتجاوز سقف الربط أحادي الطور (5.0 kW AC). يجب تقديم طلب تحويل العداد من 1 فاز إلى 3 فاز لدى ${governorate.utilityNameAr} (مخصص 320 د.أ رسوم ترقية تقديرية).`;
      phaseMismatchAlertAr = phaseAlertBodyAr;
    }
  } else if (contractualPhase === '3_phase') {
    phaseAlertTitleAr = `متوافق مع اشتراك 3 فاز (${governorate.utilityId})`;
    phaseAlertBodyAr = `قدرة العاكس (${inverterKw} kW) تعمل بأمان على أحد أطوار اشتراكك 3 فاز لدى ${governorate.utilityNameAr}.`;
  }

  return {
    architectureAdviceTitleAr,
    architectureAdviceBodyAr,
    pvRecommendationAr,
    inverterAndBatteryAr,
    structureAndFastenersAr,
    fastenerGrade,
    aqabaCoastalAlertAr,
    cablesAndProtectionAr,
    phaseAlertStatus,
    phaseAlertTitleAr,
    phaseAlertBodyAr,
    phaseMismatchAlertAr,
  };
}

export function calculateStandaloneSolarFeasibility(
  input: StandaloneCalculatorInput
): StandaloneCalculationResult {
  const governorate =
    STANDALONE_GOVERNORATES.find((g) => g.id === input.governorateId) ?? STANDALONE_GOVERNORATES[0];
  const sectorConfig =
    STANDALONE_SECTORS.find((s) => s.id === input.sector) ?? STANDALONE_SECTORS[0];
  const contractualPhase: '1_phase' | '3_phase' = input.contractualPhase ?? '1_phase';

  const auxFeesJod = input.inputMode === 'bill' ? Math.max(0, finiteOr(input.auxiliaryFeesJod, 0)) : 0;
  const safeInputBill = Math.max(sectorConfig.fixedFeeJod, finiteOr(input.monthlyBillJod, 110));
  const safeInputKwh = Math.max(50, Math.round(finiteOr(input.monthlyKwh, 900)));

  const monthlyKwh = Math.max(
    50,
    input.inputMode === 'bill'
      ? calculateStandaloneKwhFromBill(
          safeInputBill,
          input.sector,
          input.industrialTariffFils,
          auxFeesJod
        )
      : safeInputKwh
  );

  const monthlyBillJod =
    input.inputMode === 'bill'
      ? Math.max(sectorConfig.fixedFeeJod, Number(Math.max(0, safeInputBill - auxFeesJod).toFixed(2)))
      : calculateStandaloneBillFromKwh(monthlyKwh, input.sector, input.industrialTariffFils);

  const effectiveTariffRateJod =
    monthlyKwh > 0
      ? Math.max(0.05, (monthlyBillJod - sectorConfig.fixedFeeJod) / monthlyKwh)
      : 0.1;

  const coverageRatio =
    input.architecture === 'off_grid'
      ? 1.0
      : Math.max(0.5, Math.min(1.0, finiteOr(input.coverageTargetPct, 100) / 100));

  const orientationMode = input.roofOrientationMode ?? 'south';
  const hasExplicitShadingPct =
    typeof input.shadingLossPct === 'number' && Number.isFinite(input.shadingLossPct) && input.shadingLossPct > 0;
  const shadingLossPct = hasExplicitShadingPct
    ? Math.max(0, Math.min(40, Number(input.shadingLossPct)))
    : input.hasPartialShading
      ? 6.2
      : 0;

  const engineeringAssumptions = computeEngineeringAssumptions({
    latitudeDeg: governorate.lat,
    optimalTiltDeg: governorate.optimalTiltDeg,
    avgAnnualAmbientTempC: governorate.avgAnnualAmbientTempC,
    avgDaytimeCellTempC: governorate.avgDaytimeCellTempC,
    summerMaxAmbientTempC: governorate.summerMaxTempC,
    roofOrientationMode: orientationMode,
    mountingType: input.mountingType === 'elevated_canopy' ? 'elevated' : 'rooftop',
    roofStructureType: input.mountingType === 'industrial_hangar' ? 'sandwich_panel' : 'concrete',
    tiltDeg: input.tiltDeg,
    azimuthDeg: input.azimuthDeg,
    panelTempCoeffPmaxPctPerC: finiteOr(input.panelTempCoeffPmaxPctPerC, -0.36),
    cableLossPct: finiteOr(input.cableLossPct, 2.0),
    inverterLossPct: finiteOr(input.inverterLossPct, 2.5),
    dustLossPct: finiteOr(input.dustLossPct, governorate.dustImpactPct),
    mismatchLossPct: finiteOr(input.mismatchLossPct, 2.0),
    availabilityLossPct: 1.2,
    shadingLossPct,
  });

  const orientationEfficiencyPct = engineeringAssumptions.orientationEfficiencyPct;
  const pureSystemPr = engineeringAssumptions.pureSystemPr;
  const pureSystemPrPct = engineeringAssumptions.pureSystemPrPct;
  const effectivePR = engineeringAssumptions.effectivePr;
  const specificYieldPoaKwhPerKwp = Math.round(
    governorate.annualOptimalPoaKwhM2 * engineeringAssumptions.orientationFactor
  );

  const dailyTargetKwh = (monthlyKwh * coverageRatio) / 30;
  const offGridSafetyFactor = input.architecture === 'off_grid' ? 1.15 : 1.0;

  const dailyPoaPsh = governorate.annualOptimalPoaKwhM2 / 365;
  const rawKwp = (dailyTargetKwh * offGridSafetyFactor) / Math.max(0.5, dailyPoaPsh * pureSystemPr);
  const systemSizeKwp = Math.max(2.0, Math.ceil(rawKwp * 2) / 2);

  const safePanelWattage = Math.max(250, finiteOr(input.panelWattage, 580));
  const panelCount = Math.ceil((systemSizeKwp * 1000) / safePanelWattage);
  const areaPerPanel = input.mountingType === 'elevated_canopy' ? 2.35 : 2.7;
  const requiredAreaM2 = Math.round(panelCount * areaPerPanel);
  const inverterKw = getStandardInverterSizeKw(systemSizeKwp);
  const utilityCompliance = evaluateUtilityCompliance({
    utilityId: governorate.utilityId,
    sector: sectorConfig.id,
    systemSizeKwp,
    inverterCapacityKw: inverterKw,
    contractualPhase,
    systemArchitecture: input.architecture,
  });

  // Battery calculation
  let batteryKwh = 0;
  if (input.architecture === 'hybrid') {
    batteryKwh = Math.max(0, finiteOr(input.hybridBatteryKwh, 10));
  } else if (input.architecture === 'off_grid') {
    const neededNominal =
      ((monthlyKwh / 30) * finiteOr(input.offGridAutonomyDays, 1.5)) / (BATTERY_DOD * BATTERY_EFF);
    batteryKwh = Math.max(10, Math.ceil(neededNominal / 5) * 5);
  }

  const batteryUsableKwh = Number((batteryKwh * BATTERY_DOD * BATTERY_EFF).toFixed(1));
  const dailyKwh = Math.max(1, monthlyKwh / 30);
  const basicCriticalLoadKw =
    input.architecture === 'off_grid'
      ? Math.max(0.5, dailyKwh / 24)
      : Math.max(0.75, Math.min(1.25, (dailyKwh / 24) * 0.72));
  const backupAutonomyHours =
    batteryUsableKwh > 0 ? Number((batteryUsableKwh / basicCriticalLoadKw).toFixed(1)) : 0;

  // Pricing per kWp linked to annual solar market price index (calibrated 2026 Jordan turnkey On-Grid rates)
  const marketPriceIndex = getActiveSolarMarketIndex();
  let rawRateMinPerKwp = 350;
  let rawRateMaxPerKwp = 415;
  if (input.sector === 'industrial') {
    rawRateMinPerKwp = 325;
    rawRateMaxPerKwp = 380;
  } else if (systemSizeKwp < 3) {
    rawRateMinPerKwp = 555;
    rawRateMaxPerKwp = 635;
  } else if (systemSizeKwp <= 5) {
    rawRateMinPerKwp = 485;
    rawRateMaxPerKwp = 555;
  } else if (systemSizeKwp <= 12) {
    rawRateMinPerKwp = 415;
    rawRateMaxPerKwp = 475;
  } else {
    rawRateMinPerKwp = 350;
    rawRateMaxPerKwp = 415;
  }
  const baseRateMinPerKwp = Math.round(rawRateMinPerKwp * marketPriceIndex.systemKwpIndexFactor);
  const baseRateMaxPerKwp = Math.round(rawRateMaxPerKwp * marketPriceIndex.systemKwpIndexFactor);

  const mountingAdder = Math.round(
    (input.mountingType === 'elevated_canopy' ? 65 : 0) * marketPriceIndex.bosStructureFactor
  );
  const rawInverterExtra =
    input.architecture === 'off_grid'
      ? inverterKw <= 5
        ? 550
        : 950
      : input.architecture === 'hybrid'
        ? inverterKw <= 5
          ? 450
          : 750
        : 0;
  const inverterExtraCost = Math.round(rawInverterExtra * marketPriceIndex.inverterFactor);
  const batteryCostJod = batteryKwh * marketPriceIndex.batteryBenchmarkJodPerKwh;
  const gridConnectionFeeJod = utilityCompliance.connectionFeeJod;
  const threePhaseUpgradeJod = utilityCompliance.upgradeFeeJod;

  const estimatedCostMinJod = Math.round(
    systemSizeKwp * (baseRateMinPerKwp + mountingAdder) +
      inverterExtraCost +
      batteryCostJod * 0.94 +
      gridConnectionFeeJod +
      threePhaseUpgradeJod
  );
  const estimatedCostMaxJod = Math.round(
    systemSizeKwp * (baseRateMaxPerKwp + mountingAdder) +
      inverterExtraCost +
      batteryCostJod * 1.06 +
      gridConnectionFeeJod +
      threePhaseUpgradeJod
  );
  const estimatedCostAvgJod = Math.round((estimatedCostMinJod + estimatedCostMaxJod) / 2);

  // Annual Energy = Installed Capacity (kWp) × Specific Yield_POA (kWh/kWp) × Pure System PR
  const annualGenerationKwh = Math.round(
    systemSizeKwp * specificYieldPoaKwhPerKwp * pureSystemPr
  );
  const annualConsumptionKwh = monthlyKwh * 12;

  const resolvedHouseholdPattern: HouseholdConsumptionPatternId =
    input.householdPattern ??
    (input.selfConsumptionPct >= 76
      ? 'empty_night'
      : input.selfConsumptionPct >= 58
        ? 'active_day'
        : input.selfConsumptionPct >= 40
          ? 'balanced_high'
          : input.selfConsumptionPct <= 20
            ? 'night_heavy'
            : 'empty_day');
  const patternEffectiveDayPct = resolveEffectivePatternDaytimePct(
    resolvedHouseholdPattern,
    input.peakConsumptionPeriod
  );

  let selfSufficiencyPct = Math.max(
    15,
    Math.min(
      95,
      finiteOr(
        input.selfConsumptionPct,
        input.householdPattern || input.peakConsumptionPeriod ? patternEffectiveDayPct : 25
      )
    )
  );
  const directPatternPct =
    input.architecture === 'off_grid'
      ? 100
      : input.householdPattern || input.peakConsumptionPeriod
        ? patternEffectiveDayPct
        : selfSufficiencyPct;
  const monthlyDaytimeDirectKwh = Math.round(monthlyKwh * (directPatternPct / 100));
  const monthlyNighttimeOrGridKwh = Math.max(0, monthlyKwh - monthlyDaytimeDirectKwh);

  if (input.architecture === 'hybrid') {
    const baseDirectKwh = Math.min(
      annualGenerationKwh,
      annualConsumptionKwh * (directPatternPct / 100)
    );
    const daytimeSurplusKwh = Math.max(0, annualGenerationKwh - baseDirectKwh);
    const annualStorageKwh = Math.min(daytimeSurplusKwh, batteryUsableKwh * 320);
    const totalSelf = Math.min(annualConsumptionKwh, baseDirectKwh + annualStorageKwh);
    selfSufficiencyPct = Math.min(
      95,
      Math.round((totalSelf / Math.max(1, annualConsumptionKwh)) * 100)
    );
  } else if (input.architecture === 'off_grid') {
    selfSufficiencyPct = 100;
  }

  const selfConsumedKwh =
    input.architecture === 'off_grid'
      ? annualConsumptionKwh
      : input.architecture === 'hybrid'
        ? Math.min(annualConsumptionKwh, Math.round(annualGenerationKwh * (selfSufficiencyPct / 100)))
        : Math.min(
            annualConsumptionKwh,
            annualGenerationKwh,
            Math.round(annualConsumptionKwh * (directPatternPct / 100))
          );

  const exportedKwh =
    input.architecture === 'off_grid'
      ? 0
      : Math.max(0, annualGenerationKwh - selfConsumedKwh);

  const gridImportKwh =
    input.architecture === 'off_grid'
      ? 0
      : Math.max(0, annualConsumptionKwh - selfConsumedKwh);

  const annualBillWithoutSolar = monthlyBillJod * 12;
  let annualSavingsJod = 0;
  let postSolarMonthlyBillJod = 0;

  if (input.architecture === 'off_grid') {
    annualSavingsJod = Math.round(annualBillWithoutSolar);
    postSolarMonthlyBillJod = 0;
  } else {
    const monthlyImportBill = calculateStandaloneBillFromKwh(
      gridImportKwh / 12,
      input.sector,
      input.industrialTariffFils
    );
    const annualImportBill = monthlyImportBill * 12;
    const exportCreditJod = exportedKwh * sectorConfig.exportTariffJod;
    const annualPostSolarBill = Math.max(
      sectorConfig.fixedFeeJod * 12,
      annualImportBill - exportCreditJod
    );
    annualSavingsJod = Math.max(0, Math.round(annualBillWithoutSolar - annualPostSolarBill));
    postSolarMonthlyBillJod = Number((annualPostSolarBill / 12).toFixed(1));
  }

  const monthlySavingsJod = Math.round(annualSavingsJod / 12);

  // 25-year DCF projections including O&M (inflated), Year-12 inverter, battery replacement, and discounting
  const baseAnnualOmCost = Math.round(systemSizeKwp * ANNUAL_OM_PER_KWP_JOD);
  const baseYear12InverterCost = Math.round(
    inverterKw * marketPriceIndex.year12InverterReservePerKwJod
  );
  const batteryReplacementYear = input.architecture === 'off_grid' ? 10 : 12;
  const baseBatteryRefreshCost =
    batteryKwh > 0
      ? Math.round(batteryKwh * BATTERY_REPLACEMENT_PER_KWH_JOD * marketPriceIndex.batteryFactor)
      : 0;

  const year12InverterReplacementJod = Math.round(
    baseYear12InverterCost * Math.pow(1 + INFLATION_RATE, 11)
  );
  const year12BatteryReplacementJod = Math.round(
    baseBatteryRefreshCost * Math.pow(1 + INFLATION_RATE, batteryReplacementYear - 1)
  );

  const cashFlow25Years: StandaloneCashFlowRow[] = [];
  let cumWithout = 0;
  let cumWith = estimatedCostAvgJod;
  let cumSavings = 0;
  let discountedCumSavings = 0;
  let npv = -estimatedCostAvgJod;
  let pvTotalCosts = estimatedCostAvgJod;
  let pvTotalEnergyKwh = 0;
  const annualInflows: number[] = [];
  let breakEvenYear: number | null = null;
  let paybackYears: number | null = null;
  let discountedPaybackYear: number | null = null;
  let discountedPaybackYears: number | null = null;

  for (let yr = 0; yr <= 25; yr++) {
    if (yr === 0) {
      cashFlow25Years.push({
        year: 0,
        yearLabel: 'السنة 0',
        cumulativeWithoutSolarJod: 0,
        cumulativeWithSolarJod: estimatedCostAvgJod,
        annualSavingsJod: 0,
        netPositionJod: -estimatedCostAvgJod,
        discountedNetPositionJod: -estimatedCostAvgJod,
        omCostJod: 0,
        replacementCostJod: 0,
      });
      continue;
    }

    const degFactor = Math.pow(1 - ANNUAL_DEGRADATION, yr - 1);
    const escFactor = Math.pow(1 + TARIFF_ESCALATION, yr - 1);
    const infFactor = Math.pow(1 + INFLATION_RATE, yr - 1);
    const discFactor = Math.pow(1 + DISCOUNT_RATE, yr);

    const omCost = Math.round(baseAnnualOmCost * infFactor);
    const inverterCost = yr === 12 ? Math.round(baseYear12InverterCost * infFactor) : 0;
    const batteryCost =
      batteryKwh > 0 && yr === batteryReplacementYear
        ? Math.round(baseBatteryRefreshCost * infFactor)
        : 0;
    const replacementCost = inverterCost + batteryCost;

    const yearWithout = Math.round(annualBillWithoutSolar * escFactor);
    const grossYearSavings = annualSavingsJod * degFactor * escFactor;
    const netYearSavings = Math.round(grossYearSavings - omCost - replacementCost);
    const yearWith = Math.max(0, Math.round(yearWithout - grossYearSavings + omCost + replacementCost));

    const prevCumSavings = cumSavings;
    const prevDiscCum = discountedCumSavings;
    const discYearSavings = netYearSavings / discFactor;

    cumWithout += yearWithout;
    cumWith += yearWith;
    cumSavings += netYearSavings;
    discountedCumSavings += discYearSavings;
    annualInflows.push(netYearSavings);
    npv += discYearSavings;

    const yearGenKwh = Math.round(annualGenerationKwh * degFactor);
    pvTotalCosts += (omCost + replacementCost) / discFactor;
    pvTotalEnergyKwh += yearGenKwh / discFactor;

    const netPos = cumSavings - estimatedCostAvgJod;
    const discNetPos = Math.round(discountedCumSavings - estimatedCostAvgJod);

    if (breakEvenYear === null && cumSavings >= estimatedCostAvgJod && netYearSavings > 0) {
      breakEvenYear = yr;
      const shortfall = estimatedCostAvgJod - prevCumSavings;
      const frac = Math.max(0, Math.min(1, shortfall / Math.max(1, netYearSavings)));
      paybackYears = Number(((yr - 1) + frac).toFixed(1));
    }

    if (
      discountedPaybackYear === null &&
      discountedCumSavings >= estimatedCostAvgJod &&
      discYearSavings > 0
    ) {
      discountedPaybackYear = yr;
      const dShortfall = estimatedCostAvgJod - prevDiscCum;
      const dFrac = Math.max(0, Math.min(1, dShortfall / Math.max(1e-6, discYearSavings)));
      discountedPaybackYears = Number(((yr - 1) + dFrac).toFixed(1));
    }

    cashFlow25Years.push({
      year: yr,
      yearLabel: `سنة ${yr}`,
      cumulativeWithoutSolarJod: cumWithout,
      cumulativeWithSolarJod: cumWith,
      annualSavingsJod: netYearSavings,
      netPositionJod: netPos,
      discountedNetPositionJod: discNetPos,
      omCostJod: omCost,
      replacementCostJod: replacementCost,
    });
  }

  const netProfit25YearsJod = cashFlow25Years[25]?.netPositionJod ?? 0;
  const npv25YearsJod = Math.round(npv);
  const irrPercent = calculateStandaloneIrr(estimatedCostAvgJod, annualInflows);
  const lcoeJodPerKwh =
    pvTotalEnergyKwh > 0 ? Number((pvTotalCosts / pvTotalEnergyKwh).toFixed(4)) : 0;
  const lcoeFilsPerKwh = Math.round(lcoeJodPerKwh * 1000);

  const roi25YearsPct =
    estimatedCostAvgJod > 0
      ? Math.round((netProfit25YearsJod / estimatedCostAvgJod) * 100)
      : 0;
  const co2SavedTonsPerYear = Number(((annualGenerationKwh * 0.62) / 1000).toFixed(2));

  const engineeringSpecs = buildDynamicEngineeringSpecs({
    sector: input.sector,
    governorate,
    architecture: input.architecture,
    mountingType: input.mountingType,
    systemSizeKwp,
    inverterKw,
    contractualPhase,
    batteryKwh,
    paybackYears,
  });

  return {
    governorate,
    sectorConfig,
    architecture: input.architecture,
    contractualPhase,
    monthlyKwh,
    monthlyBillJod,
    effectiveTariffRateJod: Number(effectiveTariffRateJod.toFixed(3)),
    systemSizeKwp,
    inverterKw,
    panelCount,
    requiredAreaM2,
    batteryKwh,
    batteryUsableKwh,
    backupAutonomyHours,
    selfSufficiencyPct,
    householdPattern: resolvedHouseholdPattern,
    peakConsumptionPeriod: input.peakConsumptionPeriod,
    monthlyDaytimeDirectKwh,
    monthlyNighttimeOrGridKwh,
    dynamicEngineeringRecommendation: buildDynamicPatternRecommendation({
      patternId: resolvedHouseholdPattern,
      peakPeriodId: input.peakConsumptionPeriod,
      daytimePct: directPatternPct,
      directKwh: monthlyDaytimeDirectKwh,
      nightKwh: monthlyNighttimeOrGridKwh,
      systemArchitecture: input.architecture,
    }),
    baseRateMinPerKwp,
    baseRateMaxPerKwp,
    gridConnectionFeeJod,
    threePhaseUpgradeJod,
    estimatedCostMinJod,
    estimatedCostMaxJod,
    estimatedCostAvgJod,
    annualGenerationKwh,
    specificYieldPoaKwhPerKwp,
    selfConsumedKwh,
    exportedKwh,
    gridImportKwh,
    annualSavingsJod,
    monthlySavingsJod,
    postSolarMonthlyBillJod,
    annualOmCostJod: baseAnnualOmCost,
    year12InverterReplacementJod,
    year12BatteryReplacementJod,
    paybackYears,
    breakEvenYear,
    discountedPaybackYears,
    discountedPaybackYear,
    npv25YearsJod,
    irrPercent,
    lcoeJodPerKwh,
    lcoeFilsPerKwh,
    roi25YearsPct,
    netProfit25YearsJod,
    co2SavedTonsPerYear,
    performanceRatio: effectivePR,
    pureSystemPr,
    pureSystemPrPct,
    orientationEfficiencyPct,
    shadingLossPct,
    annualDegradationPct: Number((ANNUAL_DEGRADATION * 100).toFixed(1)),
    marketPriceIndex,
    cashFlow25Years,
    engineeringSpecs,
    engineeringAssumptions,
    utilityCompliance,
  };
}
