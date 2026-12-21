import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  Compass,
  FileSpreadsheet,
  Printer,
  ShieldAlert,
  SlidersHorizontal,
  X,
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
  analyzeEmrcCompliance,
  analyzeIndustrialDeepDive,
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
  DEFAULT_INDUSTRIAL_DRAFT,
  INDUSTRIAL_ACTIVITIES,
  clearVisitorDraft,
  loadAllVisitorDrafts,
  resolveGovernorateSolarContext,
  saveVisitorDraft,
  type EnterpriseBandLevelId,
  type EnterpriseFinancingPrefId,
  type EnterpriseQualityTierId,
  type EnterpriseRoofTypeId,
  type EnterpriseSystemPrefId,
  type IndustrialActivityId,
  type IndustrialFlowDraft,
  type IndustrialMeterTypeId,
  type IndustrialSpaceTypeId,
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
  EnterpriseMarketCredibilityStrip,
  EnterpriseOperationalSimulator,
  IndustrialDecisionReportModal,
} from './EnterpriseDecisionModules';
import { EnterprisePrecisionAuditPanel } from './EnterprisePrecisionAuditPanel';
import { EnterpriseRiskAndOmModule } from './EnterpriseRiskAndOmModule';
import {
  BillOcrUploadBox,
  GuidedFlowHeaderProgress,
  VisitorPieBreakdownChart,
} from './GuidedFlowPrimitives';
import { Seasonal12MonthBillsPanel } from './Seasonal12MonthBillsPanel';

interface IndustrialGuidedFlowProps {
  onBackToPortal: () => void;
  onSyncMainInput: (patch: Partial<CalculatorInput>) => void;
  onOpenQuotePage: () => void;
  onOpenEngineerWithSpecs: () => void;
}

