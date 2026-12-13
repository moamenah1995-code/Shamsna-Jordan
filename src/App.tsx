import { Suspense, lazy, useCallback, useMemo } from 'react';
import { BrowserRouter, useLocation, useNavigate } from 'react-router-dom';
import { CompactFooter } from './components/CompactFooter';
import { HomeOverviewPage } from './components/HomeOverviewPage';
import { Navbar } from './components/Navbar';
import { SEOHead } from './components/SEOHead';
import { SolarAdvisorLauncher } from './components/SolarAdvisorLauncher';
import type { AudienceTrack, SiteServiceId } from './data/siteServices';
import { findStaticSeoPageByPath, normalizeSitePath } from './data/siteSeoConfig';

const SecondaryAppShell = lazy(() =>
  import('./components/SecondaryAppShell').then((m) => ({ default: m.SecondaryAppShell }))
);

const PageLoadingFallback = () => (
  <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
    <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 py-16">
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm font-semibold text-slate-700">
        جاري تحميل الصفحة...
      </div>
    </div>
  </div>
);

function HomeRouteShell() {
  const location = useLocation();
  const navigate = useNavigate();

  const homeMeta = useMemo(() => findStaticSeoPageByPath('/'), []);
  const homeServiceContext = useMemo(
    () => ({
      name: 'شمسنا الأردن للدراسات الهندسية وتقييم أنظمة الطاقة الشمسية',
      description:
        homeMeta?.description ??
        'حاسبة الطاقة الشمسية في الأردن للمنازل والمصانع: احسب تكلفة التركيب بالدينار، أسعار الألواح والبطاريات، نظام صافي الفوترة، وفترة الاسترداد لدى JEPCO وIDECO وEDCO.',
      areaServed: 'Jordan',
    }),
    [homeMeta]
  );

  const navigateWithScroll = useCallback(
    (path: string) => {
      navigate(path);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [navigate]
  );

  const handleNavigateInstallGuide = useCallback(() => {
    navigateWithScroll('/installation');
  }, [navigateWithScroll]);

  const handleNavigateServices = useCallback(
    (track?: AudienceTrack) => {
      navigateWithScroll(track ? `/services?track=${track}` : '/services');
    },
    [navigateWithScroll]
  );

  const handleNavigateQuote = useCallback(() => {
    navigateWithScroll('/quote');
  }, [navigateWithScroll]);

  const handleNavigateServiceSection = useCallback(
    (serviceId: SiteServiceId, query?: string) => {
      const basePath = serviceId === 'bos-components' ? '/equipment' : `/${serviceId}`;
      navigateWithScroll(query ? `${basePath}?${query}` : basePath);
    },
    [navigateWithScroll]
  );

  return (
    <>
      <SEOHead
        title={
          homeMeta?.title ??
          'شمسنا الأردن | حاسبة الطاقة الشمسية وتكلفة التركيب وصافي الفوترة'
        }
        description={homeServiceContext.description}
        canonicalPath="/"
        serviceContext={homeServiceContext}
      />
      <div className="no-print min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <Navbar
          onOpenQuotePage={handleNavigateQuote}
          onNavigateHome={() => navigateWithScroll('/')}
          onNavigateInstallGuide={handleNavigateInstallGuide}
          onNavigateServices={handleNavigateServices}
          onNavigateServiceSection={handleNavigateServiceSection}
          currentPath="/"
          currentSearch={location.search}
          activeServiceId={null}
          isEngineerRoute={false}
        />

        <main className="flex-1">
          <HomeOverviewPage
            onStartCalculator={() => handleNavigateServiceSection('calculator', 'mode=simple')}
            onOpenInstallGuide={handleNavigateInstallGuide}
            onOpenEngineer={() => handleNavigateServiceSection('engineer')}
            onOpenMethodology={(tab) =>
              navigateWithScroll(tab ? `/methodology?tab=${tab}` : '/methodology')
            }
            onOpenServices={handleNavigateServices}
            onOpenServiceSection={handleNavigateServiceSection}
            onOpenQuotePage={handleNavigateQuote}
            onOpenAboutContact={() => navigateWithScroll('/about')}
          />
        </main>

        <CompactFooter />
        <SolarAdvisorLauncher />
      </div>
    </>
  );
}

function AppContent() {
  const location = useLocation();
  const normalizedPathname = useMemo(
    () => normalizeSitePath(location.pathname),
    [location.pathname]
  );

  if (normalizedPathname === '/') {
    return <HomeRouteShell />;
  }

  return (
    <Suspense fallback={<PageLoadingFallback />}>
      <SecondaryAppShell />
    </Suspense>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
