import { JORDAN_GOVERNORATES, type GovernorateData, type UtilityCompanyId } from '../data/jordanSolarData';
import { resolveClimateStressByCoordinates } from './jordanGeoCsfResolver';
import { analyzeGovernorateTiltAngles } from './tiltOptimizerEngine';

export type VisitorSectorKey = 'residential' | 'commercial' | 'industrial';

export type ResidentialPeakTiming = 'daytime' | 'nighttime' | 'balanced';

export type CommercialActivityId =
  | 'clinic_hospital'
  | 'hotel'
  | 'mall_retail'
  | 'school_university'
  | 'offices';

export type CommercialTariffTierId =
  | 'commercial_standard'
  | 'commercial_large'
  | 'hospitality_medical';

export type IndustrialSpaceTypeId =
  | 'factory_roof'
  | 'parking_canopy'
  | 'open_land';

export type IndustrialShiftCurveId = 'shifts_24h' | 'daytime_only';

export interface ResidentialFlowDraft {
  step: 1 | 2 | 3 | 4;
  governorateId: string;
  municipalityAr: string;
  lat: number;
  lng: number;
  optimalTiltDeg: number;
  utilityId: UtilityCompanyId;
  gpsPinned: boolean;
  phase: '1_phase' | '3_phase';
  tariffSector: 'residential_subsidized' | 'residential_unsubsidized';
  inputMode: 'bill' | 'kwh';
  monthlyBillJod: number;
  monthlyKwh: number;
  peakTiming: ResidentialPeakTiming;
  updatedAt?: string;
}

export interface CommercialFlowDraft {
  step: 1 | 2 | 3;
  activityType: CommercialActivityId;
  governorateId: string;
  commercialZoneAr: string;
  availableRoofAreaM2: number;
  inputMode: 'bill' | 'kwh';
  monthlyBillJod: number;
  monthlyKwh: number;
  hasCentralDaytimeCooling: boolean;
  commercialTariffTier: CommercialTariffTierId;
  updatedAt?: string;
}

export interface IndustrialFlowDraft {
  step: 1 | 2 | 3;
  governorateId: string;
  industrialZoneAr: string;
  spaceType: IndustrialSpaceTypeId;
  hasWheeling: boolean;
  peakDemandKw: number;
  demandChargeJodPerKwMonth: number;
  monthlyKwh: number;
  shiftCurve: IndustrialShiftCurveId;
  hasBackupDiesel: boolean;
  dieselHoursPerMonth: number;
  updatedAt?: string;
}

export interface AllVisitorFlowDrafts {
  lastSector?: VisitorSectorKey;
  residential?: ResidentialFlowDraft;
  commercial?: CommercialFlowDraft;
  industrial?: IndustrialFlowDraft;
}

export interface GovernorateSolarContextRow {
  governorate: GovernorateData;
  utilityId: UtilityCompanyId;
  utilityNameAr: string;
  optimalTiltDeg: number;
  summerTiltDeg: number;
  winterTiltDeg: number;
  psh: number;
  residentialSubsidizedRangeAr: string;
  commercialTariffAr: string;
  industrialTariffAr: string;
  industrialZonesAr: string[];
  commercialHubsAr: string[];
}

export const COMMERCIAL_ACTIVITIES: Array<{
  id: CommercialActivityId;
  labelAr: string;
  defaultDaytimePct: number;
  carbonBadgeNoteAr: string;
}> = [
  {
    id: 'clinic_hospital',
    labelAr: 'مستشفى / عيادة طبية',
    defaultDaytimePct: 68,
    carbonBadgeNoteAr: 'الأحمال الطبية الحرجة تستفيد من الهجين وتخفيض الفاتورة النهارية',
  },
  {
    id: 'hotel',
    labelAr: 'فندق / منتجع سياحي',
    defaultDaytimePct: 58,
    carbonBadgeNoteAr: 'خفض البصمة الكربونية يعزز تصنيف الفنادق البيئي (Green Key)',
  },
  {
    id: 'mall_retail',
    labelAr: 'مول تجاري / أسواق ومراكز تسوق',
    defaultDaytimePct: 72,
    carbonBadgeNoteAr: 'ذروة التسوق والتكييف والإضاءة تتطابق مع ساعات الإشعاع الشمسي',
  },
  {
    id: 'school_university',
    labelAr: 'مدرسة / جامعة / مركز تدريبي',
    defaultDaytimePct: 82,
    carbonBadgeNoteAr: 'أعلى تطابق نهاري (8 ص – 3 م) يحقق أسرع فترة استرداد ممكنة',
  },
  {
    id: 'offices',
    labelAr: 'مجمع مكاتب / شركات وبنوك',
    defaultDaytimePct: 76,
    carbonBadgeNoteAr: 'عمل المكيفات والحواسيب نهاراً يرفع التوفير المباشر إلى 100% من التعرفة',
  },
];

