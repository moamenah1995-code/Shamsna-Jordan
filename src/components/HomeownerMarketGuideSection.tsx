import React from 'react';
import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  ClipboardCheck,
  ShieldCheck,
} from 'lucide-react';
import { AccordionCard } from './AccordionCard';

interface HomeownerMarketGuideSectionProps {
  onOpenCalculator?: () => void;
  compact?: boolean;
  showPricing?: boolean;
  showQualityIndicators?: boolean;
  showLicensingSteps?: boolean;
}

const QUALITY_INDICATORS = [
  {
    num: '01',
    titleAr: 'تصنيف Tier 1 العالمي',
    badgeText: 'موثوقية المصنع',
    descAr:
      'اختر ألواحاً من شركات عالمية مصنفة مالياً وتقنياً في القائمة الأولى (مثل: Jinko Solar و Longi و JA Solar و Canadian Solar).',
  },
  {
    num: '02',
    titleAr: 'معامل الحرارة (Temperature Coefficient)',
    badgeText: '-0.35%/°C أو أفضل',
    descAr:
      'كلما كان الرقم أقرب إلى الصفر كان الأداء أعلى؛ ابحث عن معامل -0.35%/°C أو أفضل لضمان فقدان طاقة أقل في حر الصيف الأردني.',
  },
  {
    num: '03',
    titleAr: 'ضمان الأداء الخطي (Performance Warranty)',
    badgeText: '≥ 80.2% بعد 25 سنة',
    descAr:
      'يجب أن يضمن المصنع إنتاج 80.2% على الأقل من قدرة اللوح الأصلية بعد 25 سنة تشغيل، مع ضمان منتج لا يقل عن 12 سنة.',
  },
];

const LEGAL_STEPS = [
  {
    step: '01',
    titleAr: 'الاستشارة والتقدير',
    descAr:
      'استخدم حاسبتنا المجانية لمعرفة الحجم والتكلفة التقريبية، ثم تواصل معنا لإجراء زيارة ميدانية دقيقة.',
  },
  {
    step: '02',
    titleAr: 'تقديم الطلب الرسمي',
    descAr:
      'نقوم نحن (أو المقاول المعتمد) بتقديم الطلب لهيئة تنظيم قطاع الطاقة وشركة التوزيع المعنية (JEPCO أو IDECO أو EDCO) مع المخططات الهندسية.',
  },
  {
    step: '03',
    titleAr: 'التركيب والفحص',
    descAr:
      'بعد الموافقة المبدئية، يتم تركيب النظام بفريق فني معتمد، يليه فحص أمان وسلامة صارم من قبل مهندسي شركة التوزيع.',
  },
  {
    step: '04',
    titleAr: 'العداد الذكي وتقليل الفاتورة',
    descAr:
      'يُستبدل عدادك الحالي بعداد ذكي ثنائي الاتجاه، ويبدأ نظام صافي القياس / الفوترة بالعمل لتخفيض فاتورتك فوراً.',
  },
];

