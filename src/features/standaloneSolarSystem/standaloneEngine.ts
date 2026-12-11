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
  EngineeringAssumptionsResult,
  computeEngineeringAssumptions,
} from '../../utils/engineeringAssumptions';

export interface StandaloneCalculatorInput {
  inputMode: 'bill' | 'kwh';
  monthlyBillJod: number;
  monthlyKwh: number;
  sector: StandaloneSectorId;
  industrialTariffFils: number; // default 95 fils/kWh (adjustable)
  governorateId: string;
  architecture: StandaloneArchitecture;
  mountingType: StandaloneMountingType;
  panelWattage: StandalonePanelWattage;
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
}

export interface StandaloneCashFlowRow {
  year: number;
  yearLabel: string;
  cumulativeWithoutSolarJod: number;
  cumulativeWithSolarJod: number;
  annualSavingsJod: number;
  netPositionJod: number;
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
}

export interface StandaloneCalculationResult {
  governorate: StandaloneGovernorate;
  sectorConfig: StandaloneSectorConfig;
  architecture: StandaloneArchitecture;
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
  baseRateMinPerKwp: number;
  baseRateMaxPerKwp: number;
  estimatedCostMinJod: number;
  estimatedCostMaxJod: number;
  estimatedCostAvgJod: number;
  annualGenerationKwh: number;
  selfConsumedKwh: number;
  exportedKwh: number;
  gridImportKwh: number;
  annualSavingsJod: number;
  monthlySavingsJod: number;
  postSolarMonthlyBillJod: number;
  paybackYears: number;
  breakEvenYear: number;
  roi25YearsPct: number;
  netProfit25YearsJod: number;
  co2SavedTonsPerYear: number;
  performanceRatio: number;
  orientationEfficiencyPct: number;
  shadingLossPct: number;
  annualDegradationPct: number;
  marketPriceIndex: SolarMarketPriceIndex;
  cashFlow25Years: StandaloneCashFlowRow[];
  engineeringSpecs: DynamicEngineeringSpecsResult;
  engineeringAssumptions: EngineeringAssumptionsResult;
}

const BATTERY_DOD = 0.9; // 90%
const BATTERY_EFF = 0.95; // 95%
const BATTERY_PRICE_PER_KWH_JOD = 185;
const ANNUAL_DEGRADATION = 0.005;
const TARIFF_ESCALATION = 0.02;

export function calculateStandaloneBillFromKwh(
  kwh: number,
  sector: StandaloneSectorId,
  industrialTariffFils = 95
): number {
  const safeKwh = Math.max(0, kwh);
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
    const rateJod = Math.max(0.05, Math.min(0.2, industrialTariffFils / 1000));
    energyJod = safeKwh * rateJod;
  }

  return Number((energyJod + fixed).toFixed(2));
}

export function calculateStandaloneKwhFromBill(
  billJod: number,
  sector: StandaloneSectorId,
  industrialTariffFils = 95
): number {
  const sectorCfg = STANDALONE_SECTORS.find((s) => s.id === sector) ?? STANDALONE_SECTORS[0];
  const netBill = Math.max(0, billJod - sectorCfg.fixedFeeJod);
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

  const rateJod = Math.max(0.05, Math.min(0.2, industrialTariffFils / 1000));
  return Math.round(netBill / rateJod);
}

