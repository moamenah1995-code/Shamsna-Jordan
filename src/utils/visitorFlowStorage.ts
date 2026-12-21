import {
  JORDAN_GOVERNORATES,
  type GovernorateData,
  type RoofObstacleId,
  type UtilityCompanyId,
} from '../data/jordanSolarData';
import { resolveClimateStressByCoordinates } from './jordanGeoCsfResolver';
import { analyzeGovernorateTiltAngles } from './tiltOptimizerEngine';

export type VisitorSectorKey = 'residential' | 'commercial' | 'industrial';

export type ResidentialPeakTiming = 'daytime' | 'nighttime' | 'balanced';

export type ResidentialRoofTypeId = 'concrete' | 'sandwich_panel' | 'tile';

export type RoofMapTypeId = 'hybrid' | 'satellite' | 'roadmap' | 'terrain';

export type SurroundingBuildingsLevel = 'none' | 'partial_low' | 'adjacent_taller';

export type ShadingDirectionId = 'none' | 'south' | 'east' | 'west' | 'north' | 'multi';

export type CommercialActivityId =
  | 'clinic_hospital'
  | 'hotel'
  | 'mall_retail'
  | 'school_university'
  | 'offices'
  | 'restaurant_cafe'
  | 'gym_fitness'
  | 'supermarket'
  | 'other';

export type IndustrialActivityId =
  | 'food_processing'
  | 'plastic_rubber'
  | 'metal_fabrication'
  | 'chemical_plant'
  | 'pharmaceutical'
  | 'textile_garment'
  | 'small_workshop'
  | 'water_pumping'
  | 'cement_materials'
  | 'paper_packaging'
  | 'industrial_zone'
  | 'other';

export type CommercialTariffTierId =
  | 'commercial_standard'
  | 'commercial_large'
  | 'hospitality_medical';

export type IndustrialSpaceTypeId =
  | 'factory_roof'
  | 'parking_canopy'
  | 'open_land';

export type IndustrialShiftCurveId = 'shifts_24h' | 'daytime_only';

export type EnterpriseViewMode = 'visitor' | 'engineer';

export type EnterpriseShiftPatternId =
  | 'single_day'
  | 'two_shifts'
  | 'continuous_24_7'
  | 'seasonal'
  | 'intermittent';

export type EnterpriseRoofTypeId =
  | 'sandwich_panel'
  | 'flat_concrete'
  | 'tile_roof'
  | 'metal_sheet'
  | 'parking_canopy'
  | 'open_land';

export type EnterpriseAzimuthPresetId =
  | 'south'
  | 'south_east_west'
  | 'east_west'
  | 'north';

export type EnterpriseShadingLevelId = 'none' | 'partial' | 'heavy';

export type EnterpriseBandLevelId = 'low' | 'medium' | 'high';

export type CommercialMeterTypeId = '1_phase' | '3_phase_lv' | '3_phase_50plus';

export type IndustrialMeterTypeId = '3_phase_lv_400v' | '3_phase_mv_11_33kv';

export type ExistingCapBankId = 'auto' | 'manual' | 'none';

export type EnterpriseFinancingPrefId = 'capex' | 'ppa' | 'bank' | 'leasing' | 'compare';

export type EnterpriseSystemPrefId = 'on_grid' | 'hybrid' | 'off_grid' | 'compare';

export type EnterpriseQualityTierId = 'standard' | 'premium_eu' | 'economy';

export type CoolingShareBandId = 'lt_30' | 'b_30_60' | 'gt_60';

export type RoofOwnershipId = 'owned' | 'shared';

export type BuildingOwnershipId = 'owned' | 'leased';

export type CommercialMountingPrefId = 'rooftop' | 'carport' | 'bipv_facade';

export interface HourlyCsvSummary {
  fileName: string;
  rowCount: number;
  estimatedMonthlyKwh: number;
  peakKw: number;
  daytimeSharePct: number | null;
  importedAtIso: string;
}