export const HomeownerMarketGuideSection: React.FC<HomeownerMarketGuideSectionProps> = ({
  onOpenCalculator,
  compact = false,
  showPricing = true,
  showQualityIndicators = true,
  showLicensingSteps = true,
}) => {
  return (
    <div className="space-y-4" dir="rtl">
      {/* 1. كم يكلف النظام الشمسي في الأردن؟ */}
      {showPricing && (
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
              <Banknote className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>دليل العميل والسوق · مؤشر الأسعار والجدوى الاقتصادية</span>
            </div>
            <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
              كم يكلف النظام الشمسي في الأردن؟ (مؤشر الأسعار الحالي)
            </h3>
          </div>
          {onOpenCalculator && (
            <button
              type="button"
              onClick={onOpenCalculator}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>احسب نظامك مجاناً</span>
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
          نحن نؤمن بالشفافية. بناءً على متوسط أسعار السوق الأردني للأنظمة المتصلة بالشبكة (
          <span dir="ltr" className="font-mono-num font-bold">On-Grid</span>) شاملة التركيب والضمان والربط الرسمي:
        </p>

        <div
          className={`grid grid-cols-1 ${compact ? 'md:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2 lg:grid-cols-4'} gap-4`}
        >
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
            <div className="text-xs font-bold text-slate-500">الأنظمة المنزلية (3 – 5 كيلوواط)</div>
            <div dir="ltr" className="font-mono-num tabular-nums text-lg font-extrabold text-amber-800">
              0.65 – 0.75 JOD/Wp
            </div>
            <p className="text-xs text-slate-600">دينار أردني لكل وات ذروة شاملة التركيب والربط.</p>
          </div>

          <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 space-y-1.5">
            <div className="text-xs font-bold text-emerald-900">مثال عملي: نظام 5 كيلوواط</div>
            <div className="font-mono-num tabular-nums text-lg font-extrabold text-emerald-800">
              3,250 – 3,750 د.أ
            </div>
            <p className="text-xs text-slate-700">تكلفة تقديرية شاملة الألواح والعاكس والهياكل والفحص.</p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
            <div className="text-xs font-bold text-slate-500">فترة الاسترداد المتوقعة</div>
            <div className="font-mono-num tabular-nums text-lg font-extrabold text-slate-900">
              4 – 6 سنوات
            </div>
            <p className="text-xs text-slate-600">تعتمد على حجم استهلاكك الحالي وشريحة التعرفة.</p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
            <div className="text-xs font-bold text-slate-500">العمر الافتراضي للنظام</div>
            <div className="font-mono-num tabular-nums text-lg font-extrabold text-slate-900">
              25+ سنة
            </div>
            <p className="text-xs text-slate-600">للألواح الشمسية، مع استبدال العاكس مرة واحدة خلالها.</p>
          </div>
        </div>
      </div>
      )}

      {/* 2. دليل الجودة المبسط */}
      {showQualityIndicators && (
      <AccordionCard
        defaultOpen={!showPricing}
        icon={<ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />}
        title="دليل الجودة المبسط: 3 مؤشرات بسيطة لضمان جودة نظامك"
        subtitle="تأكد من تصنيف Tier 1، معامل الحرارة، وضمان الأداء الخطي في عرض السعر"
        meta="3 مؤشرات فحص"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {QUALITY_INDICATORS.map((item) => (
            <div
              key={item.num}
              className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono-num font-extrabold text-amber-700">{item.num}.</span>
                <span dir="ltr" className="font-mono-num font-bold text-emerald-800">
                  {item.badgeText}
                </span>
              </div>
              <h4 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
                {item.titleAr}
              </h4>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{item.descAr}</p>
            </div>
          ))}
        </div>
      </AccordionCard>
      )}

      {/* 3. خطوات الترخيص والربط (4 خطوات مبسطة) */}
      {showLicensingSteps && (
      <AccordionCard
        defaultOpen={!showPricing}
        icon={<ClipboardCheck className="w-4 h-4 text-amber-600" aria-hidden="true" />}
        title="خطوات الترخيص والربط المبسطة (كيف تحصل على نظام قانوني؟)"
        subtitle="من الاستشارة الميدانية وتقديم الطلب وحتى تركيب العداد الذكي ثنائي الاتجاه"
        meta="4 خطوات مبسطة"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {LEGAL_STEPS.map((st) => (
            <div
              key={st.step}
              className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-num text-xs font-extrabold text-amber-700">
                  الخطوة {st.step}
                </span>
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
              </div>
              <div className="font-display text-sm font-extrabold text-slate-900">{st.titleAr}</div>
              <p className="text-xs text-slate-600 leading-relaxed">{st.descAr}</p>
            </div>
          ))}
        </div>
      </AccordionCard>
      )}
    </div>
  );
};

export default HomeownerMarketGuideSection;
