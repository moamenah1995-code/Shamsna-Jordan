import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Building2,
  Cable,
  Calculator,
  Compass,
  FileText,
  HardHat,
  Home,
  MessageCircle,
  PhoneCall,
  SlidersHorizontal,
  Sun,
  Wrench,
} from 'lucide-react';
import type { AudienceTrack, SiteServiceId } from '../data/siteServices';
import { BrandLogo } from './BrandLogo';

interface HomeOverviewPageProps {
  onStartCalculator: () => void;
  onOpenInstallGuide: () => void;
  onOpenEngineer: () => void;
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
  onOpenMethodology,
  onOpenServices,
  onOpenServiceSection,
  onOpenQuotePage,
  onOpenAboutContact,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [activeTrack, setActiveTrack] = useState<AudienceTrack>('visitor');

  const openService = (id: SiteServiceId, query?: string) => {
    if (onOpenServiceSection) {
      onOpenServiceSection(id, query);
    } else if (id === 'calculator') {
      onStartCalculator();
    } else if (id === 'engineer') {
      onOpenEngineer();
    } else if (id === 'methodology') {
      onOpenMethodology(query === 'tab=clients' ? 'clients' : 'equations');
    } else {
      onOpenServices(activeTrack);
    }
  };

  const visitorPaths = [
    {
      id: 'visitor-calculator',
      num: '01',
      eyebrow: 'الخطوة الأولى · معرفة السعة والتكلفة',
      title: 'اعرف واحسب نظامك المناسب',
      desc: 'أدخل فاتورة الكهرباء الشهرية أو استهلاكك بالكيلوواط لتعرف حجم النظام المناسب لمنزلك، التكلفة المتوقعة، ومدة الاسترداد.',
      cta: 'احسب نظامك الآن',
      icon: Calculator,
      featured: true,
      onClick: onStartCalculator,
      secondaryLinkLabel: 'كم يكلف النظام في الأردن؟ (الأسعار)',
      onSecondaryClick: () => onOpenMethodology('clients'),
    },
    {
      id: 'visitor-components',
      num: '02',
      eyebrow: 'الخطوة الثانية · اختيار المعدات',
      title: 'القطع المناسبة لنظامك',
      desc: 'دليل واضح يرشّح لك الألواح والإنفيرتر والقواطع والكابلات المناسبة لقدرة نظامك ونوع سقفك بعيداً عن التعقيد الفني.',
      cta: 'اعرف القطع المناسبة',
      icon: Cable,
      featured: false,
      onClick: () => openService('bos-components'),
      secondaryLinkLabel: 'أسئلة شائعة قبل الشراء',
      onSecondaryClick: () => openService('faq'),
    },
    {
      id: 'visitor-install',
      num: '03',
      eyebrow: 'الخطوة الثالثة · التنفيذ والربط',
      title: 'خطوات التركيب وإجراءات الترخيص',
      desc: 'مرشد عملي من 4 خطوات: اختيار نوع المنظومة، تحديد السطح على الخريطة، خطوات التمديد، وإجراءات الموافقة مع شركة الكهرباء.',
      cta: 'ابدأ خطوات التركيب',
      icon: Wrench,
      featured: false,
      onClick: onOpenInstallGuide,
      secondaryLinkLabel: 'إجراءات JEPCO و IDECO و EDCO',
      onSecondaryClick: () => openService('distribution'),
    },
  ];

