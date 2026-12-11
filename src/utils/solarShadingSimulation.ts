export type SeasonProfileId = 'winter' | 'spring' | 'summer' | 'autumn';
export type CardinalDirection4 = 'south' | 'east' | 'west' | 'north';
export type TankShape = 'cylinder' | 'rect';
export type RoofBlockKind =
  | 'water_tank'
  | 'stairwell'
  | 'neighbor_building'
  | 'ac_unit'
  | 'parapet_wall'
  | 'custom_block';

export interface RoofGridBlock {
  id: string;
  gx: number; // Grid column in meters (0..roofWidthM-1, West -> East)
  gy: number; // Grid row in meters (0..roofDepthM-1, North -> South)
  kind: RoofBlockKind;
  heightM: number; // Total height above roof slab in meters
  labelAr?: string;
}

export interface RoofTankObstacle {
  id: string;
  labelAr: string;
  enabled: boolean;
  shape: TankShape;
  xM: number; // Center X from West edge (0..roofWidthM)
  yM: number; // Center Y from North edge (0..roofDepthM)
  widthM: number; // Diameter if cylinder, width along E-W if rect
  depthM: number; // Same as width if cylinder, depth along N-S if rect
  heightM: number; // Total top height above roof slab (includes stand)
  standHeightM: number; // Metal base frame height
}

export interface RoofBulkheadObstacle {
  enabled: boolean;
  labelAr: string;
  xM: number; // Center X from West edge
  yM: number; // Center Y from North edge
  widthM: number;
  depthM: number;
  heightM: number;
}

export interface NeighborBuildingSide {
  enabled: boolean;
  heightAboveRoofM: number;
  distanceM: number;
  coveragePct: number; // 40..100% of facing roof edge
}

export type NeighborBuildings4Sides = Record<CardinalDirection4, NeighborBuildingSide>;

export interface ParapetObstacle {
  enabled: boolean;
  heightM: number;
  sides: Record<CardinalDirection4, boolean>;
}

export interface ShadingSimulationUserState {
  roofWidthM: number;
  roofDepthM: number;
  arrayOffsetXM: number; // Shift from centered X (meters)
  arrayOffsetYM: number; // Shift from default north Y (meters)
  tanks: RoofTankObstacle[];
  bulkhead: RoofBulkheadObstacle;
  neighbors: NeighborBuildings4Sides;
  parapet: ParapetObstacle;
  gridBlocks?: RoofGridBlock[];
  autoSync: boolean;
}

export interface ShadingSimulationConfig extends ShadingSimulationUserState {
  latitudeDeg: number;
  mountingType: 'rooftop' | 'elevated';
  requiredAreaM2: number;
  panelCount: number;
  panelWattage: number;
  panelAzimuthDeg: number;
  panelTiltDeg: number;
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
  kind: 'tank' | 'bulkhead' | 'neighbor' | 'parapet' | 'grid_block';
  polygon: Point2D[];
  shadowLengthM: number;
}

export interface PanelCellSnapshot {
  index: number;
  row: number;
  col: number;
  stringIndex: number;
  x: number;
  y: number;
  w: number;
  h: number;
  shadedSubstrings: number; // 0..3 bypass-diode substrings shaded
  shadedFraction: number; // 0..1
  shaded: boolean;
}

export interface StringShadingDiagnostic {
  stringIndex: number;
  panelCount: number;
  shadedPanelCount: number;
  activatedBypassDiodes: number;
  totalBypassDiodes: number;
  stringLossPct: number;
  status: 'optimal' | 'bypass_active' | 'string_collapse';
}

export interface HourlyShadingPoint {
  hour: number;
  hourLabel: string;
  altitudeDeg: number;
  azimuthDeg: number;
  clearSkyWeight: number;
  shadedArrayPct: number;
  electricalLossPct: number;
  effectiveYieldPct: number;
}

export interface ShadingSourceAttribution {
  source: 'tanks' | 'parapet' | 'bulkhead' | 'neighbors' | 'grid_blocks';
  labelAr: string;
  instantShadedPct: number;
  annualWeightedLossPct: number;
  sharePct: number;
  maxWinterShadowM: number;
}

export interface SeasonalDetail {
  season: SeasonProfileId;
  labelAr: string;
  shortAr: string;
  dateHintAr: string;
  noonAltitudeDeg: number;
  shadowMultiplier: number;
  geometricShadedPct: number;
  electricalLossPct: number;
  irradianceWeightPct: number;
  daylightHours: number;
}

export interface ShadingSimulationSnapshot {
  solarPos: SolarPosition;
  arrayBounds: { x1: number; y1: number; x2: number; y2: number };
  panelRows: number;
  panelCols: number;
  numberOfStrings: number;
  panelCells: PanelCellSnapshot[];
  stringDiagnostics: StringShadingDiagnostic[];
  castShadows: CastShadowShape[];
  instantShadedPct: number; // Geometric shaded area %
  instantEffectiveLossPct: number; // Electrical loss % with strings & bypass diodes
  annualWeightedShadingLossPct: number;
  seasonalLosses: Record<SeasonProfileId, number>;
  seasonalDetails: SeasonalDetail[];
  sourceBreakdown: ShadingSourceAttribution[];
  clearWindowSummaryAr: string;
  hourlyProfile: HourlyShadingPoint[];
  winterNoonShadowRatio: number;
  recommendedTankClearanceM: number;
  recommendedBulkheadClearanceM: number;
  recommendedNeighborClearanceM: number;
}

export const DEFAULT_ROOF_WIDTH_M = 14;
export const DEFAULT_ROOF_DEPTH_M = 12;

export function createDefaultTanks(): RoofTankObstacle[] {
  return [
    {
      id: 'tank-1',
      labelAr: 'خزان مياه 1 (2 م³)',
      enabled: true,
      shape: 'cylinder',
      xM: 3.4,
      yM: 8.8,
      widthM: 1.5,
      depthM: 1.5,
      heightM: 2.0,
      standHeightM: 0.4,
    },
    {
      id: 'tank-2',
      labelAr: 'سخان شمسي / خزان 2',
      enabled: true,
      shape: 'rect',
      xM: 10.6,
      yM: 8.9,
      widthM: 1.9,
      depthM: 1.5,
      heightM: 1.8,
      standHeightM: 0.35,
    },
  ];
}

