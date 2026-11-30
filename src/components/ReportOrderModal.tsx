import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Eye,
  FileText,
  ImagePlus,
  KeyRound,
  LockOpen,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import { FullSolarFeasibilityResult, formatNumber } from '../utils/calculatorEngine';
import type { ReportPersonalization } from './DetailedSolarReport';
import {
  isSupabaseConfigured,
  verifyAndConsumeSupabaseCode,
} from '../supabaseClient';

interface ReportOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: FullSolarFeasibilityResult;
  onOpenReportViewer: (personalization: ReportPersonalization) => void;
}

type OrderModalTab = 'cliq' | 'code';

const CLIQ_ALIAS = 'SHAMSNA.JO';
const REPORT_FEE_JOD = 15;

export const ReportOrderModal: React.FC<ReportOrderModalProps> = ({
  isOpen,
  onClose,
  result,
  onOpenReportViewer,
}) => {
  const [activeTab, setActiveTab] = useState<OrderModalTab>('cliq');
  const [customerName, setCustomerName] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [phone, setPhone] = useState('');

  // CliQ states
  const [cliqSenderName, setCliqSenderName] = useState('');
  const [cliqReference, setCliqReference] = useState('');
  const [receiptFileName, setReceiptFileName] = useState('');
  const [receiptMimeType, setReceiptMimeType] = useState('');
  const [receiptBase64, setReceiptBase64] = useState('');
  const [copiedAlias, setCopiedAlias] = useState(false);

  // Code verification states
  const [accessCode, setAccessCode] = useState('');

  // Async submission states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [issuedOrder, setIssuedOrder] = useState<{
    orderId: string;
    referenceCode: string;
    accessCode: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const generateRefCode = () => `RPT-JO-${Math.floor(100000 + Math.random() * 900000)}`;

  const validateOptionalPhone = () => {
    if (!phone.trim()) return true;
    const cleaned = phone.replace(/[\s-]/g, '');
    return /^(07[789]\d{7}|(\+?962)7[789]\d{7})$/.test(cleaned);
  };

  const handleCopyAlias = async () => {
    try {
      await navigator.clipboard.writeText(CLIQ_ALIAS);
      setCopiedAlias(true);
      setTimeout(() => setCopiedAlias(false), 2000);
    } catch {
      // Clipboard fallback ignored safely
    }
  };

  const handleReceiptUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError('');
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setError('يرجى رفع صورة إيصال بصيغة JPG أو PNG أو WebP فقط.');
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      setError('حجم صورة الإيصال يتجاوز 4 ميجابايت. يرجى اختيار صورة أصغر.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const resultUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!resultUrl) {
        setError('تعذر قراءة ملف الإيصال.');
        return;
      }
      setReceiptFileName(file.name);
      setReceiptMimeType(file.type);
      setReceiptBase64(resultUrl);
    };
    reader.onerror = () => {
      setError('حدث خطأ أثناء قراءة صورة الإيصال.');
    };
    reader.readAsDataURL(file);
  };

  const clearReceipt = () => {
    setReceiptFileName('');
    setReceiptMimeType('');
    setReceiptBase64('');
  };

  const handleCliqSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!validateOptionalPhone()) {
      setError('يرجى إدخال رقم هاتف أردني صحيح أو تركه فارغاً.');
      return;
    }
    if (cliqSenderName.trim().length < 2) {
      setError('يرجى إدخال اسم المرسِل كما يظهر في تطبيق البنك أو CliQ.');
      return;
    }
    if (!receiptBase64 || !receiptMimeType) {
      setError('يرجى إرفاق صورة إيصال التحويل عبر CliQ.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/orders/cliq', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          neighborhood: neighborhood.trim(),
          phone: phone.trim(),
          cliqSenderName: cliqSenderName.trim(),
          cliqRefNumber: cliqReference.trim(),
          receiptMimeType,
          receiptBase64,
          systemSizeKwp: result.systemSizeKwp,
          governorateNameAr: result.governorate.nameAr,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        verified?: boolean;
        orderId?: string;
        referenceCode?: string;
        accessCode?: string;
        error?: string;
      };

      if (!res.ok || (!data.ok && !data.verified) || !data.referenceCode || !data.accessCode) {
        setError(data.error || 'تعذر التحقق من إيصال CliQ حالياً.');
        return;
      }

      setIssuedOrder({
        orderId: data.orderId || '',
        referenceCode: data.referenceCode,
        accessCode: data.accessCode,
      });
    } catch {
      setError('تعذر الاتصال بالخادم لتأكيد إيصال CliQ.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUnlockWithCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!validateOptionalPhone()) {
      setError('يرجى إدخال رقم هاتف أردني صحيح أو تركه فارغاً.');
      return;
    }

    const trimmedCode = accessCode.trim();
    if (trimmedCode.length < 4) {
      setError('يرجى إدخال رمز تفعيل صالح (4 أحرف على الأقل، مثال: SHAMS25).');
      return;
    }

    setIsSubmitting(true);
    try {
      if (isSupabaseConfigured) {
        const rpcRes = await verifyAndConsumeSupabaseCode(trimmedCode);
        if (!rpcRes.ok) {
          setError(
            rpcRes.error ||
              'رمز التفعيل غير صالح أو تم استخدامه مسبقاً.'
          );
          return;
        }

        onOpenReportViewer({
          customerName: customerName.trim(),
          neighborhood: neighborhood.trim(),
          phone: phone.trim(),
          accessMode: 'code',
          referenceCode: generateRefCode(),
          accessCode: trimmedCode.toUpperCase(),
        });
        return;
      }

      const res = await fetch('/api/orders/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: trimmedCode }),
      });

      const data = (await res.json()) as {
        valid?: boolean;
        referenceCode?: string;
        error?: string;
      };

      if (!res.ok || !data.valid) {
        setError(data.error || 'رمز التفعيل غير صالح. يمكنك تجربة الرمز SHAMS25 أو الدفع عبر CliQ.');
        return;
      }

      onOpenReportViewer({
        customerName: customerName.trim(),
        neighborhood: neighborhood.trim(),
        phone: phone.trim(),
        accessMode: 'code',
        referenceCode: data.referenceCode || generateRefCode(),
        accessCode: trimmedCode.toUpperCase(),
      });
    } catch {
      setError('تعذر التحقق من الرمز حالياً.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenDemoDirect = () => {
    setError('');
    if (!validateOptionalPhone()) {
      setError('يرجى إدخال رقم هاتف أردني صحيح أو تركه فارغاً.');
      return;
    }

    onOpenReportViewer({
      customerName: customerName.trim(),
      neighborhood: neighborhood.trim(),
      phone: phone.trim(),
      accessMode: 'demo',
      referenceCode: generateRefCode(),
    });
  };

  const handleOpenIssuedCliqReport = () => {
    if (!issuedOrder) return;
    onOpenReportViewer({
      customerName: customerName.trim() || cliqSenderName.trim(),
      neighborhood: neighborhood.trim(),
      phone: phone.trim(),
      accessMode: 'cliq',
      referenceCode: issuedOrder.referenceCode,
      accessCode: issuedOrder.accessCode,
      orderId: issuedOrder.orderId,
    });
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h3 id="report-modal-title" className="font-display text-lg font-extrabold text-slate-900">
              إصدار التقرير الهندسي والمالي المفصل (PDF)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              تقرير 7 صفحات A4 لنظام {formatNumber(result.systemSizeKwp, 1)} kWp في {result.governorate.nameAr}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {issuedOrder ? (
          <div className="p-6 space-y-5 text-center">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" aria-hidden="true" />
            </div>
            <div>
              <h4 className="font-display text-lg font-extrabold text-slate-900">
                تم توثيق إيصال CliQ وتفعيل التقرير بنجاح
              </h4>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                احتفظ برمز التفعيل الخاص بك للوصول المستقبلي إلى دراستك في أي وقت.
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 grid grid-cols-2 gap-3 text-right text-xs">
              <div>
                <div className="text-slate-500">رقم المرجع</div>
                <div className="font-mono-num font-bold text-slate-900 mt-0.5">
                  {issuedOrder.referenceCode}
                </div>
              </div>
              <div>
                <div className="text-slate-500">رمز التفعيل الدائم</div>
                <div className="font-mono-num font-extrabold text-emerald-700 mt-0.5">
                  {issuedOrder.accessCode}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenIssuedCliqReport}
              className="w-full py-3 px-4 inline-flex items-center justify-center gap-2 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4" aria-hidden="true" />
              <span>فتح التقرير وتنزيله بصيغة PDF الآن</span>
            </button>
          </div>
        ) : (
          <div className="p-5 sm:p-6 space-y-4">
            {/* Mode Switcher */}
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('cliq');
                  setError('');
                }}
                className={`py-2 px-3 text-xs sm:text-sm font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  activeTab === 'cliq'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Smartphone className="w-4 h-4 text-amber-600" aria-hidden="true" />
                <span>الدفع عبر CliQ ({REPORT_FEE_JOD} د.أ)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('code');
                  setError('');
                }}
                className={`py-2 px-3 text-xs sm:text-sm font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  activeTab === 'code'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <KeyRound className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                <span>رمز تفعيل / عينة تجريبية</span>
              </button>
            </div>

            {/* Optional Personalization Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label htmlFor="rep-customer-name" className="block text-xs font-medium text-slate-700 mb-1">
                  اسم العميل (اختياري)
                </label>
                <input
                  id="rep-customer-name"
                  type="text"
                  placeholder="مثال: م. طارق حداد"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                />
              </div>

              <div>
                <label htmlFor="rep-neighborhood" className="block text-xs font-medium text-slate-700 mb-1">
                  المنطقة / الحي
                </label>
                <input
                  id="rep-neighborhood"
                  type="text"
                  placeholder={`دابوق، ${result.governorate.nameAr}`}
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                />
              </div>

              <div>
                <label htmlFor="rep-phone" className="block text-xs font-medium text-slate-700 mb-1">
                  واتساب (اختياري)
                </label>
                <input
                  id="rep-phone"
                  type="tel"
                  dir="ltr"
                  placeholder="079XXXXXXX"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm text-right font-mono-num bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                />
              </div>
            </div>

            {activeTab === 'cliq' ? (
              <form onSubmit={handleCliqSubmit} className="space-y-3.5">
                {/* CliQ Transfer Details Box */}
                <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-900">
                      1. حوّل مبلغ التقرير الهندسي ({REPORT_FEE_JOD} د.أ) عبر CliQ إلى:
                    </span>
                    <span className="font-mono-num font-bold text-amber-800">
                      {REPORT_FEE_JOD}.00 JOD
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 bg-white border border-amber-200 rounded-lg px-3 py-2">
                    <div className="text-xs">
                      <span className="text-slate-500 ml-1.5">الاسم المستعار (Alias):</span>
                      <strong dir="ltr" className="font-mono-num text-sm text-slate-900">
                        {CLIQ_ALIAS}
                      </strong>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyAlias}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{copiedAlias ? 'تم النسخ' : 'نسخ'}</span>
                    </button>
                  </div>
                </div>

                {/* Sender Name & Reference */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cliq-sender" className="block text-xs font-bold text-slate-800 mb-1">
                      2. اسم المرسِل في تطبيق CliQ *
                    </label>
                    <input
                      id="cliq-sender"
                      type="text"
                      required
                      placeholder="الاسم الرباعي أو الحساب المحوّل منه"
                      value={cliqSenderName}
                      onChange={(e) => setCliqSenderName(e.target.value)}
                      className="w-full px-3 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="cliq-ref" className="block text-xs font-medium text-slate-700 mb-1">
                      رقم الحوالة المرجعي (اختياري)
                    </label>
                    <input
                      id="cliq-ref"
                      type="text"
                      dir="ltr"
                      placeholder="مثال: 948201"
                      value={cliqReference}
                      onChange={(e) => setCliqReference(e.target.value)}
                      className="w-full px-3 py-2 text-xs sm:text-sm text-right font-mono-num bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                    />
                  </div>
                </div>

                {/* Receipt Upload */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5">
                    3. إرفاق صورة إيصال التحويل (PNG / JPG / WebP) *
                  </label>
                  {!receiptBase64 ? (
                    <label className="flex flex-col items-center justify-center gap-1.5 border-2 border-dashed border-slate-300 hover:border-amber-400 rounded-xl p-4 bg-slate-50/70 hover:bg-amber-50/30 transition-colors cursor-pointer text-center">
                      <ImagePlus className="w-5 h-5 text-amber-600" aria-hidden="true" />
                      <span className="text-xs font-semibold text-slate-700">
                        اضغط لاختيار لقطة شاشة إيصال CliQ من جهازك
                      </span>
                      <span className="text-[11px] text-slate-400">الحد الأقصى 4 ميجابايت</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handleReceiptUpload}
                        className="sr-only"
                      />
                    </label>
                  ) : (
                    <div className="flex items-center justify-between gap-3 border border-emerald-200 bg-emerald-50/50 rounded-xl p-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={receiptBase64}
                          alt="معاينة إيصال تحويل CliQ"
                          width={44}
                          height={44}
                          loading="lazy"
                          decoding="async"
                          className="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">
                            {receiptFileName}
                          </div>
                          <div className="text-[11px] text-emerald-700">
                            جاهز للتحقق وإصدار رمز التقرير
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={clearReceipt}
                        className="p-1.5 text-slate-500 hover:text-red-600 rounded-lg hover:bg-white transition-colors cursor-pointer"
                        aria-label="إزالة الإيصال"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {error && (
                  <p role="alert" className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 px-4 inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-500 disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {isSubmitting
                      ? 'جاري التحقق من الإيصال وتوليد التقرير...'
                      : 'تأكيد إيصال CliQ وتفعيل التقرير فوراً'}
                  </span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleUnlockWithCode} className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="rep-access-code" className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <KeyRound className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                    <span>أدخل رمز التفعيل الخاص بك</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="rep-access-code"
                      type="text"
                      dir="ltr"
                      placeholder="SHAMS25 أو CLIQ-..."
                      value={accessCode}
                      onChange={(e) => setAccessCode(e.target.value)}
                      className="flex-1 px-3.5 py-2 text-sm text-right font-mono-num bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                    />
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <LockOpen className="w-4 h-4" aria-hidden="true" />
                      <span>{isSubmitting ? 'جاري التحقق...' : 'تفعيل'}</span>
                    </button>
                  </div>
                </div>

                {error && (
                  <p role="alert" className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}

                <div className="pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={handleOpenDemoDirect}
                    className="w-full py-3 px-4 inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors cursor-pointer"
                  >
                    <Eye className="w-4 h-4" aria-hidden="true" />
                    <span>معاينة التقرير الكامل مباشرة كعينة تجريبية (PDF)</span>
                  </button>
                  <p className="text-[11px] text-slate-500 text-center mt-2">
                    يتيح لك خيار المعاينة تجربة تنزيل ملف PDF الكامل المكون من 7 صفحات على الجوال والحاسوب.
                  </p>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
