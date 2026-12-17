import { GovernorateData, JORDAN_GOVERNORATES } from '../data/jordanSolarData';

export type TiltStrategyId =
  | 'flat_10'
  | 'fixed_annual'
  | 'two_season'
  | 'four_season'
  | 'monthly';

export interface MonthlyTiltPoint {
  monthIndex: number; // 1..12
  monthNameAr: string;
  monthShortAr: string;
  days: number;
  seasonAr: 'شتاء' | 'ربيع' | 'صيف' | 'خريف';
  halfYearAr: 'النصف الشتوي (أكتوبر–مارس)' | 'النصف الصيفي (أبريل–سبتمبر)';
  optimalTiltDeg: number;
  ghiHorizontalKwhM2Day: number;
  poaFlat10KwhM2Day: number;
  poaFixedAnnualKwhM2Day: number;
  poaTwoSeasonKwhM2Day: number;
  poaFourSeasonKwhM2Day: number;
  poaMonthlyOptKwhM2Day: number;
  poaCustomTiltKwhM2Day: number;
  monthlyOptimalGainVsFlatPct: number;
  monthlyOptimalGainVsFixedPct: number;
  noonSunElevationDeg: number;
}

export interface TiltStrategySummary {
  id: TiltStrategyId;
  labelAr: string;
  adjustmentsPerYear: number;
  scheduleSummaryAr: string;
  annualPoaKwhM2: number;
  annualSpecificYieldKwhPerKwp: number;
  gainVsFlatPct: number;
  gainVsFixedPct: number;
  requiredRowPitchM: number; // at steepest angle in strategy
}

export interface GovernorateTiltComparisonRow {
  governorateId: string;
  governorateNameAr: string;
  latitudeDeg: number;
  pvgisFixedTiltDeg: number;
  computedFixedAnnualTiltDeg: number;
  winterOptimalDeg: number;
  summerOptimalDeg: number;
  fixedAnnualYieldKwhPerKwp: number;
  monthlyAdjustableYieldKwhPerKwp: number;
  gainMonthlyVsFlat10Pct: number;
  gainMonthlyVsFixedPct: number;
}

export interface TiltAngleCurvePoint {
  tiltDeg: number;
  annualPoaKwhM2: number;
  annualSpecificYieldKwhPerKwp: number;
  relativeEfficiencyPct: number; // 100.0 at annual optimum
  gainVsFlat10Pct: number;
  isOptimalAnnual: boolean;
}

export interface TiltOptimizerAnalysis {
  governorate: GovernorateData;
  latitudeDeg: number;
  albedo: number;
  systemPr: number;
  customBaselineTiltDeg: number;
  optimalFixedAnnualTiltDeg: number;
  pvgisCalibratedAnnualTiltDeg: number;
  customBaselineEfficiencyPct: number;
  twoSeasonTilts: {
    summerAprToSepDeg: number;
    winterOctToMarDeg: number;
  };
  fourSeasonTilts: {
    winterDecFebDeg: number;
    springMarMayDeg: number;
    summerJunAugDeg: number;
    autumnSepNovDeg: number;
  };
  monthlyPoints: MonthlyTiltPoint[];
  strategies: TiltStrategySummary[];
  angleEfficiencyCurve: TiltAngleCurvePoint[];
  bestGainVsCustomBaselinePct: number;
  bestGainVsFixedAnnualPct: number;
  annualSpecificYieldFlat10: number;
  annualSpecificYieldFixed: number;
  annualSpecificYieldMonthly: number;
  annualSpecificYieldCustom: number;
  winterPitchWarningAr: string | null;
}

