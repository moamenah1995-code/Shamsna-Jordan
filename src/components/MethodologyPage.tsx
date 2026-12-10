import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calculator,
  Compass,
  Gauge,
  Phone,
  ShieldCheck,
  Sun,
  TrendingDown,
  Zap,
} from 'lucide-react';
import {
  CalculatorInput,
  FullSolarFeasibilityResult,
  formatJod,
  formatNumber,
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
import { TemperatureCoefficientSummerChart } from './TemperatureCoefficientSummerChart';
import { HomeownerMarketGuideSection } from './HomeownerMarketGuideSection';
import { AccordionCard } from './AccordionCard';

type ReferenceTabId = 'equations' | 'solar_data' | 'equipment' | 'licensing' | 'clients';

const TAB_OPTIONS: Array<{ id: ReferenceTabId; label: string }> = [
  { id: 'equations', label: '1. المنهجية والمعادلات' },
  { id: 'solar_data', label: '2. الإشعاع والحرارة (PVGIS)' },
  { id: 'equipment', label: '3. المعدات والسوق والجدوى' },
  { id: 'licensing', label: '4. الربط والترخيص' },
  { id: 'clients', label: '5. دليل العميل المبسط' },
];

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
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTabParam = searchParams.get('tab') as ReferenceTabId | null;
  const isValidTab = (t: string | null): t is ReferenceTabId =>
    Boolean(t && TAB_OPTIONS.some((opt) => opt.id === t));

  const [activeTab, setActiveTab] = useState<ReferenceTabId>(() =>
    isValidTab(initialTabParam) ? initialTabParam : 'equations'
  );

  useEffect(() => {
    const param = searchParams.get('tab');
    if (isValidTab(param) && param !== activeTab) {
      setActiveTab(param);
    }
  }, [searchParams]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelectTab = (tabId: ReferenceTabId) => {
    setActiveTab(tabId);
    setSearchParams({ tab: tabId }, { replace: true });
  };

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
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Page Header */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-700">
              <Calculator className="w-4 h-4" aria-hidden="true" />
              <span>المرجع الهندسي ودليل السوق والتراخيص (IEC 61724)</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
              منهجية «شمسنا الأردن»، بيانات الإشعاع، واشتراطات الربط
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              تصفّح الأقسام الخمسة المرتبة أدناه للاطلاع على المعادلات الفيزيائية، بيانات{' '}
              <span dir="ltr" className="font-mono-num font-bold text-slate-800">
                PVGIS 5.3
              </span>{' '}
              لمحافظة <strong className="text-slate-900">{result.governorate.nameAr}</strong>، مواصفات المعدات، إجراءات{' '}
              <span dir="ltr" className="font-mono-num font-bold text-slate-800">
                EMRC
              </span>
              ، ودليل الأسعار المبسط.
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

        {/* Clear Audience Switch Helper */}
        <div className="bg-slate-900 text-white rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="text-slate-200">
            {activeTab === 'clients' ? (
              <span>
                <strong className="text-amber-400">مسار أصحاب المنازل المبسط:</strong> تعرض هذه الصفحة مؤشر الأسعار الحالي وجودة الألواح بلغة واضحة بدون معادلات معقدة.
              </span>
            ) : (
              <span>
                <strong className="text-amber-400">المرجع الهندسي للمختصين:</strong> تصفّح المعادلات، بيانات PVGIS، واشتراطات الربط. هل أنت صاحب منزل وتبحث عن دليل مبسط؟
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => handleSelectTab(activeTab === 'clients' ? 'equations' : 'clients')}
            className="px-3.5 py-1.5 text-xs font-extrabold rounded-lg bg-amber-400 hover:bg-amber-500 text-slate-950 transition-colors cursor-pointer whitespace-nowrap"
          >
            {activeTab === 'clients'
              ? 'الانتقال إلى المرجع الهندسي للمختصين ←'
              : 'افتح دليل الأسعار المبسط لأصحاب المنازل ←'}
          </button>
        </div>

        {/* 5 Crisp Focused Tabs */}
        <div
          role="tablist"
          aria-label="أقسام المرجع الهندسي ودليل السوق"
          className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white border border-slate-200 rounded-2xl"
        >
          {TAB_OPTIONS.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSelectTab(tab.id)}
                className={`flex-1 min-w-[165px] px-3.5 py-2.5 text-xs sm:text-sm font-extrabold rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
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

        {/* TAB 1: Equations, PR Breakdown, Tilt Angles & Direct Comparison */}
        {activeTab === 'equations' && (
          <div className="space-y-5">
            {/* Mathematical Model Banner */}
            <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-8 space-y-5 border border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-amber-400 text-sm sm:text-base font-extrabold">
                    <Sun className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <h2>المعادلات الرياضية الحية لمحاكاتك</h2>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-300">
                    قيم حساباتك الحالية مطبقة على النموذج الفيزيائي للإنتاج اليومي والسنوي:
                  </p>
                </div>
                <span className="text-xs text-slate-300">
                  مصدر الإشعاع: <strong className="font-mono-num text-white">PVGIS 5.3</strong>
                </span>
              </div>

              <div
                dir="ltr"
                className="bg-slate-950/85 border border-slate-700 rounded-xl p-5 space-y-4"
              >
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-left">
                  <div className="bg-slate-900/90 border border-slate-800 rounded-lg px-4 py-3 space-y-1">
                    <div className="font-mono-num text-base sm:text-xl font-extrabold text-amber-400">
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
                    <div className="font-mono-num text-base sm:text-xl font-extrabold text-amber-400">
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
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 space-y-1">
                  <div className="text-slate-400 flex items-center gap-1.5">
                    <Sun className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                    <span>PSH ({result.governorate.nameAr})</span>
                  </div>
                  <div className="font-mono-num text-lg font-extrabold text-white">
                    {formatNumber(result.governorate.psh, 1)} ساعة/يوم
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
                </div>
                <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 space-y-1">
                  <div className="text-slate-400 flex items-center gap-1.5">
                    <TrendingDown className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                    <span>التدهور السنوي</span>
                  </div>
                  <div className="font-mono-num text-lg font-extrabold text-white">
                    {formatNumber(result.annualDegradationRatePct, 1)}% / سنة
                  </div>
                </div>
                <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 space-y-1">
                  <div className="text-slate-400 flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                    <span>سعر الكهرباء المرجح</span>
                  </div>
                  <div className="font-mono-num text-lg font-extrabold text-white">
                    {Math.round(result.effectiveTariffJodPerKwh * 1000)} فلس/kWh
                  </div>
                </div>
              </div>
            </div>

            {/* Collapsible Reference Methodology Cards */}
            <div className="space-y-3">
              <AccordionCard
                defaultOpen={false}
                icon={<ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />}
                title="الشفافية الفنية ومنهجية الحساب (مصادر البيانات وعوامل التصحيح)"
                subtitle="تفصيل ركائز الحساب الأربع: PVGIS 5.3، المعادلات الأساسية، عوامل التصحيح، والتدقيق الهندسي"
                meta="PVGIS 5.3 · IEC 61724"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                    <div className="font-extrabold text-slate-900">1. مصادر البيانات الأساسية</div>
                    <ul className="space-y-1.5 text-slate-700 leading-relaxed">
                      <li>• الإشعاع من <strong className="font-mono-num">PVGIS 5.3</strong> (المفوضية الأوروبية).</li>
                      <li>• تحديثات <strong className="font-mono-num">Global Solar Atlas</strong> وتعرفة <strong className="font-mono-num">EMRC</strong>.</li>
                      <li>• متوسطات لا تقل عن <strong className="font-mono-num">10 سنوات</strong> · ديسمبر 2026.</li>
                    </ul>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                    <div className="font-extrabold text-slate-900">2. المعادلات الفيزيائية</div>
                    <ul className="space-y-1.5 text-slate-700 leading-relaxed font-mono-num" dir="ltr">
                      <li>• E_daily = P_peak × PR × H_sun</li>
                      <li>• E_annual = E_daily × 365</li>
                      <li>• P_system = (E_daily × SF) / (H_sun × PR)</li>
                      <li>• N_panels = (P_system × 1000) / P_panel</li>
                    </ul>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                    <div className="font-extrabold text-slate-900">3. عوامل التصحيح المطبقة</div>
                    <ul className="space-y-1 text-slate-700 leading-relaxed">
                      <li>• Performance Ratio: <strong className="font-mono-num">0.78</strong> (افتراضي)</li>
                      <li>• معامل الحرارة: <strong dir="ltr" className="font-mono-num">-0.35% / -0.4%/°C</strong></li>
                      <li>• الغبار <strong className="font-mono-num">5%</strong> · عدم التطابق <strong className="font-mono-num">2%</strong> · الكابلات <strong className="font-mono-num">2%</strong></li>
                    </ul>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                    <div className="font-extrabold text-slate-900">4. التحقق والتدقيق</div>
                    <ul className="space-y-1.5 text-slate-700 leading-relaxed">
                      <li>• مراجعة هندسية من <strong>م. مؤمنة أحمد العليمات</strong>.</li>
                      <li>• معايرة مع مشاريع منفذة فعلياً بالأردن.</li>
                      <li>• التزام بمعايير <span dir="ltr" className="font-mono-num">IEC 61724</span>.</li>
                    </ul>
                  </div>
                </div>
              </AccordionCard>

              <AccordionCard
                defaultOpen={false}
                icon={<Gauge className="w-4 h-4 text-amber-600" aria-hidden="true" />}
                title={
                  <>
                    تفصيل نسبة الأداء (<span dir="ltr" className="font-mono-num">Performance Ratio - PR = 78%</span>)
                  </>
                }
                subtitle="مجموع الفواقد الهندسية الواقعية للأنظمة المتصلة بالشبكة في مناخ الأردن"
                meta="خسائر ~22% · صافي 78%"
              >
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
                      <tr>
                        <td className="py-3 px-4 font-bold text-slate-900">خسائر الحرارة (Temperature Losses)</td>
                        <td dir="ltr" className="py-3 px-4 font-mono-num font-bold text-rose-700 text-right whitespace-nowrap">6% - 8%</td>
                        <td className="py-3 px-4">معامل حرارة الألواح (-0.35%/°C) وارتفاع درجات الحرارة صيفاً.</td>
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-bold text-slate-900">خسائر الغبار والأوساخ (Soiling Losses)</td>
                        <td dir="ltr" className="py-3 px-4 font-mono-num font-bold text-amber-800 text-right whitespace-nowrap">4% - 6%</td>
                        <td className="py-3 px-4">المناخ الجاف في الأردن وتكرار الغسيل الدوري.</td>
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-bold text-slate-900">خسائر العاكس (Inverter Efficiency)</td>
                        <td dir="ltr" className="py-3 px-4 font-mono-num font-bold text-slate-900 text-right whitespace-nowrap">2% - 3%</td>
                        <td className="py-3 px-4">كفاءة التحويل الأوروبية ~97.5%.</td>
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-bold text-slate-900">خسائر الكابلات والتوصيلات (Wiring)</td>
                        <td dir="ltr" className="py-3 px-4 font-mono-num font-bold text-slate-900 text-right whitespace-nowrap">1.5% - 2%</td>
                        <td className="py-3 px-4">المقاومة الكهربائية في كوابل DC و AC.</td>
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-bold text-slate-900">عدم التطابق والظل الجزئي (Mismatch)</td>
                        <td dir="ltr" className="py-3 px-4 font-mono-num font-bold text-slate-900 text-right whitespace-nowrap">1% - 2%</td>
                        <td className="py-3 px-4">فروقات طفيفة بين الألواح أو ظلال عابرة.</td>
                      </tr>
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-900 text-white">
                        <td className="py-3 px-4 font-extrabold">الإجمالي التقريبي للخسائر</td>
                        <td dir="ltr" className="py-3 px-4 font-mono-num font-extrabold text-amber-400 text-right">~22%</td>
                        <td className="py-3 px-4 font-semibold text-emerald-300">أداء فعلي صافي ≈ 78%</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </AccordionCard>

              <AccordionCard
                defaultOpen={false}
                icon={<Compass className="w-4 h-4 text-amber-600" aria-hidden="true" />}
                title={
                  <>
                    زوايا الميل المثلى في محافظات المملكة (<span dir="ltr" className="font-mono-num">Optimal Tilt Angles</span>)
                  </>
                }
                subtitle="توزيع زوايا الميل والاتجاه الجنوبي (180°) للشمال والوسط والجنوب"
                meta="24° – 32° · جنوب 180°"
              >
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-xs sm:text-sm text-right border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                        <th className="py-3 px-4 font-extrabold">المحافظة</th>
                        <th className="py-3 px-4 font-extrabold whitespace-nowrap">خط العرض</th>
                        <th className="py-3 px-4 font-extrabold whitespace-nowrap">زاوية الميل المثلى (سنوي)</th>
                        <th className="py-3 px-4 font-extrabold whitespace-nowrap">الاتجاه الأمثل</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-slate-700">
                      {[
                        {
                          governoratesAr: 'إربد، جرش، عجلون، المفرق',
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
                          <tr key={row.governoratesAr} className={isActiveRow ? 'bg-amber-50/70' : ''}>
                            <td className="py-3 px-4 font-bold text-slate-900">{row.governoratesAr}</td>
                            <td dir="ltr" className="py-3 px-4 font-mono-num text-right">{row.latApprox}</td>
                            <td dir="ltr" className="py-3 px-4 font-mono-num font-extrabold text-emerald-800 text-right">{row.optimalTiltRange}</td>
                            <td className="py-3 px-4">{row.azimuthAr}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-800">
                  <strong className="text-slate-900">ملاحظة هندسية:</strong> لتعظيم الإنتاج الشتوي، يُفضّل زيادة الزاوية بمقدار{' '}
                  <strong dir="ltr" className="font-mono-num text-amber-800">10° - 15°</strong> إذا توفر مجال على السطح.
                </div>
              </AccordionCard>
            </div>

            {/* Sizing & Financial Equations Breakdown (أ - د) */}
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

            {/* Direct Comparison Table */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg font-extrabold text-slate-900">
                  مقارنة التكلفة: بدون نظام شمسي مقابل مع نظام شمسي
                </h3>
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
                      <td className="py-3.5 px-4 font-semibold text-slate-700">الفاتورة السنوية</td>
                      <td className="py-3.5 px-4 font-mono-num font-bold text-rose-700">
                        {formatJod(year1TotalWithoutSolar)} د.أ/سنة
                      </td>
                      <td className="py-3.5 px-4 font-mono-num font-extrabold text-emerald-700">
                        {formatJod(annualBillWithSolar)} د.أ/سنة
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
          </div>
        )}

        {/* TAB 2: Solar Irradiance, Thermal Charts & 12-Governorate PVGIS Table */}
        {activeTab === 'solar_data' && (
          <div className="space-y-6">
            <GovernorateGhiPshComparisonChart selectedGovernorateId={result.governorate.id} />

            <TemperatureCoefficientSummerChart
              selectedGovernorateId={result.governorate.id}
              activeTempCoeffPctPerC={result.engineeringAssumptions.panelTempCoeffPmaxPctPerC}
            />

            <PvgisGovernorateIrradianceTable
              selectedGovernorateId={result.governorate.id}
              monthlyKwh={result.monthlyKwh}
              performanceRatio={result.performanceRatio}
            />

            <EngineeringDesignAssumptions
              showGovernoratesClimateTable={false}
              governorateNameAr={result.governorate.nameAr}
              assumptions={result.engineeringAssumptions}
            />
          </div>
        )}

        {/* TAB 3: Minimum Technical Specs, Market Guide, Tariffs & Sensitivity */}
        {activeTab === 'equipment' && (
          <div className="space-y-6">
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
        )}

        {/* TAB 4: Grid-Connection Regulations & Site Checklist */}
        {activeTab === 'licensing' && (
          <div className="space-y-6">
            <JordanLicensingProcedureSection selectedUtilityId={result.utility.id} />
            <UtilityConstraintsComparison
              selectedUtilityId={result.utility.id}
              systemSizeKwp={result.systemSizeKwp}
            />
            <SiteEnvironmentalChecklist
              requiredAreaM2={result.requiredAreaM2}
              panelCount={result.panelCount}
              shadingLossPct={result.shadingLossPct}
            />
          </div>
        )}

        {/* TAB 5: Simplified Homeowner Guide */}
        {activeTab === 'clients' && (
          <div className="space-y-6">
            <HomeownerMarketGuideSection onOpenCalculator={onOpenCalculator} />
            <JordanMarketGuideSection />
          </div>
        )}

        {/* Compact Supervising Engineer & Disclaimer Footer */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>الإشراف الهندسي وإخلاء المسؤولية</span>
            </div>
            <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
              م. مؤمنة أحمد العليمات — بكالوريوس هندسة صناعية · ماجستير هندسة طاقة متجددة
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
              الحسابات هي دراسات جدوى أولية تعتمد على بيانات PVGIS 5.3 ولا تغني عن الكشف الميداني للمشاريع الكبيرة (&gt; 10 kW).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href="tel:+962770795947"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors whitespace-nowrap"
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
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors whitespace-nowrap"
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
