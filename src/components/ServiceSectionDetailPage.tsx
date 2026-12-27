import React, { Suspense, lazy, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowLeft, Calculator, Compass } from 'lucide-react';
import {
  AudienceTrack,
  SITE_SERVICES,
  SiteServiceId,
  getServicesByAudience,
} from '../data/siteServices';
import { CalculatorInput, FullSolarFeasibilityResult, formatNumber } from '../utils/calculatorEngine';
import { Breadcrumbs } from './Breadcrumbs';
import { DistributionGuideSection } from './DistributionGuideSection';
import { EngineeringMethodologySection } from './EngineeringMethodologySection';
import { EngineeringReportSection } from './EngineeringReportSection';
import { EngineeringTrustSection } from './EngineeringTrustSection';
import { FaqSection } from './FaqSection';
import { RealSolarSystemsShowcase } from './RedistributedVisuals';
import { CalculatorResultTab, SolarCalculator } from './SolarCalculator';
import { SolarNewsSection } from './SolarNewsSection';
import { SolarPdfReport } from './SolarPdfReport';

const RoofSolarMapAnalyzer = lazy(() =>
  import('./RoofSolarMapAnalyzer').then((m) => ({ default: m.RoofSolarMapAnalyzer }))
);
const SolarEngineerWizard = lazy(() =>
  import('./SolarEngineerWizard').then((m) => ({ default: m.SolarEngineerWizard }))
);
const StandaloneSolarCalculatorPage = lazy(() =>
  import('../features/standaloneSolarSystem/StandaloneSolarCalculatorPage').then((m) => ({
    default: m.StandaloneSolarCalculatorPage,
  }))
);
const SolarBosComponentsGuide = lazy(() =>
  import('./SolarBosComponentsGuide').then((m) => ({ default: m.SolarBosComponentsGuide }))
);
const MethodologyPage = lazy(() =>
  import('./MethodologyPage').then((m) => ({ default: m.MethodologyPage }))
);
const BatterySizingCalculatorPage = lazy(() =>
  import('./BatterySizingCalculatorPage').then((m) => ({
    default: m.BatterySizingCalculatorPage,
  }))
);
const TiltAngleOptimizerTool = lazy(() =>
  import('./TiltAngleOptimizerTool').then((m) => ({
    default: m.TiltAngleOptimizerTool,
  }))
);
const SolarWaterPumpingCalculator = lazy(() =>
  import('./SolarWaterPumpingCalculator').then((m) => ({
    default: m.SolarWaterPumpingCalculator,
  }))
);

interface ServiceSectionDetailPageProps {
  serviceId: SiteServiceId;
  onSelectService: (id: SiteServiceId, query?: string) => void;
  onBackToServices: (track?: AudienceTrack) => void;
  onBackToSections: () => void;
  onBackHome: () => void;
  input: CalculatorInput;
  onChangeInput: (patch: Partial<CalculatorInput>) => void;
  result: FullSolarFeasibilityResult;
  activeTab: CalculatorResultTab;
  onTabChange: (tab: CalculatorResultTab) => void;
  onOpenLeadModal: () => void;
  onOpenReportModal: () => void;
  onNavigateSeoPath: (path: string) => void;
  isReportUnlocked: boolean;
  reportClientName?: string;
}

const SectionFallback = () => (
  <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
    <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm font-semibold text-slate-600">
      جاري تحميل محتوى القسم...
    </div>
  </div>
);

