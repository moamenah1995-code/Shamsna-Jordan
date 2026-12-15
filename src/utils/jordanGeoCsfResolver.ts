import {
  JORDAN_GOVERNORATES,
  type DustImpactLevel,
  type GovernorateData,
  type UtilityCompanyId,
} from '../data/jordanSolarData';
import { getClimateStressProfile } from './dynamicProjectionEngine';
import { computeNoctCellTempC } from './engineeringAssumptions';

export interface SiteLiveClimateTelemetry {
  ambientTempC?: number | null;
  windSpeedKmh?: number | null;
  humidityPct?: number | null;
  cloudCoverPct?: number | null;
  conditionAr?: string | null;
  weatherSource?: 'google_weather' | 'live_open_meteo' | 'governorate_baseline';
  annualMeanTempC?: number | null;
  annualSummerMaxTempC?: number | null;
  annualWinterMinTempC?: number | null;
  monthlyAmbientTempC?: number[] | null;
  elevationM?: number | null;
  pm10UgM3?: number | null;
  pm25UgM3?: number | null;
  annualPm10UgM3?: number | null;
  annualDustUgM3?: number | null;
  uaqi?: number | null;
  aqiCategoryAr?: string | null;
  climateDataSource?: 'era5_google_aq' | 'open_meteo_archive' | 'governorate_baseline';
  formattedAddressAr?: string | null;
  municipalityAr?: string | null;
}

export interface DustCategoryMeta {
  level: DustImpactLevel;
  labelAr: string;
  cleaningFrequencyPerYear: number;
  badgeColorHex: string;
}

export interface ResolvedGeoCsfProfile {
  lat: number;
  lng: number;
  isWithinJordan: boolean;
  governorate: GovernorateData;
  governorateId: string;
  governorateNameAr: string;
  regionAr: string;
  climateRegion: 'north' | 'central' | 'south';
  utilityId: UtilityCompanyId;
  distanceFromCentroidKm: number;
  elevationM: number;
  /** Climate Stress Factor decimal (dynamically adjusted by site annual temp & dust when available) */
  csf: number;
  /** Climate Stress Factor percentage (e.g., 0.3 / 0.6 / 1.0 or telemetry-adjusted) */
  csfPct: number;
  baseGovernorateCsfPct: number;
  thermalCsfAdjustmentPct: number;
  dustCsfAdjustmentPct: number;
  csfSource: 'coordinate_telemetry' | 'governorate_baseline';
  csfBreakdownAr: string;
  climateSuitabilityBonus: number;
  /** Temperature profile (°C) */
  avgAnnualAmbientTempC: number;
  annualTempDeltaC: number;
  summerDesignTempC: number;
  winterDesignTempC: number;
  avgDaytimeCellTempC: number;
  monthlyAmbientTempC: number[];
  liveAmbientTempC: number | null;
  estimatedCellTempC: number;
  recommendedBatteryRoomTempC: number;
  /** Dust / soiling profile */
  dustImpactLevel: DustImpactLevel;
  dustImpactLevelAr: string;
  dustImpactPct: number;
  dustImpactAr: string;
  recommendedCleaningFrequency: number;
  /** Optional live / historical Air Quality & Weather enrichment */
  liveWeatherConditionAr: string | null;
  liveWindSpeedKmh: number | null;
  liveHumidityPct: number | null;
  livePm10UgM3: number | null;
  livePm25UgM3: number | null;
  annualPm10UgM3: number | null;
  annualDustUgM3: number | null;
  liveUaqi: number | null;
  liveAqiCategoryAr: string | null;
  climateDataSource: 'era5_google_aq' | 'open_meteo_archive' | 'governorate_baseline';
  formattedAddressAr: string | null;
  municipalityAr: string | null;
}

/** Approximate geographic bounding box of the Hashemite Kingdom of Jordan */
export const JORDAN_GEO_BOUNDS = {
  minLat: 29.1,
  maxLat: 33.42,
  minLng: 34.88,
  maxLng: 39.35,
} as const;

export function isCoordinatesWithinJordan(lat: number, lng: number): boolean {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  return (
    lat >= JORDAN_GEO_BOUNDS.minLat &&
    lat <= JORDAN_GEO_BOUNDS.maxLat &&
    lng >= JORDAN_GEO_BOUNDS.minLng &&
    lng <= JORDAN_GEO_BOUNDS.maxLng
  );
}

