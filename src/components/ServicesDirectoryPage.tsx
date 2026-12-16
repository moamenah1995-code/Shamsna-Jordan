import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BadgeDollarSign,
  BatteryCharging,
  Building2,
  Cable,
  Calculator,
  Compass,
  Droplets,
  FileText,
  HardHat,
  HelpCircle,
  Home,
  LayoutGrid,
  MapPin,
  Newspaper,
  Send,
  Sigma,
  SlidersHorizontal,
  Wrench,
} from 'lucide-react';
import {
  AudienceTrack,
  SiteServiceId,
  getServicesByAudience,
} from '../data/siteServices';

interface ServicesDirectoryPageProps {
  onSelectService: (serviceId: SiteServiceId, query?: string) => void;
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
  'site-map': MapPin,
  engineer: Compass,
  'pro-calculator': SlidersHorizontal,
  'battery-calculator': BatteryCharging,
  'tilt-optimizer': SlidersHorizontal,
  'bos-components': Cable,
  report: FileText,
  distribution: Building2,
  news: Newspaper,
  pumping: Droplets,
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

  const parseTrack = (value: string | null): AudienceTrack =>
    value === 'engineer' ? 'engineer' : 'visitor';

  const [activeTrack, setActiveTrack] = useState<AudienceTrack>(() => parseTrack(trackParam));

  useEffect(() => {
    setActiveTrack(parseTrack(searchParams.get('track')));
  }, [searchParams]);

  const handleTrackChange = (next: AudienceTrack) => {
    setActiveTrack(next);
    setSearchParams({ track: next }, { replace: true });
  };

  const visitorServices = getServicesByAudience('visitor');
  const engineerServices = getServicesByAudience('engineer');

  return (
    <section dir="rtl" className="py-10 sm:py-14 bg-slate-50 min-h-[70vh]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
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
              {activeTrack === 'visitor'
                ? 'الخدمات السريعة للزوار وأصحاب المنازل'
                : 'التحليلات والأدوات المتقدمة للمهندسين'}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {activeTrack === 'visitor'
                ? 'أدوات عملية ومبسطة لمعرفة حجم النظام وتكلفته واختيار القطع وخطوات التركيب في الأردن دون تعقيد.'
                : 'منصة تحليلية متخصصة للمهندسين تضم المعاينة الموقعية، حساب الجهد البارد Voc، معادلات PVGIS 5.3، وجداول الكميات BOQ.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onOpenQuotePage && (
              <button
                type="button"
                onClick={onOpenQuotePage}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>طلب 3 عروض أسعار</span>
              </button>
            )}
          </div>
        </div>

        {/* Strict Dual-Track Audience Switcher Tabs */}
        <div className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 space-y-3">
          <div
            role="tablist"
            aria-label="فصل التبويبات بين الخدمات السريعة للزوار والتحليلات المتقدمة للمهندسين"
            className="grid grid-cols-1 sm:grid-cols-2 gap-2.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTrack === 'visitor'}
              onClick={() => handleTrackChange('visitor')}
              className={`flex items-start gap-3 text-right px-4 py-3.5 rounded-xl border transition-colors cursor-pointer ${
                activeTrack === 'visitor'
                  ? 'bg-amber-400 border-amber-500 text-slate-950'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Home className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs sm:text-sm font-extrabold whitespace-nowrap">
                  الخدمات السريعة للزوار العاديين
                </div>
                <div
                  className={`text-[11px] leading-snug ${
                    activeTrack === 'visitor' ? 'text-slate-900/80' : 'text-slate-500'
                  }`}
                >
                  حاسبة منزلية في دقيقة، دليل الأسعار، القطع المناسبة، وخطوات التركيب ({visitorServices.length + 2} أدوات)
                </div>
              </div>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTrack === 'engineer'}
              onClick={() => handleTrackChange('engineer')}
              className={`flex items-start gap-3 text-right px-4 py-3.5 rounded-xl border transition-colors cursor-pointer ${
                activeTrack === 'engineer'
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <HardHat
                className={`w-5 h-5 shrink-0 mt-0.5 ${
                  activeTrack === 'engineer' ? 'text-amber-400' : 'text-slate-600'
                }`}
                aria-hidden="true"
              />
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs sm:text-sm font-extrabold whitespace-nowrap">
                  التحليلات المتقدمة للمهندسين
                </div>
                <div
                  className={`text-[11px] leading-snug ${
                    activeTrack === 'engineer' ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  نظام المهندس، Voc البارد، معادلات PVGIS 5.3، تقارير A4 PDF، وقيود التوزيع ({engineerServices.length + 1} أدوات)
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Mutually Exclusive Tab Panels */}
        {activeTrack === 'visitor' ? (
          <div role="tabpanel" aria-label="الخدمات السريعة للزوار العاديين" className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-amber-300/70 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                  <Home className="w-4 h-4" aria-hidden="true" />
                </div>
                <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
                  الخدمات السريعة للزوار وأصحاب المنازل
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
                    onClick={() =>
                      onSelectService(
                        service.id,
                        service.id === 'calculator' ? 'mode=simple' : undefined
                      )
                    }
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
                      جدول الأسعار المتدرج (&lt;3 / 3–10 / &gt;10 kW)، مقارنة الأنظمة، معايير الجودة، وقائمة التحقق قبل التعاقد.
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
        ) : (
          <div role="tabpanel" aria-label="التحليلات المتقدمة للمهندسين" className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-slate-300 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-slate-900 text-amber-400 flex items-center justify-center shrink-0">
                  <HardHat className="w-4 h-4" aria-hidden="true" />
                </div>
                <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
                  التحليلات والأدوات المتقدمة للمهندسين والمختصين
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
                    onClick={() =>
                      onSelectService(
                        service.id,
                        service.id === 'methodology'
                          ? 'track=engineer&tab=equations'
                          : service.id === 'site-map'
                            ? 'track=engineer'
                            : undefined
                      )
                    }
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

              {/* Direct Advanced Engineer Mode Calculator Card */}
              <button
                type="button"
                onClick={() => onSelectService('calculator', 'mode=engineer')}
                className="group text-right bg-white border border-slate-200 hover:border-slate-900 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 text-slate-800 flex items-center justify-center group-hover:bg-slate-900 group-hover:text-amber-400 group-hover:border-slate-900 transition-colors shrink-0">
                      <Calculator className="w-4.5 h-4.5" aria-hidden="true" />
                    </div>
                    <span className="text-[11px] text-slate-500 truncate">
                      تحقق كهربائي + 3D ظلال
                    </span>
                  </div>

                  <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900 group-hover:text-amber-700 transition-colors">
                    الحاسبة التحليلية المتقدمة (Voc &amp; IEC)
                  </h3>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2">
                    محاكاة معامل الأداء PR، فحص جهد الدارة المفتوحة البارد، نافذة MPPT، الكوابل، ومحاكي الظلال.
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs font-bold text-amber-700">
                  <span className="text-slate-500 font-medium truncate">
                    Cold Voc · MPPT · IEC 60364 · PFC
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
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default ServicesDirectoryPage;