const MONTH_DEFS: Array<{
  nDay: number;
  days: number;
  nameAr: string;
  shortAr: string;
  seasonAr: MonthlyTiltPoint['seasonAr'];
  halfYearAr: MonthlyTiltPoint['halfYearAr'];
  relSolarWeight: number; // calibrated to Jordan clearness profile
}> = [
  {
    nDay: 17,
    days: 31,
    nameAr: 'كانون الثاني',
    shortAr: 'ك2',
    seasonAr: 'شتاء',
    halfYearAr: 'النصف الشتوي (أكتوبر–مارس)',
    relSolarWeight: 0.61,
  },
  {
    nDay: 47,
    days: 28,
    nameAr: 'شباط',
    shortAr: 'شباط',
    seasonAr: 'شتاء',
    halfYearAr: 'النصف الشتوي (أكتوبر–مارس)',
    relSolarWeight: 0.77,
  },
  {
    nDay: 75,
    days: 31,
    nameAr: 'آذار',
    shortAr: 'آذار',
    seasonAr: 'ربيع',
    halfYearAr: 'النصف الشتوي (أكتوبر–مارس)',
    relSolarWeight: 0.99,
  },
  {
    nDay: 105,
    days: 30,
    nameAr: 'نيسان',
    shortAr: 'نيسان',
    seasonAr: 'ربيع',
    halfYearAr: 'النصف الصيفي (أبريل–سبتمبر)',
    relSolarWeight: 1.15,
  },
  {
    nDay: 135,
    days: 31,
    nameAr: 'أيار',
    shortAr: 'أيار',
    seasonAr: 'ربيع',
    halfYearAr: 'النصف الصيفي (أبريل–سبتمبر)',
    relSolarWeight: 1.29,
  },
  {
    nDay: 162,
    days: 30,
    nameAr: 'حزيران',
    shortAr: 'حزيران',
    seasonAr: 'صيف',
    halfYearAr: 'النصف الصيفي (أبريل–سبتمبر)',
    relSolarWeight: 1.4,
  },
  {
    nDay: 198,
    days: 31,
    nameAr: 'تموز',
    shortAr: 'تموز',
    seasonAr: 'صيف',
    halfYearAr: 'النصف الصيفي (أبريل–سبتمبر)',
    relSolarWeight: 1.38,
  },
  {
    nDay: 228,
    days: 31,
    nameAr: 'آب',
    shortAr: 'آب',
    seasonAr: 'صيف',
    halfYearAr: 'النصف الصيفي (أبريل–سبتمبر)',
    relSolarWeight: 1.27,
  },
  {
    nDay: 258,
    days: 30,
    nameAr: 'أيلول',
    shortAr: 'أيلول',
    seasonAr: 'خريف',
    halfYearAr: 'النصف الصيفي (أبريل–سبتمبر)',
    relSolarWeight: 1.1,
  },
  {
    nDay: 288,
    days: 31,
    nameAr: 'تشرين الأول',
    shortAr: 'ت1',
    seasonAr: 'خريف',
    halfYearAr: 'النصف الشتوي (أكتوبر–مارس)',
    relSolarWeight: 0.86,
  },
  {
    nDay: 318,
    days: 30,
    nameAr: 'تشرين الثاني',
    shortAr: 'ت2',
    seasonAr: 'خريف',
    halfYearAr: 'النصف الشتوي (أكتوبر–مارس)',
    relSolarWeight: 0.66,
  },
  {
    nDay: 344,
    days: 31,
    nameAr: 'كانون الأول',
    shortAr: 'ك1',
    seasonAr: 'شتاء',
    halfYearAr: 'النصف الشتوي (أكتوبر–مارس)',
    relSolarWeight: 0.56,
  },
];

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

/**
 * Computes Hay-Davies / Liu-Jordan daily POA irradiation (kWh/m²/day) on a south-facing plane
 * tilted at `tiltDeg` for month `monthIdx` (0..11).
 */
