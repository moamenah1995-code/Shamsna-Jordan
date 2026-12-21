import React, { useMemo, useState } from 'react';
import { CalendarDays, Check, ChevronDown, ChevronUp, Download } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { formatNumber } from '../../utils/calculatorEngine';

const MONTHS_AR = [
  'كانون2',
  'شباط',
  'آذار',
  'نيسان',
  'أيار',
  'حزيران',
  'تموز',
  'آب',
  'أيلول',
  'تشرين1',
  'تشرين2',
  'كانون1',
];

const MONTHS_EN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

// Typical Jordan seasonal commercial/industrial cooling+heating shape (sum = 12.0)
const DEFAULT_SEASONAL_WEIGHTS = [
  0.88, 0.85, 0.86, 0.9, 1.0, 1.15, 1.28, 1.3, 1.14, 0.96, 0.84, 0.84,
];

export function downloadSmartMeterCsvTemplate(sector: 'commercial' | 'industrial') {
  const basePeak = sector === 'industrial' ? 180 : 45;
  const rows: string[] = ['hour,load_kw'];
  for (let h = 0; h < 24; h++) {
    let ratio = 0.25;
    if (h >= 7 && h <= 8) ratio = 0.55;
    else if (h >= 9 && h <= 16) ratio = 0.92 + (h === 13 || h === 14 ? 0.08 : 0);
    else if (h >= 17 && h <= 20) ratio = 0.62;
    else if (h >= 21 && h <= 23) ratio = 0.35;
    const kw = (basePeak * ratio).toFixed(1);
    rows.push(`${String(h).padStart(2, '0')}:00,${kw}`);
  }
  const csv = rows.join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `shamsna-${sector}-load-profile-template.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

interface Seasonal12MonthBillsPanelProps {
  sector: 'commercial' | 'industrial';
  currentMonthlyKwh: number;
  onApplyMonthlyAverage: (avgMonthlyKwh: number, annualKwh: number) => void;
}

export const Seasonal12MonthBillsPanel: React.FC<Seasonal12MonthBillsPanelProps> = ({
  sector,
  currentMonthlyKwh,
  onApplyMonthlyAverage,
}) => {
  const { t, isEn } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [justApplied, setJustApplied] = useState(false);
  const [monthsKwh, setMonthsKwh] = useState<number[]>(() =>
    DEFAULT_SEASONAL_WEIGHTS.map((w) => Math.max(100, Math.round((currentMonthlyKwh || 4000) * w)))
  );

  const stats = useMemo(() => {
    const total = monthsKwh.reduce((s, v) => s + (Number.isFinite(v) ? v : 0), 0);
    const avg = Math.round(total / 12);
    const maxVal = Math.max(1, ...monthsKwh);
    const peakIndex = monthsKwh.indexOf(maxVal);
    return { total, avg, maxVal, peakIndex };
  }, [monthsKwh]);

  const monthNames = isEn ? MONTHS_EN : MONTHS_AR;

  const handleUpdateMonth = (index: number, value: number) => {
    setJustApplied(false);
    setMonthsKwh((prev) => {
      const next = [...prev];
      next[index] = Math.max(0, Math.round(value || 0));
      return next;
    });
  };

  const handleDistributeCurrent = () => {
    setJustApplied(false);
    setMonthsKwh(
      DEFAULT_SEASONAL_WEIGHTS.map((w) => Math.max(0, Math.round((currentMonthlyKwh || 4000) * w)))
    );
  };

  const handleApply = () => {
    onApplyMonthlyAverage(stats.avg, stats.total);
    setJustApplied(true);
  };

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className="inline-flex items-center gap-2 text-xs font-extrabold text-slate-900 cursor-pointer"
        >
          <CalendarDays className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
          <span>
            {t(
              'إدخال فواتير 12 شهراً (تحليل موسمي أدق)',
              '12-Month Seasonal Bills Entry (Higher Accuracy)'
            )}
          </span>
          {isOpen ? (
            <ChevronUp className="w-4 h-4 text-slate-500" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={() => downloadSmartMeterCsvTemplate(sector)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-amber-500 text-[11px] font-bold text-slate-800 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
          <span>{t('تحميل قالب CSV جاهز', 'Download CSV Template')}</span>
        </button>
      </div>

      {isOpen && (
        <div className="border-t border-slate-200 p-4 space-y-4 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
            <span>
              {t(
                'أدخل الاستهلاك الشهري (kWh) لكل شهر من آخر 12 فاتورة، أو اضغط توزيع المتوسط الحالي موسمياً.',
                'Enter monthly consumption (kWh) from the last 12 bills, or auto-distribute seasonally.'
              )}
            </span>
            <button
              type="button"
              onClick={handleDistributeCurrent}
              className="font-bold text-amber-800 hover:underline cursor-pointer"
            >
              {t('توزيع المتوسط الحالي موسمياً', 'Auto-fill seasonal curve')}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5 text-xs">
            {monthNames.map((label, idx) => (
              <label key={label} className="space-y-1 block">
                <span className="text-[11px] font-bold text-slate-700">{label}</span>
                <input
                  type="number"
                  min={0}
                  step={100}
                  dir="ltr"
                  value={monthsKwh[idx]}
                  onChange={(e) => handleUpdateMonth(idx, Number(e.target.value))}
                  className="w-full px-2 py-1.5 font-mono-num font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 tabular-nums"
                />
              </label>
            ))}
          </div>

          {/* Mini Seasonal Bar Preview */}
          <div className="h-16 flex items-end gap-1 pt-2 border-t border-slate-100">
            {monthsKwh.map((val, idx) => {
              const heightPct = Math.max(8, Math.round((val / stats.maxVal) * 100));
              const isPeak = idx === stats.peakIndex;
              return (
                <div
                  key={idx}
                  className="flex-1 flex flex-col items-center gap-1"
                  title={`${monthNames[idx]}: ${formatNumber(val, 0)} kWh`}
                >
                  <div
                    className={`w-full rounded-t transition-all ${
                      isPeak ? 'bg-amber-500' : 'bg-slate-800/75'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 text-xs">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>
                {t('الإجمالي السنوي:', 'Annual Total:')}{' '}
                <strong dir="ltr" className="font-mono-num text-slate-900">
                  {formatNumber(stats.total, 0)} kWh
                </strong>
              </span>
              <span>
                {t('المتوسط الشهري:', 'Monthly Avg:')}{' '}
                <strong dir="ltr" className="font-mono-num text-amber-800">
                  {formatNumber(stats.avg, 0)} kWh
                </strong>
              </span>
              <span>
                {t('شهر الذروة:', 'Peak Month:')}{' '}
                <strong className="text-slate-900">{monthNames[stats.peakIndex]}</strong>
              </span>
            </div>

            <button
              type="button"
              onClick={handleApply}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold cursor-pointer"
            >
              {justApplied && <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />}
              <span>
                {justApplied
                  ? t('تم اعتماد المتوسط الشهري', 'Monthly Average Applied')
                  : t('اعتماد المتوسط الشهري في الحساب', 'Apply Monthly Average')}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Seasonal12MonthBillsPanel;
