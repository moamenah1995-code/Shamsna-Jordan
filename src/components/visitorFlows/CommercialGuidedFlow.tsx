import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BatteryCharging,
  Building2,
  Compass,
  FileText,
  Leaf,
  Printer,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import { EditableAssumptionsModal } from '../EditableAssumptionsModal';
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
import { JORDAN_GOVERNORATES } from '../../data/jordanSolarData';
import { usePrices } from '../../lib/hooks/usePrices';
import {
  CalculatorInput,
  calculateSolarFeasibility,
  formatJod,
  formatNumber,
} from '../../utils/calculatorEngine';
import {
  analyzeCommercialDeepDive,
  analyzeEmrcCompliance,
  analyzePowerQuality,
  analyzeRoofAndWind,
  analyzeTransformerLimit,
  computeEnterpriseSensitivity,
  evaluateScf,
  getRoofTypeMeta,
  getShiftPatternMeta,
  resolveAzimuthDeg,
  resolveShadingLossPct,
} from '../../utils/enterpriseSolarAnalysis';
import {
  COMMERCIAL_ACTIVITIES,
  COMMERCIAL_TARIFF_TIERS,
  DEFAULT_COMMERCIAL_DRAFT,
  clearVisitorDraft,
  loadAllVisitorDrafts,
  resolveGovernorateSolarContext,
  saveVisitorDraft,
  type BuildingOwnershipId,
  type CommercialActivityId,
  type CommercialFlowDraft,
  type CommercialMeterTypeId,
  type CommercialTariffTierId,
  type CoolingShareBandId,
  type EnterpriseBandLevelId,
  type EnterpriseFinancingPrefId,
  type RoofOwnershipId,
} from '../../utils/visitorFlowStorage';
import {
  EnterpriseAzimuthAndShadingBar,
  EnterpriseEngineeringInputsBar,
  EnterpriseEngineeringReferenceAccordion,
  EnterpriseRoofTypeSelector,
  EnterpriseSensitivityPanel,
  EnterpriseShiftPatternSelector,
  EnterpriseTechnicalAuditCard,
  EnterpriseViewModeToggle,
  HourlyCsvUploadBox,
} from './EnterpriseAssessmentPanels';
import {
  CommercialDecisionReportModal,
  EnterpriseMarketCredibilityStrip,
  EnterpriseOperationalSimulator,
} from './EnterpriseDecisionModules';
import { EnterprisePrecisionAuditPanel } from './EnterprisePrecisionAuditPanel';
import { EnterpriseRiskAndOmModule } from './EnterpriseRiskAndOmModule';
import {
  BillOcrUploadBox,
  GuidedFlowHeaderProgress,
  VisitorPieBreakdownChart,
} from './GuidedFlowPrimitives';
import { Seasonal12MonthBillsPanel } from './Seasonal12MonthBillsPanel';

interface CommercialGuidedFlowProps {
  onBackToPortal: () => void;
  onSyncMainInput: (patch: Partial<CalculatorInput>) => void;
  onOpenQuotePage: () => void;
  onOpenReportPage: () => void;
  onOpenBatteryPage: () => void;
  onOpenEngineerWithSpecs: () => void;
}

const STEP_LABELS = [
  'بيانات المنشأة التجارية والسطح',
  'ملف الاستهلاك والورديات والعداد',
  'الجدوى والتمويل والتدقيق الهندسي',
];

const MONTHS_AR = [
  'كانون2',
  'شباط',
  'آذار',
  'نيسان',
  'أيار',
  'حزيران',
  'تموز',
  'آب',
  'أيلول',
  'تشرين1',
  'تشرين2',
  'كانون1',
];

const JORDAN_SEASONAL_WEIGHTS = [
  0.052, 0.059, 0.079, 0.091, 0.106, 0.114, 0.116, 0.110, 0.094, 0.075, 0.056, 0.048,
];

