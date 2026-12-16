import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Calculator,
  CheckCircle2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  PhoneCall,
  ShieldCheck,
} from 'lucide-react';
import { AccordionCard } from './AccordionCard';
import { BrandLogo } from './BrandLogo';

interface AboutContactPageProps {
  onBackHome: () => void;
  onStartCalculator: () => void;
  onOpenQuotePage: () => void;
}

export const AboutContactPage: React.FC<AboutContactPageProps> = ({
  onBackHome,
  onStartCalculator,
  onOpenQuotePage,
}) => {
  return (
    <section dir="rtl" className="py-10 sm:py-14 bg-slate-50 min-h-[75vh]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Breadcrumb */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 pb-4 border-b border-slate-200">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 font-bold text-slate-900 hover:text-amber-700 transition-colors cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span>العودة إلى الصفحة الرئيسية</span>
          </button>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="font-semibold text-amber-700">من نحن واتصل بنا</span>
        </div>

        {/* Main Identity & Supervision Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* About Platform */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <BrandLogo
                  variant="full"
                  sizeClass="w-20 h-20"
                  alt="شعار شمسنا الأردن الرسمي"
                />
                <div className="space-y-1">
                  <div className="text-xs font-bold text-amber-700">
                    عن منصة شمسنا الأردن
                  </div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight text-balance">
                    مرجع هندسي أردني مستقل لدراسات الجدوى الشمسية وتقييم الأنظمة
                  </h1>
                </div>
              </div>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                انطلقت منصة «شمسنا الأردن» لتمكين أصحاب المنازل والمنشآت التجارية والصناعية في جميع محافظات المملكة الـ 12 من الحصول على تقديرات هندسية ومالية واضحة ومجانية قبل اتخاذ قرار تركيب منظومة الطاقة الشمسية.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs sm:text-sm text-slate-700">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>محاكاة دقيقة وفق شرائح تعرفة EMRC وصافي الفوترة</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>بيانات إشعاع PVGIS 5.3 و Global Solar Atlas</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>توافق فني مع متطلبات JEPCO و IDECO و EDCO</span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>خدمة مجانية بالكامل 100% ومستقلة عن شركات التنفيذ</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onStartCalculator}
                className="inline-flex items-center gap-2 px-5 py-3 text-xs sm:text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors cursor-pointer"
              >
                <Calculator className="w-4 h-4" aria-hidden="true" />
                <span>احسب حجم نظامك الآن</span>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onOpenQuotePage}
                className="inline-flex items-center gap-2 px-5 py-3 text-xs sm:text-sm font-bold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                <span>طلب 3 عروض أسعار</span>
              </button>
            </div>
          </div>

          {/* Supervising Engineer & Contact Card */}
          <div className="lg:col-span-5 bg-slate-900 text-white border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
                <Award className="w-4 h-4" aria-hidden="true" />
                <span>الإشراف الهندسي والتواصل المباشر</span>
              </div>

              <div className="flex items-center gap-4">
                <div
                  className="w-14 h-14 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center font-display font-extrabold text-xl shrink-0"
                  aria-hidden="true"
                >
                  م.ع
                </div>
                <div>
                  <h2 className="font-display text-xl font-extrabold text-white">
                    م. مؤمنة أحمد العليمات
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                    بكالوريوس هندسة صناعية · ماجستير هندسة طاقة متجددة
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-800 pt-4 space-y-3 text-sm">
                <div className="bg-slate-800/70 border border-slate-700 rounded-xl p-3.5 space-y-1">
                  <div className="text-xs text-slate-400">رقم الهاتف / واتساب</div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <a
                      href="tel:+962770795947"
                      dir="ltr"
                      className="font-mono-num text-base font-extrabold text-amber-400 hover:text-amber-300 underline underline-offset-4"
                    >
                      +962 77 079 5947
                    </a>
                    <div className="flex items-center gap-2">
                      <a
                        href="tel:+962770795947"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold bg-slate-900 hover:bg-slate-950 text-white rounded-lg border border-slate-600 transition-colors"
                      >
                        <Phone className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                        <span>اتصال</span>
                      </a>
                      <a
                        href="https://wa.me/962770795947"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>واتساب</span>
                      </a>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-800/70 border border-slate-700 rounded-xl p-3.5 space-y-1">
                  <div className="text-xs text-slate-400">البريد الإلكتروني</div>
                  <a
                    href="mailto:moamenah1995@gmail.com"
                    dir="ltr"
                    className="inline-flex items-center gap-2 font-mono-num text-sm font-bold text-white hover:text-amber-300 underline underline-offset-4 break-all"
                  >
                    <Mail className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                    <span>moamenah1995@gmail.com</span>
                  </a>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-slate-400 leading-relaxed">
                متاح للاستشارات الهندسية، مراجعة عروض الشركات، وتنسيق الزيارات الميدانية في عمّان وجميع محافظات الأردن.
              </p>
              <Link
                to="/quotes-inbox"
                className="text-xs font-bold text-amber-300 hover:text-amber-200 underline underline-offset-4"
              >
                دخول صندوق طلبات العروض (للمهندسة)
              </Link>
            </div>
          </div>
        </div>

        {/* How the Platform Works (Accordion) */}
        <AccordionCard
          defaultOpen={false}
          icon={<Calculator className="w-4 h-4 text-amber-600" aria-hidden="true" />}
          title="كيف تعمل المنصة وخطوات الاستشارة الهندسية؟"
          subtitle="من اختيار المحافظة وحساب السعة وحتى مراجعة عروض الشركات أو الزيارة الميدانية"
          meta="3 خطوات"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-start gap-3">
              <MapPin className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <div className="font-mono-num text-xs font-bold text-amber-800">الخطوة 1</div>
                <p className="text-sm font-bold text-slate-900">
                  اختر محافظتك وأدخل بيانات استهلاكك.
                </p>
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-start gap-3">
              <Calculator className="w-5 h-5 text-slate-900 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <div className="font-mono-num text-xs font-bold text-amber-800">الخطوة 2</div>
                <p className="text-sm font-bold text-slate-900">
                  احصل على تقدير هندسي فوري للحجم والتكلفة.
                </p>
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-start gap-3">
              <PhoneCall className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <div className="font-mono-num text-xs font-bold text-emerald-800">الخطوة 3</div>
                <p className="text-sm font-bold text-slate-900">
                  تواصل مع المهندسة مؤمنة لاستشارة مخصصة أو زيارة ميدانية.
                </p>
              </div>
            </div>
          </div>
        </AccordionCard>

        {/* Formal Engineering Disclaimer */}
        <AccordionCard
          defaultOpen={false}
          icon={<ShieldCheck className="w-4 h-4 text-amber-700" aria-hidden="true" />}
          title="التنويه الهندسي وإخلاء المسؤولية والخصوصية"
          subtitle="نطاق الاعتمادية لبيانات الإشعاع (PVGIS 5.3)، سياسة الخصوصية، وشروط الاستخدام"
          meta="مرجعي"
          className="border-amber-200"
        >
          <div className="space-y-3">
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              جميع الأدوات والحاسبات في منصة «شمسنا الأردن» مقدمة مجاناً بالكامل 100%. التقديرات والحسابات المقدمة هي دراسات جدوى أولية تعتمد على بيانات الإشعاع الشمسي (PVGIS 5.3) والمعايير الهندسية القياسية، ولا تغني عن الزيارة الميدانية والدراسة التفصيلية من قبل مهندس مختص قبل التنفيذ.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs sm:text-sm">
              <Link
                to="/privacy"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="font-extrabold text-emerald-800 hover:text-slate-900 underline underline-offset-4"
              >
                سياسة الخصوصية وحماية البيانات
              </Link>
              <Link
                to="/terms"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="font-extrabold text-amber-800 hover:text-slate-900 underline underline-offset-4"
              >
                شروط الاستخدام وإخلاء المسؤولية الهندسي
              </Link>
            </div>
          </div>
        </AccordionCard>
      </div>
    </section>
  );
};

export default AboutContactPage;
