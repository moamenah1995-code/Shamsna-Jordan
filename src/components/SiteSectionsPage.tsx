import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Cable,
  Calculator,
  Compass,
  Droplets,
  HardHat,
  Home,
  LayoutGrid,
  MapPin,
  Send,
  Wrench,
} from 'lucide-react';
import type { AudienceTrack, SiteServiceId } from '../data/siteServices';

interface SiteSectionsPageProps {
  onOpenInstallGuide: () => void;
  onOpenServices: (track?: AudienceTrack) => void;
  onOpenServiceSection: (serviceId: SiteServiceId, query?: string) => void;
  onOpenQuotePage: () => void;
  onBackHome: () => void;
}

export const SiteSectionsPage: React.FC<SiteSectionsPageProps> = ({
  onOpenInstallGuide,
  onOpenServices,
  onOpenServiceSection,
  onOpenQuotePage,
  onBackHome,
}) => {
  const [activeTrack, setActiveTrack] = useState<AudienceTrack>('visitor');

  const visitorCards = [
    {
      id: 'calculator',
      order: '01',
      title: 'اعرف واحسب نظامك المناسب',
      meta: 'تقدير السعة والعائد خلال دقيقة',
      description:
        'أدخل فاتورتك الشهرية لتحصل فوراً على حجم النظام المناسب لمنزلك، التكلفة، وفترة الاسترداد.',
      outcome: 'احسب نظامك الآن',
      icon: Calculator,
      highlighted: true,
      onClick: () => onOpenServiceSection('calculator', 'mode=simple'),
    },
    {
      id: 'bos-components',
      order: '02',
      title: 'القطع والمكونات المناسبة لنظامك',
      meta: 'الألواح · الإنفيرتر · القواطع',
      description:
        'تعرّف بلغة واضحة على القطع الأساسية والتكميلية المناسبة لنظامك في السوق الأردني.',
      outcome: 'عرض القطع المناسبة',
      icon: Cable,
      highlighted: false,
      onClick: () => onOpenServiceSection('bos-components'),
    },
    {
      id: 'install-guide',
      order: '03',
      title: 'مرشد خطوات التركيب والترخيص',
      meta: '4 مراحل من السطح حتى شركة الكهرباء',
      description:
        'مسار عملي يأخذك من نوع المنظومة وخرائط جوجل إلى أسعار كل قطعة وإجراءات الربط.',
      outcome: 'فتح مرشد التركيب',
      icon: Wrench,
      highlighted: false,
      onClick: onOpenInstallGuide,
    },
    {
      id: 'pumping',
      order: '04',
      title: 'حاسبة الزراعة والضخ الشمسي للآبار',
      meta: 'الأزرق · المفرق · الغور · VFD & DC',
      description:
        'صمّم منظومة ضخ مياه الآبار الزراعية بدون صافي فوترة واحسب استرداد التكلفة مقارنة بالديزل.',
      outcome: 'حاسبة الضخ الشمسي',
      icon: Droplets,
      highlighted: false,
      onClick: () => onOpenServiceSection('pumping'),
    },
    {
      id: 'site-map',
      order: '05',
      title: 'خرائط جوجل: تحديد المنزل والسطح والاتجاهات',
      meta: 'تحديد عبر GPS/البحث · بوصلة الاتجاهات · السطح',
      description:
        'حدّد سطح منزلك على خرائط جوجل الفضائية واضبط توجيه الألواح (جنوب/شرق/غرب) وزاوية الميل تلقائياً.',
      outcome: 'فتح خرائط جوجل',
      icon: MapPin,
      highlighted: false,
      onClick: () => onOpenServiceSection('site-map'),
    },
    {
      id: 'tilt-optimizer',
      order: '06',
      title: 'حاسبة زاوية الميل المثلى حسب إحداثيات المحافظة',
      meta: 'PVGIS · زوايا الصيف والشتاء · الكفاءة',
      description:
        'احسب زاوية الميل السنوية والموسمية المثلى لألواح الطاقة الشمسية بناءً على إحداثيات محافظتك لرفع الإنتاجية.',
      outcome: 'حساب زاوية الميل',
      icon: Compass,
      highlighted: false,
      onClick: () => onOpenServiceSection('tilt-optimizer'),
    },
  ];

  const engineerCards = [
    {
      id: 'engineer',
      order: '01',
      title: 'نظام المهندس المتكامل',
      meta: '5 مراحل هندسية للمختصين',
      description:
        'حسابات الجهد البارد Voc، البطاريات LV/HV، مقارنة الوكلاء في الأردن، وجدول الكميات BOQ.',
      outcome: 'دخول نظام المهندس',
      icon: Compass,
      highlighted: true,
      onClick: () => onOpenServiceSection('engineer'),
    },
    {
      id: 'site-map-engineer',
      order: '02',
      title: 'خرائط جوجل للمواقع والأسطح والاتجاهات',
      meta: 'Solar API · بصمة المبنى · بوصلة الاتجاهات · CSF',
      description:
        'تحديد إحداثيات الموقع والسطح عبر خرائط جوجل الفضائية واستخلاص الإجهاد المناخي والاتجاه وزوايا الشمس.',
      outcome: 'فتح خرائط جوجل',
      icon: MapPin,
      highlighted: false,
      onClick: () => onOpenServiceSection('site-map', 'track=engineer'),
    },
    {
      id: 'methodology',
      order: '03',
      title: 'المرجع الهندسي والمعادلات و PVGIS',
      meta: 'IEC 61724 · JEPCO/IDECO/EDCO',
      description:
        'المعادلات الفيزيائية، رسوم الإشعاع والحرارة عبر المحافظات، ومواصفات الحماية والربط.',
      outcome: 'تصفح المرجع الهندسي',
      icon: BookOpen,
      highlighted: false,
      onClick: () => onOpenServiceSection('methodology', 'track=engineer&tab=equations'),
    },
    {
      id: 'services-engineer',
      order: '04',
      title: 'بوابة التحليلات الهندسية الكاملة',
      meta: 'الحاسبة المتطورة · تقارير A4 PDF · الأخبار',
      description:
        'اعرض كافة الأدوات التحليلية المتخصصة في مكان واحد أو أرسل مواصفات المشروع لطلب 3 عروض.',
      outcome: 'فتح تحليلات المهندسين',
      icon: LayoutGrid,
      highlighted: false,
      onClick: () => onOpenServices('engineer'),
    },
  ];

  const cardsToRender = activeTrack === 'visitor' ? visitorCards : engineerCards;

  return (
    <section dir="rtl" className="py-10 sm:py-14 bg-slate-50 min-h-[75vh]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Header & Breadcrumb */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                <span>الصفحة الرئيسية</span>
              </button>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="text-amber-700 font-semibold">أقسام المنصة</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 text-balance">
              {activeTrack === 'visitor'
                ? 'أقسام الخدمات السريعة للزوار'
                : 'أقسام التحليلات المتقدمة للمهندسين'}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              اختر التبويب المناسب للوصول المباشر إلى أدواتك بدون تداخل بين مسار الزوار ومسار المهندسين.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenQuotePage}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors whitespace-nowrap cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
            <span>طلب 3 عروض أسعار مجانية</span>
          </button>
        </div>

        {/* Dedicated Dual-Track Tab Switcher */}
        <div className="bg-white border border-slate-200 rounded-2xl p-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={activeTrack === 'visitor'}
            onClick={() => setActiveTrack('visitor')}
            className={`flex items-center justify-center gap-2 px-4 py-3 text-xs sm:text-sm font-extrabold rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeTrack === 'visitor'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>الخدمات السريعة للزوار</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTrack === 'engineer'}
            onClick={() => setActiveTrack('engineer')}
            className={`flex items-center justify-center gap-2 px-4 py-3 text-xs sm:text-sm font-extrabold rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeTrack === 'engineer'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <HardHat
              className={`w-4 h-4 shrink-0 ${activeTrack === 'engineer' ? 'text-amber-400' : ''}`}
              aria-hidden="true"
            />
            <span>التحليلات المتقدمة للمهندسين</span>
          </button>
        </div>

        {/* Exclusive Track Panel */}
        <div
          role="tabpanel"
          aria-label={
            activeTrack === 'visitor'
              ? 'الخدمات السريعة للزوار'
              : 'التحليلات المتقدمة للمهندسين'
          }
          className="space-y-4"
        >
          <div
            className={`grid grid-cols-1 gap-5 ${
              cardsToRender.length === 4
                ? 'md:grid-cols-2 lg:grid-cols-4'
                : 'md:grid-cols-2 lg:grid-cols-3'
            }`}
          >
            {cardsToRender.map((card) => {
              const Icon = card.icon;
              const isEngineerFeatured = activeTrack === 'engineer' && card.highlighted;
              const isVisitorFeatured = activeTrack === 'visitor' && card.highlighted;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={card.onClick}
                  className={`group text-right rounded-2xl p-6 flex flex-col justify-between gap-5 border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 ${
                    isEngineerFeatured
                      ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
                      : isVisitorFeatured
                        ? 'bg-amber-50/40 border-2 border-amber-400 hover:border-slate-900'
                        : 'bg-white border-slate-200 hover:border-slate-900'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                            isEngineerFeatured
                              ? 'bg-amber-400 text-slate-950'
                              : isVisitorFeatured
                                ? 'bg-amber-400 text-slate-950 border border-amber-400'
                                : 'bg-slate-100 border border-slate-200 text-slate-800 group-hover:bg-slate-900 group-hover:text-amber-400 group-hover:border-slate-900'
                          }`}
                        >
                          <Icon className="w-5 h-5" aria-hidden="true" />
                        </div>
                        <span
                          className={`font-mono-num text-xs font-bold ${
                            isEngineerFeatured
                              ? 'text-amber-300'
                              : activeTrack === 'visitor'
                                ? 'text-amber-700'
                                : 'text-slate-500'
                          }`}
                        >
                          {card.order}.
                        </span>
                      </div>
                      <span
                        className={`text-xs ${
                          isEngineerFeatured ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {card.meta}
                      </span>
                    </div>

                    <h3
                      className={`font-display text-lg font-extrabold transition-colors ${
                        isEngineerFeatured
                          ? 'text-white'
                          : 'text-slate-900 group-hover:text-amber-700'
                      }`}
                    >
                      {card.title}
                    </h3>

                    <p
                      className={`text-sm leading-relaxed ${
                        isEngineerFeatured ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    >
                      {card.description}
                    </p>
                  </div>

                  <div
                    className={`pt-4 border-t flex items-center justify-between gap-2 text-xs sm:text-sm font-bold ${
                      isEngineerFeatured
                        ? 'border-slate-800 text-amber-400'
                        : 'border-slate-100 text-amber-700'
                    }`}
                  >
                    <span>{card.outcome}</span>
                    <ArrowLeft
                      className="w-4 h-4 group-hover:translate-x-[-2px] transition-transform shrink-0"
                      aria-hidden="true"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default SiteSectionsPage;