export const ROOF_OBSTACLE_OPTIONS: Array<{
  id: RoofObstacleId;
  labelAr: string;
  hintAr: string;
  setbackLossPct: number;
}> = [
  {
    id: 'water_tank',
    labelAr: 'خزانات مياه',
    hintAr: 'تحتاج ارتداداً ~1.5 م لتجنب الظل',
    setbackLossPct: 2,
  },
  {
    id: 'solar_heater',
    labelAr: 'سخان شمسي',
    hintAr: 'يُفضل وضعه خلف الصفوف أو جهة الشمال',
    setbackLossPct: 1.5,
  },
  {
    id: 'parapet',
    labelAr: 'سور / بارابيت السطح',
    hintAr: 'سور مرتفع يسبب ظلاً صباحياً ومسائياً',
    setbackLossPct: 1.5,
  },
  {
    id: 'hvac_chiller',
    labelAr: 'وحدات تكييف خارجية',
    hintAr: 'مساحة صيانة وتهوية حول الوحدات',
    setbackLossPct: 1,
  },
];

export const SURROUNDING_BUILDING_OPTIONS: Array<{
  id: SurroundingBuildingsLevel;
  labelAr: string;
  descAr: string;
}> = [
  {
    id: 'none',
    labelAr: 'مفتوح بدون مبانٍ ملاصقة',
    descAr: 'سطح مكشوف للشمس معظم اليوم',
  },
  {
    id: 'partial_low',
    labelAr: 'مبانٍ مجاورة بنفس الارتفاع',
    descAr: 'احتمال ظل خفيف عند الشروق أو الغروب',
  },
  {
    id: 'adjacent_taller',
    labelAr: 'مبانٍ مجاورة أعلى من منزلي',
    descAr: 'احتمال ظل واضح يؤثر على الإنتاجية',
  },
];

export const SHADING_DIRECTION_OPTIONS: Array<{
  id: ShadingDirectionId;
  labelAr: string;
}> = [
  { id: 'south', labelAr: 'الجنوب (الأعلى تأثيراً)' },
  { id: 'east', labelAr: 'الشرق (صباحاً)' },
  { id: 'west', labelAr: 'الغرب (عصراً)' },
  { id: 'north', labelAr: 'الشمال (تأثير محدود)' },
  { id: 'multi', labelAr: 'عدة جهات' },
];

export function computeEstimatedShadingLossPct(params: {
  surroundingBuildings: SurroundingBuildingsLevel;
  shadingDirection: ShadingDirectionId;
  obstacles: RoofObstacleId[];
}): number {
  let baseLoss = 0;

  if (params.surroundingBuildings === 'partial_low') {
    if (params.shadingDirection === 'south') baseLoss = 5;
    else if (params.shadingDirection === 'multi') baseLoss = 6;
    else if (params.shadingDirection === 'east' || params.shadingDirection === 'west') baseLoss = 3;
    else baseLoss = 2;
  } else if (params.surroundingBuildings === 'adjacent_taller') {
    if (params.shadingDirection === 'south') baseLoss = 14;
    else if (params.shadingDirection === 'multi') baseLoss = 16;
    else if (params.shadingDirection === 'east' || params.shadingDirection === 'west') baseLoss = 9;
    else if (params.shadingDirection === 'north') baseLoss = 3;
    else baseLoss = 10;
  }

  const obstaclePenalty = params.obstacles.reduce((sum, id) => {
    const match = ROOF_OBSTACLE_OPTIONS.find((opt) => opt.id === id);
    return sum + (match?.setbackLossPct ?? 0);
  }, 0);

  return Math.min(25, Math.round(baseLoss + obstaclePenalty));
}

export function formatAzimuthDirectionAr(azimuthDeg: number): string {
  const norm = ((Math.round(azimuthDeg) % 360) + 360) % 360;
  if (norm >= 158 && norm <= 202) return `جنوب (${norm}°)`;
  if (norm > 112 && norm < 158) return `جنوب شرق (${norm}°)`;
  if (norm > 202 && norm < 248) return `جنوب غرب (${norm}°)`;
  if (norm >= 68 && norm <= 112) return `شرق (${norm}°)`;
  if (norm >= 248 && norm <= 292) return `غرب (${norm}°)`;
  if (norm > 22 && norm < 68) return `شمال شرق (${norm}°)`;
  if (norm > 292 && norm < 338) return `شمال غرب (${norm}°)`;
  return `شمال (${norm}°)`;
}

