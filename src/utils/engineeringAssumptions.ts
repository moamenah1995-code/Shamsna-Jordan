export type DustZonePresetId = 'urban_regular' | 'standard_jordan' | 'high_dust';

export interface DustZonePreset {
  id: DustZonePresetId;
  labelAr: string;
  lossPct: number;
  noteAr: string;
}

export const DUST_ZONE_PRESETS: DustZonePreset[] = [
  {
    id: 'urban_regular',
    labelAr: 'تنظيف دوري شهري (5%)',
    lossPct: 5.0,
    noteAr: 'مناطق سكنية/تجارية مع غسيل شهري منتظم للألواح',
  },
  {
    id: 'standard_jordan',
    labelAr: 'المعدل القياسي بالأردن (6.5%)',
    lossPct: 6.5,
    noteAr: 'تنظيف فصلي (كل 3–4 أشهر) ومناخ غبار متوسط',
  },
  {
    id: 'high_dust',
    labelAr: 'مناطق صحراوية/غبار كثيف (9–10%)',
    lossPct: 9.0,
    noteAr: 'قرب الطرق السريعة أو البادية والمناطق الصناعية مع تنظيف متباعد',
  },
];

export interface AzimuthPresetOption {
  deg: number;
  labelAr: string;
  shortAr: string;
}

export const JORDAN_AZIMUTH_PRESETS: AzimuthPresetOption[] = [
  { deg: 180, labelAr: 'الجنوب الحقيقي (180° — الأمثل)', shortAr: 'جنوب 180°' },
  { deg: 135, labelAr: 'جنوب شرق (135°)', shortAr: 'ج.شرق 135°' },
  { deg: 225, labelAr: 'جنوب غرب (225°)', shortAr: 'ج.غرب 225°' },
  { deg: 90, labelAr: 'شرق (90°)', shortAr: 'شرق 90°' },
  { deg: 270, labelAr: 'غرب (270°)', shortAr: 'غرب 270°' },
];

export interface EngineeringAssumptionsInput {
  latitudeDeg: number;
  optimalTiltDeg: number;
  avgAnnualAmbientTempC: number;
  avgDaytimeCellTempC: number;
  summerMaxAmbientTempC: number;
  roofOrientationMode?: 'south' | 'east_west' | 'flat';
  tiltDeg?: number;
  azimuthDeg?: number;
  panelTempCoeffPmaxPctPerC?: number; // default -0.40%/°C
  cellSummerMaxTempC?: number; // default 65°C
  cableLossPct?: number; // 2-3%, default 2.5%
  inverterLossPct?: number; // 3-5%, default 3.5%
  dustLossPct?: number; // 5-10%, default 6.0%
  mismatchLossPct?: number; // 2-3%, default 2.5%
  shadingLossPct?: number; // 0-40%, default 0%
}

export interface EngineeringAssumptionsResult {
  // 1. Tilt Angle (Latitude ± 10°)
  latitudeDeg: number;
  optimalAnnualTiltDeg: number;
  optimalRangeMinDeg: number;
  optimalRangeMaxDeg: number;
  winterOptimalTiltDeg: number;
  summerOptimalTiltDeg: number;
  activeTiltDeg: number;
  tiltDeviationDeg: number;
  isTiltWithinOptimalBand: boolean;
  tiltLossPct: number;

  // 2. Azimuth (True South 180°)
  optimalAzimuthDeg: 180;
  activeAzimuthDeg: number;
  azimuthDeviationDeg: number;
  azimuthDirectionAr: string;
  azimuthLossPct: number;
  orientationFactor: number;
  orientationEfficiencyPct: number;
  orientationLossPct: number;

  // 3. Temperature Coefficient (-0.4%/°C above 25°C)
  panelTempCoeffPmaxPctPerC: number;
  avgAnnualAmbientTempC: number;
  avgDaytimeCellTempC: number;
  summerMaxAmbientTempC: number;
  cellSummerMaxTempC: number;
  annualThermalLossPct: number;
  summerPeakThermalLossPct: number;

  // 4. System Losses
  cableLossPct: number; // 2 - 3%
  inverterLossPct: number; // 3 - 5%
  inverterEfficiencyPct: number; // 95 - 97%
  dustLossPct: number; // 5 - 10%
  mismatchLossPct: number; // 2 - 3%
  shadingLossPct: number; // 0 - 40%

  // 5. Combined Performance Ratio (PR = 0.75 - 0.80 nominal clean unshaded)
  cleanNominalPr: number;
  cleanNominalPrPct: number;
  effectivePr: number;
  effectivePrPct: number;
}

