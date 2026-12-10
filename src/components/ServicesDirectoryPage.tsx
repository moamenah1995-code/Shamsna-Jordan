import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BadgeDollarSign,
  Building2,
  Cable,
  Calculator,
  Compass,
  FileText,
  HardHat,
  HelpCircle,
  Home,
  LayoutGrid,
  Newspaper,
  Send,
  Sigma,
  SlidersHorizontal,
  Wrench,
} from 'lucide-react';
import {
  AudienceTrack,
  SITE_SERVICES,
  SiteServiceId,
  getServicesByAudience,
} from '../data/siteServices';

type TrackFilter = AudienceTrack | 'all';

interface ServicesDirectoryPageProps {
  onSelectService: (serviceId: SiteServiceId) => void;
  onOpenInstallGuide?: () => void;
  onOpenMethodologyClients?: () => void;
  onOpenQuotePage?: () => void;
  onBackToSections: () => void;
  onBackHome: () => void;
}

const SERVICE_ICONS: Record<
  SiteServiceId,
  React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>
> = {
  calculator: Calculator,
  engineer: Compass,
  'pro-calculator': SlidersHorizontal,
  'bos-components': Cable,
  report: FileText,
  distribution: Building2,
  news: Newspaper,
  faq: HelpCircle,
  methodology: Sigma,
};

