import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  FileCheck2,
  Printer,
  Scale,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import {
  MANDATORY_ENGINEERING_DISCLAIMER_AR,
  MINIMUM_BOQ_SPECS_AR,
  SHADING_3D_WARNING_AR,
} from '../../constants/engineeringDisclaimer';
import { formatJod, formatNumber } from '../../utils/calculatorEngine';
import {
  ENTERPRISE_BENCHMARK_CASE_STUDIES,
  JORDAN_CONTRACT_LEGAL_TERMS,
  TRUSTED_LOCAL_BRANDS_GUIDE,
  simulateCommercialWhatIf,
  simulateIndustrialWhatIf,
  type CommercialDeepDiveResult,
  type EmrcComplianceAnalysis,
  type EnterpriseSensitivityResult,
  type IndustrialDeepDiveResult,
  type PowerQualityAnalysis,
  type RoofAndWindAnalysis,
  type ScfAssessment,
  type TransformerLimitAnalysis,
} from '../../utils/enterpriseSolarAnalysis';

function getCurrentPriceDateAr(): string {
  try {
    return new Date().toLocaleDateString('ar-JO', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'Asia/Amman',
    });
  } catch {
    return '21 ديسمبر 2026';
  }
}

/* -------------------------------------------------------------------------- */
/* 1. Operational Scenario Simulator ("What-If?" Tab)                         */
/* -------------------------------------------------------------------------- */

interface CommercialSimulatorProps {
  sector: 'commercial';
  annualSavingsJod: number;
  capexJod: number;
  annualGenerationKwh: number;
  selfConsumptionPct: number;
}

interface IndustrialSimulatorProps {
  sector: 'industrial';
  annualGenerationKwh: number;
  selfConsumptionPct: number;
  effectiveAnnualSavingsJod: number;
  epcCapexJod: number;
}

export type EnterpriseOperationalSimulatorProps =
  | CommercialSimulatorProps
  | IndustrialSimulatorProps;

export const EnterpriseOperationalSimulator: React.FC<
  EnterpriseOperationalSimulatorProps