export function describeAzimuthDirectionAr(azimuthDeg: number): string {
  const norm = ((azimuthDeg % 360) + 360) % 360;
  if (Math.abs(norm - 180) <= 7) return 'الجنوب الحقيقي (180° — مثالي)';
  if (norm > 155 && norm < 180) return 'جنوب مائل للشرق';
  if (norm > 180 && norm < 205) return 'جنوب مائل للغرب';
  if (norm >= 112 && norm <= 155) return 'جنوب شرق';
  if (norm >= 205 && norm <= 248) return 'جنوب غرب';
  if (norm > 67 && norm < 112) return 'الشرق';
  if (norm > 248 && norm < 292) return 'الغرب';
  if (norm <= 67 || norm >= 292) return 'الشمال (غير مُوصى به)';
  return 'جنوب';
}

export function calculatePlaneOfArrayOrientation(params: {
  azimuthDeg: number;
  tiltDeg: number;
  optimalTiltDeg: number;
  roofOrientationMode?: 'south' | 'east_west' | 'flat';
}): {
  orientationFactor: number;
  tiltLossPct: number;
  azimuthLossPct: number;
  orientationLossPct: number;
} {
  const { azimuthDeg, tiltDeg, optimalTiltDeg, roofOrientationMode } = params;

  const azDiff = Math.abs((((azimuthDeg - 180) + 540) % 360) - 180);
  const clampedTilt = Math.max(0, Math.min(65, tiltDeg));
  const tiltDiff = clampedTilt - optimalTiltDeg;

  // Quadratic POA tilt loss calibrated to PVGIS 5.3 Jordan (~30-32°N)
  const tiltPenalty = Math.min(0.22, 0.000115 * tiltDiff * tiltDiff);

  // Dual-pitched East/West symmetrical mounting at ~10-15° yields ~95% combined (-5%)
  if (roofOrientationMode === 'east_west' && Math.abs(azDiff - 90) <= 5 && clampedTilt <= 20) {
    return {
      orientationFactor: 0.95,
      tiltLossPct: 1.5,
      azimuthLossPct: 3.5,
      orientationLossPct: 5.0,
    };
  }

  // Azimuth effect diminishes toward 0 as tilt approaches 0° (horizontal)
  const tiltScale =
    clampedTilt <= 1
      ? 0.02
      : Math.min(
          1.35,
          0.25 +
            0.75 *
              (Math.sin((clampedTilt * Math.PI) / 180) /
                Math.max(0.2, Math.sin((optimalTiltDeg * Math.PI) / 180)))
        );

  const azimuthPenalty = Math.min(0.45, Math.pow(azDiff / 180, 1.55) * 0.42 * tiltScale);
  const orientationFactor = Math.max(0.55, Math.min(1.0, 1 - tiltPenalty - azimuthPenalty));

  const tiltLossPct = Number((tiltPenalty * 100).toFixed(1));
  const azimuthLossPct = Number((azimuthPenalty * 100).toFixed(1));
  const orientationLossPct = Number(((1 - orientationFactor) * 100).toFixed(1));

  return {
    orientationFactor: Number(orientationFactor.toFixed(4)),
    tiltLossPct,
    azimuthLossPct,
    orientationLossPct,
  };
}