export function createDefaultBulkhead(): RoofBulkheadObstacle {
  return {
    enabled: true,
    labelAr: 'بيت الدرج / المصعد',
    xM: 11.7,
    yM: 2.2,
    widthM: 3.1,
    depthM: 2.9,
    heightM: 2.8,
  };
}

export function createDefaultNeighbors(): NeighborBuildings4Sides {
  return {
    south: { enabled: true, heightAboveRoofM: 4.5, distanceM: 5.5, coveragePct: 90 },
    east: { enabled: false, heightAboveRoofM: 3.5, distanceM: 4.5, coveragePct: 80 },
    west: { enabled: false, heightAboveRoofM: 3.5, distanceM: 4.5, coveragePct: 80 },
    north: { enabled: false, heightAboveRoofM: 4.0, distanceM: 5.0, coveragePct: 80 },
  };
}

export function createDefaultParapet(): ParapetObstacle {
  return {
    enabled: true,
    heightM: 0.95,
    sides: {
      south: true,
      east: true,
      west: true,
      north: true,
    },
  };
}

export function createSampleRoofGridBlocks(
  preset: 'jordan_typical' | 'dense_obstacles' | 'empty',
  roofWidthM = DEFAULT_ROOF_WIDTH_M,
  roofDepthM = DEFAULT_ROOF_DEPTH_M
): RoofGridBlock[] {
  if (preset === 'empty') return [];

  const blocks: RoofGridBlock[] = [];
  const southRow = Math.max(2, roofDepthM - 2);
  const tankCol1 = Math.max(1, Math.min(roofWidthM - 2, 2));
  const tankCol2 = Math.max(1, Math.min(roofWidthM - 2, Math.floor(roofWidthM * 0.72)));

  // Water tank cluster near South edge (typical Jordanian roof)
  blocks.push({
    id: `blk-${tankCol1}-${southRow}`,
    gx: tankCol1,
    gy: southRow,
    kind: 'water_tank',
    heightM: 2.0,
    labelAr: 'خزان مياه',
  });
  blocks.push({
    id: `blk-${tankCol1 + 1}-${southRow}`,
    gx: tankCol1 + 1,
    gy: southRow,
    kind: 'water_tank',
    heightM: 2.0,
    labelAr: 'خزان مياه',
  });
  blocks.push({
    id: `blk-${tankCol2}-${southRow}`,
    gx: tankCol2,
    gy: southRow,
    kind: 'ac_unit',
    heightM: 1.5,
    labelAr: 'سخان / مكيف',
  });

  // Stairwell room (غرفة الدرج) on North-East corner
  const stairX = Math.max(2, roofWidthM - 3);
  for (let dx = 0; dx < 2; dx++) {
    for (let dy = 0; dy < 2; dy++) {
      blocks.push({
        id: `blk-${stairX + dx}-${dy}`,
        gx: stairX + dx,
        gy: dy,
        kind: 'stairwell',
        heightM: 3.0,
        labelAr: 'غرفة الدرج',
      });
    }
  }

  if (preset === 'dense_obstacles') {
    const midCol = Math.floor(roofWidthM / 2);
    blocks.push({
      id: `blk-${midCol}-${southRow}`,
      gx: midCol,
      gy: southRow,
      kind: 'water_tank',
      heightM: 2.3,
      labelAr: 'خزان مياه إضافي',
    });
    // Adjacent neighboring building edge on South-West boundary
    for (let x = 0; x < Math.min(4, roofWidthM); x++) {
      blocks.push({
        id: `blk-${x}-${roofDepthM - 1}`,
        gx: x,
        gy: roofDepthM - 1,
        kind: 'neighbor_building',
        heightM: 5.5,
        labelAr: 'بناء مجاور',
      });
    }
    // South parapet wall blocks
    for (let x = 4; x < roofWidthM; x++) {
      if (x % 2 === 0 && !blocks.some((b) => b.gx === x && b.gy === roofDepthM - 1)) {
        blocks.push({
          id: `blk-${x}-${roofDepthM - 1}`,
          gx: x,
          gy: roofDepthM - 1,
          kind: 'parapet_wall',
          heightM: 1.35,
          labelAr: 'تصوينة جنوبية',
        });
      }
    }
  }

  return blocks;
}

export function createDefaultShadingState(): ShadingSimulationUserState {
  return {
    roofWidthM: DEFAULT_ROOF_WIDTH_M,
    roofDepthM: DEFAULT_ROOF_DEPTH_M,
    arrayOffsetXM: -0.9,
    arrayOffsetYM: 0,
    tanks: createDefaultTanks(),
    bulkhead: createDefaultBulkhead(),
    neighbors: createDefaultNeighbors(),
    parapet: createDefaultParapet(),
    gridBlocks: [],
    autoSync: true,
  };
}

export type ShadingPresetId = 'standard_amman' | 'dense_urban' | 'open_roof' | 'aqaba_coastal';

