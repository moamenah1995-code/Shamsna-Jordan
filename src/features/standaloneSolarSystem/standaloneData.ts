export type StandaloneSectorId =
  | 'residential_subsidized'
  | 'residential_unsubsidized'
  | 'commercial'
  | 'industrial';

export type StandaloneArchitecture = 'on_grid' | 'hybrid' | 'off_grid';
export type StandaloneMountingType = 'concrete_rooftop' | 'industrial_hangar' | 'elevated_canopy';
export type StandalonePanelWattage = 550 | 580 | 610 | 700;

export interface StandaloneGovernorate {
  id: string;
  nameAr: string;
  regionAr: string;
  utilityId: 'JEPCO' | 'IDECO' | 'EDCO';
  utilityNameAr: string;
  psh: number;
  lat: number;
  optimalTiltDeg: number;
  avgAnnualAmbientTempC: number;
  avgDaytimeCellTempC: number;
  summerMaxTempC: number;
  isCoastalAqaba?: boolean;
}

export const STANDALONE_GOVERNORATES: StandaloneGovernorate[] = [
  { id: 'amman', nameAr: 'عمّان', regionAr: 'الوسط', utilityId: 'JEPCO', utilityNameAr: 'شركة الكهرباء الأردنية (JEPCO)', psh: 5.4, lat: 31.95, optimalTiltDeg: 30, avgAnnualAmbientTempC: 18.5, avgDaytimeCellTempC: 45, summerMaxTempC: 39 },
  { id: 'irbid', nameAr: 'إربد', regionAr: 'الشمال', utilityId: 'IDECO', utilityNameAr: 'شركة كهرباء إربد (IDECO)', psh: 5.3, lat: 32.55, optimalTiltDeg: 31, avgAnnualAmbientTempC: 19.0, avgDaytimeCellTempC: 44, summerMaxTempC: 37 },
  { id: 'zarqa', nameAr: 'الزرقاء', regionAr: 'الوسط', utilityId: 'JEPCO', utilityNameAr: 'شركة الكهرباء الأردنية (JEPCO)', psh: 5.5, lat: 32.07, optimalTiltDeg: 30, avgAnnualAmbientTempC: 20.2, avgDaytimeCellTempC: 47, summerMaxTempC: 41 },
  { id: 'balqa', nameAr: 'البلقاء', regionAr: 'الوسط', utilityId: 'JEPCO', utilityNameAr: 'شركة الكهرباء الأردنية (JEPCO)', psh: 5.4, lat: 32.04, optimalTiltDeg: 30, avgAnnualAmbientTempC: 18.2, avgDaytimeCellTempC: 44, summerMaxTempC: 38 },
  { id: 'madaba', nameAr: 'مادبا', regionAr: 'الوسط', utilityId: 'JEPCO', utilityNameAr: 'شركة الكهرباء الأردنية (JEPCO)', psh: 5.5, lat: 31.72, optimalTiltDeg: 30, avgAnnualAmbientTempC: 18.8, avgDaytimeCellTempC: 45, summerMaxTempC: 38 },
  { id: 'karak', nameAr: 'الكرك', regionAr: 'الجنوب', utilityId: 'EDCO', utilityNameAr: 'شركة توزيع الكهرباء (EDCO)', psh: 5.6, lat: 31.18, optimalTiltDeg: 29, avgAnnualAmbientTempC: 17.4, avgDaytimeCellTempC: 43, summerMaxTempC: 37 },
  { id: 'tafilah', nameAr: 'الطفيلة', regionAr: 'الجنوب', utilityId: 'EDCO', utilityNameAr: 'شركة توزيع الكهرباء (EDCO)', psh: 5.7, lat: 30.84, optimalTiltDeg: 29, avgAnnualAmbientTempC: 16.8, avgDaytimeCellTempC: 42, summerMaxTempC: 36 },
  { id: 'maan', nameAr: 'معان', regionAr: 'الجنوب', utilityId: 'EDCO', utilityNameAr: 'شركة توزيع الكهرباء (EDCO)', psh: 6.0, lat: 30.2, optimalTiltDeg: 28, avgAnnualAmbientTempC: 19.5, avgDaytimeCellTempC: 46, summerMaxTempC: 42 },
  {
    id: 'aqaba',
    nameAr: 'العقبة',
    regionAr: 'الجنوب الساحلي',
    utilityId: 'EDCO',
    utilityNameAr: 'شركة توزيع الكهرباء (EDCO)',
    psh: 6.1,
    lat: 29.53,
    optimalTiltDeg: 27,
    avgAnnualAmbientTempC: 25.5,
    avgDaytimeCellTempC: 52,
    summerMaxTempC: 46,
    isCoastalAqaba: true,
  },
  { id: 'jerash', nameAr: 'جرش', regionAr: 'الشمال', utilityId: 'IDECO', utilityNameAr: 'شركة كهرباء إربد (IDECO)', psh: 5.3, lat: 32.28, optimalTiltDeg: 31, avgAnnualAmbientTempC: 18.5, avgDaytimeCellTempC: 44, summerMaxTempC: 37 },
  { id: 'ajloun', nameAr: 'عجلون', regionAr: 'الشمال', utilityId: 'IDECO', utilityNameAr: 'شركة كهرباء إربد (IDECO)', psh: 5.2, lat: 32.33, optimalTiltDeg: 31, avgAnnualAmbientTempC: 16.2, avgDaytimeCellTempC: 41, summerMaxTempC: 35 },
  { id: 'mafraq', nameAr: 'المفرق', regionAr: 'الشمال والبادية', utilityId: 'IDECO', utilityNameAr: 'شركة كهرباء إربد (IDECO)', psh: 5.6, lat: 32.34, optimalTiltDeg: 30, avgAnnualAmbientTempC: 19.2, avgDaytimeCellTempC: 46, summerMaxTempC: 41 },
];

