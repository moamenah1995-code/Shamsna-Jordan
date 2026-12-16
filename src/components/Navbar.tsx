import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, FileText } from 'lucide-react';
import type { AudienceTrack, SiteServiceId } from '../data/siteServices';
import { BrandLogo } from './BrandLogo';

interface NavbarProps {
  onOpenQuotePage: () => void;
  onNavigateHome: () => void;
  onNavigateInstallGuide: () => void;
  onNavigateServices: (track?: AudienceTrack) => void;
  onNavigateServiceSection: (serviceId: SiteServiceId, query?: string) => void;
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
  const isInstallGuideRoot =
    currentPath === '/installation' || currentPath === '/install-guide';
  const isEngineerTrackQuery = currentPath === '/services' && currentSearch.includes('track=engineer');
  const isVisitorTrackQuery =
    currentPath === '/services' && !currentSearch.includes('track=engineer');
  const isEngineerCalculatorQuery =
    activeServiceId === 'calculator' && currentSearch.includes('mode=engineer');
  const isSimpleCalculatorActive =
    activeServiceId === 'calculator' && !currentSearch.includes('mode=engineer');
  const isSiteMapActive =
    activeServiceId === 'site-map' || currentPath === '/site-map' || currentPath === '/roof-map';
  const isEngineerMethodologyQuery =
    activeServiceId === 'methodology' &&
    (currentSearch.includes('track=engineer') ||
      currentSearch.includes('tab=equations') ||
      currentSearch.includes('tab=solar_data') ||
      currentSearch.includes('tab=equipment') ||
      currentSearch.includes('tab=licensing'));
  const isKnowledgeHubActive =
    currentPath === '/knowledge-hub' ||
    currentPath === '/news' ||
    currentPath === '/articles' ||
    activeServiceId === 'news';
  const isEngineerPortalActive =
    isEngineerRoute ||
    activeServiceId === 'pro-calculator' ||
    activeServiceId === 'battery-calculator' ||
    activeServiceId === 'tilt-optimizer' ||
    isEngineerCalculatorQuery ||
    isEngineerMethodologyQuery ||
    activeServiceId === 'report' ||
    isEngineerTrackQuery;
  const isVisitorServicesRoot = isVisitorTrackQuery || currentPath === '/sections';
  const isQuoteRoute = currentPath === '/quote';
  const [clickBurst, setClickBurst] = useState(false);

  useEffect(() => {
    if (!clickBurst) return;
    const timer = window.setTimeout(() => setClickBurst(false), 320);
    return () => window.clearTimeout(timer);
  }, [clickBurst]);

  const handleQuoteCtaClick = () => {
    setClickBurst(true);
    onOpenQuotePage();
  };

  const navLinkClass = (active: boolean) =>
    `inline-flex items-center min-h-[44px] px-1 hover:text-slate-900 hover:underline underline-offset-8 decoration-amber-500 transition-colors whitespace-nowrap shrink-0 ${
      active ? 'text-amber-800 font-bold underline underline-offset-8' : ''
    }`;