export const CommercialGuidedFlow: React.FC<CommercialGuidedFlowProps> = ({
  onBackToPortal,
  onSyncMainInput,
  onOpenQuotePage,
  onOpenReportPage,
  onOpenBatteryPage,
  onOpenEngineerWithSpecs,
}) => {
  const { t, dir, isEn } = useLanguage();
  const { versionTick: priceVersionTick } = usePrices();
  const [draft, setDraft] = useState<CommercialFlowDraft>(() => {
    const saved = loadAllVisitorDrafts().commercial;
    return saved ? { ...DEFAULT_COMMERCIAL_DRAFT, ...saved } : DEFAULT_COMMERCIAL_DRAFT;
  });
  const [showExecutiveSummary, setShowExecutiveSummary] = useState(false);
  const [showAssumptionsModal, setShowAssumptionsModal] = useState(false);
  const [cleaningPreset, setCleaningPreset] = useState<CleaningPresetId>('quarterly_industrial');
  const [heatZone, setHeatZone] = useState<SummerHeatZoneId>('standard_urban');
  const [justSavedProject, setJustSavedProject] = useState(false);

  const viewMode = draft.viewMode ?? 'visitor';
  const shiftPattern = draft.shiftPattern ?? 'single_day';
  const roofType = draft.roofType ?? 'flat_concrete';
  const azimuthPreset = draft.azimuthPreset ?? 'south';
  const shadingLevel = draft.shadingLevel ?? 'none';
  const daytimeConsumptionBand = draft.daytimeConsumptionBand ?? 'high';
  const meterType = draft.meterType ?? '3_phase_lv';
  const transformerKva = draft.transformerKva ?? 100;
  const powerFactor = draft.powerFactor ?? 0.93;
  const hasVfdOrInductionLoads = draft.hasVfdOrInductionLoads ?? false;
  const hasMultiBranchWheeling = draft.hasMultiBranchWheeling ?? false;
  const financingPref = draft.financingPref ?? 'compare';
  const discountRatePct = draft.discountRatePct ?? 9;
  const buildingAreaM2 = draft.buildingAreaM2 ?? 260;
  const coolingShareBand: CoolingShareBandId = draft.coolingShareBand ?? 'b_30_60';
  const roofOwnership: RoofOwnershipId = draft.roofOwnership ?? 'owned';
  const hasGlassFacade = draft.hasGlassFacade ?? false;
  const buildingOwnership: BuildingOwnershipId = draft.buildingOwnership ?? 'owned';
  const remainingLeaseYears = draft.remainingLeaseYears ?? 5;
  const commercialMountingPref = draft.commercialMountingPref ?? 'rooftop';

  useEffect(() => {
    saveVisitorDraft('commercial', draft);
  }, [draft]);

  const activityMeta = useMemo(
    () =>
      COMMERCIAL_ACTIVITIES.find((a) => a.id === draft.activityType) ??
      COMMERCIAL_ACTIVITIES[0],
    [draft.activityType]
  );

  const activityDisplayLabel =
    draft.activityType === 'other' && draft.customActivityAr?.trim()
      ? draft.customActivityAr.trim()
      : activityMeta.labelAr;

  const govContext = useMemo(
    () => resolveGovernorateSolarContext(draft.governorateId),
    [draft.governorateId]
  );

  const shiftMeta = useMemo(() => getShiftPatternMeta(shiftPattern, false), [shiftPattern]);
  const roofMeta = useMemo(() => getRoofTypeMeta(roofType), [roofType]);
  const azimuthDeg = useMemo(() => resolveAzimuthDeg(azimuthPreset), [azimuthPreset]);
  const shadingLossPct = useMemo(() => resolveShadingLossPct(shadingLevel), [shadingLevel]);

  const effectiveSelfConsumptionPct = useMemo(() => {
    const bandPct =
      daytimeConsumptionBand === 'low' ? 28 : daytimeConsumptionBand === 'medium' ? 50 : 74;
    const blend = Math.round(
      activityMeta.defaultDaytimePct * 0.35 +
        shiftMeta.commercialSelfConsumptionPct * 0.35 +
        bandPct * 0.3
    );
    const withCooling = draft.hasCentralDaytimeCooling ? blend + 8 : blend - 4;
    if (
      draft.hourlyCsvSummary?.daytimeSharePct !== null &&
      draft.hourlyCsvSummary?.daytimeSharePct !== undefined
    ) {
      return Math.min(
        92,
        Math.max(25, Math.round((withCooling + draft.hourlyCsvSummary.daytimeSharePct) / 2))
      );
    }
    return Math.min(90, Math.max(25, withCooling));
  }, [
    daytimeConsumptionBand,
    activityMeta.defaultDaytimePct,
    shiftMeta.commercialSelfConsumptionPct,
    draft.hasCentralDaytimeCooling,
    draft.hourlyCsvSummary,
  ]);

  const feasibilityResult = useMemo(() => {
    return calculateSolarFeasibility({
      inputMode: draft.inputMode,
      monthlyBillJod: draft.monthlyBillJod,
      monthlyKwh: draft.monthlyKwh,
      governorateId: draft.governorateId,
      municipalityAr: draft.commercialZoneAr,
      sector: 'commercial',
      mountingType: 'rooftop',
      panelWattage: 610,
      billingScheme: 'net_billing',
      loadProfileId: 'commercial_workshop',
      selfConsumptionRatioPct: effectiveSelfConsumptionPct,
      coverageTargetPct: 100,
      systemArchitecture: 'on_grid',
      contractualPhase: meterType === '1_phase' ? '1_phase' : '3_phase',
      availableRoofAreaM2: draft.availableRoofAreaM2,
      tiltDeg: govContext.optimalTiltDeg,
      azimuthDeg,
      shadingLossPct,
    });
  }, [
    draft,
    meterType,
    effectiveSelfConsumptionPct,
    govContext.optimalTiltDeg,
    azimuthDeg,
    shadingLossPct,
    priceVersionTick,
  ]);

  const needsMeterUpgrade = meterType === '1_phase' && feasibilityResult.systemSizeKwp > 5;
  const meterUpgradeCostJod = needsMeterUpgrade ? 475 : 0; // midpoint of 400-550 JOD

  const enterpriseAudit = useMemo(() => {
    const scf = evaluateScf(effectiveSelfConsumptionPct);
    const transformer = analyzeTransformerLimit(
      feasibilityResult.inverterCapacityKw,
      transformerKva,
      powerFactor,
      1
    );
    const avgLoadKw =
      feasibilityResult.monthlyKwh / Math.max(1, shiftMeta.estimatedDailyHours * 30);
    const powerQuality = analyzePowerQuality(
      powerFactor,
      hasVfdOrInductionLoads,
      feasibilityResult.inverterCapacityKw,
      'commercial',
      avgLoadKw
    );
    const roofAndWind = analyzeRoofAndWind(
      roofType,
      feasibilityResult.systemSizeKwp,
      draft.availableRoofAreaM2,
      govContext.governorate.designWindKmh,
      govContext.governorate.nameAr,
      'commercial'
    );
    const emrc = analyzeEmrcCompliance(
      feasibilityResult.systemSizeKwp,
      hasMultiBranchWheeling,
      govContext.utilityId,
      'commercial'
    );

    const capBankAdder =
      powerQuality.requiredCapBankKvar > 0 && feasibilityResult.systemSizeKwp > 50
        ? Math.round(
            (powerQuality.estimatedCapBankCostMinJod + powerQuality.estimatedCapBankCostMaxJod) / 2
          )
        : 0;
    const carportSurchargeJod =
      roofOwnership === 'shared' || commercialMountingPref === 'carport'
        ? Math.round(feasibilityResult.estimatedCostAvgJod * 0.18)
        : 0;

    const totalAdjustedCapexJod =
      feasibilityResult.estimatedCostAvgJod +
      carportSurchargeJod +
      meterUpgradeCostJod +
      capBankAdder +
      emrc.estimatedStudiesCostAvgJod;

    const sensitivity = computeEnterpriseSensitivity(
      feasibilityResult.cashFlow25Years,
      totalAdjustedCapexJod,
      discountRatePct,
      0
    );

    const deepDive = analyzeCommercialDeepDive({
      activityType: draft.activityType,
      monthlyKwh: feasibilityResult.monthlyKwh,
      buildingAreaM2,
      availableRoofAreaM2: draft.availableRoofAreaM2,
      systemSizeKwp: feasibilityResult.systemSizeKwp,
      capacityByAreaKwp: roofAndWind.capacityByAreaKwp,
      coolingShareBand,
      roofOwnership,
      hasGlassFacade,
      buildingOwnership,
      remainingLeaseYears,
      paybackYears: sensitivity.baseline.paybackYears,
      estimatedCapexJod: totalAdjustedCapexJod,
      commercialMountingPref,
    });

    const monthlyProductionKwh = MONTHS_AR.map((monthAr, idx) => ({
      monthAr,
      kwh: Math.round(feasibilityResult.annualGenerationKwh * JORDAN_SEASONAL_WEIGHTS[idx]),
    }));

    return {
      scf,
      transformer,
      powerQuality,
      roofAndWind,
      emrc,
      capBankAdder,
      totalAdjustedCapexJod,
      sensitivity,
      deepDive,
      monthlyProductionKwh,
    };
  }, [
    effectiveSelfConsumptionPct,
    feasibilityResult,
    transformerKva,
    powerFactor,
    shiftMeta.estimatedDailyHours,
    hasVfdOrInductionLoads,
    roofType,
    draft.activityType,
    draft.availableRoofAreaM2,
    govContext.governorate.designWindKmh,
    govContext.governorate.nameAr,
    govContext.utilityId,
    hasMultiBranchWheeling,
    meterUpgradeCostJod,
    discountRatePct,
    buildingAreaM2,
    coolingShareBand,
    roofOwnership,
    hasGlassFacade,
    buildingOwnership,
    remainingLeaseYears,
    commercialMountingPref,
  ]);

  const wheelingLossFactor = hasMultiBranchWheeling ? 0.94 : 1;
  const effectiveAnnualSavingsJod = Math.round(
    feasibilityResult.annualSavingsJod * wheelingLossFactor
  );

  useEffect(() => {
    onSyncMainInput({
      inputMode: draft.inputMode,
      monthlyBillJod: draft.monthlyBillJod,
      monthlyKwh: feasibilityResult.monthlyKwh,
      governorateId: draft.governorateId,
      municipalityAr: draft.commercialZoneAr,
      sector: 'commercial',
      contractualPhase: meterType === '1_phase' ? '1_phase' : '3_phase',
      availableRoofAreaM2: draft.availableRoofAreaM2,
      selfConsumptionRatioPct: effectiveSelfConsumptionPct,
      tiltDeg: govContext.optimalTiltDeg,
      azimuthDeg,
      shadingLossPct,
    });
  }, [
    draft,
    meterType,
    effectiveSelfConsumptionPct,
    feasibilityResult.monthlyKwh,
    govContext.optimalTiltDeg,
    azimuthDeg,
    shadingLossPct,
    onSyncMainInput,
  ]);

  const maxRoofCapacityKwp = enterpriseAudit.roofAndWind.capacityByAreaKwp;
  const annualPreSolarBillJod = Math.round(feasibilityResult.monthlyBillJod * 12);
  const annualRemainingGridBillJod = Math.max(
    0,
    Math.round(annualPreSolarBillJod - effectiveAnnualSavingsJod)
  );
  const annualCo2Tons = Number(feasibilityResult.co2SavedTonsPerYear.toFixed(1));
  const ppaAnnualSavingsJod = Math.round(effectiveAnnualSavingsJod * 0.35);

  const setStep = (step: 1 | 2 | 3) => {
    setDraft((prev) => ({ ...prev, step }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReset = () => {
    clearVisitorDraft('commercial');
    setDraft(DEFAULT_COMMERCIAL_DRAFT);
  };

  const handleGovernorateChange = (govId: string) => {
    const nextCtx = resolveGovernorateSolarContext(govId);
    setDraft((prev) => ({
      ...prev,
      governorateId: nextCtx.governorate.id,
      commercialZoneAr: nextCtx.commercialHubsAr[0] ?? nextCtx.governorate.nameAr,
    }));
  };

  const handleFeasibilityRequest = () => {
    const msg =
      `مرحباً م. مؤمنة، أطلب دراسة جدوى هندسية ومالية شاملة لمنشأة تجارية:\n` +
      (draft.facilityName?.trim() ? `• اسم المنشأة: ${draft.facilityName.trim()}\n` : '') +
      `• النشاط: ${activityDisplayLabel}\n` +
      `• الموقع: ${govContext.governorate.nameAr} - ${draft.commercialZoneAr} (${govContext.utilityId})\n` +
      `• السعة المقدرة: ${formatNumber(feasibilityResult.systemSizeKwp, 1)} kWp | السطح: ${roofMeta.shortLabelAr} (${draft.availableRoofAreaM2} م²)\n` +
      `• نمط التشغيل: ${shiftMeta.shortLabelAr} | SCF: ${effectiveSelfConsumptionPct}% | ترحيل عدة فروع: ${hasMultiBranchWheeling ? 'نعم' : 'لا'}\n` +
      (viewMode === 'engineer'
        ? `• فحص كهربائي: محول ${transformerKva} kVA | PF ${powerFactor.toFixed(2)} (متوقع ${enterpriseAudit.powerQuality.postSolarPf.toFixed(2)}) | خصم ${discountRatePct}%\n`
        : '');
    const link = document.createElement('a');
    link.href = `https://wa.me/962770795947?text=${encodeURIComponent(msg)}`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
  };

  const handleHybridConsultation = () => {
    const msg =
      `مرحباً م. مؤمنة، أطلب استشارة لتصميم نظام هجين (Hybrid) للأحمال الحيوية لمنشأة تجارية:\n` +
      `• النشاط: ${activityDisplayLabel}\n` +
      `• الموقع: ${govContext.governorate.nameAr} - ${draft.commercialZoneAr}\n` +
      `• السعة التقديرية: ${formatNumber(feasibilityResult.systemSizeKwp, 1)} kWp | مساحة السطح: ${draft.availableRoofAreaM2} م²`;
    const link = document.createElement('a');
    link.href = `https://wa.me/962770795947?text=${encodeURIComponent(msg)}`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
  };

  const envFactor = computeEnvironmentalYieldFactor(cleaningPreset, heatZone);
  const localizedStepLabels = isEn
    ? ['Facility & Roof', 'Load & Electrical', 'Pre-Feasibility Results']
    : STEP_LABELS;

  const handleSaveSnapshot = () => {
    const adjYield = Math.round(feasibilityResult.annualGenerationKwh * envFactor.multiplier);
    saveProjectSnapshot({
      name: draft.facilityName?.trim()
        ? draft.facilityName.trim()
        : `${isEn ? 'Commercial' : 'تجاري'} — ${govContext.governorate.nameAr} (${formatNumber(feasibilityResult.systemSizeKwp, 1)} kWp)`,
      sector: 'commercial',
      governorateNameAr: govContext.governorate.nameAr,
      systemSizeKwp: feasibilityResult.systemSizeKwp,
      annualYieldKwh: adjYield,
      estimatedCapexJod: Math.round(enterpriseAudit.totalAdjustedCapexJod),
      paybackYears: enterpriseAudit.sensitivity.baseline.paybackYears,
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
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-5">
        <GuidedFlowHeaderProgress
          sectorTitleAr={t('الحاسبة التجارية المستقلة', 'Commercial PV Calculator')}
          currentStep={draft.step}
          totalSteps={3}
          stepLabels={localizedStepLabels}
          onBackToPortal={onBackToPortal}
          onResetDraft={handleReset}
        />

        <EnterpriseViewModeToggle
          sectorLabelAr={t('قطاع المنشآت التجارية', 'Commercial Sector')}
          viewMode={viewMode}
          onChange={(mode) => setDraft((prev) => ({ ...prev, viewMode: mode }))}
        />

        <EnvironmentalDeratingQuickCards
          cleaningPreset={cleaningPreset}
          heatZone={heatZone}
          onChangeCleaning={setCleaningPreset}
          onChangeHeatZone={setHeatZone}
          onSaveProject={handleSaveSnapshot}
          justSaved={justSavedProject}
          baselineAnnualKwh={feasibilityResult.annualGenerationKwh}
          baselineAnnualSavingsJod={effectiveAnnualSavingsJod}
          baselineCapexJod={enterpriseAudit.totalAdjustedCapexJod}
          baselinePaybackYears={enterpriseAudit.sensitivity.baseline.paybackYears}
          rfpContext={{
            sector: 'commercial',
            governorateNameAr: govContext.governorate.nameAr,
            systemSizeKwp: feasibilityResult.systemSizeKwp,
          }}
          compact
        />

        {/* Step 1: Commercial Facility, Roof, Azimuth, Shading & Wheeling */}
        {draft.step === 1 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-extrabold text-slate-900">
                {t('بيانات منشأتك التجارية والبنية المتاحة', 'Commercial Facility & Roof Details')}
              </h2>
              <p className="text-sm text-slate-600">
                {t(
                  'مخصصة حصرياً للمحلات التجارية، المكاتب، المطاعم، الفنادق، المستشفيات، المدارس، والصالات الرياضية.',
                  'Tailored for retail, offices, restaurants, hotels, clinics, schools, and gyms in Jordan.'
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800">اسم المنشأة (اختياري)</span>
                <input
                  type="text"
                  value={draft.facilityName ?? ''}
                  onChange={(e) => setDraft((prev) => ({ ...prev, facilityName: e.target.value }))}
                  placeholder="مثال: عيادات الشفاء / مطعم ..."
                  className="w-full px-3.5 py-2.5 text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800">نوع النشاط التجاري</span>
                <select
                  value={draft.activityType}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      activityType: e.target.value as CommercialActivityId,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {COMMERCIAL_ACTIVITIES.map((act) => (
                    <option key={act.id} value={act.id}>
                      {act.labelAr}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {draft.activityType === 'other' && (
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800">حدد نوع النشاط التجاري</span>
                <input
                  type="text"
                  value={draft.customActivityAr ?? ''}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, customActivityAr: e.target.value }))
                  }
                  placeholder="اكتب طبيعة عمل المنشأة..."
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </label>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800">المحافظة (شركة التوزيع تلقائياً)</span>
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
                <span className="text-xs font-bold text-slate-800">المنطقة التجارية</span>
                <select
                  value={
                    govContext.commercialHubsAr.includes(draft.commercialZoneAr)
                      ? draft.commercialZoneAr
                      : govContext.commercialHubsAr[0] ?? ''
                  }
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, commercialZoneAr: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {govContext.commercialHubsAr.map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800">مساحة السطح المتاحة (م²)</span>
                <input
                  type="number"
                  min={20}
                  max={25000}
                  value={draft.availableRoofAreaM2}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      availableRoofAreaM2: Math.max(20, Number(e.target.value) || 20),
                    }))
                  }
                  className="w-full px-3.5 py-2.5 font-mono-num text-sm font-extrabold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 tabular-nums"
                />
              </label>
            </div>

            <EnterpriseRoofTypeSelector
              sector="commercial"
              value={roofType}
              onChange={(next) => setDraft((prev) => ({ ...prev, roofType: next }))}
            />

            <EnterpriseAzimuthAndShadingBar
              azimuthPreset={azimuthPreset}
              shadingLevel={shadingLevel}
              onChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
            />

            {/* Commercial Deep-Dive Site Inputs: Area (EII), Roof Ownership, Glass Facade, Lease */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-4">
              <div className="text-xs font-extrabold text-slate-900">
                تفاصيل المبنى التجاري والملكية (لكثافة الطاقة EII والجدوى القانونية)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <label className="block space-y-1">
                  <span className="text-[11px] font-bold text-slate-800">مساحة المبنى الإجمالية (م²)</span>
                  <input
                    type="number"
                    min={20}
                    max={50000}
                    value={buildingAreaM2}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        buildingAreaM2: Math.max(20, Number(e.target.value) || 20),
                      }))
                    }
                    className="w-full px-3 py-2 font-mono-num text-xs font-extrabold text-slate-900 bg-white border border-slate-200 rounded-xl"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-bold text-slate-800">ملكية السطح</span>
                  <select
                    value={roofOwnership}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        roofOwnership: e.target.value as RoofOwnershipId,
                        commercialMountingPref:
                          e.target.value === 'shared' ? 'carport' : 'rooftop',
                      }))
                    }
                    className="w-full px-3 py-2 text-xs font-bold text-slate-900 bg-white border border-slate-200 rounded-xl"
                  >
                    <option value="owned">أملك السطح بالكامل</option>
                    <option value="shared">سطح مشترك مع جيران</option>
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-bold text-slate-800">ملكية المبنى</span>
                  <select
                    value={buildingOwnership}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        buildingOwnership: e.target.value as BuildingOwnershipId,
                      }))
                    }
                    className="w-full px-3 py-2 text-xs font-bold text-slate-900 bg-white border border-slate-200 rounded-xl"
                  >
                    <option value="owned">مبنى مملوك</option>
                    <option value="leased">مبنى مستأجر</option>
                  </select>
                </label>

                {buildingOwnership === 'leased' ? (
                  <label className="block space-y-1">
                    <span className="text-[11px] font-bold text-slate-800">المدة المتبقية للعقد (سنوات)</span>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={remainingLeaseYears}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          remainingLeaseYears: Math.max(1, Number(e.target.value) || 1),
                        }))
                      }
                      className="w-full px-3 py-2 font-mono-num text-xs font-extrabold text-slate-900 bg-white border border-amber-300 rounded-xl"
                    />
                  </label>
                ) : (
                  <label className="flex items-center gap-2 pt-4 cursor-pointer text-[11px] font-bold text-slate-800">
                    <input
                      type="checkbox"
                      checked={hasGlassFacade}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, hasGlassFacade: e.target.checked }))
                      }
                      className="w-4 h-4 accent-amber-500"
                    />
                    <span>واجهة زجاجية جنوبية (BIPV)</span>
                  </label>
                )}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-extrabold text-slate-900">
                هل تمتلك أكثر من فرع / موقع تحت نفس السجل التجاري؟ (ترحيل الطاقة Wheeling)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, hasMultiBranchWheeling: false }))}
                  className={`text-right p-3.5 rounded-xl border transition-colors cursor-pointer ${
                    !hasMultiBranchWheeling
                      ? 'bg-amber-50/70 border-2 border-amber-500 text-slate-950'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <div className="text-xs sm:text-sm font-extrabold">موقع واحد (صافي الفوترة)</div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    تصدير الفائض بـ 55 فلس/ك.و.س في نفس العداد
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, hasMultiBranchWheeling: true }))}
                  className={`text-right p-3.5 rounded-xl border transition-colors cursor-pointer ${
                    hasMultiBranchWheeling
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <div className="text-xs sm:text-sm font-extrabold">نعم — عدة فروع (Wheeling)</div>
                  <div
                    className={`text-[11px] mt-0.5 ${
                      hasMultiBranchWheeling ? 'text-amber-300' : 'text-slate-600'
                    }`}
                  >
                    رسوم نقل 15–25 فلس/ك.و.س لتوفير ~110 فلس بدلاً من 55 فلس
                  </div>
                </button>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
              <span>
                القدرة القصوى للمساحة ({draft.availableRoofAreaM2} م²):{' '}
                <strong className="font-mono-num text-slate-950">~{maxRoofCapacityKwp} kWp</strong>
                {' · '}الذروة النموذجية: <strong>{activityMeta.peakWindowAr}</strong>
              </span>
              <span className="text-emerald-700 font-semibold">{activityMeta.carbonBadgeNoteAr}</span>
            </div>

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
                <span>التالي: الاستهلاك والعداد</span>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Consumption, Shifts, Meter, Financing Pref & Engineer Electrical Inputs */}
        {draft.step === 2 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-extrabold text-slate-900">
                ملف الاستهلاك الكهربائي، العداد، والتفضيلات المالية
              </h2>
              <p className="text-sm text-slate-600">
                أدخل فاتورتك أو ارفع صورتها لتقدير معامل الاستهلاك الذاتي (SCF) بدقة.
              </p>
            </div>

            <BillOcrUploadBox
              onExtracted={(patch) =>
                setDraft((prev) => ({
                  ...prev,
                  inputMode: patch.inputMode ?? prev.inputMode,
                  monthlyKwh: patch.monthlyKwh ?? prev.monthlyKwh,
                  monthlyBillJod: patch.monthlyBillJod ?? prev.monthlyBillJod,
                }))
              }
            />

            {viewMode === 'engineer' && (
              <HourlyCsvUploadBox
                summary={draft.hourlyCsvSummary}
                onParsed={(summary) =>
                  setDraft((prev) => ({
                    ...prev,
                    inputMode: 'kwh',
                    monthlyKwh: summary.estimatedMonthlyKwh,
                    hourlyCsvSummary: summary,
                  }))
                }
                onClear={() => setDraft((prev) => ({ ...prev, hourlyCsvSummary: null }))}
              />
            )}

            <Seasonal12MonthBillsPanel
              sector="commercial"
              currentMonthlyKwh={draft.monthlyKwh}
              onApplyMonthlyAverage={(avgMonthlyKwh) =>
                setDraft((prev) => ({
                  ...prev,
                  inputMode: 'kwh',
                  monthlyKwh: avgMonthlyKwh,
                }))
              }
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, inputMode: 'bill' }))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer ${
                      draft.inputMode === 'bill'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    متوسط الفاتورة (د.أ/شهر)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, inputMode: 'kwh' }))}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer ${
                      draft.inputMode === 'kwh'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    الاستهلاك الشهري (kWh)
                  </button>
                </div>

                {draft.inputMode === 'bill' ? (
                  <input
                    type="number"
                    min={50}
                    max={50000}
                    value={draft.monthlyBillJod}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        monthlyBillJod: Math.max(50, Number(e.target.value) || 50),
                      }))
                    }
                    className="w-full px-4 py-2.5 font-mono-num text-base font-extrabold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 tabular-nums"
                  />
                ) : (
                  <input
                    type="number"
                    min={300}
                    max={300000}
                    value={draft.monthlyKwh}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        monthlyKwh: Math.max(300, Number(e.target.value) || 300),
                      }))
                    }
                    className="w-full px-4 py-2.5 font-mono-num text-base font-extrabold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 tabular-nums"
                  />
                )}
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800">فئة التعرفة التجارية</span>
                <select
                  value={draft.commercialTariffTier}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      commercialTariffTier: e.target.value as CommercialTariffTierId,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {COMMERCIAL_TARIFF_TIERS.map((tier) => (
                    <option key={tier.id} value={tier.id}>
                      {tier.labelAr} ({tier.approxRateFils})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <EnterpriseShiftPatternSelector
              value={shiftPattern}
              sector="commercial"
              onChange={(next) => setDraft((prev) => ({ ...prev, shiftPattern: next }))}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800">حصة التكييف من الفاتورة</span>
                <select
                  value={coolingShareBand}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      coolingShareBand: e.target.value as CoolingShareBandId,
                      hasCentralDaytimeCooling: e.target.value !== 'lt_30',
                    }))
                  }
                  className="w-full px-3 py-2.5 text-xs font-bold text-slate-900 bg-amber-50/70 border border-amber-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="lt_30">أقل من 30%</option>
                  <option value="b_30_60">30% – 60%</option>
                  <option value="gt_60">أكثر من 60% (ذروة مثالية)</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800">نسبة الاستهلاك النهاري المباشر</span>
                <select
                  value={daytimeConsumptionBand}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      daytimeConsumptionBand: e.target.value as EnterpriseBandLevelId,
                    }))
                  }
                  className="w-full px-3 py-2.5 text-xs font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="low">منخفضة (&lt; 30%)</option>
                  <option value="medium">متوسطة (30–60%)</option>
                  <option value="high">عالية (&gt; 60%)</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800">نوع العداد الحالي</span>
                <select
                  value={meterType}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      meterType: e.target.value as CommercialMeterTypeId,
                    }))
                  }
                  className="w-full px-3 py-2.5 text-xs font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="1_phase">1 فاز (حتى 5 kW)</option>
                  <option value="3_phase_lv">3 فاز (5–50 kW)</option>
                  <option value="3_phase_50plus">3 فاز (&gt; 50 kW)</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800">خيار التمويل المفضل</span>
                <select
                  value={financingPref}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      financingPref: e.target.value as EnterpriseFinancingPrefId,
                    }))
                  }
                  className="w-full px-3 py-2.5 text-xs font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="compare">لا أعرف (أريد مقارنة)</option>
                  <option value="capex">شراء نقدي (CapEx)</option>
                  <option value="ppa">اتفاقية شراء طاقة (PPA)</option>
                  <option value="bank">تمويل بنكي (قرض أخضر)</option>
                </select>
              </label>
            </div>

            {viewMode === 'engineer' && (
              <EnterpriseEngineeringInputsBar
                sector="commercial"
                transformerKva={transformerKva}
                powerFactor={powerFactor}
                hasVfdOrInductionLoads={hasVfdOrInductionLoads}
                onChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
              />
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
                className="inline-flex items-center gap-2 min-h-[44px] px-6 py-2.5 text-xs sm:text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl cursor-pointer"
              >
                <span>عرض الجدوى التجارية</span>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Commercial Results, Audit, Charts, Reference & CTAs */}
        {draft.step === 3 && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-amber-800">
                    {draft.facilityName?.trim() ? `${draft.facilityName.trim()} · ` : ''}
                    {activityDisplayLabel} · {govContext.governorate.nameAr} ({govContext.utilityId}) · SCF {effectiveSelfConsumptionPct}%
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                    {viewMode === 'engineer'
                      ? 'التحليل الهندسي والمالي المتقدم للمنشأة التجارية'
                      : 'ملخص خفض التكاليف التشغيلية (OPEX) لمنشأتك'}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setShowAssumptionsModal(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 font-bold text-slate-800 bg-slate-50 border border-slate-300 hover:border-slate-900 rounded-lg cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                    <span>الافتراضات الهندسية</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowExecutiveSummary(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-lg cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>تحميل تقرير PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="font-bold text-slate-600 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
                  >
                    تعديل المدخلات
                  </button>
                </div>
              </div>

              <div className="bg-amber-50/60 border border-amber-200 rounded-xl px-4 py-2.5 text-[11px] text-amber-950 leading-relaxed">
                <strong>تنويه هندسي وتنظيمي (C&amp;I):</strong> التصميم النهائي للمنشآت التجارية يتطلب دراسة <strong>ملف أحمال (Load Profile)</strong> مستخرج من <strong>عداد ذكي</strong>. تعتمد الحسابات المالية على <strong>صافي الفوترة (Net Billing) الساري</strong> لدى {govContext.utilityId} وليس صافي القياس السابق.
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="bg-amber-50/70 border border-amber-300 rounded-xl p-4">
                  <div className="text-xs text-slate-600">السعة التجارية المقترحة</div>
                  <div dir="ltr" className="font-mono-num text-xl font-extrabold text-slate-950 mt-1 tabular-nums">
                    {formatNumber(feasibilityResult.systemSizeKwp, 1)} kWp
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    {feasibilityResult.panelCount} لوح N-Type TOPCon
                  </div>
                </div>

                <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4">
                  <div className="text-xs text-slate-600">الوفر السنوي في التشغيل</div>
                  <div className="font-mono-num text-xl font-extrabold text-emerald-800 mt-1 tabular-nums">
                    {formatJod(effectiveAnnualSavingsJod)} د.أ
                  </div>
                  <div className="text-[11px] text-emerald-700 mt-0.5">
                    استرداد: {enterpriseAudit.sensitivity.baseline.paybackYears ?? '—'} سنة
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-600">
                    NPV ({discountRatePct}%) / IRR
                  </div>
                  <div className="font-mono-num text-xl font-extrabold text-slate-900 mt-1 tabular-nums">
                    {formatJod(enterpriseAudit.sensitivity.baseline.npvJod)} د.أ
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    IRR: {enterpriseAudit.sensitivity.baseline.irrPct ?? '—'}% · التكلفة {formatJod(enterpriseAudit.totalAdjustedCapexJod)} د.أ
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-600">خفض انبعاثات CO₂</div>
                  <div className="font-mono-num text-xl font-extrabold text-emerald-700 mt-1 tabular-nums">
                    {annualCo2Tons} طن/سنة
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    ~{feasibilityResult.treesEquivalent} شجرة سنوياً
                  </div>
                </div>
              </div>

              {/* Critical / Medium Alerts */}
              {(needsMeterUpgrade ||
                feasibilityResult.roofFitsSystem === false ||
                enterpriseAudit.powerQuality.hasPfPenaltyRisk ||
                enterpriseAudit.transformer.status === 'exceeded') && (
                <div className="space-y-2 text-xs">
                  {needsMeterUpgrade && (
                    <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-amber-950 font-semibold">
                      ملاحظة: حجم النظام يتطلب ترقية العداد من 1 فاز إلى 3 فاز (تكلفة تقديرية: 400–550 د.أ، أُضيفت لتقدير التكلفة).
                    </div>
                  )}
                  {enterpriseAudit.transformer.status === 'exceeded' && (
                    <div className="bg-rose-50 border border-rose-300 rounded-xl p-3 text-rose-950 font-semibold">
                      {enterpriseAudit.transformer.headlineAr} ({enterpriseAudit.transformer.requestedAcKw} / {enterpriseAudit.transformer.maxAllowedSolarKw} kW AC).
                    </div>
                  )}
                  {enterpriseAudit.powerQuality.hasPfPenaltyRisk && (
                    <div className="bg-rose-50 border border-rose-300 rounded-xl p-3 text-rose-950 font-semibold">
                      {enterpriseAudit.powerQuality.pfStatusAr} — يجب تركيب بنك مكثفات لتجنب غرامات 15–25 فلس/kVARh.
                    </div>
                  )}
                  {feasibilityResult.roofFitsSystem === false && (
                    <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-amber-950">
                      ملاحظة المساحة: المساحة المتاحة ({draft.availableRoofAreaM2} م²) تستوعب نحو {maxRoofCapacityKwp} kWp فقط؛ يمكن استخدام مظلات مواقف السيارات أو خيار الترحيل (Wheeling).
                    </div>
                  )}
                </div>
              )}

              {/* Commercial Deep-Dive Insights: EII, Cooling Peak, Carport/BIPV, Lease Risk & VAT 0%/16% */}
              <div className="space-y-2.5 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-extrabold text-slate-900">
                      <span>مؤشر كثافة الطاقة (EII)</span>
                      <span dir="ltr" className="font-mono-num text-amber-800">
                        {enterpriseAudit.deepDive.eiiKwhPerM2Month} kWh/m²/شهر
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      {enterpriseAudit.deepDive.eiiBenchmarkLabelAr}: {enterpriseAudit.deepDive.eiiBenchmarkRangeAr}
                    </p>
                  </div>

                  <div
                    className={`rounded-xl p-3.5 border space-y-1 ${
                      enterpriseAudit.deepDive.coolingAlignmentStatus === 'ideal'
                        ? 'bg-emerald-50/70 border-emerald-300 text-emerald-950'
                        : 'bg-slate-50 border-slate-200 text-slate-800'
                    }`}
                  >
                    <div className="font-extrabold">توافق ذروة التبريد مع الإنتاج الشمسي</div>
                    <p className="text-[11px] leading-relaxed">
                      {enterpriseAudit.deepDive.coolingAlignmentMessageAr}
                    </p>
                  </div>
                </div>

                {enterpriseAudit.deepDive.leaseRiskMessageAr && (
                  <div className="bg-rose-50 border-2 border-rose-400 rounded-xl p-3.5 text-rose-950 font-bold">
                    {enterpriseAudit.deepDive.leaseRiskMessageAr}
                  </div>
                )}

                {enterpriseAudit.deepDive.eiiAlertAr && (
                  <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-amber-950 font-semibold">
                    {enterpriseAudit.deepDive.eiiAlertAr}
                  </div>
                )}

                {enterpriseAudit.deepDive.carportRecommendationAr && (
                  <div className="bg-amber-50/60 border border-amber-300 rounded-xl p-3 text-amber-950">
                    {enterpriseAudit.deepDive.carportRecommendationAr}
                  </div>
                )}

                {enterpriseAudit.deepDive.bipvFacadeRecommendationAr && (
                  <div className="bg-sky-50 border border-sky-200 rounded-xl p-3 text-sky-950">
                    {enterpriseAudit.deepDive.bipvFacadeRecommendationAr}
                  </div>
                )}

                <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-3 text-emerald-950">
                  <strong>الضريبة والإعفاءات:</strong> {enterpriseAudit.deepDive.vatSplit.noteAr}
                </div>
              </div>

              {viewMode === 'visitor' && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-3">
                  <span>
                    لعرض معادلات معامل القدرة، فحص المحول (80%×kVA×PF)، ضغط الرياح، الرسوم البيانية التفاعلية ومخطط العنكبوت، انتقل إلى <strong>قسم المهندسين المختصين</strong>.
                  </span>
                  <button
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, viewMode: 'engineer' }))}
                    className="font-extrabold text-amber-800 hover:underline cursor-pointer whitespace-nowrap"
                  >
                    عرض التدقيق الهندسي ←
                  </button>
                </div>
              )}
            </div>

            <EnterpriseOperationalSimulator
              sector="commercial"
              annualSavingsJod={effectiveAnnualSavingsJod}
              capexJod={enterpriseAudit.totalAdjustedCapexJod}
              annualGenerationKwh={feasibilityResult.annualGenerationKwh}
              selfConsumptionPct={effectiveSelfConsumptionPct}
            />

            {viewMode === 'engineer' && (
              <>
                <EnterpriseTechnicalAuditCard
                  scf={enterpriseAudit.scf}
                  transformer={enterpriseAudit.transformer}
                  powerQuality={enterpriseAudit.powerQuality}
                  roofAndWind={enterpriseAudit.roofAndWind}
                  emrc={enterpriseAudit.emrc}
                />

                <EnterpriseSensitivityPanel
                  discountRatePct={discountRatePct}
                  onDiscountRateChange={(rate) =>
                    setDraft((prev) => ({ ...prev, discountRatePct: rate }))
                  }
                  sensitivity={enterpriseAudit.sensitivity}
                  monthlyProductionKwh={enterpriseAudit.monthlyProductionKwh}
                />

                <EnterprisePrecisionAuditPanel
                  sector="commercial"
                  governorateId={draft.governorateId}
                  utilityId={govContext.utilityId}
                  systemSizeKwp={feasibilityResult.systemSizeKwp}
                  inverterAcKw={feasibilityResult.inverterCapacityKw}
                  capexJod={enterpriseAudit.totalAdjustedCapexJod}
                  roofType={roofType}
                  tiltDeg={govContext.optimalTiltDeg}
                  isTier1Equipment={true}
                  transformerOk={enterpriseAudit.transformer.status !== 'exceeded'}
                  powerFactorOk={!enterpriseAudit.powerQuality.hasPfPenaltyRisk}
                  hasMaintenanceInFinance={true}
                />

                <EnterpriseRiskAndOmModule
                  sector="commercial"
                  governorateId={draft.governorateId}
                  utilityId={govContext.utilityId}
                  systemSizeKwp={feasibilityResult.systemSizeKwp}
                  annualGenerationKwh={feasibilityResult.annualGenerationKwh}
                  annualSavingsJod={effectiveAnnualSavingsJod}
                  scfPct={effectiveSelfConsumptionPct}
                />

                <EnterpriseEngineeringReferenceAccordion />
              </>
            )}

            <EnterpriseMarketCredibilityStrip sector="commercial" />

            <VisitorPieBreakdownChart
              annualSavingsJod={effectiveAnnualSavingsJod}
              annualRemainingGridBillJod={annualRemainingGridBillJod}
              titleAr="أثر المنظومة على فاتورة منشأتك السنوية (توفير الشمس مقابل الشبكة)"
            />

            {/* Financing Options + ESG */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-amber-800">
                  <TrendingUp className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <h3 className="font-display text-base font-extrabold text-slate-900">
                    مقارنة التمويل التجاري (CapEx / PPA / البنك المركزي)
                  </h3>
                </div>
                <div className="space-y-2 text-xs">
                  <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-xl flex justify-between gap-2">
                    <span className="font-bold text-slate-900">شراء نقدي (CapEx)</span>
                    <span className="font-mono-num font-extrabold text-slate-950">
                      {formatJod(enterpriseAudit.totalAdjustedCapexJod)} د.أ (IRR 20–25%)
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex justify-between gap-2">
                    <span className="font-bold text-slate-900">قرض أخضر (5–7 سنوات @ 5–7%)</span>
                    <span className="font-semibold text-slate-700">IRR بعد التمويل 12–18%</span>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex justify-between gap-2">
                    <span className="font-bold text-slate-900">اتفاقية شراء طاقة (PPA 70–90 فلس)</span>
                    <span className="font-mono-num font-extrabold text-emerald-700">
                      0 رأس مال · وفر ~{formatJod(ppaAnnualSavingsJod)} د.أ/سنة
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-emerald-700">
                  <Leaf className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <h3 className="font-display text-base font-extrabold text-slate-900">
                    الاستدامة وتقليل الانبعاثات الكربونية (ESG)
                  </h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  يعزز تصنيف الفنادق والمستشفيات والمدارس والشركات البيئي ويخفض تكلفة الطاقة التنافسية:
                </p>
                <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-1 text-xs">
                  <div className="flex justify-between font-bold text-emerald-950">
                    <span>الخفض السنوي للانبعاثات:</span>
                    <span className="font-mono-num">{annualCo2Tons} طن CO₂</span>
                  </div>
                  <div className="flex justify-between font-bold text-emerald-950">
                    <span>الأثر الإجمالي لـ 25 سنة:</span>
                    <span className="font-mono-num">{Math.round(annualCo2Tons * 23)} طن CO₂</span>
                  </div>
                </div>
              </div>
            </div>

            {/* B2B Commercial CTAs */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-amber-700" aria-hidden="true" />
                <h3 className="font-display text-lg font-extrabold text-slate-900">
                  الخطوة التالية لمنشأتك التجارية
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-900 text-white rounded-xl p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-amber-400 font-extrabold text-sm">
                      <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>طلب دراسة جدوى هندسية ومالية شاملة</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      مراجعة الفواتير، تقييم المحول والسطح، وإعداد عرض فني ومالي مخصص مع م. مؤمنة أحمد العليمات.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleFeasibilityRequest}
                      className="flex-1 px-3.5 py-2.5 text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-lg cursor-pointer"
                    >
                      طلب الدراسة عبر واتساب
                    </button>
                    <button
                      type="button"
                      onClick={onOpenQuotePage}
                      className="px-3.5 py-2.5 text-xs font-bold text-white border border-slate-600 hover:border-amber-400 rounded-lg cursor-pointer"
                    >
                      طلب 3 عروض
                    </button>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm">
                      <BatteryCharging className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                      <span>استشارة النظام الهجين للأحمال الحرجة</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      حماية العيادات أو السيرفرات أو التبريد الحساس عند انقطاع الشبكة مع التقرير الكامل.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleHybridConsultation}
                      className="flex-1 px-3.5 py-2.5 text-xs font-extrabold text-slate-900 bg-white border border-slate-300 hover:border-slate-900 rounded-lg cursor-pointer"
                    >
                      استشارة هجين
                    </button>
                    <button
                      type="button"
                      onClick={onOpenReportPage}
                      className="px-3.5 py-2.5 text-xs font-bold text-amber-800 hover:underline cursor-pointer"
                    >
                      التقرير التفصيلي
                    </button>
                    <button
                      type="button"
                      onClick={onOpenBatteryPage}
                      className="px-2 py-2.5 text-xs font-bold text-slate-600 hover:underline cursor-pointer"
                    >
                      البطاريات
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                <button
                  type="button"
                  onClick={onOpenEngineerWithSpecs}
                  className="inline-flex items-center gap-1.5 font-extrabold text-slate-800 hover:text-amber-800 cursor-pointer"
                >
                  <Compass className="w-4 h-4 text-amber-700" aria-hidden="true" />
                  <span>نقل البيانات إلى لوحة تحكم المهندسين (Pro)</span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  بدء تقييم لمنشأة أخرى
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <CommercialDecisionReportModal
        isOpen={showExecutiveSummary}
        onClose={() => setShowExecutiveSummary(false)}
        facilityNameAr={draft.facilityName?.trim() ?? ''}
        activityLabelAr={activityDisplayLabel}
        governorateNameAr={govContext.governorate.nameAr}
        zoneAr={draft.commercialZoneAr}
        utilityId={govContext.utilityId}
        systemSizeKwp={feasibilityResult.systemSizeKwp}
        inverterAcKw={feasibilityResult.inverterCapacityKw}
        panelCount={feasibilityResult.panelCount}
        annualGenKwh={feasibilityResult.annualGenerationKwh}
        annualPreSolarBillJod={annualPreSolarBillJod}
        annualSavingsJod={effectiveAnnualSavingsJod}
        capexJod={enterpriseAudit.totalAdjustedCapexJod}
        annualCo2Tons={annualCo2Tons}
        treesEquivalent={feasibilityResult.treesEquivalent}
        shiftLabelAr={shiftMeta.labelAr}
        roofLabelAr={roofMeta.labelAr}
        availableRoofAreaM2={draft.availableRoofAreaM2}
        scf={enterpriseAudit.scf}
        deepDive={enterpriseAudit.deepDive}
        sensitivity={enterpriseAudit.sensitivity}
        onRequestFeasibilityStudy={handleFeasibilityRequest}
      />

      <EditableAssumptionsModal
        isOpen={showAssumptionsModal}
        governorateNameAr={govContext.governorate.nameAr}
        initialPsh={govContext.psh}
        initialShadingLossPct={shadingLevel === 'heavy' ? 10 : shadingLevel === 'partial' ? 5 : 2}
        systemSizeKwp={feasibilityResult.systemSizeKwp}
        onClose={() => setShowAssumptionsModal(false)}
      />
    </section>
  );
};

export default CommercialGuidedFlow;
