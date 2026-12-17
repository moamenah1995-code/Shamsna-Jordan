import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { BrowserRouter, useLocation, useNavigate } from 'react-router-dom';
import { CompactFooter } from './components/CompactFooter';
import { HomeOverviewPage } from './components/HomeOverviewPage';
import { Navbar } from './components/Navbar';
import { SEOHead } from './components/SEOHead';
import { SiteWatermark } from './components/SiteWatermark';
import { SolarAdvisorLauncher } from './components/SolarAdvisorLauncher';
import type { AudienceTrack, SiteServiceId } from './data/siteServices';
import { HOME_SEO_META, normalizeSitePath } from './data/siteUrlUtils';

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

  const homeServiceContext = useMemo(
    () => ({
      name: 'شمسنا الأردن للدراسات الهندسية وتقييم أنظمة الطاقة الشمسية',
      description: HOME_SEO_META.description,
      areaServed: 'Jordan',
    }),
    []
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
        title={HOME_SEO_META.title}
        description={homeServiceContext.description}
        canonicalPath="/"
        serviceContext={homeServiceContext}
      />
      <div className="no-print relative min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <SiteWatermark variant="screen" />
        <Navbar
          onOpenQuotePage={handleNavigateQuote}
          onNavigateHome={() => navigateWithScroll('/')}
          onNavigateInstallGuide={handleNavigateInstallGuide}
          onNavigateServices={handleNavigateServices}
          onNavigateServiceSection={handleNavigateServiceSection}
          onNavigateVisitorPortal={() => navigateWithScroll('/visitor')}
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
            onOpenVisitorPortal={(sector) =>
              navigateWithScroll(sector ? `/visitor/${sector}` : '/visitor')
            }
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
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  return (
    <BrowserRouter>
      {gmpQuotaExceeded && (
        <div
          dir="ltr"
          className="no-print bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm"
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
      <AppContent />
    </BrowserRouter>
  );
}
