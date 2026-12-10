import React, { useState } from 'react';
import {
  ArrowLeft,
  Calculator,
  CheckCircle2,
  Compass,
  Database,
  Gauge,
  Percent,
  Phone,
  ShieldCheck,
  Sun,
  TrendingDown,
  Zap,
} from 'lucide-react';
import { SECTOR_OPTIONS } from '../data/jordanSolarData';
import {
  CalculatorInput,
  FullSolarFeasibilityResult,
  formatJod,
  formatNumber,
  getTariffBracketBreakdown,
} from '../utils/calculatorEngine';
import { EngineeringEquationsBreakdown } from './EngineeringEquationsBreakdown';
import { EngineeringDesignAssumptions } from './EngineeringDesignAssumptions';
import { PvgisGovernorateIrradianceTable } from './PvgisGovernorateIrradianceTable';
import { TariffMethodologySection } from './TariffMethodologySection';
import { EquipmentSpecsAndProtection } from './EquipmentSpecsAndProtection';
import { SensitivityAnalysisMatrix } from './SensitivityAnalysisMatrix';
import { UtilityConstraintsComparison } from './UtilityConstraintsComparison';
import { SiteEnvironmentalChecklist } from './SiteEnvironmentalChecklist';
import {
  JordanLicensingProcedureSection,
  JordanMarketGuideSection,
} from './JordanMarketAndLicensingGuide';
import { GovernorateGhiPshComparisonChart } from './GovernorateGhiPshComparisonChart';
import { HomeownerMarketGuideSection } from './HomeownerMarketGuideSection';

type ReferenceTabId = 'engineers' | 'licensing' | 'clients';

interface MethodologyPageProps {
  input: CalculatorInput;
  result: FullSolarFeasibilityResult;
  onOpenCalculator: () => void;
}

