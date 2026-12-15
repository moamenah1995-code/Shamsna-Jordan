/**
 * IEC 60364-5-52 & IEC 62548 Solar PV Cable Sizing Engine
 * Supports DC PV Arrays (XLPO H1Z2Z2-K / EN 50618) and AC Output Runs (1-Phase 230V / 3-Phase 400V)
 * Calibrated for Jordanian ambient operating conditions (30°C - 50°C).
 */

export type CableSystemType = 'dc' | 'ac_1ph' | 'ac_3ph';
export type CableInstallationMethod = 'conduit' | 'tray' | 'direct';

export interface CableSizingInput {
  systemType: CableSystemType;
  loadCurrentA: number;
  oneWayLengthM: number;
  systemVoltageV: number;
  ambientTempC: number;
  installationMethod: CableInstallationMethod;
  maxAllowedVDropPct: number;
}

export interface CableSectionSpec {
  sizeMm2: number;
  baseAmpacityDcXlpoA: number;
  baseAmpacityAcPvcA: number;
  resistanceOhmPerKm: number; // Cu @ operating temp
}

export interface CableCandidateEvaluation {
  sizeMm2: number;
  baseAmpacityA: number;
  deratedAmpacityA: number;
  voltageDropV: number;
  voltageDropPct: number;
  powerLossW: number;
  ampacityOk: boolean;
  vDropOk: boolean;
  overallOk: boolean;
}

export interface CableSizingResult {
  input: CableSizingInput;
  requiredContinuousCurrentA: number; // I * 1.25 per IEC 62548 / NEC 690
  recommendedBreakerA: number;
  tempDeratingFactor: number;
  methodDeratingFactor: number;
  combinedDeratingFactor: number;
  recommendedSizeMm2: number;
  recommendedCandidate: CableCandidateEvaluation;
  candidates: CableCandidateEvaluation[];
  cableStandardSpecAr: string;
  engineeringNoteAr: string;
  meetsIecLimit: boolean;
}

// Standard IEC copper cross-sections with DC XLPO (90-120°C rated) vs AC PVC (70°C) ampacity & resistance at ~70°C
export const STANDARD_CABLE_TABLE: CableSectionSpec[] = [
  { sizeMm2: 1.5, baseAmpacityDcXlpoA: 30, baseAmpacityAcPvcA: 19.5, resistanceOhmPerKm: 14.5 },
  { sizeMm2: 2.5, baseAmpacityDcXlpoA: 41, baseAmpacityAcPvcA: 27, resistanceOhmPerKm: 8.87 },
  { sizeMm2: 4, baseAmpacityDcXlpoA: 55, baseAmpacityAcPvcA: 36, resistanceOhmPerKm: 5.52 },
  { sizeMm2: 6, baseAmpacityDcXlpoA: 70, baseAmpacityAcPvcA: 46, resistanceOhmPerKm: 3.69 },
  { sizeMm2: 10, baseAmpacityDcXlpoA: 98, baseAmpacityAcPvcA: 63, resistanceOhmPerKm: 2.19 },
  { sizeMm2: 16, baseAmpacityDcXlpoA: 132, baseAmpacityAcPvcA: 85, resistanceOhmPerKm: 1.38 },
  { sizeMm2: 25, baseAmpacityDcXlpoA: 176, baseAmpacityAcPvcA: 112, resistanceOhmPerKm: 0.87 },
  { sizeMm2: 35, baseAmpacityDcXlpoA: 218, baseAmpacityAcPvcA: 138, resistanceOhmPerKm: 0.63 },
  { sizeMm2: 50, baseAmpacityDcXlpoA: 276, baseAmpacityAcPvcA: 168, resistanceOhmPerKm: 0.46 },
  { sizeMm2: 70, baseAmpacityDcXlpoA: 347, baseAmpacityAcPvcA: 213, resistanceOhmPerKm: 0.32 },
  { sizeMm2: 95, baseAmpacityDcXlpoA: 416, baseAmpacityAcPvcA: 258, resistanceOhmPerKm: 0.23 },
];

const STANDARD_BREAKER_SIZES_A = [16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 320, 400];

export function resolveTempDeratingFactor(
  ambientTempC: number,
  systemType: CableSystemType
): number {
  const t = Math.max(20, Math.min(60, Number.isFinite(ambientTempC) ? ambientTempC : 35));
  // XLPO H1Z2Z2-K (90°C continuous / 120°C max) retains higher thermal headroom than PVC (70°C)
  if (systemType === 'dc') {
    if (t <= 25) return 1.0;
    if (t <= 30) return 0.96;
    if (t <= 35) return 0.91;
    if (t <= 40) return 0.87;
    if (t <= 45) return 0.82;
    return 0.76;
  }
  if (t <= 25) return 1.0;
  if (t <= 30) return 0.94;
  if (t <= 35) return 0.87;
  if (t <= 40) return 0.79;
  if (t <= 45) return 0.71;
  return 0.61;
}

export function resolveMethodDeratingFactor(method: CableInstallationMethod): number {
  if (method === 'conduit') return 0.8;
  if (method === 'tray') return 0.9;
  return 1.0;
}

function selectStandardBreakerA(minRatingA: number): number {
  for (const s of STANDARD_BREAKER_SIZES_A) {
    if (s >= minRatingA) return s;
  }
  return Math.ceil(minRatingA / 50) * 50;
}

