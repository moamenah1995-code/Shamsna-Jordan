import { JORDAN_GOVERNORATES } from '../data/jordanSolarData';

export type PumpingSystemType = 'ac_vfd_submersible' | 'ac_surface_drip' | 'dc_brushless';

export type PumpingRegionPresetId =
  | 'azraq_deep'
  | 'mafraq_medium'
  | 'jordan_valley_drip'
  | 'dc_small_farm';

export interface PumpingRegionPreset {
  id: PumpingRegionPresetId;
  titleAr: string;
  subtitleAr: string;
  governorateId: string;
  regionLabelAr: string;
  systemType: PumpingSystemType;
  dailyWaterM3: number;
  staticDepthM: number;
  drawdownM: number;
  tankElevationM: number;
  pipeLengthM: number;
  pipeDiameterInch: number;
  pumpingHoursPerDay: number;
  dripPressureBar: number;
}

export const PUMPING_REGION_PRESETS: PumpingRegionPreset[] = [
  {
    id: 'azraq_deep',
    titleAr: 'بئر عميق في الأزرق (زيتون / نخيل)',
    subtitleAr: '120 م³ يومياً · عمق بئر 110 م · مضخة غاطسة 3 فاز + VFD',
    governorateId: 'zarqa',
    regionLabelAr: 'الأزرق (الصحراوي الشرقي)',
    systemType: 'ac_vfd_submersible',
    dailyWaterM3: 120,
    staticDepthM: 110,
    drawdownM: 12,
    tankElevationM: 6,
    pipeLengthM: 180,
    pipeDiameterInch: 3,
    pumpingHoursPerDay: 6.5,
    dripPressureBar: 0.5,
  },
  {
    id: 'mafraq_medium',
    titleAr: 'بئر متوسط في المفرق (خضار وأشجار)',
    subtitleAr: '80 م³ يومياً · عمق بئر 65 م · ري بالتنقيط',
    governorateId: 'mafraq',
    regionLabelAr: 'المفرق وباديتها',
    systemType: 'ac_vfd_submersible',
    dailyWaterM3: 80,
    staticDepthM: 65,
    drawdownM: 8,
    tankElevationM: 5,
    pipeLengthM: 140,
    pipeDiameterInch: 2.5,
    pumpingHoursPerDay: 6.0,
    dripPressureBar: 1.0,
  },
  {
    id: 'jordan_valley_drip',
    titleAr: 'غور الأردن (بركة زراعية + ري بالتنقيط)',
    subtitleAr: '150 م³ يومياً · مضخة سطحية ضاغطة لحمضيات وموز',
    governorateId: 'balqa',
    regionLabelAr: 'غور الأردن (الأغوار)',
    systemType: 'ac_surface_drip',
    dailyWaterM3: 150,
    staticDepthM: 4,
    drawdownM: 2,
    tankElevationM: 4,
    pipeLengthM: 220,
    pipeDiameterInch: 3,
    pumpingHoursPerDay: 6.0,
    dripPressureBar: 2.0,
  },
  {
    id: 'dc_small_farm',
    titleAr: 'مزرعة صغيرة / حوض تجميعي (مضخة DC)',
    subtitleAr: '22 م³ يومياً · عمق 35 م · تشغيل مباشر DC Brushless',
    governorateId: 'irbid',
    regionLabelAr: 'الرمثا / شمال الأردن',
    systemType: 'dc_brushless',
    dailyWaterM3: 22,
    staticDepthM: 35,
    drawdownM: 5,
    tankElevationM: 4,
    pipeLengthM: 80,
    pipeDiameterInch: 1.5,
    pumpingHoursPerDay: 5.5,
    dripPressureBar: 0.3,
  },
];

export interface SolarPumpingInput {
  governorateId: string;
  regionLabelAr: string;
  systemType: PumpingSystemType;
  dailyWaterM3: number;
  staticDepthM: number;
  drawdownM: number;
  tankElevationM: number;
  pipeLengthM: number;
  pipeDiameterInch: number;
  pumpingHoursPerDay: number;
  dripPressureBar: number;
  panelWattage: number;
  dieselPriceJodPerL: number;
  operatingDaysPerYear: number;
}