function computeDailyPoaForMonth(params: {
  latDeg: number;
  monthIdx: number;
  dailyGhiKwhM2: number;
  tiltDeg: number;
  albedo: number;
}): { poaKwhM2Day: number; noonSunElevDeg: number } {
  const { latDeg, monthIdx, dailyGhiKwhM2, tiltDeg, albedo } = params;
  const n = MONTH_DEFS[monthIdx].nDay;
  const latRad = latDeg * DEG2RAD;
  const tiltRad = Math.max(0, Math.min(75, tiltDeg)) * DEG2RAD;

  // Cooper declination equation
  const declDeg = 23.45 * Math.sin((360 * (284 + n) * DEG2RAD) / 365);
  const declRad = declDeg * DEG2RAD;

  const noonSunElevDeg = Number((90 - Math.abs(latDeg - declDeg)).toFixed(1));

  // Sunset hour angle on horizontal
  const cosWs = Math.max(-0.999, Math.min(0.999, -Math.tan(latRad) * Math.tan(declRad)));
  const wsRad = Math.acos(cosWs);
  const wsDeg = wsRad * RAD2DEG;

  // Extraterrestrial daily horizontal irradiation H0 (kWh/m²/day)
  const ecc = 1 + 0.033 * Math.cos((360 * n * DEG2RAD) / 365);
  const h0 =
    (24 / Math.PI) *
    1.367 *
    ecc *
    (Math.cos(latRad) * Math.cos(declRad) * Math.sin(wsRad) +
      wsRad * Math.sin(latRad) * Math.sin(declRad));

  const safeH0 = Math.max(1.5, h0);
  const kt = Math.max(0.25, Math.min(0.82, dailyGhiKwhM2 / safeH0));

  // Erbs et al. (1982) diffuse fraction Kd
  let kd = 0.2;
  if (wsDeg <= 81.4) {
    if (kt < 0.715) {
      kd = 1.0 - 0.2727 * kt + 2.4495 * kt ** 2 - 11.9514 * kt ** 3 + 9.3879 * kt ** 4;
    } else {
      kd = 0.143;
    }
  } else {
    if (kt < 0.722) {
      kd = 1.0 + 0.2832 * kt - 2.5557 * kt ** 2 + 0.8448 * kt ** 3;
    } else {
      kd = 0.175;
    }
  }
  kd = Math.max(0.12, Math.min(0.85, kd));

  const hd = dailyGhiKwhM2 * kd;
  const hb = Math.max(0, dailyGhiKwhM2 - hd);

  // Sunset hour angle on South-facing tilted plane
  const effLatMinusBeta = latRad - tiltRad;
  const cosWsPrime = Math.max(
    -0.999,
    Math.min(0.999, -Math.tan(effLatMinusBeta) * Math.tan(declRad))
  );
  const wsPrimeRad = Math.min(wsRad, Math.acos(cosWsPrime));

  const numRb =
    Math.cos(effLatMinusBeta) * Math.cos(declRad) * Math.sin(wsPrimeRad) +
    wsPrimeRad * Math.sin(effLatMinusBeta) * Math.sin(declRad);
  const denRb = Math.max(
    0.05,
    Math.cos(latRad) * Math.cos(declRad) * Math.sin(wsRad) +
      wsRad * Math.sin(latRad) * Math.sin(declRad)
  );
  const rb = Math.max(0, numRb / denRb);

  // Hay-Davies anisotropic circumsolar factor Ai = Hb / H0
  const ai = Math.max(0, Math.min(0.8, hb / safeH0));
  const beamPoa = hb * rb;
  const skyDiffusePoa = hd * (ai * rb + (1 - ai) * ((1 + Math.cos(tiltRad)) / 2));
  const groundReflectedPoa = dailyGhiKwhM2 * albedo * ((1 - Math.cos(tiltRad)) / 2);

  return {
    poaKwhM2Day: Math.max(0.2, beamPoa + skyDiffusePoa + groundReflectedPoa),
    noonSunElevDeg,
  };
}

function getGovernorateMonthlyGhiList(gov: GovernorateData): number[] {
  return MONTH_DEFS.map((m, idx) => {
    const monthlyGhi = gov.monthlyIrradiationGhiKwhM2?.[idx] ?? (gov.avgAnnualIrradianceKwhM2 / 12);
    return monthlyGhi / Math.max(28, m.days);
  });
}

function calcRowPitchM(latDeg: number, tiltDeg: number, panelLengthM = 2.278): number {
  const winterSunElevDeg = Math.max(15, 90 - Math.abs(latDeg) - 23.44);
  const tiltRad = tiltDeg * DEG2RAD;
  const elevRad = winterSunElevDeg * DEG2RAD;
  const vH = panelLengthM * Math.sin(tiltRad);
  const shadow = vH / Math.tan(elevRad);
  return Number((panelLengthM * Math.cos(tiltRad) + Math.max(0.65, shadow)).toFixed(2));
}