export interface ResidentialFlowDraft {
  step: 1 | 2 | 3 | 4;
  governorateId: string;
  municipalityAr: string;
  lat: number;
  lng: number;
  optimalTiltDeg: number;
  utilityId: UtilityCompanyId;
  gpsPinned: boolean;
  siteAddressAr?: string;
  roofInspected?: boolean;
  roofAreaM2?: number | null;
  roofType?: ResidentialRoofTypeId;
  roofAzimuthDeg?: number;
  buildingFloors?: number;
  buildingHeightM?: number;
  obstacles?: RoofObstacleId[];
  surroundingBuildings?: SurroundingBuildingsLevel;
  shadingDirection?: ShadingDirectionId;
  shadingLossPct?: number;
  roofPolygon?: Array<{ lat: number; lng: number }>;
  preferredMapType?: RoofMapTypeId;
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
  viewMode?: EnterpriseViewMode;
  facilityName?: string;
  activityType: CommercialActivityId;
  customActivityAr?: string;
  governorateId: string;
  commercialZoneAr: string;
  availableRoofAreaM2: number;
  roofType?: EnterpriseRoofTypeId;
  azimuthPreset?: EnterpriseAzimuthPresetId;
  shadingLevel?: EnterpriseShadingLevelId;
  inputMode: 'bill' | 'kwh';
  monthlyBillJod: number;
  monthlyKwh: number;
  shiftPattern?: EnterpriseShiftPatternId;
  daytimeConsumptionBand?: EnterpriseBandLevelId;
  hasCentralDaytimeCooling: boolean;
  commercialTariffTier: CommercialTariffTierId;
  meterType?: CommercialMeterTypeId;
  hasMultiBranchWheeling?: boolean;
  transformerKva?: number;
  powerFactor?: number;
  hasVfdOrInductionLoads?: boolean;
  budgetJod?: number | null;
  financingPref?: EnterpriseFinancingPrefId;
  discountRatePct?: number;
  hourlyCsvSummary?: HourlyCsvSummary | null;
  buildingAreaM2?: number;
  coolingShareBand?: CoolingShareBandId;
  roofOwnership?: RoofOwnershipId;
  hasGlassFacade?: boolean;
  buildingOwnership?: BuildingOwnershipId;
  remainingLeaseYears?: number;
  commercialMountingPref?: CommercialMountingPrefId;
  updatedAt?: string;
}

