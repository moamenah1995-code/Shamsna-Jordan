import {
  JORDAN_GOVERNORATES,
  JORDAN_UTILITIES,
  type GovernorateData,
  type UtilityCompanyId,
} from '../../data/jordanSolarData';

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
  utilityId: UtilityCompanyId;
  utilityNameAr: string;
  psh: number;
  optimalPoaPsh: number;
  annualOptimalPoaKwhM2: number;
  lat: number;
  lng: number;
  elevationM: number;
  optimalTiltDeg: number;
  avgAnnualAmbientTempC: number;
  avgDaytimeCellTempC: number;
  summerMaxTempC: number;
  winterDesignTempC: number;
  historicalMinTempC: number;
  dustImpactPct: number;
  pvgisSpecificYieldKwhPerKwp: number;
  gsaSpecificYieldKwhPerKwp: number;
  isCoastalAqaba?: boolean;
  source: GovernorateData;
}

export const STANDALONE_GOVERNORATES: StandaloneGovernorate[] = JORDAN_GOVERNORATES.map((gov) => {
  const utility = JORDAN_UTILITIES[gov.utilityId];
  return {
    id: gov.id,
    nameAr: gov.nameAr,
    regionAr: gov.regionAr,
    utilityId: gov.utilityId,
    utilityNameAr: `${utility.nameAr} (${utility.shortName})`,
    psh: gov.psh,
    optimalPoaPsh: gov.optimalPoaPsh,
    annualOptimalPoaKwhM2: gov.annualOptimalPoaKwhM2,
    lat: gov.lat,
    lng: gov.lng,
    elevationM: gov.elevationM,
    optimalTiltDeg: gov.optimalTiltDeg,
    avgAnnualAmbientTempC: gov.avgAnnualAmbientTempC,
    avgDaytimeCellTempC: gov.avgDaytimeCellTempC,
    summerMaxTempC: gov.summerDesignTempC,
    winterDesignTempC: gov.winterDesignTempC,
    historicalMinTempC: gov.historicalMinTempC,
    dustImpactPct: gov.dustImpactPct,
    pvgisSpecificYieldKwhPerKwp: gov.pvgisSpecificYieldKwhPerKwp,
    gsaSpecificYieldKwhPerKwp: gov.gsaSpecificYieldKwhPerKwp,
    isCoastalAqaba: gov.isCoastalMarine,
    source: gov,
  };
});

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
    exportTariffJod: 0.045,
  },
  {
    id: 'residential_unsubsidized',
    labelAr: 'منزلي غير مدعوم',
    tariffSummaryAr: '120 فلس (1–1000) · 150 فلس (>1000) + 2.5 د.أ ثابت',
    fixedFeeJod: 2.5,
    defaultSelfConsumptionPct: 18,
    exportTariffJod: 0.045,
  },
  {
    id: 'commercial',
    labelAr: 'تجاري',
    tariffSummaryAr: '120 فلس (1–2000) · 152 فلس (>2000) + 5.0 د.أ ثابت',
    fixedFeeJod: 5.0,
    defaultSelfConsumptionPct: 55,
    exportTariffJod: 0.055,
  },
  {
    id: 'industrial',
    labelAr: 'صناعي (جديد)',
    tariffSummaryAr: 'متوسط 95 فلس/kWh (قابل للتعديل/TOU) · استهلاك نهاري 82% · 340–390 د.أ/kWp',
    fixedFeeJod: 15.0,
    defaultSelfConsumptionPct: 82,
    exportTariffJod: 0.055,
  },
];

export const HYBRID_BATTERY_OPTIONS_KWH = [5, 10, 15, 20] as const;

export const STANDALONE_PANEL_WATTAGES: StandalonePanelWattage[] = [550, 580, 610, 700];