/** Great-circle Haversine distance in kilometers */
export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function getDustCategoryMeta(
  level: DustImpactLevel,
  dustPct: number
): DustCategoryMeta {
  if (dustPct >= 8.2) {
    return {
      level: 'high',
      labelAr: 'مرتفع جداً (عواصف غبارية متكررة)',
      cleaningFrequencyPerYear: 8,
      badgeColorHex: '#be123c',
    };
  }
  if (level === 'high' || dustPct >= 6.4) {
    return {
      level: 'high',
      labelAr: 'مرتفع (تنظيف دوري مكثف)',
      cleaningFrequencyPerYear: 6,
      badgeColorHex: '#e11d48',
    };
  }
  if (level === 'low' || dustPct <= 4.9) {
    return {
      level: 'low',
      labelAr: 'منخفض (غسل مطري جيد)',
      cleaningFrequencyPerYear: 3,
      badgeColorHex: '#059669',
    };
  }
  return {
    level: 'moderate',
    labelAr: 'متوسط (تنظيف فصلي)',
    cleaningFrequencyPerYear: 4,
    badgeColorHex: '#F59E0B',
  };
}

export function getCsfZoneLabelAr(region: 'north' | 'central' | 'south'): string {
  if (region === 'north') return 'الشمال — إجهاد مناخي منخفض (مرجع 0.3%)';
  if (region === 'south') return 'الجنوب والعقبة — إجهاد حراري وغباري مرتفع (مرجع 1.0%)';
  return 'الوسط والبادية — إجهاد مناخي متوسط (مرجع 0.6%)';
}

export function getCsfZoneColorHex(region: 'north' | 'central' | 'south'): string {
  if (region === 'north') return '#059669';
  if (region === 'south') return '#e11d48';
  return '#F59E0B';
}

/**
 * Resolves Jordanian Governorate, Climate Stress Factor (CSF), Annual Temperature Profile,
 * and Dust Soiling Level automatically from geographic coordinates (lat, lng) + live/historical telemetry.
 */
