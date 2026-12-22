import React, { useEffect, useMemo, useState } from 'react';
import {
  MANDATORY_ENGINEERING_DISCLAIMER_AR,
  SHADING_3D_WARNING_AR,
} from '../../constants/engineeringDisclaimer';
import { useLanguage } from '../../context/LanguageContext';
import {
  EnvironmentalDeratingQuickCards,
  computeEnvironmentalYieldFactor,
} from '../EnvironmentalDeratingQuickCards';
import {
  type CleaningPresetId,
  type SummerHeatZoneId,
  saveProjectSnapshot,
} from '../../utils/savedProjectsStorage';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Compass,
  FileDown,
  Info,
  MapPin,
  Printer,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { JORDAN_GOVERNORATES } from '../../data/jordanSolarData';
import { JORDAN_UTILITIES } from '../../data/jordanSolarData';
import { usePrices } from '../../lib/hooks/usePrices';
import {
  CalculatorInput,
  calculateSolarFeasibility,
  formatJod,
  formatNumber,
} from '../../utils/calculatorEngine';
import { validateMeterPhaseRequirements } from '../../utils/meterPhaseValidator';
import { inputValidator } from '../../utils/inputValidator';
import { InputValidationMessage } from '../InputValidationMessage';
import { MeterPhaseValidationCard } from '../MeterPhaseValidationCard';
import {
  EditableAssumptionsModal,
  type EditableEngineeringAssumptions,
} from '../EditableAssumptionsModal';
import {
  DEFAULT_RESIDENTIAL_DRAFT,
  ROOF_OBSTACLE_OPTIONS,
  SURROUNDING_BUILDING_OPTIONS,
  clearVisitorDraft,
  formatAzimuthDirectionAr,
  loadAllVisitorDrafts,
  resolveGovernorateSolarContext,
  saveVisitorDraft,
  type ResidentialFlowDraft,
  type ResidentialPeakTiming,
  type ResidentialRoofTypeId,
} from '../../utils/visitorFlowStorage';
import {
  BillOcrUploadBox,
  GuidedFlowHeaderProgress,
  type RoofInspectionPayload,
  SimplifiedGpsMapModal,
  VisitorPieBreakdownChart,
} from './GuidedFlowPrimitives';

interface ResidentialGuidedFlowProps {
  onBackToPortal: () => void;
  onSyncMainInput: (patch: Partial<CalculatorInput>) => void;
  onOpenQuotePage: () => void;
  onOpenEquipmentPage: () => void;
  onOpenDistributionPage: () => void;
  onOpenEngineerWithSpecs: () => void;
}

const STEP_LABELS = [
  'الموقع الجغرافي والشبكة',
  'مواصفات العداد الحالي',
  'نمط الاستهلاك والفاتورة',
  'النتيجة والخدمات المقدمة',
];

