import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, FileText, Globe } from 'lucide-react';
import type { AudienceTrack, SiteServiceId } from '../data/siteServices';
import { useLanguage } from '../context/LanguageContext';
import { BrandLogo } from './BrandLogo';

interface NavbarProps {
  onOpenQuotePage: () => void;
  onNavigateHome: () => void;
  onNavigateInstallGuide?: () => void;
  onNavigateServices: (track?: AudienceTrack) => void;
  onNavigateServiceSection: (serviceId: SiteServiceId, query?: string) => void;
  onNavigateVisitorPortal?: () => void;
  currentPath?: string;
  currentSearch?: string;
  activeServiceId?: SiteServiceId | null;
  isEngineerRoute?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenQuotePage,
  onNavigateHome,
  onNavigateServices,
  onNavigateServiceSection,
  onNavigateVisitorPortal,
  currentPath = '/',
  currentSearch = '',
  activeServiceId = null,
  isEngineerRoute = false,
}) => {
  const { t, isEn, toggleLang } = useLanguage();
  const isHomeActive = currentPath === '/';
  const isVisitorPortalActive =
    currentPath === '/visitor' || currentPath.startsWith('/visitor/');
  const isEngineerPortalActive =
    isEngineerRoute ||
    currentPath === '/engineer' ||
    (currentPath === '/services' && currentSearch.includes('track=engineer')) ||
    activeServiceId === 'pro-calculator' ||
    activeServiceId === 'battery-calculator';
  const isDirectoryActive =
    currentPath === '/sections' ||
    (currentPath === '/services' && !currentSearch.includes('track=engineer'));
  const isKnowledgeHubActive =
    currentPath === '/knowledge-hub' ||
    currentPath === '/news' ||
    currentPath === '/articles' ||
    activeServiceId === 'news';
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

  const handleOpenVisitor = () => {
    if (onNavigateVisitorPortal) {
      onNavigateVisitorPortal();
    } else {
      onNavigateServices('visitor');
    }
  };

  const navLinkClass = (active: boolean) =>
    `inline-flex items-center min-h-[44px] px-1 hover:text-slate-900 hover:underline underline-offset-8 decoration-amber-500 transition-colors whitespace-nowrap shrink-0 ${
      active ? 'text-amber-800 font-bold underline underline-offset-8' : ''
    }`;

  const mobileLinkClass = (active: boolean) =>
    `inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg whitespace-nowrap shrink-0 transition-colors ${
      active
        ? 'text-amber-800 font-bold bg-amber-50/70'
        : 'text-slate-700 hover:text-slate-900 hover:bg-slate-50'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark + icon */}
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
            {t('شمسنا الأردن', 'Shamsna Jordan')}
          </span>
        </a>

        {/* Zone 2: 5 crisp navigation links */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden md:flex items-center gap-5 lg:gap-6 text-sm font-medium text-slate-600"
        >
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigateHome();
            }}
            className={navLinkClass(isHomeActive)}
          >
            {t('الرئيسية', 'Home')}
          </a>
          <a
            href="/visitor"
            onClick={(e) => {
              e.preventDefault();
              handleOpenVisitor();
            }}
            className={navLinkClass(isVisitorPortalActive)}
          >
            {t('بوابة الزوار', 'Visitor Portal')}
          </a>
          <a
            href="/engineer"
            onClick={(e) => {
              e.preventDefault();
              onNavigateServiceSection('engineer');
            }}
            className={navLinkClass(isEngineerPortalActive)}
          >
            {t('لوحة المهندسين', 'Engineer Desk')}
          </a>
          <a
            href="/services"
            onClick={(e) => {
              e.preventDefault();
              onNavigateServices('visitor');
            }}
            className={navLinkClass(isDirectoryActive)}
          >
            {t('كل الأدوات', 'All Tools')}
          </a>
          <a
            href="/news"
            onClick={(e) => {
              e.preventDefault();
              onNavigateServiceSection('news');
            }}
            className={navLinkClass(isKnowledgeHubActive)}
          >
            {t('المعرفة والأخبار', 'Knowledge Hub')}
          </a>
        </nav>

        {/* Zone 3: Language toggle + 1 primary CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleLang}
            aria-label={t('Switch to English', 'التبديل إلى العربية')}
            className="inline-flex items-center gap-1 min-h-[40px] px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:border-slate-900 text-xs font-bold text-slate-800 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <Globe className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
            <span>{isEn ? 'عربي' : 'EN'}</span>
          </button>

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
              {isQuoteRoute ? (
                <CheckCircle2
                  className="relative z-10 w-4 h-4 text-slate-950 shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <FileText
                  className="relative z-10 w-4 h-4 text-amber-400 shrink-0"
                  aria-hidden="true"
                />
              )}

              <span className="relative z-10">{t('طلب عروض أسعار', 'Request Quotes')}</span>

              {!isQuoteRoute &&
                (isEn ? (
                  <ArrowRight
                    className="relative z-10 w-3.5 h-3.5 text-amber-300 opacity-85 shrink-0 transition-transform duration-200 group-hover/cta:translate-x-1"
                    aria-hidden="true"
                  />
                ) : (
                  <ArrowLeft
                    className="relative z-10 w-3.5 h-3.5 text-amber-300 opacity-85 shrink-0 transition-transform duration-200 group-hover/cta:-translate-x-1"
                    aria-hidden="true"
                  />
                ))}
            </button>
          </div>
        </div>
      </div>

      {/* Compact single-line mobile navigation strip */}
      <nav
        aria-label="التنقل السريع للجوال"
        className="md:hidden border-t border-slate-100 px-3 flex items-center gap-2 overflow-x-auto text-xs font-semibold text-slate-700"
      >
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigateHome();
          }}
          className={mobileLinkClass(isHomeActive)}
        >
          {t('الرئيسية', 'Home')}
        </a>
        <a
          href="/visitor"
          onClick={(e) => {
            e.preventDefault();
            handleOpenVisitor();
          }}
          className={mobileLinkClass(isVisitorPortalActive)}
        >
          {t('بوابة الزوار', 'Visitor Portal')}
        </a>
        <a
          href="/engineer"
          onClick={(e) => {
            e.preventDefault();
            onNavigateServiceSection('engineer');
          }}
          className={mobileLinkClass(isEngineerPortalActive)}
        >
          {t('لوحة المهندسين', 'Engineer Desk')}
        </a>
        <a
          href="/services"
          onClick={(e) => {
            e.preventDefault();
            onNavigateServices('visitor');
          }}
          className={mobileLinkClass(isDirectoryActive)}
        >
          {t('كل الأدوات', 'All Tools')}
        </a>
        <a
          href="/news"
          onClick={(e) => {
            e.preventDefault();
            onNavigateServiceSection('news');
          }}
          className={mobileLinkClass(isKnowledgeHubActive)}
        >
          {t('المعرفة والأخبار', 'Knowledge Hub')}
        </a>
      </nav>
    </header>
  );
};
