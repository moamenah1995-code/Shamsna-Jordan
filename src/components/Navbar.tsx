import React from 'react';
import type { AudienceTrack, SiteServiceId } from '../data/siteServices';

interface NavbarProps {
  onOpenQuotePage: () => void;
  onNavigateHome: () => void;
  onNavigateInstallGuide: () => void;
  onNavigateServices: (track?: AudienceTrack) => void;
  onNavigateServiceSection: (serviceId: SiteServiceId) => void;
  currentPath?: string;
  currentSearch?: string;
  activeServiceId?: SiteServiceId | null;
  isEngineerRoute?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenQuotePage,
  onNavigateHome,
  onNavigateInstallGuide,
  onNavigateServices,
  onNavigateServiceSection,
  currentPath = '/',
  currentSearch = '',
  activeServiceId = null,
  isEngineerRoute = false,
}) => {
  const isInstallGuideRoot = currentPath === '/install-guide';
  const isEngineerTrackQuery = currentPath === '/services' && currentSearch.includes('track=engineer');
  const isEngineerPortalActive =
    isEngineerRoute ||
    activeServiceId === 'pro-calculator' ||
    activeServiceId === 'methodology' ||
    activeServiceId === 'report' ||
    activeServiceId === 'news' ||
    isEngineerTrackQuery;
  const isServicesRoot =
    (currentPath === '/services' && !isEngineerTrackQuery) || currentPath === '/sections';
  const isQuoteRoute = currentPath === '/quote';

  const navLinkClass = (active: boolean) =>
    `hover:text-slate-900 hover:underline underline-offset-8 decoration-amber-500 transition-colors whitespace-nowrap shrink-0 ${
      active ? 'text-amber-700 font-bold underline underline-offset-8' : ''
    }`;

  const mobileLinkClass = (active: boolean) =>
    `whitespace-nowrap shrink-0 py-1 ${
      active ? 'text-amber-700 font-bold' : 'hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigateHome();
          }}
          className="font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-600 rounded-sm"
        >
          شمسنا الأردن
        </a>

        {/* Zone 2: 5 crisp, non-overlapping single-line nav links separated by user intent */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden md:flex items-center gap-5 text-sm font-medium text-slate-600"
        >
          <a
            href="/calculator"
            onClick={(e) => {
              e.preventDefault();
              onNavigateServiceSection('calculator');
            }}
            className={navLinkClass(activeServiceId === 'calculator')}
          >
            احسب نظامك
          </a>
          <a
            href="/bos-components"
            onClick={(e) => {
              e.preventDefault();
              onNavigateServiceSection('bos-components');
            }}
            className={navLinkClass(activeServiceId === 'bos-components')}
          >
            القطع المناسبة
          </a>
          <a
            href="/install-guide"
            onClick={(e) => {
              e.preventDefault();
              onNavigateInstallGuide();
            }}
            className={navLinkClass(isInstallGuideRoot)}
          >
            خطوات التركيب
          </a>
          <a
            href="/services?track=engineer"
            onClick={(e) => {
              e.preventDefault();
              onNavigateServices('engineer');
            }}
            className={navLinkClass(isEngineerPortalActive)}
          >
            بوابة المهندسين
          </a>
          <a
            href="/services"
            onClick={(e) => {
              e.preventDefault();
              onNavigateServices();
            }}
            className={navLinkClass(isServicesRoot)}
          >
            جميع الخدمات
          </a>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenQuotePage}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 ${
              isQuoteRoute
                ? 'bg-amber-400 text-slate-950 font-extrabold'
                : 'text-white bg-slate-900 hover:bg-slate-800 active:scale-[0.98]'
            }`}
          >
            طلب عروض أسعار
          </button>
        </div>
      </div>

      {/* Compact single-line mobile navigation strip */}
      <nav
        aria-label="التنقل السريع للجوال"
        className="md:hidden border-t border-slate-100 px-4 py-1.5 flex items-center gap-4 overflow-x-auto text-xs font-medium text-slate-600"
      >
        <a
          href="/calculator"
          onClick={(e) => {
            e.preventDefault();
            onNavigateServiceSection('calculator');
          }}
          className={mobileLinkClass(activeServiceId === 'calculator')}
        >
          احسب نظامك
        </a>
        <a
          href="/bos-components"
          onClick={(e) => {
            e.preventDefault();
            onNavigateServiceSection('bos-components');
          }}
          className={mobileLinkClass(activeServiceId === 'bos-components')}
        >
          القطع المناسبة
        </a>
        <a
          href="/install-guide"
          onClick={(e) => {
            e.preventDefault();
            onNavigateInstallGuide();
          }}
          className={mobileLinkClass(isInstallGuideRoot)}
        >
          خطوات التركيب
        </a>
        <a
          href="/services?track=engineer"
          onClick={(e) => {
            e.preventDefault();
            onNavigateServices('engineer');
          }}
          className={mobileLinkClass(isEngineerPortalActive)}
        >
          بوابة المهندسين
        </a>
        <a
          href="/services"
          onClick={(e) => {
            e.preventDefault();
            onNavigateServices();
          }}
          className={mobileLinkClass(isServicesRoot)}
        >
          جميع الخدمات
        </a>
      </nav>
    </header>
  );
};
