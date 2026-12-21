import React, { useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Cable,
  Droplets,
  Factory,
  HelpCircle,
  Home,
  ShieldCheck,
  SlidersHorizontal,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import type { SiteServiceId } from '../data/siteServices';
import { loadAllVisitorDrafts, type VisitorSectorKey } from '../utils/visitorFlowStorage';

interface VisitorPortalPageProps {
  onSelectSector: (sector: VisitorSectorKey) => void;
  onOpenServiceSection: (serviceId: SiteServiceId, query?: string) => void;
  onOpenInstallGuide: () => void;
  onOpenAllServices: () => void;
  onBackHome: () => void;
}

export const VisitorPortalPage: React.FC<VisitorPortalPageProps> = ({
  onSelectSector,
  onOpenServiceSection,
  onOpenInstallGuide,
  onOpenAllServices,
  onBackHome,
}) => {
  const { t, dir, isEn } = useLanguage();
  const drafts = useMemo(() => loadAllVisitorDrafts(), []);
  const ForwardArrow = isEn ? ArrowRight : ArrowLeft;
  const BackArrow = isEn ? ArrowLeft : ArrowRight;

  const sectors: Array<{
    key: VisitorSectorKey;
    title: string;
    capacityBadge: string;
    subtitle: string;
    stepsSummary: string;
    stepsCount: number;
    draftStep?: number;
    icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
    featured?: boolean;
  }> = [
    {
      key: 'residential',
      title: t('قطاع المنازل', 'Residential Sector'),
      capacityBadge: t('أنظمة حتى 10–15 كيلوواط عادةً', 'Systems typically up to 10–15 kWp'),
      subtitle: t(
        'مخصص للبيوت والفلل والشقق المستقلة: حساب حجم النظام من الفاتورة أو صورتها، تحديد المنزل على الخريطة، وفحص عداد 1 فاز أو 3 فاز.',
        'For homes and villas: size your system from monthly bill/OCR, choose roof type (concrete/metal/tile), pin on map, and check 1-phase vs 3-phase limits.'
      ),
      stepsSummary: t('4 خطوات سريعة · خريطة GPS · قراءة الفاتورة OCR', '4 steps · GPS roof map · Bill OCR'),
      stepsCount: 4,
      draftStep: drafts.residential?.step,
      icon: Home,
      featured: true,
    },
    {
      key: 'commercial',
      title: t('قطاع المنشآت التجارية', 'Commercial Sector'),
      capacityBadge: t('مولات، عيادات، فنادق، مدارس، أسواق', 'Malls, clinics, hotels, schools & retail'),
      subtitle: t(
        'دراسة ROI وصافي القيمة الحالية NPV للمشاريع التجارية، احتساب أحمال التبريد النهارية، خيارات تأجير الأسطح، وخفض البصمة الكربونية.',
        'ROI & NPV feasibility, daytime cooling peak alignment, EII density, carport/BIPV options, lease payback check, and 12-month billing / CSV template.'
      ),
      stepsSummary: t('3 خطوات مركزة · التمويل وتأجير الأسطح · CO₂', '3 steps · Financing & lease · CO₂'),
      stepsCount: 3,
      draftStep: drafts.commercial?.step,
      icon: Building2,
    },
    {
      key: 'industrial',
      title: t('قطاع المنشآت الصناعية', 'Industrial Sector'),
      capacityBadge: t('مصانع، مخازن لوجستية، مزارع إنتاجية كبيرة', 'Factories, warehouses & pumping stations'),
      subtitle: t(
        'تحليل تأثير النظام على تعرفة الطلب (Demand Charge)، خيار الترحيل (Wheeling)، ومقارنة عقود EPC و PPA و BOT واشتراطات الدفاع المدني.',
        'Peak demand shaving, transformer & PF checks, wheeling & Zero Export analysis, EPC/PPA/BOT comparison, voltage drop, and 12-month / CSV load input.'
      ),
      stepsSummary: t('3 خطوات متخصصة · تعرفة الطلب · الديزل والترحيل', '3 steps · Demand charge · Wheeling'),
      stepsCount: 3,
      draftStep: drafts.industrial?.step,
      icon: Factory,
    },
  ];

  return (
    <section dir={dir} className="py-10 sm:py-16 bg-slate-50 min-h-[75vh]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-10">
        {/* Clean Header & Breadcrumb */}
        <div className="space-y-2 border-b border-slate-200 pb-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1 font-bold text-slate-800 hover:text-amber-700 cursor-pointer"
            >
              <BackArrow className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('بوابة التوجيه الرئيسية', 'Home Gateway')}</span>
            </button>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-bold text-amber-800">
              {t('بوابة الزوار (تقسيم القطاعات)', 'Visitor Portal (Sector Tracks)')}
            </span>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 text-balance">
            {t(
              'اختر قطاع مشروعك للبدء بخطوات مبسطة',
              'Choose your project sector to start a dedicated calculation'
            )}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
            {t(
              'يعمل كل مسار بمبدأ الإفصاح التدريجي: نطرح عليك سؤالاً أو اثنين فقط في كل شاشة مع حفظ تلقائي لبياناتك، ثم نعرض لك النتيجة النهائية بصرياً.',
              'Each track uses dedicated engineering logic and progressive steps with automatic draft saving in your browser.'
            )}
          </p>
        </div>

        {/* Level 2: 3 Large Clear Sector Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {sectors.map((sector) => {
            const Icon = sector.icon;
            return (
              <button
                key={sector.key}
                type="button"
                onClick={() => onSelectSector(sector.key)}
                className={`group ${isEn ? 'text-left' : 'text-right'} rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6 border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 ${
                  sector.featured
                    ? 'bg-amber-50/45 border-2 border-amber-400 hover:border-slate-900'
                    : 'bg-white border-slate-200 hover:border-slate-900'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
                        sector.featured
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-100 text-amber-800 group-hover:bg-slate-900 group-hover:text-amber-400'
                      }`}
                    >
                      <Icon className="w-6 h-6" aria-hidden={true} />
                    </div>
                    <span className="font-mono-num text-xs font-bold text-slate-500">
                      {sector.stepsCount} {t('خطوات', 'steps')}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-amber-800">
                      {sector.capacityBadge}
                    </div>
                    <h2 className="font-display text-xl font-extrabold text-slate-900">
                      {sector.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {sector.subtitle}
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5 pt-4 border-t border-slate-200/80">
                  {typeof sector.draftStep === 'number' && sector.draftStep > 1 && (
                    <div className="text-[11px] font-bold text-emerald-700">
                      {t(
                        `مسودة محفوظة تلقائياً · متابعة من الخطوة ${sector.draftStep} من ${sector.stepsCount}`,
                        `Auto-saved draft · Resume step ${sector.draftStep} of ${sector.stepsCount}`
                      )}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-extrabold text-slate-900">
                    <span className="text-slate-600 font-medium text-xs truncate">
                      {sector.stepsSummary}
                    </span>
                    <span className="inline-flex items-center gap-1 text-amber-800 whitespace-nowrap shrink-0">
                      <span>{t('ابدأ المسار', 'Start')}</span>
                      <ForwardArrow
                        className={`w-4 h-4 transition-transform ${isEn ? 'group-hover:translate-x-1' : 'group-hover:-translate-x-1'}`}
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Unobtrusive Secondary Visitor Tools Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-sm font-extrabold text-slate-900">
              {t('أدوات متخصصة إضافية للزوار', 'Additional Tools & References')}
            </h2>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold text-slate-700">
              <button
                type="button"
                onClick={() => onOpenServiceSection('pumping')}
                className="inline-flex items-center gap-1.5 hover:text-amber-800 cursor-pointer"
              >
                <Droplets className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                <span>{t('الضخ الشمسي للآبار الزراعية', 'Solar Water Pumping')}</span>
              </button>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <button
                type="button"
                onClick={() => onOpenServiceSection('bos-components')}
                className="inline-flex items-center gap-1.5 hover:text-amber-800 cursor-pointer"
              >
                <Cable className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                <span>{t('دليل القطع المناسبة', 'BOS & Equipment')}</span>
              </button>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <button
                type="button"
                onClick={onOpenInstallGuide}
                className="inline-flex items-center gap-1.5 hover:text-amber-800 cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                <span>{t('مرشد التركيب والترخيص', 'Licensing Guide')}</span>
              </button>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <button
                type="button"
                onClick={() => onOpenServiceSection('faq')}
                className="inline-flex items-center gap-1.5 hover:text-amber-800 cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                <span>{t('الأسئلة الشائعة', 'FAQ')}</span>
              </button>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <Link
                to="/methodology"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="inline-flex items-center gap-1.5 hover:text-amber-800"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                <span>{t('المنهجية والافتراضات', 'Methodology')}</span>
              </Link>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <Link
                to="/standards"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="inline-flex items-center gap-1.5 hover:text-amber-800"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span>{t('معايير السلامة والفحص', 'Safety & Standards')}</span>
              </Link>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenAllServices}
            className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800 hover:text-slate-950 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{t('عرض كل الأدوات في المنصة', 'View all tools')}</span>
            <ForwardArrow className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
};

export default VisitorPortalPage;
