import React, { useState } from 'react';
import { ArrowLeft, Sun } from 'lucide-react';
import heroJordanSolarImg from '../assets/images/hero_jordan_solar_1795740565162.jpg';

interface HomeOverviewPageProps {
  onEnterServices: () => void;
}

const PLATFORM_GOALS = [
  {
    num: '01',
    title: 'حسابات دقيقة وفق تعرفة الأردن (EMRC)',
    desc: 'تحويل الفاتورة الشهرية أو الاستهلاك بالكيلوواط إلى حجم منظومة واقعي يراعي شرائح الكهرباء الأردنية وصافي الفوترة وحدود 1 فاز و3 فاز.',
  },
  {
    num: '02',
    title: 'تخطيط جغرافي وجدول صيانة حسب محافظتك',
    desc: 'تقدير مساحة السطح والظلال عبر القمر الصناعي، وتوليد جدول صيانة دوري لتنظيف الألواح وفحص العاكس وشد البراغي وفق مناخ كل محافظة.',
  },
  {
    num: '03',
    title: 'استقلالية هندسية وشفافية في التكاليف',
    desc: 'دراسات محايدة بعيداً عن المبالغات التسويقية، مع حساب التدهور السنوي، صافي القيمة الحالية (NPV)، وفترة استرداد رأس المال لـ 25 عاماً.',
  },
  {
    num: '04',
    title: 'بيئة متكاملة للمواطن والمهندس المختص',
    desc: 'من حاسبة منزلية سريعة وتقرير PDF جاهز للمقارنة، إلى نظام مهندس متكامل لإعداد جدول الكميات (BOQ) ومواصفات البطاريات والتراخيص.',
  },
];

export const HomeOverviewPage: React.FC<HomeOverviewPageProps> = ({ onEnterServices }) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div dir="rtl" className="bg-white">
      {/* 1. Concise Hero Introduction */}
      <section className="border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between py-1">
              <div>
                <div className="text-xs sm:text-sm font-medium text-amber-700 mb-3 flex flex-wrap items-center gap-2">
                  <span>منصة شمسنا الأردن</span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span>دراسات الطاقة الشمسية</span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span>جميع محافظات المملكة</span>
                </div>

                <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold text-slate-900 leading-[1.25] tracking-tight text-balance mb-4">
                  دليلك الهندسي والمالي الموثوق لأنظمة الطاقة الشمسية في الأردن
                </h1>

                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl mb-7">
                  تهدف منصة «شمسنا الأردن» إلى تمكين أصحاب المنازل والمنشآت والمهندسين من حساب جدوى
                  الطاقة الشمسية بدقة، وفهم شروط الربط لدى شركات الكهرباء الأردنية، واختيار المواصفات
                  وبرامج الصيانة المناسبة قبل التعاقد.
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onEnterServices}
                    className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm sm:text-base font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 active:scale-[0.98] rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
                  >
                    <span>الانتقال إلى خدمات الموقع</span>
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="mt-10 pt-6 border-t border-slate-100 grid grid-cols-3 gap-4">
                <div>
                  <div className="font-mono-num text-lg sm:text-xl font-bold text-slate-900">
                    12 محافظة
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    تغطية إشعاع ومناخ كاملة
                  </div>
                </div>
                <div>
                  <div className="font-mono-num text-lg sm:text-xl font-bold text-emerald-700">
                    8 أقسام
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    حاسبات، مكونات BOS، صيانة وأخبار
                  </div>
                </div>
                <div>
                  <div className="font-mono-num text-lg sm:text-xl font-bold text-slate-900">
                    25 سنة
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    تحليل الجدوى والتدفق النقدي
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-64 sm:h-80 lg:h-full min-h-[300px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                {!imgFailed ? (
                  <img
                    src={heroJordanSolarImg}
                    alt="منظومة ألواح شمسية حديثة مركبة على سطح منزل حجري في عمّان، الأردن"
                    width={1200}
                    height={675}
                    decoding="async"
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
                <div className="absolute bottom-0 inset-x-0 p-5 text-white">
                  <p className="text-xs text-amber-300 font-medium mb-1">
                    معايير هندسية أردنية مستقلة
                  </p>
                  <p className="text-sm font-medium text-white/95">
                    متوافقة مع أنظمة JEPCO و IDECO و EDCO وتعليمات هيئة تنظيم قطاع الطاقة
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Platform Goals Summary */}
      <section className="bg-slate-50 py-12 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div className="max-w-2xl">
              <div className="text-xs font-semibold text-amber-700 mb-1.5">
                رسالة المنصة وأهدافها
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                لماذا أُنشئت منصة شمسنا الأردن؟
              </h2>
            </div>

            <button
              type="button"
              onClick={onEnterServices}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
            >
              <span>استعراض جميع خدمات الموقع</span>
              <ArrowLeft className="w-4 h-4 text-amber-400" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {PLATFORM_GOALS.map((goal) => (
              <div
                key={goal.num}
                className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2"
              >
                <div className="font-mono-num text-xs font-bold text-amber-700">
                  {goal.num}.
                </div>
                <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
                  {goal.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{goal.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomeOverviewPage;
