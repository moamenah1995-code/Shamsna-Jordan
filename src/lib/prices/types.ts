export interface TariffBracket {
  range_kwh: string;
  rate_fils: number;
}

export interface GovernoratePriceInfo {
  name_ar: string;
  utility: 'JEPCO' | 'IDECO' | 'EDCO';
  ghi_kwh_m2: number;
  psh_hours: number;
  climate_stress_factor: number;
  avg_summer_temp_c: number;
  dust_storm_frequency: 'low' | 'medium' | 'high';
}

export interface InverterPrice {
  brand: string;
  price_per_kw: number;
  warranty_years: number;
  efficiency_max: number;
  efficiency_euro: number;
}

export interface BatteryPrice {
  brand: string;
  price_per_kwh: number;
  warranty_years: number;
  cycles: number;
  voltage: 'LV' | 'HV';
}

export interface TurnkeyBenchmarkRange {
  min: number;
  max: number;
}

export interface PriceData {
  last_updated: string;
  version: string;
  index_code: string;
  label_ar: string;
  prices_jod: {
    panel_per_wp: number;
    inverter_per_kw: number;
    battery_lifepo4_per_kwh: number;
    installation_labor_per_kw: number;
    jecco_meter_upgrade: number;
    mounting_structure_per_kw: number;
    cables_protection_per_kw: number;
    year12_inverter_reserve_per_kw: number;
  };
  turnkey_benchmarks_jod_per_wp?: {
    small_lt_3kw: TurnkeyBenchmarkRange;
    residential_3_10kw: TurnkeyBenchmarkRange;
    commercial_gt_10kw: TurnkeyBenchmarkRange;
    hybrid_with_battery: TurnkeyBenchmarkRange;
  };
  financial_assumptions: {
    export_tariff_fils: number;
    annual_tariff_increase_pct: number;
    panel_degradation_rate_pct: number;
    discount_rate_pct: number;
    system_lifetime_years: number;
  };
  tariff_brackets: {
    residential: TariffBracket[];
    residential_unsubsidized?: TariffBracket[];
    commercial: TariffBracket[];
    industrial: TariffBracket[];
  };
  governorate_data: Record<string, GovernoratePriceInfo>;
  inverter_brands: Record<string, InverterPrice>;
  battery_brands: Record<string, BatteryPrice>;
}

export interface SystemCostBreakdown {
  panels: number;
  inverter: number;
  battery: number;
  installation: number;
  structure: number;
  cables: number;
  meterUpgrade: number;
}

export interface SystemCostResult {
  totalCost: number;
  breakdown: SystemCostBreakdown;
  costPerWp: number;
  currency: 'JOD';
  lastUpdated: string;
}
