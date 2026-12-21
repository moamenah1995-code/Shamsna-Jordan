import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  RotateCcw,
  Save,
  Upload,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { DEFAULT_PRICE_DATA } from '../lib/prices/defaultPrices';
import type { PriceData } from '../lib/prices/types';
import { usePrices } from '../lib/hooks/usePrices';

interface MarketPricesAdminPageProps {
  onBackHome?: () => void;
}

export const MarketPricesAdminPage: React.FC<MarketPricesAdminPageProps> = ({ onBackHome }) => {
  const { t, dir, isEn } = useLanguage();
  const { data, source, saveCustomPrices, clearCustomPrices } = usePrices();
  const [draft, setDraft] = useState<PriceData>(() => structuredClone(data));
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const updatePriceField = (key: keyof PriceData['prices_jod'], value: number) => {
    setDraft((prev) => ({
      ...prev,
      prices_jod: {
        ...prev.prices_jod,
        [key]: Number.isFinite(value) ? Math.max(0, value) : 0,
      },
    }));
  };

  const updateFinancialField = (
    key: keyof PriceData['financial_assumptions'],
    value: number
  ) => {
    setDraft((prev) => ({
      ...prev,
      financial_assumptions: {
        ...prev.financial_assumptions,
        [key]: Number.isFinite(value) ? Math.max(0, value) : 0,
      },
    }));
  };

  const updateBracketRate = (
    group: keyof PriceData['tariff_brackets'],
    index: number,
    rateFils: number
  ) => {
    setDraft((prev) => {
      const list = [...(prev.tariff_brackets[group] ?? [])];
      if (!list[index]) return prev;
      list[index] = {
        ...list[index],
        rate_fils: Number.isFinite(rateFils) ? Math.max(0, rateFils) : 0,
      };
      return {
        ...prev,
        tariff_brackets: {
          ...prev.tariff_brackets,
          [group]: list,
        },
      };
    });
  };

  const handleSave = () => {
    const next: PriceData = {
      ...draft,
      version: draft.version.trim() || `${new Date().getFullYear()}.${new Date().getMonth() + 1}`,
      last_updated: new Date().toISOString(),
    };
    saveCustomPrices(next);
    setDraft(structuredClone(next));
    setStatusMessage(
      t(
        'تم حفظ التحديثات وتطبيقها فوراً على جميع الحاسبات داخل متصفحك.',
        'Changes saved and applied immediately across all calculators in this browser.'
      )
    );
  };

  const handleResetDefaults = () => {
    clearCustomPrices();
    const fresh = structuredClone(DEFAULT_PRICE_DATA);
    setDraft(fresh);
    setStatusMessage(
      t(
        'تمت استعادة القيم المرجعية الافتراضية للسوق الأردني.',
        'Restored default Jordan solar market reference benchmarks.'
      )
    );
  };

  const handleExportJson = () => {
    const payload = JSON.stringify(
      { ...draft, last_updated: new Date().toISOString() },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'prices.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result ?? '')) as PriceData;
        if (!parsed?.prices_jod || !parsed?.financial_assumptions) {
          throw new Error('invalid');
        }
        setDraft(parsed);
        setStatusMessage(
          t(
            'تم استيراد ملف prices.json بنجاح — اضغط "حفظ وتطبيق فوراً" لتفعيله.',
            'Imported prices.json successfully — click Save & Apply to activate.'
          )
        );
      } catch {
        setStatusMessage(
          t('تعذر قراءة ملف JSON. تأكد من مطابقته لبنية prices.json.', 'Invalid JSON file format.')
        );
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  const priceFields: Array<{
    key: keyof PriceData['prices_jod'];
    labelAr: string;
    labelEn: string;
    step: number;
    unit: string;
  }> = [
    { key: 'panel_per_wp', labelAr: 'سعر الألواح (لكل Wp)', labelEn: 'PV Panel Price (per Wp)', step: 0.005, unit: 'JOD/Wp' },
    { key: 'inverter_per_kw', labelAr: 'سعر العاكس (لكل kW)', labelEn: 'Inverter Price (per kW)', step: 1, unit: 'JOD/kW' },
    { key: 'battery_lifepo4_per_kwh', labelAr: 'بطاريات LiFePO4 (لكل kWh)', labelEn: 'LiFePO4 Battery (per kWh)', step: 5, unit: 'JOD/kWh' },
    { key: 'mounting_structure_per_kw', labelAr: 'الهيكل المعدني (لكل kW)', labelEn: 'Mounting Structure (per kW)', step: 1, unit: 'JOD/kW' },
    { key: 'cables_protection_per_kw', labelAr: 'الكوابل والحماية (لكل kW)', labelEn: 'Cables & Protection (per kW)', step: 1, unit: 'JOD/kW' },
    { key: 'installation_labor_per_kw', labelAr: 'أجور التركيب والتشغيل', labelEn: 'Installation & Labor', step: 1, unit: 'JOD/kW' },
    { key: 'jecco_meter_upgrade', labelAr: 'تقدير ترقية العداد 3 فاز', labelEn: '3-Phase Meter Upgrade Est.', step: 10, unit: 'JOD' },
    { key: 'year12_inverter_reserve_per_kw', labelAr: 'احتياطي استبدال العاكس (سنة 12)', labelEn: 'Year-12 Inverter Reserve', step: 5, unit: 'JOD/kW' },
  ];

  const financialFields: Array<{
    key: keyof PriceData['financial_assumptions'];
    labelAr: string;
    labelEn: string;
    step: number;
    unit: string;
  }> = [
    { key: 'export_tariff_fils', labelAr: 'تعرفة شراء الفائض (صافي الفوترة)', labelEn: 'Export Tariff (Net Billing)', step: 1, unit: 'fils/kWh' },
    { key: 'annual_tariff_increase_pct', labelAr: 'التصعيد السنوي لتعرفة الكهرباء', labelEn: 'Annual Tariff Escalation', step: 0.1, unit: '%/yr' },
    { key: 'panel_degradation_rate_pct', labelAr: 'معدل التدهور السنوي للألواح', labelEn: 'Annual Panel Degradation', step: 0.05, unit: '%/yr' },
    { key: 'discount_rate_pct', labelAr: 'معدل الخصم المالي (NPV)', labelEn: 'Discount Rate (NPV)', step: 0.25, unit: '%' },
    { key: 'system_lifetime_years', labelAr: 'العمر التشغيلي للدراسة', labelEn: 'Analysis Lifetime', step: 1, unit: 'yrs' },
  ];

  const bracketGroups: Array<{
    key: keyof PriceData['tariff_brackets'];
    titleAr: string;
    titleEn: string;
  }> = [
    { key: 'residential', titleAr: 'المنزلي المدعوم', titleEn: 'Residential Subsidized' },
    { key: 'residential_unsubsidized', titleAr: 'المنزلي غير المدعوم', titleEn: 'Residential Unsubsidized' },
    { key: 'commercial', titleAr: 'التجاري', titleEn: 'Commercial' },
    { key: 'industrial', titleAr: 'الصناعي', titleEn: 'Industrial' },
  ];

  return (
    <section dir={dir} className="py-10 sm:py-14 bg-slate-50 min-h-[75vh]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Header */}
        <div className="space-y-2 border-b border-slate-200 pb-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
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
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-bold text-amber-800">
              {t('لوحة تحديث الأسعار والتعرفات الشهرية', 'Monthly Market Prices & Tariffs Admin')}
            </span>
          </div>

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                {t(
                  'لوحة تحديث أسعار السوق الأردني وتعليمات EMRC',
                  'Jordan Solar Market Prices & EMRC Tariff Manager'
                )}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
                {t(
                  'عدّل أسعار الألواح والعاكسات والبطاريات وتعرفات صافي الفوترة شهرياً. تُطبّق التغييرات فوراً على جميع الحاسبات مع إمكانية تصدير ملف prices.json لنشره على الموقع.',
                  'Update monthly PV hardware benchmarks and EMRC Net Billing tariffs. Changes apply immediately across calculators and export directly to prices.json for deployment.'
                )}
              </p>
            </div>
            <div className="text-xs bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 space-y-0.5 shrink-0">
              <div className="text-slate-500">{t('المصدر النشط حالياً', 'Active Source')}</div>
              <div className="font-bold text-slate-900">
                {source === 'admin_local'
                  ? t('تحديث مخصص من اللوحة', 'Custom Local Override')
                  : source === 'live_api'
                    ? t('ملف أسعار حي (/api/prices)', 'Live API (/api/prices)')
                    : t('القيم المرجعية الافتراضية', 'Default Reference')}
              </div>
              <div dir="ltr" className="font-mono-num text-[11px] text-slate-500">
                v{draft.version} · {draft.last_updated.slice(0, 10)}
              </div>
            </div>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-xs sm:text-sm font-extrabold text-slate-950 cursor-pointer"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>{t('حفظ وتطبيق فوراً', 'Save & Apply Now')}</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:border-slate-900 text-xs font-bold text-slate-800 cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>{t('تحميل prices.json', 'Export prices.json')}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportJson}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:border-slate-900 text-xs font-bold text-slate-800 cursor-pointer"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>{t('استيراد JSON', 'Import JSON')}</span>
            </button>
          </div>
          <button
            type="button"
            onClick={handleResetDefaults}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 hover:text-rose-900 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('استعادة الافتراضي', 'Reset Defaults')}</span>
          </button>
        </div>

        {statusMessage && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl px-4 py-3 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Index Metadata */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <label className="space-y-1.5 block">
            <span className="font-bold text-slate-800">{t('رمز المؤشر', 'Index Code')}</span>
            <input
              type="text"
              dir="ltr"
              value={draft.index_code}
              onChange={(e) => setDraft((p) => ({ ...p, index_code: e.target.value }))}
              className="w-full px-3 py-2 font-mono-num bg-slate-50 border border-slate-200 rounded-lg"
            />
          </label>
          <label className="space-y-1.5 block">
            <span className="font-bold text-slate-800">{t('الإصدار الشهري', 'Monthly Version')}</span>
            <input
              type="text"
              dir="ltr"
              value={draft.version}
              onChange={(e) => setDraft((p) => ({ ...p, version: e.target.value }))}
              className="w-full px-3 py-2 font-mono-num bg-slate-50 border border-slate-200 rounded-lg"
            />
          </label>
          <label className="space-y-1.5 block">
            <span className="font-bold text-slate-800">{t('وصف المؤشر', 'Index Label')}</span>
            <input
              type="text"
              value={draft.label_ar}
              onChange={(e) => setDraft((p) => ({ ...p, label_ar: e.target.value }))}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg"
            />
          </label>
        </div>

        {/* 1. Hardware & Installation Benchmarks */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
            {t('1. أسعار المعدات والتركيب (بالدينار الأردني)', '1. Hardware & Installation Benchmarks (JOD)')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
            {priceFields.map((field) => (
              <label key={field.key} className="space-y-1.5 block bg-slate-50 border border-slate-200 rounded-xl p-3">
                <span className="font-bold text-slate-800 block">
                  {t(field.labelAr, field.labelEn)}
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step={field.step}
                    min={0}
                    dir="ltr"
                    value={draft.prices_jod[field.key]}
                    onChange={(e) => updatePriceField(field.key, Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 font-mono-num font-bold text-slate-900 bg-white border border-slate-300 rounded-lg"
                  />
                  <span dir="ltr" className="text-[10px] font-bold text-slate-500 whitespace-nowrap">
                    {field.unit}
                  </span>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* 2. EMRC Financial Assumptions */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
            {t('2. الافتراضات المالية وتعرفة صافي الفوترة (EMRC)', '2. EMRC Financial & Net Billing Assumptions')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 text-xs">
            {financialFields.map((field) => (
              <label key={field.key} className="space-y-1.5 block bg-slate-50 border border-slate-200 rounded-xl p-3">
                <span className="font-bold text-slate-800 block">
                  {t(field.labelAr, field.labelEn)}
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step={field.step}
                    min={0}
                    dir="ltr"
                    value={draft.financial_assumptions[field.key]}
                    onChange={(e) => updateFinancialField(field.key, Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 font-mono-num font-bold text-slate-900 bg-white border border-slate-300 rounded-lg"
                  />
                  <span dir="ltr" className="text-[10px] font-bold text-slate-500 whitespace-nowrap">
                    {field.unit}
                  </span>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* 3. Tariff Brackets */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
            {t('3. شرائح تعرفة الكهرباء الأردنية (فلس/kWh)', '3. Jordan Electricity Tariff Brackets (fils/kWh)')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {bracketGroups.map((group) => {
              const items = draft.tariff_brackets[group.key] ?? [];
              if (items.length === 0) return null;
              return (
                <div key={group.key} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
                  <div className="font-extrabold text-slate-900">
                    {t(group.titleAr, group.titleEn)}
                  </div>
                  <div className="space-y-2">
                    {items.map((item, idx) => (
                      <div key={item.range_kwh} className="flex items-center justify-between gap-3">
                        <span dir="ltr" className="font-mono-num text-slate-600 font-semibold">
                          {item.range_kwh} kWh
                        </span>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={0}
                            step={1}
                            dir="ltr"
                            value={item.rate_fils}
                            onChange={(e) =>
                              updateBracketRate(group.key, idx, Number(e.target.value))
                            }
                            className="w-24 px-2.5 py-1 font-mono-num font-bold text-slate-900 bg-white border border-slate-300 rounded-lg"
                          />
                          <span className="text-[11px] text-slate-500">
                            {t('فلس', 'fils')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default MarketPricesAdminPage;
