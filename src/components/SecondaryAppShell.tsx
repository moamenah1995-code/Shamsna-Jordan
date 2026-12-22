import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';
import type { ReportPersonalization } from './DetailedSolarReport';
import { AboutContactPage } from './AboutContactPage';
import { Breadcrumbs } from './Breadcrumbs';
import { DistributionGuideSection } from './DistributionGuideSection';
import { EngineeringMethodologySection } from './EngineeringMethodologySection';
import { EngineeringReportSection } from './EngineeringReportSection';
import { EngineeringTrustSection } from './EngineeringTrustSection';
import { FaqSection } from './FaqSection';
import { Footer } from './Footer';
import { HeroSection } from './HeroSection';
import { Navbar } from './Navbar';
import { NotFoundPage } from './NotFoundPage';
import { QuoteRequestPage } from './QuoteRequestPage';
import { SEOHead } from './SEOHead';
import { SiteWatermark } from './SiteWatermark';
import { ServiceSectionDetailPage } from './ServiceSectionDetailPage';
import { ServicesDirectoryPage } from './ServicesDirectoryPage';
import { SiteSectionsPage } from './SiteSectionsPage';
import { CalculatorResultTab, SolarCalculator } from './SolarCalculator';
import { SolarNewsSection } from './SolarNewsSection';
import { PrivacyPolicyPage } from './PrivacyPolicyPage';
import { TermsOfServicePage } from './TermsOfServicePage';
import { JORDAN_SOLAR_FAQS } from '../data/jordanSolarData';
import { AudienceTrack, SITE_SERVICES, SiteServiceId, findSiteServiceById } from '../data/siteServices';
import {
  DEFAULT_SEO_META,
  GOVERNORATE_SEO_PAGES,
  findSeoPageByPath,
} from '../data/seoPages';
import { findStaticSeoPageByPath, normalizeSitePath } from '../data/siteSeoConfig';
import { usePrices } from '../lib/hooks/usePrices';
import { CalculatorInput, calculateSolarFeasibility } from '../utils/calculatorEngine';

const DetailedSolarReport = lazy(() =>
  import('./DetailedSolarReport').then((m) => ({ default: m.DetailedSolarReport }))
);
const ReportOrderModal = lazy(() =>
  import('./ReportOrderModal').then((m) => ({ default: m.ReportOrderModal }))
);
const LeadQuoteModal = lazy(() =>
  import('./LeadQuoteModal').then((m) => ({ default: m.LeadQuoteModal }))
);
const SolarAdvisorChat = lazy(() =>
  import('./SolarAdvisorChat').then((m) => ({ default: m.SolarAdvisorChat }))
);
const GovernorateLandingPage = lazy(() =>
  import('./GovernorateLandingPage').then((m) => ({
    default: m.GovernorateLandingPage,
  }))
);
const SystemInstallationGuidePage = lazy(() =>
  import('./SystemInstallationGuidePage').then((m) => ({
    default: m.SystemInstallationGuidePage,
  }))
);
const SolarKnowledgeHubPage = lazy(() =>
  import('./SolarKnowledgeHubPage').then((m) => ({
    default: m.SolarKnowledgeHubPage,
  }))
);
const QuotesInboxPage = lazy(() =>
  import('./QuotesInboxPage').then((m) => ({
    default: m.QuotesInboxPage,
  }))
);
const GoogleMapsDiagnosticPage = lazy(() =>
  import('./GoogleMapsDiagnosticPage').then((m) => ({
    default: m.GoogleMapsDiagnosticPage,
  }))
);
const VisitorPortalPage = lazy(() =>
  import('./VisitorPortalPage').then((m) => ({
    default: m.VisitorPortalPage,
  }))
);
const ResidentialGuidedFlow = lazy(() =>
  import('./visitorFlows/ResidentialGuidedFlow').then((m) => ({
    default: m.ResidentialGuidedFlow,
  }))
);
const CommercialGuidedFlow = lazy(() =>
  import('./visitorFlows/CommercialGuidedFlow').then((m) => ({
    default: m.CommercialGuidedFlow,
  }))
);
const IndustrialGuidedFlow = lazy(() =>
  import('./visitorFlows/IndustrialGuidedFlow').then((m) => ({
    default: m.IndustrialGuidedFlow,
  }))
);
const RegulatoryAndCommissioningSection = lazy(() =>
  import('./RegulatoryAndCommissioningSection').then((m) => ({
    default: m.RegulatoryAndCommissioningSection,
  }))
);
const QuoteAuditChecklistPage = lazy(() =>
  import('./QuoteAuditChecklistPage').then((m) => ({
    default: m.QuoteAuditChecklistPage,
  }))
);
const SavedProjectsPage = lazy(() =>
  import('./SavedProjectsPage').then((m) => ({
    default: m.SavedProjectsPage,
  }))
);
const QuickEngineeringCheckPage = lazy(() =>
  import('./QuickEngineeringCheckPage').then((m) => ({
    default: m.QuickEngineeringCheckPage,
  }))
);
const JordanConsumerToolsPage = lazy(() =>
  import('./JordanConsumerToolsPage').then((m) => ({
    default: m.JordanConsumerToolsPage,
  }))
);
const MarketPricesAdminPage = lazy(() =>
  import('./MarketPricesAdminPage').then((m) => ({
    default: m.MarketPricesAdminPage,
  }))
);

