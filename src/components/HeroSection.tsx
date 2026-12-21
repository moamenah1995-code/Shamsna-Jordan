import React, { useState } from 'react';
import { ArrowDownLeft, CheckCircle2, RotateCcw, Sun, Wrench } from 'lucide-react';
import heroJordanSolarImg from '../assets/images/hero_jordan_solar_1795740565162.webp';
import type { SeoPageConfig } from '../data/seoPages';
import { BrandLogo } from './BrandLogo';

interface HeroSectionProps {
  onScrollToCalculator: () => void;
  onOpenReportModal: () => void;
  activeSeoPage: SeoPageConfig | null;
  onNavigateSeoPath: (path: string) => void;
  onNavigateEngineer?: () => void;
}

const QUICK_SEO_LINKS: Array<{ path: string; label: string }> = [
  { path: '/solar/amman', label: 'عمّان' },
  { path: '/solar/irbid', label: 'إربد' },
  { path: '/solar/zarqa', label: 'الزرقاء' },
  { path: '/solar/aqaba', label: 'العقبة' },
  { path: '/cost-3kw-jordan', label: 'نظام 3 كيلوواط' },
  { path: '/cost-5kw-jordan', label: 'نظام 5 كيلوواط' },
  { path: '/cost-10kw-jordan', label: 'نظام 10 كيلوواط' },
];

