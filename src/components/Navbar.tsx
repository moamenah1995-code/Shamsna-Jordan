import React from 'react';

interface NavbarProps {
  onOpenLeadModal: () => void;
  onOpenRoofMapTab: () => void;
  onNavigateHome: () => void;
  onNavigateEngineer: () => void;
  onNavigateProCalculator: () => void;
  onNavigateSection: (sectionId: string) => void;
  isEngineerRoute?: boolean;
  isProCalculatorRoute?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenLeadModal,
  onOpenRoofMapTab,
  onNavigateHome,
  onNavigateEngineer,
  onNavigateProCalculator,
  onNavigateSection,
  isEngineerRoute = false,
  isProCalculatorRoute = false,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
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

        {/* Zone 2: concise single-line nav links (5 items max) */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden md:flex items-center gap-5 text-sm font-medium text-slate-600"
        >
          <a
            href="#calculator"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('calculator');
            }}
            className="hover:text-slate-900 hover:underline underline-offset-8 decoration-amber-500 transition-colors whitespace-nowrap shrink-0"
          >
            الحاسبة الفورية
          </a>
          <a
            href="/pro-calculator"
            onClick={(e) => {
              e.preventDefault();
              onNavigateProCalculator();
            }}
            className={`hover:text-slate-900 hover:underline underline-offset-8 decoration-amber-500 transition-colors whitespace-nowrap shrink-0 ${
              isProCalculatorRoute ? 'text-amber-700 font-bold underline underline-offset-8' : ''
            }`}
          >
            الحاسبة المطوّرة
          </a>
          <a
            href="/engineer"
            onClick={(e) => {
              e.preventDefault();
              onNavigateEngineer();
            }}
            className={`hover:text-slate-900 hover:underline underline-offset-8 decoration-amber-500 transition-colors whitespace-nowrap shrink-0 ${
              isEngineerRoute ? 'text-amber-700 font-bold underline underline-offset-8' : ''
            }`}
          >
            نظام المهندس الشمسي
          </a>
          <a
            href="#site-analyzer"
            onClick={(e) => {
              e.preventDefault();
              onOpenRoofMapTab();
            }}
            className="hover:text-slate-900 hover:underline underline-offset-8 decoration-amber-500 transition-colors whitespace-nowrap shrink-0"
          >
            تحليل السطح والخريطة
          </a>
          <a
            href="#engineering-report"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('engineering-report');
            }}
            className="hover:text-slate-900 hover:underline underline-offset-8 decoration-amber-500 transition-colors whitespace-nowrap shrink-0"
          >
            التقرير المفصل
          </a>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenLeadModal}
            className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 active:scale-[0.98] rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
          >
            اطلب عروض أسعار
          </button>
        </div>
      </div>

      {/* Compact single-line mobile navigation strip */}
      <nav
        aria-label="التنقل السريع للجوال"
        className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-medium text-slate-600"
      >
        <a
          href="#calculator"
          onClick={(e) => {
            e.preventDefault();
            onNavigateSection('calculator');
          }}
          className="hover:text-slate-900 whitespace-nowrap shrink-0"
        >
          الحاسبة الفورية
        </a>
        <a
          href="/pro-calculator"
          onClick={(e) => {
            e.preventDefault();
            onNavigateProCalculator();
          }}
          className={`whitespace-nowrap shrink-0 ${
            isProCalculatorRoute ? 'text-amber-700 font-bold' : 'hover:text-slate-900'
          }`}
        >
          الحاسبة المطوّرة
        </a>
        <a
          href="/engineer"
          onClick={(e) => {
            e.preventDefault();
            onNavigateEngineer();
          }}
          className={`whitespace-nowrap shrink-0 ${
            isEngineerRoute ? 'text-amber-700 font-bold' : 'hover:text-slate-900'
          }`}
        >
          نظام المهندس
        </a>
        <a
          href="#site-analyzer"
          onClick={(e) => {
            e.preventDefault();
            onOpenRoofMapTab();
          }}
          className="hover:text-slate-900 whitespace-nowrap shrink-0"
        >
          تحليل السطح
        </a>
        <a
          href="#solar-news"
          onClick={(e) => {
            e.preventDefault();
            onNavigateSection('solar-news');
          }}
          className="hover:text-slate-900 whitespace-nowrap shrink-0"
        >
          أخبار الشمس
        </a>
      </nav>
    </header>
  );
};