export const DEFAULT_CALCULATOR_INPUT: CalculatorInput = {
  inputMode: 'kwh',
  monthlyBillJod: 120,
  monthlyKwh: 950,
  governorateId: 'amman',
  sector: 'residential_subsidized',
  mountingType: 'rooftop',
  panelWattage: 610,
  billingScheme: 'net_billing',
  householdPattern: 'empty_day',
  peakConsumptionPeriod: 'isha_night',
  selfConsumptionRatioPct: 15,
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
  roofOrientationMode: 'south',
  hasPartialShading: false,
  daytimeHeaterOrPump: false,
  waterHeaterType: 'solar_heater',
  loadProfileId: 'residential_evening',
  dcCableLengthM: 25,
  acCableLengthM: 20,
  batteryDodPct: 90,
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
  isReportUnlocked = true,
  reportClientName,
}) => {
  const { seoSlug } = useParams<{ seoSlug: string }>();
  const isGovernorateSlug = GOVERNORATE_SEO_PAGES.some((g) => g.slug === seoSlug);

  if (isGovernorateSlug && seoSlug) {
    return <Navigate to={`/solar/${seoSlug}`} replace />;
  }

  const matchedCostPage = seoSlug ? findSeoPageByPath(`/${seoSlug}`) : null;
  if (!matchedCostPage) {
    return <NotFoundPage attemptedPath={seoSlug ? `/${seoSlug}` : undefined} />;
  }

  return (
    <>
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-2.5">
        <div className="max-w-6xl mx-auto">
          <Breadcrumbs
            items={[
              { label: 'الرئيسية', to: '/' },
              { label: 'حاسبة الطاقة الشمسية', to: '/calculator' },
              { label: matchedCostPage.navLabelAr },
            ]}
          />
        </div>
      </div>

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

      <EngineeringMethodologySection />
    </>
  );
};

const ServiceSectionLegacyRedirect: React.FC = () => {
  const { sectionId } = useParams<{ sectionId: string }>();
  const matched = findSiteServiceById(sectionId);
  return <Navigate to={matched ? `/${matched.id}` : '/services'} replace />;
};

