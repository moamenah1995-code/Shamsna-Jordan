import type { PriceData } from './types';

export const DEFAULT_PRICE_DATA: PriceData = {
  last_updated: '2026-12-16T09:00:00Z',
  version: '2026.12.2',
  index_code: 'JO-PV-IDX-2026',
  label_ar: 'مؤشر السوق الأردني الرسمي للأسعار (ديسمبر 2026)',
  prices_jod: {
    panel_per_wp: 0.115,
    inverter_per_kw: 85,
    battery_lifepo4_per_kwh: 185,
    installation_labor_per_kw: 55,
    jecco_meter_upgrade: 250,
    mounting_structure_per_kw: 48,
    cables_protection_per_kw: 35,
    year12_inverter_reserve_per_kw: 115,
  },
  turnkey_benchmarks_jod_per_wp: {
    small_lt_3kw: { min: 0.56, max: 0.65 },
    residential_3_10kw: { min: 0.43, max: 0.55 },
    commercial_gt_10kw: { min: 0.34, max: 0.42 },
    hybrid_with_battery: { min: 0.72, max: 1.05 },
  },
  financial_assumptions: {
    export_tariff_fils: 45,
    annual_tariff_increase_pct: 2.0,
    panel_degradation_rate_pct: 0.5,
    discount_rate_pct: 6.0,
    system_lifetime_years: 25,
  },
  tariff_brackets: {
    residential: [
      { range_kwh: '1-300', rate_fils: 50 },
      { range_kwh: '301-600', rate_fils: 100 },
      { range_kwh: '601+', rate_fils: 200 },
    ],
    residential_unsubsidized: [
      { range_kwh: '1-1000', rate_fils: 120 },
      { range_kwh: '1001+', rate_fils: 150 },
    ],
    commercial: [
      { range_kwh: '1-2000', rate_fils: 120 },
      { range_kwh: '2001+', rate_fils: 152 },
    ],
    industrial: [{ range_kwh: 'all', rate_fils: 95 }],
  },
  governorate_data: {
    amman: { name_ar: 'عمّان', utility: 'JEPCO', ghi_kwh_m2: 2050, psh_hours: 5.4, climate_stress_factor: 0.006, avg_summer_temp_c: 39, dust_storm_frequency: 'medium' },
    irbid: { name_ar: 'إربد', utility: 'IDECO', ghi_kwh_m2: 1960, psh_hours: 5.3, climate_stress_factor: 0.003, avg_summer_temp_c: 37, dust_storm_frequency: 'low' },
    zarqa: { name_ar: 'الزرقاء', utility: 'JEPCO', ghi_kwh_m2: 2080, psh_hours: 5.5, climate_stress_factor: 0.006, avg_summer_temp_c: 41, dust_storm_frequency: 'high' },
    balqa: { name_ar: 'البلقاء', utility: 'JEPCO', ghi_kwh_m2: 2010, psh_hours: 5.4, climate_stress_factor: 0.006, avg_summer_temp_c: 38, dust_storm_frequency: 'medium' },
    madaba: { name_ar: 'مادبا', utility: 'JEPCO', ghi_kwh_m2: 2075, psh_hours: 5.5, climate_stress_factor: 0.006, avg_summer_temp_c: 38, dust_storm_frequency: 'medium' },
    karak: { name_ar: 'الكرك', utility: 'EDCO', ghi_kwh_m2: 2140, psh_hours: 5.6, climate_stress_factor: 0.01, avg_summer_temp_c: 37, dust_storm_frequency: 'medium' },
    tafilah: { name_ar: 'الطفيلة', utility: 'EDCO', ghi_kwh_m2: 2180, "psh_hours": 5.7, climate_stress_factor: 0.01, avg_summer_temp_c: 36, dust_storm_frequency: 'medium' },
    maan: { name_ar: 'معان', utility: 'EDCO', ghi_kwh_m2: 2290, psh_hours: 5.9, climate_stress_factor: 0.01, avg_summer_temp_c: 41, dust_storm_frequency: 'high' },
    aqaba: { name_ar: 'العقبة', utility: 'EDCO', ghi_kwh_m2: 2275, psh_hours: 5.9, climate_stress_factor: 0.01, avg_summer_temp_c: 44, dust_storm_frequency: 'high' },
    jerash: { name_ar: 'جرش', utility: 'IDECO', ghi_kwh_m2: 1955, psh_hours: 5.3, climate_stress_factor: 0.003, avg_summer_temp_c: 36, dust_storm_frequency: 'low' },
    ajloun: { name_ar: 'عجلون', utility: 'IDECO', ghi_kwh_m2: 1920, psh_hours: 5.2, climate_stress_factor: 0.003, avg_summer_temp_c: 35, dust_storm_frequency: 'low' },
    mafraq: { name_ar: 'المفرق', utility: 'IDECO', ghi_kwh_m2: 2110, psh_hours: 5.6, climate_stress_factor: 0.006, avg_summer_temp_c: 40, dust_storm_frequency: 'high' },
  },
  inverter_brands: {
    huawei_sun2000: { brand: 'Huawei SUN2000', price_per_kw: 98, warranty_years: 10, efficiency_max: 98.6, efficiency_euro: 98.0 },
    sungrow_sg: { brand: 'Sungrow SG / SH', price_per_kw: 88, warranty_years: 10, efficiency_max: 98.4, efficiency_euro: 97.7 },
    growatt_mod: { brand: 'Growatt MOD / SPH', price_per_kw: 74, warranty_years: 5, efficiency_max: 98.3, efficiency_euro: 97.5 },
    fronius_symo: { brand: 'Fronius Primo / Symo', price_per_kw: 128, warranty_years: 7, efficiency_max: 98.1, efficiency_euro: 97.4 },
    deye_hybrid: { brand: 'Deye SUN Hybrid', price_per_kw: 135, warranty_years: 5, efficiency_max: 97.6, efficiency_euro: 97.0 },
  },
  battery_brands: {
    huawei_luna2000: { brand: 'Huawei LUNA2000', price_per_kwh: 245, warranty_years: 10, cycles: 6000, voltage: 'HV' },
    byd_hvs: { brand: 'BYD Battery-Box HVS', price_per_kwh: 230, warranty_years: 10, cycles: 6000, voltage: 'HV' },
    pylontech_us5000: { brand: 'Pylontech US5000', price_per_kwh: 175, warranty_years: 7, cycles: 6000, voltage: 'LV' },
    deye_rw_m61: { brand: 'Deye RW-M6.1', price_per_kwh: 165, warranty_years: 10, cycles: 6000, voltage: 'LV' },
  },
};