export function createPresetShadingState(presetId: ShadingPresetId): ShadingSimulationUserState {
  const base = createDefaultShadingState();
  if (presetId === 'open_roof') {
    return {
      ...base,
      arrayOffsetXM: 0,
      arrayOffsetYM: 0,
      tanks: base.tanks.map((t) => ({ ...t, enabled: false })),
      bulkhead: { ...base.bulkhead, enabled: false },
      neighbors: {
        south: { enabled: false, heightAboveRoofM: 3, distanceM: 6, coveragePct: 80 },
        east: { enabled: false, heightAboveRoofM: 3, distanceM: 6, coveragePct: 80 },
        west: { enabled: false, heightAboveRoofM: 3, distanceM: 6, coveragePct: 80 },
        north: { enabled: false, heightAboveRoofM: 3, distanceM: 6, coveragePct: 80 },
      },
      parapet: { ...base.parapet, enabled: false, heightM: 0.4 },
    };
  }

  if (presetId === 'dense_urban') {
    return {
      ...base,
      arrayOffsetXM: -0.5,
      tanks: [
        {
          id: 'tank-1',
          labelAr: 'خزان مياه 1',
          enabled: true,
          shape: 'cylinder',
          xM: 3.1,
          yM: 8.2,
          widthM: 1.6,
          depthM: 1.6,
          heightM: 2.2,
          standHeightM: 0.5,
        },
        {
          id: 'tank-2',
          labelAr: 'خزان مياه 2',
          enabled: true,
          shape: 'cylinder',
          xM: 6.2,
          yM: 9.0,
          widthM: 1.5,
          depthM: 1.5,
          heightM: 2.0,
          standHeightM: 0.4,
        },
        {
          id: 'tank-3',
          labelAr: 'سخان شمسي',
          enabled: true,
          shape: 'rect',
          xM: 10.6,
          yM: 8.6,
          widthM: 2.0,
          depthM: 1.5,
          heightM: 1.9,
          standHeightM: 0.4,
        },
      ],
      bulkhead: {
        enabled: true,
        labelAr: 'بيت الدرج والمصعد',
        xM: 11.4,
        yM: 2.3,
        widthM: 3.4,
        depthM: 3.2,
        heightM: 3.3,
      },
      neighbors: {
        south: { enabled: true, heightAboveRoofM: 7.5, distanceM: 4.0, coveragePct: 95 },
        east: { enabled: true, heightAboveRoofM: 5.5, distanceM: 3.5, coveragePct: 85 },
        west: { enabled: true, heightAboveRoofM: 4.5, distanceM: 4.0, coveragePct: 80 },
        north: { enabled: false, heightAboveRoofM: 4.0, distanceM: 6.0, coveragePct: 75 },
      },
      parapet: {
        enabled: true,
        heightM: 1.15,
        sides: { south: true, east: true, west: true, north: true },
      },
    };
  }

  if (presetId === 'aqaba_coastal') {
    return {
      ...base,
      roofWidthM: 16,
      roofDepthM: 13,
      arrayOffsetXM: -0.6,
      tanks: [
        {
          id: 'tank-1',
          labelAr: 'خزان مياه معزول 1',
          enabled: true,
          shape: 'cylinder',
          xM: 4.0,
          yM: 9.8,
          widthM: 1.7,
          depthM: 1.7,
          heightM: 2.1,
          standHeightM: 0.5,
        },
        {
          id: 'tank-2',
          labelAr: 'وحدة تبريد / تكييف',
          enabled: true,
          shape: 'rect',
          xM: 12.2,
          yM: 9.6,
          widthM: 2.2,
          depthM: 1.5,
          heightM: 1.5,
          standHeightM: 0.25,
        },
      ],
      neighbors: {
        south: { enabled: true, heightAboveRoofM: 3.5, distanceM: 7.0, coveragePct: 85 },
        east: { enabled: false, heightAboveRoofM: 3.0, distanceM: 6.0, coveragePct: 80 },
        west: { enabled: false, heightAboveRoofM: 3.0, distanceM: 6.0, coveragePct: 80 },
        north: { enabled: false, heightAboveRoofM: 3.0, distanceM: 6.0, coveragePct: 80 },
      },
    };
  }

  return base;
}

export const SEASON_METADATA: Array<{
  id: SeasonProfileId;
  labelAr: string;
  shortAr: string;
  dateHintAr: string;
  declinationDeg: number;
  irradianceWeight: number;
  daylightHours: number;
}> = [
  {
    id: 'winter',
    labelAr: 'الشتاء (21 كانون الأول)',
    shortAr: 'الشتاء',
    dateHintAr: 'الانقلاب الشتوي · أطول ظل',
    declinationDeg: -23.44,
    irradianceWeight: 0.18,
    daylightHours: 10.1,
  },
  {
    id: 'spring',
    labelAr: 'الربيع (آذار / نيسان)',
    shortAr: 'الربيع',
    dateHintAr: 'اعتدال ربيعي',
    declinationDeg: 4.2,
    irradianceWeight: 0.27,
    daylightHours: 12.4,
  },
  {
    id: 'summer',
    labelAr: 'الصيف (21 حزيران)',
    shortAr: 'الصيف',
    dateHintAr: 'الانقلاب الصيفي · أعلى شمس',
    declinationDeg: 23.44,
    irradianceWeight: 0.34,
    daylightHours: 14.2,
  },
  {
    id: 'autumn',
    labelAr: 'الخريف (أيلول / تشرين)',
    shortAr: 'الخريف',
    dateHintAr: 'اعتدال خريفي',
    declinationDeg: -3.2,
    irradianceWeight: 0.21,
    daylightHours: 11.8,
  },
];

const SEASON_DECLINATION_DEG: Record<SeasonProfileId, number> = {
  winter: -23.44,
  spring: 4.2,
  summer: 23.44,
  autumn: -3.2,
};