export const ResidentialGuidedFlow: React.FC<ResidentialGuidedFlowProps> = ({
  onBackToPortal,
  onSyncMainInput,
  onOpenQuotePage,
  onOpenEquipmentPage,
  onOpenDistributionPage,
  onOpenEngineerWithSpecs,
}) => {
  const { t, dir, isEn } = useLanguage();
  const { versionTick: priceVersionTick } = usePrices();
  const [draft, setDraft] = useState<ResidentialFlowDraft>(() => {
    const saved = loadAllVisitorDrafts().residential;
    return saved ? { ...DEFAULT_RESIDENTIAL_DRAFT, ...saved } : DEFAULT_RESIDENTIAL_DRAFT;
  });
  const [isMapModalOpen, setIsMapModalOpen] = useState(false);
  const [showEquipmentPdfPreview, setShowEquipmentPdfPreview] = useState(false);
  const [showLicensingGuide, setShowLicensingGuide] = useState(false);
  const [showAssumptionsModal, setShowAssumptionsModal] = useState(false);
  const [showSubsidyInfoModal, setShowSubsidyInfoModal] = useState(false);
  const [cleaningPreset, setCleaningPreset] = useState<CleaningPresetId>('monthly');
  const [heatZone, setHeatZone] = useState<SummerHeatZoneId>('standard_urban');
  const [justSavedProject, setJustSavedProject] = useState(false);
  const [customAssumptions, setCustomAssumptions] = useState<{
    assumptions: EditableEngineeringAssumptions;
    pr: number;
  } | null>(null);

  useEffect(() => {
    saveVisitorDraft('residential', draft);
  }, [draft]);

  const govContext = useMemo(
    () => resolveGovernorateSolarContext(draft.governorateId, draft.lat),
    [draft.governorateId, draft.lat]
  );

  const feasibilityResult = useMemo(() => {
    const mappedPattern =
      draft.peakTiming === 'daytime'
        ? 'active_day'
        : draft.peakTiming === 'nighttime'
          ? 'night_heavy'
          : 'balanced_high';
    const mappedPeakPeriod =
      draft.peakTiming === 'daytime'
        ? 'noon'
        : draft.peakTiming === 'nighttime'
          ? 'isha_night'
          : 'afternoon';
    const selfPct =
      draft.peakTiming === 'daytime' ? 62 : draft.peakTiming === 'balanced' ? 44 : 22;

    const resolvedAzimuth = draft.roofAzimuthDeg ?? 180;
    const resolvedShadingPct = draft.shadingLossPct ?? 0;
    const resolvedObstacles = draft.obstacles ?? [];
    const resolvedSiteAddress =
      draft.siteAddressAr || `${govContext.governorate.nameAr} - ${draft.municipalityAr}`;

    return calculateSolarFeasibility({
      inputMode: draft.inputMode,
      monthlyBillJod: draft.monthlyBillJod,
      monthlyKwh: draft.monthlyKwh,
      governorateId: draft.governorateId,
      municipalityAr: draft.municipalityAr,
      sector: draft.tariffSector,
      mountingType: 'rooftop',
      panelWattage: 610,
      billingScheme: 'net_billing',
      householdPattern: mappedPattern,
      peakConsumptionPeriod: mappedPeakPeriod,
      selfConsumptionRatioPct: selfPct,
      coverageTargetPct: 100,
      systemArchitecture: 'on_grid',
      contractualPhase: draft.phase,
      roofStructureType: draft.roofType ?? 'concrete',
      tiltDeg: draft.optimalTiltDeg,
      azimuthDeg: resolvedAzimuth,
      availableRoofAreaM2: draft.roofAreaM2 ?? null,
      obstacles: resolvedObstacles,
      hasPartialShading: resolvedShadingPct > 0,
      shadingLossPct: resolvedShadingPct > 0 ? resolvedShadingPct : undefined,
      siteLocation: {
        lat: draft.lat,
        lng: draft.lng,
        addressAr: resolvedSiteAddress,
        source: draft.gpsPinned ? 'gps' : 'search',
      },
    });
  }, [draft, govContext.governorate.nameAr, priceVersionTick]);

  // Sync draft into global platform calculator state so Quote / Engineer / Equipment pages inherit exact numbers
  useEffect(() => {
    const resolvedAzimuth = draft.roofAzimuthDeg ?? 180;
    const resolvedShadingPct = draft.shadingLossPct ?? 0;
    const resolvedObstacles = draft.obstacles ?? [];
    const resolvedSiteAddress =
      draft.siteAddressAr || `${govContext.governorate.nameAr} - ${draft.municipalityAr}`;

    onSyncMainInput({
      inputMode: draft.inputMode,
      monthlyBillJod: draft.monthlyBillJod,
      monthlyKwh: feasibilityResult.monthlyKwh,
      governorateId: draft.governorateId,
      municipalityAr: draft.municipalityAr,
      sector: draft.tariffSector,
      contractualPhase: draft.phase,
      roofStructureType: draft.roofType ?? 'concrete',
      tiltDeg: draft.optimalTiltDeg,
      azimuthDeg: resolvedAzimuth,
      availableRoofAreaM2: draft.roofAreaM2 ?? null,
      obstacles: resolvedObstacles,
      hasPartialShading: resolvedShadingPct > 0,
      shadingLossPct: resolvedShadingPct > 0 ? resolvedShadingPct : undefined,
      selfConsumptionRatioPct: feasibilityResult.selfConsumptionRatioPct,
      siteLocation: {
        lat: draft.lat,
        lng: draft.lng,
        addressAr: resolvedSiteAddress,
        source: draft.gpsPinned ? 'gps' : 'search',
      },
    });
  }, [
    draft,
    feasibilityResult.monthlyKwh,
    feasibilityResult.selfConsumptionRatioPct,
    govContext.governorate.nameAr,
    onSyncMainInput,
  ]);

  const utilityInfo = JORDAN_UTILITIES[draft.utilityId];
  const singlePhaseMaxAcKw = utilityInfo.technicalConstraints.singlePhaseMaxAcKw;

  // Dynamic 3-tier Jordan utility validator (1-phase max 5.0 kW AC, practical 3.6 kW AC, DC/AC <= 1.25).
  const meterPhaseValidation = useMemo(
    () =>
      validateMeterPhaseRequirements({
        systemSizeKWp: feasibilityResult.systemSizeKwp,
        inverterSizeKW: feasibilityResult.inverterCapacityKw,
        currentMeterPhase: draft.phase === '3_phase' ? '3' : '1',
        distributionCompany: draft.utilityId,
        dcAcRatio: feasibilityResult.dcAcRatio,
      }),
    [
      draft.phase,
      draft.utilityId,
      feasibilityResult.dcAcRatio,
      feasibilityResult.inverterCapacityKw,
      feasibilityResult.systemSizeKwp,
    ]
  );

  const step3ConsumptionValidation = useMemo(
    () =>
      draft.inputMode === 'bill'
        ? inputValidator.validateMonthlyBill(draft.monthlyBillJod, { isResidential: true })
        : inputValidator.validateMonthlyConsumption(draft.monthlyKwh, { isResidential: true }),
    [draft.inputMode, draft.monthlyBillJod, draft.monthlyKwh]
  );

  const step3RoofRatioValidation = useMemo(
    () =>
      inputValidator.validateRoofToSystemRatio(
        feasibilityResult.systemSizeKwp,
        draft.roofAreaM2 ?? null,
        'rooftop'
      ),
    [draft.roofAreaM2, feasibilityResult.systemSizeKwp]
  );

  const step3SystemSizeValidation = useMemo(
    () => inputValidator.validateSystemSize(feasibilityResult.systemSizeKwp, { isResidential: true }),
    [feasibilityResult.systemSizeKwp]
  );

  const handleAdvanceFromStep3 = () => {
    if (!step3ConsumptionValidation.isValid) {
      document.getElementById('residential-consumption-input')?.focus();
      return;
    }
    setStep(4);
  };

  const annualPreSolarBillJod = Math.round(feasibilityResult.monthlyBillJod * 12);
  const annualRemainingGridBillJod = Math.max(
    0,
    Math.round(annualPreSolarBillJod - feasibilityResult.annualSavingsJod)
  );

  const handleGovernorateChange = (govId: string) => {
    const nextCtx = resolveGovernorateSolarContext(govId);
    setDraft((prev) => ({
      ...prev,
      governorateId: nextCtx.governorate.id,
      municipalityAr: nextCtx.governorate.municipalitiesAr[0] ?? nextCtx.governorate.nameAr,
      lat: nextCtx.governorate.lat,
      lng: nextCtx.governorate.lng,
      optimalTiltDeg: nextCtx.optimalTiltDeg,
      utilityId: nextCtx.utilityId,
      gpsPinned: false,
    }));
  };

  const handleReset = () => {
    clearVisitorDraft('residential');
    setDraft(DEFAULT_RESIDENTIAL_DRAFT);
  };

  const setStep = (step: 1 | 2 | 3 | 4) => {
    setDraft((prev) => ({ ...prev, step }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleWhatsAppBooking = (topic: string) => {
    const obstaclesLabels = (draft.obstacles ?? [])
      .map((id) => ROOF_OBSTACLE_OPTIONS.find((opt) => opt.id === id)?.labelAr)
      .filter(Boolean)
      .join('، ');
    const roofLine = draft.roofInspected
      ? `\n• السطح: ${draft.roofAreaM2 ? `${draft.roofAreaM2} م²` : 'غير محدد'} | الاتجاه: ${formatAzimuthDirectionAr(
          draft.roofAzimuthDeg ?? 180
        )} | الارتفاع: ${draft.buildingFloors ?? 2} طوابق (~${draft.buildingHeightM ?? 6.6} م)` +
        `\n• العوائق والظل: ${obstaclesLabels || 'بدون عوائق محددة'} | فاقد ظل تقديري: ${draft.shadingLossPct ?? 0}%`
      : '';

    const msg =
      `مرحباً م. مؤمنة، أرغب بـ (${topic}) لمنزلي عبر منصة شمسنا الأردن:\n` +
      `• الموقع: ${govContext.governorate.nameAr} - ${draft.municipalityAr}\n` +
      `• شركة التوزيع: ${draft.utilityId} | زاوية الميل المثلى: ${draft.optimalTiltDeg}°${roofLine}\n` +
      `• العداد: ${draft.phase === '1_phase' ? '1 فاز' : '3 فاز'} | السعة المقترحة: ${formatNumber(
        feasibilityResult.systemSizeKwp,
        1
      )} kWp (${feasibilityResult.panelCount} لوح)\n` +
      `• التقدير: ${formatJod(feasibilityResult.estimatedCostAvgJod)} د.أ`;
    const url = `https://wa.me/962770795947?text=${encodeURIComponent(msg)}`;
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
  };

  const envFactor = computeEnvironmentalYieldFactor(cleaningPreset, heatZone);
  const localizedStepLabels = isEn
    ? ['Location & Roof', 'Consumption & Bill', 'System Preference', 'Preliminary Results']
    : STEP_LABELS;

  const handleSaveSnapshot = () => {
    const adjYield = Math.round(feasibilityResult.annualGenerationKwh * envFactor.multiplier);
    saveProjectSnapshot({
      name: `${isEn ? 'Residential' : 'منزلي'} — ${govContext.governorate.nameAr} (${formatNumber(feasibilityResult.systemSizeKwp, 1)} kWp)`,
      sector: 'residential',
      governorateNameAr: govContext.governorate.nameAr,
      systemSizeKwp: feasibilityResult.systemSizeKwp,
      annualYieldKwh: adjYield,
      estimatedCapexJod: Math.round(feasibilityResult.estimatedCostAvgJod),
      paybackYears: feasibilityResult.paybackYears,
      soilingLossPct: envFactor.soilingLossPct,
      tempDeratingPct: envFactor.peakTempLossPct,
      cleaningPreset,
      heatZone,
    });
    setJustSavedProject(true);
    window.setTimeout(() => setJustSavedProject(false), 2200);
  };

  return (
    <section dir={dir} className="py-8 sm:py-12 bg-slate-50 min-h-[75vh]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <GuidedFlowHeaderProgress
          sectorTitleAr={t('قطاع المنازل', 'Residential Sector')}
          currentStep={draft.step}
          totalSteps={4}
          stepLabels={localizedStepLabels}
          onBackToPortal={onBackToPortal}
          onResetDraft={handleReset}
        />

        <EnvironmentalDeratingQuickCards
          cleaningPreset={cleaningPreset}
          heatZone={heatZone}
          onChangeCleaning={setCleaningPreset}
          onChangeHeatZone={setHeatZone}
          onSaveProject={handleSaveSnapshot}
          justSaved={justSavedProject}
          baselineAnnualKwh={feasibilityResult.annualGenerationKwh}
          baselineAnnualSavingsJod={feasibilityResult.annualSavingsJod}
          baselineCapexJod={feasibilityResult.estimatedCostAvgJod}
          baselinePaybackYears={feasibilityResult.paybackYears}
          rfpContext={{
            sector: 'residential',
            governorateNameAr: govContext.governorate.nameAr,
            systemSizeKwp: feasibilityResult.systemSizeKwp,
            includesBatteryDefault: false,
          }}
          compact
        />

        {/* Step 1: Geographic Location & Grid */}
        {draft.step === 1 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-extrabold text-slate-900">
                {t('أين يقع منزلك؟', 'Where is your home located?')}
              </h2>
              <p className="text-sm text-slate-600">
                {t(
                  'اختر المحافظة والبلدية أو استخدم الخريطة لتعيين شركة التوزيع وزاوية الميل المثلى تلقائياً.',
                  'Pick your governorate and district or pin on the map to auto-assign utility rules and optimal tilt.'
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800">{t('المحافظة', 'Governorate')}</span>
                <select
                  value={draft.governorateId}
                  onChange={(e) => handleGovernorateChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {JORDAN_GOVERNORATES.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.nameAr} ({g.utilityId})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800">{t('المنطقة / البلدية', 'District / Municipality')}</span>
                <select
                  value={
                    govContext.governorate.municipalitiesAr.includes(draft.municipalityAr)
                      ? draft.municipalityAr
                      : govContext.governorate.municipalitiesAr[0] ?? ''
                  }
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, municipalityAr: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {govContext.governorate.municipalitiesAr.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Residential Roof Type Selector (باطون / شينكو / قرميد) */}
            <div className="space-y-2.5">
              <div className="text-xs font-extrabold text-slate-900">
                {t('نوع السطح المنزلي', 'Residential Roof Type')}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                {(
                  [
                    {
                      id: 'concrete',
                      title: t('باطون مسلح (سطح مستوٍ)', 'Flat Concrete Roof'),
                      hint: t(
                        'هيكل بزاوية ميل مثلى أو أثقال (Ballast) لحماية العزل المائي.',
                        'Optimal-tilt rack or ballasted frame to protect waterproofing.'
                      ),
                    },
                    {
                      id: 'sandwich_panel',
                      title: t('شينكو / ساندويتش بانل', 'Metal / Sandwich Panel'),
                      hint: t(
                        'تثبيت بمشابك مخصصة دون ثقب عشوائي مع مراعاة التهوية الخلفية.',
                        'Dedicated clamps avoiding random drilling with rear airflow.'
                      ),
                    },
                    {
                      id: 'tile',
                      title: t('قرميد مائل', 'Pitched Tile Roof'),
                      hint: t(
                        'خطافات فولاذية SS304 أسفل القرميد مع إحكام العزل ضد التسريب.',
                        'SS304 tile hooks underneath tiles with weatherproof sealing.'
                      ),
                    },
                  ] as Array<{ id: ResidentialRoofTypeId; title: string; hint: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, roofType: opt.id }))}
                    className={`${isEn ? 'text-left' : 'text-right'} p-3.5 rounded-xl border transition-colors cursor-pointer ${
                      (draft.roofType ?? 'concrete') === opt.id
                        ? 'bg-amber-50/70 border-2 border-amber-500 text-slate-950'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    <div className="font-extrabold">{opt.title}</div>
                    <div className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                      {opt.hint}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-amber-50/60 border border-amber-300 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs font-extrabold text-amber-900">
                  {t(
                    'تحديد موقع المنزل ومعاينة السطح والظل عبر خرائط جوجل',
                    'Pin Home Location & Inspect Roof/Shading via Google Maps'
                  )}
                </div>
                <p className="text-xs text-slate-700">
                  بدّل بين القمر الصناعي والخرائط والتضاريس، حدّد حدود السطح ومساحته، وسجّل الخزانات وارتفاع المبنى والمباني المجاورة.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsMapModalOpen(true)}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 text-xs sm:text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>تحديد الموقع ومعاينة السطح (GPS)</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs">
              <div>
                <div className="text-slate-500">شركة التوزيع المعتمدة</div>
                <div className="font-extrabold text-slate-900 mt-0.5">
                  {govContext.utilityNameAr}
                </div>
              </div>
              <div>
                <div className="text-slate-500">زاوية الميل المثلى</div>
                <div className="font-mono-num font-extrabold text-amber-800 mt-0.5 tabular-nums">
                  {draft.optimalTiltDeg}° جنوباً (صيف {govContext.summerTiltDeg}° / شتاء {govContext.winterTiltDeg}°)
                </div>
              </div>
              <div>
                <div className="text-slate-500">الإحداثيات المستخرجة</div>
                <div dir="ltr" className="font-mono-num font-bold text-slate-800 mt-0.5 tabular-nums">
                  {formatNumber(draft.lat, 4)}°N, {formatNumber(draft.lng, 4)}°E
                </div>
              </div>
            </div>

            {draft.roofInspected && (
              <div className="bg-emerald-50/50 border border-emerald-200 rounded-xl p-4 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-extrabold text-emerald-900">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    <span>ملخص معاينة السطح والظل المعتمد</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsMapModalOpen(true)}
                    className="text-[11px] font-bold text-slate-800 hover:text-amber-800 underline underline-offset-2 cursor-pointer"
                  >
                    تعديل على الخريطة
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  <div>
                    <div className="text-slate-500">المساحة والاتجاه</div>
                    <div className="font-bold text-slate-900 mt-0.5 tabular-nums">
                      {draft.roofAreaM2 ? `${draft.roofAreaM2} م²` : 'غير محددة'} ·{' '}
                      {formatAzimuthDirectionAr(draft.roofAzimuthDeg ?? 180)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">ارتفاع المبنى</div>
                    <div className="font-bold text-slate-900 mt-0.5 tabular-nums">
                      {draft.buildingFloors ?? 2} طوابق (~{formatNumber(draft.buildingHeightM ?? 6.6, 1)} م)
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">العوائق على السطح</div>
                    <div className="font-bold text-slate-900 mt-0.5">
                      {(draft.obstacles ?? []).length > 0
                        ? (draft.obstacles ?? [])
                            .map((id) => ROOF_OBSTACLE_OPTIONS.find((opt) => opt.id === id)?.labelAr)
                            .filter(Boolean)
                            .join('، ')
                        : 'بدون عوائق محددة'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">المباني والظل</div>
                    <div className="font-bold text-slate-900 mt-0.5 tabular-nums">
                      {
                        SURROUNDING_BUILDING_OPTIONS.find(
                          (o) => o.id === (draft.surroundingBuildings ?? 'none')
                        )?.labelAr
                      }{' '}
                      ({draft.shadingLossPct ?? 0}%)
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={onBackToPortal}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-700 hover:text-slate-900 cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
                <span>تغيير القطاع</span>
              </button>

              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-2 min-h-[44px] px-6 py-2.5 text-xs sm:text-sm font-extrabold text-white bg-slate-900 hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                <span>التالي: مواصفات العداد</span>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Meter Specifications */}
        {draft.step === 2 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-extrabold text-slate-900">
                ما هي مواصفات عداد الكهرباء الحالي؟
              </h2>
              <p className="text-sm text-slate-600">
                تحدد هذه الخطوة الحد الأعلى لقدرة العاكس المتاح دون ترقية وتطبيق شريحة التعرفة الصحيحة.
              </p>
            </div>

            <div className="space-y-3">
              <div className="text-xs font-extrabold text-slate-900">1. نوع الطور (Phase)</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, phase: '1_phase' }))}
                  className={`text-right p-4 rounded-xl border transition-colors cursor-pointer ${
                    draft.phase === '1_phase'
                      ? 'bg-amber-50/70 border-2 border-amber-500 text-slate-950'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400'
                  }`}
                >
                  <div className="text-sm font-extrabold">أحادي الطور (1 فاز)</div>
                  <div className="text-xs text-slate-600 mt-1">
                    العداد المنزلي التقليدي — يدعم عاكس حتى {singlePhaseMaxAcKw} kW AC بدون ترقية
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, phase: '3_phase' }))}
                  className={`text-right p-4 rounded-xl border transition-colors cursor-pointer ${
                    draft.phase === '3_phase'
                      ? 'bg-amber-50/70 border-2 border-amber-500 text-slate-950'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400'
                  }`}
                >
                  <div className="text-sm font-extrabold">ثلاثي الطور (3 فاز)</div>
                  <div className="text-xs text-slate-600 mt-1">
                    للفل والمنازل الكبيرة والأحمال العالية — يدعم الأنظمة فوق 5 kW
                  </div>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-extrabold text-slate-900">2. نوع التعرفة الحالية</div>
                <button
                  type="button"
                  onClick={() => setShowSubsidyInfoModal(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 hover:underline underline-offset-4 cursor-pointer"
                >
                  <Info className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>ما هي شروط الدعم والتعرفة ومنح JREEEF؟</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, tariffSector: 'residential_subsidized' }))
                  }
                  className={`text-right p-4 rounded-xl border transition-colors cursor-pointer ${
                    draft.tariffSector === 'residential_subsidized'
                      ? 'bg-amber-50/70 border-2 border-amber-500 text-slate-950'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400'
                  }`}
                >
                  <div className="text-sm font-extrabold">مدعوم (شريحة تصل إلى 200 فلس)</div>
                  <div className="text-xs text-slate-600 mt-1">
                    عداد منزلي مدعوم من الحكومة (شرائح 50 ثم 100 ثم 200 فلس/kWh)
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, tariffSector: 'residential_unsubsidized' }))
                  }
                  className={`text-right p-4 rounded-xl border transition-colors cursor-pointer ${
                    draft.tariffSector === 'residential_unsubsidized'
                      ? 'bg-amber-50/70 border-2 border-amber-500 text-slate-950'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400'
                  }`}
                >
                  <div className="text-sm font-extrabold">غير مدعوم (تعرفة ثابتة 120 فلس+)</div>
                  <div className="text-xs text-slate-600 mt-1">
                    اشتراك غير مدعوم أو منزل ثانٍ / شاليه بتعرفة موحدة
                  </div>
                </button>
              </div>
            </div>

            {draft.phase === '1_phase' && (
              <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 text-xs text-amber-950 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  قيد تنظيمي إلزامي: الأنظمة أحادية الفاز مسموحة حتى حد أقصى للقدرة (عادة 5–6 كيلوواط حسب تعميم هيئة تنظيم قطاع الطاقة والمعادن EMRC وشركة التوزيع الحالي). ما يتجاوز ذلك يتطلب نظاماً ثلاثي الفازات مع موافقة فنية على توازن الأحمال (Load Balancing) وتكاليف ترقية عداد (تبدأ من نحو 320 د.أ حسب حالة الشبكة).
                </span>
              </div>
            )}

            <div className="flex items-center justify-between pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-700 hover:text-slate-900 cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
                <span>السابق</span>
              </button>

              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-2 min-h-[44px] px-6 py-2.5 text-xs sm:text-sm font-extrabold text-white bg-slate-900 hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                <span>التالي: نمط الاستهلاك</span>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Consumption Pattern & Bill OCR */}
        {draft.step === 3 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-extrabold text-slate-900">
                كم تبلغ فاتورتك الشهرية ومتى يكون استهلاكك أعلى؟
              </h2>
              <p className="text-sm text-slate-600">
                أدخل قيمة الفاتورة أو الاستهلاك أو ارفع صورة الفاتورة لقراءتها تلقائياً.
              </p>
            </div>

            <BillOcrUploadBox
              onExtracted={(patch) =>
                setDraft((prev) => ({
                  ...prev,
                  inputMode: patch.inputMode ?? prev.inputMode,
                  monthlyKwh: patch.monthlyKwh ?? prev.monthlyKwh,
                  monthlyBillJod: patch.monthlyBillJod ?? prev.monthlyBillJod,
                  tariffSector: patch.tariffSector ?? prev.tariffSector,
                  phase: patch.phase ?? prev.phase,
                }))
              }
            />

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, inputMode: 'bill' }))}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer ${
                    draft.inputMode === 'bill'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  الإدخال بقيمة الفاتورة (د.أ)
                </button>
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, inputMode: 'kwh' }))}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer ${
                    draft.inputMode === 'kwh'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200'
                  }`}
                >
                  الإدخال بالكيلوواط ساعة (kWh)
                </button>
              </div>

              {draft.inputMode === 'bill' ? (
                <div className="space-y-1.5">
                  <label
                    htmlFor="residential-consumption-input"
                    className="block text-xs font-bold text-slate-800"
                  >
                    متوسط قيمة الفاتورة الشهرية (دينار أردني)
                  </label>
                  <input
                    id="residential-consumption-input"
                    type="number"
                    min={5}
                    max={50000}
                    aria-invalid={step3ConsumptionValidation.severity === 'error'}
                    aria-describedby="residential-consumption-error"
                    value={draft.monthlyBillJod}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        monthlyBillJod: e.target.value === '' ? 0 : Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className={`w-full sm:w-64 px-4 py-2.5 font-mono-num text-base font-extrabold text-slate-900 border-2 rounded-xl focus:outline-none focus:ring-2 tabular-nums ${
                      step3ConsumptionValidation.severity === 'error'
                        ? 'input-error bg-rose-50/40 border-rose-500 focus:ring-rose-500'
                        : step3ConsumptionValidation.severity === 'warning'
                        ? 'input-warning bg-amber-50/30 border-amber-500 focus:ring-amber-500'
                        : 'bg-slate-50 border-slate-200 focus:ring-amber-500'
                    }`}
                  />
                  <InputValidationMessage
                    id="residential-consumption-error"
                    outcome={step3ConsumptionValidation}
                  />
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label
                    htmlFor="residential-consumption-input"
                    className="block text-xs font-bold text-slate-800"
                  >
                    متوسط الاستهلاك الشهري (kWh / شهر)
                  </label>
                  <input
                    id="residential-consumption-input"
                    type="number"
                    min={50}
                    max={500000}
                    aria-invalid={step3ConsumptionValidation.severity === 'error'}
                    aria-describedby="residential-consumption-error"
                    value={draft.monthlyKwh}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        monthlyKwh: e.target.value === '' ? 0 : Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className={`w-full sm:w-64 px-4 py-2.5 font-mono-num text-base font-extrabold text-slate-900 border-2 rounded-xl focus:outline-none focus:ring-2 tabular-nums ${
                      step3ConsumptionValidation.severity === 'error'
                        ? 'input-error bg-rose-50/40 border-rose-500 focus:ring-rose-500'
                        : step3ConsumptionValidation.severity === 'warning'
                        ? 'input-warning bg-amber-50/30 border-amber-500 focus:ring-amber-500'
                        : 'bg-slate-50 border-slate-200 focus:ring-amber-500'
                    }`}
                  />
                  <InputValidationMessage
                    id="residential-consumption-error"
                    outcome={step3ConsumptionValidation}
                  />
                </div>
              )}

              {step3ConsumptionValidation.severity === 'valid' &&
                step3SystemSizeValidation.severity !== 'valid' && (
                  <InputValidationMessage outcome={step3SystemSizeValidation} />
                )}

              {step3RoofRatioValidation.severity !== 'valid' && (
                <InputValidationMessage outcome={step3RoofRatioValidation} />
              )}
            </div>

            <div className="space-y-3">
              <div className="text-xs font-extrabold text-slate-900">
                متى يكون استهلاكك أعلى؟
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    {
                      id: 'daytime',
                      title: 'نهاراً',
                      hint: 'وجود عائلة أو عمل من المنزل وقت الشمس — أعلى توفير مباشر',
                    },
                    {
                      id: 'nighttime',
                      title: 'ليلاً',
                      hint: 'أغلب التواجد والتكييف بعد الغروب',
                    },
                    {
                      id: 'balanced',
                      title: 'متوازن',
                      hint: 'استهلاك موزع بين النهار والمساء',
                    },
                  ] as Array<{ id: ResidentialPeakTiming; title: string; hint: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, peakTiming: opt.id }))}
                    className={`text-right p-4 rounded-xl border transition-colors cursor-pointer ${
                      draft.peakTiming === opt.id
                        ? 'bg-amber-50/70 border-2 border-amber-500 text-slate-950'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    <div className="text-sm font-extrabold">{opt.title}</div>
                    <div className="text-xs text-slate-600 mt-1 leading-relaxed">{opt.hint}</div>
                  </button>
                ))}
              </div>
            </div>

            <MeterPhaseValidationCard validation={meterPhaseValidation} compact />

            <div className="flex items-center justify-between pt-4 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-700 hover:text-slate-900 cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
                <span>السابق</span>
              </button>

              <button
                type="button"
                onClick={handleAdvanceFromStep3}
                className="inline-flex items-center gap-2 min-h-[44px] px-6 py-2.5 text-xs sm:text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl cursor-pointer"
              >
                <span>عرض النتيجة الهندسية</span>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Final Output & Tailored Services */}
        {draft.step === 4 && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-amber-800">
                    {govContext.governorate.nameAr} · {draft.municipalityAr} · {draft.utilityId} · زاوية الميل {draft.optimalTiltDeg}°
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                    النظام المنزلي المقترح لمشروعك
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowAssumptionsModal(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:border-slate-900 text-xs font-bold text-slate-800 cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                    <span>الافتراضات الهندسية (وضع الخبير)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="text-xs font-bold text-slate-600 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
                  >
                    تعديل المدخلات
                  </button>
                </div>
              </div>

              {customAssumptions && (
                <div className="bg-slate-900 text-slate-100 rounded-xl px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2">
                  <span>
                    معاينة وضع الخبير مفعّلة: <strong dir="ltr" className="font-mono-num text-amber-300">PR = {formatNumber(customAssumptions.pr * 100, 1)}%</strong> · <strong dir="ltr" className="font-mono-num text-amber-300">PSH = {formatNumber(customAssumptions.assumptions.psh, 2)}</strong> · تدهور {formatNumber(customAssumptions.assumptions.degradationPctPerYr, 2)}%/سنة (إنتاج تقديري: <strong dir="ltr" className="font-mono-num text-emerald-300">{formatNumber(feasibilityResult.systemSizeKwp * customAssumptions.assumptions.psh * customAssumptions.pr * 365, 0)} kWh/yr</strong>)
                  </span>
                  <button
                    type="button"
                    onClick={() => setCustomAssumptions(null)}
                    className="text-amber-300 underline underline-offset-2 font-bold cursor-pointer"
                  >
                    إلغاء المعاينة
                  </button>
                </div>
              )}

              <div className="bg-amber-50/60 border border-amber-200 rounded-xl px-4 py-2.5 text-[11px] text-amber-950 leading-relaxed">
                <strong>تنويه تنظيمي:</strong> تعتمد الجدوى المالية على <strong>نظام صافي الفوترة (Net Billing) الساري</strong> لدى {draft.utilityId} (وليس صافي القياس السابق 1:1). مخرجات هذه الحاسبة دراسة جدوى أولية ولا تغني عن الكشف الميداني.
              </div>

              <MeterPhaseValidationCard validation={meterPhaseValidation} compact />

              {/* Primary KPI Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="bg-amber-50/70 border border-amber-300 rounded-xl p-4">
                  <div className="text-xs text-slate-600">حجم النظام المقترح</div>
                  <div dir="ltr" className="font-mono-num text-xl font-extrabold text-slate-950 mt-1 tabular-nums">
                    {formatNumber(feasibilityResult.systemSizeKwp, 1)} kWp
                  </div>
                  <div className="text-[11px] text-amber-900 font-semibold mt-0.5">
                    {feasibilityResult.panelCount} لوح (610W) · مساحة ~{feasibilityResult.requiredAreaM2} م²
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-600">التكلفة التقديرية الشاملة</div>
                  <div className="font-mono-num text-xl font-extrabold text-slate-900 mt-1 tabular-nums">
                    {formatJod(feasibilityResult.estimatedCostAvgJod)} د.أ
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    النطاق: {formatJod(feasibilityResult.estimatedCostMinJod)}–{formatJod(feasibilityResult.estimatedCostMaxJod)} د.أ
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-600">فترة الاسترداد</div>
                  <div className="font-mono-num text-xl font-extrabold text-emerald-700 mt-1 tabular-nums">
                    {feasibilityResult.paybackYears !== null
                      ? `${formatNumber(feasibilityResult.paybackYears, 1)} سنة`
                      : '> 25 سنة'}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    وفق صافي الفوترة الأردني
                  </div>
                </div>

                <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-4">
                  <div className="text-xs text-slate-600">التوفير السنوي المتوقع</div>
                  <div className="font-mono-num text-xl font-extrabold text-emerald-800 mt-1 tabular-nums">
                    {formatJod(feasibilityResult.annualSavingsJod)} د.أ/سنة
                  </div>
                  <div className="text-[11px] text-emerald-700 mt-0.5">
                    ~{formatJod(feasibilityResult.monthlySavingsJod)} د.أ/شهر
                  </div>
                </div>
              </div>
            </div>

            {/* Visual Pie Chart: Pay Grid vs Save Solar */}
            <VisitorPieBreakdownChart
              annualSavingsJod={feasibilityResult.annualSavingsJod}
              annualRemainingGridBillJod={annualRemainingGridBillJod}
            />

            {/* Available Services Section */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
              <div className="space-y-1">
                <h3 className="font-display text-lg font-extrabold text-slate-900">
                  الخدمات المتاحة لهذا المسار
                </h3>
                <p className="text-xs text-slate-600">
                  اختر الإجراء التالي المناسب لك مع الاحتفاظ بكامل مواصفاتك المحسوبة
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Service 1: Recommended Parts PDF Guide */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-amber-700">
                      <FileDown className="w-4.5 h-4.5" aria-hidden="true" />
                    </div>
                    <h4 className="font-display text-sm font-extrabold text-slate-900">
                      دليل القطع المقترحة (PDF)
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      الألواح ({feasibilityResult.panelCount}×610W)، الإنفرتر ({feasibilityResult.inverterCapacityKw} kW)، القواطع والكابلات المعتمدة.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setShowEquipmentPdfPreview(true)}
                      className="flex-1 px-3 py-2 text-xs font-extrabold text-slate-900 bg-white border border-slate-300 hover:border-amber-500 rounded-lg cursor-pointer"
                    >
                      تحميل / طباعة PDF
                    </button>
                    <button
                      type="button"
                      onClick={onOpenEquipmentPage}
                      className="px-3 py-2 text-xs font-bold text-amber-800 hover:underline cursor-pointer"
                    >
                      التفاصيل
                    </button>
                  </div>
                </div>

                {/* Service 2: Free Field Survey / Quote Review with Eng. Moameneh */}
                <div className="bg-amber-50/50 border border-amber-300 rounded-xl p-4 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="w-9 h-9 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center">
                      <CalendarCheck className="w-4.5 h-4.5" aria-hidden="true" />
                    </div>
                    <h4 className="font-display text-sm font-extrabold text-slate-900">
                      كشف ميداني مجاني / مراجعة عرض سعر
                    </h4>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      احجز موعداً أو ارفع عرض سعر لمراجعته مباشرة مع م. مؤمنة أحمد العليمات.
                    </p>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleWhatsAppBooking('حجز كشف ميداني مجاني / مراجعة عرض سعر')}
                      className="w-full px-3 py-2 text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-lg cursor-pointer"
                    >
                      حجز عبر واتساب م. مؤمنة
                    </button>
                    <button
                      type="button"
                      onClick={onOpenQuotePage}
                      className="w-full px-3 py-1.5 text-xs font-bold text-slate-800 hover:text-amber-800 cursor-pointer"
                    >
                      طلب 3 عروض أسعار عبر النموذج ←
                    </button>
                  </div>
                </div>

                {/* Service 3: Municipality & Utility Licensing Guide */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-emerald-700">
                      <Building2 className="w-4.5 h-4.5" aria-hidden="true" />
                    </div>
                    <h4 className="font-display text-sm font-extrabold text-slate-900">
                      دليل الترخيص لبلديتك وشركة التوزيع
                    </h4>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      متطلبات {draft.municipalityAr} وشركة {draft.utilityId} وتركيب العداد ثنائي الاتجاه.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setShowLicensingGuide((v) => !v)}
                      className="flex-1 px-3 py-2 text-xs font-extrabold text-slate-900 bg-white border border-slate-300 hover:border-slate-900 rounded-lg cursor-pointer"
                    >
                      {showLicensingGuide ? 'إخفاء الخطوات' : 'عرض الإجراءات الآن'}
                    </button>
                    <button
                      type="button"
                      onClick={onOpenDistributionPage}
                      className="px-3 py-2 text-xs font-bold text-amber-800 hover:underline cursor-pointer"
                    >
                      الدليل الكامل
                    </button>
                  </div>
                </div>
              </div>

              {showLicensingGuide && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-sm font-extrabold text-slate-900">
                      إجراءات الترخيص والربط لـ {draft.municipalityAr} ({utilityInfo.shortName})
                    </h4>
                    <span className="text-xs font-bold text-emerald-700">
                      {utilityInfo.governoratesAr}
                    </span>
                  </div>
                  <ul className="space-y-2 text-xs text-slate-700 list-disc pr-5">
                    <li>سند التسجيل (القوشان) + مخطط أراضي ومخطط موقع تنظيمي حديث صادر عن {draft.municipalityAr}.</li>
                    <li>صورة هوية المالك + آخر فاتورة كهرباء باسم المشترك أو موافقة خطية من المالك.</li>
                    <li>مخطط أحادي الخط (SLD) مختوم من مهندس نقابي يوضح العاكس والحماية ({draft.phase === '3_phase' ? '3 فاز' : '1 فاز'}).</li>
                    <li>موافقة البلدية أو أمانة عمّان على ارتفاع الهيكل إذا كان نظام مظلة مرتفعة، ثم فحص {utilityInfo.shortName} وتركيب العداد ثنائي الاتجاه.</li>
                  </ul>
                </div>
              )}

              <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                <button
                  type="button"
                  onClick={onOpenEngineerWithSpecs}
                  className="inline-flex items-center gap-1.5 font-extrabold text-slate-800 hover:text-amber-800 cursor-pointer"
                >
                  <Compass className="w-4 h-4 text-amber-700" aria-hidden="true" />
                  <span>فتح هذه المدخلات في لوحة تحكم المهندسين (CAD &amp; BOQ)</span>
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  className="font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  حساب مشروع منزلي آخر
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Flexible Google Maps Roof & Shade Inspection Modal */}
      <SimplifiedGpsMapModal
        isOpen={isMapModalOpen}
        initialLat={draft.lat}
        initialLng={draft.lng}
        initialRoofAreaM2={draft.roofAreaM2 ?? null}
        initialAzimuthDeg={draft.roofAzimuthDeg ?? 180}
        initialFloors={draft.buildingFloors ?? 2}
        initialHeightM={draft.buildingHeightM ?? 6.6}
        initialObstacles={draft.obstacles ?? []}
        initialSurroundingBuildings={draft.surroundingBuildings ?? 'none'}
        initialShadingDirection={draft.shadingDirection ?? 'none'}
        initialRoofPolygon={draft.roofPolygon ?? []}
        initialMapType={draft.preferredMapType ?? 'hybrid'}
        onClose={() => setIsMapModalOpen(false)}
        onConfirmLocation={(payload: RoofInspectionPayload) =>
          setDraft((prev) => ({
            ...prev,
            lat: payload.resolved.lat,
            lng: payload.resolved.lng,
            governorateId: payload.resolved.governorateId,
            municipalityAr: payload.resolved.municipalityAr,
            utilityId: payload.resolved.utilityId,
            optimalTiltDeg: payload.resolved.optimalTiltDeg,
            siteAddressAr: payload.siteAddressAr,
            roofInspected: true,
            roofAreaM2: payload.roofAreaM2,
            roofAzimuthDeg: payload.roofAzimuthDeg,
            buildingFloors: payload.buildingFloors,
            buildingHeightM: payload.buildingHeightM,
            obstacles: payload.obstacles,
            surroundingBuildings: payload.surroundingBuildings,
            shadingDirection: payload.shadingDirection,
            shadingLossPct: payload.shadingLossPct,
            roofPolygon: payload.roofPolygon,
            preferredMapType: payload.preferredMapType,
            gpsPinned: true,
          }))
        }
      />

      {/* Printable Recommended Parts PDF Modal */}
      {showEquipmentPdfPreview && (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="معاينة دليل القطع المقترحة PDF"
        >
          <div className="bg-white rounded-2xl w-full max-w-2xl overflow-hidden border border-slate-200">
            <div className="no-print px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-extrabold text-slate-900">
                دليل القطع المقترحة الجاهز للطباعة / الحفظ كـ PDF
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-lg cursor-pointer"
                >
                  <Printer className="w-4 h-4" aria-hidden="true" />
                  <span>حفظ كـ PDF / طباعة</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowEquipmentPdfPreview(false)}
                  aria-label="إغلاق"
                  className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4 text-xs sm:text-sm">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <div className="font-display text-base font-extrabold text-slate-900">
                    شمسنا الأردن — دليل القطع المقترحة للمشروع المنزلي
                  </div>
                  <div className="text-xs text-slate-600">
                    الموقع: {govContext.governorate.nameAr} ({draft.municipalityAr}) · {draft.utilityId}
                  </div>
                </div>
                <div className="font-mono-num font-extrabold text-amber-800">
                  {formatNumber(feasibilityResult.systemSizeKwp, 1)} kWp
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex justify-between gap-2">
                  <span className="font-bold text-slate-900">الألواح الشمسية (N-Type — IEC 61215/61730)</span>
                  <span className="font-mono-num font-extrabold text-slate-800">
                    {feasibilityResult.panelCount} لوح × 610W
                  </span>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex justify-between gap-2">
                  <span className="font-bold text-slate-900">العاكس الشمسي (IP65 · مدرج في NEPCO Approved List)</span>
                  <span className="font-mono-num font-extrabold text-slate-800">
                    {feasibilityResult.inverterCapacityKw} kW ({draft.phase === '3_phase' ? '3 فاز' : '1 فاز'}) · Anti-Islanding
                  </span>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex justify-between gap-2">
                  <span className="font-bold text-slate-900">الكوابل والحماية الدنيا</span>
                  <span className="font-semibold text-slate-800 text-left">
                    H1Z2Z2-K 6mm² UV DC · SPD Type 2 (DC &amp; AC) · قواطع AC منحنى B/C · تأريض &lt; 5Ω (أو 10Ω)
                  </span>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex justify-between gap-2">
                  <span className="font-bold text-slate-900">هياكل التركيب وأحمال الرياح</span>
                  <span className="font-semibold text-slate-800">
                    ألمنيوم AL6005-T5 / حديد مجلفن (120–150 كم/ساعة — كود الأبنية الأردني)
                  </span>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex justify-between gap-2">
                  <span className="font-bold text-slate-900">زاوية التركيب والاتجاه</span>
                  <span className="font-mono-num font-extrabold text-emerald-700">
                    {draft.optimalTiltDeg}° · {formatAzimuthDirectionAr(draft.roofAzimuthDeg ?? 180)}
                  </span>
                </div>
                {draft.roofInspected && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex justify-between gap-2">
                    <span className="font-bold text-slate-900">تفاصيل السطح والظل</span>
                    <span className="font-semibold text-slate-800">
                      {draft.roofAreaM2 ? `${draft.roofAreaM2} م² · ` : ''}
                      {draft.buildingFloors ?? 2} طوابق · فاقد ظل {draft.shadingLossPct ?? 0}%
                    </span>
                  </div>
                )}
              </div>

              <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl text-[11px] text-amber-950 leading-relaxed space-y-1.5">
                <div>
                  <strong>تحذير التظليل الجزئي:</strong> {SHADING_3D_WARNING_AR}
                </div>
                <div className="pt-1 border-t border-amber-200">
                  <strong>إخلاء مسؤولية هندسي:</strong> {MANDATORY_ENGINEERING_DISCLAIMER_AR}
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-600 pt-2 border-t border-slate-200">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                <span>
                  إشراف هندسي: م. مؤمنة أحمد العليمات · التواصل: 0770795947 · moamenah1995@gmail.com
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      <EditableAssumptionsModal
        isOpen={showAssumptionsModal}
        governorateNameAr={govContext.governorate.nameAr}
        initialPsh={govContext.psh}
        initialShadingLossPct={draft.shadingLossPct ?? 2}
        systemSizeKwp={feasibilityResult.systemSizeKwp}
        onClose={() => setShowAssumptionsModal(false)}
        onApply={(assumptions, pr) => setCustomAssumptions({ assumptions, pr })}
      />

      {showSubsidyInfoModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/65 flex items-center justify-center p-4">
          <div
            dir={dir}
            className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
              <h3 className="font-display text-base font-extrabold text-slate-900">
                الفرق بين «التعرفة المنزلية المدعومة» ومنح الطاقة المتجددة (JREEEF)
              </h3>
              <button
                type="button"
                onClick={() => setShowSubsidyInfoModal(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs text-slate-700 leading-relaxed">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
                <div className="font-extrabold text-slate-900">1) تعرفة الكهرباء المنزلية المدعومة (EMRC)</div>
                <p>
                  هي تصنيف فاتورة الكهرباء للأسر المسجّلة ضمن الدعم الحكومي (شرائح 50 ثم 100 ثم 200 فلس/kWh حسب الاستهلاك الشهري). وهي تختلف كلياً عن الدعم المالي لشراء أو تركيب الألواح الشمسية.
                </p>
              </div>
              <div className="bg-amber-50/75 border border-amber-200 rounded-xl p-3.5 space-y-1">
                <div className="font-extrabold text-amber-950">2) منح/دعم تركيب الأنظمة (وزارة الطاقة وصندوق JREEEF)</div>
                <p>
                  يُعلن صندوق تشجيع الطاقة المتجددة وترشيد الطاقة (JREEEF) عن جولات دعم بشروط متغيرة تشمل: حدود الاستهلاك والدخل، ملكية العقار، المحافظات المستهدفة، سقف القدرة، ونسبة الدعم. تحقق دائماً من التعميم الرسمي الحالي لدى وزارة الطاقة/JREEEF قبل احتساب أي منحة في دراستك.
                </p>
              </div>
              <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 text-red-950">
                <strong>تنبيه التسوية السنوية (صافي الفوترة):</strong> لا يعوض التصدير الاستهلاك بنسبة 1:1 قانونياً؛ يُسعّر الفائض المصدّر بتعرفة التصدير المنظمة الأقل، مما يؤثر مباشرة على فترة الاسترداد.
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
              <Link
                to="/consumer-tools"
                onClick={() => setShowSubsidyInfoModal(false)}
                className="text-xs font-extrabold text-amber-800 hover:underline underline-offset-4"
              >
                فتح حاسبة التسوية السنوية لصافي الفوترة ←
              </Link>
              <button
                type="button"
                onClick={() => setShowSubsidyInfoModal(false)}
                className="px-4 py-2 text-xs font-bold bg-slate-900 text-white rounded-xl cursor-pointer"
              >
                فهمت
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default ResidentialGuidedFlow;