export const ServicesDirectoryPage: React.FC<ServicesDirectoryPageProps> = ({
  onSelectService,
  onOpenInstallGuide,
  onOpenMethodologyClients,
  onOpenQuotePage,
  onBackHome,
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const trackParam = searchParams.get('track');

  const parseTrack = (value: string | null): TrackFilter => {
    if (value === 'visitor' || value === 'engineer' || value === 'all') {
      return value;
    }
    return 'all';
  };

  const [trackFilter, setTrackFilter] = useState<TrackFilter>(() => parseTrack(trackParam));

  useEffect(() => {
    setTrackFilter(parseTrack(searchParams.get('track')));
  }, [searchParams]);

  const handleTrackChange = (next: TrackFilter) => {
    setTrackFilter(next);
    if (next === 'all') {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ track: next }, { replace: true });
    }
  };

  const visitorServices = getServicesByAudience('visitor');
  const engineerServices = getServicesByAudience('engineer');

  const showVisitorSection = trackFilter === 'all' || trackFilter === 'visitor';
  const showEngineerSection = trackFilter === 'all' || trackFilter === 'engineer';

  return (
    <section dir="rtl" className="py-10 sm:py-14 bg-slate-50 min-h-[70vh]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-9">
        {/* Directory Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-1 font-bold text-slate-900 hover:text-amber-700 cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                <span>الصفحة الرئيسية</span>
              </button>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="text-amber-700 font-semibold">دليل الخدمات والأدوات</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 text-balance">
              خدمات وأدوات «شمسنا الأردن» حسب مسارك
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              تم فصل أدوات أصحاب المنازل والزوار غير المتخصصين عن الأدوات الهندسية الدقيقة لتختار ما يناسبك بسرعة ووضوح.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onOpenQuotePage && (
              <button
                type="button"
                onClick={onOpenQuotePage}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>طلب 3 عروض أسعار</span>
              </button>
            )}
          </div>
        </div>

        {/* Clean Audience Filter Tabs */}
        <div
          role="tablist"
          aria-label="تصفية الخدمات حسب الجمهور"
          className="inline-flex flex-wrap items-center gap-1.5 p-1.5 bg-white border border-slate-200 rounded-2xl"
        >
          <button
            type="button"
            role="tab"
            aria-selected={trackFilter === 'visitor'}
            onClick={() => handleTrackChange('visitor')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-extrabold rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
              trackFilter === 'visitor'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>مسار الزوار وأصحاب المنازل</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={trackFilter === 'engineer'}
            onClick={() => handleTrackChange('engineer')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-extrabold rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
              trackFilter === 'engineer'
                ? 'bg-slate-900 text-white'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <HardHat className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>بوابة المهندسين والمختصين</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={trackFilter === 'all'}
            onClick={() => handleTrackChange('all')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
              trackFilter === 'all'
                ? 'bg-slate-800 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>عرض المسارين معاً ({SITE_SERVICES.length + 2})</span>
          </button>
        </div>

        <div className="space-y-12">
          {/* TRACK 1: Regular Visitors & Homeowners */}
          {showVisitorSection && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-amber-300/70 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                    <Home className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
                    أولاً: مسار الزوار وأصحاب المنازل (غير المتخصصين)
                  </h2>
                </div>
                <p className="text-xs text-slate-600">
                  معرفة النظام المناسب وحسابه · اختيار القطع والأسعار · خطوات التركيب والترخيص
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {/* Direct Installation Guide Card (4 steps) */}
                {onOpenInstallGuide && (
                  <button
                    type="button"
                    onClick={onOpenInstallGuide}
                    className="group text-right bg-amber-50/45 border-2 border-amber-400 hover:border-slate-900 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                          <Wrench className="w-4.5 h-4.5" aria-hidden="true" />
                        </div>
                        <span className="text-[11px] font-bold text-amber-800">
                          مسار شامل · 4 خطوات
                        </span>
                      </div>

                      <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900 group-hover:text-amber-700 transition-colors">
                        مرشد خطوات التركيب من البداية للنهاية
                      </h3>

                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2">
                        اختر نوع النظام، احسب استهلاكك، حدد سطحك على الخريطة، واعرف القطع وأسعارها خطوة بخطوة.
                      </p>
                    </div>

                    <div className="pt-3 border-t border-amber-200/70 flex items-center justify-between gap-2 text-xs font-extrabold text-slate-900">
                      <span className="text-slate-600 font-medium truncate">
                        النظام · الحساب · الخريطة · الأسعار
                      </span>
                      <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0 text-amber-800">
                        <span>ابدأ الخطوات</span>
                        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                )}

                {/* Homeowner Services */}
                {visitorServices.map((service) => {
                  const Icon = SERVICE_ICONS[service.id];
                  return (
                    <button
                      key={service.id}
                      type="button"
                      onClick={() => onSelectService(service.id)}
                      className="group text-right bg-white border border-slate-200 hover:border-slate-900 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 group-hover:bg-slate-900 group-hover:text-amber-400 group-hover:border-slate-900 transition-colors shrink-0">
                            <Icon className="w-4.5 h-4.5" aria-hidden />
                          </div>
                          <span className="text-[11px] text-slate-500 truncate">
                            {service.outcomeAr}
                          </span>
                        </div>

                        <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900 group-hover:text-amber-700 transition-colors">
                          {service.titleAr}
                        </h3>

                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2">
                          {service.summaryAr}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs font-bold text-amber-700">
                        <span className="text-slate-500 font-medium truncate">
                          {service.capabilitiesLineAr}
                        </span>
                        <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                          <span>فتح</span>
                          <ArrowLeft
                            className="w-3.5 h-3.5 group-hover:translate-x-[-2px] transition-transform"
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                    </button>
                  );
                })}

                {/* Direct Homeowner Market & Pricing Guide Card */}
                {onOpenMethodologyClients && (
                  <button
                    type="button"
                    onClick={onOpenMethodologyClients}
                    className="group text-right bg-white border border-slate-200 hover:border-slate-900 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 group-hover:bg-slate-900 group-hover:text-amber-400 group-hover:border-slate-900 transition-colors shrink-0">
                          <BadgeDollarSign className="w-4.5 h-4.5" aria-hidden="true" />
                        </div>
                        <span className="text-[11px] text-slate-500 truncate">
                          شفافية السوق الأردني
                        </span>
                      </div>

                      <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900 group-hover:text-amber-700 transition-colors">
                        دليل الأسعار والجدوى المبسط لأصحاب المنازل
                      </h3>

                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2">
                        مؤشر الأسعار الحالي (0.65–0.75 د.أ/واط)، تكلفة نظام 5 كيلوواط، وفترة الاسترداد بدون تعقيد.
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs font-bold text-amber-700">
                      <span className="text-slate-500 font-medium truncate">
                        الأسعار · الجدوى · جودة الألواح
                      </span>
                      <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                        <span>فتح</span>
                        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* TRACK 2: Engineers & Specialists */}
          {showEngineerSection && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-slate-300 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-slate-900 text-amber-400 flex items-center justify-center shrink-0">
                    <HardHat className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
                    ثانياً: بوابة المهندسين والمختصين
                  </h2>
                </div>
                <p className="text-xs text-slate-600">
                  التصميم التنفيذي · Voc البارد · بطاريات LV/HV · جدول الكميات BOQ · PVGIS 5.3
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {engineerServices.map((service) => {
                  const Icon = SERVICE_ICONS[service.id];
                  const isFeatured = service.id === 'engineer';
                  return (
                    <button
                      key={service.id}
                      type="button"
                      onClick={() => onSelectService(service.id)}
                      className={`group text-right rounded-2xl p-5 flex flex-col justify-between gap-4 border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 ${
                        isFeatured
                          ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
                          : 'bg-white border-slate-200 hover:border-slate-900'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                              isFeatured
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-slate-100 border border-slate-200 text-slate-800 group-hover:bg-slate-900 group-hover:text-amber-400 group-hover:border-slate-900'
                            }`}
                          >
                            <Icon className="w-4.5 h-4.5" aria-hidden />
                          </div>
                          <span
                            className={`text-[11px] truncate ${
                              isFeatured ? 'text-amber-300' : 'text-slate-500'
                            }`}
                          >
                            {service.outcomeAr}
                          </span>
                        </div>

                        <h3
                          className={`font-display text-base sm:text-lg font-extrabold transition-colors ${
                            isFeatured
                              ? 'text-white'
                              : 'text-slate-900 group-hover:text-amber-700'
                          }`}
                        >
                          {service.titleAr}
                        </h3>

                        <p
                          className={`text-xs sm:text-sm leading-relaxed line-clamp-2 ${
                            isFeatured ? 'text-slate-300' : 'text-slate-600'
                          }`}
                        >
                          {service.summaryAr}
                        </p>
                      </div>

                      <div
                        className={`pt-3 border-t flex items-center justify-between gap-2 text-xs font-bold ${
                          isFeatured
                            ? 'border-slate-800 text-amber-400'
                            : 'border-slate-100 text-amber-700'
                        }`}
                      >
                        <span
                          className={`font-medium truncate ${
                            isFeatured ? 'text-slate-400' : 'text-slate-500'
                          }`}
                        >
                          {service.capabilitiesLineAr}
                        </span>
                        <span className="inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                          <span>فتح</span>
                          <ArrowLeft
                            className="w-3.5 h-3.5 group-hover:translate-x-[-2px] transition-transform"
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default ServicesDirectoryPage;