const SEASON_WEIGHTS: Record<SeasonProfileId, number> = {
  winter: 0.18,
  spring: 0.27,
  summer: 0.34,
  autumn: 0.21,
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
  const decDeg = SEASON_DECLINATION_DEG[season] ?? 0;
  const decRad = decDeg * DEG_TO_RAD;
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

function projectShadowPolygon(
  footprint: Point2D[],
  effectiveHeightM: number,
  solarPos: SolarPosition
): { polygon: Point2D[]; shadowLengthM: number } | null {
  if (!solarPos.isDaylight || effectiveHeightM <= 0.05) return null;

  const altRad = Math.max(5, solarPos.altitudeDeg) * DEG_TO_RAD;
  const rawLength = effectiveHeightM / Math.tan(altRad);
  const shadowLengthM = Math.min(34, rawLength);
  const azRad = solarPos.azimuthDeg * DEG_TO_RAD;

  // Coordinates: X = West->East (+x East), Y = North->South (+y South)
  // Sun azimuth 180° (South, +y) casts shadow toward North (-y)
  // Sun azimuth 90° (East, +x) casts shadow toward West (-x)
  const dx = -shadowLengthM * Math.sin(azRad);
  const dy = shadowLengthM * Math.cos(azRad);

  const shifted: Point2D[] = footprint.map((p) => ({ x: p.x + dx, y: p.y + dy }));
  return {
    polygon: convexHull([...footprint, ...shifted]),
    shadowLengthM: Number(rawLength.toFixed(2)),
  };
}

function projectRectShadow(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  effectiveHeightM: number,
  solarPos: SolarPosition
) {
  return projectShadowPolygon(
    [
      { x: x1, y: y1 },
      { x: x2, y: y1 },
      { x: x2, y: y2 },
      { x: x1, y: y2 },
    ],
    effectiveHeightM,
    solarPos
  );
}

function projectCircleShadow(
  cx: number,
  cy: number,
  radius: number,
  effectiveHeightM: number,
  solarPos: SolarPosition
) {
  const pts: Point2D[] = [];
  const segs = 12;
  for (let i = 0; i < segs; i++) {
    const theta = (i / segs) * Math.PI * 2;
    pts.push({
      x: cx + Math.cos(theta) * radius,
      y: cy + Math.sin(theta) * radius,
    });
  }
  return projectShadowPolygon(pts, effectiveHeightM, solarPos);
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

export function computeArrayBounds(
  requiredAreaM2: number,
  roofWidthM = DEFAULT_ROOF_WIDTH_M,
  roofDepthM = DEFAULT_ROOF_DEPTH_M,
  offsetXM = 0,
  offsetYM = 0
): {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
} {
  const maxUsableW = Math.max(4.0, roofWidthM - 1.4);
  const maxUsableD = Math.max(3.0, roofDepthM - 2.6);
  const clampedArea = Math.max(12, Math.min(maxUsableW * maxUsableD * 0.85, requiredAreaM2 || 34));

  const width = Math.max(3.8, Math.min(maxUsableW, Math.sqrt(clampedArea * 1.45)));
  const depth = Math.max(2.6, Math.min(maxUsableD, clampedArea / width));

  const rawX1 = (roofWidthM - width) / 2 + offsetXM;
  const rawY1 = 1.5 + offsetYM;

  const x1 = Number(Math.max(0.5, Math.min(roofWidthM - width - 0.5, rawX1)).toFixed(2));
  const y1 = Number(Math.max(0.5, Math.min(roofDepthM - depth - 0.5, rawY1)).toFixed(2));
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

  const tiltRad = Math.max(5, Math.min(45, config.panelTiltDeg || 25)) * DEG_TO_RAD;
  const baseMountH = config.mountingType === 'elevated' ? 2.1 : 0.35;
  const tiltEffectiveMidLift = config.mountingType === 'elevated' ? 0.22 : 0.35 * Math.sin(tiltRad);
  const panelMountHeightM = baseMountH + tiltEffectiveMidLift;
  const shapes: CastShadowShape[] = [];
  const roofW = config.roofWidthM;
  const roofD = config.roofDepthM;

  // 1. Water tanks / solar water heaters on the roof
  for (const tank of config.tanks) {
    if (!tank.enabled) continue;
    const effH = Math.max(0, tank.heightM - panelMountHeightM);
    const proj =
      tank.shape === 'cylinder'
        ? projectCircleShadow(tank.xM, tank.yM, tank.widthM / 2, effH, solarPos)
        : projectRectShadow(
            tank.xM - tank.widthM / 2,
            tank.yM - tank.depthM / 2,
            tank.xM + tank.widthM / 2,
            tank.yM + tank.depthM / 2,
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

  // 2. Stairwell / Elevator Bulkhead
  if (config.bulkhead.enabled) {
    const bh = config.bulkhead;
    const effH = Math.max(0, bh.heightM - panelMountHeightM);
    const proj = projectRectShadow(
      bh.xM - bh.widthM / 2,
      bh.yM - bh.depthM / 2,
      bh.xM + bh.widthM / 2,
      bh.yM + bh.depthM / 2,
      effH,
      solarPos
    );
    if (proj) {
      shapes.push({
        obstacleId: 'roof-bulkhead',
        labelAr: bh.labelAr,
        kind: 'bulkhead',
        polygon: proj.polygon,
        shadowLengthM: proj.shadowLengthM,
      });
    }
  }

  // 3. Adjacent buildings from all 4 cardinal directions (N, S, E, W)
  const dirMeta: Array<{
    dir: CardinalDirection4;
    labelAr: string;
  }> = [
    { dir: 'south', labelAr: 'بناء مجاور (جنوب)' },
    { dir: 'east', labelAr: 'بناء مجاور (شرق)' },
    { dir: 'west', labelAr: 'بناء مجاور (غرب)' },
    { dir: 'north', labelAr: 'بناء مجاور (شمال)' },
  ];

  for (const { dir, labelAr } of dirMeta) {
    const nb = config.neighbors[dir];
    if (!nb || !nb.enabled) continue;
    const effH = Math.max(0, nb.heightAboveRoofM - panelMountHeightM);
    const dist = Math.max(0.8, nb.distanceM);
    const cov = Math.max(0.35, Math.min(1, (nb.coveragePct ?? 85) / 100));
    const buildingDepth = 4.2;

    let rect: [number, number, number, number];
    if (dir === 'south') {
      const span = roofW * cov;
      const margin = (roofW - span) / 2;
      rect = [margin, roofD + dist, roofW - margin, roofD + dist + buildingDepth];
    } else if (dir === 'north') {
      const span = roofW * cov;
      const margin = (roofW - span) / 2;
      rect = [margin, -dist - buildingDepth, roofW - margin, -dist];
    } else if (dir === 'east') {
      const span = roofD * cov;
      const margin = (roofD - span) / 2;
      rect = [roofW + dist, margin, roofW + dist + buildingDepth, roofD - margin];
    } else {
      const span = roofD * cov;
      const margin = (roofD - span) / 2;
      rect = [-dist - buildingDepth, margin, -dist, roofD - margin];
    }

    const proj = projectRectShadow(rect[0], rect[1], rect[2], rect[3], effH, solarPos);
    if (proj) {
      shapes.push({
        obstacleId: `neighbor-${dir}`,
        labelAr,
        kind: 'neighbor',
        polygon: proj.polygon,
        shadowLengthM: proj.shadowLengthM,
      });
    }
  }

  // 4. Roof parapet walls (selectable per side)
  if (config.parapet.enabled) {
    const effH = Math.max(0, config.parapet.heightM - panelMountHeightM);
    if (effH > 0.05) {
      const parapetEdges: Array<{
        dir: CardinalDirection4;
        id: string;
        rect: [number, number, number, number];
      }> = [
        { dir: 'south', id: 'parapet-south', rect: [0, roofD - 0.22, roofW, roofD] },
        { dir: 'east', id: 'parapet-east', rect: [roofW - 0.22, 0, roofW, roofD] },
        { dir: 'west', id: 'parapet-west', rect: [0, 0, 0.22, roofD] },
        { dir: 'north', id: 'parapet-north', rect: [0, 0, roofW, 0.22] },
      ];
      for (const edge of parapetEdges) {
        if (!config.parapet.sides[edge.dir]) continue;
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
            labelAr: 'تصوينة السطح',
            kind: 'parapet',
            polygon: proj.polygon,
            shadowLengthM: proj.shadowLengthM,
          });
        }
      }
    }
  }

  // 5. User-drawn Roof Grid Blocks (1m x 1m painted obstacles: water tanks, stairwell rooms, AC units, walls)
  if (config.gridBlocks && config.gridBlocks.length > 0) {
    for (const block of config.gridBlocks) {
      const effH = Math.max(0, block.heightM - panelMountHeightM);
      if (effH <= 0.05) continue;
      const proj =
        block.kind === 'water_tank'
          ? projectCircleShadow(block.gx + 0.5, block.gy + 0.5, 0.46, effH, solarPos)
          : projectRectShadow(
              block.gx,
              block.gy,
              block.gx + 1,
              block.gy + 1,
              effH,
              solarPos
            );
      if (proj) {
        shapes.push({
          obstacleId: block.id,
          labelAr: block.labelAr ?? 'كتلة مرسومة',
          kind: 'grid_block',
          polygon: proj.polygon,
          shadowLengthM: proj.shadowLengthM,
        });
      }
    }
  }

  return shapes;
}

function determinePanelGrid(
  panelCount: number,
  arrayBounds: { x1: number; y1: number; x2: number; y2: number }
): { rows: number; cols: number; numberOfStrings: number } {
  const count = Math.max(4, Math.min(120, Math.round(panelCount || 10)));
  const aspect = (arrayBounds.x2 - arrayBounds.x1) / Math.max(0.5, arrayBounds.y2 - arrayBounds.y1);

  const rows = Math.max(2, Math.min(6, Math.round(Math.sqrt(count / Math.max(0.7, aspect)))));
  const cols = Math.max(2, Math.min(16, Math.ceil(count / rows)));
  const numberOfStrings = count <= 10 ? 1 : count <= 22 ? 2 : count <= 42 ? 3 : 4;

  return { rows, cols, numberOfStrings };
}

function evaluateArrayShadingAtTime(
  config: ShadingSimulationConfig,
  arrayBounds: { x1: number; y1: number; x2: number; y2: number },
  solarPos: SolarPosition
) {
  const { rows, cols, numberOfStrings } = determinePanelGrid(config.panelCount, arrayBounds);
  const cellW = (arrayBounds.x2 - arrayBounds.x1) / cols;
  const cellH = (arrayBounds.y2 - arrayBounds.y1) / rows;
  const castShadows = buildObstacleShadowShapes(config, solarPos);

  const totalPanels = rows * cols;
  const panelsPerString = Math.max(1, Math.ceil(totalPanels / numberOfStrings));
  const panelCells: PanelCellSnapshot[] = [];

  let totalSubstringsShaded = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const stringIndex = Math.min(numberOfStrings - 1, Math.floor(idx / panelsPerString));
      const x = arrayBounds.x1 + c * cellW;
      const y = arrayBounds.y1 + r * cellH;

      // Test 3 longitudinal bypass-diode substrings inside each PV module
      let shadedSubstrings = 0;
      if (solarPos.isDaylight && castShadows.length > 0) {
        for (let s = 0; s < 3; s++) {
          const sx = x + ((s + 0.5) / 3) * cellW;
          const sy = y + 0.5 * cellH;
          const pt = { x: sx, y: sy };
          if (castShadows.some((shadow) => isPointInPolygon(pt, shadow.polygon))) {
            shadedSubstrings++;
          }
        }
      }

      totalSubstringsShaded += shadedSubstrings;
      panelCells.push({
        index: idx,
        row: r,
        col: c,
        stringIndex,
        x,
        y,
        w: cellW,
        h: cellH,
        shadedSubstrings,
        shadedFraction: Number((shadedSubstrings / 3).toFixed(2)),
        shaded: shadedSubstrings > 0,
      });
    }
  }

  // Group into strings & compute bypass-diode electrical loss per string
  const stringDiagnostics: StringShadingDiagnostic[] = [];
  let totalElectricalLossSum = 0;

  for (let sIdx = 0; sIdx < numberOfStrings; sIdx++) {
    const strPanels = panelCells.filter((p) => p.stringIndex === sIdx);
    const pCount = strPanels.length;
    if (pCount === 0) continue;

    const totalDiodes = pCount * 3;
    const activatedDiodes = strPanels.reduce((acc, p) => acc + p.shadedSubstrings, 0);
    const shadedPanelCount = strPanels.filter((p) => p.shaded).length;

    // Electrical Physics:
    // - Each activated bypass diode drops 1/3 of a panel + ~0.04 voltage-drop penalty.
    // - If > 38% of substrings in a series string are bypassed, string Vmpp falls near MPPT min floor -> steep mismatch collapse!
    const rawDiodeFraction = activatedDiodes / totalDiodes;
    let stringLossFraction = 0;
    let status: StringShadingDiagnostic['status'] = 'optimal';

    if (activatedDiodes > 0) {
      const diodeForwardPenalty = Math.min(0.12, activatedDiodes * 0.008);
      if (rawDiodeFraction > 0.38) {
        // String voltage drops below inverter MPPT window
        stringLossFraction = Math.min(1, 0.45 + rawDiodeFraction * 0.65);
        status = 'string_collapse';
      } else {
        stringLossFraction = Math.min(1, rawDiodeFraction * 1.15 + diodeForwardPenalty);
        status = 'bypass_active';
      }
    }

    totalElectricalLossSum += stringLossFraction * pCount;
    stringDiagnostics.push({
      stringIndex: sIdx + 1,
      panelCount: pCount,
      shadedPanelCount,
      activatedBypassDiodes: activatedDiodes,
      totalBypassDiodes: totalDiodes,
      stringLossPct: Math.round(stringLossFraction * 100),
      status,
    });
  }

  const totalSubstrings = totalPanels * 3;
  const geometricShadedFraction = totalSubstrings > 0 ? totalSubstringsShaded / totalSubstrings : 0;
  const electricalLossFraction = totalPanels > 0 ? totalElectricalLossSum / totalPanels : 0;

  return {
    rows,
    cols,
    numberOfStrings,
    panelCells,
    stringDiagnostics,
    castShadows,
    shadedArrayPct: Math.round(geometricShadedFraction * 100),
    effectiveLossPct: Math.round(Math.min(1, electricalLossFraction) * 100),
  };
}

