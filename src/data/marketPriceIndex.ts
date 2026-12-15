export interface SolarMarketPriceIndex {
  year: number;
  baseYear: number;
  indexCode: string;
  labelAr: string;
  pvModuleFactor: number;
  inverterFactor: number;
  batteryFactor: number;
  bosStructureFactor: number;
  systemKwpIndexFactor: number;
  pvBenchmarkJodPerWp: number;
  inverterBenchmarkJodPerKw: number;
  batteryBenchmarkJodPerKwh: number;
  year12InverterReservePerKwJod: number;
  annualChangePct: number;
  sourceNoteAr: string;
}

const BASE_YEAR = 2026;
const BASE_PV_JOD_PER_WP = 0.115; // Tier-1 N-Type TOPCon module benchmark in Jordan (2026)
const BASE_INVERTER_JOD_PER_KW = 85; // Approved On-Grid string inverter benchmark (2026)
const BASE_BATTERY_JOD_PER_KWH = 185; // LiFePO4 rack/wall module benchmark (2026)
const BASE_YEAR12_INVERTER_RESERVE_JOD_PER_KW = 115; // 110-120 JOD/kW contingency reserve

export interface LiveMarketPriceOverride {
  panelPerWp?: number;
  inverterPerKw?: number;
  batteryPerKwh?: number;
  year12InverterReservePerKw?: number;
  indexCode?: string;
  labelAr?: string;
  lastUpdated?: string;
}

let activeLiveOverride: LiveMarketPriceOverride | null = null;

/**
 * Updates active runtime benchmarks when live /data/prices.json is fetched via /api/prices.
 */
export function setLiveMarketPriceBenchmarks(override: LiveMarketPriceOverride | null): void {
  activeLiveOverride = override;
}

export function resetLiveMarketPriceBenchmarks(): void {
  activeLiveOverride = null;
}

// Published / calibrated Jordan annual market index multipliers (relative to base year 2026 = 1.000)
const PUBLISHED_ANNUAL_FACTORS: Record<
  number,
  {
    pvModuleFactor: number;
    inverterFactor: number;
    batteryFactor: number;
    bosStructureFactor: number;
    annualChangePct: number;
    labelAr: string;
  }
> = {
  2025: {
    pvModuleFactor: 1.04,
    inverterFactor: 1.02,
    batteryFactor: 1.06,
    bosStructureFactor: 0.99,
    annualChangePct: 2.5,
    labelAr: 'مؤشر السوق الأردني المرجعي لعام 2025',
  },
  2026: {
    pvModuleFactor: 1.0,
    inverterFactor: 1.0,
    batteryFactor: 1.0,
    bosStructureFactor: 1.0,
    annualChangePct: -3.2,
    labelAr: 'مؤشر السوق الأردني التلقائي لعام 2026 (N-Type TOPCon)',
  },
  2027: {
    pvModuleFactor: 0.975,
    inverterFactor: 0.985,
    batteryFactor: 0.96,
    bosStructureFactor: 1.015,
    annualChangePct: -1.8,
    labelAr: 'مؤشر السوق الأردني التلقائي لعام 2027',
  },
  2028: {
    pvModuleFactor: 0.952,
    inverterFactor: 0.97,
    batteryFactor: 0.925,
    bosStructureFactor: 1.03,
    annualChangePct: -1.6,
    labelAr: 'مؤشر السوق الأردني التلقائي لعام 2028',
  },
  2029: {
    pvModuleFactor: 0.93,
    inverterFactor: 0.958,
    batteryFactor: 0.895,
    bosStructureFactor: 1.045,
    annualChangePct: -1.4,
    labelAr: 'مؤشر السوق الأردني التلقائي لعام 2029',
  },
  2030: {
    pvModuleFactor: 0.91,
    inverterFactor: 0.945,
    batteryFactor: 0.865,
    bosStructureFactor: 1.06,
    annualChangePct: -1.2,
    labelAr: 'مؤشر السوق الأردني التلقائي لعام 2030',
  },
};

