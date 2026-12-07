import React from 'react';
import type { SiteServiceId } from '../data/siteServices';

interface NavbarProps {
  onOpenQuotePage: () => void;
  onNavigateHome: () => void;
  onNavigateSections: () => void;
  onNavigateServices: () => void;
  onNavigateServiceSection: (serviceId: SiteServiceId) => void;
  currentPath?: string;
  activeServiceId?: SiteServiceId | null;
  isEngineerRoute?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenQuotePage,
  onNavigateHome,
  onNavigateSections,
  onNavigateServices,
  onNavigateServiceSection,
  currentPath = '/',
  activeServiceId = null,
  isEngineerRoute = false,
}) => {
  const isSectionsRoot = currentPath === '/sections';
  const isServicesRoot = currentPath === '/services';
  const isQuoteRoute = currentPath === '/quote';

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

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden md:flex items-center gap-5 text-sm font-medium text-slate-600"
        >
          <a
            href="/sections"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSections();
            }}
            className={`hover:text-slate-900 hover:underline underline-offset-8 decoration-amber-500 transition-colors whitespace-nowrap shrink-0 ${
              isSectionsRoot ? 'text-amber-700 font-bold underline underline-offset-8' : ''
            }`}
          >
            أقسام الموقع
          </a>
          <a
            href="/services"
            onClick={(e) => {
              e.preventDefault();
              onNavigateServices();
            }}
            className={`hover:text-slate-900 hover:underline underline-offset-8 decoration-amber-500 transition-colors whitespace-nowrap shrink-0 ${
              isServicesRoot ? 'text-amber-700 font-bold underline underline-offset-8' : ''
            }`}
          >
            خدمات الموقع
          </a>
          <a
            href="/calculator"
            onClick={(e) => {
              e.preventDefault();
              onNavigateServiceSection('calculator');
            }}
            className={`hover:text-slate-900 hover:underline underline-offset-8 decoration-amber-500 transition-colors whitespace-nowrap shrink-0 ${
              activeServiceId === 'calculator'
                ? 'text-amber-700 font-bold underline underline-offset-8'
                : ''
            }`}
          >
            الحاسبة الشمسية
          </a>
          <a
            href="/engineer"
            onClick={(e) => {
              e.preventDefault();
              onNavigateServiceSection('engineer');
            }}
            className={`hover:text-slate-900 hover:underline underline-offset-8 decoration-amber-500 transition-colors whitespace-nowrap shrink-0 ${
              isEngineerRoute ? 'text-amber-700 font-bold underline underline-offset-8' : ''
            }`}
          >
            نظام المهندس
          </a>
          <a
            href="/news"
            onClick={(e) => {
              e.preventDefault();
              onNavigateServiceSection('news');
            }}
            className={`hover:text-slate-900 hover:underline underline-offset-8 decoration-amber-500 transition-colors whitespace-nowrap shrink-0 ${
              activeServiceId === 'news'
                ? 'text-amber-700 font-bold underline underline-offset-8'
                : ''
            }`}
          >
            أخبار المهندس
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
          href="/sections"
          onClick={(e) => {
            e.preventDefault();
            onNavigateSections();
          }}
          className={`whitespace-nowrap shrink-0 ${
            isSectionsRoot ? 'text-amber-700 font-bold' : 'hover:text-slate-900'
          }`}
        >
          أقسام الموقع
        </a>
        <a
          href="/services"
          onClick={(e) => {
            e.preventDefault();
            onNavigateServices();
          }}
          className={`whitespace-nowrap shrink-0 ${
            isServicesRoot ? 'text-amber-700 font-bold' : 'hover:text-slate-900'
          }`}
        >
          خدمات الموقع
        </a>
        <a
          href="/calculator"
          onClick={(e) => {
            e.preventDefault();
            onNavigateServiceSection('calculator');
          }}
          className={`whitespace-nowrap shrink-0 ${
            activeServiceId === 'calculator' ? 'text-amber-700 font-bold' : 'hover:text-slate-900'
          }`}
        >
          الحاسبة الشمسية
        </a>
        <a
          href="/engineer"
          onClick={(e) => {
            e.preventDefault();
            onNavigateServiceSection('engineer');
          }}
          className={`whitespace-nowrap shrink-0 ${
            isEngineerRoute ? 'text-amber-700 font-bold' : 'hover:text-slate-900'
          }`}
        >
          نظام المهندس
        </a>
        <a
          href="/news"
          onClick={(e) => {
            e.preventDefault();
            onNavigateServiceSection('news');
          }}
          className={`whitespace-nowrap shrink-0 ${
            activeServiceId === 'news' ? 'text-amber-700 font-bold' : 'hover:text-slate-900'
          }`}
        >
          أخبار المهندس
        </a>
      </nav>
    </header>
  );
};
