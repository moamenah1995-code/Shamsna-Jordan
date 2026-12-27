import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  Calculator,
  CheckCircle2,
  Compass,
  Factory,
  HardHat,
  Home,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  UserCheck,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { AudienceTrack, SiteServiceId } from '../data/siteServices';
import { SOLAR_SCIENTIFIC_ARTICLES } from '../data/solarScientificArticles';
import { useLanguage } from '../context/LanguageContext';
import { DEFAULT_PRICE_DATA } from '../lib/prices/defaultPrices';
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
  const benchmarks = DEFAULT_PRICE_DATA.turnkey_benchmarks_jod_per_wp ?? {
    small_lt_3kw: { min: 0.56, max: 0.65 },
    residential_3_10kw: { min: 0.43, max: 0.55 },
    commercial_gt_10kw: { min: 0.34, max: 0.42 },
    hybrid_with_battery: { min: 0.72, max: 1.05 },
  };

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
                <span>{t('مرجع تقدير أولي مفتوح بدون تسجيل', 'Open Pre-Feasibility Reference (No Login)')}</span>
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
                        'أدوات مساعدة للتقدير الأولي، فحص حدود الجهد البارد Voc، هبوط الجهد، وقوائم التحقق (وليست برنامج CAD أو مستودع ملفات Datasheets كاملة) قبل إعداد الدراسة الميدانية والتصميم المختوم.',
                        'Supporting utilities for quick sizing, cold-temp Voc, voltage drop, and checklists (not CAD software or a full datasheet archive) prior to stamped engineering design.'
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

          {/* Direct C&I & Engineering Quick Launch Strip (no WhatsApp gate for >10 kW) */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
                  {t(
                    'مسارات مباشرة للمشاريع التجارية والصناعية (C&I) والفحوصات الهندسية',
                    'Direct C&I & Engineering Utilities (No Manual Gate)'
                  )}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  {t(
                    'ابدأ تقدير المنشآت فوق 10 kW أو فحوصات الكوابل والقواطع والرياح وعروض الأسعار مباشرة داخل المتصفح.',
                    'Launch >10 kW C&I pre-feasibility, cable/breaker/wind checks, or contractor quote audits directly.'
                  )}
                </p>
              </div>
              <span className="text-[11px] font-bold text-slate-500 whitespace-nowrap">
                {t('حاسبات تفاعلية فورية', 'Live Browser Tools')}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <button
                type="button"
                onClick={() => handleOpenVisitor('commercial')}
                className={`${textAlign} bg-white border border-slate-200 hover:border-amber-400 rounded-xl p-3.5 transition-colors cursor-pointer`}
              >
                <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
                  <Building2 className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                  <span>{t('القطاع التجاري (C&I)', 'Commercial (C&I)')}</span>
                </div>
                <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                  {t('نموذج 12 شهراً / CSV، منحنى الحمل النهاري، وسيناريوهات المخاطر.', '12-month / CSV billing, daytime load profile & sensitivity.')}
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleOpenVisitor('industrial')}
                className={`${textAlign} bg-white border border-slate-200 hover:border-amber-400 rounded-xl p-3.5 transition-colors cursor-pointer`}
              >
                <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
                  <Factory className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                  <span>{t('القطاع الصناعي والمصانع', 'Industrial & Factories')}</span>
                </div>
                <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                  {t('الحمل الأقصى (kW)، معامل القدرة (PF)، وجاهزية الربط (>30 kW).', 'Peak demand (kW), power factor (PF) & grid readiness (>30 kW).')}
                </p>
              </button>

              <Link
                to="/engineering-check"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className={`${textAlign} bg-white border border-slate-200 hover:border-amber-400 rounded-xl p-3.5 transition-colors`}
              >
                <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
                  <SlidersHorizontal className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                  <span>{t('الكوابل والقواطع والرياح', 'Cables, Breakers & Wind')}</span>
                </div>
                <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                  {t('هبوط الجهد (H1Z2Z2-K)، قواطع B/C/D، SPD Type 2، ورياح 120–150 كم/س.', 'H1Z2Z2-K drop, B/C/D sizing, SPD Type 2 & 120–150 km/h wind.')}
                </p>
              </Link>

              <Link
                to="/quote-audit"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className={`${textAlign} bg-white border border-slate-200 hover:border-amber-400 rounded-xl p-3.5 transition-colors`}
              >
                <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                  <span>{t('فحص عرض سعر المقاول', 'Audit Contractor Quote')}</span>
                </div>
                <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                  {t('قائمة تحقق من النواقص والمخاطر وتصدير تقرير مراجعة PDF.', 'Checklist to flag missing specs & export audit PDF.')}
                </p>
              </Link>
            </div>
          </div>

          {/* Separated Market Benchmarks (Residential vs C&I vs Hybrid) */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
                  {t(
                    'مؤشرات التكلفة الاسترشادية المفصولة حسب القطاع (السوق الأردني — ديسمبر 2026)',
                    'Separated Turnkey Benchmarks by Sector (Jordan — Dec 2026)'
                  )}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  {t(
                    'لا يُجمع السعر المنزلي مع التجاري/الصناعي؛ تختلف التكلفة وفترة الاسترداد حسب السعة، الضرائب، وشروط الربط.',
                    'Residential and C&I pricing are strictly separated. Cost and payback depend on scale, tax scope, and grid limits.'
                  )}
                </p>
              </div>
              <span className="font-mono-num text-[11px] font-bold text-slate-500 whitespace-nowrap">
                {DEFAULT_PRICE_DATA.index_code}
              </span>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-2xl">
              <table className="w-full text-xs sm:text-sm">
                <thead className="bg-slate-900 text-white">
                  <tr>
                    <th className={`py-3 px-4 font-bold ${textAlign}`}>{t('الفئة والقدرة', 'Sector & Capacity')}</th>
                    <th className={`py-3 px-4 font-bold ${textAlign}`}>{t('نطاق التكلفة (JOD/Wp)', 'Benchmark (JOD/Wp)')}</th>
                    <th className={`py-3 px-4 font-bold ${textAlign}`}>{t('ما يشمله / يستثنيه السعر', 'Included / Excluded Scope')}</th>
                    <th className={`py-3 px-4 font-bold ${textAlign}`}>{t('آلية الاسترداد التقديري*', 'Est. Payback Basis*')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                      {t('منزلي صغير (< 3 kWp)', 'Small Residential (< 3 kWp)')}
                    </td>
                    <td className="py-3 px-4 font-mono-num font-extrabold text-amber-800 whitespace-nowrap" dir="ltr">
                      {benchmarks.small_lt_3kw.min.toFixed(2)} – {benchmarks.small_lt_3kw.max.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {t('ألواح وعاكس وهيكل قياسي وكوابل وحمايات أساسية. لا يشمل رسوم ترقية العداد أو الأعمال المدنية.', 'Modules, inverter, standard structure & basic protection. Excludes meter upgrade & civil works.')}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {t('يعتمد على الشريحة المدعومة / غير المدعومة', 'Depends on tariff tier')}
                    </td>
                  </tr>
                  <tr className="bg-slate-50/60">
                    <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                      {t('منزلي قياسي (3 – 10 kWp)', 'Residential On-Grid (3–10 kWp)')}
                    </td>
                    <td className="py-3 px-4 font-mono-num font-extrabold text-amber-800 whitespace-nowrap" dir="ltr">
                      {benchmarks.residential_3_10kw.min.toFixed(2)} – {benchmarks.residential_3_10kw.max.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {t('توريد وتركيب وتسليم مفتاح (Turnkey). أي عرض أقل من 0.39 JOD/Wp يستدعي فحص بنود السلامة.', 'Turnkey EPC scope. Quotes under 0.39 JOD/Wp require safety/BOQ audit.')}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {t('صافي الفوترة (فائض 45 فلس/kWh)', 'Net Billing (45 fils export)')}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                      {t('تجاري وصناعي C&I (> 10 kWp)', 'Commercial & Industrial (> 10 kWp)')}
                    </td>
                    <td className="py-3 px-4 font-mono-num font-extrabold text-emerald-800 whitespace-nowrap" dir="ltr">
                      {benchmarks.commercial_gt_10kw.min.toFixed(2)} – {benchmarks.commercial_gt_10kw.max.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {t('سعر أساسي للمنظومة الشمسية (DC/AC). لا يشمل محولات الجهد المتوسط، تقوية الشبكة، أو تدعيم أسطح الساندويتش بانل.', 'Base PV EPC scope. Excludes MV transformers, grid upgrades & roof reinforcement.')}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {t('الاستهلاك الذاتي النهاري + تعرفة القطاع', 'Daytime self-consumption & sector tariff')}
                    </td>
                  </tr>
                  <tr className="bg-slate-50/60">
                    <td className="py-3 px-4 font-bold text-slate-900 whitespace-nowrap">
                      {t('هجين مع بطاريات LFP (Hybrid)', 'Hybrid + LFP Storage')}
                    </td>
                    <td className="py-3 px-4 font-mono-num font-extrabold text-slate-900 whitespace-nowrap" dir="ltr">
                      {benchmarks.hybrid_with_battery.min.toFixed(2)} – {benchmarks.hybrid_with_battery.max.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {t('عاكس هجين + بطاريات LFP (شهادات IEC 62619 / UL 1973) حسب سعة التخزين (kWh) وعدد الدورات.', 'Hybrid inverter + LFP battery (IEC 62619 / UL 1973); varies by storage kWh.')}
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                      {t('تعرفات عليا أو بديل عن انقطاع الشبكة', 'High-tariff / backup economics')}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              {t(
                '* تُحسب فترة الاسترداد البسيطة/المعدّلة (Payback) بناءً على التكلفة التقديرية مقسومة على الوفر السنوي الفعلي بعد خسائر الغبار والحرارة والتسوية السنوية لصافي الفوترة (حيث يُحتسب الفائض بسعر التصدير المنظم الأقل وليس تعرفة الاستهلاك). أي أرقام قريبة من 0.55 د.أ/واط (مثل 3,850 د.أ لنظام 7 kWp) تمثل مكونات أساسية فقط وقد تستثني ضريبة المبيعات والتركيب والهياكل/الحمايات أو رسوم الربط (Excl. VAT & Full Installation).',
                '* Payback divides estimated CAPEX by net annual savings after soiling, summer thermal derating, and active Net Billing settlement (exports credited at the lower regulated rate, not retail tariff). Benchmarks near 0.55 JOD/Wp (e.g., 3,850 JOD for 7 kWp) reflect base equipment only and may exclude VAT, full installation, mounting/protection upgrades, or grid fees.'
              )}
            </p>
          </div>

          {/* Transparent Approved Assumptions Box & Compliance/Net Billing Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Approved Assumptions */}
            <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-extrabold text-slate-900">
                  {t('صندوق الافتراضات الهندسية والمالية المعتمدة (للتدقيق)', 'Published Engineering & Financial Assumptions')}
                </h3>
                <button
                  type="button"
                  onClick={() => onOpenMethodology('equations')}
                  className="text-xs font-bold text-amber-800 hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                >
                  {t('عرض المعادلات ←', 'Full Equations →')}
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="bg-white border border-slate-200 rounded-xl p-3">
                  <div className="text-slate-500 font-medium">{t('نسبة الأداء (PR)', 'Performance Ratio')}</div>
                  <div className="font-mono-num font-extrabold text-slate-900 mt-1">76% – 82%</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{t('حسب المحافظة والحرارة', 'Climate-adjusted')}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-3">
                  <div className="text-slate-500 font-medium">{t('خسائر الغبار (Soiling)', 'Soiling Losses')}</div>
                  <div className="font-mono-num font-extrabold text-slate-900 mt-1">4.5% – 8.5%</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{t('حتى 15–20% دون غسيل', 'Up to 15–20% uncleaned')}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-3">
                  <div className="text-slate-500 font-medium">{t('التدهور السنوي', 'Annual Degradation')}</div>
                  <div className="font-mono-num font-extrabold text-slate-900 mt-1">0.40% – 0.55%</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">TOPCon / Mono-PERC</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-3">
                  <div className="text-slate-500 font-medium">{t('معامل الحرارة الصيفي', 'Summer Thermal Loss')}</div>
                  <div className="font-mono-num font-extrabold text-slate-900 mt-1">-0.30% to -0.36%/°C</div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{t('حرارة خلية 65–75°C', 'Cell temp 65–75°C')}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-3">
                  <div className="text-slate-500 font-medium">{t('أفق الدراسة / الخصم', 'Horizon / Discount')}</div>
                  <div className="font-mono-num font-extrabold text-slate-900 mt-1">
                    {DEFAULT_PRICE_DATA.financial_assumptions.system_lifetime_years} {t('سنة', 'yrs')} / {DEFAULT_PRICE_DATA.financial_assumptions.discount_rate_pct}%
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    {t(`تصعيد تعرفة ${DEFAULT_PRICE_DATA.financial_assumptions.annual_tariff_increase_pct}%/سنة`, `Tariff +${DEFAULT_PRICE_DATA.financial_assumptions.annual_tariff_increase_pct}%/yr`)}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-3">
                  <div className="text-slate-500 font-medium">{t('تسوية الفائض (الفعالة)', 'Export Settlement')}</div>
                  <div className="font-mono-num font-extrabold text-amber-800 mt-1">
                    {DEFAULT_PRICE_DATA.financial_assumptions.export_tariff_fils} {t('فلس/kWh', 'fils/kWh')}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">{t('صافي الفوترة الأردني', 'Active Net Billing')}</div>
                </div>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                {t(
                  'نسبة التحميل (DC/AC Ratio) القياسية في التقديرات: 1.15–1.30 ضمن حدود تيار وجهد MPPT. مصادر الإشعاع: PVGIS 5.3 (1994–2023) و Global Solar Atlas.',
                  'Typical DC/AC sizing ratio: 1.15–1.30 within inverter MPPT limits. Irradiance sources: PVGIS 5.3 (1994–2023) & Global Solar Atlas.'
                )}
              </p>
            </div>

            {/* Visible Safety, Compliance & Net Billing vs Net Metering */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
              <h3 className="font-display text-base font-extrabold text-slate-900">
                {t('الامتثال والسلامة · الفازات · الضمان المحلي', 'Compliance, Phases & Local Warranty')}
              </h3>

              <ul className="space-y-2 text-xs text-slate-700">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{t('التركيب الإلزامي عبر مقاول مرخص من وزارة الطاقة وهيئة (EMRC) وشهادة سلامة إنشائية من مهندس مدني مرخص (خاصة > 5 kWp).', 'Mandatory MEMR/EMRC licensed contractor & civil-engineer Structural Safety Certificate (esp. > 5 kWp).')}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{t('الفازات: أحادي الفاز محدود القدرة (عادة 5–6 kW حسب تعميم EMRC)؛ الأعلى يتطلب 3 فاز وتوازن أحمال.', 'Phase Cap: 1-phase capped (~5–6 kW per EMRC circulars); higher requires 3-phase & load balancing.')}</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{t('الضمان الفعلي يصدر من الوكيل المحلي المعتمد بالرقم التسلسلي؛ الحماية تشمل SPD Type 2، H1Z2Z2-K 6mm²، تأريض ≤ 5–10 Ω، ورياح 120–150 كم/س.', 'Warranty must be backed by the Authorized Local Agent; specs require SPD Type 2, H1Z2Z2-K 6mm², earth ≤ 5–10 Ω & 120–150 km/h wind.')}</span>
                </li>
              </ul>

              <div className="pt-3 border-t border-slate-200 grid grid-cols-2 gap-2.5 text-[11px]">
                <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-2.5">
                  <div className="font-extrabold text-amber-950">{t('صافي الفوترة (الفعال)', 'Net Billing (Active)')}</div>
                  <p className="text-slate-700 mt-1 leading-relaxed">
                    {t('التسوية السنوية تحتسب الفائض بتعرفة التصدير المنظمة (45 فلس/kWh مرجعياً).', 'Annual settlement credits exports at lower regulated rate (~45 fils/kWh).')}
                  </p>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                  <div className="font-extrabold text-slate-900">{t('صافي القياس (السابق)', 'Net Metering (Legacy)')}</div>
                  <p className="text-slate-600 mt-1 leading-relaxed">
                    {t('مقاصة 1:1 بالكيلوواط ساعة للمشتركين القدامى قبل التحول التنظيمي.', '1:1 kWh offset applied to legacy grandfathered accounts.')}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* C&I Behind-the-Meter, Wheeling, PPA + Direct Consumer Tools Strip */}
          <div className="bg-slate-900 text-white rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <h3 className="font-display text-base font-extrabold text-amber-300">
                {t(
                  'للقطاع الصناعي والتجاري (C&I): ما وراء العداد · نقل الطاقة (Wheeling) · اتفاقيات PPA',
                  'For Commercial & Industrial (C&I): Behind-the-Meter · Wheeling · PPA'
                )}
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                {t(
                  'مشاريع المصانع لا تقتصر على سطح واحد: تعرّف على الفروق بين Behind-the-Meter لتعويض الحمل النهاري، نقل الطاقة (Wheeling)، وPPA — واستخدم حاسبة التسوية السنوية لصافي الفوترة ومولد جدول الكميات حسب الجودة ودليل التحقق من الوكيل المحلي.',
                  'Industrial PV spans Behind-the-Meter self-consumption, off-site Wheeling, and zero-CAPEX PPAs. Explore our Net Billing settlement calculator, quality-tier BOQ generator, tariff subsidy vs. JREEEF guide, and local warranty checklist.'
                )}
              </p>
            </div>
            <Link
              to="/consumer-tools"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 text-xs sm:text-sm font-extrabold transition-colors whitespace-nowrap shrink-0"
            >
              <span>{t('فتح أدوات التسوية وBOQ والضمان', 'Open Settlement, BOQ & Agent Tools')}</span>
              <ArrowIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>

          {/* Worked Jordan Net Billing Numerical Example */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800">
                  <Calculator className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t('مثال عددي توضيحي — صافي الفوترة في الأردن', 'Worked Numerical Example — Jordan Net Billing')}</span>
                </div>
                <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-950">
                  {t(
                    'لماذا تختلف فترة الاسترداد الفعلية عن حساب المقاصة التقليدية (1:1)؟',
                    'Why real payback differs from naive 1:1 Net Metering'
                  )}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
                  {t(
                    'حالة مرجعية: منزل في عمّان باستهلاك 850 kWh/شهرياً (10,200 kWh/سنة) ومنظومة 5.5 kWp بإنتاج صافٍ بعد خسائر الغبار وحرارة الصيف ≈ 8,580 kWh/سنة (معامل نوعي ≈ 1,560 kWh/kWp·yr).',
                    'Reference case: Amman household consuming 850 kWh/month (10,200 kWh/yr) with a 5.5 kWp array yielding ≈ 8,580 kWh/yr after dust & summer heat derating (≈ 1,560 kWh/kWp·yr).'
                  )}
                </p>
              </div>
              <Link
                to="/consumer-tools"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 hover:text-amber-950 whitespace-nowrap shrink-0"
              >
                <span>{t('جرّب بأرقام فاتورتك', 'Try with your own bill')}</span>
                <ArrowIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </Link>
            </div>
            <div className="grid sm:grid-cols-3 gap-3 text-xs">
              <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-1">
                <div className="font-bold text-slate-900">
                  {t('1. استهلاك نهاري مباشر (50%)', '1. Daytime self-consumption (50%)')}
                </div>
                <div className="font-display text-lg font-extrabold text-emerald-700" dir="ltr">4,290 kWh</div>
                <p className="text-slate-600 leading-relaxed">
                  {t(
                    'يوفر كامل سعر الشريحة المتفاداة (مثلاً 120–160 فلس/kWh ≈ 515–686 د.أ/سنة).',
                    'Avoids the full retail tariff slab (e.g. 120–160 fils/kWh ≈ 515–686 JOD/yr).'
                  )}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-1">
                <div className="font-bold text-slate-900">
                  {t('2. فائض مصدّر للشبكة (50%)', '2. Grid-exported surplus (50%)')}
                </div>
                <div className="font-display text-lg font-extrabold text-amber-700" dir="ltr">4,290 kWh</div>
                <p className="text-slate-600 leading-relaxed">
                  {t(
                    'تُسوّى القيمة الفائضة بسعر تعرفة التصدير المنظمة (مرجعياً 45 فلس/kWh ≈ 193 د.أ/سنة فقط).',
                    'Credited at the lower regulated export tariff (45 fils/kWh ref ≈ 193 JOD/yr only).'
                  )}
                </p>
              </div>
              <div className="bg-white border border-amber-200 rounded-xl p-3.5 space-y-1">
                <div className="font-bold text-slate-900">
                  {t('3. الفجوة السنوية وأثرها على الاسترداد', '3. Net value & payback impact')}
                </div>
                <div className="font-display text-lg font-extrabold text-slate-950" dir="ltr">≈ 708 – 879 JOD/yr</div>
                <p className="text-slate-600 leading-relaxed">
                  {t(
                    'تحويل جزء من الأحمال (غسالة/سخان) للنهار يرفع الاستهلاك الذاتي ويُقصّر مدة الاسترداد فعلياً دون تكلفة إضافية.',
                    'Shifting daytime loads boosts self-consumption and shortens payback without extra hardware.'
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Featured Original Engineering & Scientific Studies */}
          <section aria-labelledby="featured-studies-heading" className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800">
                  <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t('مكتبة الأبحاث الهندسية الأصلية', 'Original Engineering Research Library')}</span>
                </div>
                <h2 id="featured-studies-heading" className="font-display text-xl sm:text-2xl font-extrabold text-slate-950">
                  {t(
                    'أبرز الدراسات الهندسية المنشورة في شمسنا الأردن',
                    'Featured Engineering Studies Published on Shamsuna Jordan'
                  )}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
                  {t(
                    'دراسات مرجعية مكتوبة هندسياً باللغة العربية استناداً إلى بيانات PVGIS 5.3 ومعايير IEC وتعليمات هيئة تنظيم قطاع الطاقة والمعادن (EMRC).',
                    'In-depth Arabic engineering studies grounded in PVGIS 5.3 climate series, IEC standards, and Jordan EMRC regulations.'
                  )}
                </p>
              </div>
              <Link
                to="/news"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:border-amber-400 hover:bg-amber-50 text-xs sm:text-sm font-bold text-slate-900 transition-colors whitespace-nowrap shrink-0"
              >
                <span>
                  {t(
                    `تصفح جميع الدراسات (${SOLAR_SCIENTIFIC_ARTICLES.length})`,
                    `Browse all studies (${SOLAR_SCIENTIFIC_ARTICLES.length})`
                  )}
                </span>
                <ArrowIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              {SOLAR_SCIENTIFIC_ARTICLES.slice(0, 4).map((article) => (
                <Link
                  key={article.id}
                  to="/news"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="group bg-white border border-slate-200 hover:border-amber-400 rounded-2xl p-5 flex flex-col justify-between gap-3 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-500">
                      <span className="text-amber-800">{article.hubCategoryLabelAr}</span>
                      <span>{t(`${article.readMinutes} دقيقة قراءة`, `${article.readMinutes} min read`)}</span>
                    </div>
                    <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-950 group-hover:text-amber-900 transition-colors leading-snug">
                      {article.titleAr}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                      {article.abstractAr}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0 truncate">
                      <span className="text-slate-500">{article.keyMetricLabelAr}: </span>
                      <span className="font-extrabold text-slate-900" dir="ltr">{article.keyMetricValue}</span>
                    </div>
                    <span className="inline-flex items-center gap-1 font-bold text-amber-800 whitespace-nowrap shrink-0">
                      <span>{t('قراءة الدراسة', 'Read study')}</span>
                      <ArrowIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* Prominent Red Mandatory Licensed Contractor Warning */}
          <div
            role="alert"
            className="bg-red-50 border-2 border-red-400 rounded-2xl p-4 sm:p-5 text-xs sm:text-sm text-red-950 leading-relaxed"
          >
            <div className="font-extrabold text-red-900 mb-1">
              {t(
                'تحذير قانوني إلزامي — اشتراط المقاول المرخص (EMRC)',
                'Mandatory Legal Warning — Licensed Contractor Required (EMRC)'
              )}
            </div>
            <p>
              {t(
                'أي تصميم أو حساب من هذا الموقع لا يغني عن التعاقد مع مقاول مرخص من وزارة الطاقة والثروة المعدنية وهيئة تنظيم قطاع الطاقة والمعادن (EMRC). التركيب غير المرخص يعرضك للمساءلة القانونية ورفض الربط وفصل الخدمة الكهربائية.',
                'No estimate or layout on this site replaces contracting with a MEMR & EMRC licensed solar contractor. Unlicensed installation exposes you to legal liability, interconnection rejection, and service disconnection.'
              )}
            </p>
          </div>

          {/* Prominent Legal & Engineering Disclaimer */}
          <div className="bg-amber-50/75 border border-amber-300 rounded-2xl p-5 sm:p-6 space-y-2.5 text-xs sm:text-sm text-amber-950">
            <div className="font-extrabold text-slate-900">
              {t(
                'إخلاء مسؤولية قانوني وهندسي (Legal & Engineering Disclaimer)',
                'Legal & Engineering Disclaimer — Preliminary Estimation Tool'
              )}
            </div>
            <p className="leading-relaxed text-slate-800">
              {t(
                'تقدم هذه المنصة تقديرات هندسية ومالية أولية لأغراض التوجيه فقط. لا تغني عن زيارة ميدانية أو تصميم نهائي معتمد ومختوم من مهندس نقابي ومقاول مرخص من وزارة الطاقة وهيئة تنظيم قطاع الطاقة والمعادن (EMRC)، ولا عن شهادة السلامة الإنشائية (مهندس مدني مرخص، خاصة > 5 kWp) ودراسة ملف الأحمال بالعداد الذكي للقطاعين التجاري والصناعي وموافقة شركة التوزيع المختصة (JEPCO / IDECO / EDCO).',
                'This platform provides preliminary engineering and financial estimates for guidance only. It does not replace a site inspection, a final design stamped by a licensed engineer and executed by a MEMR/EMRC-licensed contractor, a civil-engineer Structural Safety Certificate (esp. > 5 kWp), smart-meter load profile studies (C&I), or utility approvals (JEPCO / IDECO / EDCO).'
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
              <span aria-hidden="true" className="text-slate-300">·</span>
              <Link
                to="/consumer-tools"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="font-semibold text-amber-800 hover:underline underline-offset-4"
              >
                {t('التسوية وBOQ والضمان', 'Settlement, BOQ & Warranty')}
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
