import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  Compass,
  LayoutGrid,
  Newspaper,
  PackageCheck,
  Send,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import type { SiteServiceId } from '../data/siteServices';

interface SiteSectionsPageProps {
  onOpenInstallGuide: () => void;
  onOpenServices: () => void;
  onOpenServiceSection: (serviceId: SiteServiceId) => void;
  onOpenQuotePage: () => void;
  onBackHome: () => void;
}

const CORE_CAPABILITIES = [
  {
    id: 'calc',
    icon: Calculator,
    title: 'تحجيم فوري بتعرفة الأردن',
    desc: 'تقديرات هندسية عالية الدقة لسعة الألواح والعاكس وفق شرائح EMRC وحدود 1 و3 فاز.',
  },
  {
    id: 'engineer',
    icon: Compass,
    title: 'نظام المهندس (5 مراحل)',
    desc: 'فحص الخرائط والجهد البارد Voc ومقارنة البطاريات وإعداد جدول الكميات BOQ.',
  },
  {
    id: 'bos',
    icon: PackageCheck,
    title: 'مكونات BOS والبطاريات',
    desc: 'مواصفات الهياكل والكابلات والقواطع وأوراق بيانات بطاريات السوق الأردني.',
  },
  {
    id: 'report',
    icon: ShieldCheck,
    title: 'تقرير جدوى PDF موثق',
    desc: 'دراسة 25 عاماً وجدول صيانة حسب محافظتك للمقارنة العادلة قبل التعاقد.',
  },
];

export const SiteSectionsPage: React.FC<SiteSectionsPageProps> = ({
  onOpenInstallGuide,
  onOpenServices,
  onOpenServiceSection,
  onOpenQuotePage,
  onBackHome,
}) => {
  const sectionCards = [
    {
      id: 'install-guide',
      order: '01',
      title: 'تركيب النظام',
      meta: 'مرشد هندسي مباشر (4 مراحل)',
      description:
        'مسار إرشادي مباشر من اختيار نوع النظام وحساب الحجم من الفاتورة أو الاستهلاك وتحديد المحافظة والبلدية وشركة الكهرباء والسخان الشمسي، إلى خرائط جوجل والأقمار الصناعية والزوايا ثم جدول مواصفات وأسعار كل قطعة.',
      outcome: 'بدء مرشد تركيب النظام',
      icon: Wrench,
      highlighted: true,
      onClick: onOpenInstallGuide,
    },
    {
      id: 'services',
      order: '02',
      title: 'خدمات الموقع',
      meta: '9 خدمات وأدوات متخصصة',
      description:
        'استعرض الدليل الكامل لجميع خدمات المنصة: الحاسبة الفورية وتقويم الصيانة، نظام المهندس المتكامل، الحاسبة المتطورة، مكونات النظام، التقارير، شركات التوزيع، الأخبار، الأسئلة الشائعة، والمنهجية.',
      outcome: 'فتح دليل خدمات الموقع (9 أقسام)',
      icon: LayoutGrid,
      highlighted: false,
      onClick: onOpenServices,
    },
    {
      id: 'calculator',
      order: '03',
      title: 'الحاسبة الشمسية',
      meta: 'تقدير فوري خلال دقيقة',
      description:
        'احسب سعة المنظومة الشمسية المناسبة لفاتورتك الشهرية، حلّل السطح وخرائط الظلال، وراجع العائد المالي وجدول الصيانة المخصص لمحافظتك.',
      outcome: 'بدء الحساب الفوري',
      icon: Calculator,
      highlighted: false,
      onClick: () => onOpenServiceSection('calculator'),
    },
    {
      id: 'engineer',
      order: '04',
      title: 'نظام المهندس',
      meta: '5 مراحل هندسية متكاملة',
      description:
        'مسار هندسي احترافي يشمل المعاينة الميدانية، حسابات الجهد البارد والبطاريات، مقارنة الوكلاء في الأردن، وجدول الكميات التفصيلي (BOQ).',
      outcome: 'فتح نظام المهندس',
      icon: Compass,
      highlighted: false,
      onClick: () => onOpenServiceSection('engineer'),
    },
    {
      id: 'news',
      order: '05',
      title: 'أخبار المهندس',
      meta: 'متابعة يومية للطاقة المتجددة',
      description:
        'نشرة يومية محدثة لأبرز أخبار مشاريع الطاقة الشمسية في الأردن وأحدث الاكتشافات العلمية في الألواح وتخزين الطاقة.',
      outcome: 'تصفح أخبار المهندس',
      icon: Newspaper,
      highlighted: false,
      onClick: () => onOpenServiceSection('news'),
    },
    {
      id: 'quote',
      order: '06',
      title: 'طلب عروض أسعار',
      meta: 'مجاني 100% من شركات معتمدة',
      description:
        'أرسل مواصفات نظامك المحسوب لاستلام 3 عروض أسعار فنية مجانية من شركات تركيب مرخصة من هيئة تنظيم قطاع الطاقة في محافظتك.',
      outcome: 'إرسال طلب عروض الأسعار',
      icon: Send,
      highlighted: false,
      onClick: onOpenQuotePage,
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
                <span>العودة إلى الصفحة الرئيسية</span>
              </button>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="text-amber-700 font-semibold">أقسام الموقع</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 text-balance">
              أقسام الموقع الرئيسية
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              اختر القسم المطلوب أو ابدأ بمرشد تركيب النظام مباشرة خطوة بخطوة.
            </p>
          </div>
        </div>

        {/* 6 Top-Level Site Sections */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {sectionCards.map((card) => {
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
                            : 'bg-amber-50 border border-amber-200 text-amber-700 group-hover:bg-amber-400 group-hover:text-slate-950 group-hover:border-amber-400'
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

                  <h2 className="font-display text-xl font-extrabold text-slate-900 group-hover:text-amber-700 transition-colors">
                    {card.title}
                  </h2>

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

        {/* Platform Engineering Overview Strip (redistributed cleanly) */}
        <div className="pt-4 border-t border-slate-200 space-y-5">
          <div>
            <span className="text-xs font-bold text-amber-700">مختصر المنصة</span>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
              أدوات هندسية مصممة لاتخاذ قرار واضح
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {CORE_CAPABILITIES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-base font-extrabold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default SiteSectionsPage;
