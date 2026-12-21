import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  Printer,
  Trash2,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  MANDATORY_ENGINEERING_DISCLAIMER_AR,
  MANDATORY_ENGINEERING_DISCLAIMER_EN,
} from '../constants/engineeringDisclaimer';
import { useLanguage } from '../context/LanguageContext';
import { formatJod, formatNumber } from '../utils/calculatorEngine';
import {
  type SavedSolarProject,
  clearAllSavedProjects,
  deleteSavedProject,
  getSectorLabel,
  loadSavedProjects,
  subscribeSavedProjects,
} from '../utils/savedProjectsStorage';

interface SavedProjectsPageProps {
  onBackHome?: () => void;
}

export const SavedProjectsPage: React.FC<SavedProjectsPageProps> = ({ onBackHome }) => {
  const { t, dir, isEn } = useLanguage();
  const [projects, setProjects] = useState<SavedSolarProject[]>(loadSavedProjects);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showComparePdf, setShowComparePdf] = useState(false);

  useEffect(() => {
    const sync = () => setProjects(loadSavedProjects());
    return subscribeSavedProjects(sync);
  }, []);

  const selectedProjects = useMemo(
    () => projects.filter((p) => selectedIds.includes(p.id)).slice(0, 3),
    [projects, selectedIds]
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const handleDelete = (id: string) => {
    const updated = deleteSavedProject(id);
    setProjects(updated);
    setSelectedIds((prev) => prev.filter((item) => item !== id));
  };

  const handleClearAll = () => {
    clearAllSavedProjects();
    setProjects([]);
    setSelectedIds([]);
  };

  return (
    <section dir={dir} className="py-10 sm:py-14 bg-slate-50 min-h-[75vh]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="space-y-2 border-b border-slate-200 pb-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            {onBackHome ? (
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-1 font-bold text-slate-800 hover:text-amber-700 cursor-pointer"
              >
                {isEn ? (
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{t('الرئيسية', 'Home')}</span>
              </button>
            ) : (
              <Link to="/" className="font-bold text-slate-800 hover:text-amber-700">
                {t('الرئيسية', 'Home')}
              </Link>
            )}
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-bold text-amber-800">
              {t('المشاريع المحفوظة والمقارنة', 'Saved Projects & Comparison')}
            </span>
          </div>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                {t(
                  'مشاريعك المحفوظة محلياً ومقارنة السيناريوهات',
                  'Locally Saved Projects & Scenario Comparison'
                )}
              </h1>
              <p className="text-sm text-slate-600 max-w-2xl">
                {t(
                  'تُحفظ السيناريوهات داخل متصفحك فقط دون إنشاء حساب. اختر مشروعين أو 3 مشاريع لمقارنة السعة والإنتاج والتكلفة وفترة الاسترداد جنباً إلى جنب.',
                  'Scenarios are saved locally in your browser without an account. Select 2 or 3 projects to compare capacity, yield, CAPEX, and payback side by side.'
                )}
              </p>
            </div>
            {selectedProjects.length >= 2 && (
              <button
                type="button"
                onClick={() => setShowComparePdf(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-xs font-extrabold text-slate-950 cursor-pointer"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span>
                  {t(
                    `طباعة مقارنة (${selectedProjects.length}) PDF`,
                    `Print Comparison (${selectedProjects.length}) PDF`
                  )}
                </span>
              </button>
            )}
          </div>
        </div>

        {projects.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
            <BookmarkCheck className="w-10 h-10 text-amber-600 mx-auto" aria-hidden="true" />
            <div className="space-y-1">
              <h2 className="font-display text-lg font-extrabold text-slate-900">
                {t('لا توجد مشاريع محفوظة بعد', 'No saved projects yet')}
              </h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                {t(
                  'افتح أي حاسبة (منزلي، تجاري، صناعي، أو الحاسبة المستقلة) واضغط «حفظ المشروع للمقارنة» لتجميع خياراتك هنا.',
                  'Open any calculator (Residential, Commercial, Industrial, or Standalone) and click "Save to Compare" to collect scenarios here.'
                )}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2 text-xs">
              <Link
                to="/visitor/residential"
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 font-extrabold text-slate-950"
              >
                {t('الحاسبة المنزلية', 'Residential')}
              </Link>
              <Link
                to="/visitor/commercial"
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 font-bold text-white"
              >
                {t('الحاسبة التجارية', 'Commercial')}
              </Link>
              <Link
                to="/visitor/industrial"
                className="px-4 py-2 rounded-xl bg-white border border-slate-300 font-bold text-slate-800 hover:border-slate-900"
              >
                {t('الحاسبة الصناعية', 'Industrial')}
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Saved Cards Grid */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-700">
                {t(
                  `المحفوظات: ${projects.length} · المحدد للمقارنة: ${selectedProjects.length}/3`,
                  `Saved: ${projects.length} · Selected to compare: ${selectedProjects.length}/3`
                )}
              </span>
              <button
                type="button"
                onClick={handleClearAll}
                className="inline-flex items-center gap-1 text-rose-700 font-bold hover:underline cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t('مسح الكل', 'Clear All')}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {projects.map((p) => {
                const isSelected = selectedIds.includes(p.id);
                const jodPerKwp = p.systemSizeKwp > 0 ? Math.round(p.estimatedCapexJod / p.systemSizeKwp) : 0;
                return (
                  <div
                    key={p.id}
                    className={`bg-white rounded-2xl border p-4 space-y-3 transition-colors ${
                      isSelected ? 'border-amber-500 ring-2 ring-amber-200' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <label className="flex items-start gap-2 cursor-pointer flex-1 min-w-0">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(p.id)}
                          className="w-4 h-4 mt-1 accent-amber-500 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-display text-sm font-extrabold text-slate-900 truncate">
                            {p.name}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {getSectorLabel(p.sector, isEn)} · {p.governorateNameAr}
                          </div>
                        </div>
                      </label>
                      <button
                        type="button"
                        onClick={() => handleDelete(p.id)}
                        aria-label={t('حذف المشروع', 'Delete project')}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-slate-50 rounded-lg p-2">
                        <div className="text-[10px] text-slate-500">{t('القدرة', 'System Size')}</div>
                        <div dir="ltr" className="font-mono-num font-extrabold text-slate-900">
                          {formatNumber(p.systemSizeKwp, 1)} kWp
                        </div>
                      </div>
                      <div className="bg-slate-50 rounded-lg p-2">
                        <div className="text-[10px] text-slate-500">{t('الإنتاج السنوي', 'Annual Yield')}</div>
                        <div dir="ltr" className="font-mono-num font-extrabold text-slate-900">
                          {formatNumber(p.annualYieldKwh, 0)} kWh
                        </div>
                      </div>
                      <div className="bg-slate-50 rounded-lg p-2">
                        <div className="text-[10px] text-slate-500">{t('التكلفة التقديرية', 'Est. CAPEX')}</div>
                        <div dir="ltr" className="font-mono-num font-extrabold text-slate-900">
                          {formatJod(p.estimatedCapexJod)} JOD
                        </div>
                      </div>
                      <div className="bg-slate-50 rounded-lg p-2">
                        <div className="text-[10px] text-slate-500">{t('الاسترداد', 'Payback')}</div>
                        <div dir="ltr" className="font-mono-num font-extrabold text-emerald-700">
                          {p.paybackYears ? `${formatNumber(p.paybackYears, 1)} yr` : '—'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-slate-500 pt-2 border-t border-slate-100">
                      <span dir="ltr" className="font-mono-num">
                        {jodPerKwp} JOD/kWp · Dust -{p.soilingLossPct}% · Heat -{p.tempDeratingPct}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Side-by-Side Comparison Table */}
            {selectedProjects.length >= 2 && (
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 overflow-x-auto">
                <h2 className="font-display text-base font-extrabold text-slate-900">
                  {t('مقارنة جنباً إلى جنب', 'Side-by-Side Comparison')}
                </h2>
                <table className={`w-full ${isEn ? 'text-left' : 'text-right'} text-xs border-collapse min-w-[540px]`}>
                  <thead>
                    <tr className="bg-slate-900 text-white">
                      <th className="py-2.5 px-3 font-bold">{t('المعيار', 'Metric')}</th>
                      {selectedProjects.map((p) => (
                        <th key={p.id} className="py-2.5 px-3 font-bold">
                          {p.name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    <tr>
                      <td className="py-2.5 px-3 font-bold bg-slate-50">{t('القطاع / الموقع', 'Sector / Location')}</td>
                      {selectedProjects.map((p) => (
                        <td key={p.id} className="py-2.5 px-3">
                          {getSectorLabel(p.sector, isEn)} · {p.governorateNameAr}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-bold bg-slate-50">{t('قدرة النظام (kWp)', 'System Size (kWp)')}</td>
                      {selectedProjects.map((p) => (
                        <td key={p.id} dir="ltr" className="py-2.5 px-3 font-mono-num font-bold">
                          {formatNumber(p.systemSizeKwp, 1)} kWp
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-bold bg-slate-50">{t('الإنتاج السنوي المعدّل', 'Adjusted Annual Yield')}</td>
                      {selectedProjects.map((p) => (
                        <td key={p.id} dir="ltr" className="py-2.5 px-3 font-mono-num font-bold">
                          {formatNumber(p.annualYieldKwh, 0)} kWh
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-bold bg-slate-50">{t('التكلفة التقديرية (د.أ)', 'Estimated CAPEX (JOD)')}</td>
                      {selectedProjects.map((p) => (
                        <td key={p.id} dir="ltr" className="py-2.5 px-3 font-mono-num font-bold">
                          {formatJod(p.estimatedCapexJod)} JOD
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-bold bg-slate-50">{t('سعر الكيلوواط (JOD/kWp)', 'Cost per kWp')}</td>
                      {selectedProjects.map((p) => (
                        <td key={p.id} dir="ltr" className="py-2.5 px-3 font-mono-num">
                          {p.systemSizeKwp > 0 ? `${Math.round(p.estimatedCapexJod / p.systemSizeKwp)} JOD/kWp` : '—'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-bold bg-slate-50">{t('فترة الاسترداد التقديرية', 'Estimated Payback')}</td>
                      {selectedProjects.map((p) => (
                        <td key={p.id} dir="ltr" className="py-2.5 px-3 font-mono-num font-bold text-emerald-700">
                          {p.paybackYears ? `${formatNumber(p.paybackYears, 1)} yrs` : '—'}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-bold bg-slate-50">{t('معامل الغبار / حرارة الصيف', 'Soiling / Summer Peak Heat')}</td>
                      {selectedProjects.map((p) => (
                        <td key={p.id} dir="ltr" className="py-2.5 px-3 font-mono-num">
                          -{p.soilingLossPct}% / -{p.tempDeratingPct}%
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>

      {/* Printable Comparison Modal */}
      {showComparePdf && (
        <div
          dir={dir}
          className="fixed inset-0 z-50 bg-slate-950/75 overflow-y-auto p-3 sm:p-6 flex items-start justify-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl my-auto">
            <div className="no-print px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3">
              <span className="font-display text-sm font-extrabold">
                {t('تقرير مقارنة المشاريع المحفوظة (PDF)', 'Saved Projects Comparison PDF')}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-500 text-xs font-extrabold text-slate-950 cursor-pointer"
                >
                  <Printer className="w-4 h-4" aria-hidden="true" />
                  <span>{t('طباعة / حفظ PDF', 'Print / Save PDF')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowComparePdf(false)}
                  aria-label={t('إغلاق', 'Close')}
                  className="w-8 h-8 rounded-lg border border-slate-700 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <h2 className="font-display text-lg font-extrabold text-slate-900 border-b border-slate-200 pb-2">
                {t('شمسنا الأردن — مقارنة سيناريوهات الطاقة الشمسية', 'Shamsna Jordan — Solar Scenario Comparison')}
              </h2>
              <table className={`w-full ${isEn ? 'text-left' : 'text-right'} border border-slate-200 border-collapse`}>
                <thead>
                  <tr className="bg-slate-900 text-white">
                    <th className="py-2 px-3">{t('المعيار', 'Metric')}</th>
                    {selectedProjects.map((p) => (
                      <th key={p.id} className="py-2 px-3">{p.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <td className="py-2 px-3 font-bold bg-slate-50">{t('القدرة', 'Size')}</td>
                    {selectedProjects.map((p) => (
                      <td key={p.id} dir="ltr" className="py-2 px-3 font-mono-num">{formatNumber(p.systemSizeKwp, 1)} kWp</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-bold bg-slate-50">{t('الإنتاج السنوي', 'Annual Yield')}</td>
                    {selectedProjects.map((p) => (
                      <td key={p.id} dir="ltr" className="py-2 px-3 font-mono-num">{formatNumber(p.annualYieldKwh, 0)} kWh</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-bold bg-slate-50">{t('التكلفة التقديرية', 'Est. CAPEX')}</td>
                    {selectedProjects.map((p) => (
                      <td key={p.id} dir="ltr" className="py-2 px-3 font-mono-num">{formatJod(p.estimatedCapexJod)} JOD</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-bold bg-slate-50">{t('الاسترداد', 'Payback')}</td>
                    {selectedProjects.map((p) => (
                      <td key={p.id} dir="ltr" className="py-2 px-3 font-mono-num">{p.paybackYears ? `${formatNumber(p.paybackYears, 1)} yrs` : '—'}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-bold bg-slate-50">{t('الغبار / الحرارة', 'Dust / Peak Heat')}</td>
                    {selectedProjects.map((p) => (
                      <td key={p.id} dir="ltr" className="py-2 px-3 font-mono-num">-{p.soilingLossPct}% / -{p.tempDeratingPct}%</td>
                    ))}
                  </tr>
                </tbody>
              </table>

              <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-[10.5px] text-amber-950 leading-relaxed">
                <strong className="text-slate-900 block mb-0.5">
                  {t('إخلاء مسؤولية هندسي:', 'Engineering Disclaimer:')}
                </strong>
                {t(MANDATORY_ENGINEERING_DISCLAIMER_AR, MANDATORY_ENGINEERING_DISCLAIMER_EN)}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default SavedProjectsPage;
