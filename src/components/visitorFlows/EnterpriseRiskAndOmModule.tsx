import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Flame,
  ShieldAlert,
  ThermometerSun,
  Wrench,
} from 'lucide-react';
import { formatJod, formatNumber } from '../../utils/calculatorEngine';
import {
  evaluateOperationalRisks,
  simulateOperationalFaults,
} from '../../utils/enterpriseRiskEngine';

interface EnterpriseRiskAndOmModuleProps {
  sector: 'commercial' | 'industrial';
  governorateId: string;
  utilityId: string;
  systemSizeKwp: number;
  annualGenerationKwh: number;
  annualSavingsJod: number;
  scfPct: number;
}

export const EnterpriseRiskAndOmModule: React.FC<
  EnterpriseRiskAndOmModuleProps
> = (props) => {
  // Protection & Thermal toggles
  const [hasAfciLevel2, setHasAfciLevel2] = useState(true);
  const [inverterShadedOrCooled, setInverterShadedOrCooled] = useState(true);
  const [hasBmsIntegration, setHasBmsIntegration] = useState(props.sector === 'industrial');

  // Fault Simulator interactive controls
  const [shadedPanelsPct, setShadedPanelsPct] = useState(10);
  const [inverterCount, setInverterCount] = useState(props.sector === 'industrial' ? 3 : 2);
  const [inverterDowntimeWeeks, setInverterDowntimeWeeks] = useState(2);
  const [inverterInUnventilatedRoom, setInverterInUnventilatedRoom] = useState(true);

  const risk = useMemo(
    () =>
      evaluateOperationalRisks({
        sector: props.sector,
        governorateId: props.governorateId,
        utilityId: props.utilityId,
        systemSizeKwp: props.systemSizeKwp,
        annualSavingsJod: props.annualSavingsJod,
        annualGenerationKwh: props.annualGenerationKwh,
        scfPct: props.scfPct,
        hasAfciLevel2,
        inverterShadedOrCooled,
        hasBmsIntegration,
      }),
    [props, hasAfciLevel2, inverterShadedOrCooled, hasBmsIntegration]
  );

  const faults = useMemo(
    () =>
      simulateOperationalFaults({
        annualSavingsJod: props.annualSavingsJod,
        shadedPanelsPct,
        inverterCount,
        inverterDowntimeWeeks,
        inverterInUnventilatedRoom,
      }),
    [
      props.annualSavingsJod,
      shadedPanelsPct,
      inverterCount,
      inverterDowntimeWeeks,
      inverterInUnventilatedRoom,
    ]
  );

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-6 text-xs">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="space-y-0.5">
          <div className="text-[11px] font-bold text-amber-800">
            المستوى الثالث: هندسة التنفيذ وإدارة المخاطر التشغيلية
          </div>
          <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
            الحماية المتقدمة (AFCI / SPD)، إدارة الحرارة، الصيانة، ومحاكي الأعطال
          </h3>
        </div>
        <span className="text-[11px] font-semibold text-slate-500">
          إدارة دورة حياة المشروع لمدة 25 عاماً
        </span>
      </div>

      {/* Interactive Switches: AFCI, Thermal Shading, BMS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <label
          className={`p-3.5 rounded-xl border cursor-pointer flex items-start gap-2.5 ${
            hasAfciLevel2
              ? 'bg-emerald-50/50 border-emerald-200'
              : 'bg-rose-50 border-2 border-rose-400'
          }`}
        >
          <input
            type="checkbox"
            checked={hasAfciLevel2}
            onChange={(e) => setHasAfciLevel2(e.target.checked)}
            className="w-4 h-4 mt-0.5 accent-emerald-600"
          />
          <span>
            <strong className="block text-slate-900">حماية القوس الكهربائي (AFCI Level 2)</strong>
            <span className="text-[11px] text-slate-600">
              فصل الشرر المستمر خلال &lt; 2.5 ثانية لحماية السطح من الحريق.
            </span>
          </span>
        </label>

        <label
          className={`p-3.5 rounded-xl border cursor-pointer flex items-start gap-2.5 ${
            inverterShadedOrCooled
              ? 'bg-emerald-50/50 border-emerald-200'
              : 'bg-amber-50 border-2 border-amber-400'
          }`}
        >
          <input
            type="checkbox"
            checked={inverterShadedOrCooled}
            onChange={(e) => setInverterShadedOrCooled(e.target.checked)}
            className="w-4 h-4 mt-0.5 accent-amber-500"
          />
          <span>
            <strong className="block text-slate-900">تركيب العاكس بمكان مكيف أو مظلل؟</strong>
            <span className="text-[11px] text-slate-600">
              عدم التظليل يطبّق خصماً حرارياً 5% من الإنتاج السنوي (Derating).
            </span>
          </span>
        </label>

        <label className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer flex items-start gap-2.5">
          <input
            type="checkbox"
            checked={hasBmsIntegration}
            onChange={(e) => setHasBmsIntegration(e.target.checked)}
            className="w-4 h-4 mt-0.5 accent-slate-900"
          />
          <span>
            <strong className="block text-slate-900">تكامل مع BMS وإنذارات الأعطال</strong>
            <span className="text-[11px] text-slate-600">
              ربط عدادات ذكية وتنبيهات واتساب/SMS لرفع SCF نحو 90%+.
            </span>
          </span>
        </label>
      </div>

      {/* Critical AFCI Fire Alert */}
      {risk.afciAlertAr && (
        <div className="bg-rose-50 border-2 border-rose-500 rounded-xl p-3.5 flex items-start gap-2.5 text-rose-950 font-bold">
          <Flame className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{risk.afciAlertAr}</span>
        </div>
      )}

      {/* Protection, Thermal, O&M & BMS Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
          <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-amber-700" aria-hidden="true" />
            <span>الحماية المزدوجة (SPD) والعزل والتأريض</span>
          </div>
          <p className="text-[11px] text-slate-700 leading-relaxed">• {risk.spdDualSpecAr}</p>
          <p className="text-[11px] text-slate-700 leading-relaxed">• {risk.groundingNoteAr}</p>
        </div>

        <div
          className={`rounded-xl p-4 border space-y-2 ${
            inverterShadedOrCooled
              ? 'bg-slate-50 border-slate-200'
              : 'bg-amber-50 border-amber-300'
          }`}
        >
          <div className="font-extrabold text-slate-900 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5">
              <ThermometerSun className="w-4 h-4 text-amber-700" aria-hidden="true" />
              إدارة حرارة العاكس (Derating)
            </span>
            {!inverterShadedOrCooled && (
              <span className="font-mono-num text-rose-700">
                -5% ({formatNumber(risk.thermalAnnualLossKwh, 0)} kWh)
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-700 leading-relaxed">{risk.thermalGuidelineAr}</p>
          {!inverterShadedOrCooled && (
            <div className="text-[11px] font-bold text-slate-900">
              صافي الوفر السنوي بعد خصم الحرارة:{' '}
              <span className="font-mono-num text-emerald-800">
                {formatJod(risk.adjustedAnnualSavingsAfterThermalJod)} د.أ/سنة
              </span>
            </div>
          )}
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
          <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
            <Wrench className="w-4 h-4 text-slate-700" aria-hidden="true" />
            <span>بروتوكول التنظيف والفحص الحراري (O&amp;M الأردن)</span>
          </div>
          <p className="text-[11px] text-slate-800">
            <strong>وتيرة التنظيف:</strong> {risk.cleaningScheduleLabelAr}
          </p>
          <p className="text-[11px] text-slate-600 leading-relaxed">
            {risk.cleaningScheduleDetailAr}
          </p>
          <p className="text-[11px] text-slate-800 pt-1 border-t border-slate-200">
            <strong>الفحص بالكاميرا الحرارية (Thermal Camera):</strong>{' '}
            {risk.thermalInspectionCostRangeAr}
          </p>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
          <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
            <Cpu className="w-4 h-4 text-sky-700" aria-hidden="true" />
            <span>التكامل مع المباني الذكية (BMS) والمخاطر التنظيمية</span>
          </div>
          <p className="text-[11px] text-slate-700 leading-relaxed">• {risk.bmsBenefitNoteAr}</p>
          <p className="text-[11px] font-semibold text-emerald-900 leading-relaxed">
            • {risk.regulatoryRiskMessageAr}
          </p>
        </div>
      </div>

      {/* Warranty & Contractor Liability */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
        <div className="bg-amber-50/50 border border-amber-200 rounded-xl p-3.5 text-slate-800 leading-relaxed">
          <strong className="text-slate-950">ضمان المنتج مقابل ضمان الأداء:</strong>{' '}
          {risk.warrantyWarningAr}
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-slate-800 leading-relaxed">
          <strong className="text-slate-950">مسؤولية المقاول وعقد الربط:</strong>{' '}
          {risk.contractorLiabilityNoteAr}
        </div>
      </div>

      {/* Interactive Fault Simulator */}
      <div className="bg-slate-900 text-white rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 pb-3">
          <div className="flex items-center gap-2 text-amber-400 font-display text-sm sm:text-base font-extrabold">
            <Activity className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>محاكي الأعطال التشغيلية (Fault Simulator)</span>
          </div>
          <span className="font-mono-num text-xs font-extrabold text-rose-300">
            إجمالي التعرض المالي المحتمل: ~{formatJod(faults.combinedAnnualExposureJod)} د.أ/سنة
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Fault 1: Partial Permanent Shading */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2 font-bold">
              <span>1. ظل جزئي دائم (2–4 عصراً)</span>
              <span className="font-mono-num text-amber-300">{shadedPanelsPct}% ألواح</span>
            </div>
            <input
              type="range"
              min={0}
              max={40}
              step={5}
              value={shadedPanelsPct}
              onChange={(e) => setShadedPanelsPct(Number(e.target.value))}
              className="w-full accent-amber-400 cursor-pointer"
              aria-label="نسبة الألواح المتأثرة بالظل الجزئي"
            />
            <div className="font-mono-num text-sm font-extrabold text-rose-300">
              خسارة تقديرية: -{formatJod(faults.shadingAnnualLossJod)} د.أ/سنة
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              {faults.shadingRecommendationAr}
            </p>
          </div>

          {/* Fault 2: Single Inverter Failure */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2 font-bold">
              <span>2. عطل عاكس واحد</span>
              <span className="font-mono-num text-amber-300">{inverterDowntimeWeeks} أسبوع</span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[10px]">
              <label className="space-y-1">
                <span className="text-slate-300">عدد العواكس</span>
                <input
                  type="number"
                  min={1}
                  max={15}
                  value={inverterCount}
                  onChange={(e) => setInverterCount(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-2 py-1 font-mono-num font-bold text-slate-950 bg-white rounded-lg"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-300">أسابيع التوقف</span>
                <input
                  type="number"
                  min={0}
                  max={12}
                  value={inverterDowntimeWeeks}
                  onChange={(e) => setInverterDowntimeWeeks(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-2 py-1 font-mono-num font-bold text-slate-950 bg-white rounded-lg"
                />
              </label>
            </div>
            <div className="font-mono-num text-sm font-extrabold text-rose-300">
              خسارة التوقف: -{formatJod(faults.inverterDowntimeLossJod)} د.أ
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              {faults.inverterRecommendationAr}
            </p>
          </div>

          {/* Fault 3: Inverter Overheating */}
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-3.5 space-y-2.5 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 font-bold">
                <span>3. ارتفاع حرارة العاكس</span>
                <button
                  type="button"
                  onClick={() => setInverterInUnventilatedRoom((v) => !v)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-extrabold cursor-pointer ${
                    inverterInUnventilatedRoom
                      ? 'bg-rose-500 text-white'
                      : 'bg-emerald-500 text-slate-950'
                  }`}
                >
                  {inverterInUnventilatedRoom ? 'غرفة بلا تهوية' : 'تهوية جيدة'}
                </button>
              </div>
              <div className="font-mono-num text-sm font-extrabold text-rose-300">
                {inverterInUnventilatedRoom
                  ? `-${faults.overheatSummerLossPct}% صيفاً (-${formatJod(faults.overheatAnnualLossJod)} د.أ/سنة)`
                  : '0 د.أ خسارة حرارية'}
              </div>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              {faults.overheatRecommendationAr}
            </p>
          </div>
        </div>
      </div>

      {/* 5-Stage Lifecycle Architecture Strip */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
        <div className="font-extrabold text-slate-900">
          مسار دراسة الجدوى المتكاملة لدورة حياة المشروع:
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px] text-center">
          {[
            '1. المدخلات الذكية',
            '2. المحرك الهندسي',
            '3. محرك المخاطر',
            '4. المخرجات المالية',
            '5. تقرير القرار PDF',
          ].map((label) => (
            <div
              key={label}
              className="bg-white border border-slate-200 rounded-lg py-2 px-2 font-bold text-slate-800 inline-flex items-center justify-center gap-1"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>

      {props.sector === 'industrial' && props.systemSizeKwp > 100 && (
        <div className="bg-amber-50/70 border border-amber-300 rounded-xl p-3 flex items-start gap-2 text-[11px] text-amber-950 font-semibold">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            تذكير للمنشآت الصناعية (&gt; 100 kW): أدرج تكلفة الفحص بالكاميرا الحرارية السنوي (200–400 د.أ) ضمن عقد O&amp;M لاكتشاف الـ Hot Spots والوصلات المفكوكة مبكراً.
          </span>
        </div>
      )}
    </div>
  );
};
