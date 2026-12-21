import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Compass,
  Factory,
  HardHat,
  Home,
  Sun,
  UserCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { AudienceTrack, SiteServiceId } from '../data/siteServices';
import { useLanguage } from '../context/LanguageContext';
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
  onOpenMethodology,
  onOpenServices,
  onOpenServiceSection,
  onOpenQuotePage,
}) => {
  const { t, dir, isEn } = useLanguage();
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const handleOpenVisitor = (sector?: VisitorSectorKey) => {
    if (onOpenVisitorPortal) {
      onOpenVisitorPortal(sector);
    } else {
      onStartCalculator();
    }
  };

  const ArrowIcon = isEn ? ArrowRight : ArrowLeft;
  const textAlign = isEn ? 'text-left' : 'text-right';

  return (
    <div dir={dir} className="bg-white">
      <section className="w-full py-10 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-12">
          {/* Brand Header & Uncluttered Value Proposition */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="flex items-center gap-3.5">
                <BrandLogo
                  variant="seal"
                  sizeClass="w-14 h-14 sm:w-16 sm:h-16"
                  alt={t('الشعار الرسمي لمنصة شمسنا الأردن', 'Shamsna Jordan Official Logo')}
                />
                <div>
                  <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900 leading-tight tracking-tight">
                    {t('شمسنا الأردن', 'Shamsna Jordan')}
                  </h1>
                  <p className="text-xs sm:text-sm font-semibold text-amber-800 mt-0.5">
                    {t(
                      'منصة هندسة وحسابات الطاقة الشمسية في الأردن',
                      'Solar PV Engineering & Regulatory Platform for Jordan'
                    )}
                  </p>
                </div>
              </div>

              <h2 className="font-display text-xl sm:text-3xl font-extrabold text-slate-900 leading-snug text-balance">
                {t(
                  'مسار واضح وبسيط لحساب وتصميم مشروعك الشمسي بدون تشتت',
                  'Structured engineering workflows for Residential, Commercial & Industrial PV in Jordan'
                )}
              </h2>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                {t(
                  'أداة تقدير أولي ودراسة جدوى مبدئية تساعد الزوار وأصحاب المشاريع على تكوين تصور مبدئي للحجم والتكلفة قبل التعاقد، وتوفر للمختصين حاسبات مرجعية مساعدة لا تغني عن التصميم الهندسي المختوم.',
                  'A preliminary estimation and pre-feasibility tool for homeowners and project owners, plus reference calculators for specialists—never a substitute for stamped engineering design.'
                )}
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-slate-500">
                <span>{t('مجاني بالكامل', 'Free Engineering Tool')}</span>
                <span aria-hidden="true">·</span>
                <span>{t('تغطية المحافظات الـ 12 (JEPCO · IDECO · EDCO)', 'All 12 Governorates (JEPCO · IDECO · EDCO)')}</span>
                <span aria-hidden="true">·</span>
                <span>{t('إشراف م. مؤمنة أحمد العليمات', 'Supervised by Eng. Moameneh Al-Oleimat')}</span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative h-56 sm:h-64 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                {!heroImgFailed ? (
                  <img
                    src="/assets/images/hero-rooftop-960.webp"
                    srcSet="/assets/images/hero-rooftop-480.webp 480w, /assets/images/hero-rooftop-680.webp 680w, /assets/images/hero-rooftop-960.webp 960w"
                    sizes="(max-width: 1024px) calc(100vw - 2rem), 420px"
                    alt={t('منظومة ألواح شمسية في الأردن', 'Solar PV Array in Jordan')}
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
                      {t('شمسنا الأردن', 'Shamsna Jordan')}
                    </span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent pointer-events-none" />
                <div className="absolute bottom-0 inset-x-0 p-4 text-white">
                  <p className="text-[11px] font-semibold text-amber-300">
                    {t(
                      'معايير PVGIS 5.3 · صافي الفوترة الأردني',
                      'PVGIS 5.3 Standards · Active Net Billing (Jordan)'
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Level 1 Entry Gateway: TWO main choices ONLY */}
          <div className="pt-8 border-t border-slate-200 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
                {t('كيف تود الدخول إلى المنصة؟', 'How would you like to start?')}
              </h2>
              <span className="text-xs text-slate-500 font-medium">
                {t('المستوى الأول · بوابة التوجيه', 'Level 1 · Entry Gateway')}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              {/* Primary Default Choice: Visitor */}
              <button
                type="button"
                onClick={() => handleOpenVisitor()}
                className={`group ${textAlign} bg-amber-50/45 border-2 border-amber-400 hover:border-slate-900 rounded-2xl p-7 sm:p-8 flex flex-col justify-between gap-6 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                      <UserCheck className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <span className="text-xs font-extrabold text-amber-900">
                      {t('المسار الأساسي والافتراضي', 'Primary Track')}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <h3 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                      {t('أنا زائر', 'I am a Project Owner')}
                    </h3>
                    <p className="text-sm sm:text-base font-semibold text-slate-800">
                      {t('أبحث عن حلول طاقة شمسية لمشروعي', 'Looking for solar PV sizing & feasibility')}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {t(
                        'تدفق مبسط خطوة بخطوة (بدون ازدحام حقول): اختر قطاعك لحساب السعة والتكلفة وفترة الاسترداد وتحديد موقعك على الخريطة.',
                        'Step-by-step guided calculation: pick your sector to estimate capacity, CAPEX, Net Billing payback, and roof layout.'
                      )}
                    </p>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-bold text-slate-700">
                    <span className="inline-flex items-center gap-1.5">
                      <Home className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                      {t('منازل', 'Residential')}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="inline-flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                      {t('منشآت تجارية', 'Commercial')}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="inline-flex items-center gap-1.5">
                      <Factory className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                      {t('منشآت صناعية', 'Industrial')}
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-amber-200/80 flex items-center justify-between text-sm font-extrabold text-slate-950">
                  <span>{t('الدخول إلى بوابة الزوار واختيار القطاع', 'Enter Visitor Portal & Choose Sector')}</span>
                  <ArrowIcon
                    className={`w-5 h-5 text-amber-800 transition-transform shrink-0 ${isEn ? 'group-hover:translate-x-1' : 'group-hover:-translate-x-1'}`}
                    aria-hidden="true"
                  />
                </div>
              </button>

              {/* Secondary Choice: Engineer / Energy Specialist */}
              <button
                type="button"
                onClick={onOpenEngineer}
                className={`group ${textAlign} bg-slate-900 text-white border-2 border-slate-900 hover:bg-slate-800 rounded-2xl p-7 sm:p-8 flex flex-col justify-between gap-6 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                      <HardHat className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <span className="text-xs font-bold text-amber-300">
                      {t('للمهندسين والمختصين', 'For Engineers & Specialists')}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <h3 className="font-display text-xl sm:text-2xl font-extrabold text-white">
                      {t('أنا مهندس / مختص طاقة', 'I am a Solar Engineer')}
                    </h3>
                    <p className="text-sm sm:text-base font-semibold text-slate-200">
                      {t('حاسبات مساعدة للتقدير المبدئي والمراجعة', 'Preliminary estimation & review utilities')}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {t(
                        'مساحة حسابات مساعدة أولية لتقدير السعات، فحص حدود الجهد البارد Voc، هبوط الجهد، وتجهيز قوائم التحقق قبل إعداد الدراسة الميدانية والتصميم المختوم.',
                        'Supporting calculation tools for quick sizing checks, cold-temp Voc estimates, voltage drop, and pre-survey checklists prior to stamped engineering design.'
                      )}
                    </p>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-slate-300">
                    <span>{t('تقدير أولي 5 مراحل', '5-Stage Pre-Check')}</span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span>Voc &amp; Voltage Drop</span>
                    <span aria-hidden="true" className="text-slate-600">·</span>
                    <span>PVGIS 5.3 Ref</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-sm font-extrabold text-amber-300">
                  <span>{t('فتح أدوات التقدير المساعدة', 'Open Estimation Utilities')}</span>
                  <ArrowIcon
                    className={`w-5 h-5 text-amber-300 transition-transform shrink-0 ${isEn ? 'group-hover:translate-x-1' : 'group-hover:-translate-x-1'}`}
                    aria-hidden="true"
                  />
                </div>
              </button>
            </div>
          </div>

          {/* Prominent Engineering Disclaimer & Verifiable References */}
          <div className="bg-amber-50/75 border border-amber-300 rounded-2xl p-5 sm:p-6 space-y-2.5 text-xs sm:text-sm text-amber-950">
            <div className="font-extrabold text-slate-900">
              {t(
                'إخلاء مسؤولية هندسي واضح (Engineering Disclaimer)',
                'Engineering Disclaimer — Preliminary Estimation Tool'
              )}
            </div>
            <p className="leading-relaxed text-slate-800">
              {t(
                'جميع مخرجات engpvjo.com هي لأغراض التقدير الأولي ودراسة الجدوى المبدئية فقط (Preliminary Estimation)، ولا تُعدّ تصميماً تنفيذياً أو عرضاً مالياً ملزماً. لا تغني المنصة عن الدراسة الهندسية المختومة من مهندس مسجل في نقابة المهندسين الأردنيين، ولا عن الكشف الميداني والفحص الإنشائي ودراسة ملف الأحمال بالعداد الذكي (للمنشآت التجارية والصناعية) وموافقة شركة التوزيع المختصة (JEPCO / IDECO / EDCO).',
                'All outputs on engpvjo.com are strictly for preliminary estimation and pre-feasibility review only. They are not stamped engineering designs or binding financial quotes, and do not replace certified site surveys, structural audits, smart-meter load profile studies (C&I), or utility approvals (JEPCO / IDECO / EDCO).'
              )}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-semibold text-slate-700 pt-1 border-t border-amber-200/80">
              <span>{t('الإشراف: م. مؤمنة أحمد العليمات (بكالوريوس هندسة صناعية · ماجستير طاقة متجددة · نقابة المهندسين الأردنيين)', 'Supervision: Eng. Moameneh Ahmad Al-Oleimat (Jordan Engineers Association)')}</span>
              <span aria-hidden="true" className="text-amber-400">·</span>
              <span>{t('ملاحظة مصطلحية: تصنيف BNEF Tier 1 يخص الملاءة المالية لمصنّعي الألواح فقط وليس البطاريات أو العواكس', 'Note: BNEF Tier 1 applies strictly to PV module manufacturers—never batteries (IEC 62619/UL 1973) or inverters')}</span>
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
                <span>{t('دليل خدمات وأقسام المنصة الكامل', 'Full Tools Directory')}</span>
              </button>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <button
                type="button"
                onClick={() => onOpenMethodology('equations')}
                className="font-semibold hover:text-amber-800 hover:underline underline-offset-4 cursor-pointer"
              >
                {t('المنهجية والافتراضات', 'Methodology & Equations')}
              </button>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <button
                type="button"
                onClick={onOpenInstallGuide}
                className="font-semibold hover:text-amber-800 hover:underline underline-offset-4 cursor-pointer"
              >
                {t('مرشد التركيب والترخيص', 'Installation & Licensing')}
              </button>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <button
                type="button"
                onClick={() => onOpenServiceSection?.('pumping')}
                className="font-semibold hover:text-amber-800 hover:underline underline-offset-4 cursor-pointer"
              >
                {t('حاسبة الآبار والضخ الشمسي', 'Solar Water Pumping')}
              </button>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <Link
                to="/quote-audit"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="font-semibold hover:text-amber-800 hover:underline underline-offset-4"
              >
                {t('فحص عرض سعر المقاول', 'Audit Contractor Quote')}
              </Link>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <Link
                to="/saved-projects"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="font-semibold hover:text-amber-800 hover:underline underline-offset-4"
              >
                {t('المشاريع المحفوظة', 'Saved Projects')}
              </Link>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <Link
                to="/engineering-check"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="font-semibold hover:text-amber-800 hover:underline underline-offset-4"
              >
                {t('فحص الكوابل والقواطع والرياح', 'Cables, Breakers & Wind')}
              </Link>
            </div>

            {onOpenQuotePage && (
              <button
                type="button"
                onClick={onOpenQuotePage}
                className="font-bold text-amber-800 hover:text-slate-950 hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                {t('طلب 3 عروض أسعار مجانية ←', 'Request 3 Free Quotes →')}
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomeOverviewPage;