export function resolveClimateStressByCoordinates(
  rawLat: number,
  rawLng: number,
  liveTelemetry?: SiteLiveClimateTelemetry | null
): ResolvedGeoCsfProfile {
  const lat = Number.isFinite(rawLat) ? Math.max(-90, Math.min(90, rawLat)) : 31.9539;
  const lng = Number.isFinite(rawLng) ? Math.max(-180, Math.min(180, rawLng)) : 35.9106;

  let nearestGov = JORDAN_GOVERNORATES[0];
  let minDistanceKm = Infinity;

  for (const gov of JORDAN_GOVERNORATES) {
    const dist = haversineDistanceKm(lat, lng, gov.lat, gov.lng);
    if (dist < minDistanceKm) {
      minDistanceKm = dist;
      nearestGov = gov;
    }
  }

  const climateProfile = getClimateStressProfile(nearestGov.id);
  const baseGovernorateCsfPct = Number((climateProfile.csf * 100).toFixed(2));

  const resolvedAnnualMeanTempC =
    typeof liveTelemetry?.annualMeanTempC === 'number' &&
    Number.isFinite(liveTelemetry.annualMeanTempC)
      ? Number(liveTelemetry.annualMeanTempC.toFixed(1))
      : nearestGov.avgAnnualAmbientTempC;

  const annualTempDeltaC = Number(
    (resolvedAnnualMeanTempC - nearestGov.avgAnnualAmbientTempC).toFixed(1)
  );

  const resolvedSummerDesignTempC =
    typeof liveTelemetry?.annualSummerMaxTempC === 'number' &&
    Number.isFinite(liveTelemetry.annualSummerMaxTempC)
      ? Number(liveTelemetry.annualSummerMaxTempC.toFixed(1))
      : nearestGov.summerDesignTempC;

  const resolvedWinterDesignTempC =
    typeof liveTelemetry?.annualWinterMinTempC === 'number' &&
    Number.isFinite(liveTelemetry.annualWinterMinTempC)
      ? Number(liveTelemetry.annualWinterMinTempC.toFixed(1))
      : nearestGov.winterDesignTempC;

  const resolvedMonthlyAmbientTempC =
    Array.isArray(liveTelemetry?.monthlyAmbientTempC) &&
    liveTelemetry.monthlyAmbientTempC.length === 12 &&
    liveTelemetry.monthlyAmbientTempC.every((t) => typeof t === 'number' && Number.isFinite(t))
      ? liveTelemetry.monthlyAmbientTempC.map((t) => Number(t.toFixed(1)))
      : [...nearestGov.monthlyAmbientTempC];

  const resolvedElevationM =
    typeof liveTelemetry?.elevationM === 'number' && Number.isFinite(liveTelemetry.elevationM)
      ? Math.round(liveTelemetry.elevationM)
      : nearestGov.elevationM;

  const livePm10 =
    typeof liveTelemetry?.pm10UgM3 === 'number' && Number.isFinite(liveTelemetry.pm10UgM3)
      ? Math.round(liveTelemetry.pm10UgM3 * 10) / 10
      : null;
  const livePm25 =
    typeof liveTelemetry?.pm25UgM3 === 'number' && Number.isFinite(liveTelemetry.pm25UgM3)
      ? Math.round(liveTelemetry.pm25UgM3 * 10) / 10
      : null;
  const annualPm10UgM3 =
    typeof liveTelemetry?.annualPm10UgM3 === 'number' &&
    Number.isFinite(liveTelemetry.annualPm10UgM3)
      ? Math.round(liveTelemetry.annualPm10UgM3 * 10) / 10
      : livePm10;
  const annualDustUgM3 =
    typeof liveTelemetry?.annualDustUgM3 === 'number' &&
    Number.isFinite(liveTelemetry.annualDustUgM3)
      ? Math.round(liveTelemetry.annualDustUgM3 * 10) / 10
      : null;

  const hasAnnualTempTelemetry =
    typeof liveTelemetry?.annualMeanTempC === 'number' &&
    Number.isFinite(liveTelemetry.annualMeanTempC);
  const hasDustTelemetry =
    annualPm10UgM3 !== null || annualDustUgM3 !== null;

  // Dynamic Dust / Soiling Recalibration from site PM10 (µg/m³) & Dust Aerosol (µg/m³)
  // Jordan reference clean corridor baseline: PM10 ≈ 34 µg/m³, desert corridor ≈ 55–85 µg/m³
  let resolvedDustPct = nearestGov.dustImpactPct;
  if (hasDustTelemetry) {
    const referencePm10Baseline = 34 + (nearestGov.dustImpactPct - 5.0) * 6;
    const pm10Excess = annualPm10UgM3 !== null ? annualPm10UgM3 - referencePm10Baseline : 0;
    const dustAerosolAnomaly =
      annualDustUgM3 !== null ? (annualDustUgM3 - 26) * 0.025 : 0;
    const dustShiftPct = Math.max(
      -1.4,
      Math.min(4.2, pm10Excess * 0.032 + dustAerosolAnomaly * 0.6)
    );
    resolvedDustPct = Number(
      Math.max(3.5, Math.min(12.5, nearestGov.dustImpactPct + dustShiftPct)).toFixed(1)
    );
  }

  const effectiveDustLevel: DustImpactLevel =
    resolvedDustPct >= 6.4 ? 'high' : resolvedDustPct <= 4.9 ? 'low' : 'moderate';
  const dustMeta = getDustCategoryMeta(effectiveDustLevel, resolvedDustPct);

  // Dynamic Thermal + Dust CSF Recalibration
  // Each +1°C annual ambient anomaly vs governorate centroid shifts long-term thermal fatigue CSF by ±0.04%/yr
  const thermalCsfAdjustmentPct = hasAnnualTempTelemetry
    ? Number(Math.max(-0.25, Math.min(0.45, annualTempDeltaC * 0.04)).toFixed(2))
    : 0;

  // Dust soiling & abrasion shift relative to governorate dust baseline shifts annual CSF by ±0.05% per 1% dust delta
  const dustDeltaPct = resolvedDustPct - nearestGov.dustImpactPct;
  const dustCsfAdjustmentPct = hasDustTelemetry
    ? Number(Math.max(-0.15, Math.min(0.35, dustDeltaPct * 0.05)).toFixed(2))
    : 0;

  const usingCoordinateTelemetry = hasAnnualTempTelemetry || hasDustTelemetry;
  const resolvedCsfPct = usingCoordinateTelemetry
    ? Number(
        Math.max(
          0.2,
          Math.min(1.6, baseGovernorateCsfPct + thermalCsfAdjustmentPct + dustCsfAdjustmentPct)
        ).toFixed(2)
      )
    : Number(baseGovernorateCsfPct.toFixed(1));
  const resolvedCsf = Number((resolvedCsfPct / 100).toFixed(4));

  const effectiveRegion: 'north' | 'central' | 'south' = usingCoordinateTelemetry
    ? resolvedCsfPct <= 0.45
      ? 'north'
      : resolvedCsfPct >= 0.85
        ? 'south'
        : 'central'
    : climateProfile.region;

  const climateSuitabilityBonus = usingCoordinateTelemetry
    ? Math.max(4, Math.min(10, Math.round(11 - resolvedCsfPct * 5)))
    : climateProfile.climateSuitabilityBonus;

  const liveAmbientTempC =
    typeof liveTelemetry?.ambientTempC === 'number' && Number.isFinite(liveTelemetry.ambientTempC)
      ? Math.round(liveTelemetry.ambientTempC * 10) / 10
      : null;

  const avgDaytimeCellTempC = Number(
    (nearestGov.avgDaytimeCellTempC + annualTempDeltaC).toFixed(1)
  );

  // Estimate instantaneous PV cell temperature at 800 W/m² NOCT irradiance when live temp is available
  const estimatedCellTempC =
    liveAmbientTempC !== null
      ? Math.round(computeNoctCellTempC(liveAmbientTempC, 45, 800) * 10) / 10
      : avgDaytimeCellTempC;

  // Derive realistic indoor/utility-room ambient temperature for Arrhenius battery life model
  const recommendedBatteryRoomTempC = Math.round(
    Math.max(21, Math.min(36, resolvedAnnualMeanTempC + 6.5))
  );

  const fmtSigned = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(2)}%`;
  const csfBreakdownAr = usingCoordinateTelemetry
    ? `مرجع ${nearestGov.nameAr} (${baseGovernorateCsfPct.toFixed(1)}%) ${fmtSigned(
        thermalCsfAdjustmentPct
      )} حرارة سنوية ${fmtSigned(dustCsfAdjustmentPct)} غبار = ${resolvedCsfPct.toFixed(2)}%`
    : `مرجع ${nearestGov.nameAr} (${baseGovernorateCsfPct.toFixed(1)}%)`;

  return {
    lat: Number(lat.toFixed(5)),
    lng: Number(lng.toFixed(5)),
    isWithinJordan: isCoordinatesWithinJordan(lat, lng),
    governorate: nearestGov,
    governorateId: nearestGov.id,
    governorateNameAr: nearestGov.nameAr,
    regionAr: nearestGov.regionAr,
    climateRegion: effectiveRegion,
    utilityId: nearestGov.utilityId,
    distanceFromCentroidKm: Math.round(minDistanceKm * 10) / 10,
    elevationM: resolvedElevationM,
    csf: resolvedCsf,
    csfPct: resolvedCsfPct,
    baseGovernorateCsfPct,
    thermalCsfAdjustmentPct,
    dustCsfAdjustmentPct,
    csfSource: usingCoordinateTelemetry ? 'coordinate_telemetry' : 'governorate_baseline',
    csfBreakdownAr,
    climateSuitabilityBonus,
    avgAnnualAmbientTempC: resolvedAnnualMeanTempC,
    annualTempDeltaC,
    summerDesignTempC: resolvedSummerDesignTempC,
    winterDesignTempC: resolvedWinterDesignTempC,
    avgDaytimeCellTempC,
    monthlyAmbientTempC: resolvedMonthlyAmbientTempC,
    liveAmbientTempC,
    estimatedCellTempC,
    recommendedBatteryRoomTempC,
    dustImpactLevel: dustMeta.level,
    dustImpactLevelAr: dustMeta.labelAr,
    dustImpactPct: resolvedDustPct,
    dustImpactAr: hasDustTelemetry
      ? `تم تحديث فاقد الاتساخ إلى ${resolvedDustPct}% بناءً على قراءات الغبار والجسيمات (${annualPm10UgM3 ?? '—'} µg/m³ PM10) في موقعك، مقابل مرجع ${nearestGov.nameAr} (${nearestGov.dustImpactPct}%).`
      : nearestGov.dustImpactAr,
    recommendedCleaningFrequency: dustMeta.cleaningFrequencyPerYear,
    liveWeatherConditionAr: liveTelemetry?.conditionAr ?? null,
    liveWindSpeedKmh:
      typeof liveTelemetry?.windSpeedKmh === 'number' && Number.isFinite(liveTelemetry.windSpeedKmh)
        ? Math.round(liveTelemetry.windSpeedKmh)
        : null,
    liveHumidityPct:
      typeof liveTelemetry?.humidityPct === 'number' && Number.isFinite(liveTelemetry.humidityPct)
        ? Math.round(liveTelemetry.humidityPct)
        : null,
    livePm10UgM3: livePm10,
    livePm25UgM3: livePm25,
    annualPm10UgM3,
    annualDustUgM3,
    liveUaqi:
      typeof liveTelemetry?.uaqi === 'number' && Number.isFinite(liveTelemetry.uaqi)
        ? Math.round(liveTelemetry.uaqi)
        : null,
    liveAqiCategoryAr: liveTelemetry?.aqiCategoryAr ?? null,
    climateDataSource:
      liveTelemetry?.climateDataSource ??
      (usingCoordinateTelemetry ? 'open_meteo_archive' : 'governorate_baseline'),
    formattedAddressAr: liveTelemetry?.formattedAddressAr ?? null,
    municipalityAr: liveTelemetry?.municipalityAr ?? null,
  };
}
