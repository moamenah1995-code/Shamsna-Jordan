import React, { useState } from 'react';
import {
  ArrowLeft,
  Building2,
  Compass,
  Factory,
  HardHat,
  Home,
  Sun,
  UserCheck,
} from 'lucide-react';
import type { AudienceTrack, SiteServiceId } from '../data/siteServices';
import type { VisitorSectorKey } from '../utils/visitorFlowStorage';
import { BrandLogo } from './BrandLogo';

interface HomeOverviewPageProps {
  onStartCalculator: () => void;
  onOpenInstallGuide: () => void;
  onOpenEngineer: () => void;
  onOpenVisitorPortal?: (sector?: VisitorSectorKey) => void;
  onOpenMethodology: (tab?: string) => void;
  onOpenServices: (track?: AudienceTrack) => void;
  onOpenServiceSection?: (serviceId: SiteServiceId, query?: string) => void;
  onOpenQuotePage?: () => void;
  onOpenAboutContact?: () => void;
}

export const HomeOverviewPage: React.FC<HomeOverviewPageProps> = ({
  onStartCalculator,
  onOpenInstallGuide,
  onOpenEngineer,
  onOpenVisitorPortal,
  onOpenServices,
  onOpenServiceSection,
  onOpenQuotePage,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const handleOpenVisitor = (sector?: VisitorSectorKey) => {
    if (onOpenVisitorPortal) {
      onOpenVisitorPortal(sector);
    } else {
      onStartCalculator();
    }
  };

  return (
    <div dir="rtl" className="bg-white">
      <section className="w-full py-10 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-12">
          {/* Brand Header & Uncluttered Value Proposition */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="flex items-center gap-3.5">
                <BrandLogo
                  variant="seal"
                  sizeClass="w-14 h-14 sm:w-16 sm:h-16"
                  alt="الشعار الرسمي لمنصة شمسنا الأردن"
                />
                <div>
                  <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900 leading-tight tracking-tight">
                    شمسنا الأردن
                  </h1>
                  <p className="text-xs sm:text-sm font-semibold text-amber-800 mt-0.5">
                    منصة هندسة وحسابات الطاقة الشمسية في الأردن
                  </p>
                </div>
              </div>

              <h2 className="font-display text-xl sm:text-3xl font-extrabold text-slate-900 leading-snug text-balance">
                مسار واضح وبسيط لحساب وتصميم مشروعك الشمسي بدون تشتت
              </h2>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                اختر صفتك للبدء فوراً: مسار متدرج وهادئ للزوار وأصحاب المشاريع (منازل، منشآت تجارية، مصانع)، أو لوحة تحكم هندسية متكاملة للمهندسين والمختصين.
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-slate-500">
                <span>مجاني بالكامل</span>
                <span aria-hidden="true">·</span>
                <span>تغطية المحافظات الـ 12 (JEPCO · IDECO · EDCO)</span>
                <span aria-hidden="true">·</span>
                <span>إشراف م. مؤمنة أحمد العليمات</span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative h-56 sm:h-64 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                {!heroImgFailed ? (
                  <img
                    src="/assets/images/hero-rooftop-960.webp"
                    srcSet="/assets/images/hero-rooftop-480.webp 480w, /assets/images/hero-rooftop-680.webp 680w, /assets/images/hero-rooftop-960.webp 960w"
                    sizes="(max-width: 1024px) calc(100vw - 2rem), 420px"
                    alt="منظومة ألواح شمسية في الأردن"
                    width={960}
                    height={717}
                    loading="eager"
                    decoding="sync"
                    fetchPriority="high"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 p-6 text-center">
                    <Sun className="w-10 h-10 text-amber-700 mb-2" aria-hidden="true" />
                    <span className="font-display font-bold text-sm text-slate-800">
                      شمسنا الأردن
                    </span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent pointer-events-none" />
                <div className="absolute bottom-0 inset-x-0 p-4 text-white">
                  <p className="text-[11px] font-semibold text-amber-300">
                    معايير PVGIS 5.3 · صافي الفوترة الأردني
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Level 1 Entry Gateway: TWO main choices ONLY */}
          <div className="pt-8 border-t border-slate-200 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
                كيف تود الدخول إلى المنصة؟
              </h2>
              <span className="text-xs text-slate-500 font-medium">
                المستوى الأول · بوابة التوجيه
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              {/* Primary Default Choice: Visitor */}
              <button
                type="button"
                onClick={() => handleOpenVisitor()}
                className="group text-right bg-amber-50/45 border-2 border-amber-400 hover:border-slate-900 rounded-2xl p-7 sm:p-8 flex flex-col justify-between gap-6 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                      <UserCheck className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <span className="text-xs font-extrabold text-amber-900">
                      المسار الأساسي والافتراضي
                    </span>
                  </div>

                  <div className="space-y-2">
                    <h3 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                      أنا زائر
                    </h3>
                    <p className="text-sm sm:text-base font-semibold text-slate-800">
                      أبحث عن حلول طاقة شمسية لمشروعي
                    </p>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      تدفق مبسط خطوة بخطوة (بدون ازدحام حقول): اختر قطاعك لحساب السعة والتكلفة وفترة الاسترداد وتحديد موقعك على الخريطة.
                    </p>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-bold text-slate-700">
                    <span className="inline-flex items-center gap-1.5">
                      <Home className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                      منازل
                    </span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="inline-flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                      منشآت تجارية
                    </span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="inline-flex items-center gap-1.5">
                      <Factory className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                      منشآت صناعية
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-amber-200/80 flex items-center justify-between text-sm font-extrabold text-slate-950">
                  <span>الدخول إلى بوابة الزوار واختيار القطاع</span>
                  <ArrowLeft
                    className="w-5 h-5 text-amber-800 group-hover:-translate-x-1 transition-transform shrink-0"
                    aria-hidden="true"
                  />
                </div>
              </button>

              {/* Secondary Choice: Engineer / Energy Specialist */}
              <button
                type="button"
                onClick={onOpenEngineer}
                className="group text-right bg-slate-900 text-white border-2 border-slate-900 hover:bg-slate-800 rounded-2xl p-7 sm:p-8 flex flex-col justify-between gap-6 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                      <HardHat className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <span className="text-xs font-bold text-amber-300">
                      للمهندسين والمختصين
                    </span>
                  </div>

                  <div className="space-y-2">
                    <h3 className="font-display text-xl sm:text-2xl font-extrabold text-white">
                      أنا مهندس / مختص طاقة
                    </h3>
                    <p className="text-sm sm:text-base font-semibold text-slate-200">
                      أبحث عن أدوات تصميم وتحليل متقدمة
                    </p>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      انتقل مباشرة إلى لوحة تحكم المهندسين: معاينة الأقمار الصناعية، حساب الجهد البارد Voc، هبوط الجهد، جدول الكميات BOQ، وتقارير A4 PDF.
                    </p>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-slate-300">
                    <span>تصميم 5 مراحل</span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span>CAD &amp; Voltage Drop</span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span>PVGIS &amp; JVPV PDF</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-sm font-extrabold text-amber-300">
                  <span>الدخول إلى لوحة تحكم المهندسين</span>
                  <ArrowLeft
                    className="w-5 h-5 text-amber-300 group-hover:-translate-x-1 transition-transform shrink-0"
                    aria-hidden="true"
                  />
                </div>
              </button>
            </div>
          </div>

          {/* Quiet Utility Bar preserving instant access to all site directories without visual clutter */}
          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <button
                type="button"
                onClick={() => onOpenServices('visitor')}
                className="inline-flex items-center gap-1.5 font-semibold hover:text-amber-800 hover:underline underline-offset-4 cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                <span>دليل خدمات وأقسام المنصة الكامل</span>
              </button>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <button
                type="button"
                onClick={onOpenInstallGuide}
                className="font-semibold hover:text-amber-800 hover:underline underline-offset-4 cursor-pointer"
              >
                مرشد التركيب والترخيص
              </button>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <button
                type="button"
                onClick={() => onOpenServiceSection?.('pumping')}
                className="font-semibold hover:text-amber-800 hover:underline underline-offset-4 cursor-pointer"
              >
                حاسبة الآبار والضخ الشمسي
              </button>
            </div>

            {onOpenQuotePage && (
              <button
                type="button"
                onClick={onOpenQuotePage}
                className="font-bold text-amber-800 hover:text-slate-950 hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                طلب 3 عروض أسعار مجانية ←
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomeOverviewPage;