export interface StandaloneSectorConfig {
  id: StandaloneSectorId;
  labelAr: string;
  tariffSummaryAr: string;
  fixedFeeJod: number;
  defaultSelfConsumptionPct: number;
  exportTariffJod: number;
}

export const STANDALONE_SECTORS: StandaloneSectorConfig[] = [
  {
    id: 'residential_subsidized',
    labelAr: 'منزلي مدعوم',
    tariffSummaryAr: '50 فلس (1–300) · 100 فلس (301–600) · 200 فلس (>600) + 2.5 د.أ ثابت',
    fixedFeeJod: 2.5,
    defaultSelfConsumptionPct: 18,
    exportTariffJod: 0.055,
  },
  {
    id: 'residential_unsubsidized',
    labelAr: 'منزلي غير مدعوم',
    tariffSummaryAr: '120 فلس (1–1000) · 150 فلس (>1000) + 2.5 د.أ ثابت',
    fixedFeeJod: 2.5,
    defaultSelfConsumptionPct: 18,
    exportTariffJod: 0.055,
  },
  {
    id: 'commercial',
    labelAr: 'تجاري',
    tariffSummaryAr: '120 فلس (1–2000) · 152 فلس (>2000) + 5.0 د.أ ثابت',
    fixedFeeJod: 5.0,
    defaultSelfConsumptionPct: 55,
    exportTariffJod: 0.065,
  },
  {
    id: 'industrial',
    labelAr: 'صناعي (جديد)',
    tariffSummaryAr: 'متوسط 95 فلس/kWh (قابل للتعديل/TOU) · استهلاك نهاري 82% · 340–390 د.أ/kWp',
    fixedFeeJod: 15.0,
    defaultSelfConsumptionPct: 82,
    exportTariffJod: 0.058,
  },
];

export const HYBRID_BATTERY_OPTIONS_KWH = [5, 10, 15, 20] as const;

export const STANDALONE_PANEL_WATTAGES: StandalonePanelWattage[] = [550, 580, 610, 700];