export const COMMERCIAL_TARIFF_TIERS: Array<{
  id: CommercialTariffTierId;
  labelAr: string;
  approxRateFils: string;
}> = [
  {
    id: 'commercial_standard',
    labelAr: 'تعرفة تجارية قياسية (< 2,000 kWh)',
    approxRateFils: '120–145 فلس/kWh',
  },
  {
    id: 'commercial_large',
    labelAr: 'تعرفة تجارية كبرى (> 2,000 kWh)',
    approxRateFils: '152–175 فلس/kWh',
  },
  {
    id: 'hospitality_medical',
    labelAr: 'تعرفة الفنادق والمستشفيات الخاصة',
    approxRateFils: '135–160 فلس/kWh',
  },
];

const INDUSTRIAL_ZONES_BY_GOV: Record<string, string[]> = {
  amman: ['مدينة الملك عبدالله الثاني الصناعية (سحاب)', 'الموقر الصناعية', 'القسطل الصناعية', 'ماركا والبيادر الصناعية'],
  irbid: ['مدينة الحسن الصناعية (الرمثا)', 'المنطقة الحرفية / إربد', 'المنطقة التنموية / المفرق-إربد'],
  zarqa: ['مدينة الضليل الصناعية', 'المنطقة الحرة – الزرقاء', 'الهاشمية / الحلابات الصناعية'],
  balqa: ['منطقة الفحيص / ماحص الصناعية', 'السلط الصناعية', 'الأغوار الوسطى الزراعية اللوجستية'],
  madaba: ['مأدبا الصناعية', 'الطريق الصحراوي – الجيزة الصناعية'],
  karak: ['مدينة الحسين بن عبدالله الثاني الصناعية (الكرك)', 'مناطق التعدين واللوجستيات الجنوبية'],
  tafilah: ['الطفيلة الصناعية', 'الحسا التعدينية'],
  maan: ['منطقة معان التنموية الصناعية', 'المحور الصناعي الصحراوي'],
  aqaba: ['المنطقة الاقتصادية الخاصة (ASEZA)', 'القويرة الصناعية', 'المجمع الصناعي الجنوبي / الميناء'],
  jerash: ['المنطقة الحرفية والصناعية – جرش'],
  ajloun: ['المنطقة الحرفية – عجلون / كفرنجة'],
  mafraq: ['منطقة الملك الحسين بن طلال التنموية (المفرق)', 'منطقة المفرق الصناعية والزراعية'],
};

const UTILITY_NAMES_AR: Record<UtilityCompanyId, string> = {
  JEPCO: 'شركة الكهرباء الأردنية (JEPCO)',
  IDECO: 'شركة كهرباء محافظة إربد (IDECO)',
  EDCO: 'شركة توزيع الكهرباء (EDCO)',
};

/**
 * Phase 2 Core Knowledge Table: Maps Governorate -> Utility -> Optimal Tilt -> Tariffs & Zones
 */