  const engineerPaths = [
    {
      id: 'eng-wizard',
      num: '01',
      eyebrow: 'التصميم التنفيذي · 5 مراحل',
      title: 'نظام المهندس الشمسي المتكامل',
      desc: 'معاينة موقعية عبر خرائط جوجل، حساب جهد الدارة المفتوحة البارد Voc، بطاريات LV/HV، وجدول الكميات التفصيلي BOQ.',
      cta: 'دخول نظام المهندس',
      icon: Compass,
      featured: true,
      onClick: onOpenEngineer,
    },
    {
      id: 'eng-pro-calc',
      num: '02',
      eyebrow: 'التحليل الاقتصادي والتعرفة',
      title: 'الحاسبة الهندسية والمالية المتطورة',
      desc: 'محرك حسابي مستقل لشرائح التعرفة الأردنية (منزلي، تجاري، صناعي) ومقارنة أنظمة On-Grid و Hybrid و Off-Grid.',
      cta: 'فتح الحاسبة المتطورة',
      icon: SlidersHorizontal,
      featured: false,
      onClick: () => openService('pro-calculator'),
    },
    {
      id: 'eng-methodology',
      num: '03',
      eyebrow: 'PVGIS 5.3 · IEC 61724',
      title: 'المرجع الهندسي والمعادلات والحرارة',
      desc: 'نموذج الفواقد (PR)، زوايا الميل للمحافظات، مقارنة الإشعاع الشمسي GHI، وتأثير معامل الحرارة الصيفي عبر Recharts.',
      cta: 'تصفح المرجع الهندسي',
      icon: BookOpen,
      featured: false,
      onClick: () => onOpenMethodology('equations'),
    },
    {
      id: 'eng-report',
      num: '04',
      eyebrow: 'A4 PDF · QA/QC',
      title: 'التقارير الهندسية ومعايير الاستلام',
      desc: 'استعراض وتحميل دراسة الجدوى الكاملة من 8 صفحات بصيغة A4 مع تحليل الظلال ثلاثي الأبعاد، تحليل الحساسية، وقوائم الفحص قبل استلام المشاريع.',
      cta: 'فتح التقارير والجودة',
      icon: FileText,
      featured: false,
      onClick: () => openService('report'),
    },
  ];

