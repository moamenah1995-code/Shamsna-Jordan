export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface MeasuredRoofZone {
  id: string;
  labelAr: string;
  path: LatLngPoint[];
  grossAreaM2: number;
  perimeterM: number;
  longestEdgeM: number;
  suggestedAzimuthDeg: number;
  wallBearingDeg: number;
}

export interface RoofSolarCapacityEstimate {
  grossAreaM2: number;
  usableRatio: number;
  netUsableAreaM2: number;
  panelWattage: number;
  panelGrossFootprintM2: number;
  tiltSpacingMultiplier: number;
  maxPanelsCount: number;
  maxCapacityKwp: number;
  rowPitchM: number;
}

const EARTH_RADIUS_M = 6371008.8;
const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

/**
 * Great-circle distance between two WGS84 points in meters.
 * Uses Google Maps Geometry SDK when available, with exact Haversine fallback.
 */
export function computeGeodesicDistanceM(a: LatLngPoint, b: LatLngPoint): number {
  if (
    typeof google !== 'undefined' &&
    google.maps?.geometry?.spherical?.computeDistanceBetween
  ) {
    return google.maps.geometry.spherical.computeDistanceBetween(a, b);
  }
  const lat1 = a.lat * DEG2RAD;
  const lat2 = b.lat * DEG2RAD;
  const dLat = (b.lat - a.lat) * DEG2RAD;
  const dLng = (b.lng - a.lng) * DEG2RAD;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return EARTH_RADIUS_M * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/**
 * Forward azimuth bearing from point `a` to point `b` in degrees [0, 360).
 */
export function computeGeodesicHeadingDeg(a: LatLngPoint, b: LatLngPoint): number {
  if (
    typeof google !== 'undefined' &&
    google.maps?.geometry?.spherical?.computeHeading
  ) {
    const raw = google.maps.geometry.spherical.computeHeading(a, b);
    return ((raw % 360) + 360) % 360;
  }
  const lat1 = a.lat * DEG2RAD;
  const lat2 = b.lat * DEG2RAD;
  const dLng = (b.lng - a.lng) * DEG2RAD;
  const y = Math.sin(dLng) * Math.cos(lat2);
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  const brng = Math.atan2(y, x) * RAD2DEG;
  return ((brng % 360) + 360) % 360;
}

/**
 * Spherical polygon surface area in square meters (m²).
 * Uses Google Maps `geometry.spherical.computeArea` when loaded in the browser,
 * with a spherical-excess / tangent-plane WGS84 fallback for unit tests & SSR.
 */
export function computeGeodesicPolygonAreaM2(path: LatLngPoint[]): number {
  if (!Array.isArray(path) || path.length < 3) return 0;

  if (
    typeof google !== 'undefined' &&
    google.maps?.geometry?.spherical?.computeArea
  ) {
    const area = google.maps.geometry.spherical.computeArea(path);
    return Number(Math.max(0, area).toFixed(1));
  }

  // Local tangent-plane projection (high precision for building-scale footprints 10m..500m)
  const avgLatRad =
    (path.reduce((acc, pt) => acc + pt.lat, 0) / path.length) * DEG2RAD;
  const mPerDegLat =
    111132.92 - 559.82 * Math.cos(2 * avgLatRad) + 1.175 * Math.cos(4 * avgLatRad);
  const mPerDegLng =
    111412.84 * Math.cos(avgLatRad) - 93.5 * Math.cos(3 * avgLatRad);

  let area2 = 0;
  for (let i = 0; i < path.length; i++) {
    const p1 = path[i];
    const p2 = path[(i + 1) % path.length];
    const x1 = p1.lng * mPerDegLng;
    const y1 = p1.lat * mPerDegLat;
    const x2 = p2.lng * mPerDegLng;
    const y2 = p2.lat * mPerDegLat;
    area2 += x1 * y2 - x2 * y1;
  }

  return Number((Math.abs(area2) / 2).toFixed(1));
}

/**
 * Computes perimeter and derives the South-most perpendicular solar azimuth (closest to 180°)
 * from the longest edge of a traced rooftop polygon or a 2-point wall line.
 */
export function analyzePolygonRoofGeometry(path: LatLngPoint[]): {
  grossAreaM2: number;
  perimeterM: number;
  longestEdgeM: number;
  wallBearingDeg: number;
  suggestedAzimuthDeg: number;
} {
  if (!Array.isArray(path) || path.length < 2) {
    return {
      grossAreaM2: 0,
      perimeterM: 0,
      longestEdgeM: 0,
      wallBearingDeg: 90,
      suggestedAzimuthDeg: 180,
    };
  }

  const edgeCount = path.length >= 3 ? path.length : 1;
  let perimeterM = 0;
  let longestEdgeM = 0;
  let longestHeading = 90;

  for (let i = 0; i < edgeCount; i++) {
    const a = path[i];
    const b = path[(i + 1) % path.length];
    const dist = computeGeodesicDistanceM(a, b);
    perimeterM += dist;
    if (dist > longestEdgeM) {
      longestEdgeM = dist;
      longestHeading = computeGeodesicHeadingDeg(a, b);
    }
  }

  const normalA = ((longestHeading + 90) % 360 + 360) % 360;
  const normalB = ((longestHeading + 270) % 360 + 360) % 360;
  const distToSouth = (az: number) => Math.abs((((az - 180) + 540) % 360) - 180);
  const suggestedAzimuthDeg = Math.round(
    distToSouth(normalA) <= distToSouth(normalB) ? normalA : normalB
  );

  const grossAreaM2 = path.length >= 3 ? computeGeodesicPolygonAreaM2(path) : 0;

  return {
    grossAreaM2,
    perimeterM: Number(perimeterM.toFixed(1)),
    longestEdgeM: Number(longestEdgeM.toFixed(1)),
    wallBearingDeg: Math.round(longestHeading),
    suggestedAzimuthDeg,
  };
}

/**
 * Computes centroid of a polygon for pinning/centering without mutating input.
 */
export function computePolygonCentroid(path: LatLngPoint[]): LatLngPoint | null {
  if (!Array.isArray(path) || path.length === 0) return null;
  const sum = path.reduce(
    (acc, p) => ({ lat: acc.lat + p.lat, lng: acc.lng + p.lng }),
    { lat: 0, lng: 0 }
  );
  return {
    lat: Number((sum.lat / path.length).toFixed(6)),
    lng: Number((sum.lng / path.length).toFixed(6)),
  };
}

/**
 * Estimates maximum PV panel count & kWp capacity from traced roof area, usable clearance ratio,
 * panel wattage, tilt angle, and Jordan site latitude (winter solstice inter-row shadow spacing).
 */
export function estimateRoofSolarCapacity(params: {
  grossAreaM2: number;
  usableRatio?: number;
  panelWattage?: number;
  tiltDeg?: number;
  latitudeDeg?: number;
}): RoofSolarCapacityEstimate {
  const grossAreaM2 = Math.max(0, Number(params.grossAreaM2) || 0);
  const usableRatio = Math.max(0.4, Math.min(1, Number(params.usableRatio) || 0.85));
  const panelWattage = Math.max(300, Math.min(800, Number(params.panelWattage) || 610));
  const tiltDeg = Math.max(5, Math.min(45, Number(params.tiltDeg) || 30));
  const latitudeDeg = Math.max(28, Math.min(34, Number(params.latitudeDeg) || 31.95));

  // Typical modern tier-1 module dimensions by wattage class in Jordan market
  const panelAreaM2 =
    panelWattage >= 680 ? 3.1 : panelWattage >= 600 ? 2.68 : panelWattage >= 575 ? 2.58 : 2.52;
  const panelLengthM = panelWattage >= 680 ? 2.384 : 2.278;

  // Dec 21 noon solar elevation for row-pitch spacing (prevents inter-row shading 9:30 AM - 2:30 PM)
  const winterDesignSunElevDeg = Math.max(15, 90 - Math.abs(latitudeDeg) - 23.44 - 6);
  const tiltRad = tiltDeg * DEG2RAD;
  const sunElevRad = winterDesignSunElevDeg * DEG2RAD;
  const projectedLengthM = panelLengthM * Math.cos(tiltRad);
  const rowShadowGapM =
    tiltDeg <= 12
      ? 0.45
      : Math.max(0.55, (panelLengthM * Math.sin(tiltRad)) / Math.tan(sunElevRad));
  const rowPitchM = Number((projectedLengthM + rowShadowGapM).toFixed(2));

  // Ground/roof coverage ratio inverse (higher tilt requires wider inter-row gap)
  const tiltSpacingMultiplier = Number(
    Math.max(1.18, rowPitchM / Math.max(1, panelLengthM)).toFixed(2)
  );
  const panelGrossFootprintM2 = Number((panelAreaM2 * tiltSpacingMultiplier).toFixed(2));
  const netUsableAreaM2 = Number((grossAreaM2 * usableRatio).toFixed(1));

  const maxPanelsCount =
    netUsableAreaM2 >= panelGrossFootprintM2
      ? Math.floor(netUsableAreaM2 / panelGrossFootprintM2)
      : 0;
  const maxCapacityKwp = Number(((maxPanelsCount * panelWattage) / 1000).toFixed(2));

  return {
    grossAreaM2: Number(grossAreaM2.toFixed(1)),
    usableRatio,
    netUsableAreaM2,
    panelWattage,
    panelGrossFootprintM2,
    tiltSpacingMultiplier,
    maxPanelsCount,
    maxCapacityKwp,
    rowPitchM,
  };
}
