import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  Mail,
  MessageCircle,
  Shield,
  X,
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

interface LeadQuoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: FullSolarFeasibilityResult;
  mountingType: MountingType;
  input?: CalculatorInput;
}

export const LeadQuoteModal: React.FC<LeadQuoteModalProps> = ({
  isOpen,
  onClose,
  result,
  mountingType,
  input,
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
  const [consent, setConsent] = useState(true);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submission, setSubmission] = useState<QuoteSubmissionResponse | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);

  useEffect(() => {
    setGovernorateId(result.governorate.id);
    setRoofType(mountingType === 'rooftop' ? 'سطح خرساني مستوٍ' : 'هيكل مرتفع / مظلة');
  }, [result.governorate.id, mountingType, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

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
          notes: '',
          sourcePage: 'calculator_modal',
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

  const handleResetAndClose = () => {
    setSubmission(null);
    setError('');
    setCopiedSummary(false);
    onClose();
  };

  const handleCopySummary = async () => {
    if (!submission) return;
    try {
      await navigator.clipboard.writeText(submission.formattedWhatsappText);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      // Ignore clipboard error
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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lead-modal-title"
      onClick={handleResetAndClose}
    >
      <div
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto bg-white border border-slate-200 rounded-2xl shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h3 id="lead-modal-title" className="font-display text-lg font-extrabold text-slate-900">
              طلب 3 عروض أسعار مجانية من شركات معتمدة
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              تصل مواصفات نظامك للإشراف الهندسي لتسعير 3 شركات مرخصة في {selectedGov.nameAr}
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label="إغلاق النافذة"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submission ? (
          <div className="p-6 space-y-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-7 h-7 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-display text-lg font-bold text-slate-900">
                  تم استلام وحفظ طلبك بنجاح
                </h4>
                <p className="text-sm text-slate-600 mt-1">
                  تم تسجيل كامل مواصفات النظام في سجل الطلبات الهندسي ({submission.referenceCode}) لتجهيز 3 عروض أسعار من شركات معتمدة في {selectedGov.nameAr}.
                </p>
              </div>
            </div>

            <div className="bg-emerald-50/75 border border-emerald-200 rounded-xl p-3.5 space-y-2.5">
              <div className="space-y-0.5">
                <div className="text-xs font-bold text-emerald-950">
                  أرسل نسخة فورية لملف الطلب إلى واتساب أو بريد المهندسة:
                </div>
                <div className="text-[11px] text-emerald-900 font-mono-num" dir="ltr">
                  +{OWNER_CONTACT_DEFAULTS.whatsappDigits} · {OWNER_CONTACT_DEFAULTS.email}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={whatsappDirectHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>إرسال عبر واتساب</span>
                </a>
                <a
                  href={mailtoDirectHref}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-900 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl transition-colors"
                >
                  <Mail className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                  <span>إرسال بالبريد</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  {copiedSummary ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{copiedSummary ? 'تم النسخ' : 'نسخ'}</span>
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

            <button
              type="button"
              onClick={handleResetAndClose}
              className="w-full py-3 text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            >
              العودة إلى النتائج
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {/* Auto-filled System Summary Bar */}
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 flex items-center justify-between text-xs sm:text-sm">
              <span className="text-slate-700 font-medium">النظام المحسوب:</span>
              <span className="font-mono-num font-bold text-slate-900">
                {formatNumber(result.systemSizeKwp, 1)} kWp · {result.panelCount} لوح ·{' '}
                {result.requiredAreaM2} م²
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="lead-name" className="block text-xs font-bold text-slate-800 mb-1.5">
                  الاسم الكامل
                </label>
                <input
                  id="lead-name"
                  type="text"
                  required
                  placeholder="مثال: أحمد الزعبي"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                />
              </div>

              <div>
                <label htmlFor="lead-phone" className="block text-xs font-bold text-slate-800 mb-1.5">
                  رقم الهاتف / واتساب
                </label>
                <input
                  id="lead-phone"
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
                <label htmlFor="lead-email" className="block text-xs font-bold text-slate-800 mb-1.5">
                  البريد الإلكتروني (اختياري)
                </label>
                <input
                  id="lead-email"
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
                  استلام العروض عبر
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'whatsapp', label: 'واتساب' },
                      { id: 'email', label: 'إيميل' },
                      { id: 'phone', label: 'هاتف' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPreferredChannel(opt.id)}
                      className={`py-2.5 px-1.5 text-[11px] font-bold rounded-xl border transition-colors cursor-pointer ${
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
                <label htmlFor="lead-gov" className="block text-xs font-bold text-slate-800 mb-1.5">
                  المحافظة
                </label>
                <select
                  id="lead-gov"
                  value={governorateId}
                  onChange={(e) => setGovernorateId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                >
                  {JORDAN_GOVERNORATES.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.nameAr}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="lead-roof" className="block text-xs font-bold text-slate-800 mb-1.5">
                  طبيعة السطح
                </label>
                <select
                  id="lead-roof"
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

            <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 rounded accent-amber-500"
              />
              <span>
                أوافق على إرسال مواصفات طلبي للإشراف الهندسي لتجهيز 3 عروض أسعار فنية مجانية من شركات معتمدة دون التزام مالي.
              </span>
            </label>

            {error && (
              <p role="alert" className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 py-3 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-500 disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>جاري إرسال الطلب...</span>
                </>
              ) : (
                <span>إرسال الطلب واستلام عروض 3 شركات</span>
              )}
            </button>

            <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
              <Shield className="w-3.5 h-3.5" aria-hidden="true" />
              <span>بياناتك تُستخدم حصراً لتجهيز عروض الأسعار ولا تُنشر علناً</span>
            </p>
          </form>
        )}
      </div>
    </div>
  );
};