function mapCastKindToSource(
  kind: CastShadowShape['kind']
): ShadingSourceAttribution['source'] {
  if (kind === 'tank') return 'tanks';
  if (kind === 'parapet') return 'parapet';
  if (kind === 'bulkhead') return 'bulkhead';
  if (kind === 'neighbor') return 'neighbors';
  return 'grid_blocks';
}

const SOURCE_LABELS: Record<ShadingSourceAttribution['source'], string> = {
  neighbors: 'الأبنية المجاورة',
  tanks: 'خزانات المياه والسخانات',
  bulkhead: 'بيت الدرج والمصعد',
  parapet: 'التصوينة (ستارة السطح)',
  grid_blocks: 'كتل الشبكة المرسومة',
};

function computeSourceShadedFraction(
  panelCells: PanelCellSnapshot[],
  castShadows: CastShadowShape[],
  source: ShadingSourceAttribution['source']
): number {
  const sourceShadows = castShadows.filter((sh) => mapCastKindToSource(sh.kind) === source);
  if (sourceShadows.length === 0 || panelCells.length === 0) return 0;

  let shadedHits = 0;
  const totalChecks = panelCells.length * 3;
  for (const cell of panelCells) {
    for (let s = 0; s < 3; s++) {
      const pt = { x: cell.x + ((s + 0.5) / 3) * cell.w, y: cell.y + 0.5 * cell.h };
      if (sourceShadows.some((shadow) => isPointInPolygon(pt, shadow.polygon))) {
        shadedHits++;
      }
    }
  }
  return totalChecks > 0 ? shadedHits / totalChecks : 0;
}