export const HeroSection: React.FC<HeroSectionProps> = ({
  onScrollToCalculator,
  onOpenReportModal,
  activeSeoPage,
  onNavigateSeoPath,
  onNavigateEngineer,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section className="bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Text Column */}
          <div className="lg:col-span-6 flex flex-col justify-between py-1">
            <div>
              <div className="text-xs sm:text-sm font-medium text-amber-700 mb-3 flex flex-wrap items-center gap-2">
                <span>صافي الفوترة EMRC</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>تعرفة الكهرباء الأردنية</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>12 محافظة</span>
                {activeSeoPage && (
                  <>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <button
                      type="button"
                      onClick={() => onNavigateSeoPath('/')}
                      className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 underline cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      <span>الصفحة الرئيسية</span>
                    </button>
                  </>
                )}
              </div>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.55rem] font-extrabold text-slate-900 leading-[1.25] tracking-tight text-balance mb-4">
                {activeSeoPage
                  ? activeSeoPage.h1
                  : 'احسب حجم نظام الطاقة الشمسية وتكلفته وفترة الاسترداد في الأردن'}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mb-5">
                {activeSeoPage
                  ? activeSeoPage.subtitleAr
                  : 'أداة تقدير أولي ومالي فورية تحوّل فاتورتك الشهرية أو استهلاكك بالكيلوواط إلى دراسة جدوى مبدئية: صافي الفوترة، النظام الهجين أو المتصل بالشبكة، وحدود 1 فاز و3 فاز — تمهيداً للكشف الميداني والدراسة المختومة.'}
              </p>

              {activeSeoPage && (
                <div className="space-y-2.5 mb-6">
                  {activeSeoPage.localNote && (
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed bg-amber-50/70 border border-amber-200 rounded-xl px-3.5 py-2.5">
                      {activeSeoPage.localNote}
                    </p>
                  )}
                  {activeSeoPage.highlights.length > 0 && (
                    <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                      {activeSeoPage.highlights.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onScrollToCalculator}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm sm:text-base font-bold text-slate-950 bg-amber-400 hover:bg-amber-500 active:scale-[0.98] rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
                >
                  <span>احسب نظامك الآن</span>
                  <ArrowDownLeft className="w-4 h-4" aria-hidden="true" />
                </button>

                {onNavigateEngineer && (
                  <button
                    type="button"
                    onClick={onNavigateEngineer}
                    className="inline-flex items-center gap-2 px-4 py-3 text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 active:scale-[0.98] rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Wrench className="w-4 h-4 text-amber-400" aria-hidden="true" />
                    <span>نظام المهندس الشمسي (5 مراحل)</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onOpenReportModal}
                  className="px-3.5 py-3 text-sm font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  تقرير PDF المفصل
                </button>
              </div>

              {/* Clean SEO Quick Links */}
              <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-500">
                <span className="font-semibold text-slate-700">أدلة سريعة:</span>
                {QUICK_SEO_LINKS.map((item) => {
                  const isActive = activeSeoPage?.path === item.path;
                  return (
                    <a
                      key={item.path}
                      href={item.path}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigateSeoPath(item.path);
                      }}
                      className={`hover:text-amber-700 transition-colors ${
                        isActive ? 'font-bold text-amber-700 underline underline-offset-4' : ''
                      }`}
                    >
                      {item.label}
                    </a>
                  );
                })}
                <span aria-hidden="true" className="text-slate-300">·</span>
                <a
                  href="#solar-news"
                  onClick={(e) => {
                    e.preventDefault();
                    const el = document.getElementById('solar-news');
                    if (el) {
                      el.scrollIntoView({ behavior: 'smooth' });
                    } else {
                      onNavigateSeoPath('/#solar-news');
                    }
                  }}
                  className="font-semibold text-amber-700 hover:text-amber-800 transition-colors"
                >
                  أخبار واكتشافات الشمس اليوم
                </a>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-100 grid grid-cols-3 gap-4">
              <div>
                <div className="font-mono-num text-lg sm:text-xl font-bold text-slate-900">
                  5.2 – 6.1
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  ساعات ذروة يومية (PVGIS 5.3)
                </div>
              </div>
              <div>
                <div className="font-mono-num text-lg sm:text-xl font-bold text-emerald-700">
                  75%–80%
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  معامل الأداء الهندسي (PR · افتراضي 79%)
                </div>
              </div>
              <div>
                <div className="font-mono-num text-lg sm:text-xl font-bold text-slate-900">
                  25 سنة
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  تحليل التدفق النقدي
                </div>
              </div>
            </div>
          </div>

          {/* Media Column */}
          <div className="lg:col-span-6">
            <div className="relative h-64 sm:h-80 lg:h-full min-h-[290px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
              {!imgFailed ? (
                <img
                  src={heroJordanSolarImg}
                  alt="منظومة ألواح شمسية حديثة مركبة على سطح منزل حجري في عمّان، الأردن"
                  width={960}
                  height={536}
                  loading="eager"
                  decoding="sync"
                  fetchPriority="high"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-amber-50 via-slate-100 to-emerald-50 p-6 text-center">
                  <Sun className="w-12 h-12 text-amber-500 mb-3" aria-hidden="true" />
                  <p className="font-display font-bold text-slate-800">
                    منظومات الطاقة الشمسية السكنية والتجارية في الأردن
                  </p>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent pointer-events-none" />
              <div className="absolute top-4 left-4 pointer-events-none">
                <BrandLogo
                  variant="seal"
                  sizeClass="w-20 h-20"
                  className="shadow-md border-white/80"
                  alt="شعار شمسنا الأردن"
                />
              </div>
              <div className="absolute bottom-0 inset-x-0 p-5 text-white">
                <p className="text-xs text-amber-300 font-medium mb-1">
                  معدل سطوع يتجاوز 300 يوم مشمس سنوياً
                </p>
                <p className="text-sm font-medium text-white/95">
                  متوافقة مع شروط الربط لدى JEPCO و IDECO و EDCO
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 3-Step How It Works Strip */}
        <div className="mt-8 pt-6 border-t border-slate-200">
          <div className="text-xs font-extrabold text-slate-900 mb-3">كيف تعمل المنصة؟</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-center gap-3">
              <span className="w-7 h-7 rounded-lg bg-amber-400 text-slate-950 font-mono-num font-extrabold flex items-center justify-center shrink-0">
                1
              </span>
              <span className="font-bold text-slate-800">
                اختر محافظتك وأدخل بيانات استهلاكك.
              </span>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-center gap-3">
              <span className="w-7 h-7 rounded-lg bg-slate-900 text-amber-400 font-mono-num font-extrabold flex items-center justify-center shrink-0">
                2
              </span>
              <span className="font-bold text-slate-800">
                احصل على تقدير هندسي فوري للحجم والتكلفة.
              </span>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex items-center gap-3">
              <span className="w-7 h-7 rounded-lg bg-emerald-700 text-white font-mono-num font-extrabold flex items-center justify-center shrink-0">
                3
              </span>
              <span className="font-bold text-slate-800">
                تواصل مع المهندسة مؤمنة لاستشارة مخصصة أو زيارة ميدانية.
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
