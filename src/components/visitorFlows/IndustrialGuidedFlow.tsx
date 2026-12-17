import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  Compass,
  FileSpreadsheet,
  Printer,
  ShieldAlert,
  X,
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
  DEFAULT_INDUSTRIAL_DRAFT,
  clearVisitorDraft,
  loadAllVisitorDrafts,
  resolveGovernorateSolarContext,
  saveVisitorDraft,
  type IndustrialFlowDraft,
  type IndustrialShiftCurveId,
  type IndustrialSpaceTypeId,
} from '../../utils/visitorFlowStorage';
import { GuidedFlowHeaderProgress, VisitorPieBreakdownChart } from './GuidedFlowPrimitives';

interface IndustrialGuidedFlowProps {
  onBackToPortal: () => void;
  onSyncMainInput: (patch: Partial<CalculatorInput>) => void;
  onOpenQuotePage: () => void;
  onOpenEngineerWithSpecs: () => void;
}

const STEP_LABELS = [
  'بيانات المصنع وخيار الترحيل',
  'ملف الحمل والذروة والديزل',
  'تعرفة الطلب وعقود EPC / PPA / BOT',
];

export const IndustrialGuidedFlow: React.FC<IndustrialGuidedFlowProps> = ({
  onBackToPortal,
  onSyncMainInput,
  onOpenQuotePage,
  onOpenEngineerWithSpecs,
}) => {
  const { versionTick: priceVersionTick } = usePrices();
  const [draft, setDraft] = useState<IndustrialFlowDraft>(() => {
    const saved = loadAllVisitorDrafts().industrial;
    return saved ? { ...DEFAULT_INDUSTRIAL_DRAFT, ...saved } : DEFAULT_INDUSTRIAL_DRAFT;
  });
  const [showRfpModal, setShowRfpModal] = useState(false);

  useEffect(() => {
    saveVisitorDraft('industrial', draft);
  }, [draft]);

  const govContext = useMemo(
    () => resolveGovernorateSolarContext(draft.governorateId),
    [draft.governorateId]
  );

  const industrialAnalysis = useMemo(() => {
    const daytimeSelfPct = draft.shiftCurve === 'daytime_only' ? 78 : 52;
    const base = calculateSolarFeasibility({
      inputMode: 'kwh',
      monthlyBillJod: 0,
      monthlyKwh: draft.monthlyKwh,
      governorateId: draft.governorateId,
      municipalityAr: draft.industrialZoneAr,
      sector: 'industrial',
      mountingType: draft.spaceType === 'parking_canopy' ? 'elevated' : 'rooftop',
      panelWattage: 610,
      billingScheme: 'net_billing',
      loadProfileId: 'commercial_workshop',
      selfConsumptionRatioPct: daytimeSelfPct,
      coverageTargetPct: 100,
      systemArchitecture: 'on_grid',
      contractualPhase: '3_phase',
      tiltDeg: govContext.optimalTiltDeg,
      azimuthDeg: 180,
    });

    // Peak Demand shaving analysis (~35-55% daytime overlap depending on shift & wheeling)
    const peakShavingEfficiency =
      draft.hasWheeling ? 0.25 : draft.shiftCurve === 'daytime_only' ? 0.55 : 0.38;
    const shavedPeakKw = Math.min(
      draft.peakDemandKw,
      Math.round(base.inverterCapacityKw * peakShavingEfficiency)
    );
    const annualDemandChargeSavingJod = Math.round(
      shavedPeakKw * draft.demandChargeJodPerKwMonth * 12
    );

    // Wheeling network fee deduction (~6.5% transit loss/fee if off-site wheeling enabled)
    const wheelingLossFactor = draft.hasWheeling ? 0.935 : 1;
    const effectiveSolarSavingsJod = Math.round(
      base.annualSavingsJod * wheelingLossFactor + annualDemandChargeSavingJod
    );

    // Diesel backup comparison (~0.24 JOD/kWh fuel + maintenance vs Solar PV ~0.032 JOD/kWh)
    const dieselMonthlyKwhEstimate = draft.hasBackupDiesel
      ? Math.round(draft.peakDemandKw * 0.65 * draft.dieselHoursPerMonth)
      : 0;
    const annualDieselCostBaselineJod = Math.round(dieselMonthlyKwhEstimate * 12 * 0.24);

    // Approximate grid bill baseline including demand charges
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

    // Contract options comparison
    const epcCapexJod = base.estimatedCostAvgJod;
    const ppaDiscountAnnualJod = Math.round(effectiveSolarSavingsJod * 0.32); // ~32% discount without CAPEX
    const botYearsToTransfer = 12;

    return {
      base,
      shavedPeakKw,
      annualDemandChargeSavingJod,
      effectiveSolarSavingsJod,
      annualDieselCostBaselineJod,
      remainingGridSpendJod,
      epcCapexJod,
      ppaDiscountAnnualJod,
      botYearsToTransfer,
    };
  }, [draft, govContext.optimalTiltDeg, priceVersionTick]);

  useEffect(() => {
    onSyncMainInput({
      inputMode: 'kwh',
      monthlyKwh: draft.monthlyKwh,
      governorateId: draft.governorateId,
      municipalityAr: draft.industrialZoneAr,
      sector: 'industrial',
      mountingType: draft.spaceType === 'parking_canopy' ? 'elevated' : 'rooftop',
      contractualPhase: '3_phase',
      selfConsumptionRatioPct: draft.shiftCurve === 'daytime_only' ? 78 : 52,
      tiltDeg: govContext.optimalTiltDeg,
    });
  }, [draft, govContext.optimalTiltDeg, onSyncMainInput]);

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
      `مرحباً م. مؤمنة، نرغب بجدولة اجتماع هندسي متخصص لمشروع صناعي:\n` +
      `• الموقع: ${govContext.governorate.nameAr} - ${draft.industrialZoneAr}\n` +
      `• السعة المقدرة: ${formatNumber(industrialAnalysis.base.systemSizeKwp, 1)} kWp\n` +
      `• حمل الذروة: ${draft.peakDemandKw} kW | الترحيل Wheeling: ${draft.hasWheeling ? 'نعم' : 'لا'}\n` +
      `• المولدات الاحتياطية: ${draft.hasBackupDiesel ? 'نعم' : 'لا'}`;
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
          sectorTitleAr="قطاع المنشآت الصناعية"
          currentStep={draft.step}
          totalSteps={3}
          stepLabels={STEP_LABELS}
          onBackToPortal={onBackToPortal}
          onResetDraft={handleReset}
        />

        {/* Step 1: Factory Location, Space Type & Wheeling */}
        {draft.step === 1 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-extrabold text-slate-900">
                بيانات المصنع أو المشروع الصناعي
              </h2>
              <p className="text-sm text-slate-600">
                حدد المنطقة الصناعية ونوع المساحة المتاحة وإمكانية الترحيل عبر الشبكة (Wheeling).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                <span className="text-xs font-bold text-slate-800">المنطقة الصناعية / اللوجستية</span>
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
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-extrabold text-slate-900">نوع المساحة المتاحة للتركيب</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    {
                      id: 'factory_roof',
                      label: 'أسطح مصانع وهناجر',
                      note: 'خرسانة أو ألواح ساندوتش بانل بمسافات تثبيت مخصصة',
                    },
                    {
                      id: 'parking_canopy',
                      label: 'مظلات مواقف وشحن',
                      note: 'استغلال ساحات التحميل ومواقف الموظفين والشاحنات',
                    },
                    {
                      id: 'open_land',
                      label: 'أرض فضاء (Ground-Mount)',
                      note: 'تركيب أرضي بأعلى زاوية كفاءة وسهولة صيانة',
                    },
                  ] as Array<{ id: IndustrialSpaceTypeId; label: string; note: string }>
                ).map((sp) => (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, spaceType: sp.id }))}
                    className={`text-right p-4 rounded-xl border transition-colors cursor-pointer ${
                      draft.spaceType === sp.id
                        ? 'bg-amber-50/70 border-2 border-amber-500 text-slate-950'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    <div className="text-sm font-extrabold">{sp.label}</div>
                    <div className="text-xs text-slate-600 mt-1 leading-relaxed">{sp.note}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Wheeling Conditional Toggle */}
            <div className="space-y-2.5">
              <div className="text-xs font-extrabold text-slate-900">
                هل يوجد خيار "الترحيل" (Wheeling)؟ (موقع الألواح يختلف عن موقع العداد)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, hasWheeling: false }))}
                  className={`text-right p-4 rounded-xl border transition-colors cursor-pointer ${
                    !draft.hasWheeling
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
                  onClick={() => setDraft((prev) => ({ ...prev, hasWheeling: true }))}
                  className={`text-right p-4 rounded-xl border transition-colors cursor-pointer ${
                    draft.hasWheeling
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <div className="text-sm font-extrabold">نعم — مشروع ترحيل (Wheeling)</div>
                  <div
                    className={`text-xs mt-1 ${
                      draft.hasWheeling ? 'text-amber-300' : 'text-slate-600'
                    }`}
                  >
                    تخصيص موقع شمسي مستقل ونقل الطاقة لعداد المصنع وفق تعليمات EMRC
                  </div>
                </button>
              </div>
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

        {/* Step 2: Advanced Industrial Load Profile (Peak Demand + Demand Charge + Shifts + Diesel) */}
        {draft.step === 2 && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-extrabold text-slate-900">
                ملف الحمل المتقدم وتعرفة الطلب
              </h2>
              <p className="text-sm text-slate-600">
                تظهر هنا حقول تعرفة الطلب (Demand Charge) ومنحنى الورديات ومولدات الديزل تلقائياً لقطاع الصناعة.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-slate-800">
                  استهلاك الذروة (Peak Demand kW)
                </span>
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
                <span className="text-xs font-bold text-slate-800">
                  تعرفة الطلب (Demand Charge د.أ/kW/شهر)
                </span>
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
                <span className="text-xs font-bold text-slate-800">
                  إجمالي الاستهلاك الشهري (kWh)
                </span>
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

            <div className="space-y-2.5">
              <div className="text-xs font-extrabold text-slate-900">
                منحنى الحمل التشغيلي للمصنع
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(
                  [
                    {
                      id: 'daytime_only',
                      title: 'تشغيل نهاري فقط (وردية واحدة)',
                      desc: 'توافق مثالي ~78% مع سطوع الشمس — أعلى خفض مباشر لفاتورة الطاقة والذروة',
                    },
                    {
                      id: 'shifts_24h',
                      title: 'ورديات مستمرة (24 ساعة)',
                      desc: 'استهلاك مستمر ليلاً ونهاراً — يغطي حمل النهار بالكامل ويصدّر الفائض المسموح',
                    },
                  ] as Array<{ id: IndustrialShiftCurveId; title: string; desc: string }>
                ).map((curve) => (
                  <button
                    key={curve.id}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, shiftCurve: curve.id }))}
                    className={`text-right p-4 rounded-xl border transition-colors cursor-pointer ${
                      draft.shiftCurve === curve.id
                        ? 'bg-amber-50/70 border-2 border-amber-500 text-slate-950'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <div className="text-sm font-extrabold">{curve.title}</div>
                    <div className="text-xs text-slate-600 mt-1">{curve.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-extrabold text-slate-900">
                هل توجد مولدات ديزل احتياطية حالياً؟ (لمقارنة تكلفة الوقود والتشغيل)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, hasBackupDiesel: true }))}
                  className={`text-right p-4 rounded-xl border transition-colors cursor-pointer ${
                    draft.hasBackupDiesel
                      ? 'bg-amber-50/70 border-2 border-amber-500 text-slate-950'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <div className="text-sm font-extrabold">نعم — توجد مولدات ديزل</div>
                  <div className="text-xs text-slate-600 mt-1">
                    تكلفة الديزل (~240 فلس/kWh) أعلى بـ 7 أضعاف من الطاقة الشمسية (~32 فلس/kWh)
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, hasBackupDiesel: false }))}
                  className={`text-right p-4 rounded-xl border transition-colors cursor-pointer ${
                    !draft.hasBackupDiesel
                      ? 'bg-amber-50/70 border-2 border-amber-500 text-slate-950'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <div className="text-sm font-extrabold">لا — اعتماد كامل على الشبكة</div>
                  <div className="text-xs text-slate-600 mt-1">
                    تقييم مباشر للتوفير من شبكة {govContext.utilityId}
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
                <span>تحليل المشروع الصناعي</span>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Industrial Demand Charge Impact, EPC/PPA/BOT & Civil Defense Alerts */}
        {draft.step === 3 && (
          <div className="space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-amber-800">
                    {govContext.governorate.nameAr} · {draft.industrialZoneAr} ·{' '}
                    {draft.hasWheeling ? 'نظام ترحيل Wheeling' : 'توليد موقعي مباشر'}
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                    التحليل الهندسي والمالي للمنشأة الصناعية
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
                  <div className="text-xs text-slate-600">القدرة الصناعية المقترحة</div>
                  <div dir="ltr" className="font-mono-num text-xl font-extrabold text-slate-950 mt-1 tabular-nums">
                    {formatNumber(industrialAnalysis.base.systemSizeKwp, 1)} kWp
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    {industrialAnalysis.base.panelCount} لوح 610W · العائد {industrialAnalysis.base.annualRoiPct}%
                  </div>
                </div>

                <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4">
                  <div className="text-xs text-slate-600">الوفورات السنوية الإجمالية</div>
                  <div className="font-mono-num text-xl font-extrabold text-emerald-800 mt-1 tabular-nums">
                    {formatJod(industrialAnalysis.effectiveSolarSavingsJod)} د.أ/سنة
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
                    وفر سنوي ~{formatJod(industrialAnalysis.annualDemandChargeSavingJod)} د.أ
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <div className="text-xs text-slate-600">مقارنة الديزل والربط</div>
                  <div className="font-mono-num text-xl font-extrabold text-slate-900 mt-1 tabular-nums">
                    {draft.hasBackupDiesel
                      ? `${formatJod(industrialAnalysis.annualDieselCostBaselineJod)} د.أ`
                      : `${formatNumber(industrialAnalysis.base.lcoeFilsPerKwh, 0)} فلس/kWh`}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {draft.hasBackupDiesel
                      ? 'تكلفة ديزل سنوية قابلة للإزاحة'
                      : 'تكلفة الإنتاج الشمسي (LCOE)'}
                  </div>
                </div>
              </div>
            </div>

            <VisitorPieBreakdownChart
              annualSavingsJod={industrialAnalysis.effectiveSolarSavingsJod}
              annualRemainingGridBillJod={industrialAnalysis.remainingGridSpendJod}
              titleAr="توزيع الفاتورة الصناعية السنوية (توفير الشمس مقابل المتبقي للشبكة)"
            />

            {/* EPC vs PPA vs BOT Contract Models Comparison */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="space-y-1">
                <h3 className="font-display text-lg font-extrabold text-slate-900">
                  مقارنة نماذج التعاقد الصناعي (EPC / PPA / BOT)
                </h3>
                <p className="text-xs text-slate-600">
                  اختر الهيكل التمويلي والتنفيذي الأنسب لميزانية المصنع
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="bg-amber-50/50 border border-amber-300 rounded-xl p-4 space-y-2">
                  <div className="font-display text-sm font-extrabold text-slate-950">
                    1. عقد EPC شامل (تسليم مفتاح)
                  </div>
                  <div className="font-mono-num text-base font-extrabold text-amber-900">
                    {formatJod(industrialAnalysis.epcCapexJod)} د.أ استثمار مباشر
                  </div>
                  <p className="text-slate-700 leading-relaxed">
                    ملكية كاملة من اليوم الأول وأعلى توفير صافي خلال 25 سنة مع استرداد خلال{' '}
                    {industrialAnalysis.base.paybackYears ?? '3–4'} سنوات.
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                  <div className="font-display text-sm font-extrabold text-slate-900">
                    2. عقد شراء طاقة (PPA)
                  </div>
                  <div className="font-mono-num text-base font-extrabold text-emerald-700">
                    0 د.أ رأس مال · وفر ~{formatJod(industrialAnalysis.ppaDiscountAnnualJod)} د.أ/سنة
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    يموّل المستثمر المحطة ويدفع المصنع ثمن الكيلوواط المولّد بسعر مخفّض أقل بنسبة 25–35% عن الشبكة.
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                  <div className="font-display text-sm font-extrabold text-slate-900">
                    3. بناء-تشغيل-تحويل (BOT)
                  </div>
                  <div className="font-mono-num text-base font-extrabold text-slate-900">
                    نقل الملكية بعد {industrialAnalysis.botYearsToTransfer} سنة
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    تشغيل وصيانة كاملة على المقاول طوال فترة الامتياز ثم تؤول ملكية المحطة للمصنع مجاناً لباقي عمرها التشغيلي.
                  </p>
                </div>
              </div>
            </div>

            {/* Civil Defense & Industrial Licensing Alerts */}
            <div className="bg-amber-50 border border-amber-300 rounded-2xl p-5 sm:p-6 space-y-3">
              <div className="flex items-center gap-2 text-amber-950">
                <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0" aria-hidden="true" />
                <h3 className="font-display text-base font-extrabold">
                  تنبيهات اشتراطات الدفاع المدني والترخيص الصناعي للطاقة الشمسية
                </h3>
              </div>
              <ul className="space-y-1.5 text-xs text-amber-950 list-disc pr-5 leading-relaxed">
                <li>
                  <strong>متطلبات الدفاع المدني:</strong> توفير ممرات خدمة وحريق بعرض ≥ 1.2م بين مصفوفات الألواح، مفاتيح فصل طوارئ سريعة (Rapid Shutdown / Fireman Switch) عند بوابة المصنع، ومنظومة مانعات صواعق Type 1+2 وتأريض مستقل.
                </li>
                <li>
                  <strong>الترخيص الصناعي وشركة التوزيع ({govContext.utilityId}):</strong> دراسة أثر الحمل (Grid Impact Study) للمحول الرئيسي ومطابقة عامل القدرة (Power Factor ≥ 0.92).
                </li>
                {draft.hasWheeling && (
                  <li>
                    <strong>اعتماد الترحيل (Wheeling):</strong> تقديم طلب التخصيص وموافقة هيئة تنظيم قطاع الطاقة والمعادن (EMRC) وربط عدادات القياس عن بُعد (AMR).
                  </li>
                )}
              </ul>
            </div>

            {/* Available Industrial Services */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <h3 className="font-display text-lg font-extrabold text-slate-900">
                الخدمات الهندسية المتاحة للمشروع الصناعي
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-900 text-white rounded-xl p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-amber-300 font-extrabold text-sm">
                      <CalendarCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>جدولة اجتماع هندسي متخصص</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      مراجعة فواتير الذروة ومنحنى الحمل والديزل واشتراطات {govContext.utilityId} مع الفريق الهندسي.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleScheduleEngineeringMeeting}
                    className="w-full px-4 py-2.5 text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-lg cursor-pointer"
                  >
                    جدولة اجتماع مع م. مؤمنة الآن
                  </button>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm">
                      <FileSpreadsheet className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                      <span>طلب عرض فني ومالي (RFP) مخصص</span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      إعداد كراسة المواصفات (RFP) لمناقصات المصانع ومقارنة 3 عروض شركات مصنفة فئة أولى.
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
                      إرسال طلب عروض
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
                  <span>فتح التصميم في لوحة المهندسين (CAD / Voltage Drop / BOQ)</span>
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
                  <div className="text-slate-500 text-xs">القدرة والذروة</div>
                  <div className="font-mono-num font-extrabold text-slate-900 mt-0.5">
                    ذروة المصنع: {draft.peakDemandKw} kW · الاستهلاك: {formatNumber(draft.monthlyKwh, 0)} kWh/شهر
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="text-slate-500 text-xs">نموذج التنفيذ المطلوب</div>
                  <div className="font-bold text-slate-900 mt-0.5">
                    مقارنة عروض EPC vs PPA vs BOT · {draft.hasWheeling ? 'مع الترحيل (Wheeling)' : 'ربط موقعي'}
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed pt-2 border-t border-slate-200">
                يشترط إرفاق مخططات SLD، جدول هبوط الجهد (IEC 60364)، شهادة المقاول المعتمد، وضمان الألواح الخطي لـ 25 عاماً مع الامتثال الكامل لاشتراطات الدفاع المدني.
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default IndustrialGuidedFlow;
