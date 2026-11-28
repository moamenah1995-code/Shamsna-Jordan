import React, { useState } from 'react';
import { ArrowDownLeft, Sun } from 'lucide-react';

interface HeroSectionProps {
  onScrollToCalculator: () => void;
  onOpenReportModal: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onScrollToCalculator,
  onOpenReportModal,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section className="bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Text Column */}
          <div className="lg:col-span-6 flex flex-col justify-between py-1">
            <div>
              <p className="text-xs sm:text-sm font-medium text-amber-700 mb-4 flex flex-wrap items-center gap-2">
                <span>معايير الإشعاع الشمسي في الأردن</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>تعرفة الكهرباء الأردنية</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>12 محافظة</span>
              </p>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold text-slate-900 leading-[1.25] tracking-tight text-balance mb-5">
                احسب حجم نظام الطاقة الشمسية وتكلفته وفترة الاسترداد في الأردن
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mb-7">
                أداة هندسية ومالية فورية تحوّل فاتورتك الشهرية أو استهلاكك بالكيلوواط إلى دراسة دقيقة: عدد الألواح، المساحة المطلوبة، التكلفة بالدينار الأردني، ومنحنى التوفير لـ 25 عاماً.
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onScrollToCalculator}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm sm:text-base font-bold text-slate-950 bg-amber-400 hover:bg-amber-500 active:scale-[0.98] rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
                >
                  <span>احسب نظامك الآن</span>
                  <ArrowDownLeft className="w-4 h-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onOpenReportModal}
                  className="px-4 py-3 text-sm font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  معاينة التقرير الهندسي المفصل
                </button>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-100 grid grid-cols-3 gap-4">
              <div>
                <div className="font-mono-num text-lg sm:text-xl font-bold text-slate-900">
                  5.2 – 6.1
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  ساعات ذروة يومية (PSH)
                </div>
              </div>
              <div>
                <div className="font-mono-num text-lg sm:text-xl font-bold text-emerald-700">
                  81%
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  معامل الأداء الهندسي (PR)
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
                  src="/src/assets/images/hero_jordan_solar_1795740565162.jpg"
                  alt="منظومة ألواح شمسية حديثة مركبة على سطح منزل حجري في عمّان، الأردن"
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
      </div>
    </section>
  );
};