export interface SolarPumpingResult {
  governorateNameAr: string;
  psh: number;
  summerDesignMaxTempC: number;
  optimalTiltDeg: number;
  flowRateM3PerHr: number;
  flowRateLitersPerMin: number;
  frictionLossM: number;
  pressureHeadM: number;
  totalDynamicHeadM: number;
  hydraulicPowerKw: number;
  pumpEfficiencyPct: number;
  motorAndDriveEfficiencyPct: number;
  shaftPowerKw: number;
  electricalInputPowerKw: number;
  recommendedPumpMotorKw: number;
  recommendedPumpMotorHp: number;
  recommendedVfdKw: number | null;
  pvOversizingFactor: number;
  recommendedPvKwp: number;
  panelCount: number;
  estimatedMonthlyWaterM3: number;
  recommendedReservoirM3: number;
  submersibleCableMm2: number;
  cableVoltageDropPct: number;
  estimatedSolarCapexJod: number;
  annualDieselLitersSaved: number;
  annualDieselCostSavedJod: number;
  paybackYears: number | null;
  co2AvoidedTonsPerYear: number;
  fieldWarningsAr: string[];
}

const STANDARD_PUMP_KW_STEPS = [
  0.75, 1.1, 1.5, 2.2, 3.0, 4.0, 5.5, 7.5, 11, 15, 18.5, 22, 30, 37, 45, 55, 75,
];

const STANDARD_VFD_KW_STEPS = [
  1.5, 2.2, 4.0, 5.5, 7.5, 11, 15, 18.5, 22, 30, 37, 45, 55, 75, 90,
];

function pickStandardStep(requiredVal: number, steps: number[]): number {
  for (const s of steps) {
    if (s >= requiredVal) return s;
  }
  return steps[steps.length - 1];
}

export function createDefaultPumpingInput(): SolarPumpingInput {
  const first = PUMPING_REGION_PRESETS[0];
  return {
    governorateId: first.governorateId,
    regionLabelAr: first.regionLabelAr,
    systemType: first.systemType,
    dailyWaterM3: first.dailyWaterM3,
    staticDepthM: first.staticDepthM,
    drawdownM: first.drawdownM,
    tankElevationM: first.tankElevationM,
    pipeLengthM: first.pipeLengthM,
    pipeDiameterInch: first.pipeDiameterInch,
    pumpingHoursPerDay: first.pumpingHoursPerDay,
    dripPressureBar: first.dripPressureBar,
    panelWattage: 610,
    dieselPriceJodPerL: 0.72,
    operatingDaysPerYear: 300,
  };
}