export interface IndustrialFlowDraft {
  step: 1 | 2 | 3;
  viewMode?: EnterpriseViewMode;
  facilityName?: string;
  industryType?: IndustrialActivityId;
  customIndustryAr?: string;
  governorateId: string;
  industrialZoneAr: string;
  spaceType: IndustrialSpaceTypeId;
  roofType?: EnterpriseRoofTypeId;
  azimuthPreset?: EnterpriseAzimuthPresetId;
  shadingLevel?: EnterpriseShadingLevelId;
  availableRoofAreaM2?: number;
  hasWheeling: boolean;
  hasMultiBranchWheeling?: boolean;
  meterType?: IndustrialMeterTypeId;
  peakDemandKw: number;
  demandChargeJodPerKwMonth: number;
  monthlyKwh: number;
  shiftCurve: IndustrialShiftCurveId;
  shiftPattern?: EnterpriseShiftPatternId;
  inductiveLoadBand?: EnterpriseBandLevelId;
  hasBackupDiesel: boolean;
  dieselHoursPerMonth: number;
  transformerKva?: number;
  transformerCount?: number;
  powerFactor?: number;
  existingCapBank?: ExistingCapBankId;
  hasVfdOrInductionLoads?: boolean;
  coverageTargetPct?: 50 | 75 | 100 | 115;
  systemPref?: EnterpriseSystemPrefId;
  qualityTier?: EnterpriseQualityTierId;
  budgetJod?: number | null;
  financingPref?: EnterpriseFinancingPrefId;
  discountRatePct?: number;
  hourlyCsvSummary?: HourlyCsvSummary | null;
  minDaytimeLoadKw?: number;
  minNighttimeBaseLoadKw?: number;
  gridThdPct?: number;
  isHarshDustyEnv?: boolean;
  hasLithiumBatteries?: boolean;
  hasSoilBearingTestPlanned?: boolean;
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
  peakWindowAr: string;
  carbonBadgeNoteAr: string;
}> = [
  {
    id: 'mall_retail',
    labelAr: 'محل تجاري / مراكز تسوق (Retail)',
    defaultDaytimePct: 72,
    peakWindowAr: '10 صباحاً – 10 مساءً',
    carbonBadgeNoteAr: 'توافق ممتاز مع ساعات الإنتاج الشمسي وخفض تكلفة التكييف والإضاءة',
  },
  {
    id: 'offices',
    labelAr: 'مكتب / مجمع شركات وبنوك (Offices)',
    defaultDaytimePct: 78,
    peakWindowAr: '8 صباحاً – 5 مساءً',
    carbonBadgeNoteAr: 'أعلى تطابق مباشر نهاراً يحقق أسرع فترة استرداد ممكنة',
  },
  {
    id: 'restaurant_cafe',
    labelAr: 'مطعم / مقهى (Restaurant/Café)',
    defaultDaytimePct: 48,
    peakWindowAr: 'ذروة مزدوجة: 12–3 ظهراً و 7–11 مساءً',
    carbonBadgeNoteAr: 'ذروة مزدوجة تتطلب تحليلاً دقيقاً لملف الاستهلاك والتبريد',
  },
  {
    id: 'hotel',
    labelAr: 'فندق / شقق مفروشة (Hotel)',
    defaultDaytimePct: 58,
    peakWindowAr: 'تشغيل مستمر مع ذروة تكييف نهارية ومسائية',
    carbonBadgeNoteAr: 'خفض البصمة الكربونية يعزز تصنيف الفنادق البيئي (Green Key)',
  },
  {
    id: 'clinic_hospital',
    labelAr: 'مستشفى / عيادة طبية (Hospital/Clinic)',
    defaultDaytimePct: 68,
    peakWindowAr: 'أحمال طبية مستمرة وحرجة على مدار الساعة',
    carbonBadgeNoteAr: 'الأحمال الطبية الحرجة تستفيد من النظام الهجين وتخفيض الفاتورة النهارية',
  },
  {
    id: 'school_university',
    labelAr: 'مدرسة / جامعة / مركز تدريبي',
    defaultDaytimePct: 82,
    peakWindowAr: '8 صباحاً – 3 مساءً',
    carbonBadgeNoteAr: 'تطابق نهاري مثالي يقلص فترة الاسترداد إلى 3–4 سنوات غالباً',
  },
  {
    id: 'gym_fitness',
    labelAr: 'صالة رياضية / مركز لياقة (Gym)',
    defaultDaytimePct: 52,
    peakWindowAr: 'صباحاً ومغرباً مع تكييف وتسخين مياه',
    carbonBadgeNoteAr: 'خفض تكاليف التكييف وتسخين المياه والإضاءة على مدار العام',
  },
  {
    id: 'supermarket',
    labelAr: 'سوبرماركت / أسواق تموين وتبريد',
    defaultDaytimePct: 66,
    peakWindowAr: 'أحمال تبريد متواصلة 24/7',
    carbonBadgeNoteAr: 'أحمال الثلاجات والمبردات الثابتة تضمن استهلاكاً ذاتياً مرتفعاً',
  },
  {
    id: 'other',
    labelAr: 'نشاط تجاري آخر (تحديد مخصص)',
    defaultDaytimePct: 60,
    peakWindowAr: 'حسب ساعات دوام المنشأة',
    carbonBadgeNoteAr: 'يتم ضبط معامل الاستهلاك الذاتي بناءً على نمط الورديات المختار',
  },
];

