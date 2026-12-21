import React, { useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Check,
  FileSpreadsheet,
  Sparkles,
  ThermometerSun,
} from 'lucide-react';
import {
  SHADING_3D_WARNING_AR,
  SHADING_3D_WARNING_EN,
  SOILING_MAINTENANCE_PRESETS,
} from '../constants/engineeringDisclaimer';
import { useLanguage } from '../context/LanguageContext';
import type {
  CleaningPresetId,
  SavedProjectSector,
  SummerHeatZoneId,
} from '../utils/savedProjectsStorage';
import { formatJod, formatNumber } from '../utils/calculatorEngine';
import { NeutralRfpModal } from './NeutralRfpModal';

export interface SummerHeatZoneOption {
  id: SummerHeatZoneId;
  labelAr: string;
  labelEn: string;
  cellTempRangeAr: string;
  cellTempRangeEn: string;
  peakLossPct: number;
  annualTempLossPct: number;
  examplesAr: string;
  examplesEn: string;
}

export const SUMMER_HEAT_ZONE_OPTIONS: SummerHeatZoneOption[] = [
  {
    id: 'mild_highlands',
    labelAr: 'مرتفعات معتدلة',
    labelEn: 'Mild Highlands',
    cellTempRangeAr: '55–60°م',
    cellTempRangeEn: '55–60°C',
    peakLossPct: 11,
    annualTempLossPct: 6,
    examplesAr: 'عجلون · السلط · جرش',
    examplesEn: 'Ajloun · Salt · Jerash',
  },
  {
    id: 'standard_urban',
    labelAr: 'حرارة مدنية قياسية',
    labelEn: 'Standard Urban',
    cellTempRangeAr: '65°م',
    cellTempRangeEn: '65°C',
    peakLossPct: 14,
    annualTempLossPct: 8,
    examplesAr: 'عمّان · إربد · الزرقاء · مأدبا',
    examplesEn: 'Amman · Irbid · Zarqa · Madaba',
  },
  {
    id: 'hot_valley_desert',
    labelAr: 'أغوار / مناطق صحراوية',
    labelEn: 'Hot Valley / Desert',
    cellTempRangeAr: '70–75°م',
    cellTempRangeEn: '70–75°C',
    peakLossPct: 17.5,
    annualTempLossPct: 12,
    examplesAr: 'العقبة · الأغوار · معان · المفرق',
    examplesEn: 'Aqaba · Jordan Valley · Ma\'an · Mafraq',
  },
];

export function computeEnvironmentalYieldFactor(
  cleaningPreset: CleaningPresetId,
  heatZone: SummerHeatZoneId
): {
  soilingLossPct: number;
  annualTempLossPct: number;
  peakTempLossPct: number;
  multiplier: number;
  deltaPct: number;
} {
  const soiling =
    SOILING_MAINTENANCE_PRESETS.find((p) => p.id === cleaningPreset)?.lossPct ?? 4;
  const heat =
    SUMMER_HEAT_ZONE_OPTIONS.find((z) => z.id === heatZone) ?? SUMMER_HEAT_ZONE_OPTIONS[1];
  const baseFactor = (1 - 0.04) * (1 - 0.08);
  const currentFactor = (1 - soiling / 100) * (1 - heat.annualTempLossPct / 100);
  const multiplier = Math.max(0.68, Math.min(1.08, currentFactor / baseFactor));
  return {
    soilingLossPct: soiling,
    annualTempLossPct: heat.annualTempLossPct,
    peakTempLossPct: heat.peakLossPct,
    multiplier,
    deltaPct: (multiplier - 1) * 100,
  };
}

interface EnvironmentalDeratingQuickCardsProps {
  cleaningPreset: CleaningPresetId;
  heatZone: SummerHeatZoneId;
  onChangeCleaning: (preset: CleaningPresetId) => void;
  onChangeHeatZone: (zone: SummerHeatZoneId) => void;
  onSaveProject?: () => void;
  justSaved?: boolean;
  compact?: boolean;
  /** Optional baseline metrics for live Before vs. After Yield, Savings & Payback display + RFP export */
  baselineAnnualKwh?: number;
  baselineAnnualSavingsJod?: number;
  baselineCapexJod?: number;
  baselinePaybackYears?: number | null;
  rfpContext?: {
    sector: SavedProjectSector;
    governorateNameAr: string;
    systemSizeKwp: number;
    includesBatteryDefault?: boolean;
  };
}

