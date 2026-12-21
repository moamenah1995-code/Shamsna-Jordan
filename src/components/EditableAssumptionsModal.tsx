import React, { useEffect, useMemo, useState } from 'react';
import { RotateCcw, SlidersHorizontal, X, AlertTriangle, ThermometerSun, Sparkles } from 'lucide-react';
import {
  SHADING_3D_WARNING_AR,
  SHADING_3D_WARNING_EN,
  SOILING_MAINTENANCE_PRESETS,
  TEMP_DERATING_REFERENCE,
} from '../constants/engineeringDisclaimer';
import { useLanguage } from '../context/LanguageContext';
import { formatNumber } from '../utils/calculatorEngine';

export interface EditableEngineeringAssumptions {
  psh: number;
  tempLossPct: number;
  soilingLossPct: number;
  shadingLossPct: number;
  cableLossPct: number;
  inverterLossPct: number;
  degradationPctPerYr: number;
  dcAcRatio: number;
}

export const DEFAULT_EDITABLE_ASSUMPTIONS: EditableEngineeringAssumptions = {
  psh: 5.5,
  tempLossPct: 8,
  soilingLossPct: 4,
  shadingLossPct: 2,
  cableLossPct: 2,
  inverterLossPct: 3,
  degradationPctPerYr: 0.55,
  dcAcRatio: 1.15,
};

export function computeNetPrFraction(a: EditableEngineeringAssumptions): number {
  const factor =
    (1 - a.tempLossPct / 100) *
    (1 - a.soilingLossPct / 100) *
    (1 - a.shadingLossPct / 100) *
    (1 - a.cableLossPct / 100) *
    (1 - a.inverterLossPct / 100);
  return Math.max(0.55, Math.min(0.92, factor));
}

interface EditableAssumptionsModalProps {
  isOpen: boolean;
  governorateNameAr: string;
  initialPsh?: number;
  initialShadingLossPct?: number;
  systemSizeKwp?: number;
  onClose: () => void;
  onApply?: (assumptions: EditableEngineeringAssumptions, computedPr: number) => void;
}

