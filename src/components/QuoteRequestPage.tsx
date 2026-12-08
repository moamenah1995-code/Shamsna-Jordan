import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Send, Shield } from 'lucide-react';
import { JORDAN_GOVERNORATES, MountingType } from '../data/jordanSolarData';
import { FullSolarFeasibilityResult, formatJod, formatNumber } from '../utils/calculatorEngine';

interface QuoteRequestPageProps {
  result: FullSolarFeasibilityResult;
  mountingType: MountingType;
  onBackToSections: () => void;
  onBackHome: () => void;
  onOpenCalculator: () => void;
}

export const QuoteRequestPage: React.FC<QuoteRequestPageProps> = ({
  result,
  mountingType,
  onBackToSections,
  onBackHome,
  onOpenCalculator,
}) => {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [governorateId, setGovernorateId] = useState(result.governorate.id);
  const [roofType, setRoofType] = useState<string>(
    mountingType === 'rooftop' ? 'سطح خرساني مستوٍ' : 'هيكل مرتفع / مظلة'
  );
  const [notes, setNotes] = useState('');
  const [consent, setConsent] = useState(true);
  const [error, setError] = useState('');
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  useEffect(() => {
    setGovernorateId(result.governorate.id);
    setRoofType(mountingType === 'rooftop' ? 'سطح خرساني مستوٍ' : 'هيكل مرتفع / مظلة');
  }, [result.governorate.id, mountingType]);

  const selectedGov =
    JORDAN_GOVERNORATES.find((g) => g.id === governorateId) ?? result.governorate;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (fullName.trim().length < 3) {
      setError('يرجى إدخال الاسم الكامل بشكل صحيح.');
      return;
    }

    const cleanedPhone = phone.replace(/[\s-]/g, '');
    const jordanPhoneRegex = /^(07[789]\d{7}|(\+?962)7[789]\d{7})$/;
    if (!jordanPhoneRegex.test(cleanedPhone)) {
      setError('يرجى إدخال رقم هاتف أردني صحيح (مثل 0791234567 أو 078/077).');
      return;
    }

    if (!consent) {
      setError('يرجى الموافقة على مشاركة تفاصيل الطلب مع الشركات المعتمدة.');
      return;
    }

    const refCode = `JO-${Math.floor(100000 + Math.random() * 900000)}`;
    setSubmittedRef(refCode);
  };

  return (
    <section dir="rtl" className="py-10 sm:py-14 bg-slate-50 min-h-[75vh]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Breadcrumb */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 pb-4 border-b border-slate-200">
          <button
            type="button"
            onClick={onBackToSections}
            className="inline-flex items-center gap-1.5 font-bold text-slate-900 hover:text-amber-700 transition-colors cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span>العودة إلى أقسام الموقع</span>
          </button>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <button
            type="button"
            onClick={onBackHome}
            className="hover:text-slate-900 transition-colors cursor-pointer"
          >
            الصفحة الرئيسية
          </button>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="font-semibold text-amber-700">طلب عروض أسعار</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-6 py-5 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs text-amber-300 font-semibold mb-1">
                شركات مرخصة من هيئة تنظيم قطاع الطاقة والمعادن في {selectedGov.nameAr}
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold">
                طلب 3 عروض أسعار مجانية من شركات معتمدة
              </h1>
            </div>
            <button
              type="button"
              onClick={onOpenCalculator}
              className="px-4 py-2 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              تعديل مواصفات الحاسبة
            </button>
          </div>

          {submittedRef ? (
            <div className="p-6 sm:p-8 space-y-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-7 h-7 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    تم استلام طلبك بنجاح
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    سيتم تحويل مواصفات نظامك إلى 3 شركات تركيب معتمدة في محافظة{' '}
                    {selectedGov.nameAr} للتواصل معك عبر الهاتف أو واتساب خلال 24 ساعة عمل.
                  </p>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">رقم المرجع:</span>
                  <span className="font-mono-num font-bold text-slate-900">{submittedRef}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">الاسم:</span>
                  <span className="font-semibold text-slate-900">{fullName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">المحافظة / الشركة:</span>
                  <span className="font-semibold text-slate-900">
                    {selectedGov.nameAr} ({selectedGov.utilityId})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">القدرة المقترحة:</span>
                  <span className="font-mono-num font-bold text-amber-700">
                    {formatNumber(result.systemSizeKwp, 1)} kWp ({result.panelCount} لوح)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">النطاق السعري الاسترشادي:</span>
                  <span className="font-mono-num font-semibold text-slate-900">
                    {formatJod(result.estimatedCostMinJod)} – {formatJod(result.estimatedCostMaxJod)} د.أ
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setSubmittedRef(null)}
                  className="px-5 py-3 text-sm font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  إرسال طلب جديد
                </button>
                <button
                  type="button"
                  onClick={onBackToSections}
                  className="px-5 py-3 text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                >
                  العودة إلى أقسام الموقع
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-5">
              {/* Auto-filled System Summary Bar */}
              <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                <span className="text-slate-700 font-semibold">ملخص النظام المحسوب حالياً:</span>
                <span className="font-mono-num font-bold text-slate-900">
                  {formatNumber(result.systemSizeKwp, 1)} kWp · {result.panelCount} لوح ·{' '}
                  {result.requiredAreaM2} م² · {formatJod(result.estimatedCostMinJod)}–
                  {formatJod(result.estimatedCostMaxJod)} د.أ
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="quote-name" className="block text-xs font-bold text-slate-800 mb-1.5">
                    الاسم الكامل
                  </label>
                  <input
                    id="quote-name"
                    type="text"
                    required
                    placeholder="مثال: أحمد الزعبي"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label htmlFor="quote-phone" className="block text-xs font-bold text-slate-800 mb-1.5">
                    رقم الهاتف / واتساب
                  </label>
                  <input
                    id="quote-phone"
                    type="tel"
                    dir="ltr"
                    required
                    placeholder="079XXXXXXX"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm text-right font-mono-num bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="quote-gov" className="block text-xs font-bold text-slate-800 mb-1.5">
                    المحافظة
                  </label>
                  <select
                    id="quote-gov"
                    value={governorateId}
                    onChange={(e) => setGovernorateId(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  >
                    {JORDAN_GOVERNORATES.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.nameAr} ({g.utilityId})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="quote-roof" className="block text-xs font-bold text-slate-800 mb-1.5">
                    طبيعة السطح
                  </label>
                  <select
                    id="quote-roof"
                    value={roofType}
                    onChange={(e) => setRoofType(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  >
                    <option value="سطح خرساني مستوٍ">سطح خرساني مستوٍ</option>
                    <option value="هيكل مرتفع / مظلة">هيكل مرتفع / مظلة</option>
                    <option value="قرميد مائل">قرميد مائل</option>
                    <option value="هنجر / سطح معدني">هنجر / سطح معدني</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="quote-notes" className="block text-xs font-bold text-slate-800 mb-1.5">
                  ملاحظات إضافية (اختياري)
                </label>
                <textarea
                  id="quote-notes"
                  rows={3}
                  placeholder="مثال: نوع السطح، وجود خزانات مياه أو تظليل، أو الرغبة بنظام هجين مع بطاريات..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 rounded accent-amber-500"
                />
                <span>
                  أوافق على تواصل 3 شركات طاقة شمسية معتمدة معي لتقديم عروض أسعار فنية مجانية دون أي التزام مالي.
                </span>
              </label>

              {error && (
                <p
                  role="alert"
                  className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>إرسال الطلب واستلام عروض الأسعار</span>
              </button>

              <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
                <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                <span>بياناتك تُستخدم حصراً لتجهيز عروض الأسعار ولا تُنشر علناً</span>
              </p>
            </form>
          )}
        </div>

        {/* Direct Engineering Supervision Contact & Disclaimer */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-bold text-amber-700 mb-0.5">التواصل المباشر مع الإشراف الهندسي</div>
              <div className="font-display text-sm font-extrabold text-slate-900">
                م. مؤمنة أحمد العليمات
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <a
                href="tel:+962770795947"
                dir="ltr"
                className="font-mono-num font-bold text-slate-900 hover:text-amber-700 underline underline-offset-2"
              >
                +962 77 079 5947
              </a>
              <a
                href="https://wa.me/962770795947"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-emerald-700 hover:text-emerald-900 underline underline-offset-2"
              >
                واتساب مباشر
              </a>
              <a
                href="mailto:moamenah1995@gmail.com"
                dir="ltr"
                className="font-mono-num font-semibold text-amber-800 hover:text-slate-900 underline underline-offset-2"
              >
                moamenah1995@gmail.com
              </a>
            </div>
          </div>
          <p className="text-slate-600 leading-relaxed pt-2 border-t border-slate-100">
            <strong className="text-slate-900">تنويه:</strong>{' '}
            التقديرات والحسابات المقدمة عبر هذه المنصة هي دراسات جدوى أولية تعتمد على بيانات الإشعاع الشمسي (PVGIS) والمعايير الهندسية القياسية. وهي لا تغني عن الزيارة الميدانية والدراسة التفصيلية من قبل مهندس مختص قبل عملية التنفيذ.
          </p>
        </div>
      </div>
    </section>
  );
};

export default QuoteRequestPage;