export function runShadingSimulation(
  config: ShadingSimulationConfig,
  selectedSeason: SeasonProfileId,
  selectedHour: number
): ShadingSimulationSnapshot {
  const arrayBounds = computeArrayBounds(
    config.requiredAreaM2,
    config.roofWidthM,
    config.roofDepthM,
    config.arrayOffsetXM,
    config.arrayOffsetYM
  );
  const currentPos = computeSolarPosition(config.latitudeDeg, selectedSeason, selectedHour);
  const currentEval = evaluateArrayShadingAtTime(config, arrayBounds, currentPos);

  const hours: number[] = [];
  for (let h = 6; h <= 18; h += 0.5) {
    hours.push(h);
  }

  const seasonalLosses: Record<SeasonProfileId, number> = {
    winter: 0,
    spring: 0,
    summer: 0,
    autumn: 0,
  };
  const seasonalGeometricPct: Record<SeasonProfileId, number> = {
    winter: 0,
    spring: 0,
    summer: 0,
    autumn: 0,
  };

  let hourlyProfile: HourlyShadingPoint[] = [];

  const sourceList: ShadingSourceAttribution['source'][] = [
    'neighbors',
    'tanks',
    'bulkhead',
    'parapet',
    'grid_blocks',
  ];
  const annualSourceWeightedSums: Record<ShadingSourceAttribution['source'], number> = {
    neighbors: 0,
    tanks: 0,
    bulkhead: 0,
    parapet: 0,
    grid_blocks: 0,
  };

  (['winter', 'spring', 'summer', 'autumn'] as SeasonProfileId[]).forEach((season) => {
    let weightedLossSum = 0;
    let weightedGeomSum = 0;
    let totalIrradianceWeight = 0;
    const seasonSourceSum: Record<ShadingSourceAttribution['source'], number> = {
      neighbors: 0,
      tanks: 0,
      bulkhead: 0,
      parapet: 0,
      grid_blocks: 0,
    };
    const seasonPoints: HourlyShadingPoint[] = [];

    for (const h of hours) {
      const pos = computeSolarPosition(config.latitudeDeg, season, h);
      const irrWeight = pos.isDaylight
        ? Math.max(0, Math.sin(pos.altitudeDeg * DEG_TO_RAD))
        : 0;
      const evalRes = evaluateArrayShadingAtTime(config, arrayBounds, pos);

      if (irrWeight > 0.04) {
        weightedLossSum += irrWeight * (evalRes.effectiveLossPct / 100);
        weightedGeomSum += irrWeight * (evalRes.shadedArrayPct / 100);
        totalIrradianceWeight += irrWeight;

        for (const src of sourceList) {
          const frac = computeSourceShadedFraction(evalRes.panelCells, evalRes.castShadows, src);
          seasonSourceSum[src] += irrWeight * frac;
        }
      }

      if (season === selectedSeason && Math.abs(h - Math.round(h)) < 0.01) {
        const potentialPct = Math.round(irrWeight * 100);
        const yieldPct = Math.round(potentialPct * (1 - evalRes.effectiveLossPct / 100));
        seasonPoints.push({
          hour: h,
          hourLabel: formatSolarHour(h),
          altitudeDeg: pos.altitudeDeg,
          azimuthDeg: pos.azimuthDeg,
          clearSkyWeight: potentialPct,
          shadedArrayPct: evalRes.shadedArrayPct,
          electricalLossPct: evalRes.effectiveLossPct,
          effectiveYieldPct: yieldPct,
        });
      }
    }

    seasonalLosses[season] =
      totalIrradianceWeight > 0
        ? Math.min(45, Number(((weightedLossSum / totalIrradianceWeight) * 100).toFixed(1)))
        : 0;
    seasonalGeometricPct[season] =
      totalIrradianceWeight > 0
        ? Math.min(45, Number(((weightedGeomSum / totalIrradianceWeight) * 100).toFixed(1)))
        : 0;

    for (const src of sourceList) {
      const seasonSrcFraction =
        totalIrradianceWeight > 0 ? seasonSourceSum[src] / totalIrradianceWeight : 0;
      annualSourceWeightedSums[src] += seasonSrcFraction * SEASON_WEIGHTS[season];
    }

    if (season === selectedSeason) {
      hourlyProfile = seasonPoints;
    }
  });

  const annualWeighted = Math.min(
    45,
    Number(
      (
        seasonalLosses.winter * SEASON_WEIGHTS.winter +
        seasonalLosses.spring * SEASON_WEIGHTS.spring +
        seasonalLosses.summer * SEASON_WEIGHTS.summer +
        seasonalLosses.autumn * SEASON_WEIGHTS.autumn
      ).toFixed(1)
    )
  );

  // Winter Dec 21 noon sun elevation at latitude: 90 - lat - 23.44
  const winterNoonElevDeg = Math.max(15, 90 - config.latitudeDeg - 23.44);
  const winterNoonShadowRatio = Number(
    (1 / Math.tan(winterNoonElevDeg * DEG_TO_RAD)).toFixed(2)
  );

  const seasonalDetails: SeasonalDetail[] = SEASON_METADATA.map((meta) => {
    const noonPos = computeSolarPosition(config.latitudeDeg, meta.id, 12);
    const noonAlt = Math.max(10, noonPos.altitudeDeg);
    return {
      season: meta.id,
      labelAr: meta.labelAr,
      shortAr: meta.shortAr,
      dateHintAr: meta.dateHintAr,
      noonAltitudeDeg: Number(noonAlt.toFixed(1)),
      shadowMultiplier: Number((1 / Math.tan(noonAlt * DEG_TO_RAD)).toFixed(2)),
      geometricShadedPct: seasonalGeometricPct[meta.id],
      electricalLossPct: seasonalLosses[meta.id],
      irradianceWeightPct: Math.round(meta.irradianceWeight * 100),
      daylightHours: meta.daylightHours,
    };
  });

  const panelMountHeightM = config.mountingType === 'elevated' ? 2.1 : 0.35;
  const tallestTankM = config.tanks
    .filter((t) => t.enabled)
    .reduce((acc, t) => Math.max(acc, t.heightM), 1.6);
  const tankEffH = Math.max(0, tallestTankM - panelMountHeightM);
  const bulkheadEffH = config.bulkhead.enabled
    ? Math.max(0, config.bulkhead.heightM - panelMountHeightM)
    : 2.5;
  const maxNeighborH = (['south', 'east', 'west', 'north'] as CardinalDirection4[])
    .filter((d) => config.neighbors[d].enabled)
    .reduce((acc, d) => Math.max(acc, config.neighbors[d].heightAboveRoofM), 4);
  const neighborEffH = Math.max(0, maxNeighborH - panelMountHeightM);
  const parapetEffH = config.parapet.enabled
    ? Math.max(0, config.parapet.heightM - panelMountHeightM)
    : 0;
  const gridBlockEffH = (config.gridBlocks ?? []).reduce(
    (acc, b) => Math.max(acc, Math.max(0, b.heightM - panelMountHeightM)),
    0
  );

  const maxShadowBySource: Record<ShadingSourceAttribution['source'], number> = {
    neighbors: Number((neighborEffH * winterNoonShadowRatio).toFixed(1)),
    tanks: Number((tankEffH * winterNoonShadowRatio).toFixed(1)),
    bulkhead: Number((bulkheadEffH * winterNoonShadowRatio).toFixed(1)),
    parapet: Number((parapetEffH * winterNoonShadowRatio).toFixed(1)),
    grid_blocks: Number((gridBlockEffH * winterNoonShadowRatio).toFixed(1)),
  };

  const totalSourceRawSum = sourceList.reduce((acc, s) => acc + annualSourceWeightedSums[s], 0);
  const sourceBreakdown: ShadingSourceAttribution[] = sourceList
    .map((src) => {
      const instantPct = Math.round(
        computeSourceShadedFraction(currentEval.panelCells, currentEval.castShadows, src) * 100
      );
      const weightedShare =
        totalSourceRawSum > 0.001
          ? Math.round((annualSourceWeightedSums[src] / totalSourceRawSum) * 100)
          : 0;
      const estimatedLossPct =
        totalSourceRawSum > 0.001
          ? Number(((annualSourceWeightedSums[src] / totalSourceRawSum) * annualWeighted).toFixed(1))
          : 0;
      return {
        source: src,
        labelAr: SOURCE_LABELS[src],
        instantShadedPct: instantPct,
        annualWeightedLossPct: estimatedLossPct,
        sharePct: weightedShare,
        maxWinterShadowM: maxShadowBySource[src],
      };
    })
    .filter((item) => item.sharePct > 0 || item.instantShadedPct > 0)
    .sort((a, b) => b.sharePct - a.sharePct);

  const clearHours = hourlyProfile.filter((pt) => pt.electricalLossPct <= 3 && pt.clearSkyWeight >= 20);
  const clearWindowSummaryAr =
    clearHours.length >= 2
      ? `${clearHours[0].hourLabel} – ${clearHours[clearHours.length - 1].hourLabel} (${clearHours.length} ساعات صافية)`
      : clearHours.length === 1
        ? `${clearHours[0].hourLabel} فقط بدون تظليل`
        : 'تظليل جزئي ممتد طوال ساعات الذروة';

  return {
    solarPos: currentPos,
    arrayBounds,
    panelRows: currentEval.rows,
    panelCols: currentEval.cols,
    numberOfStrings: currentEval.numberOfStrings,
    panelCells: currentEval.panelCells,
    stringDiagnostics: currentEval.stringDiagnostics,
    castShadows: currentEval.castShadows,
    instantShadedPct: currentEval.shadedArrayPct,
    instantEffectiveLossPct: currentEval.effectiveLossPct,
    annualWeightedShadingLossPct: annualWeighted,
    seasonalLosses,
    seasonalDetails,
    sourceBreakdown,
    clearWindowSummaryAr,
    hourlyProfile,
    winterNoonShadowRatio,
    recommendedTankClearanceM: Number((tankEffH * winterNoonShadowRatio).toFixed(1)),
    recommendedBulkheadClearanceM: Number((bulkheadEffH * winterNoonShadowRatio).toFixed(1)),
    recommendedNeighborClearanceM: Number((neighborEffH * winterNoonShadowRatio).toFixed(1)),
  };
}

