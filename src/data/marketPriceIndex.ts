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

  // Weighted turnkey kWp system cost index: 42% PV modules + 22% inverter + 36% BOS/structure/installation
  const systemKwpIndexFactor = Number(
    (pvModuleFactor * 0.42 + inverterFactor * 0.22 + bosStructureFactor * 0.36).toFixed(3)
  );

  const pvBenchmarkJodPerWp = Number((BASE_PV_JOD_PER_WP * pvModuleFactor).toFixed(3));
  const inverterBenchmarkJodPerKw = Math.round(BASE_INVERTER_JOD_PER_KW * inverterFactor);
  const batteryBenchmarkJodPerKwh = Math.round(BASE_BATTERY_JOD_PER_KWH * batteryFactor);
  const year12InverterReservePerKwJod = Math.max(
    110,
    Math.min(125, Math.round(BASE_YEAR12_INVERTER_RESERVE_JOD_PER_KW * inverterFactor))
  );

  return {
    year,
    baseYear: BASE_YEAR,
    indexCode: `JO-PV-IDX-${year}`,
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
      'يُحدَّث التسعير المرجعي آلياً حسب المؤشر السنوي لأسعار الألواح والعاكسات والبطاريات في السوق الأردني (تقدير هندسي أولي).',
  };
}
