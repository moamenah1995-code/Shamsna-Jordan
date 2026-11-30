export type SeasonProfileId = 'winter' | 'equinox' | 'summer';
export type NeighborDirection = 'south' | 'east' | 'west';

export interface RoofTankObstacle {
  id: string;
  labelAr: string;
  enabled: boolean;
  xM: number; // Center X from West edge (0..14)
  yM: number; // Center Y from North edge (0..12)
  widthM: number;
  depthM: number;
  heightM: number;
}

export interface NeighborBuildingObstacle {
  enabled: boolean;
  direction: NeighborDirection;
  heightAboveRoofM: number;
  distanceM: number;
}

export interface ParapetObstacle {
  enabled: boolean;
  heightM: number;
}

export interface ShadingSimulationConfig {
  latitudeDeg: number;
  mountingType: 'rooftop' | 'elevated';
  requiredAreaM2: number;
  panelAzimuthDeg: number;
  tanks: RoofTankObstacle[];
  neighbor: NeighborBuildingObstacle;
  parapet: ParapetObstacle;
}

export interface SolarPosition {
  altitudeDeg: number;
  azimuthDeg: number; // 0=N, 90=E, 180=S, 270=W
  isDaylight: boolean;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface CastShadowShape {
  obstacleId: string;
  labelAr: string;
  kind: 'tank' | 'neighbor' | 'parapet';
  polygon: Point2D[];
  shadowLengthM: number;
}

export interface HourlyShadingPoint {
  hour: number;
  hourLabel: string;
  altitudeDeg: number;
  azimuthDeg: number;
  clearSkyWeight: number;
  shadedArrayPct: number;
  effectiveYieldPct: number;
}

export interface ShadingSimulationSnapshot {
  solarPos: SolarPosition;
  arrayBounds: { x1: number; y1: number; x2: number; y2: number };
  panelCells: Array<{ x: number; y: number; w: number; h: number; shaded: boolean }>;
  castShadows: CastShadowShape[];
  instantShadedPct: number;
  instantEffectiveLossPct: number;
  annualWeightedShadingLossPct: number;
  seasonalLosses: Record<SeasonProfileId, number>;
  hourlyProfile: HourlyShadingPoint[];
  winterNoonShadowRatio: number;
  recommendedTankClearanceM: number;
  recommendedNeighborClearanceM: number;
}

export const ROOF_WIDTH_M = 14;
export const ROOF_DEPTH_M = 12;

const SEASON_DECLINATION_DEG: Record<SeasonProfileId, number> = {
  winter: -23.44,
  equinox: 0,
  summer: 23.44,
};

const SEASON_WEIGHTS: Record<SeasonProfileId, number> = {
  winter: 0.25,
  equinox: 0.45,
  summer: 0.3,
};

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

export function formatSolarHour(hour: number): string {
  const h = Math.floor(hour);
  const m = Math.round((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function computeSolarPosition(
  latitudeDeg: number,
  season: SeasonProfileId,
  solarHour: number
): SolarPosition {
  const latRad = latitudeDeg * DEG_TO_RAD;
  const decRad = SEASON_DECLINATION_DEG[season] * DEG_TO_RAD;
  const hourAngleDeg = (solarHour - 12) * 15;
  const hourRad = hourAngleDeg * DEG_TO_RAD;

  const sinAlt =
    Math.sin(latRad) * Math.sin(decRad) +
    Math.cos(latRad) * Math.cos(decRad) * Math.cos(hourRad);
  const altitudeRad = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
  const altitudeDeg = altitudeRad * RAD_TO_DEG;

  if (altitudeDeg <= 1.5) {
    return {
      altitudeDeg: Math.max(0, Number(altitudeDeg.toFixed(1))),
      azimuthDeg: solarHour < 12 ? 90 : 270,
      isDaylight: false,
    };
  }

  const cosAzDenom = Math.max(0.0001, Math.cos(latRad) * Math.cos(altitudeRad));
  const cosAzRaw =
    (Math.sin(decRad) - Math.sin(latRad) * Math.sin(altitudeRad)) / cosAzDenom;
  const cosAz = Math.max(-1, Math.min(1, cosAzRaw));
  let azimuthDeg = Math.acos(cosAz) * RAD_TO_DEG;

  if (hourAngleDeg > 0) {
    azimuthDeg = 360 - azimuthDeg;
  }

  return {
    altitudeDeg: Number(altitudeDeg.toFixed(1)),
    azimuthDeg: Number(azimuthDeg.toFixed(1)),
    isDaylight: true,
  };
}

function cross(o: Point2D, a: Point2D, b: Point2D): number {
  return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
}

function convexHull(points: Point2D[]): Point2D[] {
  if (points.length <= 3) return points;
  const sorted = [...points].sort((p1, p2) =>
    p1.x === p2.x ? p1.y - p2.y : p1.x - p2.x
  );

  const lower: Point2D[] = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }

  const upper: Point2D[] = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }

  lower.pop();
  upper.pop();
  return [...lower, ...upper];
}

function projectRectShadow(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  effectiveHeightM: number,
  solarPos: SolarPosition
): { polygon: Point2D[]; shadowLengthM: number } | null {
  if (!solarPos.isDaylight || effectiveHeightM <= 0.05) return null;

  const altRad = Math.max(5, solarPos.altitudeDeg) * DEG_TO_RAD;
  const rawLength = effectiveHeightM / Math.tan(altRad);
  const shadowLengthM = Math.min(28, rawLength);
  const azRad = solarPos.azimuthDeg * DEG_TO_RAD;

  // Shadow points away from the sun:
  // Sun azimuth 180° (South, +y) casts shadow toward North (-y)
  // Sun azimuth 90° (East, +x) casts shadow toward West (-x)
  const dx = -shadowLengthM * Math.sin(azRad);
  const dy = shadowLengthM * Math.cos(azRad);

  const base: Point2D[] = [
    { x: x1, y: y1 },
    { x: x2, y: y1 },
    { x: x2, y: y2 },
    { x: x1, y: y2 },
  ];
  const shifted: Point2D[] = base.map((p) => ({ x: p.x + dx, y: p.y + dy }));
  return {
    polygon: convexHull([...base, ...shifted]),
    shadowLengthM: Number(rawLength.toFixed(2)),
  };
}

function isPointInPolygon(pt: Point2D, poly: Point2D[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;

    const intersect =
      yi > pt.y !== yj > pt.y &&
      pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function computeArrayBounds(requiredAreaM2: number): {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
} {
  // Fit realistic array dimensions inside the 14m x 12m roof footprint, shifted slightly North
  const clampedArea = Math.max(16, Math.min(72, requiredAreaM2 || 34));
  const width = Math.max(4.8, Math.min(9.8, Math.sqrt(clampedArea * 1.45)));
  const depth = Math.max(3.0, Math.min(6.4, clampedArea / width));

  const x1 = Number(((ROOF_WIDTH_M - width) / 2).toFixed(2));
  const y1 = 1.75; // Maintain clean North edge margin
  return {
    x1,
    y1,
    x2: Number((x1 + width).toFixed(2)),
    y2: Number((y1 + depth).toFixed(2)),
  };
}

function buildObstacleShadowShapes(
  config: ShadingSimulationConfig,
  solarPos: SolarPosition
): CastShadowShape[] {
  if (!solarPos.isDaylight) return [];

  const panelMountHeightM = config.mountingType === 'elevated' ? 2.1 : 0.35;
  const shapes: CastShadowShape[] = [];

  // 1. Water tanks / solar water heaters on the roof
  for (const tank of config.tanks) {
    if (!tank.enabled) continue;
    const effH = Math.max(0, tank.heightM - panelMountHeightM);
    const halfW = tank.widthM / 2;
    const halfD = tank.depthM / 2;
    const proj = projectRectShadow(
      tank.xM - halfW,
      tank.yM - halfD,
      tank.xM + halfW,
      tank.yM + halfD,
      effH,
      solarPos
    );
    if (proj) {
      shapes.push({
        obstacleId: tank.id,
        labelAr: tank.labelAr,
        kind: 'tank',
        polygon: proj.polygon,
        shadowLengthM: proj.shadowLengthM,
      });
    }
  }

  // 2. Adjacent building (South, East, or West of the roof)
  if (config.neighbor.enabled) {
    const effH = Math.max(0, config.neighbor.heightAboveRoofM - panelMountHeightM);
    const dist = Math.max(1.0, config.neighbor.distanceM);
    let rect: [number, number, number, number];
    if (config.neighbor.direction === 'south') {
      rect = [0.5, ROOF_DEPTH_M + dist, ROOF_WIDTH_M - 0.5, ROOF_DEPTH_M + dist + 4];
    } else if (config.neighbor.direction === 'east') {
      rect = [ROOF_WIDTH_M + dist, 0.5, ROOF_WIDTH_M + dist + 4, ROOF_DEPTH_M - 0.5];
    } else {
      rect = [-dist - 4, 0.5, -dist, ROOF_DEPTH_M - 0.5];
    }
    const proj = projectRectShadow(rect[0], rect[1], rect[2], rect[3], effH, solarPos);
    if (proj) {
      shapes.push({
        obstacleId: 'neighbor-building',
        labelAr: 'البناء المجاور',
        kind: 'neighbor',
        polygon: proj.polygon,
        shadowLengthM: proj.shadowLengthM,
      });
    }
  }

  // 3. Roof parapet walls (South, East, West edges)
  if (config.parapet.enabled) {
    const effH = Math.max(0, config.parapet.heightM - panelMountHeightM);
    if (effH > 0.05) {
      const parapetEdges: Array<{ id: string; rect: [number, number, number, number] }> = [
        { id: 'parapet-south', rect: [0, ROOF_DEPTH_M - 0.2, ROOF_WIDTH_M, ROOF_DEPTH_M] },
        { id: 'parapet-east', rect: [ROOF_WIDTH_M - 0.2, 0, ROOF_WIDTH_M, ROOF_DEPTH_M] },
        { id: 'parapet-west', rect: [0, 0, 0.2, ROOF_DEPTH_M] },
      ];
      for (const edge of parapetEdges) {
        const proj = projectRectShadow(
          edge.rect[0],
          edge.rect[1],
          edge.rect[2],
          edge.rect[3],
          effH,
          solarPos
        );
        if (proj) {
          shapes.push({
            obstacleId: edge.id,
            labelAr: 'ستارة السطح (التصوينة)',
            kind: 'parapet',
            polygon: proj.polygon,
            shadowLengthM: proj.shadowLengthM,
          });
        }
      }
    }
  }

  return shapes;
}

function evaluateArrayShadingAtTime(
  config: ShadingSimulationConfig,
  arrayBounds: { x1: number; y1: number; x2: number; y2: number },
  solarPos: SolarPosition
) {
  const cols = 8;
  const rows = 6;
  const cellW = (arrayBounds.x2 - arrayBounds.x1) / cols;
  const cellH = (arrayBounds.y2 - arrayBounds.y1) / rows;
  const castShadows = buildObstacleShadowShapes(config, solarPos);

  const panelCells: Array<{ x: number; y: number; w: number; h: number; shaded: boolean }> = [];
  let shadedCount = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = arrayBounds.x1 + (c + 0.5) * cellW;
      const cy = arrayBounds.y1 + (r + 0.5) * cellH;
      const pt = { x: cx, y: cy };
      const isShaded =
        solarPos.isDaylight &&
        castShadows.some((shadow) => isPointInPolygon(pt, shadow.polygon));
      if (isShaded) shadedCount++;
      panelCells.push({
        x: arrayBounds.x1 + c * cellW,
        y: arrayBounds.y1 + r * cellH,
        w: cellW,
        h: cellH,
        shaded: isShaded,
      });
    }
  }

  const totalCells = cols * rows;
  const shadedFraction = shadedCount / totalCells;
  // Half-cut bypass diodes reduce string collapse, but partial shade still induces ~1.18x mismatch loss
  const effectiveLossFraction = Math.min(
    1,
    shadedFraction === 0 ? 0 : Math.max(shadedFraction, Math.min(1, shadedFraction * 1.18))
  );

  return {
    panelCells,
    castShadows,
    shadedArrayPct: Math.round(shadedFraction * 100),
    effectiveLossPct: Math.round(effectiveLossFraction * 100),
  };
}

export function runShadingSimulation(
  config: ShadingSimulationConfig,
  selectedSeason: SeasonProfileId,
  selectedHour: number
): ShadingSimulationSnapshot {
  const arrayBounds = computeArrayBounds(config.requiredAreaM2);
  const currentPos = computeSolarPosition(config.latitudeDeg, selectedSeason, selectedHour);
  const currentEval = evaluateArrayShadingAtTime(config, arrayBounds, currentPos);

  // Sample hourly curve across the day (6:00 -> 18:00 every 0.5h) for selected season and annual average
  const hours: number[] = [];
  for (let h = 6; h <= 18; h += 0.5) {
    hours.push(h);
  }

  const seasonalLosses: Record<SeasonProfileId, number> = {
    winter: 0,
    equinox: 0,
    summer: 0,
  };

  let hourlyProfile: HourlyShadingPoint[] = [];

  (['winter', 'equinox', 'summer'] as SeasonProfileId[]).forEach((season) => {
    let weightedLossSum = 0;
    let totalIrradianceWeight = 0;
    const seasonPoints: HourlyShadingPoint[] = [];

    for (const h of hours) {
      const pos = computeSolarPosition(config.latitudeDeg, season, h);
      const irrWeight = pos.isDaylight
        ? Math.max(0, Math.sin(pos.altitudeDeg * DEG_TO_RAD))
        : 0;
      const evalRes = evaluateArrayShadingAtTime(config, arrayBounds, pos);

      if (irrWeight > 0.04) {
        weightedLossSum += irrWeight * (evalRes.effectiveLossPct / 100);
        totalIrradianceWeight += irrWeight;
      }

      if (season === selectedSeason && Number.isInteger(h * 2) && h >= 6 && h <= 18) {
        if (Math.abs(h - Math.round(h)) < 0.01) {
          const potentialPct = Math.round(irrWeight * 100);
          const yieldPct = Math.round(potentialPct * (1 - evalRes.effectiveLossPct / 100));
          seasonPoints.push({
            hour: h,
            hourLabel: formatSolarHour(h),
            altitudeDeg: pos.altitudeDeg,
            azimuthDeg: pos.azimuthDeg,
            clearSkyWeight: potentialPct,
            shadedArrayPct: evalRes.shadedArrayPct,
            effectiveYieldPct: yieldPct,
          });
        }
      }
    }

    seasonalLosses[season] =
      totalIrradianceWeight > 0
        ? Math.min(35, Math.round((weightedLossSum / totalIrradianceWeight) * 100))
        : 0;

    if (season === selectedSeason) {
      hourlyProfile = seasonPoints;
    }
  });

  const annualWeighted = Math.min(
    35,
    Math.round(
      seasonalLosses.winter * SEASON_WEIGHTS.winter +
        seasonalLosses.equinox * SEASON_WEIGHTS.equinox +
        seasonalLosses.summer * SEASON_WEIGHTS.summer
    )
  );

  // Winter Dec 21 noon sun elevation at latitude: 90 - lat - 23.44
  const winterNoonElevDeg = Math.max(15, 90 - config.latitudeDeg - 23.44);
  const winterNoonShadowRatio = Number(
    (1 / Math.tan(winterNoonElevDeg * DEG_TO_RAD)).toFixed(2)
  );

  const panelMountHeightM = config.mountingType === 'elevated' ? 2.1 : 0.35;
  const tallestTankM = config.tanks
    .filter((t) => t.enabled)
    .reduce((acc, t) => Math.max(acc, t.heightM), 1.6);
  const tankEffH = Math.max(0, tallestTankM - panelMountHeightM);
  const neighborEffH = config.neighbor.enabled
    ? Math.max(0, config.neighbor.heightAboveRoofM - panelMountHeightM)
    : 4;

  return {
    solarPos: currentPos,
    arrayBounds,
    panelCells: currentEval.panelCells,
    castShadows: currentEval.castShadows,
    instantShadedPct: currentEval.shadedArrayPct,
    instantEffectiveLossPct: currentEval.effectiveLossPct,
    annualWeightedShadingLossPct: annualWeighted,
    seasonalLosses,
    hourlyProfile,
    winterNoonShadowRatio,
    recommendedTankClearanceM: Number((tankEffH * winterNoonShadowRatio).toFixed(1)),
    recommendedNeighborClearanceM: Number((neighborEffH * winterNoonShadowRatio).toFixed(1)),
  };
}