export function getActiveSolarMarketIndex(
  targetYear: number = new Date().getFullYear()
): SolarMarketPriceIndex {
  const year = Math.max(2025, Math.min(2040, Math.round(targetYear)));
  const published = PUBLISHED_ANNUAL_FACTORS[year];

  let pvModuleFactor: number;
  let inverterFactor: number;
  let batteryFactor: number;
  let bosStructureFactor: number;
  let annualChangePct: number;
  let labelAr: string;

  if (published) {
    pvModuleFactor = published.pvModuleFactor;
    inverterFactor = published.inverterFactor;
    batteryFactor = published.batteryFactor;
    bosStructureFactor = published.bosStructureFactor;
    annualChangePct = published.annualChangePct;
    labelAr = published.labelAr;
  } else {
    const yearsSinceBase = year - BASE_YEAR;
    pvModuleFactor = Number(Math.max(0.78, Math.pow(0.978, yearsSinceBase)).toFixed(3));
    inverterFactor = Number(Math.max(0.84, Math.pow(0.988, yearsSinceBase)).toFixed(3));
    batteryFactor = Number(Math.max(0.7, Math.pow(0.965, yearsSinceBase)).toFixed(3));
    bosStructureFactor = Number(Math.min(1.25, Math.pow(1.015, yearsSinceBase)).toFixed(3));
    annualChangePct = -1.2;
    labelAr = `مؤشر السوق الأردني التلقائي لعام ${year}`;
  }

  const live = activeLiveOverride;
  if (live && year === BASE_YEAR) {
    if (typeof live.panelPerWp === 'number' && live.panelPerWp > 0) {
      pvModuleFactor = Number((live.panelPerWp / BASE_PV_JOD_PER_WP).toFixed(3));
    }
    if (typeof live.inverterPerKw === 'number' && live.inverterPerKw > 0) {
      inverterFactor = Number((live.inverterPerKw / BASE_INVERTER_JOD_PER_KW).toFixed(3));
    }
    if (typeof live.batteryPerKwh === 'number' && live.batteryPerKwh > 0) {
      batteryFactor = Number((live.batteryPerKwh / BASE_BATTERY_JOD_PER_KWH).toFixed(3));
    }
    if (live.labelAr) {
      labelAr = live.labelAr;
    }
  }

  // Weighted turnkey kWp system cost index: 42% PV modules + 22% inverter + 36% BOS/structure/installation
  const systemKwpIndexFactor = Number(
    (pvModuleFactor * 0.42 + inverterFactor * 0.22 + bosStructureFactor * 0.36).toFixed(3)
  );

  const pvBenchmarkJodPerWp =
    live && year === BASE_YEAR && typeof live.panelPerWp === 'number' && live.panelPerWp > 0
      ? Number(live.panelPerWp.toFixed(3))
      : Number((BASE_PV_JOD_PER_WP * pvModuleFactor).toFixed(3));
  const inverterBenchmarkJodPerKw =
    live && year === BASE_YEAR && typeof live.inverterPerKw === 'number' && live.inverterPerKw > 0
      ? Math.round(live.inverterPerKw)
      : Math.round(BASE_INVERTER_JOD_PER_KW * inverterFactor);
  const batteryBenchmarkJodPerKwh =
    live && year === BASE_YEAR && typeof live.batteryPerKwh === 'number' && live.batteryPerKwh > 0
      ? Math.round(live.batteryPerKwh)
      : Math.round(BASE_BATTERY_JOD_PER_KWH * batteryFactor);
  const reserveBase =
    live && year === BASE_YEAR && typeof live.year12InverterReservePerKw === 'number'
      ? live.year12InverterReservePerKw
      : BASE_YEAR12_INVERTER_RESERVE_JOD_PER_KW * inverterFactor;
  const year12InverterReservePerKwJod = Math.max(110, Math.min(125, Math.round(reserveBase)));

  return {
    year,
    baseYear: BASE_YEAR,
    indexCode: (live && year === BASE_YEAR && live.indexCode) || `JO-PV-IDX-${year}`,
    labelAr,
    pvModuleFactor,
    inverterFactor,
    batteryFactor,
    bosStructureFactor,
    systemKwpIndexFactor,
    pvBenchmarkJodPerWp,
    inverterBenchmarkJodPerKw,
    batteryBenchmarkJodPerKwh,
    year12InverterReservePerKwJod,
    annualChangePct,
    sourceNoteAr:
      'يُحدَّث التسعير المرجعي آلياً من ملف مؤشر الأسعار الديناميكي لأسعار الألواح والعاكسات والبطاريات في السوق الأردني.',
  };
}
