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
    labelAr: 'تنظيف دوري شهري (4.5%)',
    lossPct: 4.5,
    noteAr: 'مناطق سكنية/تجارية أو جبلية شمال الأردن مع غسيل منتظم',
  },
  {
    id: 'standard_jordan',
    labelAr: 'المعدل القياسي بالأردن (6.0%)',
    lossPct: 6.0,
    noteAr: 'تنظيف فصلي (كل 3–4 أشهر) ومناخ غبار متوسط',
  },
  {
    id: 'high_dust',
    labelAr: 'مناطق صحراوية/غبار كثيف (8.5%)',
    lossPct: 8.5,
    noteAr: 'قرب البادية والطرق السريعة والمناطق الصناعية مع غبار مرتفع',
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

export type PanelTechnologyId = 'ntopcon' | 'mono_perc' | 'thin_film';

export interface PanelTechnologyPreset {
  id: PanelTechnologyId;
  labelAr: string;
  shortAr: string;
  defaultTempCoeffPctPerC: number;
  defaultNoctC: number;
  efficiencyPct: number;
  degradationPctPerYear: number;
  noteAr: string;
}

export const PANEL_TECHNOLOGY_PRESETS: PanelTechnologyPreset[] = [
  {
    id: 'ntopcon',
    labelAr: 'N-Type TOPCon (أداء حراري متفوق)',
    shortAr: 'N-Type TOPCon',
    defaultTempCoeffPctPerC: -0.30,
    defaultNoctC: 44,
    efficiencyPct: 22.3,
    degradationPctPerYear: 0.4,
    noteAr: 'معامل حرارة منخفض (-0.29 إلى -0.32%/°C) وتدهور سنوي بطيء 0.4%',
  },
  {
    id: 'mono_perc',
    labelAr: 'Mono-PERC (قياسي شائع)',
    shortAr: 'Mono-PERC',
    defaultTempCoeffPctPerC: -0.36,
    defaultNoctC: 45,
    efficiencyPct: 21.2,
    degradationPctPerYear: 0.55,
    noteAr: 'معامل حرارة (-0.35 إلى -0.40%/°C) وموثوقية عالية في السوق',
  },
  {
    id: 'thin_film',
    labelAr: 'Thin-Film (الأفضل للمناخ شديد الحرارة)',
    shortAr: 'Thin-Film',
    defaultTempCoeffPctPerC: -0.20,
    defaultNoctC: 46,
    efficiencyPct: 19.5,
    degradationPctPerYear: 0.5,
    noteAr: 'أقل تأثراً بارتفاع الحرارة (-0.20%/°C) — مناسب للعقبة والصحراء',
  },
];

export function getPanelTechnologyPreset(
  techId?: PanelTechnologyId
): PanelTechnologyPreset {
  return (
    PANEL_TECHNOLOGY_PRESETS.find((t) => t.id === techId) ??
    PANEL_TECHNOLOGY_PRESETS[0]
  );
}

/**
 * Physics-based NOCT operating cell temperature:
 * T_cell = T_ambient + (NOCT - 20) * (Irradiance / 800)
 */
export function computeNoctCellTempC(
  ambientTempC: number,
  noctC: number,
  irradianceWm2 = 1000
): number {
  const safeAmb = Number.isFinite(ambientTempC) ? ambientTempC : 25;
  const safeNoct = Math.max(38, Math.min(52, Number.isFinite(noctC) ? noctC : 45));
  const safeIrr = Math.max(100, Math.min(1200, Number.isFinite(irradianceWm2) ? irradianceWm2 : 1000));
  return Number((safeAmb + (safeNoct - 20) * (safeIrr / 800)).toFixed(1));
}

export interface EngineeringAssumptionsInput {
  latitudeDeg: number;
  optimalTiltDeg: number;
  avgAnnualAmbientTempC: number;
  avgDaytimeCellTempC: number;
  summerMaxAmbientTempC: number;
  julyAmbientTempC?: number; // Monthly PVGIS July ambient mean (°C)
  panelTechnology?: PanelTechnologyId;
  panelNoctC?: number; // Datasheet NOCT (typically 44–48°C)
  panelEfficiencyPct?: number;
  roofOrientationMode?: 'south' | 'east_west' | 'flat';
  mountingType?: 'rooftop' | 'elevated' | 'ground';
  roofStructureType?: 'concrete' | 'sandwich_panel' | 'tile' | 'ground';
  tiltDeg?: number;
  azimuthDeg?: number;
  panelTempCoeffPmaxPctPerC?: number; // default -0.36%/°C (Jordan modern mono/TOPCon baseline)
  cellSummerMaxTempC?: number; // default NOCT-computed from summerMaxAmbientTempC
  cableLossPct?: number; // Wiring loss (DC + AC), default calculated dynamically
  inverterLossPct?: number; // 100 - Euro efficiency, default 2.5%
  dustLossPct?: number; // Governorate-calibrated soiling loss, default 5.8%
  mismatchLossPct?: number; // Array mismatch + LID, default 2.0% (0.5% with micro-inverters/optimizers)
  shadingLossPct?: number; // Site shading, default 0%
  availabilityLossPct?: number; // Grid outage & scheduled maintenance, default 1.2%
}

export interface PrLossBreakdownItem {
  id:
    | 'temperature'
    | 'soiling'
    | 'mismatch'
    | 'wiring'
    | 'inverter'
    | 'shading'
    | 'availability';
  labelAr: string;
  lossPct: number;
  engineeringBasisAr: string;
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

  // 2. Azimuth (True South 180°) & POA Geometric Factor
  optimalAzimuthDeg: 180;
  activeAzimuthDeg: number;
  azimuthDeviationDeg: number;
  azimuthDirectionAr: string;
  azimuthLossPct: number;
  orientationFactor: number;
  orientationEfficiencyPct: number;
  orientationLossPct: number;

  // 3. Temperature Coefficient, Datasheet NOCT & Mounting Ventilation Thermal Model
  panelTechnology: PanelTechnologyId;
  panelTechnologyLabelAr: string;
  panelNoctC: number;
  panelEfficiencyPct: number;
  panelTempCoeffPmaxPctPerC: number;
  avgAnnualAmbientTempC: number;
  avgDaytimeCellTempC: number;
  mountingCellDeltaC: number;
  summerMaxAmbientTempC: number;
  cellSummerMaxTempC: number;
  julyAmbientTempC: number;
  julyCellTempC: number;
  julyThermalLossPct: number;
  annualThermalLossPct: number;
  summerPeakThermalLossPct: number;

  // 4. Explicit 7-Component IEC 61724 System Losses
  cableLossPct: number; // Wiring losses (%)
  inverterLossPct: number; // Inverter conversion losses (%)
  inverterEfficiencyPct: number; // 100 - inverterLossPct (%)
  dustLossPct: number; // Soiling losses (%)
  mismatchLossPct: number; // Mismatch + LID losses (%)
  shadingLossPct: number; // Shading losses (%)
  availabilityLossPct: number; // Grid downtime & availability losses (%)
  cleanTotalLossesPct: number; // Sum of 6 non-shading losses (%)
  totalSystemLossesPct: number; // Sum of all 7 losses (%)
  prLossBreakdown: PrLossBreakdownItem[];

  // 5. Dynamic Performance Ratio (PR = 1 - مجموع الخسائر)
  cleanNominalPr: number; // Unshaded PR = 1 - cleanTotalLossesPct / 100
  cleanNominalPrPct: number;
  nonThermalSystemFactor: number;
  pureSystemPr: number; // Dynamic PR = 1 - totalSystemLossesPct / 100
  pureSystemPrPct: number;
  effectivePr: number; // Combined geometric orientation × pureSystemPr (vs optimal South POA)
  effectivePrPct: number;
}

function finiteOr(val: number | undefined | null, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

export function describeAzimuthDirectionAr(azimuthDeg: number): string {
  const safeAz = finiteOr(azimuthDeg, 180);
  const norm = ((safeAz % 360) + 360) % 360;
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
  const azimuthDeg = finiteOr(params.azimuthDeg, 180);
  const tiltDeg = finiteOr(params.tiltDeg, 30);
  const optimalTiltDeg = Math.max(5, Math.min(55, finiteOr(params.optimalTiltDeg, 30)));
  const roofOrientationMode = params.roofOrientationMode;

  const azDiff = Math.abs((((azimuthDeg - 180) + 540) % 360) - 180);
  const clampedTilt = Math.max(0, Math.min(65, tiltDeg));
  const tiltDiff = clampedTilt - optimalTiltDeg;

  // Quadratic POA tilt loss calibrated to PVGIS 5.3 Jordan (~29.5-32.5°N)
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
  const lat = Number(Math.max(25, Math.min(35, finiteOr(input.latitudeDeg, 31.95))).toFixed(2));
  const optimalAnnualTiltDeg = Math.max(15, Math.min(45, Math.round(finiteOr(input.optimalTiltDeg, 30))));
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

  // Mounting ventilation effect on PV cell operating temperature (Sandia / Faiman thermal model)
  // Open-rack elevated/ground mounts gain ~3.5°C convective cooling; close-mounted sandwich panel runs ~4°C hotter
  const mountingCellDeltaC =
    input.roofStructureType === 'sandwich_panel'
      ? 4.0
      : input.mountingType === 'elevated' ||
          input.mountingType === 'ground' ||
          input.roofStructureType === 'ground'
        ? -3.5
        : 0;

  // Panel technology & datasheet NOCT thermal model
  const inferredTech: PanelTechnologyId =
    input.panelTechnology ??
    (typeof input.panelTempCoeffPmaxPctPerC === 'number' && Math.abs(input.panelTempCoeffPmaxPctPerC) <= 0.24
      ? 'thin_film'
      : typeof input.panelTempCoeffPmaxPctPerC === 'number' && Math.abs(input.panelTempCoeffPmaxPctPerC) >= 0.34
        ? 'mono_perc'
        : 'ntopcon');
  const techPreset = getPanelTechnologyPreset(inferredTech);
  const panelNoctC = Number(
    Math.max(40, Math.min(50, finiteOr(input.panelNoctC, techPreset.defaultNoctC))).toFixed(1)
  );
  const panelEfficiencyPct = Number(
    Math.max(16, Math.min(25, finiteOr(input.panelEfficiencyPct, techPreset.efficiencyPct))).toFixed(1)
  );
  const noctDeltaC = typeof input.panelNoctC === 'number' ? panelNoctC - 45 : 0;

  // Temperature coefficient (-0.36%/°C calibrated Jordan crystalline baseline, -0.30%/°C N-Type TOPCon, -0.20%/°C Thin-Film)
  const rawCoeff = finiteOr(input.panelTempCoeffPmaxPctPerC, -0.36);
  const absCoeff = Math.abs(rawCoeff) <= 0.02 ? Math.abs(rawCoeff) * 100 : Math.abs(rawCoeff);
  const panelTempCoeffPmaxPctPerC = Number((-Math.min(0.6, Math.max(0.15, absCoeff))).toFixed(2));

  const avgAnnualAmbientTempC = Number(finiteOr(input.avgAnnualAmbientTempC, 18.5).toFixed(1));
  const summerMaxAmbientTempC = Number(finiteOr(input.summerMaxAmbientTempC, 39).toFixed(1));
  const julyAmbientTempC = Number(
    finiteOr(input.julyAmbientTempC, Math.max(24, summerMaxAmbientTempC - 6)).toFixed(1)
  );
  const baseDaytimeCell = finiteOr(input.avgDaytimeCellTempC, 45);
  const avgDaytimeCellTempC = Math.max(25, Math.round(baseDaytimeCell + mountingCellDeltaC + noctDeltaC * 0.6));
  const julyCellTempC = Number(
    Math.max(35, computeNoctCellTempC(julyAmbientTempC, panelNoctC, 1000) + mountingCellDeltaC).toFixed(1)
  );
  const baseSummerCell = finiteOr(
    input.cellSummerMaxTempC,
    computeNoctCellTempC(summerMaxAmbientTempC, panelNoctC, 1000)
  );
  const cellSummerMaxTempC = Math.max(45, Math.round(baseSummerCell + mountingCellDeltaC));

  const annualThermalLossPct = Number(
    (Math.abs(panelTempCoeffPmaxPctPerC) * Math.max(0, avgDaytimeCellTempC - 25)).toFixed(1)
  );
  const julyThermalLossPct = Number(
    (Math.abs(panelTempCoeffPmaxPctPerC) * Math.max(0, julyCellTempC - 25)).toFixed(1)
  );
  const summerPeakThermalLossPct = Number(
    (Math.abs(panelTempCoeffPmaxPctPerC) * Math.max(0, cellSummerMaxTempC - 25)).toFixed(1)
  );

  // Explicit 7-factor IEC 61724 system losses (all configurable & bounded)
  const cableLossPct = Number(
    Math.max(0.5, Math.min(6.0, finiteOr(input.cableLossPct, 2.0))).toFixed(1)
  );
  const inverterLossPct = Number(
    Math.max(1.0, Math.min(8.0, finiteOr(input.inverterLossPct, 2.5))).toFixed(1)
  );
  const dustLossPct = Number(
    Math.max(1.5, Math.min(15.0, finiteOr(input.dustLossPct, 5.8))).toFixed(1)
  );
  const mismatchLossPct = Number(
    Math.max(0.5, Math.min(5.0, finiteOr(input.mismatchLossPct, 2.0))).toFixed(1)
  );
  const shadingLossPct = Number(
    Math.max(0, Math.min(45.0, finiteOr(input.shadingLossPct, 0))).toFixed(1)
  );
  const availabilityLossPct = Number(
    Math.max(0.2, Math.min(5.0, finiteOr(input.availabilityLossPct, 1.2))).toFixed(1)
  );

  const prLossBreakdown: PrLossBreakdownItem[] = [
    {
      id: 'temperature',
      labelAr: 'خسائر الحرارة (Temperature Losses)',
      lossPct: annualThermalLossPct,
      engineeringBasisAr: `حرارة الخلية النهارية ${avgDaytimeCellTempC}°C (NOCT ${panelNoctC}°C · تموز ${julyCellTempC}°C) × معامل ${panelTempCoeffPmaxPctPerC}%/°C`,
    },
    {
      id: 'soiling',
      labelAr: 'خسائر الغبار والأتربة (Soiling Losses)',
      lossPct: dustLossPct,
      engineeringBasisAr: 'تراكم الغبار والأمطار ومعامل التنظيف الدوري للمحافظة',
    },
    {
      id: 'mismatch',
      labelAr: 'خسائر عدم التطابق والتدهور المبكر (Mismatch & LID)',
      lossPct: mismatchLossPct,
      engineeringBasisAr:
        mismatchLossPct <= 0.8
          ? 'عاكسات مصغرة / محسنات قدرة (Micro-Inverters / Optimizers)'
          : 'تفاوت خصائص I-V بين السلاسل والتدهور الضوئي الأولي',
    },
    {
      id: 'wiring',
      labelAr: 'خسائر الكابلات والتوصيلات (Wiring Losses DC + AC)',
      lossPct: cableLossPct,
      engineeringBasisAr: 'هبوط الجهد الفعلي المحسوب من أطوال ومقاطع كابلات DC و AC',
    },
    {
      id: 'inverter',
      labelAr: 'خسائر العاكس والتحويل (Inverter Losses)',
      lossPct: inverterLossPct,
      engineeringBasisAr: `كفاءة تحويل العاكس الأوروبية الفعلية (${(100 - inverterLossPct).toFixed(1)}%)`,
    },
    {
      id: 'shading',
      labelAr: 'خسائر الظلال الموقعية (Shading Losses)',
      lossPct: shadingLossPct,
      engineeringBasisAr:
        shadingLossPct > 0
          ? 'فقد ناتج عن العوائق المجاورة أو التصوينة أو محاكي 3D'
          : 'لا توجد عوائق مظللة ضمن نطاق التصميم',
    },
    {
      id: 'availability',
      labelAr: 'خسائر التوفر وانقطاع الشبكة (Availability Losses)',
      lossPct: availabilityLossPct,
      engineeringBasisAr: 'فصل الصيانة الدورية أو انقطاعات الشبكة / الحماية ضد الجهد',
    },
  ];

  // Dynamic Additive Performance Ratio Model: PR = 1 - مجموع الخسائر السبعة
  const cleanTotalLossesPct = Number(
    (
      annualThermalLossPct +
      dustLossPct +
      mismatchLossPct +
      cableLossPct +
      inverterLossPct +
      availabilityLossPct
    ).toFixed(1)
  );
  const totalSystemLossesPct = Number((cleanTotalLossesPct + shadingLossPct).toFixed(1));

  const cleanNominalPrRaw = 1 - cleanTotalLossesPct / 100;
  const cleanNominalPr = Number(Math.max(0.55, Math.min(0.92, cleanNominalPrRaw)).toFixed(3));

  const pureSystemPrRaw = 1 - totalSystemLossesPct / 100;
  const pureSystemPr = Number(Math.max(0.25, Math.min(0.92, pureSystemPrRaw)).toFixed(3));

  const nonThermalSystemFactor = Number(
    (
      1 -
      (dustLossPct + mismatchLossPct + cableLossPct + inverterLossPct + availabilityLossPct) / 100
    ).toFixed(4)
  );

  // Combined yield factor relative to optimal South POA baseline = orientationFactor × pureSystemPr
  const effectivePrRaw = poa.orientationFactor * pureSystemPr;
  const effectivePr = Number(Math.max(0.2, Math.min(0.92, effectivePrRaw)).toFixed(4));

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

    panelTechnology: inferredTech,
    panelTechnologyLabelAr: techPreset.labelAr,
    panelNoctC,
    panelEfficiencyPct,
    panelTempCoeffPmaxPctPerC,
    avgAnnualAmbientTempC,
    avgDaytimeCellTempC,
    mountingCellDeltaC,
    summerMaxAmbientTempC,
    cellSummerMaxTempC,
    julyAmbientTempC,
    julyCellTempC,
    julyThermalLossPct,
    annualThermalLossPct,
    summerPeakThermalLossPct,

    cableLossPct,
    inverterLossPct,
    inverterEfficiencyPct: Number((100 - inverterLossPct).toFixed(1)),
    dustLossPct,
    mismatchLossPct,
    shadingLossPct,
    availabilityLossPct,
    cleanTotalLossesPct,
    totalSystemLossesPct,
    prLossBreakdown,

    cleanNominalPr,
    cleanNominalPrPct: Math.round(cleanNominalPr * 100),
    nonThermalSystemFactor,
    pureSystemPr,
    pureSystemPrPct: Math.round(pureSystemPr * 100),
    effectivePr,
    effectivePrPct: Math.round(effectivePr * 100),
  };
}