export function resolveGovernorateSolarContext(
  governorateId: string,
  latOverride?: number
): GovernorateSolarContextRow {
  const gov = JORDAN_GOVERNORATES.find((g) => g.id === governorateId) ?? JORDAN_GOVERNORATES[0];
  const tiltAnalysis = analyzeGovernorateTiltAngles({
    governorateId: gov.id,
    latitudeDegOverride: latOverride ?? gov.lat,
    systemPr: 0.79,
  });

  return {
    governorate: gov,
    utilityId: gov.utilityId,
    utilityNameAr: UTILITY_NAMES_AR[gov.utilityId],
    optimalTiltDeg: tiltAnalysis.pvgisCalibratedAnnualTiltDeg,
    summerTiltDeg: tiltAnalysis.twoSeasonTilts.summerAprToSepDeg,
    winterTiltDeg: tiltAnalysis.twoSeasonTilts.winterOctToMarDeg,
    psh: gov.psh,
    residentialSubsidizedRangeAr: '33 – 200 فلس/kWh (مدعوم) | 120 فلس (غير مدعوم)',
    commercialTariffAr: '120 – 175 فلس/kWh + صافي الفوترة',
    industrialTariffAr: 'تعرفة الطاقة + تعرفة الطلب (~4.8 د.أ/kW)',
    industrialZonesAr: INDUSTRIAL_ZONES_BY_GOV[gov.id] ?? [gov.municipalitiesAr[0] ?? gov.nameAr],
    commercialHubsAr: gov.municipalitiesAr,
  };
}

export function resolveLocationByPin(lat: number, lng: number) {
  const resolved = resolveClimateStressByCoordinates(lat, lng);
  const ctx = resolveGovernorateSolarContext(resolved.governorateId, lat);
  return {
    lat,
    lng,
    governorateId: resolved.governorateId,
    governorateNameAr: resolved.governorateNameAr,
    municipalityAr:
      resolved.municipalityAr || resolved.governorate.municipalitiesAr[0] || resolved.governorateNameAr,
    utilityId: resolved.utilityId,
    utilityNameAr: ctx.utilityNameAr,
    optimalTiltDeg: ctx.optimalTiltDeg,
    summerTiltDeg: ctx.summerTiltDeg,
    winterTiltDeg: ctx.winterTiltDeg,
  };
}

export const DEFAULT_RESIDENTIAL_DRAFT: ResidentialFlowDraft = {
  step: 1,
  governorateId: 'amman',
  municipalityAr: 'أمانة عمّان الكبرى',
  lat: 31.9539,
  lng: 35.9106,
  optimalTiltDeg: 30,
  utilityId: 'JEPCO',
  gpsPinned: false,
  phase: '1_phase',
  tariffSector: 'residential_subsidized',
  inputMode: 'bill',
  monthlyBillJod: 115,
  monthlyKwh: 850,
  peakTiming: 'nighttime',
};

export const DEFAULT_COMMERCIAL_DRAFT: CommercialFlowDraft = {
  step: 1,
  activityType: 'clinic_hospital',
  governorateId: 'amman',
  commercialZoneAr: 'أمانة عمّان الكبرى',
  availableRoofAreaM2: 180,
  inputMode: 'bill',
  monthlyBillJod: 650,
  monthlyKwh: 4200,
  hasCentralDaytimeCooling: true,
  commercialTariffTier: 'commercial_large',
};

export const DEFAULT_INDUSTRIAL_DRAFT: IndustrialFlowDraft = {
  step: 1,
  governorateId: 'amman',
  industrialZoneAr: 'مدينة الملك عبدالله الثاني الصناعية (سحاب)',
  spaceType: 'factory_roof',
  hasWheeling: false,
  peakDemandKw: 180,
  demandChargeJodPerKwMonth: 4.8,
  monthlyKwh: 42000,
  shiftCurve: 'daytime_only',
  hasBackupDiesel: true,
  dieselHoursPerMonth: 28,
};

const STORAGE_KEY = 'shams_visitor_guided_flows_v1';

export function loadAllVisitorDrafts(): AllVisitorFlowDrafts {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as AllVisitorFlowDrafts;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveVisitorDraft<K extends VisitorSectorKey>(
  sector: K,
  draft: NonNullable<AllVisitorFlowDrafts[K]>
): void {
  try {
    const current = loadAllVisitorDrafts();
    const next: AllVisitorFlowDrafts = {
      ...current,
      lastSector: sector,
      [sector]: {
        ...draft,
        updatedAt: new Date().toISOString(),
      },
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function clearVisitorDraft(sector: VisitorSectorKey): void {
  try {
    const current = loadAllVisitorDrafts();
    delete current[sector];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage restrictions
  }
}
