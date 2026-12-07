import React, { Suspense, lazy } from 'react';
import { ArrowRight } from 'lucide-react';
import { SITE_SERVICES, SiteServiceId } from '../data/siteServices';
import { CalculatorInput, FullSolarFeasibilityResult } from '../utils/calculatorEngine';
import { DistributionGuideSection } from './DistributionGuideSection';
import { EngineeringReportSection } from './EngineeringReportSection';
import { EngineeringTrustSection } from './EngineeringTrustSection';
import { FaqSection } from './FaqSection';
import {
  GovernorateIrradianceChart,
  RealSolarSystemsShowcase,
  TypicalRoiTrajectoryChart,
} from './RedistributedVisuals';
import { CalculatorResultTab, SolarCalculator } from './SolarCalculator';
import { SolarNewsSection } from './SolarNewsSection';
import { SolarPdfReport } from './SolarPdfReport';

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

interface ServiceSectionDetailPageProps {
  serviceId: SiteServiceId;
  onSelectService: (id: SiteServiceId) => void;
  onBackToServices: () => void;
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
  onBackToSections,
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
  const activeMeta = SITE_SERVICES.find((s) => s.id === serviceId) ?? SITE_SERVICES[0];

  return (
    <div dir="rtl" className="bg-slate-50 min-h-[70vh]">
      {/* Section Header & Horizontal Switcher */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <button
                type="button"
                onClick={onBackToServices}
                className="inline-flex items-center gap-1.5 font-bold text-slate-900 hover:text-amber-700 transition-colors cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                <span>العودة إلى خدمات الموقع</span>
              </button>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <button
                type="button"
                onClick={onBackToSections}
                className="hover:text-slate-900 transition-colors cursor-pointer"
              >
                أقسام الموقع
              </button>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <button
                type="button"
                onClick={onBackHome}
                className="hover:text-slate-900 transition-colors cursor-pointer"
              >
                الصفحة الرئيسية
              </button>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-semibold text-amber-700">
                {activeMeta.orderLabel}. {activeMeta.shortLabelAr}
              </span>
            </div>

            <span className="text-xs text-slate-500 hidden sm:inline">
              {activeMeta.capabilitiesLineAr}
            </span>
          </div>

          {/* Single-line horizontal switcher between services */}
          <div
            role="navigation"
            aria-label="التبديل بين أقسام الموقع"
            className="flex items-center gap-1.5 overflow-x-auto pb-1"
          >
            {SITE_SERVICES.map((item) => {
              const isSelected = item.id === serviceId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectService(item.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                  }`}
                >
                  {item.orderLabel}. {item.shortLabelAr}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Selected Section Content */}
      <div>
        {serviceId === 'calculator' && (
          <SolarCalculator
            input={input}
            onChangeInput={onChangeInput}
            result={result}
            activeTab={activeTab}
            onTabChange={onTabChange}
            onOpenLeadModal={onOpenLeadModal}
            onOpenReportModal={onOpenReportModal}
            onOpenMethodology={() => onSelectService('methodology')}
            isReportUnlocked={isReportUnlocked}
            reportClientName={reportClientName}
          />
        )}

        {serviceId === 'pro-calculator' && (
          <Suspense fallback={<SectionFallback />}>
            <StandaloneSolarCalculatorPage onBackHome={onBackToServices} />
          </Suspense>
        )}

        {serviceId === 'engineer' && (
          <Suspense fallback={<SectionFallback />}>
            <SolarEngineerWizard
              input={input}
              onChangeInput={onChangeInput}
              result={result}
              onOpenLeadModal={onOpenLeadModal}
              onOpenReportModal={onOpenReportModal}
              onBackHome={onBackToServices}
            />
          </Suspense>
        )}

        {serviceId === 'bos-components' && (
          <Suspense fallback={<SectionFallback />}>
            <SolarBosComponentsGuide input={input} result={result} />
            <RealSolarSystemsShowcase />
          </Suspense>
        )}

        {serviceId === 'report' && (
          <div>
            <EngineeringReportSection
              result={result}
              onOpenReportModal={onOpenReportModal}
            />
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
              <SolarPdfReport
                input={input}
                result={result}
                clientName={reportClientName}
                governorateLabel={result.governorate.nameAr}
                isUnlocked={isReportUnlocked}
                onRequestUnlock={onOpenReportModal}
              />
            </div>
            <EngineeringTrustSection onOpenReportModal={onOpenReportModal} />
          </div>
        )}

        {serviceId === 'distribution' && (
          <>
            <DistributionGuideSection
              selectedGovernorateId={input.governorateId}
              onSelectGovernorate={(govId) => onChangeInput({ governorateId: govId })}
              onNavigateSeoPath={onNavigateSeoPath}
            />
            <GovernorateIrradianceChart />
          </>
        )}

        {serviceId === 'news' && <SolarNewsSection />}

        {serviceId === 'faq' && <FaqSection activeSeoPage={null} />}

        {serviceId === 'methodology' && (
          <Suspense fallback={<SectionFallback />}>
            <MethodologyPage
              input={input}
              result={result}
              onOpenCalculator={() => onSelectService('calculator')}
            />
            <TypicalRoiTrajectoryChart />
          </Suspense>
        )}
      </div>
    </div>
  );
};

export default ServiceSectionDetailPage;