function buildDynamicEngineeringSpecs(params: {
  sector: StandaloneSectorId;
  governorate: StandaloneGovernorate;
  architecture: StandaloneArchitecture;
  mountingType: StandaloneMountingType;
  systemSizeKwp: number;
  batteryKwh: number;
  paybackYears: number;
}): DynamicEngineeringSpecsResult {
  const {
    sector,
    governorate,
    architecture,
    mountingType,
    systemSizeKwp,
    batteryKwh,
    paybackYears,
  } = params;

  const isAqaba = Boolean(governorate.isCoastalAqaba || governorate.id === 'aqaba');
  const fastenerGrade: 'SS316' | 'SS304' = isAqaba ? 'SS316' : 'SS304';

  // 1. Architecture advice
  let architectureAdviceTitleAr = 'توصية اختيار النظام الأنسب (On-Grid)';
  let architectureAdviceBodyAr =
    `يُفضّل النظام المتصل بالشبكة (On-Grid) لتحقيق أسرع فترة استرداد (${paybackYears} سنة)، خاصة عند ترحيل الأحمال الثقيلة إلى ساعات الذروة (10 ص – 3 عصراً) لتقليل التصدير المخفض في صافي الفوترة.`;

  if (architecture === 'hybrid') {
    architectureAdviceTitleAr = 'توصية النظام الهجين للأحمال الأساسية (Hybrid + LiFePO4)';
    architectureAdviceBodyAr =
      `تم اختيار النظام الهجين بسعة تخزين ${batteryKwh} kWh؛ وهو خيار عملي لتغطية الأحمال الأساسية (الإضاءة، الثلاجة، والإنترنت) لنحو 4–8 ساعات عند انقطاع الكهرباء وتقليل السحب الليلي دون تضخيم التكلفة الرأسمالية.`;
  } else if (architecture === 'off_grid') {
    architectureAdviceTitleAr = 'توصية النظام المستقل خارج الشبكة (Off-Grid)';
    architectureAdviceBodyAr =
      `مخصص للمزارع والمنشآت خارج تغطية شبكة ${governorate.utilityId}؛ يعتمد كلياً على بنك بطاريات LiFePO4 (${batteryKwh} kWh) لتغطية الاستهلاك بدون فواتير أو معاملات ربط شبكي.`;
  }

  // 2. PV modules
  const pvRecommendationAr =
    sector === 'industrial' || systemSizeKwp >= 15
      ? 'ألواح N-Type TOPCon ثنائية الوجه (Tier-1) مثل Trina Vertex N أو Canadian Solar TOPBiHiKu (610W–700W)، أو Philadelphia Solar المصنعة محلياً في القسطل.'
      : 'ألواح N-Type TOPCon ثنائية الوجه (Tier-1) بقدرة 580W–610W مثل Jinko Tiger Neo أو LONGi Hi-MO 7 أو Philadelphia Solar الأردنية بضمان خطي 30 سنة.';

  // 3. Inverter & Batteries
  const inverterAndBatteryAr =
    architecture === 'on_grid'
      ? sector === 'industrial' || sector === 'commercial' || systemSizeKwp >= 15
        ? 'عاكس On-Grid ثلاثي الطور: Sungrow SG-RT أو Huawei SUN2000 أو SMA Sunny Tripower (متعدد MPPT مع حماية من ارتفاع الجهد).'
        : 'عاكس On-Grid ذكي: Huawei SUN2000 أو SMA Sunny Boy أو Sungrow بكفاءة > 98.2% وحماية AFCI ضد القوس الكهربائي.'
      : `عاكس ${architecture === 'off_grid' ? 'Off-Grid / Hybrid' : 'Hybrid'} من Deye أو SolaX (تحويل < 10ms) مقترن ببطاريات LiFePO4 آمنة (DoD 90%، 6000+ دورة شحن).`;

  // 4. Mounting structure & Fasteners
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

  // 5. Cables & protection
  const cablesAndProtectionAr =
    'يشمل العرض لوحات حماية DC و AC مزودة بمانعات صواعق (SPD Type 2) وقواطع تيار تسربي (RCCB) وهو شرط إلزامي لموافقة شركات التوزيع (JEPCO/IDECO/EDCO)، مع كابلات XLPO 6 ملم² وبئر تأريض < 5 أوم.';

  // 6. Phase limit alert (> 5.0 kWp residential)
  let phaseAlertStatus: DynamicEngineeringSpecsResult['phaseAlertStatus'] = 'single_phase_ok';
  let phaseAlertTitleAr = `متوافق مع عداد 1 فاز (${governorate.utilityId})`;
  let phaseAlertBodyAr = `حجم النظام (${systemSizeKwp} kWp) ضمن حدود الربط القياسية على عداد 1 فاز لدى ${governorate.utilityNameAr}.`;

  if (architecture === 'off_grid') {
    phaseAlertStatus = 'off_grid_exempt';
    phaseAlertTitleAr = 'نظام مستقل Off-Grid (لا يتطلب ترقية عداد)';
    phaseAlertBodyAr = `بما أن المنظومة مستقلة عن الشبكة، لا تخضع لحدود 1 فاز أو 3 فاز ولا تتطلب معاملة ربط لدى ${governorate.utilityId}.`;
  } else if (systemSizeKwp > 5.0) {
    phaseAlertStatus = 'three_phase_required';
    phaseAlertTitleAr = `تنبيه الفاز التلقائي: يتطلب عداد 3 فاز لدى ${governorate.utilityId}`;
    phaseAlertBodyAr =
      sector === 'residential_subsidized' || sector === 'residential_unsubsidized'
        ? `لأن حجم النظام المحسوب (${systemSizeKwp} kWp) يتجاوز الحد الأقصى للقطاع المنزلي أحادي الطور (5.0 kWp)، يجب تقديم طلب تحويل العداد من 1 فاز إلى 3 فاز لدى ${governorate.utilityNameAr} (مخصص 320 د.أ رسوم تقديرية لشركة التوزيع وقد تختلف حسب حالة العداد الحالي والموقع).`
        : `القدرة المطلوبة (${systemSizeKwp} kWp) تتجاوز 5.0 kWp وتُربط على اشتراك 3 فاز مع دراسة قدرة المحول لدى ${governorate.utilityNameAr} (رسوم ترقية تقديرية ~320 د.أ وقد تختلف حسب حالة العداد الحالي والموقع).`;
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
  };
}

