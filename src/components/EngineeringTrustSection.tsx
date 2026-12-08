import React from 'react';
import { Award, CheckCircle2, FileCheck, Scale, ShieldCheck } from 'lucide-react';

interface EngineeringTrustSectionProps {
  onOpenReportModal: () => void;
}

export const EngineeringTrustSection: React.FC<EngineeringTrustSectionProps> = ({
  onOpenReportModal,
}) => {
  return (
    <section id="engineering-trust" className="py-12 sm:py-16 bg-slate-50 border-t border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Lead Engineer Identity & Credentials */}
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-semibold text-amber-700 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>الإشراف الهندسي والمنهجية المعتمدة</span>
              </p>

              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 text-balance">
                منصة أردنية مستقلة بإشراف مهندس طاقة متجددة وكهربائية معتمد
              </h2>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                أُنشئت منصة «شمسنا الأردن» لمعالجة التفاوت الكبير في عروض الأسعار السوقية ومساعدة المواطن والمنشآت في الأردن على امتلاك تقديرات هندسية ومالية عالية الدقة قبل التوقيع مع أي شركة تركيب، مع التأكيد أن التصميم النهائي يخضع للكشف الميداني. جميع الحسابات مراجعة هندسياً لمطابقة تعليمات هيئة تنظيم قطاع الطاقة والمعادن (EMRC) وكودات شركات التوزيع الأردنية.
              </p>

              <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm text-slate-700">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>حسابات صافي الفوترة الفعلية وفق شرائح التعرفة الأردنية وسعر شراء الفائض</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>التحقق من حدود عداد 1 فاز (3.6–5 kWp) ومتطلبات تحويل 3 فاز</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>استقلالية تامة عن الشركات المُنفّذة وتحييد تضخيم الأرباح الوهمية</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>احتساب فاقد الحرارة والغبار وتدهور الألواح 0.5% سنوياً عبر 25 عاماً</span>
                </div>
              </div>
            </div>

            {/* Engineer Credential Card */}
            <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-start gap-4">
                <div
                  className="w-14 h-14 rounded-2xl bg-slate-900 text-amber-400 flex items-center justify-center font-display font-extrabold text-xl shrink-0"
                  aria-hidden="true"
                >
                  م.ع
                </div>
                <div className="space-y-1">
                  <div className="text-[11px] font-bold text-amber-700">
                    الإشراف الهندسي على المنصة
                  </div>
                  <div className="font-display font-extrabold text-base sm:text-lg text-slate-900">
                    م. مؤمنة أحمد العليمات
                  </div>
                  <div className="text-xs sm:text-sm text-slate-700 font-medium">
                    بكالوريوس هندسة صناعية · ماجستير هندسة طاقة متجددة
                  </div>
                  <div className="text-xs text-emerald-800 font-semibold flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5">
                    <span>هاتف / واتساب:</span>
                    <a
                      href="tel:+962770795947"
                      dir="ltr"
                      className="font-mono-num underline underline-offset-2 hover:text-slate-900"
                    >
                      +962 77 079 5947
                    </a>
                    <a
                      href="https://wa.me/962770795947"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-700 hover:text-emerald-900 underline underline-offset-2"
                    >
                      (واتساب)
                    </a>
                  </div>
                  <div className="text-xs text-slate-700 font-semibold flex flex-wrap items-center gap-x-2">
                    <span>البريد الإلكتروني:</span>
                    <a
                      href="mailto:moamenah1995@gmail.com"
                      dir="ltr"
                      className="font-mono-num text-amber-800 underline underline-offset-2 hover:text-slate-900 break-all"
                    >
                      moamenah1995@gmail.com
                    </a>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4 space-y-2.5 text-xs text-slate-600">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                    <span>مصدر بيانات الإشعاع والمرجعية</span>
                  </span>
                  <span className="font-mono-num font-bold text-slate-900">PVGIS 5.3 / Global Solar Atlas</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Scale className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                    <span>معامل الأداء (Performance Ratio — PR)</span>
                  </span>
                  <span className="font-mono-num font-bold text-slate-900">75%–80% (الافتراضي 79%)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <FileCheck className="w-3.5 h-3.5 text-slate-700" aria-hidden="true" />
                    <span>الاعتماد مع شركات التوزيع</span>
                  </span>
                  <span className="font-mono-num font-bold text-slate-900">JEPCO · IDECO · EDCO</span>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenReportModal}
                className="w-full py-2.5 px-4 text-xs sm:text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors cursor-pointer"
              >
                تحميل التقرير الهندسي والمالي المفصل (PDF) - مجاني بالكامل
              </button>
              <p className="text-[11px] text-emerald-800 text-center font-semibold">
                هذه الأداة الهندسية مقدمة مجاناً 100% لتعزيز الشفافية في قطاع الطاقة الشمسية الأردني. لا توجد رسوم خفية، ولا يتم بيع بياناتك.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