export interface GridShadingEvaluation {
  snapshot: ShadingSimulationSnapshot;
  shadedRoofCells: boolean[][];
  pvCellMask: boolean[][];
  shadedPvCellsCount: number;
  totalPvGridCellsCount: number;
  totalRoofAreaM2: number;
  blockedAreaM2: number;
}

export function evaluateCustomRoofGrid(params: {
  roofWidthM: number;
  roofDepthM: number;
  gridBlocks: RoofGridBlock[];
  latitudeDeg: number;
  mountingType: 'rooftop' | 'elevated';
  requiredAreaM2: number;
  panelCount: number;
  panelWattage: number;
  panelAzimuthDeg: number;
  panelTiltDeg: number;
  arrayOffsetXM: number;
  arrayOffsetYM: number;
  season: SeasonProfileId;
  solarHour: number;
}): GridShadingEvaluation {
  const emptyNeighbors: NeighborBuildings4Sides = {
    south: { enabled: false, heightAboveRoofM: 0, distanceM: 10, coveragePct: 0 },
    east: { enabled: false, heightAboveRoofM: 0, distanceM: 10, coveragePct: 0 },
    west: { enabled: false, heightAboveRoofM: 0, distanceM: 10, coveragePct: 0 },
    north: { enabled: false, heightAboveRoofM: 0, distanceM: 10, coveragePct: 0 },
  };

  const gridConfig: ShadingSimulationConfig = {
    roofWidthM: params.roofWidthM,
    roofDepthM: params.roofDepthM,
    arrayOffsetXM: params.arrayOffsetXM,
    arrayOffsetYM: params.arrayOffsetYM,
    tanks: [],
    bulkhead: {
      enabled: false,
      labelAr: '',
      xM: 0,
      yM: 0,
      widthM: 0,
      depthM: 0,
      heightM: 0,
    },
    neighbors: emptyNeighbors,
    parapet: {
      enabled: false,
      heightM: 0,
      sides: { south: false, east: false, west: false, north: false },
    },
    gridBlocks: params.gridBlocks,
    autoSync: true,
    latitudeDeg: params.latitudeDeg,
    mountingType: params.mountingType,
    requiredAreaM2: params.requiredAreaM2,
    panelCount: params.panelCount,
    panelWattage: params.panelWattage,
    panelAzimuthDeg: params.panelAzimuthDeg,
    panelTiltDeg: params.panelTiltDeg,
  };

  const snapshot = runShadingSimulation(gridConfig, params.season, params.solarHour);
  const cols = Math.max(1, Math.round(params.roofWidthM));
  const rows = Math.max(1, Math.round(params.roofDepthM));

  const shadedRoofCells: boolean[][] = Array.from({ length: rows }, () =>
    Array(cols).fill(false)
  );
  const pvCellMask: boolean[][] = Array.from({ length: rows }, () =>
    Array(cols).fill(false)
  );

  const blockSet = new Set(params.gridBlocks.map((b) => `${b.gx},${b.gy}`));
  let shadedPvCellsCount = 0;
  let totalPvGridCellsCount = 0;

  for (let gy = 0; gy < rows; gy++) {
    for (let gx = 0; gx < cols; gx++) {
      const center = { x: gx + 0.5, y: gy + 0.5 };
      const inPvBounds =
        center.x >= snapshot.arrayBounds.x1 &&
        center.x <= snapshot.arrayBounds.x2 &&
        center.y >= snapshot.arrayBounds.y1 &&
        center.y <= snapshot.arrayBounds.y2;

      const isBlocked = blockSet.has(`${gx},${gy}`);
      if (inPvBounds && !isBlocked) {
        pvCellMask[gy][gx] = true;
        totalPvGridCellsCount++;
      }

      if (snapshot.solarPos.isDaylight && snapshot.castShadows.length > 0) {
        const isShaded = snapshot.castShadows.some((sh) =>
          isPointInPolygon(center, sh.polygon)
        );
        shadedRoofCells[gy][gx] = isShaded;
        if (isShaded && inPvBounds && !isBlocked) {
          shadedPvCellsCount++;
        }
      }
    }
  }

  return {
    snapshot,
    shadedRoofCells,
    pvCellMask,
    shadedPvCellsCount,
    totalPvGridCellsCount,
    totalRoofAreaM2: cols * rows,
    blockedAreaM2: params.gridBlocks.length,
  };
}
