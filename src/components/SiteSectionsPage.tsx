import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Cable,
  Calculator,
  Compass,
  HardHat,
  Home,
  LayoutGrid,
  Send,
  Wrench,
} from 'lucide-react';
import type { AudienceTrack, SiteServiceId } from '../data/siteServices';

interface SiteSectionsPageProps {
  onOpenInstallGuide: () => void;
  onOpenServices: (track?: AudienceTrack) => void;
  onOpenServiceSection: (serviceId: SiteServiceId) => void;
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
      onClick: () => onOpenServiceSection('calculator'),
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
  ];

  const engineerCards = [
    {
      id: 'engineer',
      order: '04',
      title: 'نظام المهندس المتكامل',
      meta: '5 مراحل هندسية للمختصين',
      description:
        'حسابات الجهد البارد Voc، البطاريات LV/HV، مقارنة الوكلاء في الأردن، وجدول الكميات BOQ.',
      outcome: 'دخول نظام المهندس',
      icon: Compass,
      highlighted: false,
      onClick: () => onOpenServiceSection('engineer'),
    },
    {
      id: 'methodology',
      order: '05',
      title: 'المرجع الهندسي والمعادلات و PVGIS',
      meta: 'IEC 61724 · JEPCO/IDECO/EDCO',
      description:
        'المعادلات الفيزيائية، رسوم الإشعاع والحرارة عبر المحافظات، ومواصفات الحماية والربط.',
      outcome: 'تصفح المرجع الهندسي',
      icon: BookOpen,
      highlighted: false,
      onClick: () => onOpenServiceSection('methodology'),
    },
    {
      id: 'services-engineer',
      order: '06',
      title: 'بوابة المهندسين الكاملة (أو عروض الأسعار)',
      meta: 'الحاسبة المتطورة · تقارير A4 PDF · الأخبار',
      description:
        'اعرض كافة الأدوات الهندسية المتخصصة في مكان واحد أو أرسل مواصفات المشروع لطلب 3 عروض.',
      outcome: 'فتح بوابة المهندسين',
      icon: LayoutGrid,
      highlighted: false,
      onClick: () => onOpenServices('engineer'),
    },
  ];

  return (
    <section dir="rtl" className="py-10 sm:py-14 bg-slate-50 min-h-[75vh]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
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
              <span className="text-amber-700 font-semibold">خريطة أقسام الموقع</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 text-balance">
              أقسام المنصة مقسمة حسب حاجتك
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              مسار بسيط للزوار وأصحاب المنازل، وبوابة مستقلة للمهندسين والمختصين.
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

        {/* Group 1: Visitors & Homeowners */}
        <div className="space-y-4">
          <div className="flex items-center gap-2.5 border-b border-amber-300/70 pb-2.5">
            <Home className="w-4 h-4 text-amber-700" aria-hidden="true" />
            <h2 className="font-display text-lg font-extrabold text-slate-900">
              للزوار وأصحاب المنازل (غير المتخصصين)
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {visitorCards.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={card.onClick}
                  className={`group text-right rounded-2xl p-6 flex flex-col justify-between gap-5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 ${
                    card.highlighted
                      ? 'bg-amber-50/40 border-2 border-amber-400 hover:border-slate-900'
                      : 'bg-white border border-slate-200 hover:border-slate-900'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                            card.highlighted
                              ? 'bg-amber-400 text-slate-950 border border-amber-400'
                              : 'bg-amber-50 border border-amber-200 text-amber-700 group-hover:bg-slate-900 group-hover:text-amber-400 group-hover:border-slate-900'
                          }`}
                        >
                          <Icon className="w-5 h-5" aria-hidden="true" />
                        </div>
                        <span className="font-mono-num text-xs font-bold text-amber-700">
                          {card.order}.
                        </span>
                      </div>
                      <span className="text-xs text-slate-500">{card.meta}</span>
                    </div>

                    <h3 className="font-display text-lg font-extrabold text-slate-900 group-hover:text-amber-700 transition-colors">
                      {card.title}
                    </h3>

                    <p className="text-sm text-slate-600 leading-relaxed">{card.description}</p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-amber-700">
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

        {/* Group 2: Engineers & Specialists */}
        <div className="space-y-4">
          <div className="flex items-center gap-2.5 border-b border-slate-300 pb-2.5">
            <HardHat className="w-4 h-4 text-slate-800" aria-hidden="true" />
            <h2 className="font-display text-lg font-extrabold text-slate-900">
              للمهندسين والمختصين
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {engineerCards.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={card.onClick}
                  className="group text-right bg-white border border-slate-200 hover:border-slate-900 rounded-2xl p-6 flex flex-col justify-between gap-5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 border border-slate-200 text-slate-800 flex items-center justify-center group-hover:bg-slate-900 group-hover:text-amber-400 group-hover:border-slate-900 transition-colors shrink-0">
                          <Icon className="w-5 h-5" aria-hidden="true" />
                        </div>
                        <span className="font-mono-num text-xs font-bold text-slate-500">
                          {card.order}.
                        </span>
                      </div>
                      <span className="text-xs text-slate-500">{card.meta}</span>
                    </div>

                    <h3 className="font-display text-lg font-extrabold text-slate-900 group-hover:text-amber-700 transition-colors">
                      {card.title}
                    </h3>

                    <p className="text-sm text-slate-600 leading-relaxed">{card.description}</p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-slate-800 group-hover:text-amber-700">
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