  const mobileLinkClass = (active: boolean) =>
    `inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg whitespace-nowrap shrink-0 transition-colors ${
      active ? 'text-amber-800 font-bold bg-amber-50/70' : 'text-slate-700 hover:text-slate-900 hover:bg-slate-50'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Official platform logo + single-line brand wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigateHome();
          }}
          className="inline-flex items-center gap-2.5 min-h-[44px] py-1 text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-600 rounded-sm group"
        >
          <BrandLogo
            variant="icon"
            sizeClass="w-9 h-9 sm:w-10 sm:h-10"
            className="shadow-xs group-hover:border-amber-400 transition-colors"
            alt="الشعار الرسمي لمنصة شمسنا الأردن"
          />
          <span className="font-display text-base sm:text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap">
            شمسنا الأردن
          </span>
        </a>

        {/* Zone 2: Crisp single-line nav links separating visitor tools, knowledge hub & engineer analytics */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden md:flex items-center gap-3 lg:gap-4 text-xs lg:text-sm font-medium text-slate-600"
        >
          <a
            href="/services?track=visitor"
            onClick={(e) => {
              e.preventDefault();
              onNavigateServices('visitor');
            }}
            className={navLinkClass(isVisitorServicesRoot)}
          >
            خدمات الزوار
          </a>
          <a
            href="/calculator?mode=simple"
            onClick={(e) => {
              e.preventDefault();
              onNavigateServiceSection('calculator', 'mode=simple');
            }}
            className={navLinkClass(isSimpleCalculatorActive)}
          >
            احسب نظامك
          </a>
          <a
            href="/site-map"
            onClick={(e) => {
              e.preventDefault();
              onNavigateServiceSection('site-map');
            }}
            className={navLinkClass(isSiteMapActive)}
          >
            خرائط جوجل
          </a>
          <a
            href="/equipment"
            onClick={(e) => {
              e.preventDefault();
              onNavigateServiceSection('bos-components');
            }}
            className={navLinkClass(activeServiceId === 'bos-components' || currentPath === '/equipment')}
          >
            القطع المناسبة
          </a>
          <a
            href="/installation"
            onClick={(e) => {
              e.preventDefault();
              onNavigateInstallGuide();
            }}
            className={navLinkClass(isInstallGuideRoot)}
          >
            خطوات التركيب
          </a>
          <a
            href="/news"
            onClick={(e) => {
              e.preventDefault();
              onNavigateServiceSection('news');
            }}
            className={navLinkClass(isKnowledgeHubActive)}
          >
            المعرفة والأخبار
          </a>
          <a
            href="/services?track=engineer"
            onClick={(e) => {
              e.preventDefault();
              onNavigateServices('engineer');
            }}
            className={navLinkClass(isEngineerPortalActive)}
          >
            تحليلات المهندسين
          </a>
        </nav>

        {/* Zone 3: 1 primary action with high-conversion kinetic micro-interactions */}
        <div className="relative inline-flex items-center shrink-0 group/cta">
          {!isQuoteRoute && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-1 rounded-xl bg-gradient-to-l from-amber-400/40 via-amber-500/20 to-amber-300/40 blur-md cta-halo-layer group-hover/cta:opacity-90 transition-opacity duration-200"
            />
          )}
          <button
            type="button"
            onClick={handleQuoteCtaClick}
            className={`relative inline-flex items-center justify-center gap-2 min-h-[44px] px-4 sm:px-5 py-2 text-xs sm:text-sm font-bold rounded-xl overflow-hidden whitespace-nowrap shrink-0 cursor-pointer border transition-[transform,background-color,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 ${
              isQuoteRoute
                ? 'bg-amber-400 text-slate-950 font-extrabold border-amber-500 shadow-[0_6px_18px_-3px_rgba(245,158,11,0.48)] hover:bg-amber-300 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97]'
                : 'text-white bg-slate-900 border-amber-400/45 shadow-[0_4px_14px_-3px_rgba(15,23,42,0.45),0_2px_10px_-2px_rgba(245,158,11,0.28)] hover:bg-slate-950 hover:border-amber-300 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-4px_rgba(245,158,11,0.44)] active:translate-y-0 active:scale-[0.97]'
            } ${clickBurst ? 'ring-2 ring-amber-400/75 ring-offset-2 ring-offset-white' : ''}`}
          >
            {/* Ambient hover solar glow */}
            {!isQuoteRoute && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-l from-amber-400/20 via-amber-300/5 to-transparent opacity-0 group-hover/cta:opacity-100 transition-opacity duration-200"
              />
            )}

            {/* Periodic automatic solar sheen sweep */}
            {!isQuoteRoute && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-transparent via-amber-200/35 to-transparent cta-sheen-layer group-hover/cta:opacity-0"
              />
            )}

            {/* Immediate interactive hover beam sweep */}
            {!isQuoteRoute && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-12 -translate-x-[180%] skew-x-[-22deg] bg-gradient-to-r from-transparent via-amber-100/30 to-transparent group-hover/cta:translate-x-[280%] transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
              />
            )}

            {isQuoteRoute ? (
              <CheckCircle2
                className="relative z-10 w-4 h-4 text-slate-950 shrink-0 transition-transform duration-200 group-hover/cta:scale-110"
                aria-hidden="true"
              />
            ) : (
              <FileText
                className="relative z-10 w-4 h-4 text-amber-400 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/cta:-rotate-6 group-hover/cta:scale-110"
                aria-hidden="true"
              />
            )}

            <span className="relative z-10">طلب عروض أسعار</span>

            {!isQuoteRoute && (
              <ArrowLeft
                className="relative z-10 w-3.5 h-3.5 text-amber-300 opacity-85 shrink-0 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/cta:-translate-x-1 group-hover/cta:opacity-100 group-hover/cta:text-amber-200"
                aria-hidden="true"
              />
            )}
          </button>
        </div>
      </div>

      {/* Compact single-line mobile navigation strip */}
      <nav
        aria-label="التنقل السريع للجوال"
        className="md:hidden border-t border-slate-100 px-3 flex items-center gap-2 overflow-x-auto text-xs font-semibold text-slate-700"
      >
        <a
          href="/services?track=visitor"
          onClick={(e) => {
            e.preventDefault();
            onNavigateServices('visitor');
          }}
          className={mobileLinkClass(isVisitorServicesRoot)}
        >
          خدمات الزوار
        </a>
        <a
          href="/calculator?mode=simple"
          onClick={(e) => {
            e.preventDefault();
            onNavigateServiceSection('calculator', 'mode=simple');
          }}
          className={mobileLinkClass(isSimpleCalculatorActive)}
        >
          احسب نظامك
        </a>
        <a
          href="/site-map"
          onClick={(e) => {
            e.preventDefault();
            onNavigateServiceSection('site-map');
          }}
          className={mobileLinkClass(isSiteMapActive)}
        >
          خرائط جوجل
        </a>
        <a
          href="/equipment"
          onClick={(e) => {
            e.preventDefault();
            onNavigateServiceSection('bos-components');
          }}
          className={mobileLinkClass(activeServiceId === 'bos-components' || currentPath === '/equipment')}
        >
          القطع المناسبة
        </a>
        <a
          href="/installation"
          onClick={(e) => {
            e.preventDefault();
            onNavigateInstallGuide();
          }}
          className={mobileLinkClass(isInstallGuideRoot)}
        >
          خطوات التركيب
        </a>
        <a
          href="/news"
          onClick={(e) => {
            e.preventDefault();
            onNavigateServiceSection('news');
          }}
          className={mobileLinkClass(isKnowledgeHubActive)}
        >
          المعرفة والأخبار
        </a>
        <a
          href="/services?track=engineer"
          onClick={(e) => {
            e.preventDefault();
            onNavigateServices('engineer');
          }}
          className={mobileLinkClass(isEngineerPortalActive)}
        >
          تحليلات المهندسين
        </a>
      </nav>
    </header>
  );
};
