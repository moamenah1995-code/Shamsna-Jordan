import React, { useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BatteryCharging,
  Building2,
  Compass,
  FileText,
  Leaf,
  TrendingUp,
} from 'lucide-react';
import { JORDAN_GOVERNORATES } from '../../data/jordanSolarData';
import { usePrices } from '../../lib/hooks/usePrices';
import {
  CalculatorInput,
  calculateSolarFeasibility,
  formatJod,
  formatNumber,
} from '../../utils/calculatorEngine';
import {
  COMMERCIAL_ACTIVITIES,
  COMMERCIAL_TARIFF_TIERS,
  DEFAULT_COMMERCIAL_DRAFT,
  clearVisitorDraft,
  loadAllVisitorDrafts,
  resolveGovernorateSolarContext,
  saveVisitorDraft,
  type CommercialActivityId,
  type CommercialFlowDraft,
  type CommercialTariffTierId,
} from '../../utils/visitorFlowStorage';
import {
  BillOcrUploadBox,
  GuidedFlowHeaderProgress,
  VisitorPieBreakdownChart,
} from './GuidedFlowPrimitives';

interface CommercialGuidedFlowProps {
  onBackToPortal: () => void;
  onSyncMainInput: (patch: Partial<CalculatorInput>) => void;
  onOpenQuotePage: () => void;
  onOpenReportPage: () => void;
  onOpenBatteryPage: () => void;
  onOpenEngineerWithSpecs: () => void;
}

const STEP_LABELS = [
  'بيانات المنشأة التجارية',
  'ملف الاستهلاك والتبريد النهاري',
  'الجدوى والتمويل والبصمة الكربونية',
];