export function calculateSolarWaterPumping(input: SolarPumpingInput): SolarPumpingResult {
  const gov =
    JORDAN_GOVERNORATES.find((g) => g.id === input.governorateId) ?? JORDAN_GOVERNORATES[0];

  const dailyWaterM3 = Math.max(2, Math.min(2000, Number(input.dailyWaterM3) || 50));
  const pumpingHoursPerDay = Math.max(3.5, Math.min(8.5, Number(input.pumpingHoursPerDay) || 6));
  const staticDepthM = Math.max(0, Math.min(400, Number(input.staticDepthM) || 0));
  const drawdownM = Math.max(0, Math.min(60, Number(input.drawdownM) || 0));
  const tankElevationM = Math.max(0, Math.min(100, Number(input.tankElevationM) || 0));
  const pipeLengthM = Math.max(10, Math.min(2000, Number(input.pipeLengthM) || 100));
  const pipeDiameterInch = Math.max(1, Math.min(8, Number(input.pipeDiameterInch) || 2));
  const dripPressureBar = Math.max(0, Math.min(6, Number(input.dripPressureBar) || 0));
  const panelWattage = Math.max(400, Math.min(720, Number(input.panelWattage) || 610));
  const dieselPrice = Math.max(0.2, Math.min(2.5, Number(input.dieselPriceJodPerL) || 0.72));
  const operatingDaysPerYear = Math.max(60, Math.min(365, Number(input.operatingDaysPerYear) || 300));

  const flowRateM3PerHr = dailyWaterM3 / pumpingHoursPerDay;
  const flowRateLitersPerMin = (flowRateM3PerHr * 1000) / 60;
  const flowM3PerSec = flowRateM3PerHr / 3600;

  // Hazen-Williams friction loss for HDPE/Galvanized pipe (C = 135)
  const diameterM = pipeDiameterInch * 0.0254;
  const slopeLoss =
    10.67 * Math.pow(flowM3PerSec, 1.852) * Math.pow(135, -1.852) * Math.pow(diameterM, -4.87);
  const frictionLossM = Math.min(80, Math.max(0.5, slopeLoss * pipeLengthM));

  // 1 bar ≈ 10.197 m head for pressurized drip irrigation emitters
  const pressureHeadM = dripPressureBar * 10.2;
  const totalDynamicHeadM = Math.max(
    5,
    staticDepthM + drawdownM + tankElevationM + frictionLossM + pressureHeadM
  );

  // Hydraulic power: P_hyd (kW) = (rho * g * Q_m3s * TDH) / 1000
  const hydraulicPowerKw = (1000 * 9.81 * flowM3PerSec * totalDynamicHeadM) / 1000;

  // Pump & Motor + Drive efficiencies tailored to technology
  const pumpEfficiency =
    input.systemType === 'dc_brushless'
      ? 0.62
      : input.systemType === 'ac_surface_drip'
        ? 0.64
        : 0.58;
  const motorAndDriveEfficiency =
    input.systemType === 'dc_brushless' ? 0.90 : 0.85; // AC submersible motor ~0.89 * VFD ~0.955

  const shaftPowerKw = hydraulicPowerKw / pumpEfficiency;
  const electricalInputPowerKw = hydraulicPowerKw / (pumpEfficiency * motorAndDriveEfficiency);

  // Standard pump motor sizing (10% continuous safety margin)
  const requiredMotorKw = shaftPowerKw * 1.1;
  const recommendedPumpMotorKw = pickStandardStep(requiredMotorKw, STANDARD_PUMP_KW_STEPS);
  const recommendedPumpMotorHp = Math.round(recommendedPumpMotorKw * 1.341 * 10) / 10;

  // VFD Inverter is sized 1 step above motor kW to handle startup torque & Jordan summer ambient
  const recommendedVfdKw =
    input.systemType === 'dc_brushless'
      ? null
      : pickStandardStep(recommendedPumpMotorKw * 1.15, STANDARD_VFD_KW_STEPS);

  // Direct Solar Pumping PV oversizing: compensates for Jordan summer heat (>40°C in Azraq/Mafraq/Valley)
  // and morning/afternoon irradiance curve so pump reaches 40–50 Hz early
  const summerDerateNeed = gov.summerDesignTempC >= 40 ? 1.42 : 1.34;
  const pvOversizingFactor =
    input.systemType === 'dc_brushless' ? 1.25 : summerDerateNeed;

  const rawPvKwp = Math.max(
    electricalInputPowerKw * pvOversizingFactor,
    recommendedPumpMotorKw * pvOversizingFactor * 0.92
  );
  const panelCount = Math.max(2, Math.ceil((rawPvKwp * 1000) / panelWattage));
  const recommendedPvKwp = Math.round(((panelCount * panelWattage) / 1000) * 100) / 100;

  // Borehole submersible cable sizing & voltage drop check
  const dropCableLenM =
    input.systemType === 'ac_surface_drip'
      ? 20
      : Math.max(15, staticDepthM + drawdownM + 20);
  const systemVoltage =
    input.systemType === 'dc_brushless'
      ? recommendedPvKwp > 1.8
        ? 110
        : 72
      : 400; // 3-Phase 400V AC VFD output
  const lineCurrentA =
    input.systemType === 'dc_brushless'
      ? (electricalInputPowerKw * 1000) / systemVoltage
      : (recommendedPumpMotorKw * 1000) / (Math.sqrt(3) * 400 * 0.85);

  const cableOptions = [4, 6, 10, 16, 25, 35];
  let chosenCableMm2 = 4;
  let cableDropPct = 0;
  for (const mm2 of cableOptions) {
    // Copper resistivity rho = 0.0185 Ohm*mm2/m at ~50C borehole
    const vDropV =
      input.systemType === 'dc_brushless'
        ? 2 * lineCurrentA * (0.0185 * dropCableLenM / mm2)
        : Math.sqrt(3) * lineCurrentA * (0.0185 * dropCableLenM / mm2);
    const pct = (vDropV / systemVoltage) * 100;
    chosenCableMm2 = mm2;
    cableDropPct = pct;
    if (pct <= 3.0) break;
  }

  // Water storage reservoir instead of chemical batteries (1.5 days autonomy buffer)
  const recommendedReservoirM3 = Math.round(dailyWaterM3 * 1.5);

  // Financial CapEx & Diesel Comparison in remote Jordanian agricultural zones
  // Agricultural ground-mount + VFD + DC protection + earthing (excluding borehole pump already owned or itemized separately)
  const pvAndVfdCostPerKwp =
    input.systemType === 'dc_brushless'
      ? 520
      : recommendedPvKwp <= 10
        ? 560
        : recommendedPvKwp <= 25
          ? 490
          : 440;
  const vfdAndProtectionFixedJod =
    input.systemType === 'dc_brushless' ? 350 : 550 + (recommendedVfdKw ?? 0) * 65;
  const estimatedSolarCapexJod = Math.round(
    recommendedPvKwp * pvAndVfdCostPerKwp + vfdAndProtectionFixedJod
  );

  // Equivalent diesel generator consumption (~0.32 L / kWh electrical delivered + oil/maintenance ~15%)
  const dailyElectricalKwh = electricalInputPowerKw * pumpingHoursPerDay;
  const annualElectricalKwh = dailyElectricalKwh * operatingDaysPerYear;
  const annualDieselLitersSaved = Math.round(annualElectricalKwh * 0.34);
  const annualDieselCostSavedJod = Math.round(
    annualDieselLitersSaved * dieselPrice * 1.15 // +15% diesel maintenance & oil filters
  );
  const paybackYears =
    annualDieselCostSavedJod > 0
      ? Math.round((estimatedSolarCapexJod / annualDieselCostSavedJod) * 10) / 10
      : null;

  const co2AvoidedTonsPerYear = Math.round(annualDieselLitersSaved * 2.68) / 1000;

  const fieldWarningsAr: string[] = [
    'نظام الضخ الشمسي يعمل مستقلاً عن شركة الكهرباء (لا يوجد صافي فوترة أو عداد تصدير)، وتُخزَّن الطاقة على شكل مياه في البركة/الخزان بدلاً من البطاريات المكلفة.',
    `كابل البئر الغاطس المقترح (${chosenCableMm2} mm² بطول ${Math.round(dropCableLenM)} م) يحافظ على هبوط الجهد عند ${cableDropPct.toFixed(1)}%؛ يجب استخدام كابلات غاطسة مقاومة للماء وكابل PV من نوع XLPO (H1Z2Z2-K) للألواح.`,
    'إلزامية تركيب حساس جفاف البئر (Dry-Run Level Sensor) داخل البئر وحماية VFD مع مانعات صواعق Type 2 وتأريض أقل من 5 أوم.',
  ];

  if (frictionLossM > 8) {
    fieldWarningsAr.push(
      `فقد الاحتكاك في الأنبوب مرتفع (${frictionLossM.toFixed(1)} م) — يُوصى بترقية قطر الأنبوب من ${pipeDiameterInch} إنش إلى قطر أكبر لتقليل قدرة المضخة المطلوبة وتوفير تكلفة الألواح.`
    );
  }

  return {
    governorateNameAr: gov.nameAr,
    psh: gov.psh,
    summerDesignMaxTempC: gov.summerDesignTempC,
    optimalTiltDeg: gov.optimalTiltDeg,
    flowRateM3PerHr: Math.round(flowRateM3PerHr * 10) / 10,
    flowRateLitersPerMin: Math.round(flowRateLitersPerMin),
    frictionLossM: Math.round(frictionLossM * 10) / 10,
    pressureHeadM: Math.round(pressureHeadM * 10) / 10,
    totalDynamicHeadM: Math.round(totalDynamicHeadM * 10) / 10,
    hydraulicPowerKw: Math.round(hydraulicPowerKw * 100) / 100,
    pumpEfficiencyPct: Math.round(pumpEfficiency * 100),
    motorAndDriveEfficiencyPct: Math.round(motorAndDriveEfficiency * 100),
    shaftPowerKw: Math.round(shaftPowerKw * 100) / 100,
    electricalInputPowerKw: Math.round(electricalInputPowerKw * 100) / 100,
    recommendedPumpMotorKw,
    recommendedPumpMotorHp,
    recommendedVfdKw,
    pvOversizingFactor,
    recommendedPvKwp,
    panelCount,
    estimatedMonthlyWaterM3: Math.round(dailyWaterM3 * 30),
    recommendedReservoirM3,
    submersibleCableMm2: chosenCableMm2,
    cableVoltageDropPct: Math.round(cableDropPct * 10) / 10,
    estimatedSolarCapexJod,
    annualDieselLitersSaved,
    annualDieselCostSavedJod,
    paybackYears,
    co2AvoidedTonsPerYear: Math.round(co2AvoidedTonsPerYear * 10) / 10,
    fieldWarningsAr,
  };
}
