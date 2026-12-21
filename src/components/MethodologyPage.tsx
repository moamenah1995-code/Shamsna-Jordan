import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import {
  ArrowLeft,
  Banknote,
  Calculator,
  ClipboardCheck,
  Coins,
  Compass,
  Cpu,
  Gauge,
  HardHat,
  Home,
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
import { JordanGovernoratesClimateCharts } from './JordanGovernoratesClimateCharts';
import { HomeownerMarketGuideSection } from './HomeownerMarketGuideSection';
import { AccordionCard } from './AccordionCard';
import { EngineeringAuditReportView } from './EngineeringAuditReportView';
import { CableSizingCalculator } from './CableSizingCalculator';
import { VerificationProtocolLab } from './VerificationProtocolLab';
import { DynamicScenarioProjectionSection } from './DynamicScenarioProjectionSection';
import { RegulatoryAndCommissioningSection } from './RegulatoryAndCommissioningSection';
import { EditableAssumptionsModal } from './EditableAssumptionsModal';

type ReferenceTabId =
  | 'equations'
  | 'solar_data'
  | 'equipment'
  | 'licensing'
  | 'audit'
  | 'clients'
  | 'visitor_equipment'
  | 'visitor_licensing';

const VISITOR_TABS: Array<{ id: ReferenceTabId; label: string; icon: React.ReactNode }> = [
  { id: 'clients', label: '1. الأسعار والجدوى الاقتصادية', icon: <Banknote className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> },
  { id: 'visitor_equipment', label: '2. اختيار المعدات وجودة الألواح', icon: <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> },
  { id: 'visitor_licensing', label: '3. خطوات الترخيص والربط المبسطة', icon: <ClipboardCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> },
];

const ENGINEER_TABS: Array<{ id: ReferenceTabId; label: string; icon: React.ReactNode }> = [
  { id: 'equations', label: '1. المعادلات ومنهجية IEC 61724', icon: <Calculator className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> },
  { id: 'solar_data', label: '2. الإشعاع والحرارة (PVGIS 5.3)', icon: <Sun className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> },
  { id: 'equipment', label: '3. المواصفات والحماية والحساسية', icon: <Cpu className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> },
  { id: 'licensing', label: '4. قيود التوزيع والفحص الموقعي', icon: <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> },
  { id: 'audit', label: '5. التدقيق والتحقق الرياضي الحي', icon: <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> },
];

const ALL_TABS = [...VISITOR_TABS, ...ENGINEER_TABS];

interface MethodologyPageProps {
  input: CalculatorInput;
  result: FullSolarFeasibilityResult;
  onOpenCalculator: (mode?: 'simple' | 'engineer') => void;
  onChangeInput?: (patch: Partial<CalculatorInput>) => void;
}

export const MethodologyPage: React.FC<MethodologyPageProps> = ({
  input,
  result,
  onOpenCalculator,
  onChangeInput,
}) => {
  const { t, dir } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTabParam = searchParams.get('tab') as ReferenceTabId | null;
  const initialTrackParam = searchParams.get('track');
  const isValidTab = (t: string | null): t is ReferenceTabId =>
    Boolean(t && ALL_TABS.some((opt) => opt.id === t));
  const isVisitorTab = (t: ReferenceTabId) =>
    t === 'clients' || t === 'visitor_equipment' || t === 'visitor_licensing';

  const resolveInitialTab = (): ReferenceTabId => {
    if (isValidTab(initialTabParam)) return initialTabParam;
    if (initialTrackParam === 'engineer') return 'equations';
    return 'clients';
  };

  const [activeTab, setActiveTab] = useState<ReferenceTabId>(resolveInitialTab);
  const [showAssumptionsModal, setShowAssumptionsModal] = useState(false);
  const [lastVisitorTab, setLastVisitorTab] = useState<ReferenceTabId>(() => {
    const init = resolveInitialTab();
    return isVisitorTab(init) ? init : 'clients';
  });
  const [lastEngineerTab, setLastEngineerTab] = useState<ReferenceTabId>(() => {
    const init = resolveInitialTab();
    return isVisitorTab(init) ? 'equations' : init;
  });

  const audienceMode: 'visitor' | 'engineer' = isVisitorTab(activeTab) ? 'visitor' : 'engineer';

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    const trackParam = searchParams.get('track');
    if (isValidTab(tabParam)) {
      if (tabParam !== activeTab) {
        setActiveTab(tabParam);
      }
      if (isVisitorTab(tabParam)) {
        setLastVisitorTab(tabParam);
      } else {
        setLastEngineerTab(tabParam);
      }
      return;
    }
    if (trackParam === 'engineer' && isVisitorTab(activeTab)) {
      setActiveTab(lastEngineerTab);
    } else if (trackParam === 'visitor' && !isVisitorTab(activeTab)) {
      setActiveTab(lastVisitorTab);
    }
  }, [searchParams]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelectTab = (tabId: ReferenceTabId) => {
    setActiveTab(tabId);
    if (isVisitorTab(tabId)) {
      setLastVisitorTab(tabId);
    } else {
      setLastEngineerTab(tabId);
    }
    setSearchParams(
      { track: isVisitorTab(tabId) ? 'visitor' : 'engineer', tab: tabId },
      { replace: true }
    );
  };

  const handleSelectAudience = (mode: 'visitor' | 'engineer') => {
    if (mode === audienceMode) return;
    handleSelectTab(mode === 'visitor' ? lastVisitorTab : lastEngineerTab);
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
    <section dir={dir} className="py-10 sm:py-14 bg-slate-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Context-Aware Page Header */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-700">
              {audienceMode === 'visitor' ? (
                <>
                  <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t('دليل العميل المبسط · الأسعار والمعدات والترخيص', 'Simplified Guide · Pricing, Equipment & Licensing')}</span>
                </>
              ) : (
                <>
                  <Calculator className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t('المنهجية الهندسية المتقدمة · IEC 61724 & PVGIS 5.3', 'Engineering Methodology · IEC 61724 & PVGIS 5.3')}</span>
                </>
              )}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 text-balance">
              {audienceMode === 'visitor'
                ? t('دليل العميل المبسط للطاقة الشمسية في الأردن', 'Simplified Solar PV Guide for Jordan')
                : t('المرجع الهندسي المتقدم للمختصين والمهندسين', 'Engineering Reference & Methodology')}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {audienceMode === 'visitor' ? (
                <>
                  {t('مؤشر الأسعار الحالي، فترة الاسترداد، وكيفية التأكد من جودة الألواح وخطوات الترخيص في محافظة', 'Current market pricing, payback, panel quality indicators, and licensing steps in')}{' '}
                  <strong className="text-slate-900">{result.governorate.nameAr}</strong>
                </>
              ) : (
                <>
                  {t('المعادلات الفيزيائية الحية، تفصيل معامل الأداء (PR)، بيانات الإشعاع والحرارة PVGIS 5.3 لمحافظة', 'Live equations, PR loss breakdown, PVGIS 5.3 irradiance data for')}{' '}
                  <strong className="text-slate-900">{result.governorate.nameAr}</strong>
                </>
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenCalculator(audienceMode === 'visitor' ? 'simple' : 'engineer')}
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>
              {audienceMode === 'visitor'
                ? t('فتح الحاسبة المنزلية المبسطة', 'Open Homeowner Calculator')
                : t('فتح الحاسبة الهندسية المتقدمة', 'Open Engineering Calculator')}
            </span>
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Primary Level 1 Tabs + Scoped Level 2 Sub-tabs */}
        <div className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 space-y-3">
          <div
            role="tablist"
            aria-label={t('فصل التبويبات بين دليل العميل المبسط والمنهجية الهندسية المتقدمة', 'Switch between simplified guide and engineering methodology')}
            className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={audienceMode === 'visitor'}
              onClick={() => handleSelectAudience('visitor')}
              className={`flex items-start gap-3 ${dir === 'ltr' ? 'text-left' : 'text-right'} px-4 py-3.5 rounded-xl border transition-colors cursor-pointer ${
                audienceMode === 'visitor'
                  ? 'bg-amber-400 border-amber-500 text-slate-950'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Home className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs sm:text-sm font-extrabold whitespace-nowrap">
                  {t('دليل الزوار وأصحاب المنازل', 'Homeowner & Visitor Guide')}
                </div>
                <div
                  className={`text-[11px] leading-snug ${
                    audienceMode === 'visitor' ? 'text-slate-900/80' : 'text-slate-500'
                  }`}
                >
                  {t('تقدير التكلفة، جودة الألواح، وخطوات الترخيص بلغة مبسطة', 'Simplified pricing, equipment quality, and licensing guide')}
                </div>
              </div>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={audienceMode === 'engineer'}
              onClick={() => handleSelectAudience('engineer')}
              className={`flex items-start gap-3 ${dir === 'ltr' ? 'text-left' : 'text-right'} px-4 py-3.5 rounded-xl border transition-colors cursor-pointer ${
                audienceMode === 'engineer'
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <HardHat
                className={`w-5 h-5 shrink-0 mt-0.5 ${
                  audienceMode === 'engineer' ? 'text-amber-400' : 'text-slate-600'
                }`}
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs sm:text-sm font-extrabold whitespace-nowrap">
                  {t('المنهجية المتقدمة للمهندسين والمختصين', 'Advanced Engineering Methodology')}
                </div>
                <div
                  className={`text-[11px] leading-snug ${
                    audienceMode === 'engineer' ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {t('معادلات IEC 61724، بيانات PVGIS 5.3، تحليل الحساسية، وقيود الشبكة', 'IEC 61724 equations, PVGIS 5.3 data, sensitivity & grid limits')}
                </div>
              </div>
            </button>
          </div>

          {/* Orientation line for active track */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1.5 text-xs text-slate-500">
            {audienceMode === 'visitor' ? (
              <span>
                {t('المسار النشط:', 'Active Track:')}{' '}
                <strong className="text-slate-800">{t('دليل العميل المبسط', 'Simplified Guide')}</strong>
              </span>
            ) : (
              <span>
                {t('المسار النشط:', 'Active Track:')}{' '}
                <strong className="text-slate-800">{t('المرجع الهندسي', 'Engineering Reference')}</strong>
              </span>
            )}
            <button
              type="button"
              onClick={() => handleSelectAudience(audienceMode === 'visitor' ? 'engineer' : 'visitor')}
              className="font-bold text-amber-800 hover:text-slate-900 underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
            >
              {audienceMode === 'visitor'
                ? t('التبديل إلى المنهجية المتقدمة للمهندسين ←', 'Switch to Engineering Methodology →')
                : t('التبديل إلى دليل الزوار المبسط ←', 'Switch to Simplified Guide →')}
            </button>
          </div>

          {/* Level 2 Sub-tabs strictly scoped to the selected audience */}
          <div
            role="tablist"
            aria-label={
              audienceMode === 'visitor'
                ? 'أقسام دليل العميل المبسط'
                : 'أقسام المنهجية الهندسية المتقدمة'
            }
            className="flex flex-wrap items-center gap-1.5 pt-2.5 border-t border-slate-100"
          >
            {(audienceMode === 'visitor' ? VISITOR_TABS : ENGINEER_TABS).map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => handleSelectTab(tab.id)}
                  className={`flex-1 min-w-[180px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isSelected
                      ? audienceMode === 'visitor'
                        ? 'bg-slate-900 text-white'
                        : 'bg-amber-400 text-slate-950 font-extrabold'
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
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
                      <li>• Performance Ratio: <strong className="font-mono-num">75%–85%</strong> (ديناميكي حسب الموقع)</li>
                      <li>• معامل الحرارة: <strong dir="ltr" className="font-mono-num">-0.30% إلى -0.35%/°C</strong></li>
                      <li>• الغبار <strong className="font-mono-num">4%–6%</strong> · عدم التطابق <strong className="font-mono-num">1%–2%</strong> · الكابلات <strong className="font-mono-num">1.5%–2%</strong></li>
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
                    تفصيل نسبة الأداء (<span dir="ltr" className="font-mono-num">Dynamic Performance Ratio — PR</span>)
                  </>
                }
                subtitle="مجموع الفواقد الهندسية الواقعية (تُحسب ديناميكياً حسب الحرارة والغبار والظلال في كل محافظة)"
                meta="خسائر 15%–25% · صافي 75%–85%"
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
                        <td dir="ltr" className="py-3 px-4 font-mono-num font-bold text-rose-700 text-right whitespace-nowrap">6% - 10%</td>
                        <td className="py-3 px-4">معامل حرارة الألواح وحرارة الجو (أعلى في العقبة/الأغوار مقارنة بإربد/عجلون).</td>
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-bold text-slate-900">خسائر الغبار والأوساخ (Soiling Losses)</td>
                        <td dir="ltr" className="py-3 px-4 font-mono-num font-bold text-amber-800 text-right whitespace-nowrap">4% - 6%</td>
                        <td className="py-3 px-4">المناخ الجاف في الأردن وتكرار الغسيل الدوري.</td>
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-bold text-slate-900">خسائر العاكس (Inverter Efficiency)</td>
                        <td dir="ltr" className="py-3 px-4 font-mono-num font-bold text-slate-900 text-right whitespace-nowrap">2% - 3%</td>
                        <td className="py-3 px-4">كفاءة التحويل الأوروبية ~96%–98.4%.</td>
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-bold text-slate-900">خسائر الكابلات والتوصيلات (Wiring)</td>
                        <td dir="ltr" className="py-3 px-4 font-mono-num font-bold text-slate-900 text-right whitespace-nowrap">1.5% - 2%</td>
                        <td className="py-3 px-4">المقاومة الكهربائية في كوابل DC (6mm²/10mm²) و AC.</td>
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-bold text-slate-900">عدم التطابق والظل الجزئي (Mismatch &amp; Shading)</td>
                        <td dir="ltr" className="py-3 px-4 font-mono-num font-bold text-slate-900 text-right whitespace-nowrap">1% - 20%</td>
                        <td className="py-3 px-4">فروقات طفيفة بين الألواح + أي معامل تظليل يحدده المستخدم أو المحاكي ثلاثي الأبعاد.</td>
                      </tr>
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-900 text-white">
                        <td className="py-3 px-4 font-extrabold">النطاق النموذجي الصافي (PR بدون ظل)</td>
                        <td dir="ltr" className="py-3 px-4 font-mono-num font-extrabold text-amber-400 text-right">15% – 25%</td>
                        <td className="py-3 px-4 font-semibold text-emerald-300">أداء فعلي ديناميكي ≈ 75% – 85%</td>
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
              specificYieldPoaKwhPerKwp={result.specificYieldPoaKwhPerKwp}
              pureSystemPr={result.pureSystemPr}
            />

            <DynamicScenarioProjectionSection
              input={input}
              result={result}
              onChangeInput={onChangeInput}
            />

            {/* Direct Comparison Table (Collapsible) */}
            <AccordionCard
              defaultOpen={false}
              icon={<Coins className="w-4 h-4 text-emerald-700" aria-hidden="true" />}
              title="مقارنة التكلفة الشاملة: بدون نظام شمسي مقابل مع نظام شمسي"
              subtitle="مقارنة الفاتورة الشهرية والسنوية وإجمالي الإنفاق التراكمي خلال 25 سنة"
              meta={`توفير سنوي ${formatJod(year1NetSavings)} د.أ`}
            >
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
            </AccordionCard>
          </div>
        )}

        {/* TAB 2: Solar Irradiance, Thermal Charts & 12-Governorate PVGIS Table */}
        {activeTab === 'solar_data' && (
          <div className="space-y-6">
            <JordanGovernoratesClimateCharts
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

        {/* TAB 3: Minimum Technical Specs, Tariffs & Sensitivity (Pure Engineering) */}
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
            <CableSizingCalculator
              defaultCurrentA={Math.max(10, Math.round((result.electricalDesign?.pvIscA ?? 13.5) * 10) / 10)}
              defaultLengthM={25}
              defaultVoltageV={600}
              defaultSystemType="dc"
            />
          </div>
        )}

        {/* TAB 4: Grid-Connection Constraints, Site Inspection & EMRC Reference */}
        {activeTab === 'licensing' && (
          <div className="space-y-6">
            <UtilityConstraintsComparison
              selectedUtilityId={result.utility.id}
              systemSizeKwp={result.systemSizeKwp}
            />
            <SiteEnvironmentalChecklist
              requiredAreaM2={result.requiredAreaM2}
              panelCount={result.panelCount}
              shadingLossPct={result.shadingLossPct}
            />
            <AccordionCard
              defaultOpen={false}
              icon={<ClipboardCheck className="w-4 h-4 text-amber-600" aria-hidden="true" />}
              title="مرجع إجراءات التراخيص والسعات الرسمية (EMRC / JEPCO / IDECO / EDCO)"
              subtitle="حدود السعات المسموحة، مخطط خطوات الربط، قائمة المستندات الهندسية، والرسوم"
              meta="6 مراحل · SLD"
            >
              <JordanLicensingProcedureSection selectedUtilityId={result.utility.id} />
            </AccordionCard>
            <RegulatoryAndCommissioningSection compact />
          </div>
        )}

        {/* TAB 5: Executable Engineering Validation, Excel Source-of-Truth & Audit Report */}
        {activeTab === 'audit' && (
          <div className="space-y-6">
            <VerificationProtocolLab />
            <EngineeringAuditReportView />
          </div>
        )}

        {/* VISITOR TAB 1: Pricing & Financial Feasibility */}
        {activeTab === 'clients' && (
          <div className="space-y-5">
            {/* Simple Homeowner Snapshot */}
            <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-amber-400">
                    ملخص التقدير الحالي لمنزلك ({result.governorate.nameAr})
                  </div>
                  <h2 className="font-display text-lg sm:text-xl font-extrabold">
                    كم توفر تقريباً بعد تركيب الطاقة الشمسية؟
                  </h2>
                </div>
                <span className="font-mono-num tabular-nums text-xs font-bold text-emerald-300">
                  النظام المقترح: {formatNumber(result.systemSizeKwp, 1)} كيلوواط ({result.panelCount} لوح)
                </span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 space-y-1">
                  <div className="text-slate-400">فاتورتك قبل التركيب</div>
                  <div className="font-mono-num tabular-nums text-lg font-extrabold text-rose-300">
                    {formatNumber(result.monthlyBillJod, 1)} د.أ/شهر
                  </div>
                </div>
                <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 space-y-1">
                  <div className="text-slate-400">فاتورتك بعد التركيب</div>
                  <div className="font-mono-num tabular-nums text-lg font-extrabold text-emerald-400">
                    {formatNumber(result.postSolarMonthlyBillJod, 1)} د.أ/شهر
                  </div>
                </div>
                <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 space-y-1">
                  <div className="text-slate-400">التوفير السنوي المتوقع</div>
                  <div className="font-mono-num tabular-nums text-lg font-extrabold text-amber-400">
                    {formatJod(year1NetSavings)} د.أ/سنة
                  </div>
                </div>
                <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 space-y-1">
                  <div className="text-slate-400">فترة استرداد التكلفة</div>
                  <div className="font-mono-num tabular-nums text-lg font-extrabold text-white">
                    {result.paybackYears !== null ? `${formatNumber(result.paybackYears, 1)} سنة` : '> 25 سنة'}
                  </div>
                </div>
              </div>
            </div>

            <HomeownerMarketGuideSection
              onOpenCalculator={() => onOpenCalculator('simple')}
              showPricing={true}
              showQualityIndicators={false}
              showLicensingSteps={false}
            />

            <JordanMarketGuideSection showPricing={true} showEquipmentAndQuality={false} />
          </div>
        )}

        {/* VISITOR TAB 2: Equipment & Panel Quality Guide */}
        {activeTab === 'visitor_equipment' && (
          <div className="space-y-5">
            <HomeownerMarketGuideSection
              showPricing={false}
              showQualityIndicators={true}
              showLicensingSteps={false}
            />
            <JordanMarketGuideSection
              showPricing={false}
              showEquipmentAndQuality={true}
              showDatasheetGuide={false}
            />
          </div>
        )}

        {/* VISITOR TAB 3: Simplified Licensing & Utility Steps */}
        {activeTab === 'visitor_licensing' && (
          <div className="space-y-5">
            <HomeownerMarketGuideSection
              showPricing={false}
              showQualityIndicators={false}
              showLicensingSteps={true}
            />
            <JordanLicensingProcedureSection
              selectedUtilityId={result.utility.id}
              audienceMode="visitor"
              defaultOpenFirst={false}
            />
            <RegulatoryAndCommissioningSection compact />
          </div>
        )}

        {/* Context-Aware Supervising Engineer & Support Footer */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>
                {audienceMode === 'visitor'
                  ? 'مساعدة مجانية لأصحاب المنازل · إشراف هندسي موثوق'
                  : 'الإشراف الهندسي وإخلاء المسؤولية الفنية'}
              </span>
            </div>
            <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
              م. مؤمنة أحمد العليمات — بكالوريوس هندسة صناعية · ماجستير هندسة طاقة متجددة
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
              {audienceMode === 'visitor'
                ? 'هل لديك عرض سعر من شركة تركيب وتريد التأكد من جودة الألواح أو السعر العادل قبل التوقيع؟ تواصل معنا لاستشارة سريعة.'
                : 'الحسابات هي دراسات جدوى أولية تعتمد على بيانات PVGIS 5.3 ومعايير IEC 61724 ولا تغني عن الكشف الميداني للمشاريع الكبيرة (> 10 kW).'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowAssumptionsModal(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-900 bg-amber-50 border border-amber-300 hover:bg-amber-100 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>{t('تعديل افتراضات وضع الخبير', 'Edit Expert Assumptions')}</span>
            </button>
            <Link
              to="/admin/market-prices"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-800 bg-slate-100 border border-slate-300 hover:border-slate-900 rounded-xl transition-colors whitespace-nowrap"
            >
              <span>{t('تحديث الأسعار الشهرية', 'Monthly Price Manager')}</span>
            </Link>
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

      <EditableAssumptionsModal
        isOpen={showAssumptionsModal}
        governorateNameAr={result.governorate.nameAr}
        initialPsh={result.governorate.psh}
        initialShadingLossPct={result.shadingLossPct}
        systemSizeKwp={result.systemSizeKwp}
        onClose={() => setShowAssumptionsModal(false)}
      />
    </section>
  );
};

export default MethodologyPage;
