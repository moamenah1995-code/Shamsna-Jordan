import React, { useEffect, useState } from 'react';
import { Eye, FileText, KeyRound, LockOpen, X } from 'lucide-react';
import { FullSolarFeasibilityResult, formatNumber } from '../utils/calculatorEngine';
import { ReportPersonalization } from './DetailedSolarReport';

interface ReportOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: FullSolarFeasibilityResult;
  onOpenReportViewer: (personalization: ReportPersonalization) => void;
}

export const ReportOrderModal: React.FC<ReportOrderModalProps> = ({
  isOpen,
  onClose,
  result,
  onOpenReportViewer,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [phone, setPhone] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [error, setError] = useState('');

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

  const handleUnlockWithCode = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!validateOptionalPhone()) {
      setError('يرجى إدخال رقم هاتف أردني صحيح أو تركه فارغاً.');
      return;
    }

    const trimmedCode = accessCode.trim();
    if (trimmedCode.length < 4) {
      setError('يرجى إدخال رمز تفعيل صالح (4 أحرف على الأقل، مثال: SHAMS25) أو استخدام المعاينة المباشرة.');
      return;
    }

    onOpenReportViewer({
      customerName,
      neighborhood,
      phone,
      accessMode: 'code',
      referenceCode: generateRefCode(),
    });
  };

  const handleOpenDemoDirect = () => {
    setError('');
    if (!validateOptionalPhone()) {
      setError('يرجى إدخال رقم هاتف أردني صحيح أو تركه فارغاً.');
      return;
    }

    onOpenReportViewer({
      customerName,
      neighborhood,
      phone,
      accessMode: 'demo',
      referenceCode: generateRefCode(),
    });
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h3 id="report-modal-title" className="font-display text-lg font-extrabold text-slate-900">
              إصدار التقرير الهندسي والمالي المفصل (PDF)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              تقرير 7 صفحات A4 مخصص لنظام {formatNumber(result.systemSizeKwp, 1)} kWp في {result.governorate.nameAr}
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

        <form onSubmit={handleUnlockWithCode} className="p-6 space-y-4">
          <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5 flex items-start gap-3">
            <FileText className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs text-slate-700 leading-relaxed">
              يتضمن التقرير: الملخص التنفيذي، تحليل شرائح التعرفة، جدول المواصفات (BOM)، محاكاة 12 شهراً، التدفق النقدي لـ 25 عاماً، تحليل الحساسية، وقائمة الربط مع {result.utility.shortName}.
            </div>
          </div>

          {/* Optional Personalization Fields */}
          <div className="space-y-3">
            <div className="text-xs font-bold text-slate-900">
              تخصيص بيانات التقرير (اختياري)
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="rep-customer-name" className="block text-xs font-medium text-slate-700 mb-1">
                  اسم العميل / المنشأة
                </label>
                <input
                  id="rep-customer-name"
                  type="text"
                  placeholder="مثال: م. طارق حداد"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                />
              </div>

              <div>
                <label htmlFor="rep-neighborhood" className="block text-xs font-medium text-slate-700 mb-1">
                  المنطقة / الحي
                </label>
                <input
                  id="rep-neighborhood"
                  type="text"
                  placeholder={`مثال: دابوق، ${result.governorate.nameAr}`}
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="rep-phone" className="block text-xs font-medium text-slate-700 mb-1">
                رقم الهاتف / واتساب (اختياري)
              </label>
              <input
                id="rep-phone"
                type="tel"
                dir="ltr"
                placeholder="079XXXXXXX"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2 text-sm text-right font-mono-num bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
              />
            </div>
          </div>

          {/* Access Code Gate (ready for CliQ / Payment Integration) */}
          <div className="pt-2 border-t border-slate-100 space-y-2.5">
            <label htmlFor="rep-access-code" className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <KeyRound className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
              <span>رمز التفعيل (بعد الدفع عبر CliQ / البطاقة)</span>
            </label>
            <div className="flex gap-2">
              <input
                id="rep-access-code"
                type="text"
                dir="ltr"
                placeholder="SHAMS25"
                value={accessCode}
                onChange={(e) => setAccessCode(e.target.value)}
                className="flex-1 px-3.5 py-2 text-sm text-right font-mono-num bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <LockOpen className="w-4 h-4" aria-hidden="true" />
                <span>تفعيل التقرير</span>
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          {/* Direct Test / Demo Sample Launch */}
          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={handleOpenDemoDirect}
              className="w-full py-3 px-4 inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors cursor-pointer"
            >
              <Eye className="w-4 h-4" aria-hidden="true" />
              <span>فتح ومعاينة التقرير الكامل مباشرة (7 صفحات PDF)</span>
            </button>
            <p className="text-[11px] text-slate-500 text-center mt-2">
              وضع التجربة مفتوح لاختبار التقرير الكامل وحفظه بصيغة PDF قبل ربط بوابة الدفع أو CliQ
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};