export function calculateStandaloneSolarFeasibility(
  input: StandaloneCalculatorInput
): StandaloneCalculationResult {
  const governorate =
    STANDALONE_GOVERNORATES.find((g) => g.id === input.governorateId) ?? STANDALONE_GOVERNORATES[0];
  const sectorConfig =
    STANDALONE_SECTORS.find((s) => s.id === input.sector) ?? STANDALONE_SECTORS[0];

  const monthlyKwh =
    input.inputMode === 'bill'
      ? calculateStandaloneKwhFromBill(input.monthlyBillJod, input.sector, input.industrialTariffFils)
      : Math.max(50, Math.round(input.monthlyKwh));

  const monthlyBillJod =
    input.inputMode === 'bill'
      ? Math.max(5, input.monthlyBillJod)
      : calculateStandaloneBillFromKwh(monthlyKwh, input.sector, input.industrialTariffFils);

  const effectiveTariffRateJod =
    monthlyKwh > 0 ? Math.max(0.05, (monthlyBillJod - sectorConfig.fixedFeeJod) / monthlyKwh) : 0.1;

  const coverageRatio =
    input.architecture === 'off_grid'
      ? 1.0
      : Math.max(0.5, Math.min(1.0, input.coverageTargetPct / 100));

  const orientationMode = input.roofOrientationMode ?? 'south';
  const hasExplicitShadingPct =
    typeof input.shadingLossPct === 'number' && input.shadingLossPct > 0;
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
    tiltDeg: input.tiltDeg,
    azimuthDeg: input.azimuthDeg,
    panelTempCoeffPmaxPctPerC: input.panelTempCoeffPmaxPctPerC ?? -0.4,
    cableLossPct: input.cableLossPct ?? 2.5,
    inverterLossPct: input.inverterLossPct ?? 3.5,
    dustLossPct: input.dustLossPct ?? 6.0,
    mismatchLossPct: input.mismatchLossPct ?? 2.5,
    shadingLossPct,
  });

  const orientationEfficiencyPct = engineeringAssumptions.orientationEfficiencyPct;
  const effectivePR = engineeringAssumptions.effectivePr;

  const dailyTargetKwh = (monthlyKwh * coverageRatio) / 30;
  const offGridSafetyFactor = input.architecture === 'off_grid' ? 1.15 : 1.0;

  const rawKwp = (dailyTargetKwh * offGridSafetyFactor) / (governorate.psh * effectivePR);
  const systemSizeKwp = Math.max(2.0, Math.ceil(rawKwp * 2) / 2);

  const panelCount = Math.ceil((systemSizeKwp * 1000) / input.panelWattage);
  const areaPerPanel = input.mountingType === 'elevated_canopy' ? 2.35 : 2.7;
  const requiredAreaM2 = Math.round(panelCount * areaPerPanel);
  const inverterKw = Math.max(3, Math.ceil(systemSizeKwp));

  // Battery calculation
  let batteryKwh = 0;
  if (input.architecture === 'hybrid') {
    batteryKwh = input.hybridBatteryKwh;
  } else if (input.architecture === 'off_grid') {
    // 1.5 to 2 days autonomy sizing rounded to nearest 5 kWh module
    const neededNominal =
      ((monthlyKwh / 30) * input.offGridAutonomyDays) / (BATTERY_DOD * BATTERY_EFF);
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

  // Pricing per kWp linked to annual solar market price index
  const marketPriceIndex = getActiveSolarMarketIndex();
  let rawRateMinPerKwp = 420;
  let rawRateMaxPerKwp = 500;
  if (input.sector === 'industrial') {
    rawRateMinPerKwp = 340;
    rawRateMaxPerKwp = 390;
  } else if (systemSizeKwp <= 5) {
    rawRateMinPerKwp = 470;
    rawRateMaxPerKwp = 560;
  } else if (systemSizeKwp > 12) {
    rawRateMinPerKwp = 370;
    rawRateMaxPerKwp = 435;
  }
  const baseRateMinPerKwp = Math.round(rawRateMinPerKwp * marketPriceIndex.systemKwpIndexFactor);
  const baseRateMaxPerKwp = Math.round(rawRateMaxPerKwp * marketPriceIndex.systemKwpIndexFactor);

  const mountingAdder = Math.round(
    (input.mountingType === 'elevated_canopy' ? 65 : 0) * marketPriceIndex.bosStructureFactor
  );
  const rawInverterExtra =
    input.architecture === 'off_grid'
      ? inverterKw <= 6
        ? 550
        : 950
      : input.architecture === 'hybrid'
        ? inverterKw <= 6
          ? 450
          : 750
        : 0;
  const inverterExtraCost = Math.round(rawInverterExtra * marketPriceIndex.inverterFactor);
  const batteryCostJod = batteryKwh * marketPriceIndex.batteryBenchmarkJodPerKwh;
  const threePhaseUpgradeJod =
    input.architecture !== 'off_grid' && systemSizeKwp > 5.0 ? 320 : 0;

  const estimatedCostMinJod = Math.round(
    systemSizeKwp * (baseRateMinPerKwp + mountingAdder) +
      inverterExtraCost +
      batteryCostJod * 0.94 +
      threePhaseUpgradeJod
  );
  const estimatedCostMaxJod = Math.round(
    systemSizeKwp * (baseRateMaxPerKwp + mountingAdder) +
      inverterExtraCost +
      batteryCostJod * 1.06 +
      threePhaseUpgradeJod
  );
  const estimatedCostAvgJod = Math.round((estimatedCostMinJod + estimatedCostMaxJod) / 2);

  // Generation & Net Billing / Hybrid / Off-Grid energy balance
  const annualGenerationKwh = Math.round(systemSizeKwp * governorate.psh * 365 * effectivePR);
  const annualConsumptionKwh = monthlyKwh * 12;

  let selfSufficiencyPct = input.selfConsumptionPct;
  if (input.architecture === 'hybrid') {
    const annualStorageKwh = batteryUsableKwh * 320;
    const baseDirectKwh = annualGenerationKwh * (input.selfConsumptionPct / 100);
    const totalSelf = Math.min(annualGenerationKwh, baseDirectKwh + annualStorageKwh);
    selfSufficiencyPct = Math.min(96, Math.round((totalSelf / Math.max(1, annualConsumptionKwh)) * 100));
  } else if (input.architecture === 'off_grid') {
    selfSufficiencyPct = 100;
  }

  const selfConsumedKwh =
    input.architecture === 'off_grid'
      ? annualConsumptionKwh
      : Math.min(annualConsumptionKwh, Math.round(annualGenerationKwh * (selfSufficiencyPct / 100)));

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
  const paybackYears =
    annualSavingsJod > 0 ? Number((estimatedCostAvgJod / annualSavingsJod).toFixed(1)) : 0;

  // 25-year projections
  const cashFlow25Years: StandaloneCashFlowRow[] = [];
  let cumWithout = 0;
  let cumWith = estimatedCostAvgJod;
  let cumSavings = 0;
  let breakEvenYear = 25;
  let foundBreakEven = false;

  for (let yr = 0; yr <= 25; yr++) {
    if (yr === 0) {
      cashFlow25Years.push({
        year: 0,
        yearLabel: 'السنة 0',
        cumulativeWithoutSolarJod: 0,
        cumulativeWithSolarJod: estimatedCostAvgJod,
        annualSavingsJod: 0,
        netPositionJod: -estimatedCostAvgJod,
      });
      continue;
    }

    const degFactor = 1 - ANNUAL_DEGRADATION * (yr - 1);
    const escFactor = Math.pow(1 + TARIFF_ESCALATION, yr - 1);
    const yearWithout = Math.round(annualBillWithoutSolar * escFactor);
    const yearSavings = Math.round(annualSavingsJod * degFactor * escFactor);
    const yearWith = Math.max(0, yearWithout - yearSavings);

    cumWithout += yearWithout;
    cumWith += yearWith;
    cumSavings += yearSavings;
    const netPos = cumSavings - estimatedCostAvgJod;

    if (!foundBreakEven && netPos >= 0) {
      breakEvenYear = yr;
      foundBreakEven = true;
    }

    cashFlow25Years.push({
      year: yr,
      yearLabel: `سنة ${yr}`,
      cumulativeWithoutSolarJod: cumWithout,
      cumulativeWithSolarJod: cumWith,
      annualSavingsJod: yearSavings,
      netPositionJod: netPos,
    });
  }

  const netProfit25YearsJod = cashFlow25Years[25]?.netPositionJod ?? 0;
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
    batteryKwh,
    paybackYears,
  });

  return {
    governorate,
    sectorConfig,
    architecture: input.architecture,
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
    baseRateMinPerKwp,
    baseRateMaxPerKwp,
    estimatedCostMinJod,
    estimatedCostMaxJod,
    estimatedCostAvgJod,
    annualGenerationKwh,
    selfConsumedKwh,
    exportedKwh,
    gridImportKwh,
    annualSavingsJod,
    monthlySavingsJod,
    postSolarMonthlyBillJod,
    paybackYears,
    breakEvenYear,
    roi25YearsPct,
    netProfit25YearsJod,
    co2SavedTonsPerYear,
    performanceRatio: effectivePR,
    orientationEfficiencyPct,
    shadingLossPct,
    annualDegradationPct: Number((ANNUAL_DEGRADATION * 100).toFixed(1)),
    marketPriceIndex,
    cashFlow25Years,
    engineeringSpecs,
    engineeringAssumptions,
  };
}