export function analyzeGovernorateTiltAngles(params: {
  governorateId: string;
  systemPr?: number;
  customBaselineTiltDeg?: number;
  albedo?: number;
  latitudeDegOverride?: number;
}): TiltOptimizerAnalysis {
  const governorate =
    JORDAN_GOVERNORATES.find((g) => g.id === params.governorateId) ?? JORDAN_GOVERNORATES[0];
  const rawLat =
    typeof params.latitudeDegOverride === 'number' && Number.isFinite(params.latitudeDegOverride)
      ? Math.max(28.5, Math.min(34.0, params.latitudeDegOverride))
      : governorate.lat;
  const latDeg = Number(rawLat.toFixed(3));
  const systemPr = Math.max(0.6, Math.min(0.9, params.systemPr ?? 0.79));
  const albedo = Math.max(0.1, Math.min(0.45, params.albedo ?? 0.2));
  const customBaselineTiltDeg = Math.max(
    0,
    Math.min(65, Math.round(params.customBaselineTiltDeg ?? 10))
  );

  const monthlyGhi = getGovernorateMonthlyGhiList(governorate);

  // 1. Find optimal tilt (0..68°) for each individual month
  const monthlyOptimalDegs: number[] = [];
  const noonElevations: number[] = [];

  for (let mIdx = 0; mIdx < 12; mIdx++) {
    let bestTilt = 30;
    let bestPoa = -1;
    let noonElev = 58;
    for (let beta = 10; beta <= 68; beta++) {
      const res = computeDailyPoaForMonth({
        latDeg,
        monthIdx: mIdx,
        dailyGhiKwhM2: monthlyGhi[mIdx],
        tiltDeg: beta,
        albedo,
      });
      if (beta === 10) noonElev = res.noonSunElevDeg;
      if (res.poaKwhM2Day > bestPoa) {
        bestPoa = res.poaKwhM2Day;
        bestTilt = beta;
      }
    }
    monthlyOptimalDegs.push(bestTilt);
    noonElevations.push(noonElev);
  }

  // 2. Find single optimal fixed annual tilt
  let optimalFixedAnnualTiltDeg = governorate.optimalTiltDeg;
  let bestAnnualPoa = -1;
  for (let beta = 10; beta <= 45; beta++) {
    let annualSum = 0;
    for (let mIdx = 0; mIdx < 12; mIdx++) {
      const res = computeDailyPoaForMonth({
        latDeg,
        monthIdx: mIdx,
        dailyGhiKwhM2: monthlyGhi[mIdx],
        tiltDeg: beta,
        albedo,
      });
      annualSum += res.poaKwhM2Day * MONTH_DEFS[mIdx].days;
    }
    if (annualSum > bestAnnualPoa) {
      bestAnnualPoa = annualSum;
      optimalFixedAnnualTiltDeg = beta;
    }
  }

  // 3. Find 2-Season optimal tilts: Summer (Apr-Sep: indices 3..8) & Winter (Oct-Mar: indices 0,1,2,9,10,11)
  // Minimum 10° enforced for natural rain self-cleaning against Jordanian desert dust
  const optimizeTiltSubset = (indices: number[]): number => {
    let bestBeta = 25;
    let bestSum = -1;
    for (let beta = 10; beta <= 65; beta++) {
      let sum = 0;
      for (const mIdx of indices) {
        const res = computeDailyPoaForMonth({
          latDeg,
          monthIdx: mIdx,
          dailyGhiKwhM2: monthlyGhi[mIdx],
          tiltDeg: beta,
          albedo,
        });
        sum += res.poaKwhM2Day * MONTH_DEFS[mIdx].days;
      }
      if (sum > bestSum) {
        bestSum = sum;
        bestBeta = beta;
      }
    }
    return bestBeta;
  };

  const summerAprToSepDeg = optimizeTiltSubset([3, 4, 5, 6, 7, 8]);
  const winterOctToMarDeg = optimizeTiltSubset([0, 1, 2, 9, 10, 11]);

  // 4. Find 4-Season optimal tilts
  const winterDecFebDeg = optimizeTiltSubset([11, 0, 1]);
  const springMarMayDeg = optimizeTiltSubset([2, 3, 4]);
  const summerJunAugDeg = optimizeTiltSubset([5, 6, 7]);
  const autumnSepNovDeg = optimizeTiltSubset([8, 9, 10]);

  const getFourSeasonTiltForMonth = (mIdx: number): number => {
    if (mIdx === 11 || mIdx === 0 || mIdx === 1) return winterDecFebDeg;
    if (mIdx >= 2 && mIdx <= 4) return springMarMayDeg;
    if (mIdx >= 5 && mIdx <= 7) return summerJunAugDeg;
    return autumnSepNovDeg;
  };

  let sumFlat10 = 0;
  let sumFixed = 0;
  let sumTwoSeason = 0;
  let sumFourSeason = 0;
  let sumMonthly = 0;
  let sumCustom = 0;

  const monthlyPoints: MonthlyTiltPoint[] = MONTH_DEFS.map((mDef, mIdx) => {
    const ghi = monthlyGhi[mIdx];
    const twoSeasonTilt = mIdx >= 3 && mIdx <= 8 ? summerAprToSepDeg : winterOctToMarDeg;
    const fourSeasonTilt = getFourSeasonTiltForMonth(mIdx);
    const monthlyOptTilt = monthlyOptimalDegs[mIdx];

    const poaFlat10 = computeDailyPoaForMonth({
      latDeg,
      monthIdx: mIdx,
      dailyGhiKwhM2: ghi,
      tiltDeg: 10,
      albedo,
    }).poaKwhM2Day;

    const poaFixed = computeDailyPoaForMonth({
      latDeg,
      monthIdx: mIdx,
      dailyGhiKwhM2: ghi,
      tiltDeg: optimalFixedAnnualTiltDeg,
      albedo,
    }).poaKwhM2Day;

    const poaTwo = computeDailyPoaForMonth({
      latDeg,
      monthIdx: mIdx,
      dailyGhiKwhM2: ghi,
      tiltDeg: twoSeasonTilt,
      albedo,
    }).poaKwhM2Day;

    const poaFour = computeDailyPoaForMonth({
      latDeg,
      monthIdx: mIdx,
      dailyGhiKwhM2: ghi,
      tiltDeg: fourSeasonTilt,
      albedo,
    }).poaKwhM2Day;

    const poaMonthly = computeDailyPoaForMonth({
      latDeg,
      monthIdx: mIdx,
      dailyGhiKwhM2: ghi,
      tiltDeg: monthlyOptTilt,
      albedo,
    }).poaKwhM2Day;

    const poaCustom = computeDailyPoaForMonth({
      latDeg,
      monthIdx: mIdx,
      dailyGhiKwhM2: ghi,
      tiltDeg: customBaselineTiltDeg,
      albedo,
    }).poaKwhM2Day;

    sumFlat10 += poaFlat10 * mDef.days;
    sumFixed += poaFixed * mDef.days;
    sumTwoSeason += poaTwo * mDef.days;
    sumFourSeason += poaFour * mDef.days;
    sumMonthly += poaMonthly * mDef.days;
    sumCustom += poaCustom * mDef.days;

    return {
      monthIndex: mIdx + 1,
      monthNameAr: mDef.nameAr,
      monthShortAr: mDef.shortAr,
      days: mDef.days,
      seasonAr: mDef.seasonAr,
      halfYearAr: mDef.halfYearAr,
      optimalTiltDeg: monthlyOptTilt,
      ghiHorizontalKwhM2Day: Number(ghi.toFixed(2)),
      poaFlat10KwhM2Day: Number(poaFlat10.toFixed(2)),
      poaFixedAnnualKwhM2Day: Number(poaFixed.toFixed(2)),
      poaTwoSeasonKwhM2Day: Number(poaTwo.toFixed(2)),
      poaFourSeasonKwhM2Day: Number(poaFour.toFixed(2)),
      poaMonthlyOptKwhM2Day: Number(poaMonthly.toFixed(2)),
      poaCustomTiltKwhM2Day: Number(poaCustom.toFixed(2)),
      monthlyOptimalGainVsFlatPct: Number((((poaMonthly - poaFlat10) / Math.max(0.1, poaFlat10)) * 100).toFixed(1)),
      monthlyOptimalGainVsFixedPct: Number((((poaMonthly - poaFixed) / Math.max(0.1, poaFixed)) * 100).toFixed(1)),
      noonSunElevationDeg: noonElevations[mIdx],
    };
  });

  const makeStrategy = (
    id: TiltStrategyId,
    labelAr: string,
    adjustmentsPerYear: number,
    scheduleSummaryAr: string,
    annualPoa: number,
    steepestDeg: number
  ): TiltStrategySummary => ({
    id,
    labelAr,
    adjustmentsPerYear,
    scheduleSummaryAr,
    annualPoaKwhM2: Math.round(annualPoa),
    annualSpecificYieldKwhPerKwp: Math.round(annualPoa * systemPr),
    gainVsFlatPct: Number((((annualPoa - sumFlat10) / Math.max(1, sumFlat10)) * 100).toFixed(1)),
    gainVsFixedPct: Number((((annualPoa - sumFixed) / Math.max(1, sumFixed)) * 100).toFixed(1)),
    requiredRowPitchM: calcRowPitchM(latDeg, steepestDeg),
  });

  const strategies: TiltStrategySummary[] = [
    makeStrategy(
      'flat_10',
      'تركيب أفقي/منخفض (10° تقليدي)',
      0,
      'زاوية ثابتة منخفضة 10° (الأسطح الساندوتش أو المظلات)',
      sumFlat10,
      10
    ),
    makeStrategy(
      'fixed_annual',
      `زاوية سنوية ثابتة مثلى (${optimalFixedAnnualTiltDeg}°)`,
      0,
      `ثابتة طوال السنة عند ${optimalFixedAnnualTiltDeg}° باتجاه الجنوب (180°)`,
      sumFixed,
      optimalFixedAnnualTiltDeg
    ),
    makeStrategy(
      'two_season',
      `تعديل موسمي نصف سنوي (مرتان/سنة)`,
      2,
      `صيفاً (أبريل–سبتمبر): ${summerAprToSepDeg}° · شتاءً (أكتوبر–مارس): ${winterOctToMarDeg}°`,
      sumTwoSeason,
      winterOctToMarDeg
    ),
    makeStrategy(
      'four_season',
      `تعديل فصلي رباعي (4 مرات/سنة)`,
      4,
      `شتاء ${winterDecFebDeg}° · ربيع ${springMarMayDeg}° · صيف ${summerJunAugDeg}° · خريف ${autumnSepNovDeg}°`,
      sumFourSeason,
      winterDecFebDeg
    ),
    makeStrategy(
      'monthly',
      'تعديل شهري ديناميكي (12 مرة/سنة)',
      12,
      `يتبع المسار الشمسي من ${Math.min(...monthlyOptimalDegs)}° في حزيران إلى ${Math.max(...monthlyOptimalDegs)}° في كانون الأول`,
      sumMonthly,
      Math.max(...monthlyOptimalDegs)
    ),
  ];

  const bestGainVsCustomBaselinePct = Number(
    (((sumMonthly - sumCustom) / Math.max(1, sumCustom)) * 100).toFixed(1)
  );
  const bestGainVsFixedAnnualPct = Number(
    (((sumMonthly - sumFixed) / Math.max(1, sumFixed)) * 100).toFixed(1)
  );

  const winterMaxTilt = Math.max(...monthlyOptimalDegs);
  const pitchAtFixed = calcRowPitchM(latDeg, optimalFixedAnnualTiltDeg);
  const pitchAtWinter = calcRowPitchM(latDeg, winterMaxTilt);
  const winterPitchWarningAr =
    pitchAtWinter > pitchAtFixed + 0.65
      ? `تنبيه هندسي للتظليل المتبادل (Inter-Row Shading): رفع الزاوية شتاءً إلى ${winterMaxTilt}° يزيد المسافة المطلوبة بين الصفوف من ${pitchAtFixed} م إلى ${pitchAtWinter} م لتجنب تظليل الصف الأمامي على الخلفي في 21 ديسمبر؛ لذا يُنصح بالتعديل الموسمي في الأنظمة ذات الصف الواحد أو الأرضية المفتوحة.`
      : null;

  const pvgisCalibratedAnnualTiltDeg = Math.max(
    26,
    Math.min(33, Math.round(Math.abs(latDeg) * 1.25 - 9.8))
  );

  const angleCurveTilts = Array.from({ length: 26 }, (_, i) => i * 2);
  if (!angleCurveTilts.includes(optimalFixedAnnualTiltDeg)) {
    angleCurveTilts.push(optimalFixedAnnualTiltDeg);
    angleCurveTilts.sort((a, b) => a - b);
  }

  const angleEfficiencyCurve: TiltAngleCurvePoint[] = angleCurveTilts.map((beta) => {
    let annualPoa = 0;
    for (let mIdx = 0; mIdx < 12; mIdx++) {
      const res = computeDailyPoaForMonth({
        latDeg,
        monthIdx: mIdx,
        dailyGhiKwhM2: monthlyGhi[mIdx],
        tiltDeg: beta,
        albedo,
      });
      annualPoa += res.poaKwhM2Day * MONTH_DEFS[mIdx].days;
    }
    return {
      tiltDeg: beta,
      annualPoaKwhM2: Math.round(annualPoa),
      annualSpecificYieldKwhPerKwp: Math.round(annualPoa * systemPr),
      relativeEfficiencyPct: Number(
        ((annualPoa / Math.max(1, sumFixed)) * 100).toFixed(1)
      ),
      gainVsFlat10Pct: Number(
        (((annualPoa - sumFlat10) / Math.max(1, sumFlat10)) * 100).toFixed(1)
      ),
      isOptimalAnnual: beta === optimalFixedAnnualTiltDeg,
    };
  });

  const customBaselineEfficiencyPct = Number(
    ((sumCustom / Math.max(1, sumFixed)) * 100).toFixed(1)
  );

  return {
    governorate,
    latitudeDeg: latDeg,
    albedo,
    systemPr,
    customBaselineTiltDeg,
    optimalFixedAnnualTiltDeg,
    pvgisCalibratedAnnualTiltDeg,
    customBaselineEfficiencyPct,
    twoSeasonTilts: {
      summerAprToSepDeg,
      winterOctToMarDeg,
    },
    fourSeasonTilts: {
      winterDecFebDeg,
      springMarMayDeg,
      summerJunAugDeg,
      autumnSepNovDeg,
    },
    monthlyPoints,
    strategies,
    angleEfficiencyCurve,
    bestGainVsCustomBaselinePct,
    bestGainVsFixedAnnualPct,
    annualSpecificYieldFlat10: Math.round(sumFlat10 * systemPr),
    annualSpecificYieldFixed: Math.round(sumFixed * systemPr),
    annualSpecificYieldMonthly: Math.round(sumMonthly * systemPr),
    annualSpecificYieldCustom: Math.round(sumCustom * systemPr),
    winterPitchWarningAr,
  };
}

