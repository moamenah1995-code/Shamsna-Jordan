import React, { useState } from 'react';
import { ArrowLeft, Calculator, LayoutGrid, Sun } from 'lucide-react';
import onGridRooftopImg from '../assets/images/jordan_ongrid_rooftop_1796558217323.jpg';

interface HomeOverviewPageProps {
  onStartCalculator: () => void;
  onEnterSections: () => void;
}

export const HomeOverviewPage: React.FC<HomeOverviewPageProps> = ({
  onStartCalculator,
  onEnterSections,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <div dir="rtl" className="bg-white min-h-[calc(100vh-8.5rem)] flex items-center">
      <section className="w-full py-10 sm:py-14 lg:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            {/* Brand Identity, Logo, Platform Definition & Two Primary Choices */}
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              {/* Platform Logo + Name */}
              <div className="flex items-center gap-3.5">
                <div
                  className="w-14 h-14 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-amber-400 shrink-0"
                  aria-hidden="true"
                >
                  <Sun className="w-7 h-7" />
                </div>
                <div>
                  <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-slate-900 leading-tight tracking-tight">
                    شمسنا الأردن
                  </h1>
                  <p className="text-xs sm:text-sm font-semibold text-amber-700 mt-0.5">
                    منصة الجدوى والدراسات الهندسية للطاقة الشمسية في الأردن
                  </p>
                </div>
              </div>

              {/* Platform Definition */}
              <div className="space-y-3 max-w-xl">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 leading-snug text-balance">
                  منصة أردنية مستقلة لتقدير حجم وتكلفة وعائد منظومتك الشمسية بدقة هندسية
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  حسابات ومواصفات هندسية مجانية لمحافظات المملكة الـ 12 وفق تعرفة EMRC ومعايير JEPCO و IDECO و EDCO وبيانات PVGIS 5.3، بإشراف م. مؤمنه العليمات.
                </p>
              </div>

              {/* Two Requested Primary Navigation Choices Below */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onStartCalculator}
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-4 text-sm sm:text-base font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 active:scale-[0.98] rounded-xl transition-all whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
                >
                  <Calculator className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>احسب حجم نظامك في دقيقة</span>
                  <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onEnterSections}
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-4 text-sm sm:text-base font-bold text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 active:scale-[0.98] rounded-xl transition-all whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700"
                >
                  <LayoutGrid className="w-5 h-5 text-amber-700 shrink-0" aria-hidden="true" />
                  <span>أقسام الموقع</span>
                  <ArrowLeft className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Clean Visual Focal Carrier */}
            <div className="lg:col-span-6">
              <div className="relative h-72 sm:h-96 lg:h-full lg:min-h-[420px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                {!heroImgFailed ? (
                  <img
                    src={onGridRooftopImg}
                    alt="منظومة ألواح شمسية مركبة على سطح منزل حجري في عمّان، الأردن"
                    width={1200}
                    height={900}
                    decoding="async"
                    fetchPriority="high"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-amber-50 via-slate-100 to-emerald-50 p-6 text-center">
                    <Sun className="w-12 h-12 text-amber-500 mb-3" aria-hidden="true" />
                    <p className="font-display font-bold text-slate-800">
                      شمسنا الأردن — منصة الطاقة الشمسية الهندسية
                    </p>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent pointer-events-none" />
                <div className="absolute bottom-0 inset-x-0 p-5 text-white">
                  <p className="text-xs text-amber-300 font-semibold mb-1">
                    بيانات الإشعاع: PVGIS 5.3 / Global Solar Atlas · لجميع محافظات الأردن الـ 12
                  </p>
                  <p className="text-sm font-medium text-white/95">
                    تقديرات متوافقة مع JEPCO و IDECO و EDCO — مجانية بالكامل 100%
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomeOverviewPage;