export const CommercialGuidedFlow: React.FC<CommercialGuidedFlowProps> = ({
  onBackToPortal,
  onSyncMainInput,
  onOpenQuotePage,
  onOpenReportPage,
  onOpenBatteryPage,
  onOpenEngineerWithSpecs,
}) => {
  const { versionTick: priceVersionTick } = usePrices();
  const [draft, setDraft] = React.useState<CommercialFlowDraft>(() => {
    const saved = loadAllVisitorDrafts().commercial;
    return saved ? { ...DEFAULT_COMMERCIAL_DRAFT, ...saved } : DEFAULT_COMMERCIAL_DRAFT;
  });

  useEffect(() => {
    saveVisitorDraft('commercial', draft);
  }, [draft]);

  const activityMeta = useMemo(
    () =>
      COMMERCIAL_ACTIVITIES.find((a) => a.id === draft.activityType) ??
      COMMERCIAL_ACTIVITIES[0],
    [draft.activityType]
  );

  const govContext = useMemo(
    () => resolveGovernorateSolarContext(draft.governorateId),
    [draft.governorateId]
  );

  const effectiveSelfConsumptionPct = useMemo(() => {
    const base = activityMeta.defaultDaytimePct;
    return draft.hasCentralDaytimeCooling ? Math.min(88, base + 14) : Math.max(35, base - 8);
  }, [activityMeta.defaultDaytimePct, draft.hasCentralDaytimeCooling]);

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
      contractualPhase: '3_phase',
      availableRoofAreaM2: draft.availableRoofAreaM2,
      tiltDeg: govContext.optimalTiltDeg,
      azimuthDeg: 180,
    });
  }, [draft, effectiveSelfConsumptionPct, govContext.optimalTiltDeg, priceVersionTick]);

  useEffect(() => {
    onSyncMainInput({
      inputMode: draft.inputMode,
      monthlyBillJod: draft.monthlyBillJod,
      monthlyKwh: feasibilityResult.monthlyKwh,
      governorateId: draft.governorateId,
      municipalityAr: draft.commercialZoneAr,
      sector: 'commercial',
      contractualPhase: '3_phase',
      availableRoofAreaM2: draft.availableRoofAreaM2,
      selfConsumptionRatioPct: effectiveSelfConsumptionPct,
      tiltDeg: govContext.optimalTiltDeg,
    });
  }, [
    draft,
    effectiveSelfConsumptionPct,
    feasibilityResult.monthlyKwh,
    govContext.optimalTiltDeg,
    onSyncMainInput,
  ]);

  const maxRoofCapacityKwp = Number((Math.max(20, draft.availableRoofAreaM2) / 6.2).toFixed(1));
  const annualPreSolarBillJod = Math.round(feasibilityResult.monthlyBillJod * 12);
  const annualRemainingGridBillJod = Math.max(
    0,
    Math.round(annualPreSolarBillJod - feasibilityResult.annualSavingsJod)
  );

  // Roof Leasing / OPEX Zero-Capex illustration
  const annualCo2Tons = Number(feasibilityResult.co2SavedTonsPerYear.toFixed(1));
  const roofLeaseAnnualIncomeJod = Math.round(feasibilityResult.annualSavingsJod * 0.22);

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

  const handleHybridConsultation = () => {
    const msg =
      `مرحباً م. مؤمنة، أطلب استشارة لتصميم نظام هجين (Hybrid) للأحمال الحيوية لمنشأة تجارية:\n` +
      `• النشاط: ${activityMeta.labelAr}\n` +
      `• الموقع: ${govContext.governorate.nameAr} - ${draft.commercialZoneAr}\n` +
      `• السعة التقديرية: ${formatNumber(feasibilityResult.systemSizeKwp, 1)} kWp | مساحة السطح: ${draft.availableRoofAreaM2} م²`;
    const link = document.createElement('a');
    link.href = `https://wa.me/962770795947?text=${encodeURIComponent(msg)}`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.click();
  };

  return (
    <section dir="rtl" className="py-8 sm:py-12 bg-slate-50 min-h-[75vh]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <GuidedFlowHeaderProgress
          sectorTitleAr="قطاع المنشآت التجارية"
          currentStep={draft.step}
          totalSteps={3}
          stepLabels={STEP_LABELS}
          onBackToPortal={onBackToPortal}
          onResetDraft={handleReset}
        />

        {/* Step 1: Facility Details */}
        {draft.step === 1 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-extrabold text-slate-900">
                بيانات المنشأة التجارية
              </h2>
              <p className="text-sm text-slate-600">
                حدد طبيعة النشاط، الموقع، ومساحة السطح المتاحة لتقدير السعة القصوى الممكن تركيبها.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-extrabold text-slate-900">نوع النشاط التجاري</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {COMMERCIAL_ACTIVITIES.map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({
                        ...prev,
                        activityType: act.id as CommercialActivityId,
                      }))
                    }
                    className={`text-right p-3.5 rounded-xl border transition-colors cursor-pointer ${
                      draft.activityType === act.id
                        ? 'bg-amber-50/70 border-2 border-amber-500 text-slate-950 font-extrabold'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400 font-semibold'
                    }`}
                  >
                    <div className="text-xs sm:text-sm">{act.labelAr}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800">المحافظة</span>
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
                <span className="text-xs font-bold text-slate-800">المنطقة التجارية / الصناعية</span>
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

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
              <span>
                القدرة القصوى التي يستوعبها السطح ({draft.availableRoofAreaM2} م²):{' '}
                <strong className="font-mono-num text-slate-950">~{maxRoofCapacityKwp} kWp</strong>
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
                <span>التالي: الاستهلاك والتبريد</span>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Consumption Profile, Daytime Central Cooling & Tariff */}
        {draft.step === 2 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-extrabold text-slate-900">
                ملف الاستهلاك والتعرفة التجارية
              </h2>
              <p className="text-sm text-slate-600">
                الأحمال النهارية مثل التبريد المركزي ترفع قيمة الاستهلاك الذاتي وتقلص فترة الاسترداد بشكل واضح.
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
                <span className="text-xs font-bold text-slate-800">فئة التعرفة التجارية الحالية</span>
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

            <div className="space-y-2.5">
              <div className="text-xs font-extrabold text-slate-900">
                هل يوجد أحمال تبريد مركزية (Chillers / HVAC) تعمل نهاراً؟
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, hasCentralDaytimeCooling: true }))
                  }
                  className={`text-right p-4 rounded-xl border transition-colors cursor-pointer ${
                    draft.hasCentralDaytimeCooling
                      ? 'bg-emerald-50/70 border-2 border-emerald-500 text-slate-950'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <div className="text-sm font-extrabold">نعم — تبريد وتكييف نهاري مستمر</div>
                  <div className="text-xs text-emerald-800 mt-1">
                    يرفع الاستهلاك الذاتي إلى {Math.min(88, activityMeta.defaultDaytimePct + 14)}% ويعظم العائد
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, hasCentralDaytimeCooling: false }))
                  }
                  className={`text-right p-4 rounded-xl border transition-colors cursor-pointer ${
                    !draft.hasCentralDaytimeCooling
                      ? 'bg-amber-50/70 border-2 border-amber-500 text-slate-950'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <div className="text-sm font-extrabold">لا — أحمال اعتيادية متفرقة</div>
                  <div className="text-xs text-slate-600 mt-1">
                    تقدير قياسي للاستهلاك الذاتي النهاري (~{Math.max(35, activityMeta.defaultDaytimePct - 8)}%)
                  </div>
                </button>
              </div>
            </div>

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
                <span>تحليل الجدوى التجارية</span>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Commercial Results, ROI/NPV, Roof Leasing & Carbon Footprint */}
        {draft.step === 3 && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-amber-800">
                    {activityMeta.labelAr} · {govContext.governorate.nameAr} ({draft.commercialZoneAr}) · استهلاك ذاتي {effectiveSelfConsumptionPct}%
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                    ملخص الجدوى الاستثمارية للمنشأة
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="text-xs font-bold text-slate-600 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
                >
                  تعديل المدخلات
                </button>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="bg-amber-50/70 border border-amber-300 rounded-xl p-4">
                  <div className="text-xs text-slate-600">السعة التجارية المقترحة</div>
                  <div dir="ltr" className="font-mono-num text-xl font-extrabold text-slate-950 mt-1 tabular-nums">
                    {formatNumber(feasibilityResult.systemSizeKwp, 1)} kWp
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    تكلفة تقديرية: {formatJod(feasibilityResult.estimatedCostAvgJod)} د.أ
                  </div>
                </div>

                <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4">
                  <div className="text-xs text-slate-600">العائد على الاستثمار (ROI)</div>
                  <div className="font-mono-num text-xl font-extrabold text-emerald-800 mt-1 tabular-nums">
                    {formatNumber(feasibilityResult.annualRoiPct, 1)}% سنوياً
                  </div>
                  <div className="text-[11px] text-emerald-700 mt-0.5">
                    عائد داخلي IRR: {formatNumber(feasibilityResult.irrPercent ?? 0, 1)}%
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-600">صافي القيمة الحالية (NPV)</div>
                  <div className="font-mono-num text-xl font-extrabold text-slate-900 mt-1 tabular-nums">
                    {formatJod(feasibilityResult.npv25YearsJod ?? 0)} د.أ
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    خلال 25 سنة تشغيلية
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-600">تخفيض البصمة الكربونية</div>
                  <div className="font-mono-num text-xl font-extrabold text-emerald-700 mt-1 tabular-nums">
                    {annualCo2Tons} طن CO₂/سنة
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    يعادل ~{feasibilityResult.treesEquivalent} شجرة سنوياً
                  </div>
                </div>
              </div>

              {feasibilityResult.roofFitsSystem === false && (
                <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 text-xs text-amber-950">
                  ملاحظة المساحة: المساحة المتاحة ({draft.availableRoofAreaM2} م²) تستوعب نحو{' '}
                  {maxRoofCapacityKwp} kWp على أسطح قياسية؛ يمكن استخدام مظلات مواقف السيارات أو ألواح عالية الكفاءة لتغطية كامل الحمل.
                </div>
              )}
            </div>

            <VisitorPieBreakdownChart
              annualSavingsJod={feasibilityResult.annualSavingsJod}
              annualRemainingGridBillJod={annualRemainingGridBillJod}
            />

            {/* Financing & Roof Leasing Comparison + Carbon Impact */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-amber-800">
                  <TrendingUp className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <h3 className="font-display text-base font-extrabold text-slate-900">
                    خيارات التمويل وتأجير الأسطح (Zero Capex)
                  </h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  في حال رغبت المنشأة بعدم تجميد رأس المال ({formatJod(feasibilityResult.estimatedCostAvgJod)} د.أ)، تتاح بدائل تمويلية تجارية:
                </p>
                <div className="space-y-2 text-xs">
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex justify-between gap-2">
                    <span className="font-bold text-slate-900">تأجير السطح لمستثمر طاقة</span>
                    <span className="font-mono-num font-extrabold text-emerald-700">
                      توفير/عائد ~{formatJod(roofLeaseAnnualIncomeJod)} د.أ/سنة
                    </span>
                  </div>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex justify-between gap-2">
                    <span className="font-bold text-slate-900">تمويل أخضر بنكي (3–5 سنوات)</span>
                    <span className="font-semibold text-slate-700">
                      التوفير السنوي ({formatJod(feasibilityResult.annualSavingsJod)} د.أ) يغطي القسط
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-emerald-700">
                  <Leaf className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <h3 className="font-display text-base font-extrabold text-slate-900">
                    الاستدامة وتقليل الانبعاثات الكربونية
                  </h3>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  مؤشر معتمد للفنادق والمستشفيات والعلامات التجارية لإبراز الالتزام البيئي وخفض تكاليف الطاقة التنافسية:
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

            {/* Available Commercial Services */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h3 className="font-display text-lg font-extrabold text-slate-900">
                الخدمات المتاحة للمنشأة التجارية
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-amber-50/50 border border-amber-300 rounded-xl p-4 flex flex-col justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-amber-900 font-extrabold text-sm">
                      <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>طلب دراسة جدوى تفصيلية (A4 PDF)</span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      استعراض التدفقات النقدية لـ 25 سنة وتحميل التقرير الرسمي أو طلب عروض أسعار متخصصة.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={onOpenReportPage}
                      className="flex-1 px-3.5 py-2 text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-lg cursor-pointer"
                    >
                      عرض دراسة الجدوى PDF
                    </button>
                    <button
                      type="button"
                      onClick={onOpenQuotePage}
                      className="px-3.5 py-2 text-xs font-bold text-slate-900 bg-white border border-slate-300 rounded-lg cursor-pointer"
                    >
                      طلب 3 عروض
                    </button>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm">
                      <BatteryCharging className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                      <span>استشارة النظام الهجين للأحمال الحيوية</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      ضمان استمرارية العيادات أو السيرفرات أو التبريد الحساس عند انقطاع شبكة الكهرباء.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleHybridConsultation}
                      className="flex-1 px-3.5 py-2 text-xs font-extrabold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
                    >
                      استشارة هجين مع م. مؤمنة
                    </button>
                    <button
                      type="button"
                      onClick={onOpenBatteryPage}
                      className="px-3.5 py-2 text-xs font-bold text-amber-800 hover:underline cursor-pointer"
                    >
                      حاسبة البطاريات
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
                  <span>نقل البيانات إلى لوحة تحكم المهندسين</span>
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
    </section>
  );
};

export default CommercialGuidedFlow;
