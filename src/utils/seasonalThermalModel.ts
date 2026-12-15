import {
  JORDAN_GOVERNORATES,
  JORDAN_MONTH_NAMES_AR,
  type GovernorateData,
} from '../data/jordanSolarData';
import {
  computeNoctCellTempC,
  getPanelTechnologyPreset,
  type PanelTechnologyId,
} from './engineeringAssumptions';

export type MountingVentilationId = 'rooftop' | 'elevated' | 'sandwich_panel';

export interface SeasonalThermalCurveOptions {
  governorateIdOrName?: string;
  panelTechnology: PanelTechnologyId;
  mountingVentilation: MountingVentilationId;
  irradianceWm2: 800 | 1000;
  inspectionYear: number;
  /** Combined non-linear + CSF retention ratio (0..1) for the inspection year */
  yearRetentionRatio: number;
  /** Secondary panel tech to compare against (defaults to mono_perc vs ntopcon) */
  compareTechnology?: PanelTechnologyId;
  /** Optional 12-month site ambient temperature override from Google Maps coordinate telemetry */
  monthlyAmbientTempOverride?: number[] | null;
}

export interface MonthlyThermalEfficiencyPoint {
  monthIndex: number;
  monthNameAr: string;
  monthShortAr: string;
  ambientMeanTempC: number;
  daytimePeakAmbientC: number;
  cellTempC: number;
  thermalLossPct: number;
  /** Instantaneous thermal retention vs STC 25°C (%) */
  thermalRetentionPct: number;
  /** Absolute module conversion efficiency (%) in selected inspection year & month */
  effectiveModuleEffPct: number;
  /** Comparison technology module conversion efficiency (%) in same conditions */
  compareModuleEffPct: number;
  /** Combined system/panel retention vs STC 100% after aging + CSF + temp */
  combinedRetentionPct: number;
  /** Monthly Optimal POA solar irradiation (kWh/m²/month) */
  poaIrradiationKwhM2: number;
  /** Season classification */
  seasonAr: 'شتاء' | 'ربيع' | 'صيف' | 'خريف';
}

export interface SeasonalThermalAnalysisSummary {
  governorate: GovernorateData;
  panelTechLabelAr: string;
  compareTechLabelAr: string;
  tempCoeffPctPerC: number;
  stcModuleEffPct: number;
  peakEfficiencyMonth: MonthlyThermalEfficiencyPoint;
  lowestEfficiencyMonth: MonthlyThermalEfficiencyPoint;
  seasonalEfficiencySwingPct: number;
  summerMaxCellTempC: number;
  julyThermalLossPct: number;
  annualAvgThermalLossPct: number;
  points: MonthlyThermalEfficiencyPoint[];
}

const MONTH_SHORT_AR = [
  'ك٢',
  'شباط',
  'آذار',
  'نيسان',
  'أيار',
  'حزيران',
  'تموز',
  'آب',
  'أيلول',
  'ت١',
  'ت٢',
  'ك١',
] as const;

/** Jordan diurnal solar-noon offset above 24h monthly mean (°C) */
const JORDAN_SOLAR_NOON_OFFSET_C = [4.0, 4.4, 5.0, 5.5, 5.8, 6.0, 6.0, 6.0, 5.8, 5.2, 4.5, 4.0] as const;

export function resolveGovernorateRecord(idOrName?: string): GovernorateData {
  if (!idOrName) return JORDAN_GOVERNORATES[0];
  const normalized = idOrName.trim().toLowerCase();
  const matched = JORDAN_GOVERNORATES.find(
    (g) =>
      g.id.toLowerCase() === normalized ||
      g.nameAr.toLowerCase() === normalized ||
      g.nameAr.replace('ّ', '').toLowerCase() === normalized.replace('ّ', '')
  );
  return matched ?? JORDAN_GOVERNORATES[0];
}

export function getMountingThermalDeltaC(mounting: MountingVentilationId): number {
  if (mounting === 'elevated') return -3.5;
  if (mounting === 'sandwich_panel') return 4.0;
  return 0;
}

/**
 * Computes a 12-month seasonal thermal efficiency curve for any Jordanian governorate,
 * combining PVGIS monthly ambient temperatures, diurnal solar-noon profile, NOCT cell
 * heating, mounting ventilation delta, panel temperature coefficient, and Year-Y aging/CSF.
 */
