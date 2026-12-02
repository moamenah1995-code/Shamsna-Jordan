import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';
import type { ReportPersonalization } from './components/DetailedSolarReport';
import { DistributionGuideSection } from './components/DistributionGuideSection';
import { EngineeringReportSection } from './components/EngineeringReportSection';
import { EngineeringTrustSection } from './components/EngineeringTrustSection';
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { Navbar } from './components/Navbar';
import { SEOHead } from './components/SEOHead';
import { SolarAdvisorChat } from './components/SolarAdvisorChat';
import { CalculatorResultTab, SolarCalculator } from './components/SolarCalculator';
import { SolarNewsSection } from './components/SolarNewsSection';
import { JORDAN_SOLAR_FAQS } from './data/jordanSolarData';
import {
  DEFAULT_SEO_META,
  GOVERNORATE_SEO_PAGES,
  findSeoPageByPath,
} from './data/seoPages';
import { CalculatorInput, calculateSolarFeasibility } from './utils/calculatorEngine';
import { isSupabaseConfigured, supabase } from './supabaseClient';

const DetailedSolarReport = lazy(() =>
  import('./components/DetailedSolarReport').then((m) => ({ default: m.DetailedSolarReport }))
);
const ReportOrderModal = lazy(() =>
  import('./components/ReportOrderModal').then((m) => ({ default: m.ReportOrderModal }))
);
const LeadQuoteModal = lazy(() =>
  import('./components/LeadQuoteModal').then((m) => ({ default: m.LeadQuoteModal }))
);
const GovernorateLandingPage = lazy(() =>
  import('./components/GovernorateLandingPage').then((m) => ({
    default: m.GovernorateLandingPage,
  }))
);
const SolarEngineerWizard = lazy(() =>
  import('./components/SolarEngineerWizard').then((m) => ({ default: m.SolarEngineerWizard }))
);
const StandaloneSolarCalculatorPage = lazy(() =>
  import('./features/standaloneSolarSystem/StandaloneSolarCalculatorPage').then((m) => ({
    default: m.StandaloneSolarCalculatorPage,
  }))
);

const DEFAULT_CALCULATOR_INPUT: CalculatorInput = {
  inputMode: 'bill',
  monthlyBillJod: 120,
  monthlyKwh: 950,
  governorateId: 'amman',
  sector: 'residential_subsidized',
  mountingType: 'rooftop',
  panelWattage: 610,
  billingScheme: 'net_billing',
  selfConsumptionRatioPct: 38,
  coverageTargetPct: 100,
  systemArchitecture: 'on_grid',
  azimuthDeg: 180,
  tiltDeg: 30,
  shadingLossPct: 0,
  availableRoofAreaM2: null,
  siteLocation: null,
  municipalityAr: 'أمانة عمّان الكبرى',
  roofStructureType: 'concrete',
  contractualPhase: '1_phase',
  obstacles: ['parapet', 'water_tank'],
};

const RouteLoadingFallback = () => (
  <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
    <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm font-semibold text-slate-600">
      جاري تحميل الصفحة...
    </div>
  </div>
);

interface LegacyOrCostRouteProps {
  onScrollToCalculator: () => void;
  onOpenReportModal: () => void;
  onNavigateSeoPath: (path: string) => void;
  input: CalculatorInput;
  onChangeInput: (patch: Partial<CalculatorInput>) => void;
  result: ReturnType<typeof calculateSolarFeasibility>;
  activeTab: CalculatorResultTab;
  onTabChange: (tab: CalculatorResultTab) => void;
  onOpenLeadModal: () => void;
  isReportUnlocked?: boolean;
  reportClientName?: string;
}

const LegacyOrCostRoute: React.FC<LegacyOrCostRouteProps> = ({
  onScrollToCalculator,
  onOpenReportModal,
  onNavigateSeoPath,
  input,
  onChangeInput,
  result,
  activeTab,
  onTabChange,
  onOpenLeadModal,
  isReportUnlocked = false,
  reportClientName,
}) => {
  const { seoSlug } = useParams<{ seoSlug: string }>();
  const isGovernorateSlug = GOVERNORATE_SEO_PAGES.some((g) => g.slug === seoSlug);

  if (isGovernorateSlug && seoSlug) {
    return <Navigate to={`/solar/${seoSlug}`} replace />;
  }

  const matchedCostPage = seoSlug ? findSeoPageByPath(`/${seoSlug}`) : null;
  if (!matchedCostPage) {
    return <Navigate to="/" replace />;
  }

  return (
    <>
      <HeroSection
        onScrollToCalculator={onScrollToCalculator}
        onOpenReportModal={onOpenReportModal}
        activeSeoPage={matchedCostPage}
        onNavigateSeoPath={onNavigateSeoPath}
        onNavigateEngineer={() => onNavigateSeoPath('/engineer')}
      />

      <SolarCalculator
        input={input}
        onChangeInput={onChangeInput}
        result={result}
        activeTab={activeTab}
        onTabChange={onTabChange}
        onOpenLeadModal={onOpenLeadModal}
        onOpenReportModal={onOpenReportModal}
        isReportUnlocked={isReportUnlocked}
        reportClientName={reportClientName}
      />

      <EngineeringReportSection
        result={result}
        onOpenReportModal={onOpenReportModal}
      />

      <EngineeringTrustSection onOpenReportModal={onOpenReportModal} />

      <DistributionGuideSection
        selectedGovernorateId={input.governorateId}
        onSelectGovernorate={(govId) => onChangeInput({ governorateId: govId })}
        onNavigateSeoPath={onNavigateSeoPath}
      />

      <SolarNewsSection />

      <FaqSection activeSeoPage={matchedCostPage} />
    </>
  );
};