export const SecondaryAppShell: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const normalizedPathname = useMemo(
    () => normalizeSitePath(location.pathname),
    [location.pathname]
  );
  const normalizedLocation = useMemo(
    () => ({ ...location, pathname: normalizedPathname }),
    [location, normalizedPathname]
  );

  const activeSeoPage = useMemo(
    () => findSeoPageByPath(normalizedPathname),
    [normalizedPathname]
  );

  const [input, setInput] = useState<CalculatorInput>(() => {
    const initialSeo = findSeoPageByPath(normalizedPathname);
    return initialSeo
      ? { ...DEFAULT_CALCULATOR_INPUT, ...initialSeo.presetInput }
      : DEFAULT_CALCULATOR_INPUT;
  });

  const [activeTab, setActiveTab] = useState<CalculatorResultTab>('summary');
  const [isLeadModalOpen, setIsLeadModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isReportViewerOpen, setIsReportViewerOpen] = useState(false);
  const isPremiumUnlocked = true;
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
      accessMode: 'free',
      referenceCode: 'RPT-JO-100001',
    };
  });

  useEffect(() => {
    if (activeSeoPage) {
      setInput((prev) => ({ ...prev, ...activeSeoPage.presetInput }));
    }
  }, [activeSeoPage]);

  useEffect(() => {
    if (location.hash === '#solar-news') {
      setTimeout(() => {
        document.getElementById('solar-news')?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  }, [location.hash, location.pathname]);

  const isSectionsRoute = normalizedPathname === '/sections';
  const isInstallGuideRoute =
    normalizedPathname === '/install-guide' || normalizedPathname === '/installation';
  const isEquipmentRoute = normalizedPathname === '/equipment';
  const isQuoteRoute = normalizedPathname === '/quote';
  const isMapsTestRoute =
    normalizedPathname === '/maps-test' || normalizedPathname === '/google-maps-test';
  const isQuotesInboxRoute =
    normalizedPathname === '/quotes-inbox' || normalizedPathname === '/admin/quotes';
  const isAboutRoute = normalizedPathname === '/about' || normalizedPathname === '/contact';
  const isPrivacyRoute =
    normalizedPathname === '/privacy' || normalizedPathname === '/privacy-policy';
  const isTermsRoute =
    normalizedPathname === '/terms' || normalizedPathname === '/terms-of-service';
  const isServicesDirectoryRoute = normalizedPathname === '/services';
  const cleanSegment = normalizedPathname.replace(/^\/+|\/+$/g, '');
  const isKnowledgeHubRoute =
    normalizedPathname === '/knowledge-hub' ||
    normalizedPathname === '/news' ||
    normalizedPathname === '/articles';
  const activeServiceId = normalizedPathname.startsWith('/services/')
    ? findSiteServiceById(normalizedPathname.replace('/services/', '').split('/')[0])?.id ?? null
    : isEquipmentRoute
      ? 'bos-components'
      : isKnowledgeHubRoute
        ? 'news'
        : findSiteServiceById(cleanSegment)?.id ?? null;

  const isEngineerRoute =
    normalizedPathname === '/engineer' || activeServiceId === 'engineer';
  const isProCalculatorRoute =
    normalizedPathname === '/pro-calculator' || activeServiceId === 'pro-calculator';
  const isCityLandingRoute = normalizedPathname.startsWith('/solar/');

  const isMatchedCostOrGovAlias =
    !cleanSegment.includes('/') &&
    cleanSegment.length > 0 &&
    (GOVERNORATE_SEO_PAGES.some((g) => g.slug === cleanSegment) ||
      Boolean(findSeoPageByPath(`/${cleanSegment}`)));
  const isVisitorPortalRoute =
    normalizedPathname === '/visitor' ||
    normalizedPathname === '/visitor/residential' ||
    normalizedPathname === '/visitor/commercial' ||
    normalizedPathname === '/visitor/industrial';
  const isKnownRoute =
    isSectionsRoute ||
    isVisitorPortalRoute ||
    isInstallGuideRoute ||
    isEquipmentRoute ||
    isKnowledgeHubRoute ||
    isPrivacyRoute ||
    isTermsRoute ||
    isQuoteRoute ||
    isMapsTestRoute ||
    isQuotesInboxRoute ||
    isAboutRoute ||
    isServicesDirectoryRoute ||
    Boolean(activeServiceId) ||
    Boolean(activeSeoPage) ||
    isCityLandingRoute ||
    isMatchedCostOrGovAlias ||
    normalizedPathname.startsWith('/services/');

  const activeServiceMeta = activeServiceId ? findSiteServiceById(activeServiceId) : null;
  const staticRouteSeoMeta = useMemo(
    () => findStaticSeoPageByPath(normalizedPathname),
    [normalizedPathname]
  );

  const headTitle = staticRouteSeoMeta
    ? staticRouteSeoMeta.title
    : activeServiceMeta
      ? `${activeServiceMeta.titleAr} | شمسنا الأردن`
      : isMapsTestRoute
        ? 'اختبار خرائط جوجل وتحديد مواقع المحافظات الأردنية | شمسنا الأردن'
        : isInstallGuideRoute
          ? 'تركيب النظام — المرشد الهندسي المباشر | شمسنا الأردن'
          : isSectionsRoute
            ? 'أقسام الموقع | شمسنا الأردن'
            : isQuoteRoute
              ? 'طلب عروض أسعار | شمسنا الأردن'
              : isAboutRoute
                ? 'من نحن واتصل بنا | شمسنا الأردن'
                : isServicesDirectoryRoute
                  ? 'خدمات الموقع | شمسنا الأردن'
                  : isProCalculatorRoute
                    ? 'الحاسبة الهندسية والمالية المتطورة للطاقة الشمسية | شمسنا الأردن'
                    : isEngineerRoute
                      ? 'نظام المهندس الشمسي المتكامل في الأردن | شمسنا الأردن'
                      : activeSeoPage
                        ? activeSeoPage.metaTitle
                        : DEFAULT_SEO_META.metaTitle;

  const headDescription = staticRouteSeoMeta
    ? staticRouteSeoMeta.description
    : activeServiceMeta
      ? activeServiceMeta.summaryAr
      : isMapsTestRoute
        ? 'صفحة اختبار معزولة للتحقق من تحميل مفتاح خرائط جوجل والترميز الجغرافي وتحديد مواقع المحافظات الأردنية الـ 12 بدقة.'
        : isInstallGuideRoute
          ? 'المرشد المباشر لتركيب أنظمة الطاقة الشمسية في الأردن: اختيار نوع النظام، الحساب من الفاتورة أو الاستهلاك، الموقع والبلدية وشركة الكهرباء والسخان الشمسي، خرائط جوجل والظلال، ومواصفات وأسعار كل قطعة.'
          : isSectionsRoute
            ? 'أقسام موقع شمسنا الأردن: تركيب النظام، خدمات الموقع، الحاسبة الشمسية، نظام المهندس، أخبار المهندس، وطلب عروض أسعار.'
            : isQuoteRoute
              ? 'اطلب 3 عروض أسعار مجانية لنظام الطاقة الشمسية الخاص بك من شركات تركيب معتمدة في محافظتك.'
              : isServicesDirectoryRoute
                ? 'اختر الخدمة المطلوبة في منصة شمسنا الأردن: الحاسبة الفورية وتقويم الصيانة، نظام المهندس، الحاسبة المتطورة، مكونات النظام، التقارير، شركات التوزيع، الأخبار، الأسئلة الشائعة، والمنهجية.'
                : isProCalculatorRoute
                  ? 'قسم حسابي مستقل لحساب شرائح التعرفة الأردنية (منزلي، تجاري، صناعي)، مقارنة On-Grid و Hybrid و Off-Grid، والمواصفات الهندسية للقطع.'
                  : isEngineerRoute
                    ? 'نظام هندسي متكامل على 5 مراحل: المعاينة الميدانية وخرائط جوجل والطقس، حسابات التحجيم والبطاريات LV/HV، مقارنة القطع والوكلاء، جدول الكميات (BOQ)، والتراخيص والربط.'
                    : activeSeoPage
                      ? activeSeoPage.metaDescription
                      : DEFAULT_SEO_META.metaDescription;

  const headCanonicalPath = staticRouteSeoMeta
    ? staticRouteSeoMeta.canonicalPath
    : isEquipmentRoute
      ? '/equipment'
      : isMapsTestRoute
        ? '/maps-test'
        : activeServiceId
          ? `/${activeServiceId}`
          : isInstallGuideRoute
            ? '/installation'
            : isSectionsRoute
              ? '/sections'
              : isQuoteRoute
                ? '/quote'
                : isAboutRoute
                  ? '/about'
                  : isServicesDirectoryRoute
                    ? '/services'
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

  const { versionTick: priceVersionTick } = usePrices();
  const result = useMemo(
    () => calculateSolarFeasibility(input),
    [input, priceVersionTick]
  );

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

  const handleNavigateSections = useCallback(() => {
    navigate('/sections');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [navigate]);

  const handleNavigateInstallGuide = useCallback(() => {
    navigate('/installation');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [navigate]);

  const handleNavigateServices = useCallback(
    (track?: AudienceTrack) => {
      navigate(track ? `/services?track=${track}` : '/services');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [navigate]
  );

  const handleNavigateQuote = useCallback(() => {
    navigate('/quote');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [navigate]);

  const handleNavigateServiceSection = useCallback(
    (serviceId: SiteServiceId, query?: string) => {
      const basePath = serviceId === 'bos-components' ? '/equipment' : `/${serviceId}`;
      navigate(query ? `${basePath}?${query}` : basePath);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [navigate]
  );

  const handleOpenReportViewer = (personalization: ReportPersonalization) => {
    setReportPersonalization(personalization);
    try {
      localStorage.setItem('shams_report_personalization', JSON.stringify(personalization));
    } catch {
      // Ignore storage error
    }
    setIsReportModalOpen(false);
    setIsReportViewerOpen(true);
  };

  return (
    <>
      {!isCityLandingRoute && isKnownRoute && (
        <SEOHead
          title={headTitle}
          description={headDescription}
          canonicalPath={headCanonicalPath}
          faqs={headFaqs}
          serviceContext={headServiceContext}
        />
      )}
      <div className="no-print relative min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <SiteWatermark variant="screen" />

        <Navbar
          onOpenQuotePage={handleNavigateQuote}
          onNavigateHome={() => handleNavigateSeoPath('/')}
          onNavigateInstallGuide={handleNavigateInstallGuide}
          onNavigateServices={handleNavigateServices}
          onNavigateServiceSection={handleNavigateServiceSection}
          onNavigateVisitorPortal={() => handleNavigateSeoPath('/visitor')}
          currentPath={normalizedPathname}
          currentSearch={location.search}
          activeServiceId={activeServiceId}
          isEngineerRoute={isEngineerRoute}
        />

        <main className="flex-1">
          <Routes location={normalizedLocation}>
            <Route
              path="/visitor"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <VisitorPortalPage
                    onSelectSector={(sector) => handleNavigateSeoPath(`/visitor/${sector}`)}
                    onOpenServiceSection={handleNavigateServiceSection}
                    onOpenInstallGuide={handleNavigateInstallGuide}
                    onOpenAllServices={() => handleNavigateServices('visitor')}
                    onBackHome={() => handleNavigateSeoPath('/')}
                  />
                </Suspense>
              }
            />
            <Route
              path="/visitor/residential"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <ResidentialGuidedFlow
                    onBackToPortal={() => handleNavigateSeoPath('/visitor')}
                    onSyncMainInput={handleChangeInput}
                    onOpenQuotePage={handleNavigateQuote}
                    onOpenEquipmentPage={() => handleNavigateServiceSection('bos-components')}
                    onOpenDistributionPage={() => handleNavigateServiceSection('distribution')}
                    onOpenEngineerWithSpecs={() => handleNavigateServiceSection('engineer')}
                  />
                </Suspense>
              }
            />
            <Route
              path="/visitor/commercial"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <CommercialGuidedFlow
                    onBackToPortal={() => handleNavigateSeoPath('/visitor')}
                    onSyncMainInput={handleChangeInput}
                    onOpenQuotePage={handleNavigateQuote}
                    onOpenReportPage={() => handleNavigateServiceSection('report')}
                    onOpenBatteryPage={() => handleNavigateServiceSection('battery-calculator')}
                    onOpenEngineerWithSpecs={() => handleNavigateServiceSection('engineer')}
                  />
                </Suspense>
              }
            />
            <Route
              path="/visitor/industrial"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <IndustrialGuidedFlow
                    onBackToPortal={() => handleNavigateSeoPath('/visitor')}
                    onSyncMainInput={handleChangeInput}
                    onOpenQuotePage={handleNavigateQuote}
                    onOpenEngineerWithSpecs={() => handleNavigateServiceSection('engineer')}
                  />
                </Suspense>
              }
            />
            <Route
              path="/standards"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <SEOHead
                    title="معايير السلامة والفحص والإطار التنظيمي | شمسنا الأردن"
                    description="التمييز بين صافي الفوترة (الساري) وصافي القياس (السابق) في الأردن، ومعايير الحماية الكهربائية والهيكل واختبارات التشغيل والتسليم (Commissioning)."
                    canonicalPath="/standards"
                  />
                  <RegulatoryAndCommissioningSection
                    standalonePage
                    onBackHome={() => handleNavigateSeoPath('/')}
                  />
                </Suspense>
              }
            />
            <Route
              path="/quote-audit"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <SEOHead
                    title="فحص ومراجعة عرض سعر المقاول | شمسنا الأردن"
                    description="قائمة تحقق تفاعلية لفحص عروض أسعار الطاقة الشمسية في الأردن وكشف النواقص الفنية والتنظيمية وتصدير تقرير PDF."
                    canonicalPath="/quote-audit"
                  />
                  <QuoteAuditChecklistPage onBackHome={() => handleNavigateSeoPath('/')} />
                </Suspense>
              }
            />
            <Route
              path="/saved-projects"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <SEOHead
                    title="المشاريع المحفوظة ومقارنة السيناريوهات | شمسنا الأردن"
                    description="احفظ مشاريعك محلياً في المتصفح بدون حساب وقارن بين 2 أو 3 سيناريوهات للطاقة الشمسية جنباً إلى جنب."
                    canonicalPath="/saved-projects"
                    noIndex
                  />
                  <SavedProjectsPage onBackHome={() => handleNavigateSeoPath('/')} />
                </Suspense>
              }
            />
            <Route
              path="/engineering-check"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <SEOHead
                    title="فحص الكوابل H1Z2Z2-K والقواطع B/C/D وأحمال الرياح | شمسنا الأردن"
                    description="أداة فحص هندسي أولية لحساب هبوط الجهد لكوابل H1Z2Z2-K واختيار قواطع AC بمنحنيات B/C/D وضغط الرياح وأسطح الساندويش بانل في الأردن."
                    canonicalPath="/engineering-check"
                  />
                  <QuickEngineeringCheckPage onBackHome={() => handleNavigateSeoPath('/')} />
                </Suspense>
              }
            />
            <Route
              path="/consumer-tools"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <SEOHead
                    title="التسوية السنوية لصافي الفوترة · مولد BOQ · دليل الوكيل والضمان | شمسنا الأردن"
                    description="أداة حساب التسوية السنوية لصافي الفوترة في الأردن، مولد جدول الكميات حسب مستوى الجودة، دليل التحقق من الوكيل المحلي المعتمد والضمان، وشروط الدعم وقيود الفازات."
                    canonicalPath="/consumer-tools"
                  />
                  <JordanConsumerToolsPage />
                </Suspense>
              }
            />
            <Route
              path="/admin/market-prices"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <SEOHead
                    title="تحديث أسعار السوق الأردني وتعليمات EMRC | شمسنا الأردن"
                    description="لوحة إدارة شهرية لتحديث أسعار الألواح والعاكسات والبطاريات وتعرفة صافي الفوترة وشرائح الكهرباء الأردنية."
                    canonicalPath="/admin/market-prices"
                    noIndex
                  />
                  <MarketPricesAdminPage onBackHome={() => handleNavigateSeoPath('/')} />
                </Suspense>
              }
            />
            <Route
              path="/prices-admin"
              element={<Navigate to="/admin/market-prices" replace />}
            />
            <Route
              path="/about"
              element={
                <AboutContactPage
                  onBackHome={() => handleNavigateSeoPath('/')}
                  onStartCalculator={() => handleNavigateServiceSection('calculator', 'mode=simple')}
                  onOpenQuotePage={handleNavigateQuote}
                />
              }
            />

            <Route
              path="/contact"
              element={
                <AboutContactPage
                  onBackHome={() => handleNavigateSeoPath('/')}
                  onStartCalculator={() => handleNavigateServiceSection('calculator', 'mode=simple')}
                  onOpenQuotePage={handleNavigateQuote}
                />
              }
            />

            <Route
              path="/privacy"
              element={<PrivacyPolicyPage onBackHome={() => handleNavigateSeoPath('/')} />}
            />
            <Route
              path="/privacy-policy"
              element={<Navigate to="/privacy" replace />}
            />

            <Route
              path="/terms"
              element={<TermsOfServicePage onBackHome={() => handleNavigateSeoPath('/')} />}
            />
            <Route
              path="/terms-of-service"
              element={<Navigate to="/terms" replace />}
            />

            <Route
              path="/maps-test"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <GoogleMapsDiagnosticPage
                    onBackHome={() => handleNavigateSeoPath('/')}
                    onOpenSiteMap={() => handleNavigateServiceSection('site-map')}
                  />
                </Suspense>
              }
            />
            <Route
              path="/google-maps-test"
              element={<Navigate to="/maps-test" replace />}
            />

            <Route
              path="/sections"
              element={
                <SiteSectionsPage
                  onOpenInstallGuide={handleNavigateInstallGuide}
                  onOpenServices={handleNavigateServices}
                  onOpenServiceSection={handleNavigateServiceSection}
                  onOpenQuotePage={handleNavigateQuote}
                  onBackHome={() => handleNavigateSeoPath('/')}
                />
              }
            />

            <Route
              path="/installation"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <SystemInstallationGuidePage
                    input={input}
                    onChangeInput={handleChangeInput}
                    result={result}
                    onBackToSections={handleNavigateSections}
                    onBackHome={() => handleNavigateSeoPath('/')}
                    onOpenReportModal={() => setIsReportModalOpen(true)}
                    onOpenQuotePage={handleNavigateQuote}
                  />
                </Suspense>
              }
            />

            <Route
              path="/install-guide"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <SystemInstallationGuidePage
                    input={input}
                    onChangeInput={handleChangeInput}
                    result={result}
                    onBackToSections={handleNavigateSections}
                    onBackHome={() => handleNavigateSeoPath('/')}
                    onOpenReportModal={() => setIsReportModalOpen(true)}
                    onOpenQuotePage={handleNavigateQuote}
                  />
                </Suspense>
              }
            />

            <Route
              path="/equipment"
              element={
                <ServiceSectionDetailPage
                  serviceId="bos-components"
                  onSelectService={handleNavigateServiceSection}
                  onBackToServices={handleNavigateServices}
                  onBackToSections={handleNavigateSections}
                  onBackHome={() => handleNavigateSeoPath('/')}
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
              }
            />

            <Route
              path="/quote"
              element={
                <QuoteRequestPage
                  result={result}
                  mountingType={input.mountingType}
                  input={input}
                  onBackToSections={handleNavigateSections}
                  onBackHome={() => handleNavigateSeoPath('/')}
                  onOpenCalculator={() => handleNavigateServiceSection('calculator', 'mode=simple')}
                />
              }
            />

            <Route
              path="/quotes-inbox"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <QuotesInboxPage
                    onBackHome={() => handleNavigateSeoPath('/')}
                    onOpenQuotePage={handleNavigateQuote}
                  />
                </Suspense>
              }
            />

            <Route
              path="/admin/quotes"
              element={<Navigate to="/quotes-inbox" replace />}
            />

            <Route
              path="/services"
              element={
                <ServicesDirectoryPage
                  onSelectService={handleNavigateServiceSection}
                  onOpenInstallGuide={handleNavigateInstallGuide}
                  onOpenMethodologyClients={() => {
                    navigate('/methodology?tab=clients');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  onOpenQuotePage={handleNavigateQuote}
                  onBackToSections={handleNavigateSections}
                  onBackHome={() => handleNavigateSeoPath('/')}
                />
              }
            />

            <Route
              path="/knowledge-hub"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <SolarKnowledgeHubPage onBackHome={() => handleNavigateSeoPath('/')} />
                </Suspense>
              }
            />

            <Route
              path="/news"
              element={
                <Suspense fallback={<RouteLoadingFallback />}>
                  <SolarKnowledgeHubPage onBackHome={() => handleNavigateSeoPath('/')} />
                </Suspense>
              }
            />

            {SITE_SERVICES.filter((svc) => svc.id !== 'news').map((svc) => (
              <Route
                key={svc.id}
                path={`/${svc.id}`}
                element={
                  <ServiceSectionDetailPage
                    serviceId={svc.id}
                    onSelectService={handleNavigateServiceSection}
                    onBackToServices={handleNavigateServices}
                    onBackToSections={handleNavigateSections}
                    onBackHome={() => handleNavigateSeoPath('/')}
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
                }
              />
            ))}

            <Route
              path="/roof-map"
              element={<Navigate to="/site-map" replace />}
            />

            <Route
              path="/articles"
              element={<Navigate to="/news" replace />}
            />

            <Route
              path="/solar-pumping"
              element={<Navigate to="/pumping" replace />}
            />

            <Route
              path="/agriculture"
              element={<Navigate to="/pumping" replace />}
            />

            <Route
              path="/services/:sectionId"
              element={<ServiceSectionLegacyRedirect />}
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

            <Route path="*" element={<NotFoundPage attemptedPath={location.pathname} />} />
          </Routes>
        </main>

        <Footer
          onOpenLeadModal={handleNavigateQuote}
          onOpenReportModal={() => setIsReportModalOpen(true)}
          onNavigateSeoPath={handleNavigateSeoPath}
          onNavigateSections={handleNavigateSections}
          onNavigateServiceSection={handleNavigateServiceSection}
          onNavigateServices={handleNavigateServices}
          isPremiumUnlocked={isPremiumUnlocked}
          compactHome={false}
        />

        {isLeadModalOpen && (
          <Suspense fallback={null}>
            <LeadQuoteModal
              isOpen={isLeadModalOpen}
              onClose={() => setIsLeadModalOpen(false)}
              result={result}
              mountingType={input.mountingType}
              input={input}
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

        <Suspense fallback={null}>
          <SolarAdvisorChat result={result} />
        </Suspense>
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
            shadingSimConfig={input.shadingSimConfig}
          />
        </Suspense>
      )}
    </>
  );
};

export default SecondaryAppShell;
