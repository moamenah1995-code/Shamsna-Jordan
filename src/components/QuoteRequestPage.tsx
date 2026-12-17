import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Inbox,
  Loader2,
  Mail,
  MessageCircle,
  Send,
  Shield,
} from 'lucide-react';
import { JORDAN_GOVERNORATES, MountingType } from '../data/jordanSolarData';
import type {
  QuotePreferredChannel,
  QuoteSubmissionResponse,
} from '../types/quotes';
import {
  CalculatorInput,
  FullSolarFeasibilityResult,
  formatJod,
  formatNumber,
} from '../utils/calculatorEngine';
import {
  OWNER_CONTACT_DEFAULTS,
  buildQuoteSpecsSnapshot,
} from '../utils/quoteMessages';

interface QuoteRequestPageProps {
  result: FullSolarFeasibilityResult;
  mountingType: MountingType;
  input?: CalculatorInput;
  onBackToSections: () => void;
  onBackHome: () => void;
  onOpenCalculator: () => void;
}

export const QuoteRequestPage: React.FC<QuoteRequestPageProps> = ({
  result,
  mountingType,
  input,
  onBackToSections,
  onBackHome,
  onOpenCalculator,
}) => {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [preferredChannel, setPreferredChannel] =
    useState<QuotePreferredChannel>('whatsapp');
  const [governorateId, setGovernorateId] = useState(result.governorate.id);
  const [roofType, setRoofType] = useState<string>(
    mountingType === 'rooftop' ? 'سطح خرساني مستوٍ' : 'هيكل مرتفع / مظلة'
  );
  const [notes, setNotes] = useState('');
  const [consent, setConsent] = useState(true);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submission, setSubmission] = useState<QuoteSubmissionResponse | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);

  useEffect(() => {
    setGovernorateId(result.governorate.id);
    setRoofType(mountingType === 'rooftop' ? 'سطح خرساني مستوٍ' : 'هيكل مرتفع / مظلة');
  }, [result.governorate.id, mountingType]);

  const selectedGov =
    JORDAN_GOVERNORATES.find((g) => g.id === governorateId) ?? result.governorate;

  const handleSubmit = async (e: React.FormEvent) => {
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

    const trimmedEmail = customerEmail.trim();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      setError('يرجى التأكد من صيغة البريد الإلكتروني أو تركه فارغاً.');
      return;
    }

    if (!consent) {
      setError('يرجى الموافقة على مشاركة تفاصيل الطلب مع الإشراف الهندسي والشركات المعتمدة.');
      return;
    }

    setIsSubmitting(true);
    try {
      const specs = buildQuoteSpecsSnapshot(result, mountingType, input);
      const response = await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          phone: cleanedPhone,
          customerEmail: trimmedEmail || null,
          preferredChannel,
          governorateId: selectedGov.id,
          governorateNameAr: selectedGov.nameAr,
          utilityId: selectedGov.utilityId,
          municipalityAr: input?.municipalityAr ?? null,
          roofType,
          notes: notes.trim(),
          sourcePage: 'quote_page',
          specs,
        }),
      });

      const data = (await response.json()) as Partial<QuoteSubmissionResponse> & {
        error?: string;
      };
      if (!response.ok || !data.ok || !data.referenceCode) {
        setError(data.error || 'تعذر حفظ الطلب حالياً. يرجى المحاولة مجدداً.');
        return;
      }

      setSubmission(data as QuoteSubmissionResponse);
    } catch {
      setError('تعذر الاتصال بالخادم لإرسال الطلب. يرجى التحقق من الاتصال والمحاولة مجدداً.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopySummary = async () => {
    if (!submission) return;
    try {
      await navigator.clipboard.writeText(submission.formattedWhatsappText);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  const whatsappDirectHref = submission
    ? `https://wa.me/${OWNER_CONTACT_DEFAULTS.whatsappDigits}?text=${encodeURIComponent(
        submission.formattedWhatsappText
      )}`
    : `https://wa.me/${OWNER_CONTACT_DEFAULTS.whatsappDigits}`;

  const mailtoDirectHref = submission
    ? `mailto:${OWNER_CONTACT_DEFAULTS.email}?subject=${encodeURIComponent(
        submission.formattedEmailSubject
      )}&body=${encodeURIComponent(submission.formattedEmailBody)}`
    : `mailto:${OWNER_CONTACT_DEFAULTS.email}`;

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
                بإشراف هندسي مباشر · تسعير من 3 شركات مرخصة في {selectedGov.nameAr}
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

          {submission ? (
            <div className="p-6 sm:p-8 space-y-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-7 h-7 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    تم حفظ طلبك وإدراجه في سجل الإشراف الهندسي بنجاح
                  </h2>
                  <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                    وصلت مواصفات نظامك بالكامل إلى صندوق طلبات{' '}
                    <strong className="text-slate-900">
                      {OWNER_CONTACT_DEFAULTS.engineerNameAr}
                    </strong>{' '}
                    لتجهيز ومقارنة 3 عروض أسعار من شركات معتمدة في محافظة {selectedGov.nameAr} وإرسالها إليك.
                  </p>
                </div>
              </div>

              {/* Delivery Status Summary */}
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>محفوظ في صندوق الطلبات ({submission.referenceCode})</span>
                </span>
                {submission.delivery.autoEmailSent && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">
                    <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>تم إرسال نسخة تلقائية إلى البريد الإلكتروني</span>
                  </span>
                )}
                {submission.delivery.autoWhatsappSent && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">
                    <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>تم إشعار واتساب الإدارة تلقائياً</span>
                  </span>
                )}
              </div>

              {/* Instant Direct Dispatch Actions to Engineer WhatsApp & Email */}
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="space-y-1">
                  <div className="text-xs sm:text-sm font-bold text-emerald-950">
                    لتسريع استلام العروض الثلاثة فوراً، أرسل نسخة المواصفات الجاهزة مباشرة إلى:
                  </div>
                  <div className="text-[11px] text-emerald-900 font-mono-num" dir="ltr">
                    WhatsApp: +{OWNER_CONTACT_DEFAULTS.whatsappDigits} · Email: {OWNER_CONTACT_DEFAULTS.email}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <a
                    href={whatsappDirectHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>إرسال مباشر إلى واتساب المهندسة</span>
                  </a>
                  <a
                    href={mailtoDirectHref}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-900 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl transition-colors"
                  >
                    <Mail className="w-4 h-4 shrink-0 text-amber-700" aria-hidden="true" />
                    <span>إرسال بالبريد الإلكتروني</span>
                  </a>
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors cursor-pointer"
                  >
                    {copiedSummary ? (
                      <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                    ) : (
                      <Copy className="w-4 h-4" aria-hidden="true" />
                    )}
                    <span>{copiedSummary ? 'تم نسخ تفاصيل الطلب' : 'نسخ نص الطلب'}</span>
                  </button>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-sm space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">رقم المرجع:</span>
                  <span className="font-mono-num font-bold text-slate-900">
                    {submission.referenceCode}
                  </span>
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
                  onClick={() => setSubmission(null)}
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
              <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 space-y-1.5 text-xs sm:text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-slate-700 font-semibold">
                    المواصفات الهندسية المرفقة تلقائياً مع الطلب:
                  </span>
                  <span className="font-mono-num font-bold text-slate-900">
                    {formatNumber(result.systemSizeKwp, 1)} kWp · {result.panelCount} لوح ·{' '}
                    {result.requiredAreaM2} م² · {formatJod(result.estimatedCostMinJod)}–
                    {formatJod(result.estimatedCostMaxJod)} د.أ
                  </span>
                </div>
                {input?.siteLocation && (
                  <div className="text-xs text-slate-600">
                    الموقع المحدد على الخريطة: <strong className="text-slate-800">{input.siteLocation.addressAr}</strong>
                    {input.availableRoofAreaM2 ? ` · المساحة المقاسة: ${input.availableRoofAreaM2} م²` : ''}
                  </div>
                )}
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
                  <label htmlFor="quote-email" className="block text-xs font-bold text-slate-800 mb-1.5">
                    البريد الإلكتروني (اختياري لاستلام العروض)
                  </label>
                  <input
                    id="quote-email"
                    type="email"
                    dir="ltr"
                    placeholder="name@example.com"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm text-right font-mono-num bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                  />
                </div>

                <div>
                  <span className="block text-xs font-bold text-slate-800 mb-1.5">
                    طريقة استلام العروض الثلاثة المفضلة
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'whatsapp', label: 'واتساب' },
                        { id: 'email', label: 'بريد إلكتروني' },
                        { id: 'phone', label: 'اتصال' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPreferredChannel(opt.id)}
                        className={`py-2.5 px-2 text-xs font-bold rounded-xl border transition-colors cursor-pointer ${
                          preferredChannel === opt.id
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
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
                  أوافق على إرسال مواصفات طلبي إلى الإشراف الهندسي ({OWNER_CONTACT_DEFAULTS.engineerNameAr}) لتجهيز 3 عروض أسعار فنية من شركات معتمدة دون أي التزام مالي.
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
                disabled={isSubmitting}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>جاري حفظ الطلب وإرسال المواصفات...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>إرسال الطلب واستلام عروض 3 شركات</span>
                  </>
                )}
              </button>

              <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
                <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                <span>بياناتك محفوظة بسرية لتجهيز العروض الثلاثة ولا تُنشر علناً</span>
              </p>
            </form>
          )}
        </div>

        {/* Direct Engineering Supervision Contact & Engineer Inbox Link */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-bold text-amber-700 mb-0.5">التواصل المباشر مع الإشراف الهندسي</div>
              <div className="font-display text-sm font-extrabold text-slate-900">
                {OWNER_CONTACT_DEFAULTS.engineerNameAr}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              <a
                href={`tel:+${OWNER_CONTACT_DEFAULTS.whatsappDigits}`}
                dir="ltr"
                className="font-mono-num font-bold text-slate-900 hover:text-amber-700 underline underline-offset-2"
              >
                {OWNER_CONTACT_DEFAULTS.whatsappDisplay}
              </a>
              <a
                href={`https://wa.me/${OWNER_CONTACT_DEFAULTS.whatsappDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-emerald-700 hover:text-emerald-900 underline underline-offset-2"
              >
                واتساب مباشر
              </a>
              <a
                href={`mailto:${OWNER_CONTACT_DEFAULTS.email}`}
                dir="ltr"
                className="font-mono-num font-semibold text-amber-800 hover:text-slate-900 underline underline-offset-2"
              >
                {OWNER_CONTACT_DEFAULTS.email}
              </a>
              <Link
                to="/quotes-inbox"
                className="inline-flex items-center gap-1 font-bold text-slate-700 hover:text-slate-950 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg transition-colors"
              >
                <Inbox className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                <span>صندوق طلبات العروض (للمهندسة)</span>
              </Link>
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