> = (props) => {
  const [tariffHikePct, setTariffHikePct] = useState(10);
  const [expandBranch, setExpandBranch] = useState(true);
  const [shutdownWeeks, setShutdownWeeks] = useState(4);
  const [productionGrowthPct, setProductionGrowthPct] = useState(20);

  const commercialSim = useMemo(() => {
    if (props.sector !== 'commercial') return null;
    return simulateCommercialWhatIf({
      annualSavingsJod: props.annualSavingsJod,
      capexJod: props.capexJod,
      annualGenerationKwh: props.annualGenerationKwh,
      selfConsumptionPct: props.selfConsumptionPct,
      tariffHikePct,
      expandSecondBranchWheeling: expandBranch,
    });
  }, [props, tariffHikePct, expandBranch]);

  const industrialSim = useMemo(() => {
    if (props.sector !== 'industrial') return null;
    return simulateIndustrialWhatIf({
      annualGenerationKwh: props.annualGenerationKwh,
      selfConsumptionPct: props.selfConsumptionPct,
      effectiveAnnualSavingsJod: props.effectiveAnnualSavingsJod,
      epcCapexJod: props.epcCapexJod,
      shutdownWeeks,
      productionGrowthPct,
    });
  }, [props, shutdownWeeks, productionGrowthPct]);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-5 h-5 text-amber-700 shrink-0" aria-hidden="true" />
          <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
            محاكي السيناريوهات التشغيلية (ماذا لو؟)
          </h3>
        </div>
        <span className="text-[11px] font-semibold text-slate-500">
          اختبر أثر القرارات التشغيلية والتغيرات السوقية فوراً
        </span>
      </div>

      {props.sector === 'commercial' && commercialSim && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {/* Scenario 1: Tariff Hike */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-extrabold text-slate-900">سيناريو رفع تعرفة الكهرباء</span>
              <span className="font-mono-num font-extrabold text-amber-800">
                +{tariffHikePct}% العام القادم
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={25}
              step={1}
              value={tariffHikePct}
              onChange={(e) => setTariffHikePct(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
              aria-label="نسبة ارتفاع تعرفة الكهرباء"
            />
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="bg-white border border-slate-200 rounded-lg p-2.5">
                <div className="text-[10px] text-slate-500">التوفير السنوي الجديد</div>
                <div className="font-mono-num text-sm font-extrabold text-emerald-700 tabular-nums">
                  {formatJod(commercialSim.newAnnualSavingsJod)} د.أ
                </div>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-2.5">
                <div className="text-[10px] text-slate-500">الزيادة عن الحالي</div>
                <div className="font-mono-num text-sm font-extrabold text-slate-950 tabular-nums">
                  +{formatJod(commercialSim.extraSavingsJod)} د.أ/سنة
                </div>
              </div>
            </div>
          </div>

          {/* Scenario 2: Branch Expansion (Wheeling) */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-slate-900">سيناريو فتح فرع ثانٍ (Wheeling)</span>
                <button
                  type="button"
                  onClick={() => setExpandBranch((v) => !v)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-extrabold border cursor-pointer ${
                    expandBranch
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  {expandBranch ? 'مُفعّل' : 'غير مُفعّل'}
                </button>
              </div>
              <p className="text-slate-600 leading-relaxed">{commercialSim.branchExpansionNoteAr}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-2.5 flex items-center justify-between">
              <span className="text-[10px] text-slate-500">الاسترداد التقديري بعد الدمج</span>
              <span className="font-mono-num text-sm font-extrabold text-emerald-700 tabular-nums">
                {commercialSim.newPaybackYears ?? '—'} سنة
              </span>
            </div>
          </div>
        </div>
      )}

      {props.sector === 'industrial' && industrialSim && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {/* Scenario 1: Maintenance Shutdown */}
          <div className="bg-rose-50/40 border border-rose-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-extrabold text-slate-900">سيناريو توقف الإنتاج للصيانة</span>
              <span className="font-mono-num font-extrabold text-rose-800">
                {shutdownWeeks} {shutdownWeeks === 1 ? 'أسبوع' : 'أسابيع'}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={12}
              step={1}
              value={shutdownWeeks}
              onChange={(e) => setShutdownWeeks(Number(e.target.value))}
              className="w-full accent-rose-500 cursor-pointer"
              aria-label="مدة توقف المصنع للصيانة بالأسابيع"
            />
            <p className="text-slate-600 leading-relaxed">
              عند التوقف يُصدّر الإنتاج الشمسي بتعرفة <strong>55 فلس/ك.و.س</strong> بدلاً من الاستهلاك الذاتي، ما يقلص الوفر خلال فترة التوقف بنحو:
            </p>
            <div className="bg-white border border-rose-200 rounded-lg p-2.5 flex items-center justify-between">
              <span className="text-[11px] text-slate-600">فارق العائد خلال التوقف</span>
              <span className="font-mono-num text-sm font-extrabold text-rose-700 tabular-nums">
                -{formatJod(industrialSim.shutdownExportLossJod)} د.أ
              </span>
            </div>
          </div>

          {/* Scenario 2: New Production Line */}
          <div className="bg-emerald-50/40 border border-emerald-200 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-extrabold text-slate-900">سيناريو إضافة خط إنتاج جديد</span>
              <span className="font-mono-num font-extrabold text-emerald-800">
                +{productionGrowthPct}% استهلاك
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={50}
              step={5}
              value={productionGrowthPct}
              onChange={(e) => setProductionGrowthPct(Number(e.target.value))}
              className="w-full accent-emerald-600 cursor-pointer"
              aria-label="نسبة زيادة الاستهلاك من خط إنتاج جديد"
            />
            <p className="text-slate-600 leading-relaxed">
              زيادة الاستهلاك النهاري ترفع معامل الاستهلاك الذاتي (SCF) إلى{' '}
              <strong className="font-mono-num">{industrialSim.expandedSelfConsumptionPct}%</strong> مما يحسن جدوى النظام القائم:
            </p>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-white border border-emerald-200 rounded-lg p-2.5">
                <div className="text-[10px] text-slate-500">العائد الإضافي السنوي</div>
                <div className="font-mono-num text-sm font-extrabold text-emerald-700 tabular-nums">
                  +{formatJod(industrialSim.expandedExtraSavingsJod)} د.أ
                </div>
              </div>
              <div className="bg-white border border-emerald-200 rounded-lg p-2.5">
                <div className="text-[10px] text-slate-500">فترة الاسترداد الجديدة</div>
                <div className="font-mono-num text-sm font-extrabold text-slate-950 tabular-nums">
                  {industrialSim.expandedPaybackYears ?? '—'} سنة
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Market Credibility: Brands, Price Date, Case Studies & Legal Terms      */
/* -------------------------------------------------------------------------- */

interface EnterpriseMarketCredibilityStripProps {
  sector: 'commercial' | 'industrial';
}

export const EnterpriseMarketCredibilityStrip: React.FC<
  EnterpriseMarketCredibilityStripProps
> = ({ sector }) => {
  const priceDateAr = getCurrentPriceDateAr();
  const cases = ENTERPRISE_BENCHMARK_CASE_STUDIES.filter((c) => c.sector === sector);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-amber-700 shrink-0" aria-hidden="true" />
          <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
            مرجعية السوق الأردني، العلامات المعتمدة، والمصطلحات القانونية
          </h3>
        </div>
        <span className="font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-lg">
          آخر تحديث لأسعار الألواح والعاكسات: {priceDateAr}
        </span>
      </div>

      {/* Tier-1 Brands */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {TRUSTED_LOCAL_BRANDS_GUIDE.map((item) => (
          <div key={item.categoryAr} className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
            <div className="font-extrabold text-slate-900">{item.categoryAr}</div>
            <div dir="ltr" className="font-mono-num text-[11px] font-bold text-amber-800 text-right">
              {item.brandsAr}
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">{item.noteAr}</p>
          </div>
        ))}
      </div>

      {/* Benchmark Case Studies (explicitly labeled as illustrative benchmarks) */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-extrabold text-slate-900">
            دراسات حالة مرجعية في الأردن (أرقام تقديرية حسب متوسطات السوق)
          </div>
          <span className="text-[10px] text-slate-500">
            نماذج استرشادية للمقارنة قبل الكشف الميداني
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {cases.map((cs) => (
            <div key={cs.id} className="bg-amber-50/40 border border-amber-200 rounded-xl p-3.5 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-extrabold text-slate-900">{cs.titleAr}</span>
                <span className="font-mono-num font-bold text-emerald-800">{cs.paybackAr}</span>
              </div>
              <div className="text-[11px] text-slate-700 font-semibold">
                {cs.locationAr} · {cs.capacityAr} · {cs.annualSavingAr}
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">{cs.highlightAr}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Legal Terms */}
      <div className="pt-3 border-t border-slate-200 space-y-2.5">
        <div className="flex items-center gap-1.5 font-extrabold text-slate-900">
          <Scale className="w-4 h-4 text-slate-700 shrink-0" aria-hidden="true" />
          <span>مصطلحات قانونية دقيقة في العقود الأردنية</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {JORDAN_CONTRACT_LEGAL_TERMS.map((t) => (
            <div key={t.termAr} className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-0.5">
              <div className="font-extrabold text-slate-900">{t.termAr}</div>
              <div className="text-[11px] text-slate-600 leading-relaxed">{t.meaningAr}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Commercial 8-Page Printable Decision Report Modal                       */
/* -------------------------------------------------------------------------- */

interface CommercialDecisionReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  facilityNameAr: string;
  activityLabelAr: string;
  governorateNameAr: string;
  zoneAr: string;
  utilityId: string;
  systemSizeKwp: number;
  inverterAcKw: number;
  panelCount: number;
  annualGenKwh: number;
  annualPreSolarBillJod: number;
  annualSavingsJod: number;
  capexJod: number;
  annualCo2Tons: number;
  treesEquivalent: number;
  shiftLabelAr: string;
  roofLabelAr: string;
  availableRoofAreaM2: number;
  scf: ScfAssessment;
  deepDive: CommercialDeepDiveResult;
  sensitivity: EnterpriseSensitivityResult;
  onRequestFeasibilityStudy: () => void;
}

export const CommercialDecisionReportModal: React.FC<
  CommercialDecisionReportModalProps
> = (props) => {
  if (!props.isOpen) return null;
  const priceDateAr = getCurrentPriceDateAr();
  const cols = Math.min(8, Math.max(3, Math.ceil(Math.sqrt(props.panelCount * 1.4))));
  const rows = Math.min(5, Math.max(2, Math.ceil(props.panelCount / cols)));

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="وثيقة القرار التجاري — 8 صفحات"
    >
      <div className="bg-white rounded-2xl w-full max-w-4xl overflow-hidden border border-slate-200 my-auto max-h-[94vh] flex flex-col">
        <div className="no-print shrink-0 px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
          <div className="text-sm font-extrabold text-slate-900">
            وثيقة القرار التجاري الكاملة (8 صفحات A4 جاهزة للطباعة PDF)
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-lg cursor-pointer"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>تحميل / طباعة PDF</span>
            </button>
            <button
              type="button"
              onClick={props.onClose}
              aria-label="إغلاق التقرير"
              className="w-8 h-8 rounded-lg border border-slate-300 bg-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-8 space-y-6 text-xs text-slate-800">
          {/* Page 1: Executive Summary + Isometric 3D-style SVG */}
          <section className="space-y-4 border-b-2 border-slate-200 pb-6 break-after-page">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-900 pb-3">
              <div className="flex items-center gap-3">
                <BrandLogo variant="seal" sizeClass="w-12 h-12" />
                <div>
                  <div className="text-[10px] font-bold text-amber-700">الصفحة 1 من 8 · الملخص التنفيذي</div>
                  <h2 className="font-display text-lg font-extrabold text-slate-950">
                    شمسنا الأردن — وثيقة دعم القرار التجاري
                  </h2>
                  <p className="text-slate-600">
                    {props.facilityNameAr ? `${props.facilityNameAr} — ` : ''}
                    {props.activityLabelAr} · {props.governorateNameAr} ({props.utilityId})
                  </p>
                </div>
              </div>
              <div className="text-left text-[11px] text-slate-500">
                <div>تاريخ تحديث الأسعار: {priceDateAr}</div>
                <div className="font-bold text-slate-800">engpvjo.com</div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-6 grid grid-cols-2 gap-3">
                <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl">
                  <div className="text-[10px] text-slate-600">القدرة المقترحة</div>
                  <div dir="ltr" className="font-mono-num text-base font-extrabold text-slate-950">
                    {formatNumber(props.systemSizeKwp, 1)} kWp
                  </div>
                  <div className="text-[10px] text-slate-600">{props.panelCount} لوح</div>
                </div>
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                  <div className="text-[10px] text-slate-600">الوفر السنوي</div>
                  <div className="font-mono-num text-base font-extrabold text-emerald-800">
                    {formatJod(props.annualSavingsJod)} د.أ
                  </div>
                  <div className="text-[10px] text-emerald-700">استرداد {props.sensitivity.baseline.paybackYears ?? '—'} سنة</div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="text-[10px] text-slate-600">التكلفة المقدرة</div>
                  <div className="font-mono-num text-base font-extrabold text-slate-950">
                    {formatJod(props.capexJod)} د.أ
                  </div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="text-[10px] text-slate-600">IRR / NPV ({props.sensitivity.discountRatePct}%)</div>
                  <div className="font-mono-num text-sm font-extrabold text-slate-950">
                    {props.sensitivity.baseline.irrPct ?? '—'}% · {formatJod(props.sensitivity.baseline.npvJod)}
                  </div>
                </div>
              </div>

              {/* Architectural Isometric 3D-Style Commercial Rooftop SVG */}
              <div className="md:col-span-6 bg-slate-50 border border-slate-200 rounded-xl p-3">
                <div className="text-[10px] font-bold text-slate-500 mb-1">
                  تصوّر معماري ثلاثي الأبعاد لتوزيع المنظومة ({props.deepDive.sharedRoofCarportRecommended ? 'مظلات مواقف Carport' : props.roofLabelAr})
                </div>
                <svg viewBox="0 0 360 155" className="w-full h-36" role="img" aria-label="تصور معماري لمنظومة تجارية">
                  <polygon points="30,115 180,145 330,105 180,75" fill="#cbd5e1" stroke="#64748b" strokeWidth="1.5" />
                  <polygon points="30,115 180,145 180,152 30,122" fill="#94a3b8" />
                  <polygon points="180,145 330,105 330,112 180,152" fill="#64748b" />
                  {/* Isometric PV rows */}
                  {[0, 1, 2].map((r) =>
                    [0, 1, 2, 3, 4].map((c) => {
                      const x = 96 + c * 28 + r * 20;
                      const y = 70 + r * 14 - c * 5;
                      return (
                        <polygon
                          key={`${r}-${c}`}
                          points={`${x},${y} ${x + 22},${y - 5} ${x + 28},${y + 6} ${x + 6},${y + 11}`}
                          fill="#1e3a8a"
                          stroke="#fbbf24"
                          strokeWidth="0.9"
                        />
                      );
                    })
                  )}
                  <circle cx="310" cy="30" r="14" fill="#fbbf24" opacity="0.9" />
                  <text x="16" y="24" fontSize="10" fontWeight="700" fill="#0f172a">
                    {formatNumber(props.systemSizeKwp, 1)} kWp · {props.panelCount} Panels
                  </text>
                </svg>
              </div>
            </div>
          </section>

          {/* Page 2: Bill Comparison, EII & Cooling */}
          <section className="space-y-3 border-b-2 border-slate-200 pb-6 break-after-page">
            <div className="text-[10px] font-bold text-amber-700">الصفحة 2 من 8 · تحليل الفاتورة الحالية وكثافة الطاقة</div>
            <h3 className="font-display text-base font-extrabold text-slate-900">
              مقارنة الفاتورة السنوية الحالية مع المشروع الشمسي
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <div className="text-[10px] text-slate-500">الفاتورة السنوية قبل النظام</div>
                <div className="font-mono-num text-sm font-extrabold text-slate-950">{formatJod(props.annualPreSolarBillJod)} د.أ</div>
              </div>
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                <div className="text-[10px] text-emerald-700">الوفر السنوي التقديري</div>
                <div className="font-mono-num text-sm font-extrabold text-emerald-800">{formatJod(props.annualSavingsJod)} د.أ</div>
              </div>
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
                <div className="text-[10px] text-amber-800">مؤشر كثافة الطاقة (EII)</div>
                <div dir="ltr" className="font-mono-num text-sm font-extrabold text-slate-950">
                  {props.deepDive.eiiKwhPerM2Month} kWh/m²/mo
                </div>
                <div className="text-[10px] text-slate-600">{props.deepDive.eiiBenchmarkLabelAr}: {props.deepDive.eiiBenchmarkRangeAr}</div>
              </div>
            </div>
            <p className="p-3 bg-slate-50 border border-slate-200 rounded-xl leading-relaxed">
              <strong>توافق ذروة التبريد:</strong> {props.deepDive.coolingAlignmentMessageAr}
            </p>
            {props.deepDive.eiiAlertAr && (
              <p className="p-3 bg-amber-50 border border-amber-300 rounded-xl font-semibold text-amber-950">
                {props.deepDive.eiiAlertAr}
              </p>
            )}
          </section>

          {/* Page 3: Technical Design & Roof Layout SVG */}
          <section className="space-y-3 border-b-2 border-slate-200 pb-6 break-after-page">
            <div className="text-[10px] font-bold text-amber-700">الصفحة 3 من 8 · التصميم الفني وتوزيع الألواح</div>
            <h3 className="font-display text-base font-extrabold text-slate-900">
              مواصفات المنظومة ومخطط التوزيع المبدئي على السطح ({props.availableRoofAreaM2} م²)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="text-[10px] text-slate-500">الألواح</div>
                <div className="font-bold">{props.panelCount} × 610W N-Type</div>
              </div>
              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="text-[10px] text-slate-500">العاكس المقترح</div>
                <div className="font-bold">{formatNumber(props.inverterAcKw, 1)} kW AC (THD &lt; 3%)</div>
              </div>
              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="text-[10px] text-slate-500">الإنتاج السنوي</div>
                <div className="font-mono-num font-bold">{formatNumber(props.annualGenKwh, 0)} kWh</div>
              </div>
              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="text-[10px] text-slate-500">نمط التشغيل (SCF)</div>
                <div className="font-bold">{props.scf.scfPct}% ({props.shiftLabelAr})</div>
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div className="text-[10px] text-slate-500 mb-2">مخطط توزيع مصفوفة الألواح التخطيطي (مع ممرات صيانة وحريق)</div>
              <div
                className="grid gap-1.5 max-w-md mx-auto p-3 border-2 border-dashed border-slate-400 rounded-lg bg-white"
                style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
              >
                {Array.from({ length: cols * rows }).map((_, i) => (
                  <div key={i} className="h-5 bg-blue-900 border border-amber-400/80 rounded-sm" />
                ))}
              </div>
            </div>
            {props.deepDive.carportRecommendationAr && (
              <p className="p-3 bg-amber-50 border border-amber-200 rounded-xl">{props.deepDive.carportRecommendationAr}</p>
            )}
            {props.deepDive.bipvFacadeRecommendationAr && (
              <p className="p-3 bg-sky-50 border border-sky-200 rounded-xl">{props.deepDive.bipvFacadeRecommendationAr}</p>
            )}
          </section>

          {/* Page 4: Financial Analysis + VAT 0%/16% */}
          <section className="space-y-3 border-b-2 border-slate-200 pb-6 break-after-page">
            <div className="text-[10px] font-bold text-amber-700">الصفحة 4 من 8 · التحليل المالي والضريبي</div>
            <h3 className="font-display text-base font-extrabold text-slate-900">
              التدفقات النقدية، معدل العائد الداخلي (IRR)، وضريبة المبيعات في الأردن
            </h3>
            <table className="w-full text-right border border-slate-200 border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200">
                  <th className="py-1.5 px-3 font-extrabold">السنة</th>
                  <th className="py-1.5 px-3 font-extrabold">التدفق الصافي (د.أ)</th>
                  <th className="py-1.5 px-3 font-extrabold">المخصوم ({props.sensitivity.discountRatePct}%)</th>
                  <th className="py-1.5 px-3 font-extrabold">التراكمي (د.أ)</th>
                </tr>
              </thead>
              <tbody>
                {props.sensitivity.adjustedCashFlowPreview.map((r) => (
                  <tr key={r.year} className="border-b border-slate-100">
                    <td className="py-1.5 px-3 font-bold">سنة {r.year}</td>
                    <td className="py-1.5 px-3 font-mono-num">{formatJod(r.netSavingsJod)}</td>
                    <td className="py-1.5 px-3 font-mono-num">{formatJod(r.discountedCashFlowJod)}</td>
                    <td className="py-1.5 px-3 font-mono-num font-bold">{formatJod(r.cumulativeNetJod)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-1">
              <div className="font-extrabold text-emerald-950">معاملة ضريبة المبيعات الأردنية (مدمجة بالتقدير)</div>
              <p className="text-emerald-900">{props.deepDive.vatSplit.noteAr}</p>
              <div className="font-mono-num text-[11px] text-slate-800">
                الجزء المعفى 0% (ألواح وعواكس): ~{formatJod(props.deepDive.vatSplit.exemptAmountJod)} د.أ ·
                ضريبة 16% المقدرة (هيكل وكوابل): ~{formatJod(props.deepDive.vatSplit.estimatedVat16Jod)} د.أ
              </div>
            </div>
            {props.deepDive.leaseRiskMessageAr && (
              <p className="p-3 bg-rose-50 border border-rose-300 rounded-xl font-bold text-rose-950">
                {props.deepDive.leaseRiskMessageAr}
              </p>
            )}
          </section>

          {/* Page 5: Environmental Impact */}
          <section className="space-y-3 border-b-2 border-slate-200 pb-6 break-after-page">
            <div className="text-[10px] font-bold text-amber-700">الصفحة 5 من 8 · التأثير البيئي والاستدامة (ESG)</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-center">
                <div className="font-mono-num text-xl font-extrabold text-emerald-800">{props.annualCo2Tons} طن</div>
                <div className="text-[11px] text-emerald-900 mt-1">خفض انبعاثات CO₂ سنوياً</div>
              </div>
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-center">
                <div className="font-mono-num text-xl font-extrabold text-emerald-800">{props.treesEquivalent} شجرة</div>
                <div className="text-[11px] text-emerald-900 mt-1">مكافئ أشجار مزروعة سنوياً</div>
              </div>
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-center">
                <div className="font-mono-num text-xl font-extrabold text-slate-900">{Math.round(props.annualCo2Tons * 23)} طن</div>
                <div className="text-[11px] text-slate-700 mt-1">الأثر التراكمي على مدار 25 سنة</div>
              </div>
            </div>
          </section>

          {/* Page 6: Implementation & Permitting */}
          <section className="space-y-2.5 border-b-2 border-slate-200 pb-6 break-after-page">
            <div className="text-[10px] font-bold text-amber-700">الصفحة 6 من 8 · خطوات التنفيذ والترخيص في {props.governorateNameAr}</div>
            <ol className="list-decimal pr-5 space-y-1.5 leading-relaxed">
              <li>الكشف الميداني الإنشائي والكهربائي وتثبيت قياسات السطح والظلال الفعلية.</li>
              <li>إعداد المخطط الأحادي الخطي (SLD) واعتماده من مهندس مسجل في نقابة المهندسين الأردنيين.</li>
              <li>تقديم طلب الربط الفني لدى <strong>{props.utilityId}</strong> واستصدار الموافقة المبدئية.</li>
              <li>توريد وتركيب المنظومة واختبارات العزل والحماية والتأريض ومطابقة THD.</li>
              <li>فحص الشركة وتركيب العداد ثنائي الاتجاه وتفعيل صافي الفوترة (أو Wheeling).</li>
            </ol>
          </section>

          {/* Page 7: Pre-Contracting Checklist + Legal Terms */}
          <section className="space-y-3 border-b-2 border-slate-200 pb-6 break-after-page">
            <div className="text-[10px] font-bold text-amber-700">الصفحة 7 من 8 · قائمة التحقق قبل التعاقد والشروط القانونية</div>
            <ul className="space-y-1.5">
              {[
                'تحديد أسماء الألواح والعواكس (مثل Huawei / Sungrow / Jinko / LONGi) والوكيل المحلي المعتمد في الأردن.',
                'التأكد من شهادة الضمان الخطي 25 سنة للألواح وضمان 5–10 سنوات للعاكس.',
                'مراجعة شمول عرض السعر لرسوم شركة التوزيع، الكوابل، التأريض، والهيكل المجلفن HDG.',
                'تحديد الدفعات وشروط القوة القاهرة وآلية فض النزاعات عبر التحكيم وفق القانون الأردني.',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
              {JORDAN_CONTRACT_LEGAL_TERMS.map((t) => (
                <div key={t.termAr} className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                  <strong>{t.termAr}:</strong> {t.meaningAr}
                </div>
              ))}
            </div>
          </section>

          {/* Page 8: Disclaimer & Engineer Signature */}
          <section className="p-4 bg-slate-100 border border-slate-300 rounded-xl space-y-2 text-[11px] leading-relaxed">
            <div className="text-[10px] font-bold text-amber-800">الصفحة 8 من 8 · إخلاء المسؤولية وتوقيع المهندس المشرف</div>
            <p>
              <strong>الإشراف الهندسي:</strong> م. مؤمنة أحمد العليمات — بكالوريوس هندسة صناعية | ماجستير هندسة طاقة متجددة | نقابة المهندسين الأردنيين.
            </p>
            <div>
              <strong>إخلاء المسؤولية:</strong> هذا التقرير هو دراسة جدوى أولية (Pre-Feasibility Study) ولا يغني عن:
              <ol className="list-decimal pr-5 mt-1 space-y-0.5">
                <li>الكشف الميداني المعتمد من مهندس مسجل في نقابة المهندسين الأردنيين</li>
                <li>دراسة انسياب الأحمال (Load Flow Study) للمشاريع &gt; 500 kW</li>
                <li>دراسة دوائر القصر (Short Circuit Analysis) للمشاريع &gt; 500 kW</li>
                <li>الفحص الإنشائي للسطح / الموقع</li>
                <li>الموافقة الرسمية من شركة التوزيع المختصة ({props.utilityId})</li>
              </ol>
            </div>
            <p>
              هذا التقرير لا يعتبر عرضاً مالياً ملزماً، وقد تختلف التكلفة النهائية بنسبة <strong>±15%</strong> حسب ظروف الموقع الفعلية. آخر تحديث للأسعار: {priceDateAr}.
            </p>
          </section>

          <div className="no-print flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
            <span className="text-slate-600">م. مؤمنة أحمد العليمات · 0770795947 · moamenah1995@gmail.com</span>
            <button
              type="button"
              onClick={() => {
                props.onClose();
                props.onRequestFeasibilityStudy();
              }}
              className="px-4 py-2 text-xs font-extrabold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              طلب دراسة جدوى هندسية ومالية شاملة
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. Industrial 10-Section Comprehensive Decision Report Modal               */
/* -------------------------------------------------------------------------- */

interface IndustrialDecisionReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  facilityNameAr: string;
  industryLabelAr: string;
  governorateNameAr: string;
  zoneAr: string;
  utilityId: string;
  systemSizeKwp: number;
  inverterAcKw: number;
  panelCount: number;
  annualGenKwh: number;
  epcCapexJod: number;
  effectiveAnnualSavingsJod: number;
  shavedPeakKw: number;
  annualDemandSavingJod: number;
  shiftLabelAr: string;
  roofLabelAr: string;
  scf: ScfAssessment;
  transformer: TransformerLimitAnalysis;
  powerQuality: PowerQualityAnalysis;
  roofAndWind: RoofAndWindAnalysis;
  emrc: EmrcComplianceAnalysis;
  deepDive: IndustrialDeepDiveResult;
  sensitivity: EnterpriseSensitivityResult;
  onRequestFeasibilityStudy: () => void;
}

export const IndustrialDecisionReportModal: React.FC<
  IndustrialDecisionReportModalProps
> = (props) => {
  if (!props.isOpen) return null;
  const priceDateAr = getCurrentPriceDateAr();
  const basePvCost = Math.max(
    0,
    props.epcCapexJod -
      (props.deepDive.ahfCostJod +
        props.deepDive.mvInfrastructureCostJod +
        props.emrc.estimatedStudiesCostAvgJod +
        props.emrc.estimatedPermittingFeesJod)
  );

  // Representative 24-hour industrial load profile curve points
  const hourlyLoadPts = [
    35, 34, 33, 35, 42, 55, 72, 88, 96, 100, 98, 86, 94, 96, 90, 82, 68, 56, 48, 44, 42, 40, 38, 36,
  ];
  const loadPolyline = hourlyLoadPts
    .map((v, i) => `${16 + i * 26},${96 - v * 0.72}`)
    .join(' ');
  const solarPolyline = hourlyLoadPts
    .map((_, i) => {
      const sun = i >= 6 && i <= 18 ? Math.sin(((i - 6) / 12) * Math.PI) * 86 : 0;
      return `${16 + i * 26},${96 - sun * 0.72}`;
    })
    .join(' ');

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="الملف الهندسي الصناعي الشامل"
    >
      <div className="bg-white rounded-2xl w-full max-w-4xl overflow-hidden border border-slate-200 my-auto max-h-[94vh] flex flex-col">
        <div className="no-print shrink-0 px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-900 text-white">
          <div className="flex items-center gap-2 text-sm font-extrabold">
            <FileCheck2 className="w-4 h-4 text-amber-400" aria-hidden="true" />
            <span>الملف الهندسي والمالي الصناعي الكامل (10 أقسام · قابل للطباعة PDF)</span>
          </div>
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
              onClick={props.onClose}
              aria-label="إغلاق التقرير الصناعي"
              className="w-8 h-8 rounded-lg border border-slate-600 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-8 space-y-6 text-xs text-slate-800">
          {/* 1. Executive Summary */}
          <section className="space-y-3 border-b-2 border-slate-900 pb-5 break-after-page">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <BrandLogo variant="seal" sizeClass="w-12 h-12" />
                <div>
                  <div className="text-[10px] font-bold text-amber-700">1. الملخص التنفيذي</div>
                  <h2 className="font-display text-lg font-extrabold text-slate-950">
                    دراسة الجدوى الصناعية — {props.facilityNameAr || props.industryLabelAr}
                  </h2>
                  <p className="text-slate-600">
                    {props.governorateNameAr} · {props.zoneAr} · {props.utilityId}
                  </p>
                </div>
              </div>
              <div className="text-left text-[11px] text-slate-500">
                <div>آخر تحديث للأسعار: {priceDateAr}</div>
                <div className="font-bold text-slate-800">engpvjo.com</div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl">
                <div className="text-[10px] text-slate-600">القدرة الصناعية</div>
                <div dir="ltr" className="font-mono-num text-base font-extrabold text-slate-950">
                  {props.systemSizeKwp >= 1000
                    ? `${formatNumber(props.systemSizeKwp / 1000, 2)} MWp`
                    : `${formatNumber(props.systemSizeKwp, 1)} kWp`}
                </div>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <div className="text-[10px] text-slate-600">EPC التقديري الكلي</div>
                <div className="font-mono-num text-base font-extrabold text-slate-950">
                  {formatJod(props.epcCapexJod)} د.أ
                </div>
              </div>
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                <div className="text-[10px] text-emerald-700">الوفورات السنوية</div>
                <div className="font-mono-num text-base font-extrabold text-emerald-800">
                  {formatJod(props.effectiveAnnualSavingsJod)} د.أ
                </div>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <div className="text-[10px] text-slate-600">IRR / الاسترداد</div>
                <div className="font-mono-num text-base font-extrabold text-slate-950">
                  {props.sensitivity.baseline.irrPct ?? '—'}% · {props.sensitivity.baseline.paybackYears ?? '—'} سنة
                </div>
              </div>
            </div>
          </section>

          {/* 2. Hourly Load Profile Analysis */}
          <section className="space-y-3 border-b border-slate-200 pb-5 break-after-page">
            <h3 className="font-display text-sm font-extrabold text-slate-900">
              2. تحليل ملف الحمل التفصيلي (Load Factor &amp; Base Load)
            </h3>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <svg viewBox="0 0 640 115" className="w-full h-28" role="img" aria-label="منحنى الحمل ساعة بساعة مقابل الإنتاج الشمسي">
                <line x1="16" y1="96" x2="620" y2="96" stroke="#94a3b8" strokeWidth="1" />
                <polyline fill="none" stroke="#0f172a" strokeWidth="2.5" points={loadPolyline} />
                <polyline fill="none" stroke="#d97706" strokeWidth="2.5" strokeDasharray="5 3" points={solarPolyline} />
                <text x="20" y="14" fontSize="10" fill="#0f172a" fontWeight="700">— حمل المصنع النموذجي</text>
                <text x="170" y="14" fontSize="10" fill="#b45309" fontWeight="700">-- منحنى الإنتاج الشمسي</text>
              </svg>
            </div>
            <p className="leading-relaxed">
              <strong>معامل الحمل (LF = {props.deepDive.loadFactor.toFixed(2)}):</strong> {props.deepDive.loadFactorNoteAr}
            </p>
            <p className="leading-relaxed">
              <strong>الحمل الأساسي الليلي:</strong> {props.deepDive.baseLoadBatteryNoteAr}
            </p>
          </section>

          {/* 3. Power Quality Study */}
          <section className="space-y-2 border-b border-slate-200 pb-5">
            <h3 className="font-display text-sm font-extrabold text-slate-900">
              3. دراسة جودة الطاقة والتدفق العكسي والتوافقيات
            </h3>
            <p>• <strong>PF الحالي / بعد الشمسي:</strong> {props.powerQuality.powerFactor.toFixed(2)} → {props.powerQuality.postSolarPf.toFixed(2)} · {props.powerQuality.pfRecommendationAr}</p>
            <p>• <strong>التدفق العكسي (Reverse Power Flow):</strong> {props.deepDive.reversePowerFlowMessageAr}</p>
            <p>• <strong>التوافقية وAHF:</strong> {props.deepDive.ahfMessageAr || props.powerQuality.harmonicsNoteAr}</p>
          </section>

          {/* 4. Preliminary Engineering Design (SLD) */}
          <section className="space-y-2 border-b border-slate-200 pb-5 break-after-page">
            <h3 className="font-display text-sm font-extrabold text-slate-900">
              4. التصميم الهندسي الكامل — مخطط أحادي الخط مبدئي (SLD)
            </h3>
            <svg viewBox="0 0 680 96" className="w-full h-24 bg-slate-50 border border-slate-200 rounded-xl p-1" role="img" aria-label="SLD صناعي">
              <rect x="10" y="22" width="110" height="52" rx="8" fill="#fef3c7" stroke="#d97706" strokeWidth="2" />
              <text x="65" y="45" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a">PV Array</text>
              <text x="65" y="61" textAnchor="middle" fontSize="9.5" fill="#78350f">{formatNumber(props.systemSizeKwp, 1)} kWp</text>
              <line x1="120" y1="48" x2="152" y2="48" stroke="#334155" strokeWidth="2" />
              <rect x="152" y="22" width="110" height="52" rx="8" fill="#f1f5f9" stroke="#334155" strokeWidth="2" />
              <text x="207" y="45" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0f172a">SPD + AFCI</text>
              <text x="207" y="61" textAnchor="middle" fontSize="9" fill="#475569">Type 1+2 / Zero Exp</text>
              <line x1="262" y1="48" x2="294" y2="48" stroke="#334155" strokeWidth="2" />
              <rect x="294" y="22" width="110" height="52" rx="8" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2" />
              <text x="349" y="45" textAnchor="middle" fontSize="10" fontWeight="700" fill="#0f172a">Inverters</text>
              <text x="349" y="61" textAnchor="middle" fontSize="9.5" fill="#0c4a6e">{formatNumber(props.inverterAcKw, 1)} kW AC</text>
              <line x1="404" y1="48" x2="436" y2="48" stroke="#334155" strokeWidth="2" />
              <rect x="436" y="22" width="116" height="52" rx="8" fill="#dcfce7" stroke="#059669" strokeWidth="2" />
              <text x="494" y="45" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#0f172a">
                {props.deepDive.requiresMvInfrastructure ? 'MV 11kV + Diff.' : 'ACB + APFC/AHF'}
              </text>
              <text x="494" y="61" textAnchor="middle" fontSize="9" fill="#065f46">
                {props.deepDive.requiresMvInfrastructure ? 'Step-up Trafo' : 'PF ≥ 0.92'}
              </text>
              <line x1="552" y1="48" x2="582" y2="48" stroke="#334155" strokeWidth="2" />
              <rect x="582" y="22" width="88" height="52" rx="8" fill="#0f172a" />
              <text x="626" y="45" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#fff">{props.utilityId}</text>
              <text x="626" y="61" textAnchor="middle" fontSize="9" fill="#fbbf24">{props.transformer.totalTransformerKva} kVA</text>
            </svg>
          </section>

          {/* 5. Structural & Wind */}
          <section className="space-y-1.5 border-b border-slate-200 pb-4">
            <h3 className="font-display text-sm font-extrabold text-slate-900">5. تحليل الإنشاءات والرياح والتربة</h3>
            <p>• {props.roofAndWind.roofLabelAr} — ضغط الرياح: <strong>{props.roofAndWind.windPressureNM2} N/m²</strong> · {props.roofAndWind.windAlertAr}</p>
            {props.deepDive.soilBearingNoteAr && <p>• {props.deepDive.soilBearingNoteAr}</p>}
          </section>

          {/* 6. Financial Feasibility & Sensitivity */}
          <section className="space-y-2 border-b border-slate-200 pb-4">
            <h3 className="font-display text-sm font-extrabold text-slate-900">6. الجدوى المالية المتقدمة وتحليل الحساسية</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {props.sensitivity.scenarios.map((sc) => (
                <div key={sc.id} className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="font-bold text-[11px]">{sc.labelAr}</div>
                  <div className="font-mono-num text-[11px] text-emerald-800 font-bold">IRR: {sc.irrPct ?? '—'}%</div>
                  <div className="font-mono-num text-[10px]">NPV: {formatJod(sc.npvJod)} د.أ</div>
                </div>
              ))}
            </div>
          </section>

          {/* 7. 25-Year O&M Plan */}
          <section className="space-y-1.5 border-b border-slate-200 pb-4">
            <h3 className="font-display text-sm font-extrabold text-slate-900">7. خطة الصيانة التشغيلية (O&amp;M Plan — 25 سنة)</h3>
            <p>
              • فقد الاتساخ المعتمد: <strong>{props.deepDive.soilingLossPct}%</strong> سنوياً. {props.deepDive.harshEnvNoteAr || 'تنظيف دوري كل 2–3 أشهر وفحص حراري بالأشعة تحت الحمراء سنوياً للوحات والوصلات.'}
            </p>
            <p>• مراقبة آنية عبر SCADA / Modbus TCP، فحص التأريض وموانع الصواعق سنوياً، واستبدال وقائي للعواكس أو مراوحها عند العام 12–15.</p>
          </section>

          {/* 8. Legal & Regulatory */}
          <section className="space-y-1.5 border-b border-slate-200 pb-4">
            <h3 className="font-display text-sm font-extrabold text-slate-900">8. الامتثال القانوني والتنظيمي (EMRC / الدفاع المدني / قانون العمل)</h3>
            <p>• {props.emrc.advancedStudiesHeadlineAr} — {props.emrc.advancedStudiesDetailAr}</p>
            <p>• {props.deepDive.civilDefenseOhsNoteAr}</p>
          </section>

          {/* 9. Preliminary BOQ */}
          <section className="space-y-2 border-b border-slate-200 pb-4">
            <h3 className="font-display text-sm font-extrabold text-slate-900">9. قائمة الكميات والأسعار التقديرية (Preliminary BOQ)</h3>
            <table className="w-full text-right border border-slate-200 border-collapse">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-200">
                  <th className="py-1.5 px-3 font-extrabold">البند</th>
                  <th className="py-1.5 px-3 font-extrabold">الضريبة</th>
                  <th className="py-1.5 px-3 font-extrabold">التقدير (د.أ)</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-slate-100">
                  <td className="py-1.5 px-3">الألواح + العواكس + الهيكل + الكوابل ({formatNumber(props.systemSizeKwp, 1)} kWp)</td>
                  <td className="py-1.5 px-3">ألواح وعواكس 0% · هيكل وكوابل 16%</td>
                  <td className="py-1.5 px-3 font-mono-num font-bold">{formatJod(basePvCost)}</td>
                </tr>
                {props.deepDive.ahfCostJod > 0 && (
                  <tr className="border-b border-slate-100">
                    <td className="py-1.5 px-3">مرشح توافقيات نشط (Active Harmonic Filter - AHF)</td>
                    <td className="py-1.5 px-3">16%</td>
                    <td className="py-1.5 px-3 font-mono-num font-bold">{formatJod(props.deepDive.ahfCostJod)}</td>
                  </tr>
                )}
                {props.deepDive.mvInfrastructureCostJod > 0 && (
                  <tr className="border-b border-slate-100">
                    <td className="py-1.5 px-3">خلايا ربط MV 11kV + محول رفع + حماية Distance/Differential</td>
                    <td className="py-1.5 px-3">16%</td>
                    <td className="py-1.5 px-3 font-mono-num font-bold">{formatJod(props.deepDive.mvInfrastructureCostJod)}</td>
                  </tr>
                )}
                <tr className="border-b border-slate-100">
                  <td className="py-1.5 px-3">الدراسات الهندسية والترخيص ({props.utilityId} / EMRC)</td>
                  <td className="py-1.5 px-3">—</td>
                  <td className="py-1.5 px-3 font-mono-num font-bold">
                    {formatJod(props.emrc.estimatedStudiesCostAvgJod + props.emrc.estimatedPermittingFeesJod)}
                  </td>
                </tr>
                <tr className="bg-amber-50/70 font-extrabold">
                  <td className="py-2 px-3">الإجمالي التقديري قبل الكشف الميداني</td>
                  <td className="py-2 px-3">±15%</td>
                  <td className="py-2 px-3 font-mono-num">{formatJod(props.epcCapexJod)}</td>
                </tr>
              </tbody>
            </table>
          </section>

          {/* 10. Technical Annexes + Disclaimer */}
          <section className="space-y-3">
            <h3 className="font-display text-sm font-extrabold text-slate-900">10. الملاحق الفنية (المواصفات المرجعية المقترحة)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <strong>ألواح شمسية (N-Type TOPCon 580–650W):</strong> كفاءة ≥ 22.3%، معامل حرارة -0.29%/°C، شهادة IEC 61215 / 61730، ضمان أداء خطي 25–30 سنة (مصنّعون ذوو ملاءة BNEF Tier 1 مثل Jinko / LONGi / JA Solar / Trina).
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <strong>عاكسات صناعية (مدرجة في NEPCO Approved Inverters List):</strong> THD &lt; 3%، حماية IP66، Anti-Islanding، تحكم بالقدرة غير الفعالة (Reactive Power &gt; 30 kW)، SPD Type 2 مدمج، AFCI، اتصال Modbus/TCP.
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <strong>الكوابل والحماية الدنيا (BOQ):</strong> {MINIMUM_BOQ_SPECS_AR.dcCable} · {MINIMUM_BOQ_SPECS_AR.spdAndBreakers}
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <strong>هياكل التركيب والتأريض:</strong> {MINIMUM_BOQ_SPECS_AR.mounting} · {MINIMUM_BOQ_SPECS_AR.earthing}
              </div>
            </div>

            <div className="p-3 bg-amber-50 border border-amber-300 rounded-lg text-[11px] text-amber-950 leading-relaxed">
              <strong>تحذير التظليل الجزئي:</strong> {SHADING_3D_WARNING_AR}
            </div>

            <div className="p-4 bg-slate-100 border border-slate-300 rounded-xl space-y-2 text-[11px] leading-relaxed">
              <p>
                <strong>الإشراف الهندسي:</strong> م. مؤمنة أحمد العليمات — بكالوريوس هندسة صناعية | ماجستير هندسة طاقة متجددة | نقابة المهندسين الأردنيين.
              </p>
              <div>
                <strong>المتطلبات التنظيمية الملزمة قبل التنفيذ ({props.utilityId} / EMRC / NEPCO):</strong>
                <ol className="list-decimal pr-5 mt-1 space-y-0.5">
                  <li>الكشف الميداني والفحص الإنشائي (خاصة لأسطح الساندويش بانل) بواسطة مهندس مسجل في نقابة المهندسين الأردنيين</li>
                  <li>دراسة انسياب الأحمال (Load Flow) ودوائر القصر (Short Circuit) للمشاريع &gt; 500 kW</li>
                  <li>التحقق من إدراج العواكس في قائمة NEPCO Approved Inverters List ومتطلبات معامل القدرة للمشاريع &gt; 30 kW</li>
                  <li>مقاومة التأريض ≤ 5 أوم (أو 10 أوم حسب مواصفات {props.utilityId}) والموافقة الرسمية على الربط وصافي الفوترة</li>
                </ol>
              </div>
              <div className="p-3 bg-amber-50 border border-amber-400 rounded-lg text-amber-950">
                <strong className="text-slate-900 block mb-0.5">إخلاء مسؤولية هندسي:</strong>
                {MANDATORY_ENGINEERING_DISCLAIMER_AR}
              </div>
              <p>
                قد تختلف التكلفة التقديرية النهائية بنسبة <strong>±15%</strong> حسب ظروف الموقع الفعلية وأسعار التوريد.
              </p>
            </div>
          </section>

          <div className="no-print flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
            <span className="text-slate-600">م. مؤمنة أحمد العليمات · 0770795947 · moamenah1995@gmail.com</span>
            <button
              type="button"
              onClick={() => {
                props.onClose();
                props.onRequestFeasibilityStudy();
              }}
              className="px-4 py-2 text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-lg cursor-pointer"
            >
              طلب دراسة جدوى هندسية ومالية شاملة
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
