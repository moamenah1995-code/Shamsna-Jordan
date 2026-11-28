import { useEffect, useMemo, useState } from 'react';
import {
  DetailedSolarReport,
  ReportPersonalization,
} from './components/DetailedSolarReport';
import { DistributionGuideSection } from './components/DistributionGuideSection';
import { EngineeringReportSection } from './components/EngineeringReportSection';
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { LeadQuoteModal } from './components/LeadQuoteModal';
import { Navbar } from './components/Navbar';
import { ReportOrderModal } from './components/ReportOrderModal';
import { RoofSolarMapAnalyzer } from './components/RoofSolarMapAnalyzer';
import { SolarAdvisorChat } from './components/SolarAdvisorChat';
import { SolarCalculator } from './components/SolarCalculator';
import { CalculatorInput, calculateSolarFeasibility } from './utils/calculatorEngine';

export default function App() {
  const [input, setInput] = useState<CalculatorInput>({
    inputMode: 'bill',
    monthlyBillJod: 120,
    monthlyKwh: 950,
    governorateId: 'amman',
    sector: 'residential_subsidized',
    mountingType: 'rooftop',
    panelWattage: 580,
    azimuthDeg: 180,
    tiltDeg: 30,
    shadingLossPct: 0,
    availableRoofAreaM2: null,
    siteLocation: null,
  });

  const [isLeadModalOpen, setIsLeadModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isReportViewerOpen, setIsReportViewerOpen] = useState(false);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);
  const [reportPersonalization, setReportPersonalization] = useState<ReportPersonalization>({
    customerName: '',
    neighborhood: '',
    phone: '',
    accessMode: 'demo',
    referenceCode: 'RPT-JO-100001',
  });

  useEffect(() => {
    const handleQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  const result = useMemo(() => calculateSolarFeasibility(input), [input]);

  const handleChangeInput = (patch: Partial<CalculatorInput>) => {
    setInput((prev) => ({ ...prev, ...patch }));
  };

  const scrollToCalculator = () => {
    const el = document.getElementById('calculator');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleOpenReportViewer = (personalization: ReportPersonalization) => {
    setReportPersonalization(personalization);
    setIsReportModalOpen(false);
    setIsReportViewerOpen(true);
  };

  return (
    <>
      <div className="no-print min-h-screen flex flex-col bg-slate-50 text-slate-900">
        {gmpQuotaExceeded && (
          <div
            dir="ltr"
            className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm"
          >
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        <Navbar onOpenLeadModal={() => setIsLeadModalOpen(true)} />

        <main className="flex-1">
          <HeroSection
            onScrollToCalculator={scrollToCalculator}
            onOpenReportModal={() => setIsReportModalOpen(true)}
          />

          <SolarCalculator
            input={input}
            onChangeInput={handleChangeInput}
            result={result}
            onOpenLeadModal={() => setIsLeadModalOpen(true)}
            onOpenReportModal={() => setIsReportModalOpen(true)}
          />

          <RoofSolarMapAnalyzer
            input={input}
            result={result}
            onChangeInput={handleChangeInput}
          />

          <EngineeringReportSection
            result={result}
            onOpenReportModal={() => setIsReportModalOpen(true)}
          />

          <DistributionGuideSection
            selectedGovernorateId={input.governorateId}
            onSelectGovernorate={(govId) => handleChangeInput({ governorateId: govId })}
          />

          <FaqSection />
        </main>

        <Footer
          onOpenLeadModal={() => setIsLeadModalOpen(true)}
          onOpenReportModal={() => setIsReportModalOpen(true)}
        />

        <LeadQuoteModal
          isOpen={isLeadModalOpen}
          onClose={() => setIsLeadModalOpen(false)}
          result={result}
          mountingType={input.mountingType}
        />

        <ReportOrderModal
          isOpen={isReportModalOpen}
          onClose={() => setIsReportModalOpen(false)}
          result={result}
          onOpenReportViewer={handleOpenReportViewer}
        />

        <SolarAdvisorChat result={result} />
      </div>

      <DetailedSolarReport
        isOpen={isReportViewerOpen}
        onClose={() => setIsReportViewerOpen(false)}
        result={result}
        sector={input.sector}
        mountingType={input.mountingType}
        personalization={reportPersonalization}
      />
    </>
  );
}