function AppContent() {
  const location = useLocation();
  const navigate = useNavigate();

  const activeSeoPage = useMemo(
    () => findSeoPageByPath(location.pathname),
    [location.pathname]
  );

  const [input, setInput] = useState<CalculatorInput>(() => {
    const initialSeo = findSeoPageByPath(location.pathname);
    return initialSeo
      ? { ...DEFAULT_CALCULATOR_INPUT, ...initialSeo.presetInput }
      : DEFAULT_CALCULATOR_INPUT;
  });

  const [activeTab, setActiveTab] = useState<CalculatorResultTab>('summary');
  const [isLeadModalOpen, setIsLeadModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isReportViewerOpen, setIsReportViewerOpen] = useState(false);
  const [isPremiumUnlocked, setIsPremiumUnlocked] = useState<boolean>(() => {
    try {
      return localStorage.getItem('shams_premium_unlocked') === 'true';
    } catch {
      return false;
    }
  });
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);
  const [reportPersonalization, setReportPersonalization] = useState<ReportPersonalization>(() => {
    try {
      const saved = localStorage.getItem('shams_report_personalization');
      if (saved) return JSON.parse(saved) as ReportPersonalization;
    } catch {
      // Ignore storage error
    }
    return {
      customerName: '',
      neighborhood: '',
      phone: '',
      accessMode: 'demo',
      referenceCode: 'RPT-JO-100001',
    };
  });

  useEffect(() => {
    try {
      if (isPremiumUnlocked) {
        localStorage.setItem('shams_premium_unlocked', 'true');
      }
    } catch {
      // Ignore storage error
    }
  }, [isPremiumUnlocked]);

  useEffect(() => {
    const handleQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  // Sync preset input when route changes via React Router
  useEffect(() => {
    if (activeSeoPage) {
      setInput((prev) => ({ ...prev, ...activeSeoPage.presetInput }));
    }
  }, [activeSeoPage]);

  // Smooth scroll to anchored section if hash is present
  useEffect(() => {
    if (location.hash === '#solar-news') {
      setTimeout(() => {
        document.getElementById('solar-news')?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  }, [location.hash, location.pathname]);

  const isEngineerRoute = location.pathname === '/engineer';
  const isProCalculatorRoute = location.pathname === '/pro-calculator';
  const isCityLandingRoute = location.pathname.startsWith('/solar/');

  const headTitle = isProCalculatorRoute
    ? 'الحاسبة الحسابية والهندسية المستقلة للطاقة الشمسية | شمسنا الأردن'
    : isEngineerRoute
      ? 'نظام المهندس المختص لتصميم وتركيب الطاقة الشمسية في الأردن | شمسنا الأردن'
      : activeSeoPage
        ? activeSeoPage.metaTitle
        : DEFAULT_SEO_META.metaTitle;

  const headDescription = isProCalculatorRoute
    ? 'قسم حسابي مستقل لحساب شرائح التعرفة الأردنية (منزلي، تجاري، صناعي)، مقارنة On-Grid و Hybrid و Off-Grid، والمواصفات الهندسية للقطع.'
    : isEngineerRoute
      ? 'نظام هندسي متكامل على 5 مراحل: المعاينة الميدانية وخرائط جوجل والطقس، حسابات التحجيم والبطاريات LV/HV، مقارنة القطع والوكلاء، جدول الكميات (BOQ)، والتراخيص والربط.'
      : activeSeoPage
        ? activeSeoPage.metaDescription
        : DEFAULT_SEO_META.metaDescription;

  const headCanonicalPath = isProCalculatorRoute
    ? '/pro-calculator'
    : isEngineerRoute
      ? '/engineer'
      : activeSeoPage
        ? activeSeoPage.path
        : '/';

  const headFaqs = useMemo(
    () =>
      activeSeoPage && activeSeoPage.faqs.length > 0
        ? activeSeoPage.faqs
        : JORDAN_SOLAR_FAQS,
    [activeSeoPage]
  );

  const headServiceContext = useMemo(
    () => ({
      name: isProCalculatorRoute
        ? 'الحاسبة الهندسية والمالية المستقلة للطاقة الشمسية في الأردن – شمسنا الأردن'
        : isEngineerRoute
          ? 'نظام المهندس المختص لدراسة وتصميم وتركيب الطاقة الشمسية في الأردن'
          : 'شمسنا الأردن للدراسات الهندسية وتقييم أنظمة الطاقة الشمسية',
      description: headDescription,
      areaServed: 'Jordan',
    }),
    [isProCalculatorRoute, isEngineerRoute, headDescription]
  );

  const result = useMemo(() => calculateSolarFeasibility(input), [input]);

  const handleChangeInput = useCallback((patch: Partial<CalculatorInput>) => {
    setInput((prev) => ({ ...prev, ...patch }));
  }, []);

  const scrollToCalculator = useCallback(() => {
    const el = document.getElementById('calculator');
    el?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const handleNavigateSeoPath = useCallback(
    (path: string) => {
      const normalized = path.startsWith('/') ? path : `/${path}`;
      navigate(normalized);
      const matched = findSeoPageByPath(normalized);
      if (matched) {
        setInput((prev) => ({ ...prev, ...matched.presetInput }));
        setActiveTab('summary');
      } else if (normalized === '/') {
        setInput((prev) => ({ ...prev, governorateId: 'amman' }));
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [navigate]
  );

  const handleNavigateEngineer = useCallback(() => {
    navigate('/engineer');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [navigate]);

  const handleNavigateProCalculator = useCallback(() => {
    navigate('/pro-calculator');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [navigate]);

  const handleNavigateSection = useCallback(
    (sectionId: string) => {
      if (location.pathname === '/engineer' || location.pathname === '/pro-calculator') {
        navigate('/');
        setTimeout(() => {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        }, 80);
      } else {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }
    },
    [location.pathname, navigate]
  );

  const handleOpenRoofMapTab = useCallback(() => {
    if (location.pathname === '/engineer' || location.pathname === '/pro-calculator') {
      navigate('/');
      setTimeout(() => {
        setActiveTab('roof_map');
        setTimeout(() => {
          document.getElementById('site-analyzer')?.scrollIntoView({ behavior: 'smooth' });
        }, 60);
      }, 60);
      return;
    }
    setActiveTab('roof_map');
    setTimeout(() => {
      const el = document.getElementById('site-analyzer');
      el?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  }, [location.pathname, navigate]);

  const handleUnlockPremiumReport = useCallback(
    async (enteredCode: string): Promise<boolean> => {
      const cleanCode = enteredCode.trim().toUpperCase();
      if (!cleanCode) return false;

      try {
        if (isSupabaseConfigured && supabase) {
          const { data, error } = await supabase.rpc('verify_and_consume_code', {
            input_code: cleanCode,
          });

          if (error) {
            console.error('خطأ في الاتصال بقاعدة البيانات:', error.message);
            return false;
          }

          if (data === true) {
            setIsPremiumUnlocked(true);
            setIsReportModalOpen(false);
            return true;
          }

          return false;
        }

        const res = await fetch('/api/orders/verify-code', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: cleanCode }),
        });

        const data = (await res.json()) as { valid?: boolean };
        if (res.ok && data.valid) {
          setIsPremiumUnlocked(true);
          setIsReportModalOpen(false);
          return true;
        }

        return false;
      } catch (err) {
        console.error('خطأ غير متوقع أثناء التحقق:', err);
        return false;
      }
    },
    []
  );

  const handleOpenReportViewer = (personalization: ReportPersonalization) => {
    setReportPersonalization(personalization);
    try {
      localStorage.setItem('shams_report_personalization', JSON.stringify(personalization));
    } catch {
      // Ignore storage error
    }
    if (personalization.accessMode === 'cliq' || personalization.accessMode === 'code') {
      setIsPremiumUnlocked(true);
    }
    setIsReportModalOpen(false);
    setIsReportViewerOpen(true);
  };

  return (
    <>
      {!isCityLandingRoute && (
        <SEOHead
          title={headTitle}
          description={headDescription}
          canonicalPath={headCanonicalPath}
          faqs={headFaqs}
          serviceContext={headServiceContext}
        />
      )}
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

        <Navbar
          onOpenLeadModal={() => setIsLeadModalOpen(true)}
          onOpenRoofMapTab={handleOpenRoofMapTab}
          onNavigateHome={() => handleNavigateSeoPath('/')}
          onNavigateEngineer={handleNavigateEngineer}
          onNavigateProCalculator={handleNavigateProCalculator}
          onNavigateSection={handleNavigateSection}
          isEngineerRoute={isEngineerRoute}
          isProCalculatorRoute={isProCalculatorRoute}
        />

        <main className="flex-1">
          <Routes>
            <Route
              path="/"
              element={
                <>
                  <HeroSection
                    onScrollToCalculator={scrollToCalculator}
                    onOpenReportModal={() => setIsReportModalOpen(true)}
                    activeSeoPage={null}
                    onNavigateSeoPath={handleNavigateSeoPath}
                    onNavigateEngineer={handleNavigateEngineer}
                  />

                  <SolarCalculator
                    input={input}
                    onChangeInput={handleChangeInput}
                    result={result}
                    activeTab={activeTab}
                    onTabChange={setActiveTab}
                    onOpenLeadModal={() => setIsLeadModalOpen(true)}
                    onOpenReportModal={() => setIsReportModalOpen(true)}
                    isReportUnlocked={isPremiumUnlocked}
                    reportClientName={reportPersonalization.customerName || undefined}
                  />

                  <EngineeringReportSection
                    result={result}
                    onOpenReportModal={() => setIsReportModalOpen(true)}
                  />

                  <EngineeringTrustSection
                    onOpenReportModal={() => setIsReportModalOpen(true)}
                  />

                  <DistributionGuideSection
                    selectedGovernorateId={input.governorateId}
                    onSelectGovernorate={(govId) => handleChangeInput({ governorateId: govId })}
                    onNavigateSeoPath={handleNavigateSeoPath}
                  />

                  <SolarNewsSection />

                  <FaqSection activeSeoPage={null} />
                </>
              }
            />

            <Route
              path="/pro-calculator"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <StandaloneSolarCalculatorPage
                    onBackHome={() => handleNavigateSeoPath('/')}
                  />
                </Suspense>
              }
            />

            <Route
              path="/engineer"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <SolarEngineerWizard
                    input={input}
                    onChangeInput={handleChangeInput}
                    result={result}
                    onOpenLeadModal={() => setIsLeadModalOpen(true)}
                    onOpenReportModal={() => setIsReportModalOpen(true)}
                    onBackHome={() => handleNavigateSeoPath('/')}
                  />
                </Suspense>
              }
            />

            <Route
              path="/solar/:citySlug"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <GovernorateLandingPage
                    input={input}
                    onChangeInput={handleChangeInput}
                    result={result}
                    activeTab={activeTab}
                    onTabChange={setActiveTab}
                    onOpenLeadModal={() => setIsLeadModalOpen(true)}
                    onOpenReportModal={() => setIsReportModalOpen(true)}
                    onNavigateSeoPath={handleNavigateSeoPath}
                    isReportUnlocked={isPremiumUnlocked}
                    reportClientName={reportPersonalization.customerName || undefined}
                  />
                </Suspense>
              }
            />

            <Route
              path="/:seoSlug"
              element={
                <LegacyOrCostRoute
                  onScrollToCalculator={scrollToCalculator}
                  onOpenReportModal={() => setIsReportModalOpen(true)}
                  onNavigateSeoPath={handleNavigateSeoPath}
                  input={input}
                  onChangeInput={handleChangeInput}
                  result={result}
                  activeTab={activeTab}
                  onTabChange={setActiveTab}
                  onOpenLeadModal={() => setIsLeadModalOpen(true)}
                  isReportUnlocked={isPremiumUnlocked}
                  reportClientName={reportPersonalization.customerName || undefined}
                />
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        <Footer
          onOpenLeadModal={() => setIsLeadModalOpen(true)}
          onOpenReportModal={() => setIsReportModalOpen(true)}
          onNavigateSeoPath={handleNavigateSeoPath}
          onUnlockPremiumReport={handleUnlockPremiumReport}
          isPremiumUnlocked={isPremiumUnlocked}
        />

        {isLeadModalOpen && (
          <Suspense fallback={null}>
            <LeadQuoteModal
              isOpen={isLeadModalOpen}
              onClose={() => setIsLeadModalOpen(false)}
              result={result}
              mountingType={input.mountingType}
            />
          </Suspense>
        )}

        {isReportModalOpen && (
          <Suspense fallback={null}>
            <ReportOrderModal
              isOpen={isReportModalOpen}
              onClose={() => setIsReportModalOpen(false)}
              result={result}
              onOpenReportViewer={handleOpenReportViewer}
            />
          </Suspense>
        )}

        <SolarAdvisorChat result={result} />
      </div>

      {isReportViewerOpen && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl px-6 py-4 text-sm font-bold text-slate-900">
                جاري تجهيز التقرير الهندسي المفصل (PDF)...
              </div>
            </div>
          }
        >
          <DetailedSolarReport
            isOpen={isReportViewerOpen}
            onClose={() => setIsReportViewerOpen(false)}
            result={result}
            sector={input.sector}
            mountingType={input.mountingType}
            personalization={reportPersonalization}
          />
        </Suspense>
      )}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