export function calculateIecCableSizing(rawInput: CableSizingInput): CableSizingResult {
  const safeCurrentA = Math.max(1, Math.min(500, Number.isFinite(rawInput.loadCurrentA) ? rawInput.loadCurrentA : 15));
  const safeLengthM = Math.max(1, Math.min(500, Number.isFinite(rawInput.oneWayLengthM) ? rawInput.oneWayLengthM : 20));
  const defaultVoltage =
    rawInput.systemType === 'dc' ? 600 : rawInput.systemType === 'ac_3ph' ? 400 : 230;
  const safeVoltageV = Math.max(12, Math.min(1500, Number.isFinite(rawInput.systemVoltageV) ? rawInput.systemVoltageV : defaultVoltage));
  const safeMaxVDropPct = Math.max(0.5, Math.min(5, Number.isFinite(rawInput.maxAllowedVDropPct) ? rawInput.maxAllowedVDropPct : 1.5));

  const input: CableSizingInput = {
    systemType: rawInput.systemType,
    loadCurrentA: safeCurrentA,
    oneWayLengthM: safeLengthM,
    systemVoltageV: safeVoltageV,
    ambientTempC: Number.isFinite(rawInput.ambientTempC) ? rawInput.ambientTempC : 40,
    installationMethod: rawInput.installationMethod,
    maxAllowedVDropPct: safeMaxVDropPct,
  };

  const requiredContinuousCurrentA = Number((safeCurrentA * 1.25).toFixed(2));
  const recommendedBreakerA = selectStandardBreakerA(requiredContinuousCurrentA);
  const tempDeratingFactor = resolveTempDeratingFactor(input.ambientTempC, input.systemType);
  const methodDeratingFactor = resolveMethodDeratingFactor(input.installationMethod);
  const combinedDeratingFactor = Number((tempDeratingFactor * methodDeratingFactor).toFixed(3));

  const phaseMultiplier = input.systemType === 'ac_3ph' ? Math.sqrt(3) : 2;
  const powerLossMultiplier = input.systemType === 'ac_3ph' ? 3 : 2;

  // Enforce >= 4mm² for solar PV DC per EN 50618 / Jordanian utility best practice
  const minSectionFloorMm2 = input.systemType === 'dc' ? 4 : 2.5;

  const candidates: CableCandidateEvaluation[] = STANDARD_CABLE_TABLE.filter(
    (s) => s.sizeMm2 >= minSectionFloorMm2
  ).map((spec) => {
    const baseAmpacityA =
      input.systemType === 'dc' ? spec.baseAmpacityDcXlpoA : spec.baseAmpacityAcPvcA;
    const deratedAmpacityA = Number((baseAmpacityA * combinedDeratingFactor).toFixed(1));
    const voltageDropV = Number(
      (phaseMultiplier * safeCurrentA * safeLengthM * (spec.resistanceOhmPerKm / 1000)).toFixed(2)
    );
    const voltageDropPct = Number(((voltageDropV / safeVoltageV) * 100).toFixed(2));
    const powerLossW = Number(
      (powerLossMultiplier * Math.pow(safeCurrentA, 2) * (spec.resistanceOhmPerKm / 1000) * safeLengthM).toFixed(1)
    );

    const ampacityOk = deratedAmpacityA >= requiredContinuousCurrentA;
    const vDropOk = voltageDropPct <= safeMaxVDropPct;

    return {
      sizeMm2: spec.sizeMm2,
      baseAmpacityA,
      deratedAmpacityA,
      voltageDropV,
      voltageDropPct,
      powerLossW,
      ampacityOk,
      vDropOk,
      overallOk: ampacityOk && vDropOk,
    };
  });

  const bestFit =
    candidates.find((c) => c.overallOk) ?? candidates[candidates.length - 1];

  const cableStandardSpecAr =
    input.systemType === 'dc'
      ? `كابل شمسي نحاس مقصدر مرن XLPO (H1Z2Z2-K / EN 50618) مقاوم للأشعة UV · 1500V DC · مقطع ${bestFit.sizeMm2} ملم²`
      : `كابل نحاس معزول XLPE/PVC (${input.systemType === 'ac_3ph' ? '4 أو 5 خطوط 400V' : '3 خطوط 230V'}) · مقطع ${bestFit.sizeMm2} ملم²`;

  const engineeringNoteAr =
    input.systemType === 'dc'
      ? `استخدم حصراً كابل H1Z2Z2-K (XLPO) مزدوج العزل بموصلات MC4 أصلية داخل مواسير مقاومة لـ UV منفصلة عن مسار AC (مع توصية 6 ملم² للمسافات الميدانية في الأردن لتقليل الفقد الحراري).`
      : input.systemType === 'ac_3ph'
        ? `الربط ثلاثي الطور يخفض هبوط الجهد بنسبة 13.4% مقارنة بأحادي الطور؛ تأكد من توافق القاطع (${recommendedBreakerA}A المنحنى C) وقاطع التسرب RCD Type A/B.`
        : `تأكد من عدم تجاوز هبوط الجهد ${safeMaxVDropPct}% على مسافة ${safeLengthM} متر للحفاظ على كفاءة العاكس واستقرار التغذية.`;

  return {
    input,
    requiredContinuousCurrentA,
    recommendedBreakerA,
    tempDeratingFactor,
    methodDeratingFactor,
    combinedDeratingFactor,
    recommendedSizeMm2: bestFit.sizeMm2,
    recommendedCandidate: bestFit,
    candidates,
    cableStandardSpecAr,
    engineeringNoteAr,
    meetsIecLimit: bestFit.overallOk,
  };
}