export const MethodologyPage: React.FC<MethodologyPageProps> = ({
  input,
  result,
  onOpenCalculator,
}) => {
  const [activeTab, setActiveTab] = useState<ReferenceTabId>('engineers');
  const tariffBreakdown = getTariffBracketBreakdown(result.monthlyKwh, input.sector);
  const sectorLabel =
    SECTOR_OPTIONS.find((s) => s.id === input.sector)?.labelAr ?? 'القطاع السكني';

  const annualBillWithoutSolar = Math.round(result.monthlyBillJod * 12);
  const annualBillWithSolar = Math.round(result.postSolarMonthlyBillJod * 12);
  const year1TotalWithoutSolar = annualBillWithoutSolar;
  const year1NetSavings = result.annualSavingsJod;
  const twentyFiveYearWithoutSolar =
    result.cashFlow25Years[result.cashFlow25Years.length - 1]?.cumulativeCostWithoutSolarJod ??
    annualBillWithoutSolar * 25;
  const twentyFiveYearWithSolar =
    result.cashFlow25Years[result.cashFlow25Years.length - 1]?.cumulativeCostWithSolarJod ??
    result.estimatedCostAvgJod + annualBillWithSolar * 25;

  return (
    <section dir="rtl" className="py-10 sm:py-14 bg-slate-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Page Header */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-700">
              <Calculator className="w-4 h-4" aria-hidden="true" />
              <span>المرجع الهندسي · الشفافية الفنية ومنهجية الحساب (IEC 61724)</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
              الأسس الهندسية لمنظومة «شمسنا الأردن» ومنهجية الحساب
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              تعتمد تقديرات منصتنا على نماذج فيزيائية دقيقة ومعايير دولية (
              <span dir="ltr" className="font-mono-num font-bold text-slate-800">IEC 61724</span>
              )، مع تكييفها للظروف المناخية الأردنية وربطها مباشرة بقيم منظومتك الحالية لمحافظة{' '}
              <strong className="text-slate-900">{result.governorate.nameAr}</strong>.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenCalculator}
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>تعديل القيم في الحاسبة</span>
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Interactive Role-Based Tabs (Engineers · Licensing · Clients) */}
        <div
          role="tablist"
          aria-label="أقسام المرجع الهندسي ودليل السوق"
          className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white border border-slate-200 rounded-2xl"
        >
          {(
            [
              {
                id: 'engineers',
                label: '1. للمهندسين: المنهجية والبيانات الفنية',
              },
              {
                id: 'licensing',
                label: '2. إجراءات الربط والترخيص والشركات',
              },
              {
                id: 'clients',
                label: '3. للعملاء: دليل الأسعار والجودة المبسط',
              },
            ] as Array<{ id: ReferenceTabId; label: string }>
          ).map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 min-w-[200px] px-4 py-3 text-xs sm:text-sm font-extrabold rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === 'engineers' && (
          <div className="space-y-8">
        {/* Section 1 Heading */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div>
              <span className="text-xs font-extrabold text-amber-700">
                القسم الأول · عمود المصداقية التقنية
              </span>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                القسم الأول: الأسس الهندسية والمنهجية الحسابية (للمهندسين والخبراء)
              </h2>
            </div>
            <span className="text-xs text-slate-500">
              تدقيق ومراجعة: <strong className="text-slate-900">م. مؤمنة أحمد العليمات</strong>
            </span>
          </div>

          {/* 4 Pillars of Scientific Methodology */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="font-extrabold text-slate-900">1. مصادر البيانات الأساسية</div>
              <ul className="space-y-1.5 text-slate-700 leading-relaxed">
                <li>• بيانات الإشعاع الشمسي من <strong className="font-mono-num">PVGIS 5.3</strong> (المفوضية الأوروبية).</li>
                <li>• تحديثات دورية من <strong className="font-mono-num">Global Solar Atlas</strong> وتعرفة <strong className="font-mono-num">EMRC</strong>.</li>
                <li>• متوسطات لا تقل عن <strong className="font-mono-num">10 سنوات</strong> لكل موقع · <strong className="text-emerald-800">آخر تحديث: ديسمبر 2026</strong>.</li>
              </ul>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="font-extrabold text-slate-900">2. المعادلات الفيزيائية والحسابية</div>
              <ul className="space-y-1.5 text-slate-700 leading-relaxed font-mono-num" dir="ltr">
                <li>• E_daily = P_peak × PR × H_sun</li>
                <li>• E_annual = E_daily × 365</li>
                <li>• P_system = (E_daily × SF) / (H_sun × PR)</li>
                <li>• N_panels = (P_system × 1000) / P_panel</li>
              </ul>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="font-extrabold text-slate-900">3. عوامل التصحيح المطبقة</div>
              <ul className="space-y-1 text-slate-700 leading-relaxed">
                <li>• Performance Ratio: <strong className="font-mono-num">0.78</strong> (افتراضي، قابل للتعديل)</li>
                <li>• معامل الحرارة: <strong dir="ltr" className="font-mono-num">-0.4%/°C</strong></li>
                <li>• الغبار <strong className="font-mono-num">5%</strong> · عدم التطابق <strong className="font-mono-num">2%</strong> · الكابلات <strong className="font-mono-num">2%</strong></li>
              </ul>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="font-extrabold text-slate-900">4. التحقق والتدقيق</div>
              <ul className="space-y-1.5 text-slate-700 leading-relaxed">
                <li>• تُراجع الحسابات من قبل <strong>م. مؤمنة أحمد العليمات</strong>.</li>
                <li>• مقارنة النتائج مع مشاريع منفذة فعلياً بالأردن.</li>
                <li>• تحديث دوري للافتراضات بناءً على البيانات الواقعية.</li>
              </ul>
            </div>
          </div>
        </div>

        {/* 1. Mathematical Model Banner */}
        <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-8 space-y-5 border border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-amber-400 text-sm sm:text-base font-extrabold">
                <Sun className="w-4 h-4 shrink-0" aria-hidden="true" />
                <h3>1. المعادلات الرياضية المستخدمة (Mathematical Model)</h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-300">
                نعتمد في حساباتنا على النموذج الفيزيائي التالي لتقدير الإنتاج اليومي والطاقة السنوية:
              </p>
            </div>
            <span className="text-xs text-slate-300">
              مصدر الإشعاع: <strong className="font-mono-num text-white">PVGIS 5.3 / Global Solar Atlas</strong>
            </span>
          </div>

          <div
            dir="ltr"
            className="bg-slate-950/85 border border-slate-700 rounded-xl p-5 sm:p-6 space-y-4"
          >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-left">
              <div className="bg-slate-900/90 border border-slate-800 rounded-lg px-4 py-3 space-y-1">
                <div className="font-mono-num text-base sm:text-xl font-extrabold text-amber-400 tracking-wide">
                  E_daily = P_peak × PR × H_sun
                </div>
                <div className="font-mono-num text-xs text-slate-300 tabular-nums">
                  {formatNumber(result.systemSizeKwp, 1)} kWp × {result.performanceRatio} × {formatNumber(result.governorate.psh, 1)} h ={' '}
                  <strong className="text-emerald-400">
                    {formatNumber(result.systemSizeKwp * result.performanceRatio * result.governorate.psh, 1)} kWh/day
                  </strong>
                </div>
              </div>

              <div className="bg-slate-900/90 border border-slate-800 rounded-lg px-4 py-3 space-y-1">
                <div className="font-mono-num text-base sm:text-xl font-extrabold text-amber-400 tracking-wide">
                  E_annual = E_daily × 365
                </div>
                <div className="font-mono-num text-xs text-slate-300 tabular-nums">
                  {formatNumber(result.systemSizeKwp * result.performanceRatio * result.governorate.psh, 1)} kWh/day × 365 ≈{' '}
                  <strong className="text-emerald-400">
                    {formatJod(result.annualGenerationKwh)} kWh/year
                  </strong>
                </div>
              </div>
            </div>

            <div dir="rtl" className="pt-3 border-t border-slate-800 space-y-2 text-right">
              <div className="text-xs font-extrabold text-slate-200">حيث:</div>
              <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-xs sm:text-[13px] text-slate-300 leading-relaxed">
                <li>
                  • <strong dir="ltr" className="font-mono-num text-amber-300">E_daily:</strong>{' '}
                  الطاقة المنتجة يومياً (<span dir="ltr" className="font-mono-num">kWh/day</span>) — حالياً{' '}
                  <strong dir="ltr" className="font-mono-num text-white">
                    {formatNumber(result.systemSizeKwp * result.performanceRatio * result.governorate.psh, 1)} kWh/day
                  </strong>.
                </li>
                <li>
                  • <strong dir="ltr" className="font-mono-num text-amber-300">P_peak:</strong>{' '}
                  القدرة المركبة للنظام الشمسي (<span dir="ltr" className="font-mono-num">kWp</span>) — حالياً{' '}
                  <strong dir="ltr" className="font-mono-num text-white">{formatNumber(result.systemSizeKwp, 1)} kWp</strong>.
                </li>
                <li>
                  • <strong dir="ltr" className="font-mono-num text-amber-300">H_sun:</strong>{' '}
                  متوسط ساعات الذروة الشمسية (<span dir="ltr" className="font-mono-num">Peak Sun Hours - PSH</span>) للموقع المحدد بناءً على بيانات{' '}
                  <strong dir="ltr" className="font-mono-num text-white">PVGIS 5.3</strong> ({formatNumber(result.governorate.psh, 1)} ساعة/يوم لمحافظة {result.governorate.nameAr}).
                </li>
                <li>
                  • <strong dir="ltr" className="font-mono-num text-amber-300">PR:</strong>{' '}
                  نسبة الأداء (<span dir="ltr" className="font-mono-num">Performance Ratio</span>)، وهي العامل الأهم في الدقة (الحالية{' '}
                  <strong dir="ltr" className="font-mono-num text-emerald-400">{result.performanceRatio}</strong> أو {Math.round(result.performanceRatio * 100)}%).
                </li>
              </ul>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 space-y-1">
              <div className="text-slate-400 flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                <span>PSH المستخدمة ({result.governorate.nameAr})</span>
              </div>
              <div className="font-mono-num text-lg font-extrabold text-white">
                {formatNumber(result.governorate.psh, 1)} ساعة/يوم
              </div>
              <div className="text-[11px] text-slate-400">
                إشعاع سنوي {formatJod(result.governorate.avgAnnualIrradianceKwhM2)} kWh/m²
              </div>
            </div>

            <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 space-y-1">
              <div className="text-slate-400 flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                <span>معامل الأداء (PR)</span>
              </div>
              <div className="font-mono-num text-lg font-extrabold text-emerald-400">
                {Math.round(result.performanceRatio * 100)}% ({result.performanceRatio})
              </div>
              <div className="text-[11px] text-slate-400">
                أساسي {result.thermalPrBreakdown.baseSystemPrPct}% − ظلال {result.shadingLossPct}% · فقد حرارة الصيف ({result.thermalPrBreakdown.cellSummerMaxTempC}°C): {result.thermalPrBreakdown.summerPeakThermalLossPct}%
              </div>
            </div>

            <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 space-y-1">
              <div className="text-slate-400 flex items-center gap-1.5">
                <TrendingDown className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                <span>معدل التدهور السنوي</span>
              </div>
              <div className="font-mono-num text-lg font-extrabold text-white">
                {formatNumber(result.annualDegradationRatePct, 1)}% / سنة
              </div>
              <div className="text-[11px] text-slate-400">
                كفاءة الألواح في السنة 25: {formatNumber(result.year25EfficiencyPct, 1)}%
              </div>
            </div>

            <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 space-y-1">
              <div className="text-slate-400 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                <span>سعر الكهرباء المستخدم</span>
              </div>
              <div className="font-mono-num text-lg font-extrabold text-white">
                {Math.round(result.effectiveTariffJodPerKwh * 1000)} فلس/kWh
              </div>
              <div className="text-[11px] text-slate-400">
                {sectorLabel} · تصدير {Math.round(result.exportTariffJodPerKwh * 1000)} فلس
              </div>
            </div>
          </div>

          <div className="bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
            <span>
              <strong className="text-amber-300">{result.marketPriceIndex.labelAr}</strong> ({result.marketPriceIndex.indexCode}): تسعير الألواح {result.marketPriceIndex.pvBenchmarkJodPerWp} د.أ/Wp · العاكس {result.marketPriceIndex.inverterBenchmarkJodPerKw} د.أ/kW
            </span>
            <span className="text-slate-400">الأسعار المعروضة تقديرات هندسية أولية</span>
          </div>
        </div>

        {/* 2. Performance Ratio (PR) Breakdown Table */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5 max-w-3xl">
              <div className="flex items-center gap-2 text-slate-900">
                <Gauge className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                <h3 className="font-display text-base sm:text-lg font-extrabold">
                  2. تفصيل نسبة الأداء (<span dir="ltr" className="font-mono-num">Performance Ratio - PR</span>)
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                في منصتنا، نستخدم قيمة <strong dir="ltr" className="font-mono-num text-slate-900">PR</strong> افتراضية تبلغ{' '}
                <strong dir="ltr" className="font-mono-num text-emerald-800">0.78 (78%)</strong> للأنظمة المتصلة بالشبكة (
                <span dir="ltr" className="font-mono-num">On-Grid</span>) في الأردن، وهي قيمة واقعية ومحفوظة تأخذ بعين الاعتبار مجموع الخسائر التالية:
              </p>
            </div>
            <div className="text-xs text-slate-600 font-mono-num tabular-nums">
              PR الفعلي لمحاكاتك الحالية:{' '}
              <strong dir="ltr" className="text-emerald-800">
                {result.performanceRatio} ({Math.round(result.performanceRatio * 100)}%)
              </strong>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs sm:text-sm text-right border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                  <th className="py-3 px-4 font-extrabold">نوع الخسارة (Loss Factor)</th>
                  <th className="py-3 px-4 font-extrabold whitespace-nowrap">النسبة التقديرية</th>
                  <th className="py-3 px-4 font-extrabold">المبرر الهندسي</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                <tr className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-900">
                    خسائر الحرارة (<span dir="ltr" className="font-mono-num text-xs text-slate-600">Temperature Losses</span>)
                  </td>
                  <td dir="ltr" className="py-3 px-4 font-mono-num tabular-nums font-bold text-rose-700 text-right whitespace-nowrap">
                    6% - 8%
                  </td>
                  <td className="py-3 px-4 leading-relaxed">
                    معامل حرارة الألواح (<span dir="ltr" className="font-mono-num font-semibold">-0.35%/°C</span>) وارتفاع درجات الحرارة صيفاً في الأردن.
                  </td>
                </tr>

                <tr className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-900">
                    خسائر الغبار والأوساخ (<span dir="ltr" className="font-mono-num text-xs text-slate-600">Soiling Losses</span>)
                  </td>
                  <td dir="ltr" className="py-3 px-4 font-mono-num tabular-nums font-bold text-amber-800 text-right whitespace-nowrap">
                    4% - 6%
                  </td>
                  <td className="py-3 px-4 leading-relaxed">
                    طبيعة المناخ الجاف في الأردن وتراكم الغبار (يعتمد على موقع التنظيف).
                  </td>
                </tr>

                <tr className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-900">
                    خسائر العاكس (<span dir="ltr" className="font-mono-num text-xs text-slate-600">Inverter Efficiency</span>)
                  </td>
                  <td dir="ltr" className="py-3 px-4 font-mono-num tabular-nums font-bold text-slate-900 text-right whitespace-nowrap">
                    2% - 3%
                  </td>
                  <td className="py-3 px-4 leading-relaxed">
                    كفاءة تحويل <span dir="ltr" className="font-mono-num">DC</span> إلى <span dir="ltr" className="font-mono-num">AC</span> (<span dir="ltr" className="font-mono-num font-semibold">Euro Efficiency ~97.5%</span>).
                  </td>
                </tr>

                <tr className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-900">
                    خسائر الكابلات والتوصيلات (<span dir="ltr" className="font-mono-num text-xs text-slate-600">Wiring &amp; Connection</span>)
                  </td>
                  <td dir="ltr" className="py-3 px-4 font-mono-num tabular-nums font-bold text-slate-900 text-right whitespace-nowrap">
                    1.5% - 2%
                  </td>
                  <td className="py-3 px-4 leading-relaxed">
                    المقاومة الكهربائية في كابلات <span dir="ltr" className="font-mono-num">DC</span> و <span dir="ltr" className="font-mono-num">AC</span>.
                  </td>
                </tr>

                <tr className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-4 font-bold text-slate-900">
                    عدم التطابق والظل الجزئي (<span dir="ltr" className="font-mono-num text-xs text-slate-600">Mismatch &amp; Shading</span>)
                  </td>
                  <td dir="ltr" className="py-3 px-4 font-mono-num tabular-nums font-bold text-slate-900 text-right whitespace-nowrap">
                    1% - 2%
                  </td>
                  <td className="py-3 px-4 leading-relaxed">
                    فروقات طفيفة بين الألواح أو ظلال عابرة.
                  </td>
                </tr>
              </tbody>
              <tfoot>
                <tr className="bg-slate-900 text-white border-t border-slate-800">
                  <td className="py-3.5 px-4 font-extrabold">الإجمالي التقريبي للخسائر</td>
                  <td dir="ltr" className="py-3.5 px-4 font-mono-num tabular-nums font-extrabold text-amber-400 text-right whitespace-nowrap">
                    ~22%
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-emerald-300">
                    مما يترك أداء فعلي بنسبة <span dir="ltr" className="font-mono-num font-extrabold">78%</span>.
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* 3. Optimal Tilt Angles Table */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5 max-w-3xl">
              <div className="flex items-center gap-2 text-slate-900">
                <Compass className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                <h3 className="font-display text-base sm:text-lg font-extrabold">
                  3. زوايا الميل المثلى (<span dir="ltr" className="font-mono-num">Optimal Tilt Angles</span>)
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                تم احتساب الزوايا المثلى لزيادة الإنتاج السنوي بناءً على خط العرض الجغرافي (
                <span dir="ltr" className="font-mono-num">Latitude</span>) لكل محافظة:
              </p>
            </div>
            <div className="text-xs text-slate-600 font-mono-num tabular-nums">
              محافظة {result.governorate.nameAr}:{' '}
              <strong dir="ltr" className="text-slate-900">
                {result.governorate.lat.toFixed(1)}° N · زاوية سنوية {result.tiltDeg}°
              </strong>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs sm:text-sm text-right border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                  <th className="py-3 px-4 font-extrabold">المحافظة</th>
                  <th className="py-3 px-4 font-extrabold whitespace-nowrap">خط العرض (Approx.)</th>
                  <th className="py-3 px-4 font-extrabold whitespace-nowrap">زاوية الميل المثلى (سنوي)</th>
                  <th className="py-3 px-4 font-extrabold whitespace-nowrap">الاتجاه الأمثل (Azimuth)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {[
                  {
                    governoratesAr: 'إربد، جرش، عجلون (والمفرق)',
                    ids: ['irbid', 'jerash', 'ajloun', 'mafraq'],
                    latApprox: '32.5° N',
                    optimalTiltRange: '30° - 32°',
                    azimuthAr: '180° (جنوب حقيقي)',
                  },
                  {
                    governoratesAr: 'عمان، الزرقاء، البلقاء، مادبا',
                    ids: ['amman', 'zarqa', 'balqa', 'madaba'],
                    latApprox: '32.0° N',
                    optimalTiltRange: '28° - 30°',
                    azimuthAr: '180° (جنوب حقيقي)',
                  },
                  {
                    governoratesAr: 'الكرك، الطفيلة',
                    ids: ['karak', 'tafilah'],
                    latApprox: '31.0° N',
                    optimalTiltRange: '26° - 28°',
                    azimuthAr: '180° (جنوب حقيقي)',
                  },
                  {
                    governoratesAr: 'معان، العقبة',
                    ids: ['maan', 'aqaba'],
                    latApprox: '30.0° N',
                    optimalTiltRange: '24° - 26°',
                    azimuthAr: '180° (جنوب حقيقي)',
                  },
                ].map((row) => {
                  const isActiveRow = row.ids.includes(result.governorate.id);
                  return (
                    <tr
                      key={row.governoratesAr}
                      className={`transition-colors ${
                        isActiveRow ? 'bg-amber-50/70' : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {row.governoratesAr}
                        {isActiveRow && (
                          <span className="text-[11px] font-semibold text-amber-800 mr-2">
                            (نطاق {result.governorate.nameAr})
                          </span>
                        )}
                      </td>
                      <td dir="ltr" className="py-3 px-4 font-mono-num tabular-nums text-slate-800 text-right whitespace-nowrap">
                        {row.latApprox}
                      </td>
                      <td dir="ltr" className="py-3 px-4 font-mono-num tabular-nums font-extrabold text-emerald-800 text-right whitespace-nowrap">
                        {row.optimalTiltRange}
                      </td>
                      <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                        {row.azimuthAr}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-800 leading-relaxed">
            <strong className="text-slate-900">ملاحظة هندسية:</strong>{' '}
            في حال كان الهدف تعظيم الإنتاج الشتوي، يُفضّل زيادة الزاوية بمقدار{' '}
            <strong dir="ltr" className="font-mono-num text-amber-800">
              10° - 15°
            </strong>{' '}
            إذا كان هناك حاجة ومجال (مع التحقق من عدم تظليل الصفوف الخلفية ومقاومة أحمال الرياح).
          </div>
        </div>

        {/* 4. Solar Irradiance Data (GHI & PSH Summary from PVGIS 5.3 - 10-Year Average) */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5 max-w-3xl">
              <div className="flex items-center gap-2 text-slate-900">
                <Sun className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                <h3 className="font-display text-base sm:text-lg font-extrabold">
                  4. متوسطات الإشعاع الشمسي (<span dir="ltr" className="font-mono-num">PVGIS 5.3 · GHI &amp; PSH</span>)
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                متوسط الإشعاع الأفقي العالمي (<span dir="ltr" className="font-mono-num font-bold">GHI</span>) ومتوسط ساعات الذروة (
                <span dir="ltr" className="font-mono-num font-bold">PSH</span>) المستندة إلى{' '}
                <strong dir="ltr" className="font-mono-num text-slate-900">PVGIS 5.3</strong> (متوسط 10 سنوات) مع الملاحظات التصميمية لكل منطقة:
              </p>
            </div>
            <div className="text-xs text-slate-600 font-mono-num tabular-nums">
              قيمة موقعك ({result.governorate.nameAr}):{' '}
              <strong dir="ltr" className="text-amber-800">
                {formatJod(result.governorate.avgAnnualIrradianceKwhM2)} kWh/m² · {formatNumber(result.governorate.psh, 1)} PSH
              </strong>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs sm:text-sm text-right border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                  <th className="py-3 px-4 font-extrabold">المحافظة</th>
                  <th className="py-3 px-4 font-extrabold whitespace-nowrap">
                    الإشعاع الأفقي العالمي <span dir="ltr" className="font-mono-num">GHI</span> (<span dir="ltr" className="font-mono-num">kWh/m²/سنوياً</span>)
                  </th>
                  <th className="py-3 px-4 font-extrabold whitespace-nowrap">متوسط ساعات الذروة PSH (ساعة/يوم)</th>
                  <th className="py-3 px-4 font-extrabold whitespace-nowrap">التصنيف الإشعاعي</th>
                  <th className="py-3 px-4 font-extrabold">ملاحظات تصميمية</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {[
                  {
                    id: 'aqaba',
                    nameAr: 'العقبة',
                    ghiRange: '2150 - 2200',
                    pshRange: '5.9 - 6.0',
                    ratingAr: 'ممتاز جداً',
                    ratingTone: 'text-emerald-800',
                    designNoteAr: 'أعلى إشعاع، يتطلب مراعاة التآكل بسبب الرطوبة.',
                  },
                  {
                    id: 'maan',
                    nameAr: 'معان',
                    ghiRange: '2050 - 2100',
                    pshRange: '5.6 - 5.7',
                    ratingAr: 'ممتاز',
                    ratingTone: 'text-emerald-700',
                    designNoteAr: 'إشعاع ممتاز، درجات حرارة صيفية عالية (تأثير على PR).',
                  },
                  {
                    id: 'tafilah',
                    nameAr: 'الطفيلة',
                    ghiRange: '2000 - 2050',
                    pshRange: '5.5',
                    ratingAr: 'جيد جداً',
                    ratingTone: 'text-amber-800',
                    designNoteAr: 'ظروف مثالية للأنظمة الكبيرة.',
                  },
                  {
                    id: 'amman',
                    nameAr: 'عمان',
                    ghiRange: '1900 - 1950',
                    pshRange: '5.2 - 5.3',
                    ratingAr: 'جيد',
                    ratingTone: 'text-slate-800',
                    designNoteAr: 'غبار متوسط، يتطلب جدولة تنظيف دورية.',
                  },
                  {
                    id: 'irbid',
                    nameAr: 'إربد',
                    ghiRange: '1850 - 1900',
                    pshRange: '5.1 - 5.2',
                    ratingAr: 'جيد',
                    ratingTone: 'text-slate-800',
                    designNoteAr: 'أمطار شتوية أعلى (تنظيف طبيعي)، إشعاع أقل قليلاً.',
                  },
                ].map((row) => {
                  const isActiveRow = result.governorate.id === row.id;
                  return (
                    <tr
                      key={row.id}
                      className={`transition-colors ${
                        isActiveRow ? 'bg-amber-50/70' : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {row.nameAr}
                        {isActiveRow && (
                          <span className="text-[11px] font-semibold text-amber-800 mr-2">
                            (المحافظة المختارة)
                          </span>
                        )}
                      </td>
                      <td dir="ltr" className="py-3 px-4 font-mono-num tabular-nums font-bold text-slate-900 text-right whitespace-nowrap">
                        {row.ghiRange}
                      </td>
                      <td dir="ltr" className="py-3 px-4 font-mono-num tabular-nums font-extrabold text-amber-800 text-right whitespace-nowrap">
                        {row.pshRange}
                      </td>
                      <td className={`py-3 px-4 font-extrabold whitespace-nowrap ${row.ratingTone}`}>
                        {row.ratingAr}
                      </td>
                      <td className="py-3 px-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
                        {row.designNoteAr}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <p className="text-xs text-slate-500">
            للاطلاع على بيانات الإحداثيات والتفاصيل الشهرية لجميع محافظات المملكة الاثنتي عشرة، راجع{' '}
            <strong className="text-slate-800">القسم الثاني: قاعدة بيانات المحافظات الـ 12</strong> أدناه.
          </p>
        </div>

        {/* 1B. Full Core Engineering & Financial Equations (أ - د) */}
        <EngineeringEquationsBreakdown
          monthlyKwh={result.monthlyKwh}
          coverageTargetPct={result.coverageTargetPct}
          systemSizeKwp={result.systemSizeKwp}
          panelCount={result.panelCount}
          panelWattage={result.panelWattage}
          psh={result.governorate.psh}
          performanceRatio={result.performanceRatio}
          totalCostJod={result.estimatedCostAvgJod}
          annualGenerationKwh={result.annualGenerationKwh}
          annualSavingsJod={result.annualSavingsJod}
          annualOmCostJod={result.annualOmCostJod}
          paybackYears={result.paybackYears}
          roi25YearsPercentage={result.roi25YearsPercentage}
          effectiveTariffJodPerKwh={result.effectiveTariffJodPerKwh}
          pvBenchmarkJodPerWp={result.marketPriceIndex.pvBenchmarkJodPerWp}
          inverterBenchmarkJodPerKw={result.marketPriceIndex.inverterBenchmarkJodPerKw}
          inverterCapacityKw={result.inverterCapacityKw}
          batteryCostJod={result.batteryCostJod}
          gridFeesJod={result.gridConnectionFeeJod + result.threePhaseUpgradeCostJod}
          isOffGrid={result.systemArchitecture === 'off_grid'}
          isElevatedMounting={input.mountingType === 'elevated'}
        />

        {/* 1C. Engineering Design Assumptions (Tilt Latitude ± 10°, Azimuth 180°, -0.4%/°C, PR 0.75-0.80 & 12-Gov Temps) */}
        <EngineeringDesignAssumptions
          showGovernoratesClimateTable
          governorateNameAr={result.governorate.nameAr}
          assumptions={result.engineeringAssumptions}
        />

        {/* القسم الثاني: قاعدة بيانات المحافظات الـ 12 */}
        <div className="pt-2 space-y-4">
          <div className="border-b border-slate-200 pb-2">
            <span className="text-xs font-extrabold text-amber-700">القسم الثاني</span>
            <h2 className="font-display text-xl font-extrabold text-slate-900">
              قاعدة بيانات الإشعاع الشمسي لمحافظات الأردن الـ 12
            </h2>
          </div>
          <GovernorateGhiPshComparisonChart selectedGovernorateId={result.governorate.id} />
          <PvgisGovernorateIrradianceTable
            selectedGovernorateId={result.governorate.id}
            monthlyKwh={result.monthlyKwh}
            performanceRatio={result.performanceRatio}
          />
        </div>

        {/* دليل السوق الأردني والمعدات (مرجع تقني وتجاري) */}
        <div className="pt-2 space-y-4">
          <div className="border-b border-slate-200 pb-2">
            <span className="text-xs font-extrabold text-amber-700">القسم الثالث · مرجع تقني وتجاري</span>
            <h2 className="font-display text-xl font-extrabold text-slate-900">
              3. مواصفات المعدات المعتمدة والحد الأدنى للمواصفات الفنية (Minimum Technical Specs)
            </h2>
          </div>
          <EquipmentSpecsAndProtection
            systemSizeKwp={result.systemSizeKwp}
            panelCount={result.panelCount}
            panelWattage={result.panelWattage}
            inverterCapacityKw={result.inverterCapacityKw}
            tiltDeg={result.tiltDeg}
            designWindKmh={result.governorate.designWindKmh}
            isCoastalAqaba={result.governorate.isCoastalMarine}
            architecture={result.systemArchitecture}
            shadingLossPct={result.shadingLossPct}
          />
          <JordanMarketGuideSection />
        </div>

        {/* القسم الخامس: تحليل الجدوى الاقتصادية المتقدم */}
        <div className="pt-2 space-y-4">
          <div className="border-b border-slate-200 pb-2">
            <span className="text-xs font-extrabold text-amber-700">القسم الرابع · الجدوى والحساسية</span>
            <h2 className="font-display text-xl font-extrabold text-slate-900">
              منهجية وتحليل الجدوى الاقتصادية المتقدم (EMRC · IRR · NPV · الحساسية)
            </h2>
          </div>
          <TariffMethodologySection
            monthlyKwh={result.monthlyKwh}
            monthlyBillJod={result.monthlyBillJod}
            postSolarMonthlyBillJod={result.postSolarMonthlyBillJod}
            sector={input.sector}
            systemSizeKwp={result.systemSizeKwp}
            billingScheme={result.billingScheme}
            exportTariffJodPerKwh={result.exportTariffJodPerKwh}
          />
          <SensitivityAnalysisMatrix
            systemSizeKwp={result.systemSizeKwp}
            totalCostJod={result.estimatedCostAvgJod}
            annualGenerationKwh={result.annualGenerationKwh}
            annualSavingsJod={result.annualSavingsJod}
            annualOmCostJod={result.annualOmCostJod}
            paybackYears={result.paybackYears}
            dustLossPct={result.engineeringAssumptions.dustLossPct}
            performanceRatio={result.performanceRatio}
          />
        </div>
          </div>
        )}

        {activeTab === 'licensing' && (
          <div className="space-y-8">
            {/* إجراءات الربط والترخيص في الأردن */}
            <div className="space-y-4">
              <div className="border-b border-slate-200 pb-2">
                <span className="text-xs font-extrabold text-amber-700">دليل إجرائي وتنظيمي · EMRC</span>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  4. اشتراطات ودليل الربط على الشبكة مع (JEPCO · IDECO · EDCO)
                </h2>
              </div>
              <JordanLicensingProcedureSection selectedUtilityId={result.utility.id} />
              <UtilityConstraintsComparison
                selectedUtilityId={result.utility.id}
                systemSizeKwp={result.systemSizeKwp}
              />
            </div>

            {/* الاعتبارات البيئية والموقعية */}
            <div className="space-y-4">
              <div className="border-b border-slate-200 pb-2">
                <span className="text-xs font-extrabold text-amber-700">الدراسة الموقعية والصيانة</span>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  الاعتبارات البيئية والموقعية وخطة الصيانة الدورية
                </h2>
              </div>
              <SiteEnvironmentalChecklist
                requiredAreaM2={result.requiredAreaM2}
                panelCount={result.panelCount}
                shadingLossPct={result.shadingLossPct}
              />
            </div>
          </div>
        )}

        {activeTab === 'clients' && (
          <div className="space-y-8">
            <HomeownerMarketGuideSection onOpenCalculator={onOpenCalculator} />
            <JordanMarketGuideSection />
          </div>
        )}

        {/* 2. Comparison Table: بدون شمسي vs مع شمسي */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold text-amber-700">الأثر المالي المباشر</span>
              <h2 className="font-display text-xl font-extrabold text-slate-900">
                مقارنة التكلفة: بدون نظام شمسي مقابل مع نظام شمسي
              </h2>
            </div>
            <span className="font-mono-num text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5">
              توفير سنوي متوقع: {formatJod(year1NetSavings)} د.أ
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600 bg-slate-50">
                  <th className="py-3 px-4 font-bold">البند المالي</th>
                  <th className="py-3 px-4 font-bold text-rose-700">بدون شمسي</th>
                  <th className="py-3 px-4 font-bold text-emerald-800">مع شمسي (بعد التركيب)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-3.5 px-4 font-semibold text-slate-700">الفاتورة الشهرية</td>
                  <td className="py-3.5 px-4 font-mono-num font-bold text-rose-700">
                    {formatNumber(result.monthlyBillJod, 1)} د.أ/شهر
                  </td>
                  <td className="py-3.5 px-4 font-mono-num font-extrabold text-emerald-700">
                    {formatNumber(result.postSolarMonthlyBillJod, 1)} د.أ/شهر
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-semibold text-slate-700">فاتورة سنوية</td>
                  <td className="py-3.5 px-4 font-mono-num font-bold text-rose-700">
                    {formatJod(year1TotalWithoutSolar)} د.أ/سنة
                  </td>
                  <td className="py-3.5 px-4 font-mono-num font-extrabold text-emerald-700">
                    {formatJod(annualBillWithSolar)} د.أ/سنة{' '}
                    <span className="text-xs font-medium text-slate-500">
                      (قيمة بعد التركيب بتوفير {formatJod(year1NetSavings)} د.أ/سنة)
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-semibold text-slate-700">
                    إجمالي المصروفات خلال 25 سنة (شاملاً التركيب والصيانة)
                  </td>
                  <td className="py-3.5 px-4 font-mono-num font-bold text-rose-700">
                    {formatJod(twentyFiveYearWithoutSolar)} د.أ
                  </td>
                  <td className="py-3.5 px-4 font-mono-num font-extrabold text-emerald-700">
                    {formatJod(twentyFiveYearWithSolar)} د.أ
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* 3. Step-by-Step Mathematical Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Step 1: Sizing */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
              <span className="font-mono-num">01.</span>
              <span>حساب حجم المنظومة المطلوب (kWp)</span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              يُحوَّل الاستهلاك الشهري ({formatJod(result.monthlyKwh)} kWh) إلى احتياج يومي (<strong dir="ltr" className="font-mono-num">E_daily</strong>)، ثم يُضرب في عامل الأمان (<strong dir="ltr" className="font-mono-num">SF = 1.1–1.2</strong>) ويُقسم على ساعات الذروة الشمسية ونسبة الأداء:
            </p>
            <div
              dir="ltr"
              className="bg-slate-50 border border-slate-200 rounded-xl p-3 font-mono-num text-xs text-slate-900 text-center"
            >
              P_system = (E_daily × SF) / (PSH × PR)
            </div>
            <p className="text-xs text-slate-500">
              النتيجة المقترحة لمنظومتك: <strong className="font-mono-num text-slate-900">{formatNumber(result.systemSizeKwp, 1)} kWp</strong> ({result.panelCount} لوح × {result.panelWattage}W).
            </p>
          </div>

          {/* Step 2: Net Billing */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
              <span className="font-mono-num">02.</span>
              <span>آلية صافي الفوترة (EMRC Net Billing)</span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              الكهرباء المستهلكة مباشرة أثناء النهار ({result.selfConsumptionRatioPct}%) توفّر
              كامل سعر الشريحة العليا، بينما الفائض المُصدّر للشبكة يُحتسب رصيداً بسعر التصدير المعتمد:
            </p>
            <div
              dir="ltr"
              className="bg-slate-50 border border-slate-200 rounded-xl p-3 font-mono-num text-xs text-slate-900 text-center"
            >
              New_Bill = Max(FixedFee, GridImport_Bill − (Exported_kWh × ExportRate))
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              سعر التصدير المستخدم: <strong className="font-mono-num text-slate-900">{Math.round(result.exportTariffJodPerKwh * 1000)} فلس/kWh</strong> · رسوم العداد الثابتة مشمولة. سعر تصدير الفائض هو تقدير بناءً على متوسط تعرفة صافي الفوترة المعتمد من هيئة تنظيم قطاع الطاقة والمعادن (EMRC) وقد يخضع للتحديث حسب أحدث التعليمات أو نوع عقد الربط.
            </p>
          </div>

          {/* Step 3: Tariff Brackets */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
              <Percent className="w-3.5 h-3.5" aria-hidden="true" />
              <span>03. شرائح سعر الكهرباء المطبّقة ({sectorLabel})</span>
            </div>
            <div className="space-y-2 text-xs">
              {tariffBreakdown.brackets.map((b) => (
                <div
                  key={b.labelAr}
                  className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                >
                  <div>
                    <div className="font-bold text-slate-800">{b.labelAr}</div>
                    <div className="text-[11px] text-slate-500 font-mono-num">{b.rangeAr}</div>
                  </div>
                  <div className="text-left font-mono-num">
                    <div className="font-extrabold text-slate-900">
                      {Math.round(b.rateJodPerKwh * 1000)} فلس/kWh
                    </div>
                    <div className="text-[11px] text-slate-500">استهلاك: {b.kwhUsed} kWh</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Step 4: 25-Year Financial Modeling */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
              <Database className="w-3.5 h-3.5" aria-hidden="true" />
              <span>04. افتراضات الـ 25 عاماً والتدفق النقدي</span>
            </div>
            <ul className="space-y-2 text-xs sm:text-sm text-slate-600">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-slate-900">معدل التدهور السنوي (Degradation):</strong> 0.5% سنوياً على إنتاجية الألواح.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-slate-900">الصيانة والغسيل (O&amp;M):</strong> 12 دينار/kWp سنوياً تُخصم من صافي التوفير.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-slate-900">استبدال العاكس:</strong> في السنة 12 بتكلفة 115 دينار/kW (ضمن هامش أمان 110–120 د.أ/kW)، ومعدل خصم مالي (NPV) بنسبة 6%.
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* 4. Verifiable Supervising Engineer & Engineering Disclaimer */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>الإشراف الهندسي وإخلاء المسؤولية</span>
            </div>
            <h3 className="font-display text-lg font-extrabold text-slate-900">
              م. مؤمنة أحمد العليمات — بكالوريوس هندسة صناعية · ماجستير هندسة طاقة متجددة
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-3xl">
              تنويه (إخلاء مسؤولية هندسية): التقديرات والحسابات المقدمة عبر هذه المنصة هي دراسات جدوى
              أولية وأرقام تقريبية تعتمد على بيانات الإشعاع الشمسي (PVGIS 5.3) والمعايير الهندسية
              القياسية، ولا تغني عن الزيارة الميدانية.{' '}
              <strong className="text-slate-900">
                دعوة خاصة للمشاريع الكبيرة (&gt; 10 kW، المصانع، المنشآت التجارية، والمزارع): ندعوك
                لاستشارة مهندس مختص لإعداد الدراسة الموقعية، تحليل الظلال، وحسابات الأحمال والربط
                على الشبكة قبل التنفيذ.
              </strong>
            </p>
            <div className="text-xs text-slate-700 pt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>
                البريد الإلكتروني:{' '}
                <a
                  href="mailto:moamenah1995@gmail.com"
                  dir="ltr"
                  className="font-mono-num font-bold text-amber-800 underline underline-offset-2 hover:text-slate-900"
                >
                  moamenah1995@gmail.com
                </a>
              </span>
              <span className="text-slate-500">
                مصادر البيانات: PVGIS 5.3 · Global Solar Atlas · EMRC ·{' '}
                <strong className="text-slate-800">تاريخ آخر تحديث: ديسمبر 2026</strong>
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col gap-2 shrink-0">
            <a
              href="tel:+962770795947"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-extrabold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors whitespace-nowrap"
            >
              <Phone className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <span dir="ltr" className="font-mono-num">
                +962 77 079 5947
              </span>
            </a>
            <a
              href="https://wa.me/962770795947"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors whitespace-nowrap"
            >
              <span>تواصل عبر واتساب</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MethodologyPage;