export const ServiceSectionDetailPage: React.FC<ServiceSectionDetailPageProps> = ({
  serviceId,
  onSelectService,
  onBackToServices,
  onBackHome,
  input,
  onChangeInput,
  result,
  activeTab,
  onTabChange,
  onOpenLeadModal,
  onOpenReportModal,
  onNavigateSeoPath,
  isReportUnlocked,
  reportClientName,
}) => {
  const location = useLocation();
  const activeMeta = SITE_SERVICES.find((s) => s.id === serviceId) ?? SITE_SERVICES[0];
  const [reportViewTab, setReportViewTab] = useState<'overview' | 'full_a4'>('overview');

  const isVisitorMethodologyRoute =
    serviceId === 'methodology' &&
    !location.search.includes('track=engineer') &&
    !location.search.includes('tab=equations') &&
    !location.search.includes('tab=solar_data') &&
    !location.search.includes('tab=equipment') &&
    !location.search.includes('tab=licensing');

  const isEngineerCalculatorRoute =
    serviceId === 'calculator' && location.search.includes('mode=engineer');
  const isEngineerSiteMapRoute =
    serviceId === 'site-map' && location.search.includes('track=engineer');

  const effectiveAudienceTrack: AudienceTrack = isVisitorMethodologyRoute
    ? 'visitor'
    : isEngineerCalculatorRoute || isEngineerSiteMapRoute
      ? 'engineer'
      : activeMeta.audienceTrack;
  const effectiveAudienceLabelAr =
    effectiveAudienceTrack === 'visitor'
      ? 'الخدمات السريعة للزوار'
      : 'التحليلات المتقدمة للمهندسين';
  const effectiveShortLabelAr = isVisitorMethodologyRoute
    ? 'دليل العميل والأسعار المبسط'
    : isEngineerCalculatorRoute
      ? 'الحاسبة التحليلية المتقدمة'
      : activeMeta.shortLabelAr;

  const visitorItems = getServicesByAudience('visitor');
  const engineerItems = getServicesByAudience('engineer');

  return (
    <div dir="rtl" className="bg-slate-50 min-h-[70vh]">
      {/* Compact Breadcrumb & Grouped Service Switcher */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <Breadcrumbs
            items={[
              { label: 'الرئيسية', to: '/' },
              {
                label: effectiveAudienceLabelAr,
                to: `/services?track=${effectiveAudienceTrack}`,
              },
              { label: effectiveShortLabelAr },
            ]}
          />

          <div className="flex items-center gap-2">
            <label htmlFor="quick-service-switcher" className="text-xs text-slate-500 hidden sm:inline">
              الانتقال السريع:
            </label>
            <select
              id="quick-service-switcher"
              value={serviceId}
              onChange={(e) => {
                const nextId = e.target.value as SiteServiceId;
                const query =
                  nextId === 'calculator'
                    ? 'mode=simple'
                    : nextId === 'methodology'
                      ? 'track=engineer&tab=equations'
                      : undefined;
                onSelectService(nextId, query);
              }}
              className="px-3 py-1.5 text-xs font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-500"
            >
              <optgroup label="الخدمات السريعة للزوار">
                {visitorItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.shortLabelAr}
                  </option>
                ))}
              </optgroup>
              <optgroup label="التحليلات المتقدمة للمهندسين">
                {engineerItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.shortLabelAr}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>
        </div>
      </div>

      {/* Selected Section Content */}
      <div>
        {serviceId === 'calculator' && (
          <>
            <SolarCalculator
              input={input}
              onChangeInput={onChangeInput}
              result={result}
              activeTab={activeTab}
              onTabChange={onTabChange}
              onOpenLeadModal={onOpenLeadModal}
              onOpenReportModal={onOpenReportModal}
              onOpenMethodology={() => onSelectService('methodology', 'tab=equations')}
              isReportUnlocked={isReportUnlocked}
              reportClientName={reportClientName}
              asPrimaryHeading
            />
            <EngineeringMethodologySection />
          </>
        )}

        {serviceId === 'site-map' && (
          <div className="space-y-6 pb-10">
            <Suspense fallback={<SectionFallback />}>
              <RoofSolarMapAnalyzer
                input={input}
                result={result}
                onChangeInput={onChangeInput}
                onOpenShadingSimulator={() => {
                  onTabChange('shading_sim');
                  onSelectService('calculator', 'mode=engineer&tab=shading_sim');
                }}
              />
            </Suspense>

            <div className="max-w-6xl mx-auto px-4 sm:px-6">
              <div className="bg-slate-900 text-white rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-amber-300">
                    تم ربط الموقع والاتجاه تلقائياً مع الحاسبة والتقرير
                  </div>
                  <div className="text-sm font-semibold text-slate-200 flex flex-wrap items-center gap-x-4 gap-y-1">
                    <span>
                      المحافظة: <strong className="text-white">{result.governorate.nameAr}</strong>
                    </span>
                    <span className="font-mono-num">
                      الاتجاه: <strong className="text-amber-300">{result.azimuthDeg}°</strong> · الميل:{' '}
                      <strong className="text-amber-300">{result.tiltDeg}°</strong>
                    </span>
                    <span className="font-mono-num">
                      السعة المقدرة: <strong className="text-emerald-300">{formatNumber(result.systemSizeKwp, 1)} kWp</strong>
                    </span>
                    <span className="font-mono-num">
                      PR: <strong className="text-emerald-300">{Math.round(result.performanceRatio * 100)}%</strong>
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onTabChange('summary');
                      onSelectService(
                        'calculator',
                        effectiveAudienceTrack === 'engineer' ? 'mode=engineer' : 'mode=simple'
                      );
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Calculator className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>تطبيق على الحاسبة والنتائج</span>
                    <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectService('engineer')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Compass className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                    <span>فتح في نظام المهندس (5 مراحل)</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {serviceId === 'pro-calculator' && (
          <>
            <Suspense fallback={<SectionFallback />}>
              <StandaloneSolarCalculatorPage onBackHome={() => onBackToServices('engineer')} />
            </Suspense>
            <div className="max-w-5xl mx-auto px-4 sm:px-6 my-8">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h2 className="font-display text-base font-extrabold text-slate-900">
                    المنهجية الهندسية والافتراضات المالية المعتمدة
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    للاطلاع على تفصيل الفواقد السبع (IEC 61724)، معاملات الغبار وحرارة الصيف، بيانات PVGIS 5.3، ونموذج التدفقات النقدية لـ 25 سنة راجع الصفحة المرجعية المستقلة.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectService('methodology', 'track=engineer&tab=equations')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-900 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>فتح المرجع والمعادلات الهندسية</span>
                  <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </div>
          </>
        )}

        {serviceId === 'battery-calculator' && (
          <Suspense fallback={<SectionFallback />}>
            <BatterySizingCalculatorPage
              initialGovernorateId={input.governorateId}
              onBackHome={() => onBackToServices('engineer')}
              onOpenProCalculator={() => onSelectService('pro-calculator')}
              onOpenQuotePage={() => onNavigateSeoPath('/quote')}
            />
          </Suspense>
        )}

        {serviceId === 'tilt-optimizer' && (
          <Suspense fallback={<SectionFallback />}>
            <TiltAngleOptimizerTool
              initialGovernorateId={input.governorateId}
              initialSystemSizeKwp={result.systemSizeKwp}
              initialBaselineTiltDeg={result.tiltDeg}
              onApplyToCalculator={(patch) => {
                onChangeInput({
                  ...patch,
                  roofOrientationMode: 'south',
                });
              }}
              onOpenCalculator={() =>
                onSelectService(
                  'calculator',
                  effectiveAudienceTrack === 'engineer' ? 'mode=engineer' : 'mode=simple'
                )
              }
              onBackHome={() => onBackToServices(effectiveAudienceTrack)}
            />
          </Suspense>
        )}

        {serviceId === 'engineer' && (
          <div className="space-y-4">
            {/* Engineers Control Dashboard Bar: carries over same inputs to CAD, Voltage Drop, JVPV/PDF & sub-calculators */}
            <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-5">
              <div className="bg-slate-900 text-white rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-amber-300">
                    لوحة تحكم المهندسين · نفس المدخلات متزامنة مع أدوات التصميم والتقارير
                  </div>
                  <div className="text-xs sm:text-sm text-slate-200 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono-num">
                    <span>
                      المحافظة: <strong className="text-white">{result.governorate.nameAr}</strong>
                    </span>
                    <span>
                      القدرة: <strong className="text-amber-300">{formatNumber(result.systemSizeKwp, 1)} kWp</strong>
                    </span>
                    <span>
                      هبوط جهد DC: <strong className="text-emerald-300">{result.electricalDesign.dcVoltageDropPct}%</strong>
                    </span>
                    <span>
                      هبوط جهد AC: <strong className="text-emerald-300">{result.electricalDesign.acVoltageDropPct}%</strong>
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      onTabChange('shading_sim');
                      onSelectService('calculator', 'mode=engineer&tab=shading_sim');
                    }}
                    className="px-3 py-2 rounded-lg font-bold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white cursor-pointer whitespace-nowrap"
                  >
                    مخططات CAD والظلال 3D
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onTabChange('summary');
                      onSelectService('calculator', 'mode=engineer');
                    }}
                    className="px-3 py-2 rounded-lg font-bold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white cursor-pointer whitespace-nowrap"
                  >
                    Voltage Drop &amp; Voc البارد
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectService('report')}
                    className="px-3 py-2 rounded-lg font-extrabold bg-amber-400 hover:bg-amber-500 text-slate-950 cursor-pointer whitespace-nowrap"
                  >
                    تقارير JVPV / A4 PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectService('pro-calculator')}
                    className="px-3 py-2 rounded-lg font-bold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 cursor-pointer whitespace-nowrap"
                  >
                    الحاسبة المتطورة
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectService('tilt-optimizer')}
                    className="px-3 py-2 rounded-lg font-bold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 cursor-pointer whitespace-nowrap"
                  >
                    زاوية الميل
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateSeoPath('/engineering-check')}
                    className="px-3 py-2 rounded-lg font-bold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-300 cursor-pointer whitespace-nowrap"
                  >
                    فحص الكوابل والرياح
                  </button>
                </div>
              </div>
            </div>

            <Suspense fallback={<SectionFallback />}>
              <SolarEngineerWizard
                input={input}
                onChangeInput={onChangeInput}
                result={result}
                onOpenLeadModal={onOpenLeadModal}
                onOpenReportModal={onOpenReportModal}
                onBackHome={() => onBackToServices('engineer')}
              />
            </Suspense>
          </div>
        )}

        {serviceId === 'bos-components' && (
          <Suspense fallback={<SectionFallback />}>
            <SolarBosComponentsGuide input={input} result={result} />
            <RealSolarSystemsShowcase />
          </Suspense>
        )}

        {serviceId === 'report' && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
            <div
              role="tablist"
              aria-label="عرض التقرير الهندسي"
              className="flex flex-wrap items-center gap-1.5 p-1.5 bg-white border border-slate-200 rounded-2xl"
            >
              <button
                type="button"
                role="tab"
                aria-selected={reportViewTab === 'overview'}
                onClick={() => setReportViewTab('overview')}
                className={`flex-1 min-w-[180px] px-4 py-2.5 text-xs sm:text-sm font-extrabold rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                  reportViewTab === 'overview'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                1. ملخص التقرير ومعايير الجودة
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={reportViewTab === 'full_a4'}
                onClick={() => setReportViewTab('full_a4')}
                className={`flex-1 min-w-[180px] px-4 py-2.5 text-xs sm:text-sm font-extrabold rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
                  reportViewTab === 'full_a4'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                2. معاينة صفحات التقرير السبعة (A4 PDF)
              </button>
            </div>

            {reportViewTab === 'overview' ? (
              <>
                <EngineeringReportSection
                  result={result}
                  onOpenReportModal={onOpenReportModal}
                  asPrimaryHeading
                />
                <EngineeringTrustSection onOpenReportModal={onOpenReportModal} />
              </>
            ) : (
              <SolarPdfReport
                input={input}
                result={result}
                clientName={reportClientName}
                governorateLabel={result.governorate.nameAr}
                isUnlocked={isReportUnlocked}
                onRequestUnlock={onOpenReportModal}
              />
            )}
          </div>
        )}

        {serviceId === 'distribution' && (
          <DistributionGuideSection
            selectedGovernorateId={input.governorateId}
            onSelectGovernorate={(govId) => onChangeInput({ governorateId: govId })}
            onNavigateSeoPath={onNavigateSeoPath}
          />
        )}

        {serviceId === 'news' && <SolarNewsSection />}

        {serviceId === 'pumping' && (
          <Suspense fallback={<SectionFallback />}>
            <SolarWaterPumpingCalculator
              initialGovernorateId={input.governorateId}
              onBackHome={() => onBackToServices('visitor')}
              onOpenQuotePage={() => onNavigateSeoPath('/quote')}
            />
          </Suspense>
        )}

        {serviceId === 'faq' && <FaqSection activeSeoPage={null} />}

        {serviceId === 'methodology' && (
          <Suspense fallback={<SectionFallback />}>
            <MethodologyPage
              input={input}
              result={result}
              onChangeInput={onChangeInput}
              onOpenCalculator={(mode) =>
                onSelectService('calculator', mode ? `mode=${mode}` : undefined)
              }
            />
          </Suspense>
        )}
      </div>
    </div>
  );
};

export default ServiceSectionDetailPage;