  return (
    <div dir="rtl" className="bg-white">
      <section className="w-full py-10 sm:py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
          {/* 1. Hero Section: Crisp Value Proposition */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="flex items-center gap-3.5">
                <BrandLogo
                  variant="seal"
                  sizeClass="w-16 h-16"
                  alt="شعار شمسنا الأردن"
                />
                <div>
                  <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 leading-tight tracking-tight">
                    شمسنا الأردن
                  </h1>
                  <p className="text-xs sm:text-sm font-semibold text-amber-800 mt-0.5">
                    هندسة وحسابات الطاقة الشمسية في الأردن
                  </p>
                </div>
              </div>

              <div className="space-y-3 max-w-xl">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 leading-snug text-balance">
                  طريقك الواضح لحساب نظامك الشمسي واختيار قطعه وخطوات تركيبه في الأردن
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  سواء كنت صاحب منزل تبحث عن معرفة النظام المناسب وتكلفته وخطوات التركيب ببساطة، أو مهندساً مختصاً تحتاج أدوات التصميم وجدول الكميات — صممنا لك مساراً مخصصاً دون تشتت.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onStartCalculator}
                  className="inline-flex items-center justify-center gap-2.5 min-h-[48px] px-6 py-3.5 text-sm sm:text-base font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 active:scale-[0.98] rounded-xl transition-all whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
                >
                  <Calculator className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>احسب نظامك في دقيقة</span>
                  <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onOpenInstallGuide}
                  className="inline-flex items-center justify-center gap-2.5 min-h-[48px] px-6 py-3.5 text-sm sm:text-base font-bold text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 active:scale-[0.98] rounded-xl transition-all whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700"
                >
                  <Wrench className="w-5 h-5 text-amber-800 shrink-0" aria-hidden="true" />
                  <span>خطوات التركيب والقطع</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-slate-600 pt-1">
                <span>مجاني 100% بدون تسجيل</span>
                <span aria-hidden="true">·</span>
                <span>تغطية المحافظات الـ 12</span>
                <span aria-hidden="true">·</span>
                <span>إشراف م. مؤمنة أحمد العليمات</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-72 sm:h-96 lg:h-full lg:min-h-[380px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                {!heroImgFailed ? (
                  <img
                    src="/assets/images/hero-rooftop-960.webp"
                    srcSet="/assets/images/hero-rooftop-480.webp 480w, /assets/images/hero-rooftop-680.webp 680w, /assets/images/hero-rooftop-960.webp 960w"
                    sizes="(max-width: 1024px) calc(100vw - 2rem), 560px"
                    alt="منظومة ألواح شمسية مركبة على سطح منزل حجري في عمّان، الأردن"
                    width={960}
                    height={717}
                    loading="eager"
                    decoding="sync"
                    fetchPriority="high"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-amber-50 via-slate-100 to-emerald-50 p-6 text-center">
                    <Sun className="w-12 h-12 text-amber-700 mb-3" aria-hidden="true" />
                    <p className="font-display font-bold text-slate-800">
                      شمسنا الأردن — منصة الطاقة الشمسية الهندسية
                    </p>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent pointer-events-none" />
                <div className="absolute bottom-0 inset-x-0 p-5 text-white">
                  <p className="text-xs text-amber-300 font-semibold mb-1">
                    بيانات الإشعاع: PVGIS 5.3 / Global Solar Atlas
                  </p>
                  <p className="text-sm font-medium text-white">
                    تقديرات دقيقة متوافقة مع JEPCO و IDECO و EDCO
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Clear Dual-Track Experience: Quick Visitor Services vs Advanced Engineering Analytics */}
          <div className="pt-8 border-t border-slate-200 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                  اختر المسار المناسب لك
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  تبويبان واضحان يفصلان تماماً بين الخدمات السريعة للزوار العاديين والتحليلات المتقدمة للمهندسين
                </p>
              </div>

              {/* Clean Segmented Audience Track Switcher */}
              <div
                role="tablist"
                aria-label="فصل الواجهة بين الخدمات السريعة للزوار والتحليلات المتقدمة للمهندسين"
                className="inline-flex flex-wrap p-1.5 bg-slate-100 border border-slate-200 rounded-2xl gap-1.5 self-start lg:self-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTrack === 'visitor'}
                  onClick={() => setActiveTrack('visitor')}
                  className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 text-xs sm:text-sm font-extrabold rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTrack === 'visitor'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-700 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>الخدمات السريعة للزوار العاديين</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTrack === 'engineer'}
                  onClick={() => setActiveTrack('engineer')}
                  className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 text-xs sm:text-sm font-extrabold rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTrack === 'engineer'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  <HardHat className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>التحليلات المتقدمة للمهندسين</span>
                </button>
              </div>
            </div>

            {activeTrack === 'visitor' ? (
              <div role="tabpanel" aria-label="الخدمات السريعة للزوار العاديين" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {visitorPaths.map((path) => {
                    const Icon = path.icon;
                    return (
                      <div
                        key={path.id}
                        className={`rounded-2xl p-6 flex flex-col justify-between gap-5 border transition-colors ${
                          path.featured
                            ? 'bg-amber-50/45 border-amber-400 hover:border-slate-900'
                            : 'bg-slate-50/60 border-slate-200 hover:border-slate-900 hover:bg-white'
                        }`}
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div
                              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                                path.featured
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'bg-white border border-slate-200 text-amber-700'
                              }`}
                            >
                              <Icon className="w-5 h-5" aria-hidden="true" />
                            </div>
                            <span className="font-mono-num text-xs font-bold text-slate-600">
                              {path.num}
                            </span>
                          </div>

                          <div className="space-y-1.5">
                            <div className="text-xs font-bold text-amber-800">
                              {path.eyebrow}
                            </div>
                            <h3 className="font-display text-lg font-extrabold text-slate-900">
                              {path.title}
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                              {path.desc}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-1.5 pt-3 border-t border-slate-200/80">
                          <button
                            type="button"
                            onClick={path.onClick}
                            className={`w-full inline-flex items-center justify-between min-h-[44px] px-4 py-2.5 text-xs sm:text-sm font-extrabold rounded-xl transition-colors cursor-pointer ${
                              path.featured
                                ? 'bg-slate-900 text-white hover:bg-slate-800'
                                : 'bg-white border border-slate-300 text-slate-900 hover:border-slate-900'
                            }`}
                          >
                            <span>{path.cta}</span>
                            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                          </button>

                          <button
                            type="button"
                            onClick={path.onSecondaryClick}
                            className="w-full inline-flex items-center min-h-[44px] text-right text-xs font-semibold text-amber-800 hover:text-slate-900 underline underline-offset-4 px-2 py-2 rounded-lg hover:bg-amber-50/70 transition-colors cursor-pointer"
                          >
                            {path.secondaryLinkLabel} ←
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Quiet Visitor Quick Links */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2 text-slate-700">
                    <span className="font-bold text-slate-900 px-1 py-2">روابط سريعة لأصحاب المنازل:</span>
                    <button
                      type="button"
                      onClick={() => openService('distribution')}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-2.5 py-2 rounded-lg font-semibold text-slate-800 hover:text-amber-800 hover:bg-white transition-colors cursor-pointer"
                    >
                      <Building2 className="w-3.5 h-3.5 text-amber-800 shrink-0" aria-hidden="true" />
                      <span>شركات التوزيع في محافظتك</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openService('faq')}
                      className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg font-semibold text-slate-800 hover:text-amber-800 hover:bg-white transition-colors cursor-pointer"
                    >
                      الأسئلة الشائعة
                    </button>
                    <button
                      type="button"
                      onClick={() => openService('news')}
                      className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg font-semibold text-slate-800 hover:text-amber-800 hover:bg-white transition-colors cursor-pointer"
                    >
                      أخبار الطاقة والمقالات العلمية (PV)
                    </button>
                    {onOpenQuotePage && (
                      <button
                        type="button"
                        onClick={onOpenQuotePage}
                        className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg font-bold text-emerald-800 hover:text-emerald-950 hover:bg-white transition-colors cursor-pointer"
                      >
                        اطلب 3 عروض أسعار مجانية
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenServices('visitor')}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-lg font-bold text-amber-800 hover:text-slate-950 hover:bg-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>كل خدمات الزوار</span>
                    <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <div role="tabpanel" aria-label="التحليلات المتقدمة للمهندسين" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {engineerPaths.map((path) => {
                    const Icon = path.icon;
                    return (
                      <button
                        key={path.id}
                        type="button"
                        onClick={path.onClick}
                        className={`group text-right rounded-2xl p-5 flex flex-col justify-between gap-4 border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 ${
                          path.featured
                            ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
                            : 'bg-slate-50/70 border-slate-200 hover:border-slate-900 hover:bg-white'
                        }`}
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div
                              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                                path.featured
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'bg-white border border-slate-200 text-amber-700 group-hover:bg-slate-900 group-hover:text-amber-400'
                              }`}
                            >
                              <Icon className="w-5 h-5" aria-hidden="true" />
                            </div>
                            <span
                              className={`font-mono-num text-xs font-bold ${
                                path.featured ? 'text-slate-300' : 'text-slate-600'
                              }`}
                            >
                              {path.num}
                            </span>
                          </div>

                          <div className="space-y-1">
                            <div
                              className={`text-xs font-semibold ${
                                path.featured ? 'text-amber-300' : 'text-amber-800'
                              }`}
                            >
                              {path.eyebrow}
                            </div>
                            <h3
                              className={`font-display text-base font-extrabold transition-colors ${
                                path.featured
                                  ? 'text-white'
                                  : 'text-slate-900 group-hover:text-amber-800'
                              }`}
                            >
                              {path.title}
                            </h3>
                            <p
                              className={`text-xs leading-relaxed ${
                                path.featured ? 'text-slate-300' : 'text-slate-700'
                              }`}
                            >
                              {path.desc}
                            </p>
                          </div>
                        </div>

                        <div
                          className={`pt-3 border-t flex items-center justify-between text-xs font-extrabold ${
                            path.featured
                              ? 'border-slate-800 text-amber-300'
                              : 'border-slate-200/70 text-slate-900'
                          }`}
                        >
                          <span>{path.cta}</span>
                          <ArrowLeft
                            className={`w-4 h-4 group-hover:translate-x-[-2px] transition-transform shrink-0 ${
                              path.featured ? 'text-amber-300' : 'text-amber-800'
                            }`}
                            aria-hidden="true"
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Quiet Engineer Quick Links */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2 text-slate-700">
                    <span className="font-bold text-slate-900 px-1 py-2">أدوات التحليل المتقدمة:</span>
                    <button
                      type="button"
                      onClick={() => openService('calculator', 'mode=engineer')}
                      className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg font-bold text-amber-800 hover:text-slate-950 hover:bg-white transition-colors cursor-pointer"
                    >
                      الحاسبة التحليلية (Voc البارد و IEC 60364)
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenMethodology('solar_data')}
                      className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg font-semibold text-slate-800 hover:text-amber-800 hover:bg-white transition-colors cursor-pointer"
                    >
                      جداول PVGIS ومعامل الحرارة
                    </button>
                    <button
                      type="button"
                      onClick={() => openService('news')}
                      className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg font-semibold text-slate-800 hover:text-amber-800 hover:bg-white transition-colors cursor-pointer"
                    >
                      أخبار الطاقة الشمسية والمقالات العلمية (PV)
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenServices('engineer')}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-lg font-bold text-slate-900 hover:text-amber-800 hover:bg-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>كل تحليلات المهندسين</span>
                    <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 3. Track-Aligned Snapshot + Direct Engineering Consultation */}
          <div className="pt-8 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {activeTrack === 'visitor' ? (
              <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-amber-800">مؤشر السوق الأردني السريع</div>
                    <h3 className="font-display text-lg font-extrabold text-slate-900 mt-0.5">
                      متوسط الأسعار وفترة الاسترداد للمنازل (On-Grid)
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenMethodology('clients')}
                    className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg text-xs font-bold text-amber-800 hover:text-slate-950 hover:bg-white underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    دليل الأسعار والجودة المبسط ←
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-white border border-slate-200 rounded-xl p-3">
                    <div className="text-xs text-slate-600">التسعير المتدرج (&lt;3 إلى &gt;10kW)</div>
                    <div dir="ltr" className="font-mono-num text-sm font-extrabold text-amber-800 mt-0.5">
                      0.55–0.90 JOD/Wp
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-3">
                    <div className="text-xs text-slate-600">منزلي قياسي (3–10 kW)</div>
                    <div dir="ltr" className="font-mono-num text-sm font-extrabold text-emerald-700 mt-0.5">
                      0.65–0.75 JOD/Wp
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-3">
                    <div className="text-xs text-slate-600">استرداد ديناميكي</div>
                    <div className="font-mono-num text-sm font-extrabold text-slate-900 mt-0.5">
                      4 – 7 سنوات*
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-3">
                    <div className="text-xs text-slate-600">عمر الألواح</div>
                    <div className="font-mono-num text-sm font-extrabold text-slate-900 mt-0.5">
                      25+ سنة
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-slate-700">مرتكزات التحليل الهندسي المتقدم</div>
                    <h3 className="font-display text-lg font-extrabold text-slate-900 mt-0.5">
                      معايير المحاكاة والتحقق الكهربائي المعتمدة في المنصة
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenMethodology('equations')}
                    className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg text-xs font-bold text-amber-800 hover:text-slate-950 hover:bg-white underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    استعراض المعادلات وجداول PVGIS ←
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-white border border-slate-200 rounded-xl p-3">
                    <div className="text-xs text-slate-600">بيانات الإشعاع</div>
                    <div dir="ltr" className="font-mono-num text-sm font-extrabold text-slate-900 mt-0.5">
                      PVGIS 5.3
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-3">
                    <div className="text-xs text-slate-600">نسبة الأداء المعيارية</div>
                    <div dir="ltr" className="font-mono-num text-sm font-extrabold text-emerald-700 mt-0.5">
                      PR 75%–85%
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-3">
                    <div className="text-xs text-slate-600">فحص الجهد البارد</div>
                    <div dir="ltr" className="font-mono-num text-sm font-extrabold text-amber-800 mt-0.5">
                      Cold Voc (-2°C)
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-3">
                    <div className="text-xs text-slate-600">مخرجات الدراسة</div>
                    <div className="font-mono-num text-sm font-extrabold text-slate-900 mt-0.5">
                      BOQ + 7 ص A4
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="lg:col-span-5 bg-slate-900 text-white rounded-2xl p-6 flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                  <PhoneCall className="w-4 h-4" aria-hidden="true" />
                  <span>استشارة هندسية أو كشف ميداني</span>
                </div>
                <h3 className="font-display text-base sm:text-lg font-extrabold">
                  بإشراف م. مؤمنة أحمد العليمات
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  للمشاريع الكبيرة (&gt; 10 kW) أو مراجعة عروض الأسعار قبل التوقيع، تواصل مباشرة للحصول على تقييم هندسي مستقل.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="https://wa.me/962770795947"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2.5 text-xs font-extrabold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>واتساب مباشر</span>
                </a>
                <a
                  href="tel:+962770795947"
                  dir="ltr"
                  className="inline-flex items-center min-h-[44px] font-mono-num px-3.5 py-2.5 text-xs font-bold text-amber-300 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap"
                >
                  +962 77 079 5947
                </a>
                {onOpenAboutContact && (
                  <button
                    type="button"
                    onClick={onOpenAboutContact}
                    className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg text-xs font-semibold text-slate-200 hover:text-white hover:bg-slate-800 underline underline-offset-4 mr-auto transition-colors cursor-pointer whitespace-nowrap"
                  >
                    من نحن
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomeOverviewPage;