export const INDUSTRIAL_ACTIVITIES: Array<{
  id: IndustrialActivityId;
  labelAr: string;
  defaultInductiveBand: EnterpriseBandLevelId;
}> = [
  { id: 'food_processing', labelAr: 'مصنع مواد غذائية (Food Processing)', defaultInductiveBand: 'medium' },
  { id: 'plastic_rubber', labelAr: 'مصنع بلاستيك ومطاط (Plastic & Rubber)', defaultInductiveBand: 'high' },
  { id: 'metal_fabrication', labelAr: 'مصنع معادن وحديد (Metal Fabrication)', defaultInductiveBand: 'high' },
  { id: 'chemical_plant', labelAr: 'مصنع كيماويات وأسمدة (Chemical Plant)', defaultInductiveBand: 'high' },
  { id: 'pharmaceutical', labelAr: 'مصنع أدوية ومستحضرات (Pharmaceutical)', defaultInductiveBand: 'medium' },
  { id: 'textile_garment', labelAr: 'مصنع نسيج وملابس (Textile & Garment)', defaultInductiveBand: 'medium' },
  { id: 'small_workshop', labelAr: 'ورشة صناعية صغيرة (Small Workshop)', defaultInductiveBand: 'medium' },
  { id: 'water_pumping', labelAr: 'محطة ضخ مياه (Water Pumping Station)', defaultInductiveBand: 'high' },
  { id: 'cement_materials', labelAr: 'مصنع أسمنت ومواد بناء', defaultInductiveBand: 'high' },
  { id: 'paper_packaging', labelAr: 'مصنع ورق وتعبئة (Paper & Packaging)', defaultInductiveBand: 'medium' },
  { id: 'industrial_zone', labelAr: 'منطقة صناعية / مجمّع لوجستي', defaultInductiveBand: 'medium' },
  { id: 'other', labelAr: 'نشاط صناعي آخر (تحديد مخصص)', defaultInductiveBand: 'medium' },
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
  siteAddressAr: '',
  roofInspected: false,
  roofAreaM2: null,
  roofType: 'concrete',
  roofAzimuthDeg: 180,
  buildingFloors: 2,
  buildingHeightM: 6.6,
  obstacles: [],
  surroundingBuildings: 'none',
  shadingDirection: 'none',
  shadingLossPct: 0,
  roofPolygon: [],
  preferredMapType: 'hybrid',
  phase: '1_phase',
  tariffSector: 'residential_subsidized',
  inputMode: 'bill',
  monthlyBillJod: 115,
  monthlyKwh: 850,
  peakTiming: 'nighttime',
};

export const DEFAULT_COMMERCIAL_DRAFT: CommercialFlowDraft = {
  step: 1,
  viewMode: 'visitor',
  facilityName: '',
  activityType: 'clinic_hospital',
  customActivityAr: '',
  governorateId: 'amman',
  commercialZoneAr: 'أمانة عمّان الكبرى',
  availableRoofAreaM2: 180,
  roofType: 'flat_concrete',
  azimuthPreset: 'south',
  shadingLevel: 'none',
  inputMode: 'bill',
  monthlyBillJod: 650,
  monthlyKwh: 4200,
  shiftPattern: 'single_day',
  daytimeConsumptionBand: 'high',
  hasCentralDaytimeCooling: true,
  commercialTariffTier: 'commercial_large',
  meterType: '3_phase_lv',
  hasMultiBranchWheeling: false,
  transformerKva: 100,
  powerFactor: 0.93,
  hasVfdOrInductionLoads: false,
  budgetJod: null,
  financingPref: 'compare',
  discountRatePct: 9,
  hourlyCsvSummary: null,
  buildingAreaM2: 260,
  coolingShareBand: 'b_30_60',
  roofOwnership: 'owned',
  hasGlassFacade: false,
  buildingOwnership: 'owned',
  remainingLeaseYears: 5,
  commercialMountingPref: 'rooftop',
};

export const DEFAULT_INDUSTRIAL_DRAFT: IndustrialFlowDraft = {
  step: 1,
  viewMode: 'visitor',
  facilityName: '',
  industryType: 'food_processing',
  customIndustryAr: '',
  governorateId: 'amman',
  industrialZoneAr: 'مدينة الملك عبدالله الثاني الصناعية (سحاب)',
  spaceType: 'factory_roof',
  roofType: 'sandwich_panel',
  azimuthPreset: 'south',
  shadingLevel: 'none',
  availableRoofAreaM2: 1800,
  hasWheeling: false,
  hasMultiBranchWheeling: false,
  meterType: '3_phase_lv_400v',
  peakDemandKw: 180,
  demandChargeJodPerKwMonth: 4.8,
  monthlyKwh: 42000,
  shiftCurve: 'daytime_only',
  shiftPattern: 'single_day',
  inductiveLoadBand: 'medium',
  hasBackupDiesel: true,
  dieselHoursPerMonth: 28,
  transformerKva: 400,
  transformerCount: 1,
  powerFactor: 0.89,
  existingCapBank: 'manual',
  hasVfdOrInductionLoads: true,
  coverageTargetPct: 100,
  systemPref: 'compare',
  qualityTier: 'standard',
  budgetJod: null,
  financingPref: 'compare',
  discountRatePct: 10,
  hourlyCsvSummary: null,
  minDaytimeLoadKw: 95,
  minNighttimeBaseLoadKw: 35,
  gridThdPct: 4.5,
  isHarshDustyEnv: true,
  hasLithiumBatteries: false,
  hasSoilBearingTestPlanned: true,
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