export function getAllGovernoratesTiltComparison(
  systemPr = 0.79
): GovernorateTiltComparisonRow[] {
  return JORDAN_GOVERNORATES.map((gov) => {
    const analysis = analyzeGovernorateTiltAngles({
      governorateId: gov.id,
      systemPr,
      customBaselineTiltDeg: 10,
    });
    const monthlyStrat = analysis.strategies.find((s) => s.id === 'monthly')!;
    const fixedStrat = analysis.strategies.find((s) => s.id === 'fixed_annual')!;
    return {
      governorateId: gov.id,
      governorateNameAr: gov.nameAr,
      latitudeDeg: analysis.latitudeDeg,
      pvgisFixedTiltDeg: gov.optimalTiltDeg,
      computedFixedAnnualTiltDeg: analysis.optimalFixedAnnualTiltDeg,
      winterOptimalDeg: analysis.fourSeasonTilts.winterDecFebDeg,
      summerOptimalDeg: analysis.fourSeasonTilts.summerJunAugDeg,
      fixedAnnualYieldKwhPerKwp: fixedStrat.annualSpecificYieldKwhPerKwp,
      monthlyAdjustableYieldKwhPerKwp: monthlyStrat.annualSpecificYieldKwhPerKwp,
      gainMonthlyVsFlat10Pct: monthlyStrat.gainVsFlatPct,
      gainMonthlyVsFixedPct: monthlyStrat.gainVsFixedPct,
    };
  });
}