const STEP_LABELS = [
  'بيانات المصنع والسطح والترحيل',
  'ملف الحمل والذروة والمحولات والتمويل',
  'تعرفة الطلب وعقود EPC / PPA / BOT',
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

function mapRoofToSpaceType(roofType: EnterpriseRoofTypeId): IndustrialSpaceTypeId {
  if (roofType === 'parking_canopy') return 'parking_canopy';
  if (roofType === 'open_land') return 'open_land';
  return 'factory_roof';
}

export const IndustrialGuidedFlow: React.FC<IndustrialGuidedFlowProps> = ({
  onBackToPortal,
  onSyncMainInput,
  onOpenQuotePage,
  onOpenEngineerWithSpecs,
}) => {
  const { t, dir, isEn } = useLanguage();
  const { versionTick: priceVersionTick } = usePrices();
  const [draft, setDraft] = useState<IndustrialFlowDraft>(() => {
    const saved = loadAllVisitorDrafts().industrial;
    return saved ? { ...DEFAULT_INDUSTRIAL_DRAFT, ...saved } : DEFAULT_INDUSTRIAL_DRAFT;
  });
  const [showRfpModal, setShowRfpModal] = useState(false);
  const [showExecutiveSummary, setShowExecutiveSummary] = useState(false);
  const [showAssumptionsModal, setShowAssumptionsModal] = useState(false);
  const [cleaningPreset, setCleaningPreset] = useState<CleaningPresetId>('quarterly_industrial');
  const [heatZone, setHeatZone] = useState<SummerHeatZoneId>('standard_urban');
  const [justSavedProject, setJustSavedProject] = useState(false);

  const viewMode = draft.viewMode ?? 'visitor';
  const industryType = draft.industryType ?? 'food_processing';
  const shiftPattern =
    draft.shiftPattern ?? (draft.shiftCurve === 'shifts_24h' ? 'continuous_24_7' : 'single_day');
  const roofType: EnterpriseRoofTypeId =
    draft.roofType ??
    (draft.spaceType === 'parking_canopy'
      ? 'parking_canopy'
      : draft.spaceType === 'open_land'
        ? 'open_land'
        : 'sandwich_panel');
  const azimuthPreset = draft.azimuthPreset ?? 'south';
  const shadingLevel = draft.shadingLevel ?? 'none';
  const availableRoofAreaM2 = draft.availableRoofAreaM2 ?? 1800;
  const meterType = draft.meterType ?? '3_phase_lv_400v';
  const transformerKva = draft.transformerKva ?? 400;
  const transformerCount = draft.transformerCount ?? 1;
  const powerFactor = draft.powerFactor ?? 0.89;
  const existingCapBank = draft.existingCapBank ?? 'manual';
  const inductiveLoadBand = draft.inductiveLoadBand ?? 'medium';
  const hasVfdOrInductionLoads = draft.hasVfdOrInductionLoads ?? true;
  const coverageTargetPct = draft.coverageTargetPct ?? 100;
  const systemPref = draft.systemPref ?? 'compare';
  const qualityTier = draft.qualityTier ?? 'standard';
  const financingPref = draft.financingPref ?? 'compare';
  const hasMultiBranchWheeling = draft.hasMultiBranchWheeling ?? draft.hasWheeling;
  const discountRatePct = draft.discountRatePct ?? 10;
  const minDaytimeLoadKw = draft.minDaytimeLoadKw ?? 95;
  const minNighttimeBaseLoadKw = draft.minNighttimeBaseLoadKw ?? 35;
  const gridThdPct = draft.gridThdPct ?? 4.5;
  const isHarshDustyEnv = draft.isHarshDustyEnv ?? true;
  const hasLithiumBatteries = draft.hasLithiumBatteries ?? false;
  const hasSoilBearingTestPlanned = draft.hasSoilBearingTestPlanned ?? true;

  useEffect(() => {
    saveVisitorDraft('industrial', draft);
  }, [draft]);

  const industryMeta = useMemo(
    () =>
      INDUSTRIAL_ACTIVITIES.find((a) => a.id === industryType) ?? INDUSTRIAL_ACTIVITIES[0],
    [industryType]
  );

  const industryDisplayLabel =
    industryType === 'other' && draft.customIndustryAr?.trim()
      ? draft.customIndustryAr.trim()
      : industryMeta.labelAr;

  const govContext = useMemo(
    () => resolveGovernorateSolarContext(draft.governorateId),
    [draft.governorateId]
  );

  const shiftMeta = useMemo(() => getShiftPatternMeta(shiftPattern, true), [shiftPattern]);
  const roofMeta = useMemo(() => getRoofTypeMeta(roofType), [roofType]);
  const azimuthDeg = useMemo(() => resolveAzimuthDeg(azimuthPreset), [azimuthPreset]);
  const shadingLossPct = useMemo(() => resolveShadingLossPct(shadingLevel), [shadingLevel]);

  const industrialAnalysis = useMemo(() => {
    const csvDaytime = draft.hourlyCsvSummary?.daytimeSharePct;
    const daytimeSelfPct =
      csvDaytime !== null && csvDaytime !== undefined
        ? Math.min(92, Math.max(35, Math.round((shiftMeta.industrialSelfConsumptionPct + csvDaytime) / 2)))
        : shiftMeta.industrialSelfConsumptionPct;

    const qualityCostFactor =
      qualityTier === 'premium_eu' ? 1.12 : qualityTier === 'economy' ? 0.94 : 1.0;

    const base = calculateSolarFeasibility({
      inputMode: 'kwh',
      monthlyBillJod: 0,
      monthlyKwh: draft.monthlyKwh,
      governorateId: draft.governorateId,
      municipalityAr: draft.industrialZoneAr,
      sector: 'industrial',
      mountingType: roofType === 'parking_canopy' ? 'elevated' : 'rooftop',
      panelWattage: 610,
      billingScheme: 'net_billing',
      loadProfileId: 'commercial_workshop',
      selfConsumptionRatioPct: daytimeSelfPct,
      coverageTargetPct,
      systemArchitecture: systemPref === 'hybrid' ? 'hybrid' : systemPref === 'off_grid' ? 'off_grid' : 'on_grid',
      contractualPhase: '3_phase',
      availableRoofAreaM2,
      tiltDeg: govContext.optimalTiltDeg,
      azimuthDeg,
      shadingLossPct,
    });

    const wheelingActive = draft.hasWheeling || hasMultiBranchWheeling;
    const peakShavingEfficiency = wheelingActive ? 0.25 : shiftMeta.peakShavingFactor;
    const shavedPeakKw = Math.min(
      draft.peakDemandKw,
      Math.round(base.inverterCapacityKw * peakShavingEfficiency)
    );
    const annualDemandChargeSavingJod = Math.round(
      shavedPeakKw * draft.demandChargeJodPerKwMonth * 12
    );

    const wheelingLossFactor = wheelingActive ? 0.935 : 1;
    const effectiveSolarSavingsJod = Math.round(
      base.annualSavingsJod * wheelingLossFactor + annualDemandChargeSavingJod
    );

    const dieselMonthlyKwhEstimate = draft.hasBackupDiesel
      ? Math.round(draft.peakDemandKw * 0.65 * draft.dieselHoursPerMonth)
      : 0;
    const annualDieselCostBaselineJod = Math.round(dieselMonthlyKwhEstimate * 12 * 0.24);

    const annualGridEnergyBaselineJod = Math.round(draft.monthlyKwh * 12 * 0.088);
    const annualDemandBaselineJod = Math.round(
      draft.peakDemandKw * draft.demandChargeJodPerKwMonth * 12
    );
    const totalAnnualEnergySpendJod =
      annualGridEnergyBaselineJod + annualDemandBaselineJod + annualDieselCostBaselineJod;
    const remainingGridSpendJod = Math.max(
      0,
      totalAnnualEnergySpendJod - effectiveSolarSavingsJod
    );

    const scf = evaluateScf(daytimeSelfPct);
    const transformer = analyzeTransformerLimit(
      base.inverterCapacityKw,
      transformerKva,
      powerFactor,
      transformerCount
    );
    const avgLoadKw = Math.max(
      draft.peakDemandKw * 0.7,
      draft.monthlyKwh / Math.max(1, shiftMeta.estimatedDailyHours * 30)
    );
    const powerQuality = analyzePowerQuality(
      powerFactor,
      hasVfdOrInductionLoads,
      base.inverterCapacityKw,
      'industrial',
      avgLoadKw,
      inductiveLoadBand
    );
    const roofAndWind = analyzeRoofAndWind(
      roofType,
      base.systemSizeKwp,
      availableRoofAreaM2,
      govContext.governorate.designWindKmh,
      govContext.governorate.nameAr,
      'industrial'
    );
    const emrc = analyzeEmrcCompliance(
      base.systemSizeKwp,
      wheelingActive,
      govContext.utilityId,
      'industrial'
    );

    const preliminaryDeepDive = analyzeIndustrialDeepDive({
      monthlyKwh: draft.monthlyKwh,
      peakDemandKw: draft.peakDemandKw,
      systemSizeKwp: base.systemSizeKwp,
      inverterAcKw: base.inverterCapacityKw,
      minDaytimeLoadKw,
      minNighttimeBaseLoadKw,
      hasVfdOrInductionLoads,
      gridThdPct,
      isHarshDustyEnv,
      roofType,
      meterType,
      hasLithiumBatteries: hasLithiumBatteries || systemPref === 'hybrid' || systemPref === 'off_grid',
      estimatedDailyHours: shiftMeta.estimatedDailyHours,
    });

    const capBankAdder =
      powerQuality.requiredCapBankKvar > 0 && existingCapBank !== 'auto'
        ? Math.round(
            (powerQuality.estimatedCapBankCostMinJod + powerQuality.estimatedCapBankCostMaxJod) / 2
          )
        : 0;
    const epcCapexJod = Math.round(
      base.estimatedCostAvgJod * qualityCostFactor +
        capBankAdder +
        preliminaryDeepDive.ahfCostJod +
        preliminaryDeepDive.mvInfrastructureCostJod +
        emrc.estimatedStudiesCostAvgJod +
        emrc.estimatedPermittingFeesJod
    );

    // Annual industrial O&M (12 JOD/kWp) + insurance (0.5% of CapEx) + harsh-env weekly/robotic cleaning OPEX
    const extraAnnualFixedOpexJod =
      Math.round(epcCapexJod * 0.005) + preliminaryDeepDive.harshCleaningOpexJodPerYr;
    const sensitivity = computeEnterpriseSensitivity(
      base.cashFlow25Years,
      epcCapexJod,
      discountRatePct,
      annualDemandChargeSavingJod,
      2,
      extraAnnualFixedOpexJod
    );

    const ppaDiscountAnnualJod = Math.round(effectiveSolarSavingsJod * 0.35);
    const botYearsToTransfer = 12;

    const monthlyProductionKwh = MONTHS_AR.map((monthAr, idx) => ({
      monthAr,
      kwh: Math.round(base.annualGenerationKwh * JORDAN_SEASONAL_WEIGHTS[idx]),
    }));

    const dailyGenKwh = Math.round(base.annualGenerationKwh / 365);
    const peakHourOutputKw = Number((base.systemSizeKwp * 0.78).toFixed(1));
    const energySavingsOnlyJod = Math.round(base.annualSavingsJod * wheelingLossFactor);
    const annualOmAndInsuranceJod = Math.round(
      base.systemSizeKwp * 12 + epcCapexJod * 0.005 + preliminaryDeepDive.harshCleaningOpexJodPerYr
    );
    const waterfallData = [
      { nameAr: 'توفير الطاقة', valueJod: energySavingsOnlyJod },
      { nameAr: 'خفض الذروة', valueJod: annualDemandChargeSavingJod },
      { nameAr: 'الصيانة والتأمين', valueJod: annualOmAndInsuranceJod },
      {
        nameAr: 'الصافي السنوي',
        valueJod: Math.max(0, effectiveSolarSavingsJod - annualOmAndInsuranceJod),
        isTotal: true,
      },
    ];

    return {
      base,
      daytimeSelfPct,
      scf,
      shavedPeakKw,
      annualDemandChargeSavingJod,
      effectiveSolarSavingsJod,
      annualDieselCostBaselineJod,
      remainingGridSpendJod,
      epcCapexJod,
      capBankAdder,
      ppaDiscountAnnualJod,
      botYearsToTransfer,
      wheelingActive,
      transformer,
      powerQuality,
      roofAndWind,
      emrc,
      deepDive: preliminaryDeepDive,
      sensitivity,
      monthlyProductionKwh,
      dailyGenKwh,
      peakHourOutputKw,
      waterfallData,
    };
  }, [
    draft,
    shiftMeta,
    roofType,
    meterType,
    azimuthDeg,
    shadingLossPct,
    availableRoofAreaM2,
    coverageTargetPct,
    systemPref,
    qualityTier,
    transformerKva,
    transformerCount,
    powerFactor,
    existingCapBank,
    inductiveLoadBand,
    hasVfdOrInductionLoads,
    hasMultiBranchWheeling,
    discountRatePct,
    minDaytimeLoadKw,
    minNighttimeBaseLoadKw,
    gridThdPct,
    isHarshDustyEnv,
    hasLithiumBatteries,
    govContext.optimalTiltDeg,
    govContext.governorate.designWindKmh,
    govContext.governorate.nameAr,
    govContext.utilityId,
    priceVersionTick,
  ]);

  useEffect(() => {
    onSyncMainInput({
      inputMode: 'kwh',
      monthlyKwh: draft.monthlyKwh,
      governorateId: draft.governorateId,
      municipalityAr: draft.industrialZoneAr,
      sector: 'industrial',
      mountingType: roofType === 'parking_canopy' ? 'elevated' : 'rooftop',
      contractualPhase: '3_phase',
      availableRoofAreaM2,
      coverageTargetPct,
      selfConsumptionRatioPct: industrialAnalysis.daytimeSelfPct,
      tiltDeg: govContext.optimalTiltDeg,
      azimuthDeg,
      shadingLossPct,
    });
  }, [
    draft,
    roofType,
    availableRoofAreaM2,
    coverageTargetPct,
    industrialAnalysis.daytimeSelfPct,
    govContext.optimalTiltDeg,
    azimuthDeg,
    shadingLossPct,
    onSyncMainInput,
  ]);

  const setStep = (step: 1 | 2 | 3) => {
    setDraft((prev) => ({ ...prev, step }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReset = () => {
    clearVisitorDraft('industrial');
    setDraft(DEFAULT_INDUSTRIAL_DRAFT);
  };

  const handleGovernorateChange = (govId: string) => {
    const nextCtx = resolveGovernorateSolarContext(govId);
    setDraft((prev) => ({
      ...prev,
      governorateId: nextCtx.governorate.id,
      industrialZoneAr: nextCtx.industrialZonesAr[0] ?? nextCtx.governorate.nameAr,
    }));
  };

  const handleScheduleEngineeringMeeting = () => {
    const msg =
      `مرحباً م. مؤمنة، أطلب دراسة جدوى هندسية ومالية شاملة وجدولة اجتماع لمشروع صناعي:\n` +
      (draft.facilityName?.trim() ? `• اسم المصنع: ${draft.facilityName.trim()}\n` : '') +
      `• القطاع: ${industryDisplayLabel}\n` +
      `• الموقع: ${govContext.governorate.nameAr} - ${draft.industrialZoneAr} (${govContext.utilityId})\n` +
      `• السعة: ${formatNumber(industrialAnalysis.base.systemSizeKwp, 1)} kWp | السطح: ${roofMeta.shortLabelAr}\n` +
      `• الذروة: ${draft.peakDemandKw} kW | نمط التشغيل: ${shiftMeta.shortLabelAr} | SCF: ${industrialAnalysis.daytimeSelfPct}%\n` +
      `• الترحيل Wheeling: ${industrialAnalysis.wheelingActive ? 'نعم' : 'لا'} | ديزل: ${draft.hasBackupDiesel ? 'نعم' : 'لا'}\n` +
      (viewMode === 'engineer'
        ? `• محولات: ${transformerCount}×${transformerKva} kVA | PF: ${powerFactor.toFixed(2)} (متوقع ${industrialAnalysis.powerQuality.postSolarPf.toFixed(2)}) | خصم ${discountRatePct}%\n`
        : '');
    const link = document.createElement('a');
    link.href = `https://wa.me/962770795947?text=${encodeURIComponent(msg)}`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
  };

  const envFactor = computeEnvironmentalYieldFactor(cleaningPreset, heatZone);
  const localizedStepLabels = isEn
    ? ['Factory & Roof', 'Electrical & Load', 'Pre-Feasibility Results']
    : STEP_LABELS;

  const handleSaveSnapshot = () => {
    const adjYield = Math.round(industrialAnalysis.base.annualGenerationKwh * envFactor.multiplier);
    saveProjectSnapshot({
      name: draft.facilityName?.trim()
        ? draft.facilityName.trim()
        : `${isEn ? 'Industrial' : 'صناعي'} — ${govContext.governorate.nameAr} (${formatNumber(industrialAnalysis.base.systemSizeKwp, 1)} kWp)`,
      sector: 'industrial',
      governorateNameAr: govContext.governorate.nameAr,
      systemSizeKwp: industrialAnalysis.base.systemSizeKwp,
      annualYieldKwh: adjYield,
      estimatedCapexJod: Math.round(industrialAnalysis.epcCapexJod),
      paybackYears: industrialAnalysis.sensitivity.baseline.paybackYears,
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
          sectorTitleAr={t('الحاسبة الصناعية المستقلة', 'Industrial PV Calculator')}
          currentStep={draft.step}
          totalSteps={3}
          stepLabels={localizedStepLabels}
          onBackToPortal={onBackToPortal}
          onResetDraft={handleReset}
        />

        <EnterpriseViewModeToggle
          sectorLabelAr={t('قطاع المنشآت الصناعية', 'Industrial Sector')}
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
          baselineAnnualKwh={industrialAnalysis.base.annualGenerationKwh}
          baselineAnnualSavingsJod={industrialAnalysis.effectiveSolarSavingsJod}
          baselineCapexJod={industrialAnalysis.epcCapexJod}
          baselinePaybackYears={industrialAnalysis.sensitivity.baseline.paybackYears}
          rfpContext={{
            sector: 'industrial',
            governorateNameAr: govContext.governorate.nameAr,
            systemSizeKwp: industrialAnalysis.base.systemSizeKwp,
            includesBatteryDefault: hasLithiumBatteries || systemPref !== 'on_grid',
          }}
          compact
        />

        {/* Step 1: Factory Info, Industry Type, Roof, Azimuth, Shading & Wheeling */}
        {draft.step === 1 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-extrabold text-slate-900">
                {t('بيانات المصنع وخيار الترحيل (Wheeling)', 'Factory Profile & Wheeling Option')}
              </h2>
              <p className="text-sm text-slate-600">
                {t(
                  'مخصصة حصرياً للمصانع، الورش الصناعية، الغذائية، البلاستيك، المعادن، محطات الضخ، والمناطق الصناعية.',
                  'Dedicated to factories, workshops, food processing, plastics, metals, pumping stations, and industrial estates.'
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800">اسم المنشأة الصناعية (اختياري)</span>
                <input
                  type="text"
                  value={draft.facilityName ?? ''}
                  onChange={(e) => setDraft((prev) => ({ ...prev, facilityName: e.target.value }))}
                  placeholder="مثال: مصنع النور للصناعات ..."
                  className="w-full px-3.5 py-2.5 text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800">نوع الصناعة</span>
                <select
                  value={industryType}
                  onChange={(e) => {
                    const nextId = e.target.value as IndustrialActivityId;
                    const match = INDUSTRIAL_ACTIVITIES.find((a) => a.id === nextId);
                    setDraft((prev) => ({
                      ...prev,
                      industryType: nextId,
                      inductiveLoadBand: match?.defaultInductiveBand ?? prev.inductiveLoadBand,
                    }));
                  }}
                  className="w-full px-3.5 py-2.5 text-sm font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {INDUSTRIAL_ACTIVITIES.map((ind) => (
                    <option key={ind.id} value={ind.id}>
                      {ind.labelAr}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {industryType === 'other' && (
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800">حدد نوع الصناعة</span>
                <input
                  type="text"
                  value={draft.customIndustryAr ?? ''}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, customIndustryAr: e.target.value }))
                  }
                  placeholder="اكتب نوع النشاط الصناعي..."
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </label>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800">المحافظة (شركة التوزيع)</span>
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
                <span className="text-xs font-bold text-slate-800">المنطقة الصناعية</span>
                <select
                  value={
                    govContext.industrialZonesAr.includes(draft.industrialZoneAr)
                      ? draft.industrialZoneAr
                      : govContext.industrialZonesAr[0] ?? ''
                  }
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, industrialZoneAr: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {govContext.industrialZonesAr.map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800">المساحة المتاحة (م²)</span>
                <input
                  type="number"
                  min={100}
                  max={100000}
                  step={50}
                  value={availableRoofAreaM2}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      availableRoofAreaM2: Math.max(100, Number(e.target.value) || 100),
                    }))
                  }
                  className="w-full px-3.5 py-2.5 font-mono-num text-sm font-extrabold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 tabular-nums"
                />
              </label>
            </div>

            <EnterpriseRoofTypeSelector
              sector="industrial"
              value={roofType}
              onChange={(next) =>
                setDraft((prev) => ({
                  ...prev,
                  roofType: next,
                  spaceType: mapRoofToSpaceType(next),
                }))
              }
            />

            <EnterpriseAzimuthAndShadingBar
              azimuthPreset={azimuthPreset}
              shadingLevel={shadingLevel}
              onChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
            />

            {/* Industrial Harsh Environment, Ground Mount Soil Test & Fire Safety Flags */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isHarshDustyEnv}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, isHarshDustyEnv: e.target.checked }))
                  }
                  className="w-4 h-4 mt-0.5 accent-amber-500"
                />
                <span>
                  <strong className="block text-slate-900">بيئة صناعية قاسية (غبار/أبخرة)</strong>
                  <span className="text-[11px] text-slate-600">ترفع فقد الاتساخ إلى 8–10% وOPEX التنظيف</span>
                </span>
              </label>

              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasLithiumBatteries}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, hasLithiumBatteries: e.target.checked }))
                  }
                  className="w-4 h-4 mt-0.5 accent-amber-500"
                />
                <span>
                  <strong className="block text-slate-900">وجود بطاريات ليثيوم</strong>
                  <span className="text-[11px] text-slate-600">تفعيل اشتراطات الدفاع المدني للإطفاء</span>
                </span>
              </label>

              {roofType === 'open_land' && (
                <label className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={hasSoilBearingTestPlanned}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        hasSoilBearingTestPlanned: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 mt-0.5 accent-amber-500"
                  />
                  <span>
                    <strong className="block text-slate-900">اختبار تحمل التربة</strong>
                    <span className="text-[11px] text-slate-600">موصى به للأراضي الطينية/الرملية</span>
                  </span>
                </label>
              )}
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-extrabold text-slate-900">
                هل يوجد ترحيل عبر الشبكة (Wheeling) أو أكثر من مصنع/مستودع؟
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      hasWheeling: false,
                      hasMultiBranchWheeling: false,
                    }))
                  }
                  className={`text-right p-4 rounded-xl border transition-colors cursor-pointer ${
                    !industrialAnalysis.wheelingActive
                      ? 'bg-amber-50/70 border-2 border-amber-500 text-slate-950'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <div className="text-sm font-extrabold">لا — توليد في نفس موقع المصنع</div>
                  <div className="text-xs text-slate-600 mt-1">
                    ربط مباشر خلف العداد دون رسوم نقل أو فواقد شبكة
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      hasWheeling: true,
                      hasMultiBranchWheeling: true,
                    }))
                  }
                  className={`text-right p-4 rounded-xl border transition-colors cursor-pointer ${
                    industrialAnalysis.wheelingActive
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <div className="text-sm font-extrabold">نعم — ترحيل (Wheeling) / عدة مواقع</div>
                  <div
                    className={`text-xs mt-1 ${
                      industrialAnalysis.wheelingActive ? 'text-amber-300' : 'text-slate-600'
                    }`}
                  >
                    رسوم ترحيل 15–25 فلس/ك.و.س بموافقة EMRC وعدّادات AMR
                  </div>
                </button>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
              <span>
                القدرة التقديرية لمساحة ({availableRoofAreaM2} م² · {roofMeta.shortLabelAr}):{' '}
                <strong className="font-mono-num text-slate-950">
                  ~{industrialAnalysis.roofAndWind.capacityByAreaKwp} kWp
                </strong>
              </span>
              <span>
                ضغط الرياح في {govContext.governorate.nameAr}:{' '}
                <strong className="font-mono-num">
                  {govContext.governorate.designWindKmh} كم/س ({industrialAnalysis.roofAndWind.windPressureNM2} N/m²)
                </strong>
              </span>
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
                <span>التالي: ملف الحمل المتقدم</span>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Load Profile, Peak Demand, Coverage, Meter, Financing & Engineer Inputs */}
        {draft.step === 2 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-extrabold text-slate-900">
                ملف الحمل الصناعي، تعرفة الطلب، والورديات
              </h2>
              <p className="text-sm text-slate-600">
                ارفع فاتورة المصنع{viewMode === 'engineer' ? ' أو ملف استهلاك ساعي (CSV)' : ''} وحدد الذروة ونوع الجهد والتغطية المطلوبة.
              </p>
            </div>

            <BillOcrUploadBox
              onExtracted={(patch) =>
                setDraft((prev) => ({
                  ...prev,
                  monthlyKwh: patch.monthlyKwh ?? prev.monthlyKwh,
                }))
              }
            />

            {viewMode === 'engineer' && (
              <HourlyCsvUploadBox
                summary={draft.hourlyCsvSummary}
                onParsed={(summary) =>
                  setDraft((prev) => ({
                    ...prev,
                    monthlyKwh: summary.estimatedMonthlyKwh,
                    peakDemandKw:
                      summary.peakKw >= 20 ? Math.round(summary.peakKw) : prev.peakDemandKw,
                    hourlyCsvSummary: summary,
                  }))
                }
                onClear={() => setDraft((prev) => ({ ...prev, hourlyCsvSummary: null }))}
              />
            )}

            <Seasonal12MonthBillsPanel
              sector="industrial"
              currentMonthlyKwh={draft.monthlyKwh}
              onApplyMonthlyAverage={(avgMonthlyKwh) =>
                setDraft((prev) => ({
                  ...prev,
                  monthlyKwh: avgMonthlyKwh,
                }))
              }
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800">ذروة الطلب (Peak Demand kW)</span>
                <input
                  type="number"
                  min={20}
                  max={10000}
                  value={draft.peakDemandKw}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      peakDemandKw: Math.max(20, Number(e.target.value) || 20),
                    }))
                  }
                  className="w-full px-3.5 py-2.5 font-mono-num text-sm font-extrabold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 tabular-nums"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800">تعرفة الطلب (د.أ/kW/شهر)</span>
                <input
                  type="number"
                  min={1}
                  max={25}
                  step={0.1}
                  value={draft.demandChargeJodPerKwMonth}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      demandChargeJodPerKwMonth: Math.max(1, Number(e.target.value) || 4.8),
                    }))
                  }
                  className="w-full px-3.5 py-2.5 font-mono-num text-sm font-extrabold text-slate-900 bg-amber-50/70 border border-amber-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 tabular-nums"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800">الاستهلاك الشهري (kWh)</span>
                <input
                  type="number"
                  min={1500}
                  max={2000000}
                  step={500}
                  value={draft.monthlyKwh}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      monthlyKwh: Math.max(1500, Number(e.target.value) || 1500),
                    }))
                  }
                  className="w-full px-3.5 py-2.5 font-mono-num text-sm font-extrabold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 tabular-nums"
                />
              </label>
            </div>

            {/* Industrial Deep-Dive Load Profile Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 border border-slate-200 rounded-xl p-4">
              <label className="block space-y-1">
                <span className="text-[11px] font-bold text-slate-800">أصغر حمل نهاري مسجل (kW)</span>
                <input
                  type="number"
                  min={0}
                  max={10000}
                  value={minDaytimeLoadKw}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      minDaytimeLoadKw: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="w-full px-3 py-2 font-mono-num text-xs font-extrabold text-slate-900 bg-white border border-slate-200 rounded-xl"
                />
                <span className="block text-[10px] text-slate-500">لمنع التدفق العكسي (≤ 1.1 × أصغر حمل)</span>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-bold text-slate-800">الحد الأدنى للاستهلاك الليلي (kW)</span>
                <input
                  type="number"
                  min={0}
                  max={10000}
                  value={minNighttimeBaseLoadKw}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      minNighttimeBaseLoadKw: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="w-full px-3 py-2 font-mono-num text-xs font-extrabold text-slate-900 bg-white border border-slate-200 rounded-xl"
                />
                <span className="block text-[10px] text-slate-500">لتحديد جدوى وحجم بنك البطاريات</span>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-bold text-slate-800">نسبة التشوه التوافقي الحالي (THD %)</span>
                <input
                  type="number"
                  min={0.5}
                  max={25}
                  step={0.5}
                  value={gridThdPct}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      gridThdPct: Math.max(0.5, Math.min(25, Number(e.target.value) || 3.5)),
                    }))
                  }
                  className="w-full px-3 py-2 font-mono-num text-xs font-extrabold text-slate-900 bg-white border border-slate-200 rounded-xl"
                />
                <span className="block text-[10px] text-slate-500">إذا &gt; 5% مع VFD يُضاف مرشح AHF</span>
              </label>
            </div>

            <EnterpriseShiftPatternSelector
              value={shiftPattern}
              sector="industrial"
              onChange={(next) =>
                setDraft((prev) => ({
                  ...prev,
                  shiftPattern: next,
                  shiftCurve: next === 'continuous_24_7' ? 'shifts_24h' : 'daytime_only',
                }))
              }
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800">نوع الربط / الجهد</span>
                <select
                  value={meterType}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      meterType: e.target.value as IndustrialMeterTypeId,
                    }))
                  }
                  className="w-full px-3 py-2 text-xs font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="3_phase_lv_400v">منخفض الجهد LV (400V)</option>
                  <option value="3_phase_mv_11_33kv">متوسط الجهد MV (11/33kV)</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800">نسبة التغطية المطلوبة</span>
                <select
                  value={coverageTargetPct}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      coverageTargetPct: Number(e.target.value) as 50 | 75 | 100 | 115,
                    }))
                  }
                  className="w-full px-3 py-2 text-xs font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value={50}>50% (جزئي)</option>
                  <option value={75}>75% (معظم الحمل)</option>
                  <option value={100}>100% (تغطية كاملة)</option>
                  <option value={115}>&gt; 100% (مع تصدير)</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800">نوع النظام المفضل</span>
                <select
                  value={systemPref}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      systemPref: e.target.value as EnterpriseSystemPrefId,
                    }))
                  }
                  className="w-full px-3 py-2 text-xs font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="compare">مقارنة الخيارات</option>
                  <option value="on_grid">متصل بالشبكة (On-Grid)</option>
                  <option value="hybrid">هجين مع بطاريات</option>
                  <option value="off_grid">مستقل عن الشبكة</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800">فئة الجودة والتمويل</span>
                <select
                  value={qualityTier}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      qualityTier: e.target.value as EnterpriseQualityTierId,
                    }))
                  }
                  className="w-full px-3 py-2 text-xs font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="standard">قياسي (Standard)</option>
                  <option value="premium_eu">أوروبي عالي الجودة</option>
                  <option value="economy">اقتصادي (Economy)</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-end">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, hasBackupDiesel: true }))}
                  className={`p-3 rounded-xl border text-right text-xs font-extrabold cursor-pointer ${
                    draft.hasBackupDiesel
                      ? 'bg-amber-50/70 border-2 border-amber-500 text-slate-950'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  توجد مولدات ديزل (~240 فلس/kWh)
                </button>
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, hasBackupDiesel: false }))}
                  className={`p-3 rounded-xl border text-right text-xs font-extrabold cursor-pointer ${
                    !draft.hasBackupDiesel
                      ? 'bg-amber-50/70 border-2 border-amber-500 text-slate-950'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  اعتماد كامل على الشبكة
                </button>
              </div>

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
                  className="w-full px-3 py-2 text-xs font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="compare">مقارنة EPC / PPA / BOT / تمويل</option>
                  <option value="capex">شراء نقدي (CapEx)</option>
                  <option value="ppa">شراء طاقة (PPA)</option>
                  <option value="bank">تمويل بنكي (قرض أخضر)</option>
                  <option value="leasing">تأجير تشغيلي (Leasing)</option>
                </select>
              </label>
            </div>

            {viewMode === 'engineer' && (
              <EnterpriseEngineeringInputsBar
                sector="industrial"
                transformerKva={transformerKva}
                transformerCount={transformerCount}
                powerFactor={powerFactor}
                existingCapBank={existingCapBank}
                inductiveLoadBand={inductiveLoadBand}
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
                <span>تحليل المشروع الصناعي</span>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Industrial Executive Summary OR Engineer Deep Audit */}
        {draft.step === 3 && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-amber-800">
                    {draft.facilityName?.trim() ? `${draft.facilityName.trim()} · ` : ''}
                    {industryDisplayLabel} · {govContext.governorate.nameAr} ({govContext.utilityId}) · SCF {industrialAnalysis.daytimeSelfPct}%
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                    {viewMode === 'engineer'
                      ? 'التدقيق الهندسي والمالي المتقدم للمشروع الصناعي'
                      : 'ملخص خفض تكاليف الطاقة والطلب (Peak Shaving) لمصنعك'}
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
                    <span>تقرير PDF شامل</span>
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
                <strong>تنويه هندسي وتنظيمي (C&amp;I):</strong> التصميم النهائي للمنشآت الصناعية يتطلب دراسة <strong>ملف أحمال (Load Profile)</strong> مستخرج من <strong>عداد ذكي</strong> مع دراسات الشبكة (Load Flow / Short Circuit فوق 500 kW). تعتمد الحسابات المالية على <strong>صافي الفوترة (Net Billing) الساري</strong> لدى {govContext.utilityId} وليس صافي القياس السابق.
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="bg-amber-50/70 border border-amber-300 rounded-xl p-4">
                  <div className="text-xs text-slate-600">القدرة الصناعية المقترحة</div>
                  <div dir="ltr" className="font-mono-num text-xl font-extrabold text-slate-950 mt-1 tabular-nums">
                    {industrialAnalysis.base.systemSizeKwp >= 1000
                      ? `${formatNumber(industrialAnalysis.base.systemSizeKwp / 1000, 2)} MWp`
                      : `${formatNumber(industrialAnalysis.base.systemSizeKwp, 1)} kWp`}
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    {industrialAnalysis.base.panelCount} لوح · LCOE {formatNumber(industrialAnalysis.base.lcoeFilsPerKwh, 0)} فلس
                  </div>
                </div>

                <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4">
                  <div className="text-xs text-slate-600">الوفورات السنوية الإجمالية</div>
                  <div className="font-mono-num text-xl font-extrabold text-emerald-800 mt-1 tabular-nums">
                    {formatJod(industrialAnalysis.effectiveSolarSavingsJod)} د.أ
                  </div>
                  <div className="text-[11px] text-emerald-700 mt-0.5">
                    شاملة الطاقة + خفض الذروة
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-600">أثر النظام على تعرفة الطلب</div>
                  <div className="font-mono-num text-xl font-extrabold text-slate-900 mt-1 tabular-nums">
                    -{industrialAnalysis.shavedPeakKw} kW ذروة
                  </div>
                  <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                    وفر ~{formatJod(industrialAnalysis.annualDemandChargeSavingJod)} د.أ/سنة
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-600">
                    NPV ({discountRatePct}%) / IRR
                  </div>
                  <div className="font-mono-num text-xl font-extrabold text-slate-900 mt-1 tabular-nums">
                    {formatJod(industrialAnalysis.sensitivity.baseline.npvJod)} د.أ
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    IRR: {industrialAnalysis.sensitivity.baseline.irrPct ?? '—'}% · استرداد{' '}
                    {industrialAnalysis.sensitivity.baseline.paybackYears ?? '—'} سنة
                  </div>
                </div>
              </div>

              {/* Critical & Medium Industrial Alerts */}
              {(industrialAnalysis.transformer.status === 'exceeded' ||
                industrialAnalysis.powerQuality.hasPfPenaltyRisk ||
                industrialAnalysis.powerQuality.postSolarPfRisk ||
                industrialAnalysis.powerQuality.inductiveRiskAlertAr ||
                industrialAnalysis.emrc.requiresAdvancedGridStudies) && (
                <div className="space-y-2 text-xs">
                  {industrialAnalysis.transformer.status === 'exceeded' && (
                    <div className="bg-rose-50 border border-rose-300 rounded-xl p-3 text-rose-950 font-semibold">
                      {industrialAnalysis.transformer.headlineAr} ({industrialAnalysis.transformer.requestedAcKw} / {industrialAnalysis.transformer.maxAllowedSolarKw} kW AC).
                    </div>
                  )}
                  {industrialAnalysis.powerQuality.hasPfPenaltyRisk && (
                    <div className="bg-rose-50 border border-rose-300 rounded-xl p-3 text-rose-950 font-semibold">
                      {industrialAnalysis.powerQuality.pfStatusAr} — بنك مكثفات مقترح ~{industrialAnalysis.powerQuality.requiredCapBankKvar} kVAR لتجنب غرامات 15–25 فلس/kVARh.
                    </div>
                  )}
                  {!industrialAnalysis.powerQuality.hasPfPenaltyRisk &&
                    industrialAnalysis.powerQuality.postSolarPfRisk && (
                      <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-amber-950 font-semibold">
                        ملاحظة: بعد تركيب النظام الشمسي، قد ينخفض معامل القدرة إلى {industrialAnalysis.powerQuality.postSolarPf.toFixed(2)}. يجب ترقية بنك المكثفات لتجنب الغرامات.
                      </div>
                    )}
                  {industrialAnalysis.powerQuality.inductiveRiskAlertAr && (
                    <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-amber-950 font-semibold">
                      {industrialAnalysis.powerQuality.inductiveRiskAlertAr}
                    </div>
                  )}
                  {industrialAnalysis.emrc.requiresAdvancedGridStudies && (
                    <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-amber-950 font-semibold">
                      {industrialAnalysis.emrc.advancedStudiesHeadlineAr} (تكلفة تقديرية: {industrialAnalysis.emrc.estimatedStudiesCostRangeAr}).
                    </div>
                  )}
                </div>
              )}

              {/* Industrial Deep-Dive Panel: LF, Base Load, Reverse Power Flow, AHF, Soiling, MV 11kV */}
              <div className="space-y-2.5 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div
                    className={`rounded-xl p-3.5 border space-y-1 ${
                      industrialAnalysis.deepDive.loadFactorGrade === 'low'
                        ? 'bg-amber-50 border-amber-300 text-amber-950'
                        : 'bg-slate-50 border-slate-200 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-extrabold">
                      <span>معامل الحمل (Load Factor)</span>
                      <span dir="ltr" className="font-mono-num">
                        LF = {industrialAnalysis.deepDive.loadFactor.toFixed(2)}
                      </span>
                    </div>
                    <p className="text-[11px] leading-relaxed">
                      {industrialAnalysis.deepDive.loadFactorNoteAr}
                    </p>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
                    <div className="font-extrabold text-slate-900">
                      تحليل الحمل الأساسي الليلي (Base Load vs. Peak)
                    </div>
                    <p className="text-[11px] text-slate-700 leading-relaxed">
                      {industrialAnalysis.deepDive.baseLoadBatteryNoteAr}
                    </p>
                  </div>
                </div>

                <div
                  className={`rounded-xl p-3 border font-semibold ${
                    industrialAnalysis.deepDive.reversePowerFlowRisk
                      ? 'bg-rose-50 border-rose-300 text-rose-950'
                      : 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                  }`}
                >
                  {industrialAnalysis.deepDive.reversePowerFlowMessageAr}
                </div>

                {industrialAnalysis.deepDive.ahfMessageAr && (
                  <div
                    className={`rounded-xl p-3 border font-semibold ${
                      industrialAnalysis.deepDive.requiresActiveHarmonicFilter
                        ? 'bg-rose-50 border-rose-300 text-rose-950'
                        : 'bg-amber-50 border-amber-300 text-amber-950'
                    }`}
                  >
                    {industrialAnalysis.deepDive.ahfMessageAr}
                  </div>
                )}

                {industrialAnalysis.deepDive.harshEnvNoteAr && (
                  <div className="bg-amber-50/70 border border-amber-300 rounded-xl p-3 text-amber-950">
                    {industrialAnalysis.deepDive.harshEnvNoteAr}
                  </div>
                )}

                {industrialAnalysis.deepDive.mvInfrastructureNoteAr && (
                  <div className="bg-slate-900 text-white rounded-xl p-3.5">
                    <span className="font-bold text-amber-400">بند الجهد المتوسط: </span>
                    {industrialAnalysis.deepDive.mvInfrastructureNoteAr}
                  </div>
                )}

                {industrialAnalysis.deepDive.soilBearingNoteAr && (
                  <div className="bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-800">
                    {industrialAnalysis.deepDive.soilBearingNoteAr}
                  </div>
                )}
              </div>

              {viewMode === 'visitor' && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-3">
                  <span>
                    لعرض معادلات PF الجديد، حساب سعة بنك المكثفات (Q_c)، التوافقية IEEE 519، ضغط الرياح، مخطط العنكبوت ومخطط SLD المبدئي، انتقل إلى <strong>قسم المهندسين المختصين</strong>.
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
              sector="industrial"
              annualGenerationKwh={industrialAnalysis.base.annualGenerationKwh}
              selfConsumptionPct={industrialAnalysis.daytimeSelfPct}
              effectiveAnnualSavingsJod={industrialAnalysis.effectiveSolarSavingsJod}
              epcCapexJod={industrialAnalysis.epcCapexJod}
            />

            {viewMode === 'engineer' && (
              <>
                <EnterpriseTechnicalAuditCard
                  scf={industrialAnalysis.scf}
                  transformer={industrialAnalysis.transformer}
                  powerQuality={industrialAnalysis.powerQuality}
                  roofAndWind={industrialAnalysis.roofAndWind}
                  emrc={industrialAnalysis.emrc}
                />

                <EnterpriseSensitivityPanel
                  discountRatePct={discountRatePct}
                  onDiscountRateChange={(rate) =>
                    setDraft((prev) => ({ ...prev, discountRatePct: rate }))
                  }
                  sensitivity={industrialAnalysis.sensitivity}
                  monthlyProductionKwh={industrialAnalysis.monthlyProductionKwh}
                  waterfallData={industrialAnalysis.waterfallData}
                  dailyGenKwh={industrialAnalysis.dailyGenKwh}
                  peakHourOutputKw={industrialAnalysis.peakHourOutputKw}
                />

                <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-3 text-xs">
                  <h3 className="font-display text-base font-extrabold text-slate-900">
                    التوصيات الفنية وأنظمة الحماية والمراقبة الصناعية
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-slate-700">
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                      <div className="font-extrabold text-slate-900 mb-1">المراقبة والتحكم (SCADA)</div>
                      <p>مراقبة آنية للإنتاج، معامل القدرة، حالة القواطع، وتنبيهات الأعطال عبر Modbus / TCP.</p>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                      <div className="font-extrabold text-slate-900 mb-1">الحماية الكهربائية</div>
                      <p>مانعات صواعق Type 1+2 (SPD)، كشف القوس الكهربائي (AFCI)، وحماية التسرب الأرضي (Earth Fault).</p>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                      <div className="font-extrabold text-slate-900 mb-1">الألواح والعواكس</div>
                      <p>ألواح N-Type TOPCon (580–650W) وعواكس صناعية بثلاثة أطوار بتوافق THD &lt; 3% وIEC 61000-3-12.</p>
                    </div>
                  </div>
                </div>

                <EnterprisePrecisionAuditPanel
                  sector="industrial"
                  governorateId={draft.governorateId}
                  utilityId={govContext.utilityId}
                  systemSizeKwp={industrialAnalysis.base.systemSizeKwp}
                  inverterAcKw={industrialAnalysis.base.inverterCapacityKw}
                  capexJod={industrialAnalysis.epcCapexJod}
                  roofType={roofType}
                  tiltDeg={govContext.optimalTiltDeg}
                  isTier1Equipment={qualityTier !== 'economy'}
                  transformerOk={industrialAnalysis.transformer.status !== 'exceeded'}
                  powerFactorOk={!industrialAnalysis.powerQuality.hasPfPenaltyRisk}
                  hasMaintenanceInFinance={true}
                  industryType={industryType}
                />

                <EnterpriseRiskAndOmModule
                  sector="industrial"
                  governorateId={draft.governorateId}
                  utilityId={govContext.utilityId}
                  systemSizeKwp={industrialAnalysis.base.systemSizeKwp}
                  annualGenerationKwh={industrialAnalysis.base.annualGenerationKwh}
                  annualSavingsJod={industrialAnalysis.effectiveSolarSavingsJod}
                  scfPct={industrialAnalysis.daytimeSelfPct}
                />

                <EnterpriseEngineeringReferenceAccordion />
              </>
            )}

            <EnterpriseMarketCredibilityStrip sector="industrial" />

            <VisitorPieBreakdownChart
              annualSavingsJod={industrialAnalysis.effectiveSolarSavingsJod}
              annualRemainingGridBillJod={industrialAnalysis.remainingGridSpendJod}
              titleAr="توزيع الفاتورة الصناعية السنوية (توفير الشمس مقابل المتبقي للشبكة)"
            />

            {/* EPC / PPA / BOT / Green Bank Loan Comparison */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="space-y-1">
                <h3 className="font-display text-lg font-extrabold text-slate-900">
                  مقارنة نماذج التعاقد والتمويل الصناعي (EPC / PPA / BOT / قرض أخضر)
                </h3>
                <p className="text-xs text-slate-600">
                  اختر الهيكل التمويلي والتنفيذي الأنسب لرأس مال المصنع (تشمل التكلفة التقديرية الدراسات والربط وبنك المكثفات عند اللزوم)
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
                <div className="bg-amber-50/50 border border-amber-300 rounded-xl p-4 space-y-2">
                  <div className="font-display text-sm font-extrabold text-slate-950">1. عقد EPC (تملك)</div>
                  <div className="font-mono-num text-sm font-extrabold text-amber-900">
                    {formatJod(industrialAnalysis.epcCapexJod)} د.أ
                  </div>
                  <p className="text-slate-700 leading-relaxed">ملكية كاملة من اليوم الأول وعائد IRR نموذجياً 20–25%.</p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                  <div className="font-display text-sm font-extrabold text-slate-900">2. عقد PPA</div>
                  <div className="font-mono-num text-sm font-extrabold text-emerald-700">
                    0 د.أ · وفر ~{formatJod(industrialAnalysis.ppaDiscountAnnualJod)} د.أ/سنة
                  </div>
                  <p className="text-slate-600 leading-relaxed">70–90 فلس/ك.و.س لمدة 15–20 سنة دون تكلفة رأسمالية.</p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                  <div className="font-display text-sm font-extrabold text-slate-900">3. عقد BOT</div>
                  <div className="font-mono-num text-sm font-extrabold text-slate-900">
                    تحويل بعد {industrialAnalysis.botYearsToTransfer} سنة
                  </div>
                  <p className="text-slate-600 leading-relaxed">تشغيل وصيانة على المقاول ثم نقل الملكية للمصنع مجاناً.</p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                  <div className="font-display text-sm font-extrabold text-slate-900">4. قرض أخضر (CBJ)</div>
                  <div className="font-mono-num text-sm font-extrabold text-slate-900">
                    5–7% · 5–7 سنوات
                  </div>
                  <p className="text-slate-600 leading-relaxed">IRR بعد التمويل 12–18% مع تغطية القسط من وفر الفاتورة.</p>
                </div>
              </div>
            </div>

            {/* Civil Defense & Licensing */}
            <div className="bg-amber-50 border border-amber-300 rounded-2xl p-5 sm:p-6 space-y-3">
              <div className="flex items-center gap-2 text-amber-950">
                <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0" aria-hidden="true" />
                <h3 className="font-display text-base font-extrabold">
                  اشتراطات الدفاع المدني والترخيص الصناعي للطاقة الشمسية
                </h3>
              </div>
              <ul className="space-y-1.5 text-xs text-amber-950 list-disc pr-5 leading-relaxed">
                <li>
                  <strong>الدفاع المدني والصحة والسلامة المهنية:</strong> {industrialAnalysis.deepDive.civilDefenseOhsNoteAr}
                </li>
                <li>
                  <strong>اشتراطات الموقع:</strong> ممرات خدمة وحريق ≥ 1.2م، مفاتيح فصل طوارئ سريعة (Rapid Shutdown / Fireman Switch)، مانعات صواعق Type 1+2، وتأريض مستقل.
                </li>
                <li>
                  <strong>شركة التوزيع ({govContext.utilityId}):</strong> قاعدة المحول (80% × kVA × PF)، مطابقة PF ≥ 0.92 وIEEE 519 (THD &lt; 5%)، ومخطط SLD مختوم من مهندس نقابي.
                </li>
                {industrialAnalysis.wheelingActive && (
                  <li>
                    <strong>الترحيل (Wheeling):</strong> موافقة هيئة تنظيم قطاع الطاقة والمعادن (EMRC)، نفس السجل التجاري، وربط عدادات AMR.
                  </li>
                )}
              </ul>
            </div>

            {/* Services */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h3 className="font-display text-lg font-extrabold text-slate-900">
                الخطوة التالية للمشروع الصناعي
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-900 text-white rounded-xl p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-amber-400 font-extrabold text-sm">
                      <CalendarCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>طلب دراسة جدوى هندسية ومالية شاملة</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      مراجعة فواتير الذروة، المحول، جودة الطاقة، واشتراطات {govContext.utilityId} مع م. مؤمنة أحمد العليمات.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleScheduleEngineeringMeeting}
                    className="w-full px-4 py-2.5 text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-lg cursor-pointer"
                  >
                    طلب الدراسة وجدولة اجتماع الآن
                  </button>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm">
                      <FileSpreadsheet className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                      <span>كراسة المواصفات الفنية والمالية (RFP)</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      ملخص مناقصة لمقارنة عروض شركات الطاقة الشمسية المصنفة فئة أولى.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setShowRfpModal(true)}
                      className="flex-1 px-3.5 py-2 text-xs font-extrabold text-slate-900 bg-white border border-slate-300 hover:border-slate-900 rounded-lg cursor-pointer"
                    >
                      طباعة ملخص RFP (PDF)
                    </button>
                    <button
                      type="button"
                      onClick={onOpenQuotePage}
                      className="px-3.5 py-2 text-xs font-bold text-amber-800 hover:underline cursor-pointer"
                    >
                      طلب 3 عروض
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
                  <span>فتح التصميم في لوحة المهندسين (Pro / Voltage Drop / BOQ)</span>
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  حساب مشروع صناعي آخر
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Comprehensive 10-Section Industrial Decision Report PDF Modal */}
      <IndustrialDecisionReportModal
        isOpen={showExecutiveSummary}
        onClose={() => setShowExecutiveSummary(false)}
        facilityNameAr={draft.facilityName?.trim() ?? ''}
        industryLabelAr={industryDisplayLabel}
        governorateNameAr={govContext.governorate.nameAr}
        zoneAr={draft.industrialZoneAr}
        utilityId={govContext.utilityId}
        systemSizeKwp={industrialAnalysis.base.systemSizeKwp}
        inverterAcKw={industrialAnalysis.base.inverterCapacityKw}
        panelCount={industrialAnalysis.base.panelCount}
        annualGenKwh={industrialAnalysis.base.annualGenerationKwh}
        epcCapexJod={industrialAnalysis.epcCapexJod}
        effectiveAnnualSavingsJod={industrialAnalysis.effectiveSolarSavingsJod}
        shavedPeakKw={industrialAnalysis.shavedPeakKw}
        annualDemandSavingJod={industrialAnalysis.annualDemandChargeSavingJod}
        shiftLabelAr={shiftMeta.labelAr}
        roofLabelAr={roofMeta.labelAr}
        scf={industrialAnalysis.scf}
        transformer={industrialAnalysis.transformer}
        powerQuality={industrialAnalysis.powerQuality}
        roofAndWind={industrialAnalysis.roofAndWind}
        emrc={industrialAnalysis.emrc}
        deepDive={industrialAnalysis.deepDive}
        sensitivity={industrialAnalysis.sensitivity}
        onRequestFeasibilityStudy={handleScheduleEngineeringMeeting}
      />

      {/* Industrial RFP Brief Printable Modal */}
      {showRfpModal && (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="ملخص العرض الفني والمالي RFP"
        >
          <div className="bg-white rounded-2xl w-full max-w-2xl overflow-hidden border border-slate-200">
            <div className="no-print px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-extrabold text-slate-900">
                كراسة المواصفات المبدئية للمشروع الصناعي (RFP)
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-lg cursor-pointer"
                >
                  <Printer className="w-4 h-4" aria-hidden="true" />
                  <span>طباعة / حفظ PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowRfpModal(false)}
                  aria-label="إغلاق"
                  className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-3 text-xs sm:text-sm">
              <div className="border-b border-slate-200 pb-3 flex justify-between items-center">
                <div>
                  <div className="font-display text-base font-extrabold text-slate-900">
                    طلب عرض فني ومالي — شمسنا الأردن
                  </div>
                  <div className="text-xs text-slate-600">
                    {govContext.governorate.nameAr} · {draft.industrialZoneAr} · {govContext.utilityId}
                  </div>
                </div>
                <div className="font-mono-num font-extrabold text-amber-800">
                  {formatNumber(industrialAnalysis.base.systemSizeKwp, 1)} kWp
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="text-slate-500 text-xs">القدرة والذروة والمحولات</div>
                  <div className="font-mono-num font-extrabold text-slate-900 mt-0.5 text-xs">
                    ذروة: {draft.peakDemandKw} kW · استهلاك: {formatNumber(draft.monthlyKwh, 0)} kWh/شهر · محولات: {transformerCount}×{transformerKva} kVA
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="text-slate-500 text-xs">التنفيذ وجودة الطاقة</div>
                  <div className="font-bold text-slate-900 mt-0.5 text-xs">
                    {roofMeta.shortLabelAr} · PF: {powerFactor.toFixed(2)} · {industrialAnalysis.wheelingActive ? 'ترحيل Wheeling' : 'ربط موقعي'}
                  </div>
                </div>
              </div>

              <div className="text-[11px] text-slate-600 leading-relaxed pt-2 border-t border-slate-200 space-y-1.5">
                <p>
                  يشترط إرفاق مخططات SLD، جدول هبوط الجهد (IEC 60364)، دراسة التوافقية (IEEE 519 / IEC 61000-3-12)، وضمان الألواح الخطي لـ 25 عاماً مع الامتثال الكامل لاشتراطات الدفاع المدني.
                </p>
                <p className="font-semibold text-slate-700">
                  هذا التقرير هو دراسة جدوى أولية (Pre-Feasibility Study) ولا يغني عن: (1) الكشف الميداني من مهندس نقابي، (2) دراسة Load Flow فوق 500 kW، (3) دراسة Short Circuit فوق 500 kW، (4) الفحص الإنشائي للسطح/الموقع، (5) موافقة شركة التوزيع المختصة. لا يعتبر عرضاً مالياً ملزماً، وقد تختلف التكلفة النهائية بنسبة ±15% حسب ظروف الموقع الفعلية.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      <EditableAssumptionsModal
        isOpen={showAssumptionsModal}
        governorateNameAr={govContext.governorate.nameAr}
        initialPsh={govContext.psh}
        initialShadingLossPct={shadingLevel === 'heavy' ? 10 : shadingLevel === 'partial' ? 5 : 2}
        systemSizeKwp={industrialAnalysis.base.systemSizeKwp}
        onClose={() => setShowAssumptionsModal(false)}
      />
    </section>
  );
};

export default IndustrialGuidedFlow;