export function computeEngineeringAssumptions(
  input: EngineeringAssumptionsInput
): EngineeringAssumptionsResult {
  const lat = Number(input.latitudeDeg.toFixed(2));
  const optimalAnnualTiltDeg = input.optimalTiltDeg;
  const optimalRangeMinDeg = Math.max(15, Math.round(lat - 7));
  const optimalRangeMaxDeg = Math.min(42, Math.round(lat + 3));
  const winterOptimalTiltDeg = Math.min(48, Math.round(lat + 10));
  const summerOptimalTiltDeg = Math.max(12, Math.round(lat - 10));

  const mode = input.roofOrientationMode ?? 'south';
  const activeAzimuthDeg =
    typeof input.azimuthDeg === 'number' && Number.isFinite(input.azimuthDeg)
      ? Math.max(0, Math.min(360, Math.round(input.azimuthDeg)))
      : mode === 'east_west'
        ? 90
        : 180;

  const activeTiltDeg =
    typeof input.tiltDeg === 'number' && Number.isFinite(input.tiltDeg)
      ? Math.max(0, Math.min(60, Math.round(input.tiltDeg)))
      : mode === 'flat'
        ? 10
        : mode === 'east_west'
          ? 15
          : optimalAnnualTiltDeg;

  const poa = calculatePlaneOfArrayOrientation({
    azimuthDeg: activeAzimuthDeg,
    tiltDeg: activeTiltDeg,
    optimalTiltDeg: optimalAnnualTiltDeg,
    roofOrientationMode: mode,
  });

  // Temperature coefficient (-0.40%/°C standard above 25°C)
  const rawCoeff = input.panelTempCoeffPmaxPctPerC ?? -0.4;
  const panelTempCoeffPmaxPctPerC = Number((-Math.min(0.6, Math.max(0.2, Math.abs(rawCoeff)))).toFixed(2));
  const avgDaytimeCellTempC = Math.max(25, Math.round(input.avgDaytimeCellTempC));
  const cellSummerMaxTempC = Math.max(
    45,
    Math.round(input.cellSummerMaxTempC ?? Math.max(62, input.summerMaxAmbientTempC + 25))
  );

  const annualThermalLossPct = Number(
    (Math.abs(panelTempCoeffPmaxPctPerC) * Math.max(0, avgDaytimeCellTempC - 25)).toFixed(1)
  );
  const summerPeakThermalLossPct = Number(
    (Math.abs(panelTempCoeffPmaxPctPerC) * Math.max(0, cellSummerMaxTempC - 25)).toFixed(1)
  );

  // Explicit system losses in standard engineering ranges
  const cableLossPct = Number(
    Math.max(1.5, Math.min(4.0, input.cableLossPct ?? 2.5)).toFixed(1)
  );
  const inverterLossPct = Number(
    Math.max(2.0, Math.min(6.0, input.inverterLossPct ?? 3.5)).toFixed(1)
  );
  const dustLossPct = Number(
    Math.max(2.0, Math.min(12.0, input.dustLossPct ?? 6.0)).toFixed(1)
  );
  const mismatchLossPct = Number(
    Math.max(1.5, Math.min(4.0, input.mismatchLossPct ?? 2.5)).toFixed(1)
  );
  const shadingLossPct = Number(
    Math.max(0, Math.min(40, input.shadingLossPct ?? 0)).toFixed(1)
  );

  // Multiplicative IEC 61724 Performance Ratio:
  // Clean Nominal PR = η_temp × η_cable × η_inverter × η_dust × η_mismatch
  const cleanNominalPrRaw =
    (1 - annualThermalLossPct / 100) *
    (1 - cableLossPct / 100) *
    (1 - inverterLossPct / 100) *
    (1 - dustLossPct / 100) *
    (1 - mismatchLossPct / 100);
  const cleanNominalPr = Number(Math.max(0.65, Math.min(0.86, cleanNominalPrRaw)).toFixed(3));

  const effectivePrRaw =
    cleanNominalPr * poa.orientationFactor * (1 - shadingLossPct / 100);
  const effectivePr = Number(Math.max(0.4, Math.min(0.85, effectivePrRaw)).toFixed(3));

  const azDiff = Math.abs((((activeAzimuthDeg - 180) + 540) % 360) - 180);

  return {
    latitudeDeg: lat,
    optimalAnnualTiltDeg,
    optimalRangeMinDeg,
    optimalRangeMaxDeg,
    winterOptimalTiltDeg,
    summerOptimalTiltDeg,
    activeTiltDeg,
    tiltDeviationDeg: activeTiltDeg - optimalAnnualTiltDeg,
    isTiltWithinOptimalBand:
      activeTiltDeg >= Math.round(lat - 10) && activeTiltDeg <= Math.round(lat + 10),
    tiltLossPct: poa.tiltLossPct,

    optimalAzimuthDeg: 180,
    activeAzimuthDeg,
    azimuthDeviationDeg: Math.round(azDiff),
    azimuthDirectionAr: describeAzimuthDirectionAr(activeAzimuthDeg),
    azimuthLossPct: poa.azimuthLossPct,
    orientationFactor: poa.orientationFactor,
    orientationEfficiencyPct: Math.round(poa.orientationFactor * 100),
    orientationLossPct: poa.orientationLossPct,

    panelTempCoeffPmaxPctPerC,
    avgAnnualAmbientTempC: input.avgAnnualAmbientTempC,
    avgDaytimeCellTempC,
    summerMaxAmbientTempC: input.summerMaxAmbientTempC,
    cellSummerMaxTempC,
    annualThermalLossPct,
    summerPeakThermalLossPct,

    cableLossPct,
    inverterLossPct,
    inverterEfficiencyPct: Number((100 - inverterLossPct).toFixed(1)),
    dustLossPct,
    mismatchLossPct,
    shadingLossPct,

    cleanNominalPr,
    cleanNominalPrPct: Math.round(cleanNominalPr * 100),
    effectivePr,
    effectivePrPct: Math.round(effectivePr * 100),
  };
}