export const EditableAssumptionsModal: React.FC<EditableAssumptionsModalProps> = ({
  isOpen,
  governorateNameAr,
  initialPsh = 5.5,
  initialShadingLossPct = 2,
  systemSizeKwp = 6,
  onClose,
  onApply,
}) => {
  const { t, dir } = useLanguage();
  const [values, setValues] = useState<EditableEngineeringAssumptions>(() => ({
    ...DEFAULT_EDITABLE_ASSUMPTIONS,
    psh: initialPsh,
    shadingLossPct: Math.min(15, Math.max(0, initialShadingLossPct)),
  }));

  useEffect(() => {
    if (!isOpen) return;
    setValues((prev) => ({
      ...prev,
      psh: initialPsh,
      shadingLossPct: Math.min(15, Math.max(0, initialShadingLossPct)),
    }));
  }, [isOpen, initialPsh, initialShadingLossPct]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const computedPr = useMemo(() => computeNetPrFraction(values), [values]);
  const computedPrPct = computedPr * 100;
  const estDailyKwhPerKwp = values.psh * computedPr;
  const estAnnualKwh = systemSizeKwp * estDailyKwhPerKwp * 365;
  const estYear25Factor = Math.pow(1 - values.degradationPctPerYr / 100, 24);
  const estSpecificYield = estDailyKwhPerKwp * 365;

  if (!isOpen) return null;

  const isPrTypical = computedPrPct >= 76 && computedPrPct <= 82;
  const isDcAcHigh = values.dcAcRatio > 1.25;

  const update = (key: keyof EditableEngineeringAssumptions, num: number) => {
    setValues((prev) => ({ ...prev, [key]: num }));
  };

  return (
    <div
      dir={dir}
      className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t('المنهجية والافتراضات الهندسية القابلة للتعديل', 'Editable Engineering Assumptions')}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl overflow-hidden my-auto shadow-xl">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
            <div>
              <h3 className="font-display text-sm sm:text-base font-extrabold">
                {t('الافتراضات والمعادلات الهندسية (وضع الخبير)', 'Engineering Assumptions & Equations (Expert Mode)')}
              </h3>
              <p className="text-[11px] text-slate-300">
                {t(
                  `الموقع الحالي: ${governorateNameAr} · عدّل المعاملات لمعاينة أثرها الفوري على الإنتاجية`,
                  `Location: ${governorateNameAr} · Adjust parameters to inspect live yield impact`
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('إغلاق', 'Close')}
            className="w-9 h-9 rounded-lg border border-slate-700 hover:bg-slate-800 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Live KPI Readout */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div
              className={`rounded-xl p-3 border ${
                isPrTypical
                  ? 'bg-emerald-50/70 border-emerald-200'
                  : 'bg-amber-50/70 border-amber-300'
              }`}
            >
              <div className="text-slate-600">{t('معامل الأداء الصافي (PR)', 'Net PR')}</div>
              <div
                dir="ltr"
                className="font-mono-num text-lg font-extrabold text-slate-900 tabular-nums mt-0.5"
              >
                {formatNumber(computedPrPct, 1)}%
              </div>
              <div className="text-[10px] font-bold text-slate-600 mt-0.5">
                {isPrTypical
                  ? t('ضمن النطاق القياسي 76–82%', 'Within typical 76–82%')
                  : t('خارج النطاق المعتاد 76–82%', 'Outside typical 76–82%')}
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div className="text-slate-600">{t('الإنتاج النوعي السنوي', 'Specific Yield')}</div>
              <div
                dir="ltr"
                className="font-mono-num text-lg font-extrabold text-slate-900 tabular-nums mt-0.5"
              >
                {formatNumber(estSpecificYield, 0)}
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">kWh / kWp / yr</div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div className="text-slate-600">{t('الإنتاج التقديري للسنة 1', 'Year-1 Output')}</div>
              <div
                dir="ltr"
                className="font-mono-num text-lg font-extrabold text-slate-900 tabular-nums mt-0.5"
              >
                {formatNumber(estAnnualKwh, 0)} kWh
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                {t(`لنظام ${formatNumber(systemSizeKwp, 1)} kWp`, `For ${formatNumber(systemSizeKwp, 1)} kWp`)}
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div className="text-slate-600">{t('كفاءة الألواح سنة 25', 'Year-25 Output %')}</div>
              <div
                dir="ltr"
                className="font-mono-num text-lg font-extrabold text-slate-900 tabular-nums mt-0.5"
              >
                {formatNumber(estYear25Factor * 100, 1)}%
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">
                {t(
                  `بعد تدهور ${formatNumber(values.degradationPctPerYr, 2)}%/سنة`,
                  `${formatNumber(values.degradationPctPerYr, 2)}%/yr degradation`
                )}
              </div>
            </div>
          </div>

          {/* Editable Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <label className="block bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between font-bold text-slate-900">
                <span>{t('ساعات الذروة الشمسية (PSH)', 'Peak Sun Hours (PSH)')}</span>
                <span dir="ltr" className="font-mono-num text-amber-800 tabular-nums">
                  {formatNumber(values.psh, 2)} h/day
                </span>
              </div>
              <input
                type="range"
                min={4.5}
                max={6.8}
                step={0.05}
                value={values.psh}
                onChange={(e) => update('psh', Number(e.target.value))}
                className="w-full accent-amber-500"
              />
              <div className="text-[11px] text-slate-500">
                {t(
                  `متوسط الإشعاع اليومي المكافئ في ${governorateNameAr} (PVGIS 5.3)`,
                  `Daily equivalent irradiance for ${governorateNameAr} (PVGIS 5.3)`
                )}
              </div>
            </label>

            <label className="block bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between font-bold text-slate-900">
                <span>{t('نسبة التحميل (DC / AC Ratio)', 'DC / AC Ratio')}</span>
                <span
                  dir="ltr"
                  className={`font-mono-num tabular-nums ${
                    isDcAcHigh ? 'text-rose-700' : 'text-amber-800'
                  }`}
                >
                  {formatNumber(values.dcAcRatio, 2)}
                </span>
              </div>
              <input
                type="range"
                min={1.0}
                max={1.35}
                step={0.01}
                value={values.dcAcRatio}
                onChange={(e) => update('dcAcRatio', Number(e.target.value))}
                className="w-full accent-amber-500"
              />
              <div className="text-[11px] text-slate-500">
                {isDcAcHigh
                  ? t(
                      'تنبيه: تجاوز 1.25 قد يؤدي لقص طاقة (Clipping) ومخالفة حدود بعض شركات التوزيع.',
                      'Warning: >1.25 may trigger inverter clipping and utility limit restrictions.'
                    )
                  : t('النطاق الهندسي المفضل في الأردن: 1.15 – 1.25.', 'Preferred range in Jordan: 1.15 – 1.25.')}
              </div>
            </label>

            <label className="block bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between font-bold text-slate-900">
                <span>{t('فاقد الحرارة الصيفية (Temp Loss)', 'Temperature Loss')}</span>
                <span dir="ltr" className="font-mono-num text-slate-800 tabular-nums">
                  {formatNumber(values.tempLossPct, 1)}%
                </span>
              </div>
              <input
                type="range"
                min={4}
                max={20}
                step={0.5}
                value={values.tempLossPct}
                onChange={(e) => update('tempLossPct', Number(e.target.value))}
                className="w-full accent-slate-800"
              />
              <div className="text-[11px] text-slate-500">
                {t(
                  `المعادلة: انخفاض ≈ ${TEMP_DERATING_REFERENCE.coeffPctPerDegC}% لكل °م فوق ${TEMP_DERATING_REFERENCE.stcTempC}°م. عند ${TEMP_DERATING_REFERENCE.jordanSummerCellMinC}–${TEMP_DERATING_REFERENCE.jordanSummerCellMaxC}°م في صيف الأردن (الأغوار/الصحراء) يصل الفقد الفوري إلى 14%–18%.`,
                  `Formula: ~${TEMP_DERATING_REFERENCE.coeffPctPerDegC}% drop per °C above ${TEMP_DERATING_REFERENCE.stcTempC}°C STC. At ${TEMP_DERATING_REFERENCE.jordanSummerCellMinC}–${TEMP_DERATING_REFERENCE.jordanSummerCellMaxC}°C in Jordan summers, peak loss reaches 14%–18%.`
                )}
              </div>
            </label>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
              <label className="block space-y-2">
                <div className="flex items-center justify-between font-bold text-slate-900">
                  <span>{t('فاقد الغبار والاتساخ (Soiling Loss)', 'Soiling / Dust Loss')}</span>
                  <span dir="ltr" className="font-mono-num text-slate-800 tabular-nums">
                    {formatNumber(values.soilingLossPct, 1)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={20}
                  step={0.5}
                  value={values.soilingLossPct}
                  onChange={(e) => update('soilingLossPct', Number(e.target.value))}
                  className="w-full accent-slate-800"
                />
              </label>
              <div className="space-y-1.5">
                <div className="flex items-center gap-1 text-[10px] font-bold text-slate-700">
                  <Sparkles className="w-3 h-3 text-amber-600" aria-hidden="true" />
                  <span>{t('اختر وتيرة الصيانة / التنظيف:', 'Select cleaning frequency:')}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SOILING_MAINTENANCE_PRESETS.map((preset) => {
                    const active = Math.abs(values.soilingLossPct - preset.lossPct) < 0.75;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => update('soilingLossPct', preset.lossPct)}
                        className={`px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer transition-colors ${
                          active
                            ? 'bg-amber-400 border-amber-500 text-slate-950'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-slate-400'
                        }`}
                      >
                        {t(preset.labelAr, preset.labelEn)} ({preset.rangeAr})
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="text-[11px] text-slate-500">
                {t(
                  'في المناطق الصناعية (مثل سحاب وماركا) قد يتجاوز فقد الاتساخ 15–20% شهرياً دون غسيل دوري.',
                  'In industrial/highway sites (Sahab, Marka), dust losses can exceed 15–20% without scheduled washing.'
                )}
              </div>
            </div>

            <label className="block bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between font-bold text-slate-900">
                <span>{t('فاقد الظلال (Shading Loss)', 'Shading Loss')}</span>
                <span dir="ltr" className="font-mono-num text-slate-800 tabular-nums">
                  {formatNumber(values.shadingLossPct, 1)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={15}
                step={0.5}
                value={values.shadingLossPct}
                onChange={(e) => update('shadingLossPct', Number(e.target.value))}
                className="w-full accent-slate-800"
              />
              <div className="text-[11px] text-slate-500">
                {t('خزانات، بارابيت، مبانٍ مجاورة، أو ظلال بين الصفوف.', 'Water tanks, parapets, adjacent buildings, or inter-row shading.')}
              </div>
            </label>

            <label className="block bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between font-bold text-slate-900">
                <span>{t('فاقد كوابل DC & AC', 'DC & AC Cable Loss')}</span>
                <span dir="ltr" className="font-mono-num text-slate-800 tabular-nums">
                  {formatNumber(values.cableLossPct, 1)}%
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                step={0.25}
                value={values.cableLossPct}
                onChange={(e) => update('cableLossPct', Number(e.target.value))}
                className="w-full accent-slate-800"
              />
              <div className="text-[11px] text-slate-500">
                {t('المعيار الأردني الموصى به: ≤ 1.5–2% DC و≤ 1% AC.', 'Target: ≤ 1.5–2% DC drop and ≤ 1% AC drop.')}
              </div>
            </label>

            <label className="block bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between font-bold text-slate-900">
                <span>{t('فاقد العاكس وعدم التطابق (Inverter)', 'Inverter & Mismatch Loss')}</span>
                <span dir="ltr" className="font-mono-num text-slate-800 tabular-nums">
                  {formatNumber(values.inverterLossPct, 1)}%
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={6}
                step={0.25}
                value={values.inverterLossPct}
                onChange={(e) => update('inverterLossPct', Number(e.target.value))}
                className="w-full accent-slate-800"
              />
              <div className="text-[11px] text-slate-500">
                {t('يشمل كفاءة العاكس الأوروبية (97–98.5%) وMismatch.', 'Includes Euro inverter efficiency (97–98.5%) and mismatch.')}
              </div>
            </label>

            <label className="block bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between font-bold text-slate-900">
                <span>{t('التدهور السنوي (Degradation)', 'Annual Degradation')}</span>
                <span dir="ltr" className="font-mono-num text-slate-800 tabular-nums">
                  {formatNumber(values.degradationPctPerYr, 2)}%/yr
                </span>
              </div>
              <input
                type="range"
                min={0.35}
                max={0.8}
                step={0.05}
                value={values.degradationPctPerYr}
                onChange={(e) => update('degradationPctPerYr', Number(e.target.value))}
                className="w-full accent-slate-800"
              />
              <div className="text-[11px] text-slate-500">
                {t('القيمة القياسية بعد السنة الأولى: 0.40%–0.55%/سنة لألواح معتمدة بشهادات IEC 61215/61730.', 'Standard after year 1: 0.40%–0.55%/yr for IEC 61215/61730 certified modules.')}
              </div>
            </label>
          </div>

          {/* Core Engineering Formula Readout */}
          <div className="bg-slate-900 text-slate-100 rounded-xl p-4 space-y-2 text-xs">
            <div className="font-bold text-amber-300 flex items-center gap-1.5">
              <ThermometerSun className="w-4 h-4" aria-hidden="true" />
              <span>{t('المعادلات الهندسية المستخدمة في الحساب', 'Core Engineering Equations')}</span>
            </div>
            <div dir="ltr" className="font-mono-num text-[11px] text-slate-200 space-y-1">
              <div>PR = (1 - L_temp) × (1 - L_soil) × (1 - L_shade) × (1 - L_cable) × (1 - L_inv) = {formatNumber(computedPr, 3)}</div>
              <div>ΔP_temp = -0.35%/°C × (T_cell - 25°C) → @ 70°C cell: -15.8% peak power drop</div>
              <div>E_daily (kWh) = P_sys (kWp) × PSH × PR = {formatNumber(systemSizeKwp, 1)} × {formatNumber(values.psh, 2)} × {formatNumber(computedPr, 3)} = {formatNumber(systemSizeKwp * estDailyKwhPerKwp, 1)} kWh/day</div>
              <div>E_year(n) = E_year(1) × (1 - {formatNumber(values.degradationPctPerYr / 100, 4)})^(n - 1)</div>
            </div>
          </div>

          {/* Mandatory 3D Shading Warning */}
          <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-amber-950 leading-relaxed">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <strong>{t('تحذير هندسي إلزامي (التظليل الجزئي): ', 'Mandatory Shading Warning: ')}</strong>
              {t(SHADING_3D_WARNING_AR, SHADING_3D_WARNING_EN)}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={() =>
                setValues({
                  ...DEFAULT_EDITABLE_ASSUMPTIONS,
                  psh: initialPsh,
                })
              }
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('استعادة الافتراضي', 'Reset Defaults')}</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 hover:border-slate-900 cursor-pointer"
              >
                {t('إغلاق', 'Close')}
              </button>
              {onApply && (
                <button
                  type="button"
                  onClick={() => {
                    onApply(values, computedPr);
                    onClose();
                  }}
                  className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-xs font-extrabold text-slate-950 cursor-pointer"
                >
                  {t('تطبيق المعاملات على النتيجة', 'Apply Parameters')}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EditableAssumptionsModal;
