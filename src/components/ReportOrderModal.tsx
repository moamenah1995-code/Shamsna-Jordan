import React, { useEffect, useState } from 'react';
import { CheckCircle2, FileText, X } from 'lucide-react';
import { FullSolarFeasibilityResult, formatNumber } from '../utils/calculatorEngine';
import type { ReportPersonalization } from './DetailedSolarReport';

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

  const handleOpenFreeReport = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!validateOptionalPhone()) {
      setError('يرجى إدخال رقم هاتف أردني صحيح أو تركه فارغاً.');
      return;
    }

    onOpenReportViewer({
      customerName: customerName.trim(),
      neighborhood: neighborhood.trim(),
      phone: phone.trim(),
      accessMode: 'free',
      referenceCode: generateRefCode(),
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
              تحميل التقرير الهندسي والمالي المفصل (PDF) - مجاني بالكامل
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

        <form onSubmit={handleOpenFreeReport} className="p-5 sm:p-6 space-y-4">
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-emerald-950 leading-relaxed">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              <strong>هذه الأداة الهندسية مقدمة مجاناً 100%</strong> لتعزيز الشفافية في قطاع الطاقة الشمسية الأردني. لا توجد رسوم خفية، ولا يتم بيع بياناتك.
            </span>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            يمكنك إدخال اسمك أو منطقتك بشكل اختياري لتخصيص غلاف التقرير الهندسي، أو المتابعة مباشرة لتحميل نسخة PDF الكاملة مجاناً:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label htmlFor="rep-customer-name" className="block text-xs font-medium text-slate-700 mb-1">
                الاسم على التقرير (اختياري)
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
                المنطقة / الحي (اختياري)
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
                رقم الهاتف (اختياري)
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

          {error && (
            <p role="alert" className="text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full py-3.5 px-4 inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors cursor-pointer"
          >
            <FileText className="w-4 h-4" aria-hidden="true" />
            <span>تحميل التقرير الهندسي والمالي المفصل (PDF) - مجاني بالكامل</span>
          </button>
        </form>
      </div>
    </div>
  );
};