export function computeSeasonalThermalEfficiencyCurve(
  options: SeasonalThermalCurveOptions
): SeasonalThermalAnalysisSummary {
  const governorate = resolveGovernorateRecord(options.governorateIdOrName);
  const tech = getPanelTechnologyPreset(options.panelTechnology);
  const compareId: PanelTechnologyId =
    options.compareTechnology ?? (options.panelTechnology === 'mono_perc' ? 'ntopcon' : 'mono_perc');
  const compareTech = getPanelTechnologyPreset(compareId);

  const mountingDeltaC = getMountingThermalDeltaC(options.mountingVentilation);
  const safeRetention = Math.max(0.65, Math.min(1.02, options.yearRetentionRatio));

  const activeMonthlyAmbientTemps =
    Array.isArray(options.monthlyAmbientTempOverride) &&
    options.monthlyAmbientTempOverride.length === 12 &&
    options.monthlyAmbientTempOverride.every((t) => typeof t === 'number' && Number.isFinite(t))
      ? options.monthlyAmbientTempOverride
      : governorate.monthlyAmbientTempC;

  const points: MonthlyThermalEfficiencyPoint[] = activeMonthlyAmbientTemps.map(
    (meanTempC, idx) => {
      const noonOffset = JORDAN_SOLAR_NOON_OFFSET_C[idx] ?? 5.0;
      const daytimePeakAmbientC = Number((meanTempC + noonOffset).toFixed(1));
      const baseCellTemp = computeNoctCellTempC(
        daytimePeakAmbientC,
        tech.defaultNoctC,
        options.irradianceWm2
      );
      const cellTempC = Number(Math.max(12, baseCellTemp + mountingDeltaC).toFixed(1));

      // Temperature power delta relative to STC 25°C
      const deltaT = cellTempC - 25;
      const rawThermalFactor = 1 + (tech.defaultTempCoeffPctPerC / 100) * deltaT;
      const thermalFactor = Math.max(0.7, Math.min(1.06, rawThermalFactor));
      const thermalLossPct = Number(((1 - thermalFactor) * 100).toFixed(1));
      const thermalRetentionPct = Number((thermalFactor * 100).toFixed(1));

      // Comparison tech thermal factor at its own NOCT & temp coefficient
      const cmpBaseCell = computeNoctCellTempC(
        daytimePeakAmbientC,
        compareTech.defaultNoctC,
        options.irradianceWm2
      );
      const cmpCell = Math.max(12, cmpBaseCell + mountingDeltaC);
      const cmpThermalFactor = Math.max(
        0.7,
        Math.min(1.06, 1 + (compareTech.defaultTempCoeffPctPerC / 100) * (cmpCell - 25))
      );

      const effectiveModuleEffPct = Number(
        (tech.efficiencyPct * thermalFactor * safeRetention).toFixed(2)
      );
      const compareModuleEffPct = Number(
        (compareTech.efficiencyPct * cmpThermalFactor * safeRetention).toFixed(2)
      );
      const combinedRetentionPct = Number((thermalFactor * safeRetention * 100).toFixed(1));

      const seasonAr: MonthlyThermalEfficiencyPoint['seasonAr'] =
        idx === 11 || idx <= 1
          ? 'شتاء'
          : idx >= 2 && idx <= 4
            ? 'ربيع'
            : idx >= 5 && idx <= 7
              ? 'صيف'
              : 'خريف';

      return {
        monthIndex: idx + 1,
        monthNameAr: JORDAN_MONTH_NAMES_AR[idx],
        monthShortAr: MONTH_SHORT_AR[idx],
        ambientMeanTempC: meanTempC,
        daytimePeakAmbientC,
        cellTempC,
        thermalLossPct,
        thermalRetentionPct,
        effectiveModuleEffPct,
        compareModuleEffPct,
        combinedRetentionPct,
        poaIrradiationKwhM2: governorate.monthlyOptimalPoaKwhM2[idx] ?? 180,
        seasonAr,
      };
    }
  );

  let peakEfficiencyMonth = points[0];
  let lowestEfficiencyMonth = points[0];
  let sumThermalLoss = 0;

  for (const pt of points) {
    if (pt.effectiveModuleEffPct > peakEfficiencyMonth.effectiveModuleEffPct) {
      peakEfficiencyMonth = pt;
    }
    if (pt.effectiveModuleEffPct < lowestEfficiencyMonth.effectiveModuleEffPct) {
      lowestEfficiencyMonth = pt;
    }
    sumThermalLoss += pt.thermalLossPct;
  }

  const julyPoint = points[6] ?? lowestEfficiencyMonth;
  const seasonalEfficiencySwingPct = Number(
    (peakEfficiencyMonth.effectiveModuleEffPct - lowestEfficiencyMonth.effectiveModuleEffPct).toFixed(
      2
    )
  );

  return {
    governorate,
    panelTechLabelAr: tech.shortAr,
    compareTechLabelAr: compareTech.shortAr,
    tempCoeffPctPerC: tech.defaultTempCoeffPctPerC,
    stcModuleEffPct: tech.efficiencyPct,
    peakEfficiencyMonth,
    lowestEfficiencyMonth,
    seasonalEfficiencySwingPct,
    summerMaxCellTempC: lowestEfficiencyMonth.cellTempC,
    julyThermalLossPct: julyPoint.thermalLossPct,
    annualAvgThermalLossPct: Number((sumThermalLoss / points.length).toFixed(1)),
    points,
  };
}
