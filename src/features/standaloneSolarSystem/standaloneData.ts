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
  isCoastalAqaba?: boolean;
}

export const STANDALONE_GOVERNORATES: StandaloneGovernorate[] = [
  { id: 'amman', nameAr: 'عمّان', regionAr: 'الوسط', utilityId: 'JEPCO', utilityNameAr: 'شركة الكهرباء الأردنية (JEPCO)', psh: 5.4 },
  { id: 'irbid', nameAr: 'إربد', regionAr: 'الشمال', utilityId: 'IDECO', utilityNameAr: 'شركة كهرباء إربد (IDECO)', psh: 5.3 },
  { id: 'zarqa', nameAr: 'الزرقاء', regionAr: 'الوسط', utilityId: 'JEPCO', utilityNameAr: 'شركة الكهرباء الأردنية (JEPCO)', psh: 5.5 },
  { id: 'balqa', nameAr: 'البلقاء', regionAr: 'الوسط', utilityId: 'JEPCO', utilityNameAr: 'شركة الكهرباء الأردنية (JEPCO)', psh: 5.4 },
  { id: 'madaba', nameAr: 'مادبا', regionAr: 'الوسط', utilityId: 'JEPCO', utilityNameAr: 'شركة الكهرباء الأردنية (JEPCO)', psh: 5.5 },
  { id: 'karak', nameAr: 'الكرك', regionAr: 'الجنوب', utilityId: 'EDCO', utilityNameAr: 'شركة توزيع الكهرباء (EDCO)', psh: 5.6 },
  { id: 'tafilah', nameAr: 'الطفيلة', regionAr: 'الجنوب', utilityId: 'EDCO', utilityNameAr: 'شركة توزيع الكهرباء (EDCO)', psh: 5.7 },
  { id: 'maan', nameAr: 'معان', regionAr: 'الجنوب', utilityId: 'EDCO', utilityNameAr: 'شركة توزيع الكهرباء (EDCO)', psh: 6.0 },
  {
    id: 'aqaba',
    nameAr: 'العقبة',
    regionAr: 'الجنوب الساحلي',
    utilityId: 'EDCO',
    utilityNameAr: 'شركة توزيع الكهرباء (EDCO)',
    psh: 6.1,
    isCoastalAqaba: true,
  },
  { id: 'jerash', nameAr: 'جرش', regionAr: 'الشمال', utilityId: 'IDECO', utilityNameAr: 'شركة كهرباء إربد (IDECO)', psh: 5.3 },
  { id: 'ajloun', nameAr: 'عجلون', regionAr: 'الشمال', utilityId: 'IDECO', utilityNameAr: 'شركة كهرباء إربد (IDECO)', psh: 5.2 },
  { id: 'mafraq', nameAr: 'المفرق', regionAr: 'الشمال والبادية', utilityId: 'IDECO', utilityNameAr: 'شركة كهرباء إربد (IDECO)', psh: 5.6 },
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
    defaultSelfConsumptionPct: 35,
    exportTariffJod: 0.055,
  },
  {
    id: 'residential_unsubsidized',
    labelAr: 'منزلي غير مدعوم',
    tariffSummaryAr: '120 فلس (1–1000) · 150 فلس (>1000) + 2.5 د.أ ثابت',
    fixedFeeJod: 2.5,
    defaultSelfConsumptionPct: 35,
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