export const EnvironmentalDeratingQuickCards: React.FC<EnvironmentalDeratingQuickCardsProps> = ({
  cleaningPreset,
  heatZone,
  onChangeCleaning,
  onChangeHeatZone,
  onSaveProject,
  justSaved = false,
  compact = false,
  baselineAnnualKwh,
  baselineAnnualSavingsJod,
  baselineCapexJod,
  baselinePaybackYears,
  rfpContext,
}) => {
  const { t, dir } = useLanguage();
  const [showRfpModal, setShowRfpModal] = useState(false);
  const impact = computeEnvironmentalYieldFactor(cleaningPreset, heatZone);

  const hasBaseline = typeof baselineAnnualKwh === 'number' && baselineAnnualKwh > 0;
  const adjustedAnnualKwh = hasBaseline
    ? Math.round(baselineAnnualKwh * impact.multiplier)
    : 0;
  const kwhDelta = hasBaseline ? adjustedAnnualKwh - Math.round(baselineAnnualKwh) : 0;

  const hasSavings =
    typeof baselineAnnualSavingsJod === 'number' && baselineAnnualSavingsJod > 0;
  const adjustedSavingsJod = hasSavings
    ? Math.round(baselineAnnualSavingsJod * impact.multiplier)
    : 0;

  const adjustedPaybackYears =
    typeof baselineCapexJod === 'number' && baselineCapexJod > 0 && adjustedSavingsJod > 0
      ? Number((baselineCapexJod / adjustedSavingsJod).toFixed(1))
      : baselinePaybackYears !== undefined && baselinePaybackYears !== null && impact.multiplier > 0
        ? Number((baselinePaybackYears / impact.multiplier).toFixed(1))
        : null;

  return (
    <>
      <div
        dir={dir}
        className={`bg-white border border-slate-200 rounded-2xl ${compact ? 'p-4 space-y-3' : 'p-4 sm:p-5 space-y-4'}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <h3 className="font-display text-sm font-extrabold text-slate-900">
              {t(
                'ظروف الموقع الميدانية (الغبار وحرارة الصيف)',
                'Field Site Conditions (Soiling & Summer Heat)'
              )}
            </h3>
            <p className="text-[11px] text-slate-500">
              {t(
                'عدّل وتيرة التنظيف والمنطقة الحرارية لمعاينة أثرها الفوري على الإنتاج والوفورات وفترة الاسترداد',
                'Adjust cleaning frequency and summer heat zone to inspect live yield, savings, and payback impact'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold tabular-nums border ${
                impact.deltaPct >= -0.2
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : impact.deltaPct >= -8
                    ? 'bg-amber-50 border-amber-300 text-amber-900'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {t('الأثر على الإنتاج:', 'Yield Impact:')}{' '}
              <span dir="ltr" className="font-mono-num">
                {impact.deltaPct >= 0 ? '+' : ''}
                {formatNumber(impact.deltaPct, 1)}%
              </span>
            </span>

            {rfpContext && (
              <button
                type="button"
                onClick={() => setShowRfpModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-extrabold border border-amber-400 bg-amber-50 hover:bg-amber-100 text-amber-950 transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                <span>{t('تصدير RFP محايد PDF', 'Export Neutral RFP')}</span>
              </button>
            )}

            {onSaveProject && (
              <button
                type="button"
                onClick={onSaveProject}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-extrabold border transition-colors cursor-pointer ${
                  justSaved
                    ? 'bg-emerald-600 border-emerald-700 text-white'
                    : 'bg-slate-900 border-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                {justSaved ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t('تم الحفظ للمقارنة', 'Saved!')}</span>
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                    <span>{t('حفظ المشروع للمقارنة', 'Save to Compare')}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {/* Cleaning Frequency */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
              <span>{t('وتيرة التنظيف (فقد الغبار)', 'Cleaning Frequency (Soiling)')}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {SOILING_MAINTENANCE_PRESETS.map((preset) => {
                const active = cleaningPreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onChangeCleaning(preset.id)}
                    className={`p-2.5 rounded-xl border text-start transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-50 border-amber-500 ring-1 ring-amber-400'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <div className="text-[11px] font-extrabold text-slate-900 leading-tight">
                      {t(preset.labelAr.split('/')[0].trim(), preset.labelEn.split('/')[0].trim())}
                    </div>
                    <div dir="ltr" className="font-mono-num text-[11px] font-bold text-amber-800 mt-1">
                      -{preset.rangeAr}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Summer Heat Zone */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <ThermometerSun className="w-3.5 h-3.5 text-rose-600" aria-hidden="true" />
              <span>{t('منطقة حرارة الصيف (معامل −0.35%/°م)', 'Summer Heat Zone (−0.35%/°C)')}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {SUMMER_HEAT_ZONE_OPTIONS.map((zone) => {
                const active = heatZone === zone.id;
                return (
                  <button
                    key={zone.id}
                    type="button"
                    onClick={() => onChangeHeatZone(zone.id)}
                    className={`p-2.5 rounded-xl border text-start transition-colors cursor-pointer ${
                      active
                        ? 'bg-rose-50/70 border-rose-400 ring-1 ring-rose-300'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <div className="text-[11px] font-extrabold text-slate-900 leading-tight">
                      {t(zone.labelAr, zone.labelEn)}
                    </div>
                    <div dir="ltr" className="font-mono-num text-[10px] font-bold text-rose-700 mt-1">
                      {t(zone.cellTempRangeAr, zone.cellTempRangeEn)} · -{zone.peakLossPct}%
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live Before vs. After Yield, Savings & Payback Strip */}
        {hasBaseline && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-slate-200 text-[11px]">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
              <div className="text-slate-500">{t('الإنتاج الأساسي (قبل التعديل)', 'Baseline Yield (Before)')}</div>
              <div dir="ltr" className="font-mono-num text-sm font-extrabold text-slate-800 tabular-nums mt-0.5">
                {formatNumber(Math.round(baselineAnnualKwh), 0)} kWh
              </div>
            </div>
            <div
              className={`rounded-xl p-2.5 border ${
                kwhDelta < -100
                  ? 'bg-amber-50/80 border-amber-300'
                  : 'bg-emerald-50/70 border-emerald-200'
              }`}
            >
              <div className="text-slate-600">{t('الإنتاج الفعلي (بعد الغبار والحرارة)', 'Adjusted Yield (After)')}</div>
              <div dir="ltr" className="font-mono-num text-sm font-extrabold text-slate-900 tabular-nums mt-0.5">
                {formatNumber(adjustedAnnualKwh, 0)} kWh
              </div>
              {kwhDelta !== 0 && (
                <div
                  dir="ltr"
                  className={`font-mono-num text-[10px] font-bold ${kwhDelta < 0 ? 'text-rose-700' : 'text-emerald-700'}`}
                >
                  {kwhDelta > 0 ? '+' : ''}
                  {formatNumber(kwhDelta, 0)} kWh/yr
                </div>
              )}
            </div>
            {hasSavings && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                <div className="text-slate-500">{t('التوفير السنوي المعدّل', 'Adjusted Savings/yr')}</div>
                <div dir="ltr" className="font-mono-num text-sm font-extrabold text-emerald-800 tabular-nums mt-0.5">
                  {formatJod(adjustedSavingsJod)} JOD
                </div>
                <div className="text-[10px] text-slate-500">
                  {t('أساسي:', 'Base:')} {formatJod(Math.round(baselineAnnualSavingsJod!))}
                </div>
              </div>
            )}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5">
              <div className="text-slate-500">{t('فترة الاسترداد المعدّلة', 'Adjusted Payback')}</div>
              <div dir="ltr" className="font-mono-num text-sm font-extrabold text-slate-900 tabular-nums mt-0.5">
                {adjustedPaybackYears !== null ? `${formatNumber(adjustedPaybackYears, 1)} yrs` : '—'}
              </div>
              {baselinePaybackYears !== null && baselinePaybackYears !== undefined && (
                <div className="text-[10px] text-slate-500">
                  {t('أساسي:', 'Base:')} {formatNumber(baselinePaybackYears, 1)} yrs
                </div>
              )}
            </div>
          </div>
        )}

        <div className="bg-amber-50/70 border border-amber-200 rounded-xl px-3 py-2 flex items-start gap-2 text-[11px] text-amber-950 leading-relaxed">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong>{t('تحذير التظليل: ', 'Shading Notice: ')}</strong>
            {t(SHADING_3D_WARNING_AR, SHADING_3D_WARNING_EN)}
          </span>
        </div>
      </div>

      {rfpContext && (
        <NeutralRfpModal
          isOpen={showRfpModal}
          onClose={() => setShowRfpModal(false)}
          data={{
            sector: rfpContext.sector,
            governorateNameAr: rfpContext.governorateNameAr,
            systemSizeKwp: rfpContext.systemSizeKwp,
            adjustedAnnualYieldKwh: hasBaseline ? adjustedAnnualKwh : Math.round(rfpContext.systemSizeKwp * 1650 * impact.multiplier),
            soilingLossPct: impact.soilingLossPct,
            peakTempLossPct: impact.peakTempLossPct,
            includesBatteryDefault: rfpContext.includesBatteryDefault,
          }}
        />
      )}
    </>
  );
};

export default EnvironmentalDeratingQuickCards;
