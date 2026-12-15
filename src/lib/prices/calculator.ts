import type { PriceData, SystemCostBreakdown, SystemCostResult } from './types';

export interface SystemCostOptions {
  batteryKwh?: number;
  includeMeterUpgrade?: boolean;
  isHybridOrOffGrid?: boolean;
}

/**
 * Calculates itemized solar PV system CapEx breakdown in JOD from dynamic PriceData.
 */
export function calculateSystemCost(
  capacity_kWp: number,
  systemType: 'on-grid' | 'hybrid' | 'off-grid',
  prices: PriceData,
  options: SystemCostOptions = {}
): SystemCostResult {
  const safeKwp = Math.max(0.5, Number.isFinite(capacity_kWp) ? capacity_kWp : 1);
  const p = prices.prices_jod;

  const isBatterySystem = systemType !== 'on-grid' || Boolean(options.isHybridOrOffGrid);
  const effectiveBatteryKwh = isBatterySystem
    ? Math.max(0, options.batteryKwh ?? safeKwp * 1.5)
    : 0;
  const includeMeterUpgrade =
    options.includeMeterUpgrade ?? (systemType !== 'off-grid' && safeKwp > 3.6);

  const hybridInverterFactor = systemType === 'on-grid' ? 1.0 : 1.38;

  const breakdown: SystemCostBreakdown = {
    panels: Math.round(safeKwp * 1000 * p.panel_per_wp),
    inverter: Math.round(safeKwp * p.inverter_per_kw * hybridInverterFactor),
    battery: Math.round(effectiveBatteryKwh * p.battery_lifepo4_per_kwh),
    installation: Math.round(safeKwp * p.installation_labor_per_kw),
    structure: Math.round(safeKwp * p.mounting_structure_per_kw),
    cables: Math.round(safeKwp * p.cables_protection_per_kw),
    meterUpgrade: includeMeterUpgrade ? Math.round(p.jecco_meter_upgrade) : 0,
  };

  const totalCost =
    breakdown.panels +
    breakdown.inverter +
    breakdown.battery +
    breakdown.installation +
    breakdown.structure +
    breakdown.cables +
    breakdown.meterUpgrade;

  return {
    totalCost,
    breakdown,
    costPerWp: Number((totalCost / (safeKwp * 1000)).toFixed(3)),
    currency: 'JOD',
    lastUpdated: prices.last_updated,
  };
}
