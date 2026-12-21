import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  Cpu,
  Download,
  FileSpreadsheet,
  Printer,
  ShieldAlert,
  Wind,
  Wrench,
  X,
  Zap,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BrandLogo } from '../BrandLogo';
import { formatJod, formatNumber } from '../../utils/calculatorEngine';
import {
  ENTERPRISE_AZIMUTH_OPTIONS,
  ENTERPRISE_ROOF_TYPES,
  ENTERPRISE_SHADING_OPTIONS,
  ENTERPRISE_SHIFT_PATTERNS,
  type EmrcComplianceAnalysis,
  type EnterpriseSensitivityResult,
  type PowerQualityAnalysis,
  type RoofAndWindAnalysis,
  type ScfAssessment,
  type TransformerLimitAnalysis,
  parseHourlyConsumptionCsv,
} from '../../utils/enterpriseSolarAnalysis';
import type {
  EnterpriseAzimuthPresetId,
  EnterpriseBandLevelId,
  EnterpriseRoofTypeId,
  EnterpriseShadingLevelId,
  EnterpriseShiftPatternId,
  EnterpriseViewMode,
  ExistingCapBankId,
  HourlyCsvSummary,
} from '../../utils/visitorFlowStorage';

/* -------------------------------------------------------------------------- */
/* 1. Visitor vs Specialist Engineer View Mode Toggle                         */
/* -------------------------------------------------------------------------- */

interface EnterpriseViewModeToggleProps {
  sectorLabelAr: string;
  viewMode: EnterpriseViewMode;
  onChange: (mode: EnterpriseViewMode) => void;
}

export const EnterpriseViewModeToggle: React.FC<EnterpriseViewModeToggleProps> = ({
  sectorLabelAr,
  viewMode,
  onChange,
}) => {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-extrabold text-slate-900">
          مسار العرض داخل {sectorLabelAr}
        </div>
        <span className="text-[11px] font-semibold text-slate-500">
          يمكنك التبديل في أي وقت دون فقدان البيانات
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="tablist" aria-label="اختر مسار العرض">
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'visitor'}
          onClick={() => onChange('visitor')}
          className={`text-right p-3.5 rounded-xl border transition-colors cursor-pointer flex items-start gap-3 ${
            viewMode === 'visitor'
              ? 'bg-amber-50/80 border-2 border-amber-500 text-slate-950'
              : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400'
          }`}
        >
          <Briefcase
            className={`w-5 h-5 shrink-0 mt-0.5 ${
              viewMode === 'visitor' ? 'text-amber-700' : 'text-slate-500'
            }`}
            aria-hidden="true"
          />
          <div className="space-y-0.5">
            <div className="text-xs sm:text-sm font-extrabold">
              صاحب المنشأة / الزائر (ملخص تنفيذي)
            </div>
            <div className="text-[11px] text-slate-600 leading-relaxed">
              لغة أعمال واضحة: خفض تكاليف التشغيل (OPEX)، العائد، التمويل، وخطوات البدء.
            </div>
          </div>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'engineer'}
          onClick={() => onChange('engineer')}
          className={`text-right p-3.5 rounded-xl border transition-colors cursor-pointer flex items-start gap-3 ${
            viewMode === 'engineer'
              ? 'bg-slate-900 border-2 border-slate-900 text-white'
              : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400'
          }`}
        >
          <Wrench
            className={`w-5 h-5 shrink-0 mt-0.5 ${
              viewMode === 'engineer' ? 'text-amber-400' : 'text-slate-500'
            }`}
            aria-hidden="true"
          />
          <div className="space-y-0.5">
            <div className="text-xs sm:text-sm font-extrabold">
              قسم المهندسين المختصين (تدقيق فني كامل)
            </div>
            <div
              className={`text-[11px] leading-relaxed ${
                viewMode === 'engineer' ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              80%×kVA×PF، PF الجديد وبنك المكثفات، THD/IEEE 519، الرياح، ومخطط العنكبوت والمراجع.
            </div>
          </div>
        </button>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Shift Pattern, Roof Type, Azimuth & Shading Selectors                   */
/* -------------------------------------------------------------------------- */

interface EnterpriseShiftPatternSelectorProps {
  value: EnterpriseShiftPatternId;
  sector: 'commercial' | 'industrial';
  onChange: (next: EnterpriseShiftPatternId) => void;
}

export const EnterpriseShiftPatternSelector: React.FC<EnterpriseShiftPatternSelectorProps> = ({
  value,
  sector,
  onChange,
}) => {
  const options =
    sector === 'industrial'
      ? ENTERPRISE_SHIFT_PATTERNS
      : ENTERPRISE_SHIFT_PATTERNS.slice(0, 4);

  return (
    <div className="space-y-2.5">
      <div className="text-xs font-extrabold text-slate-900">
        نمط التشغيل والورديات (Load Profile)
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {options.map((shift) => {
          const active = shift.id === value;
          const pct =
            sector === 'industrial'
              ? shift.industrialSelfConsumptionPct
              : shift.commercialSelfConsumptionPct;
          return (
            <button
              key={shift.id}
              type="button"
              onClick={() => onChange(shift.id)}
              className={`text-right p-3.5 rounded-xl border transition-colors cursor-pointer ${
                active
                  ? 'bg-amber-50/70 border-2 border-amber-500 text-slate-950'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-extrabold">{shift.labelAr}</span>
                <span className="font-mono-num text-[11px] font-bold text-emerald-700 whitespace-nowrap">
                  SCF ~{pct}%
                </span>
              </div>
              <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                {shift.hoursDescAr}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};

interface EnterpriseRoofTypeSelectorProps {
  value: EnterpriseRoofTypeId;
  sector?: 'commercial' | 'industrial';
  onChange: (next: EnterpriseRoofTypeId) => void;
}

export const EnterpriseRoofTypeSelector: React.FC<EnterpriseRoofTypeSelectorProps> = ({
  value,
  sector = 'commercial',
  onChange,
}) => {
  const options =
    sector === 'commercial'
      ? ENTERPRISE_ROOF_TYPES.filter((r) =>
          ['flat_concrete', 'sandwich_panel', 'tile_roof', 'metal_sheet'].includes(r.id)
        )
      : ENTERPRISE_ROOF_TYPES.filter((r) =>
          ['flat_concrete', 'sandwich_panel', 'tile_roof', 'metal_sheet', 'open_land'].includes(r.id)
        );

  return (
    <div className="space-y-2.5">
      <div className="text-xs font-extrabold text-slate-900">
        نوع السطح أو مساحة التركيب (Structural Type)
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {options.map((rt) => {
          const active = rt.id === value;
          return (
            <button
              key={rt.id}
              type="button"
              onClick={() => onChange(rt.id)}
              className={`text-right p-3.5 rounded-xl border transition-colors cursor-pointer ${
                active
                  ? 'bg-amber-50/70 border-2 border-amber-500 text-slate-950'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400'
              }`}
            >
              <div className="text-xs sm:text-sm font-extrabold">{rt.labelAr}</div>
              <div className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                {rt.summaryAr}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

interface EnterpriseAzimuthAndShadingBarProps {
  azimuthPreset: EnterpriseAzimuthPresetId;
  shadingLevel: EnterpriseShadingLevelId;
  onChange: (patch: {
    azimuthPreset?: EnterpriseAzimuthPresetId;
    shadingLevel?: EnterpriseShadingLevelId;
  }) => void;
}

export const EnterpriseAzimuthAndShadingBar: React.FC<EnterpriseAzimuthAndShadingBarProps> = ({
  azimuthPreset,
  shadingLevel,
  onChange,
}) => {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-slate-800">اتجاه السطح (Azimuth)</span>
          <select
            value={azimuthPreset}
            onChange={(e) =>
              onChange({ azimuthPreset: e.target.value as EnterpriseAzimuthPresetId })
            }
            className="w-full px-3.5 py-2.5 text-sm font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            {ENTERPRISE_AZIMUTH_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.labelAr} — {opt.noteAr}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-bold text-slate-800">حالة الظلال على السطح</span>
          <select
            value={shadingLevel}
            onChange={(e) =>
              onChange({ shadingLevel: e.target.value as EnterpriseShadingLevelId })
            }
            className="w-full px-3.5 py-2.5 text-sm font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            {ENTERPRISE_SHADING_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.labelAr}
              </option>
            ))}
          </select>
        </label>
      </div>

      {shadingLevel === 'heavy' && (
        <div className="bg-rose-50 border border-rose-300 rounded-xl p-3 text-xs text-rose-950 font-semibold">
          تحذير حرج: السطح المحدد يعاني من ظلال كثيفة وقد يكون غير مناسب لتركيب الألواح الشمسية. يُنصح باختيار موقع بديل أو استخدام نظام أرضي (Ground Mount) / مظلات مكشوفة.
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Optional Hourly CSV Consumption Upload                                  */
/* -------------------------------------------------------------------------- */

interface HourlyCsvUploadBoxProps {
  summary?: HourlyCsvSummary | null;
  onParsed: (summary: HourlyCsvSummary) => void;
  onClear: () => void;
}

export const HourlyCsvUploadBox: React.FC<HourlyCsvUploadBoxProps> = ({
  summary,
  onParsed,
  onClear,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.csv') && !file.name.toLowerCase().endsWith('.txt')) {
      setErrorMsg('يرجى اختيار ملف بصيغة CSV أو TXT يحتوي على قراءات الاستهلاك الساعية.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const result = parseHourlyConsumptionCsv(text, file.name);
      if (result.ok) {
        setErrorMsg(null);
        onParsed(result.summary);
      } else {
        setErrorMsg(result.errorAr);
      }
    };
    reader.onerror = () => {
      setErrorMsg('تعذر قراءة الملف محلياً. يرجى المحاولة بملف آخر.');
    };
    reader.readAsText(file, 'utf-8');
  };

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
            <FileSpreadsheet className="w-4 h-4 text-amber-700" aria-hidden="true" />
            <span>استيراد ملف الاستهلاك الساعي (CSV — اختياري)</span>
          </div>
          <p className="text-[11px] text-slate-600">
            يُقرأ محلياً داخل متصفحك لتحديث الاستهلاك الشهري والذروة والحصة النهارية تلقائياً.
          </p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept=".csv,.txt,text/csv"
          onChange={handleFile}
          className="hidden"
        />

        <div className="flex items-center gap-2">
          {summary && (
            <button
              type="button"
              onClick={onClear}
              aria-label="إزالة ملف الاستهلاك"
              className="inline-flex items-center gap-1 px-2.5 py-2 text-[11px] font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>مسح</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              const rows = ['hour,load_kw'];
              for (let h = 0; h < 24; h++) {
                const kw = h >= 9 && h <= 16 ? 85 : h >= 7 && h <= 20 ? 50 : 22;
                rows.push(`${String(h).padStart(2, '0')}:00,${kw}`);
              }
              const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'shamsna-hourly-load-template.csv';
              a.click();
              URL.revokeObjectURL(url);
            }}
            className="inline-flex items-center gap-1 min-h-[40px] px-3 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-300 hover:border-slate-900 rounded-xl cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
            <span>قالب CSV</span>
          </button>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 text-xs font-extrabold text-slate-900 bg-white border border-slate-300 hover:border-amber-500 rounded-xl cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-amber-700" aria-hidden="true" />
            <span>{summary ? 'تحديث CSV' : 'استيراد CSV'}</span>
          </button>
        </div>
      </div>

      {summary && (
        <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div>
            <div className="text-[10px] text-emerald-800">الملف</div>
            <div className="font-bold text-slate-900 truncate">{summary.fileName}</div>
          </div>
          <div>
            <div className="text-[10px] text-emerald-800">الاستهلاك الشهري</div>
            <div className="font-mono-num font-extrabold text-emerald-900 tabular-nums">
              {formatNumber(summary.estimatedMonthlyKwh, 0)} kWh
            </div>
          </div>
          <div>
            <div className="text-[10px] text-emerald-800">أعلى ذروة</div>
            <div className="font-mono-num font-extrabold text-slate-900 tabular-nums">
              {formatNumber(summary.peakKw, 1)} kW
            </div>
          </div>
          <div>
            <div className="text-[10px] text-emerald-800">الحصة النهارية</div>
            <div className="font-mono-num font-extrabold text-slate-900 tabular-nums">
              {summary.daytimeSharePct !== null ? `${summary.daytimeSharePct}%` : `${summary.rowCount} صف`}
            </div>
          </div>
        </div>
      )}

      {errorMsg && <p className="text-xs font-semibold text-amber-900">{errorMsg}</p>}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. Specialist Engineer Inputs Bar                                          */
/* -------------------------------------------------------------------------- */

interface EnterpriseEngineeringInputsBarProps {
  sector: 'commercial' | 'industrial';
  transformerKva: number;
  transformerCount?: number;
  powerFactor: number;
  existingCapBank?: ExistingCapBankId;
  inductiveLoadBand?: EnterpriseBandLevelId;
  hasVfdOrInductionLoads: boolean;
  onChange: (patch: {
    transformerKva?: number;
    transformerCount?: number;
    powerFactor?: number;
    existingCapBank?: ExistingCapBankId;
    inductiveLoadBand?: EnterpriseBandLevelId;
    hasVfdOrInductionLoads?: boolean;
  }) => void;
}

export const EnterpriseEngineeringInputsBar: React.FC<EnterpriseEngineeringInputsBarProps> = ({
  sector,
  transformerKva,
  transformerCount = 1,
  powerFactor,
  existingCapBank = 'none',
  inductiveLoadBand = 'medium',
  hasVfdOrInductionLoads,
  onChange,
}) => {
  const maxAllowed = Math.round(transformerKva * transformerCount * 0.8 * powerFactor);

  return (
    <div className="bg-slate-900 text-white rounded-2xl p-5 space-y-4">
      <div className="flex items-center gap-2 text-amber-400">
        <Cpu className="w-4 h-4 shrink-0" aria-hidden="true" />
        <div className="text-xs sm:text-sm font-extrabold">
          مدخلات الفحص الكهربائي وجودة الطاقة (قسم المهندسين المختصين)
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        <label className="block space-y-1.5">
          <span className="text-[11px] font-bold text-slate-200">
            سعة المحول الرئيسي (kVA)
          </span>
          <input
            type="number"
            min={25}
            max={15000}
            step={25}
            value={transformerKva}
            onChange={(e) =>
              onChange({ transformerKva: Math.max(25, Number(e.target.value) || 25) })
            }
            className="w-full px-3 py-2 font-mono-num text-sm font-extrabold text-slate-950 bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400 tabular-nums"
          />
          <span className="block text-[10px] text-amber-300">
            الحد (80% × kVA × PF) = {formatNumber(maxAllowed, 0)} kW AC
          </span>
        </label>

        {sector === 'industrial' && (
          <label className="block space-y-1.5">
            <span className="text-[11px] font-bold text-slate-200">عدد المحولات</span>
            <input
              type="number"
              min={1}
              max={10}
              value={transformerCount}
              onChange={(e) =>
                onChange({ transformerCount: Math.max(1, Math.min(10, Math.round(Number(e.target.value) || 1))) })
              }
              className="w-full px-3 py-2 font-mono-num text-sm font-extrabold text-slate-950 bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400 tabular-nums"
            />
            <span className="block text-[10px] text-slate-300">
              إجمالي السعة: {formatNumber(transformerKva * transformerCount, 0)} kVA
            </span>
          </label>
        )}

        <label className="block space-y-1.5">
          <span className="text-[11px] font-bold text-slate-200">
            معامل القدرة الحالي (Power Factor)
          </span>
          <input
            type="number"
            min={0.5}
            max={0.99}
            step={0.01}
            value={powerFactor}
            onChange={(e) =>
              onChange({
                powerFactor: Math.max(0.5, Math.min(0.99, Number(e.target.value) || 0.92)),
              })
            }
            className="w-full px-3 py-2 font-mono-num text-sm font-extrabold text-slate-950 bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400 tabular-nums"
          />
          <span
            className={`block text-[10px] font-semibold ${
              powerFactor < 0.92 ? 'text-rose-300' : 'text-emerald-300'
            }`}
          >
            {powerFactor < 0.92 ? 'أقل من 0.92 — خطر غرامات kVARh' : 'ضمن الحد المقبول (≥ 0.92)'}
          </span>
        </label>

        {sector === 'industrial' && (
          <>
            <label className="block space-y-1.5">
              <span className="text-[11px] font-bold text-slate-200">وجود بنوك مكثفات حالية</span>
              <select
                value={existingCapBank}
                onChange={(e) =>
                  onChange({ existingCapBank: e.target.value as ExistingCapBankId })
                }
                className="w-full px-3 py-2 text-xs font-extrabold text-slate-950 bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400"
              >
                <option value="auto">نعم — أوتوماتيكي (APFC)</option>
                <option value="manual">نعم — يدوي</option>
                <option value="none">لا يوجد بنك مكثفات</option>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-[11px] font-bold text-slate-200">نسبة الأحمال الحثية (محركات/أفران)</span>
              <select
                value={inductiveLoadBand}
                onChange={(e) =>
                  onChange({ inductiveLoadBand: e.target.value as EnterpriseBandLevelId })
                }
                className="w-full px-3 py-2 text-xs font-extrabold text-slate-950 bg-white rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-400"
              >
                <option value="low">منخفضة (&lt; 30%)</option>
                <option value="medium">متوسطة (30–60%)</option>
                <option value="high">عالية جداً (&gt; 60%)</option>
              </select>
            </label>
          </>
        )}

        <div className="space-y-1.5">
          <span className="block text-[11px] font-bold text-slate-200">
            مغيرات سرعة / أفران حثية (VFDs / THD)
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onChange({ hasVfdOrInductionLoads: true })}
              className={`py-2 px-2 rounded-xl text-xs font-extrabold border cursor-pointer ${
                hasVfdOrInductionLoads
                  ? 'bg-amber-400 text-slate-950 border-amber-400'
                  : 'bg-slate-800 text-slate-200 border-slate-700'
              }`}
            >
              نعم توجد
            </button>
            <button
              type="button"
              onClick={() => onChange({ hasVfdOrInductionLoads: false })}
              className={`py-2 px-2 rounded-xl text-xs font-extrabold border cursor-pointer ${
                !hasVfdOrInductionLoads
                  ? 'bg-emerald-500 text-slate-950 border-emerald-500'
                  : 'bg-slate-800 text-slate-200 border-slate-700'
              }`}
            >
              لا توجد
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. Engineer Technical Audit Card                                           */
/* -------------------------------------------------------------------------- */

interface EnterpriseTechnicalAuditCardProps {
  scf: ScfAssessment;
  transformer: TransformerLimitAnalysis;
  powerQuality: PowerQualityAnalysis;
  roofAndWind: RoofAndWindAnalysis;
  emrc: EmrcComplianceAnalysis;
}

export const EnterpriseTechnicalAuditCard: React.FC<EnterpriseTechnicalAuditCardProps> = ({
  scf,
  transformer,
  powerQuality,
  roofAndWind,
  emrc,
}) => {
  const barPct = Math.min(100, Math.max(4, transformer.utilizationPct));
  const barColor =
    transformer.status === 'exceeded'
      ? 'bg-rose-500'
      : transformer.status === 'warning'
        ? 'bg-amber-500'
        : 'bg-emerald-500';

  return (
    <div className="bg-white border-2 border-slate-900 rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
        <div className="space-y-0.5">
          <div className="text-[11px] font-bold text-amber-800">
            تقرير تدقيق المهندسين المختصين
          </div>
          <h3 className="font-display text-lg font-extrabold text-slate-900">
            SCF، حدود المحول (80%×kVA×PF)، جودة القدرة، الأحمال الإنشائية، وEMRC
          </h3>
        </div>
      </div>

      {/* SCF Assessment */}
      <div
        className={`p-3.5 rounded-xl border text-xs space-y-1 ${
          scf.grade === 'excellent'
            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
            : scf.grade === 'good'
              ? 'bg-amber-50/70 border-amber-200 text-amber-950'
              : 'bg-rose-50/70 border-rose-200 text-rose-950'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 font-extrabold">
          <span>معامل الاستهلاك الذاتي: {scf.labelAr} ({scf.scfPct}%)</span>
          <span>الاسترداد النموذجي: {scf.paybackBandAr}</span>
        </div>
        <p className="leading-relaxed opacity-90">{scf.recommendationAr}</p>
      </div>

      {/* Transformer 80% × kVA × PF Check */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-amber-700" aria-hidden="true" />
            <span>
              فحص المحول ({transformer.totalTransformerKva} kVA × 0.8 × {transformer.powerFactor.toFixed(2)})
            </span>
          </div>
          <span
            className={`font-mono-num font-extrabold tabular-nums ${
              transformer.status === 'exceeded'
                ? 'text-rose-700'
                : transformer.status === 'warning'
                  ? 'text-amber-700'
                  : 'text-emerald-700'
            }`}
          >
            {transformer.requestedAcKw} / {transformer.maxAllowedSolarKw} kW AC ({transformer.utilizationPct}%)
          </span>
        </div>

        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${barColor}`}
            style={{ width: `${barPct}%` }}
          />
        </div>

        <p
          className={`text-xs leading-relaxed p-3 rounded-xl border ${
            transformer.status === 'exceeded'
              ? 'bg-rose-50 border-rose-200 text-rose-950'
              : transformer.status === 'warning'
                ? 'bg-amber-50 border-amber-200 text-amber-950'
                : 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
          }`}
        >
          <strong>{transformer.headlineAr}:</strong> {transformer.detailAr}
        </p>
      </div>

      {/* Power Quality (PF_new + Q_c + Harmonics/THD) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs">
        <div
          className={`rounded-xl p-4 border space-y-1.5 ${
            powerQuality.hasPfPenaltyRisk || powerQuality.postSolarPfRisk
              ? 'bg-rose-50/80 border-rose-200 text-rose-950'
              : 'bg-slate-50 border-slate-200 text-slate-800'
          }`}
        >
          <div className="font-extrabold flex items-center gap-1.5">
            {powerQuality.hasPfPenaltyRisk || powerQuality.postSolarPfRisk ? (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
            )}
            <span>{powerQuality.pfStatusAr}</span>
          </div>
          <p className="leading-relaxed opacity-90">{powerQuality.pfRecommendationAr}</p>
          {powerQuality.requiredCapBankKvar > 0 && (
            <div className="pt-1.5 border-t border-rose-200/70 font-mono-num text-[11px] font-bold">
              Q_c المقترح: {powerQuality.requiredCapBankKvar} kVAR · الغرامة المحتملة: {powerQuality.estimatedMonthlyPenaltyRangeAr}
            </div>
          )}
        </div>

        <div
          className={`rounded-xl p-4 border space-y-1.5 ${
            powerQuality.requiresHarmonicsStudy
              ? 'bg-amber-50/80 border-amber-300 text-amber-950'
              : 'bg-slate-50 border-slate-200 text-slate-800'
          }`}
        >
          <div className="font-extrabold flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
            <span>التوافقية THD (~{powerQuality.estimatedThdPct}% تقديراً)</span>
          </div>
          <p className="leading-relaxed opacity-90">{powerQuality.harmonicsNoteAr}</p>
          {powerQuality.inductiveRiskAlertAr && (
            <p className="pt-1.5 border-t border-amber-300/70 font-bold text-rose-900">
              {powerQuality.inductiveRiskAlertAr}
            </p>
          )}
        </div>
      </div>

      {/* Structural Integrity & Dynamic Wind Pressure */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-extrabold text-slate-900">
            التحليل الإنشائي: {roofAndWind.roofLabelAr}
          </div>
          <div className="font-mono-num font-bold text-slate-700">
            ضغط الرياح: {roofAndWind.windPressureNM2} N/m²
            {roofAndWind.estimatedDeadLoadKgM2 > 0
              ? ` · حمل ميت ~${roofAndWind.estimatedDeadLoadKgM2} كجم/م²`
              : ''}
          </div>
        </div>
        <p className="text-slate-700 leading-relaxed">
          <strong>نظام التثبيت:</strong> {roofAndWind.mountingSystemAr}. {roofAndWind.structuralWarningAr}
        </p>

        <div
          className={`p-3 rounded-lg border flex items-start gap-2 ${
            roofAndWind.isHighWindZone
              ? 'bg-amber-50 border-amber-300 text-amber-950'
              : 'bg-white border-slate-200 text-slate-700'
          }`}
        >
          <Wind className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
          <p className="leading-relaxed">{roofAndWind.windAlertAr}</p>
        </div>
      </div>

      {/* EMRC Grid Studies (>500kW / >1MW), Wheeling & Net Billing */}
      <div
        className={`rounded-xl p-4 border space-y-2 text-xs ${
          emrc.requiresAdvancedGridStudies
            ? 'bg-rose-50/70 border-rose-300 text-rose-950'
            : 'bg-slate-50 border-slate-200 text-slate-800'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 font-extrabold">
          <span>{emrc.advancedStudiesHeadlineAr}</span>
          <span className="font-mono-num">تكلفة الدراسات: {emrc.estimatedStudiesCostRangeAr}</span>
        </div>
        <p className="leading-relaxed">{emrc.advancedStudiesDetailAr}</p>
        <p className="leading-relaxed pt-1 border-t border-slate-200/80">
          <strong>الترحيل (Wheeling):</strong> {emrc.wheelingEligibleNoteAr}
        </p>
        <p className="leading-relaxed text-slate-700">
          <strong>صافي الفوترة (2026):</strong> {emrc.netBillingExportNoteAr}
        </p>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. Advanced Financial Sensitivity, Charts & Spider Radar Panel             */
/* -------------------------------------------------------------------------- */

interface EnterpriseSensitivityPanelProps {
  discountRatePct: number;
  onDiscountRateChange: (ratePct: number) => void;
  sensitivity: EnterpriseSensitivityResult;
  monthlyProductionKwh?: Array<{ monthAr: string; kwh: number }>;
  waterfallData?: Array<{ nameAr: string; valueJod: number; isTotal?: boolean }>;
  dailyGenKwh?: number;
  peakHourOutputKw?: number;
}

export const EnterpriseSensitivityPanel: React.FC<EnterpriseSensitivityPanelProps> = ({
  discountRatePct,
  onDiscountRateChange,
  sensitivity,
  monthlyProductionKwh = [],
  waterfallData = [],
  dailyGenKwh,
  peakHourOutputKw,
}) => {
  const maxAbsNpv = Math.max(1, ...sensitivity.scenarios.map((s) => Math.abs(s.npvJod)));
  const maxMonthlyKwh = Math.max(1, ...monthlyProductionKwh.map((m) => m.kwh));

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-amber-800">
            <BarChart3 className="w-5 h-5 shrink-0" aria-hidden="true" />
            <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
              النمذجة المالية المتقدمة، الرسوم البيانية، ومخطط العنكبوت (Sensitivity)
            </h3>
          </div>
          <p className="text-xs text-slate-600">{sensitivity.irrGradeAr}</p>
        </div>

        <label className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs">
          <span className="font-bold text-slate-700 whitespace-nowrap">معدل الخصم:</span>
          <select
            value={discountRatePct}
            onChange={(e) => onDiscountRateChange(Number(e.target.value))}
            className="font-mono-num font-extrabold text-slate-950 bg-transparent focus:outline-none cursor-pointer"
          >
            {[6, 7, 8, 9, 10, 11, 12, 14].map((r) => (
              <option key={r} value={r}>
                {r}%
              </option>
            ))}
          </select>
        </label>
      </div>

      {(dailyGenKwh !== undefined || peakHourOutputKw !== undefined) && (
        <div className="grid grid-cols-2 sm:grid-cols-2 gap-3 text-xs">
          {dailyGenKwh !== undefined && (
            <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-3 flex items-center justify-between">
              <span className="text-slate-700 font-bold">متوسط الإنتاج اليومي</span>
              <span dir="ltr" className="font-mono-num font-extrabold text-slate-950 tabular-nums">
                {formatNumber(dailyGenKwh, 0)} kWh/day
              </span>
            </div>
          )}
          {peakHourOutputKw !== undefined && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex items-center justify-between">
              <span className="text-slate-700 font-bold">الإنتاج في ساعة الذروة الشمسية</span>
              <span dir="ltr" className="font-mono-num font-extrabold text-slate-950 tabular-nums">
                {formatNumber(peakHourOutputKw, 1)} kW
              </span>
            </div>
          )}
        </div>
      )}

      {/* Monthly Solar Irradiation Heat Strip (Pure Tailwind) */}
      {monthlyProductionKwh.length > 0 && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-extrabold text-slate-900">
              خريطة حرارية للإشعاع والإنتاج الشهري (Heat Map)
            </span>
            <span className="text-[11px] text-slate-500">الأغمق = أعلى إنتاج صيفي</span>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-1.5">
            {monthlyProductionKwh.map((m) => {
              const ratio = m.kwh / maxMonthlyKwh;
              const tileCls =
                ratio >= 0.88
                  ? 'bg-amber-500 text-slate-950 border-amber-600'
                  : ratio >= 0.72
                    ? 'bg-amber-400 text-slate-950 border-amber-500'
                    : ratio >= 0.56
                      ? 'bg-amber-200 text-amber-950 border-amber-300'
                      : 'bg-sky-100 text-sky-950 border-sky-200';
              return (
                <div
                  key={m.monthAr}
                  className={`rounded-lg border p-2 text-center ${tileCls}`}
                >
                  <div className="text-[10px] font-bold truncate">{m.monthAr}</div>
                  <div className="font-mono-num text-[10px] font-extrabold tabular-nums mt-0.5">
                    {formatNumber(m.kwh / 1000, 1)}k
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Savings Breakdown Waterfall Bar Chart */}
      {waterfallData.length > 0 && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
          <div className="text-xs font-extrabold text-slate-900">
            مخطط شلالي لمكونات التوفير السنوي الصافي (د.أ/سنة)
          </div>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={waterfallData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="nameAr" tick={{ fontSize: 10, fill: '#334155' }} />
                <YAxis tick={{ fontSize: 10, fill: '#475569' }} width={52} />
                <Tooltip formatter={(val) => [`${formatJod(Number(val ?? 0))} د.أ`, 'القيمة']} />
                <Bar dataKey="valueJod" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Interactive Recharts Grid: Monthly Bar + Cashflow Line + Sensitivity Spider */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {monthlyProductionKwh.length > 0 && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
            <div className="text-xs font-extrabold text-slate-900">
              الإنتاج الشهري المتوقع (kWh)
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyProductionKwh}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="monthAr" tick={{ fontSize: 10, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#475569' }} width={46} />
                  <Tooltip formatter={(val) => [`${formatNumber(Number(val ?? 0), 0)} kWh`, 'الإنتاج']} />
                  <Bar dataKey="kwh" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
          <div className="text-xs font-extrabold text-slate-900">
            التدفق النقدي التراكمي (25 سنة — اسمي مقابل مخصوم)
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={sensitivity.fullCashFlowSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="year" tick={{ fontSize: 10, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 10, fill: '#475569' }} width={54} />
                <Tooltip formatter={(val) => [`${formatJod(Number(val ?? 0))} د.أ`, '']} />
                <Line
                  type="monotone"
                  dataKey="cumulativeNetJod"
                  name="التراكمي الاسمي"
                  stroke="#059669"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="discountedNetCumulativeJod"
                  name={`المخصوم (${discountRatePct}%)`}
                  stroke="#0f172a"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Spider / Radar Chart + Scenario Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
          <div className="text-xs font-extrabold text-slate-900">
            مخطط العنكبوت لتحليل الحساسية (Spider Chart)
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={sensitivity.spiderData}>
                <PolarGrid stroke="#cbd5e1" />
                <PolarAngleAxis dataKey="variableAr" tick={{ fontSize: 10, fill: '#334155' }} />
                <Tooltip
                  formatter={(_val, _name, item) => [
                    `${formatJod((item?.payload as { npvJod?: number })?.npvJod ?? 0)} د.أ`,
                    'NPV',
                  ]}
                />
                <Radar
                  dataKey="impactScore"
                  stroke="#d97706"
                  fill="#f59e0b"
                  fillOpacity={0.45}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-2.5">
          {sensitivity.scenarios.map((sc) => {
            const widthPct = Math.max(8, Math.round((Math.abs(sc.npvJod) / maxAbsNpv) * 100));
            const isPositive = sc.npvJod >= 0;
            const barCls =
              sc.id === 'optimistic' || sc.id === 'tariff_plus_5'
                ? 'bg-emerald-500'
                : sc.id === 'pessimistic'
                  ? 'bg-amber-500'
                  : 'bg-slate-900';

            return (
              <div key={sc.id} className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-extrabold text-slate-900">{sc.labelAr}</span>
                  <div className="flex items-center gap-3 font-mono-num tabular-nums">
                    <span className="text-slate-600">
                      IRR: <strong className="text-slate-950">{sc.irrPct !== null ? `${sc.irrPct}%` : '—'}</strong>
                    </span>
                    <span className={isPositive ? 'text-emerald-700 font-extrabold' : 'text-rose-700 font-extrabold'}>
                      NPV: {formatJod(sc.npvJod)} د.أ
                    </span>
                  </div>
                </div>
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${isPositive ? barCls : 'bg-rose-500'}`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-600">
                  <span>{sc.assumptionAr}</span>
                  <span className="font-mono-num font-bold text-slate-900">
                    استرداد: {sc.paybackYears !== null ? `${sc.paybackYears} سنة` : '—'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Milestone Cashflow Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-right border-collapse">
          <thead>
            <tr className="bg-slate-100 text-slate-700 border-b border-slate-200">
              <th className="py-2 px-3 font-extrabold">السنة</th>
              <th className="py-2 px-3 font-extrabold">التدفق الصافي (د.أ)</th>
              <th className="py-2 px-3 font-extrabold">القيمة المخصومة ({discountRatePct}%)</th>
              <th className="py-2 px-3 font-extrabold">صافي المركز التراكمي</th>
            </tr>
          </thead>
          <tbody>
            {sensitivity.adjustedCashFlowPreview.map((row) => (
              <tr key={row.year} className="border-b border-slate-100">
                <td className="py-2 px-3 font-bold text-slate-900">سنة {row.year}</td>
                <td className="py-2 px-3 font-mono-num tabular-nums text-slate-800">
                  {formatJod(row.netSavingsJod)}
                </td>
                <td className="py-2 px-3 font-mono-num tabular-nums text-slate-600">
                  {formatJod(row.discountedCashFlowJod)}
                </td>
                <td
                  className={`py-2 px-3 font-mono-num font-extrabold tabular-nums ${
                    row.cumulativeNetJod >= 0 ? 'text-emerald-700' : 'text-slate-600'
                  }`}
                >
                  {formatJod(row.cumulativeNetJod)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 7. Collapsible Exact Engineering Reference Documentation                   */
/* -------------------------------------------------------------------------- */

export const EnterpriseEngineeringReferenceAccordion: React.FC = () => {
  return (
    <details className="bg-white border border-slate-200 rounded-2xl p-5 group">
      <summary className="list-none flex items-center justify-between gap-3 cursor-pointer">
        <div className="flex items-center gap-2 text-slate-900">
          <BookOpen className="w-5 h-5 text-amber-700 shrink-0" aria-hidden="true" />
          <span className="font-display text-sm sm:text-base font-extrabold">
            المرجع الهندسي الكامل والمعادلات المعتمدة للقطاع التجاري والصناعي
          </span>
        </div>
        <ChevronDown
          className="w-5 h-5 text-slate-500 transition-transform group-open:rotate-180 shrink-0"
          aria-hidden="true"
        />
      </summary>

      <div className="mt-4 pt-4 border-t border-slate-200 space-y-5 text-xs text-slate-700 leading-relaxed">
        <div className="space-y-1.5">
          <h4 className="font-display text-sm font-extrabold text-slate-900">
            1. تحليل ديناميكية الحمل (Load Profiling & SCF)
          </h4>
          <p>
            تعرفة التصدير في نظام صافي الفوترة (2026) تبلغ <strong>55 فلس/ك.و.س</strong> للتجاري والصناعي (و45 فلس للمنزلي)، مقابل تعرفة استهلاك <strong>110–160 فلس/ك.و.س</strong>؛ لذا فإن الفارق (55–105 فلس) يجعل كل كيلوواط مستهلك ذاتياً أكثر قيمة بضعفين إلى ثلاثة أضعاف من المصدّر.
          </p>
          <div dir="ltr" className="font-mono-num bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-[11px] text-slate-900 text-center">
            SCF = (Direct Self-Consumed Solar kWh) / (Total Solar Generation kWh)
          </div>
          <p>
            • <strong>SCF &gt; 70%:</strong> جدوى ممتازة (3–4 سنوات) · <strong>50–70%:</strong> جدوى جيدة (4–6 سنوات) · <strong>&lt; 50%:</strong> يُوصى بنظام هجين أو ترحيل الأحمال (Load Shifting).
          </p>
        </div>

        <div className="space-y-1.5">
          <h4 className="font-display text-sm font-extrabold text-slate-900">
            2. جودة الطاقة والمحول الرئيسي (Power Quality & Transformer Rule)
          </h4>
          <div dir="ltr" className="font-mono-num bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-[11px] text-slate-900 space-y-1 text-center">
            <div>PF_new = (kW_load - kW_solar) / √[(kW_load - kW_solar)² + kVAR_load²]</div>
            <div>Q_c = P × (tan(φ₁) - tan(φ₂)) &nbsp;|&nbsp; Max AC kW ≤ 0.80 × kVA × PF</div>
          </div>
          <p>
            • <strong>معامل القدرة:</strong> إلزامي PF ≥ 0.92. تكلفة بنك المكثفات: <strong>25–40 د.أ/kVAR</strong>، والغرامات: <strong>15–25 فلس/kVARh</strong>.
            <br />
            • <strong>التوافقية (Harmonics):</strong> معيار <strong>IEEE 519 (THD &lt; 5%)</strong>؛ اشترط عواكس <strong>THD &lt; 3%</strong> ومطابقة <strong>IEC 61000-3-12</strong> (16A–75A).
          </p>
        </div>

        <div className="space-y-1.5">
          <h4 className="font-display text-sm font-extrabold text-slate-900">
            3. السلامة الإنشائية وأحمال الرياح (Structural & Wind Load)
          </h4>
          <div dir="ltr" className="font-mono-num bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-[11px] text-slate-900 text-center">
            Wind Pressure (N/m²) = 0.613 × V² &nbsp;(V in m/s)
          </div>
          <p>
            • <strong>ساندوتش بانل (50–100 مم):</strong> حد أقصى 15–20 كجم/م² بمشابك غير مخترقة + ألمنيوم 6005-T5 + براغي SS304. ممنوع الثقب لتجنب التسريب وفقدان العزل (رفع تبريد 15–25%).
            <br />
            • <strong>خرسانة مسطحة:</strong> أوزان موازنة 20–30 كجم/نقطة، HDG ≥ 85 ميكرون، حمل إضافي 15–25 كجم/م².
            <br />
            • <strong>الرياح:</strong> عمّان/إربد/الزرقاء 110–120 كم/س (30–33 م/ث)؛ العقبة/معان/المفرق 130–150 كم/س (36–42 م/ث) وتتطلب سماكة 3 ملم ودعامات قطرية (+10–15% تجاري / +15–20% صناعي).
          </p>
        </div>

        <div className="space-y-1.5">
          <h4 className="font-display text-sm font-extrabold text-slate-900">
            4. الإطار التنظيمي (EMRC & Net Billing / Wheeling)
          </h4>
          <p>
            • <strong>الرصيد الشهري:</strong> (الطاقة المصدّرة × 55 فلس) − (المستوردة × تعرفة الشريحة). الرصيد الموجب يُرحّل للشهر التالي ولا يُصرف نقداً إلا عند إغلاق الحساب.
            <br />
            • <strong>الترحيل (Wheeling):</strong> رسوم نقل <strong>15–25 فلس/ك.و.س</strong> (مثال: 130 − 20 = 110 فلس توفير فعلي مقابل 55 فلس بالتصدير التقليدي).
            <br />
            • <strong>المشاريع &gt; 500 kW:</strong> Load Flow (800–1,500 د.أ)، Short Circuit (600–1,200 د.أ)، Voltage Stability ±5% (500–1,000 د.أ) بتوقيع استشاري نقابي.
          </p>
        </div>

        <div className="space-y-1.5">
          <h4 className="font-display text-sm font-extrabold text-slate-900">
            5. النمذجة المالية والتمويل (IRR / NPV / Financing)
          </h4>
          <p>
            • <strong>معيار IRR:</strong> &gt; 15% ممتاز | 10–15% جيد | &lt; 10% ضعيف. معدل الخصم الموصى به: 8–10% تجاري، 10–12% صناعي.
            <br />
            • <strong>CapEx:</strong> 350–500 د.أ/kW (IRR 20–25%) · <strong>PPA:</strong> 70–90 فلس/kWh لمدة 15–20 سنة · <strong>القروض الخضراء (البنك المركزي):</strong> فائدة 5–7% لمدة 5–7 سنوات (IRR 12–18%).
          </p>
        </div>

        <div className="space-y-1.5 pt-3 border-t border-slate-200">
          <h4 className="font-display text-sm font-extrabold text-slate-900">
            6. المعادلات الفيزيائية، المراجع المعتمدة، والتحديثات
          </h4>
          <div dir="ltr" className="font-mono-num bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-[11px] text-slate-900 space-y-1 text-center">
            <div>E_annual = P_peak × H_POA × PR_pure &nbsp;|&nbsp; PR = 1 - Σ(7 Losses)</div>
            <div>PF_new = (P_load - P_pv) / √[(P_load - P_pv)² + Q_load²] &nbsp;|&nbsp; Q_c = P × (tan(φ₁) - tan(φ₂))</div>
            <div>Wind Pressure = 0.613 × V² (N/m²)</div>
          </div>
          <p>
            <strong>المصادر والمعايير:</strong> PVGIS 5.3 (المفوضية الأوروبية)، Global Solar Atlas (البنك الدولي)، تعليمات EMRC، معايير JEPCO / IDECO / EDCO، IEC 61724، IEEE 1547، IEEE 519، والكود الأردني للأبنية (أحمال الرياح).
          </p>
          <p>
            <strong>التحديثات والصيانة:</strong> تحديث أسعار السوق دورياً تبعاً لتغير السوق المحلي، تحديث بيانات PVGIS سنوياً، وتحديث تعليمات EMRC وأسعار شركات التوزيع فور إصدارها.
          </p>
        </div>
      </div>
    </details>
  );
};

/* -------------------------------------------------------------------------- */
/* 8. Printable Executive Summary PDF Modal (with Optional SLD Schematic)     */
/* -------------------------------------------------------------------------- */

interface EnterpriseExecutiveSummaryModalProps {
  isOpen: boolean;
  onClose: () => void;
  sectorTitleAr: string;
  facilitySubtitleAr: string;
  utilityId: string;
  systemSizeKwp: number;
  inverterAcKw: number;
  panelCount: number;
  estimatedCapexJod: number;
  annualSavingsJod: number;
  shiftLabelAr: string;
  roofLabelAr: string;
  includeSldSchematic?: boolean;
  transformer: TransformerLimitAnalysis;
  powerQuality: PowerQualityAnalysis;
  roofAndWind: RoofAndWindAnalysis;
  emrc: EmrcComplianceAnalysis;
  sensitivity: EnterpriseSensitivityResult;
  extraNotesAr?: string[];
  onRequestFeasibilityStudy: () => void;
}

export const EnterpriseExecutiveSummaryModal: React.FC<EnterpriseExecutiveSummaryModalProps> = ({
  isOpen,
  onClose,
  sectorTitleAr,
  facilitySubtitleAr,
  utilityId,
  systemSizeKwp,
  inverterAcKw,
  panelCount,
  estimatedCapexJod,
  annualSavingsJod,
  shiftLabelAr,
  roofLabelAr,
  includeSldSchematic = false,
  transformer,
  powerQuality,
  roofAndWind,
  emrc,
  sensitivity,
  extraNotesAr = [],
  onRequestFeasibilityStudy,
}) => {
  if (!isOpen) return null;

  const today = new Date().toLocaleDateString('ar-JO');

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`الملخص التنفيذي — ${sectorTitleAr}`}
    >
      <div className="bg-white rounded-2xl w-full max-w-3xl overflow-hidden border border-slate-200 my-auto max-h-[94vh] flex flex-col">
        <div className="no-print shrink-0 px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
          <div className="text-sm font-extrabold text-slate-900">
            التقرير والملخص التنفيذي الجاهز للطباعة (A4 PDF)
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-lg cursor-pointer"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>تحميل / طباعة PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق الملخص التنفيذي"
              className="w-8 h-8 rounded-lg border border-slate-300 bg-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-5 text-xs">
          {/* Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-900 pb-4">
            <div className="flex items-center gap-3">
              <BrandLogo variant="seal" sizeClass="w-12 h-12" />
              <div>
                <div className="font-display text-lg font-extrabold text-slate-950">
                  شمسنا الأردن — دراسة جدوى أولية مبدئية
                </div>
                <div className="text-xs text-slate-600">
                  {sectorTitleAr} · {facilitySubtitleAr} · شركة التوزيع: {utilityId}
                </div>
              </div>
            </div>
            <div className="text-left text-[11px] text-slate-500 space-y-0.5">
              <div>تاريخ التقرير: {today}</div>
              <div className="font-bold text-slate-800">engpvjo.com</div>
            </div>
          </div>

          {/* Core KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-amber-50/70 border border-amber-300 rounded-xl">
              <div className="text-slate-600 text-[10px]">القدرة المقترحة</div>
              <div dir="ltr" className="font-mono-num text-base font-extrabold text-slate-950 mt-0.5">
                {systemSizeKwp >= 1000
                  ? `${formatNumber(systemSizeKwp / 1000, 2)} MWp`
                  : `${formatNumber(systemSizeKwp, 1)} kWp`}
              </div>
              <div className="text-[10px] text-slate-600">{panelCount} لوح · {formatNumber(inverterAcKw, 1)} kW AC</div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="text-slate-600 text-[10px]">رأس المال التقديري</div>
              <div className="font-mono-num text-base font-extrabold text-slate-950 mt-0.5">
                {formatJod(estimatedCapexJod)} د.أ
              </div>
              <div className="text-[10px] text-slate-500">قبل التمويل أو PPA</div>
            </div>
            <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-xl">
              <div className="text-slate-600 text-[10px]">الوفر السنوي المقدّر</div>
              <div className="font-mono-num text-base font-extrabold text-emerald-800 mt-0.5">
                {formatJod(annualSavingsJod)} د.أ
              </div>
              <div className="text-[10px] text-emerald-700">استرداد: {sensitivity.baseline.paybackYears ?? '—'} سنة</div>
            </div>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="text-slate-600 text-[10px]">NPV ({sensitivity.discountRatePct}%) / IRR</div>
              <div className="font-mono-num text-sm font-extrabold text-slate-950 mt-0.5">
                {formatJod(sensitivity.baseline.npvJod)} د.أ
              </div>
              <div className="text-[10px] text-emerald-700 font-bold">
                IRR: {sensitivity.baseline.irrPct !== null ? `${sensitivity.baseline.irrPct}%` : '—'}
              </div>
            </div>
          </div>

          {/* Inputs & Engineering Recommendations */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
              <div className="font-extrabold text-slate-900">ملخص المدخلات التشغيلية</div>
              <p className="text-slate-700">نمط الورديات: <strong>{shiftLabelAr}</strong></p>
              <p className="text-slate-700">نوع السطح/المساحة: <strong>{roofLabelAr}</strong></p>
              <p className="text-slate-700">
                المحول: <strong>{transformer.totalTransformerKva} kVA</strong> (الحد الآمن: {transformer.maxAllowedSolarKw} kW AC)
              </p>
              <p className="text-slate-700">
                معامل القدرة: <strong>{powerQuality.powerFactor.toFixed(2)}</strong> (المتوقع نهاراً: {powerQuality.postSolarPf.toFixed(2)})
              </p>
            </div>
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
              <div className="font-extrabold text-slate-900">التوصيات الهندسية الحرجة</div>
              <p className="text-slate-700">• {transformer.headlineAr}</p>
              <p className="text-slate-700">• {powerQuality.pfStatusAr}</p>
              <p className="text-slate-700">• ضغط الرياح: {roofAndWind.windPressureNM2} N/m²</p>
              <p className="text-slate-700">• {emrc.advancedStudiesHeadlineAr}</p>
            </div>
          </div>

          {/* Simplified Single Line Diagram (SLD) Schematic for Industrial PDF */}
          {includeSldSchematic && (
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="font-extrabold text-slate-900">
                مخطط أحادي الخط مبدئي (Conceptual Single Line Diagram — SLD)
              </div>
              <svg viewBox="0 0 680 96" className="w-full h-24" role="img" aria-label="مخطط أحادي الخط مبدئي">
                <rect x="10" y="22" width="110" height="52" rx="8" fill="#fef3c7" stroke="#d97706" strokeWidth="2" />
                <text x="65" y="45" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">PV Array</text>
                <text x="65" y="61" textAnchor="middle" fontSize="9.5" fill="#78350f">{formatNumber(systemSizeKwp, 1)} kWp DC</text>

                <line x1="120" y1="48" x2="155" y2="48" stroke="#334155" strokeWidth="2" />
                <rect x="155" y="22" width="112" height="52" rx="8" fill="#f1f5f9" stroke="#334155" strokeWidth="2" />
                <text x="211" y="45" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">DC SPD + Fuse</text>
                <text x="211" y="61" textAnchor="middle" fontSize="9.5" fill="#475569">Type 1+2 / Isolator</text>

                <line x1="267" y1="48" x2="300" y2="48" stroke="#334155" strokeWidth="2" />
                <rect x="300" y="22" width="112" height="52" rx="8" fill="#e0f2fe" stroke="#0284c7" strokeWidth="2" />
                <text x="356" y="45" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0f172a">Inverters</text>
                <text x="356" y="61" textAnchor="middle" fontSize="9.5" fill="#0c4a6e">{formatNumber(inverterAcKw, 1)} kW AC</text>

                <line x1="412" y1="48" x2="445" y2="48" stroke="#334155" strokeWidth="2" />
                <rect x="445" y="22" width="102" height="52" rx="8" fill="#dcfce7" stroke="#059669" strokeWidth="2" />
                <text x="496" y="45" textAnchor="middle" fontSize="10.5" fontWeight="700" fill="#0f172a">ACB + APFC</text>
                <text x="496" y="61" textAnchor="middle" fontSize="9.5" fill="#065f46">PF ≥ 0.92</text>

                <line x1="547" y1="48" x2="578" y2="48" stroke="#334155" strokeWidth="2" />
                <rect x="578" y="22" width="92" height="52" rx="8" fill="#0f172a" stroke="#0f172a" strokeWidth="2" />
                <text x="624" y="45" textAnchor="middle" fontSize="11" fontWeight="700" fill="#ffffff">{utilityId}</text>
                <text x="624" y="61" textAnchor="middle" fontSize="9.5" fill="#fbbf24">{transformer.totalTransformerKva} kVA</text>
              </svg>
            </div>
          )}

          {/* Cashflow Table */}
          <div className="space-y-2">
            <div className="font-extrabold text-slate-900">
              ملخص التدفقات النقدية (معدل خصم {sensitivity.discountRatePct}%):
            </div>
            <table className="w-full text-right border border-slate-200 border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-800 border-b border-slate-200">
                  <th className="py-2 px-3 font-extrabold">السنة</th>
                  <th className="py-2 px-3 font-extrabold">التدفق الصافي (د.أ)</th>
                  <th className="py-2 px-3 font-extrabold">المخصوم (د.أ)</th>
                  <th className="py-2 px-3 font-extrabold">التراكمي (د.أ)</th>
                </tr>
              </thead>
              <tbody>
                {sensitivity.adjustedCashFlowPreview.map((row) => (
                  <tr key={row.year} className="border-b border-slate-100">
                    <td className="py-1.5 px-3 font-bold">سنة {row.year}</td>
                    <td className="py-1.5 px-3 font-mono-num">{formatJod(row.netSavingsJod)}</td>
                    <td className="py-1.5 px-3 font-mono-num">{formatJod(row.discountedCashFlowJod)}</td>
                    <td className="py-1.5 px-3 font-mono-num font-bold">{formatJod(row.cumulativeNetJod)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {extraNotesAr.length > 0 && (
            <div className="p-3 bg-amber-50/60 border border-amber-200 rounded-xl space-y-1 text-amber-950">
              {extraNotesAr.map((note, idx) => (
                <p key={idx}>• {note}</p>
              ))}
            </div>
          )}

          {/* Engineer Signature & Detailed 5-Point Legal Disclaimer (±15%) */}
          <div className="p-3.5 bg-slate-100 border border-slate-300 rounded-xl space-y-2 text-[11px] text-slate-700 leading-relaxed">
            <p>
              <strong>الإشراف الهندسي:</strong> م. مؤمنة أحمد العليمات — بكالوريوس هندسة صناعية | ماجستير هندسة طاقة متجددة | نقابة المهندسين الأردنيين.
            </p>
            <div>
              <strong>إخلاء المسؤولية:</strong> هذا التقرير هو دراسة جدوى أولية (Pre-Feasibility Study) ولا يغني عن:
              <ol className="list-decimal pr-5 mt-1 space-y-0.5">
                <li>الكشف الميداني المعتمد من مهندس مسجل في نقابة المهندسين الأردنيين</li>
                <li>دراسة انسياب الأحمال (Load Flow Study) للمشاريع &gt; 500 kW</li>
                <li>دراسة دوائر القصر (Short Circuit Analysis) للمشاريع &gt; 500 kW</li>
                <li>الفحص الإنشائي للسطح / الموقع</li>
                <li>الموافقة الرسمية من شركة التوزيع المختصة ({utilityId})</li>
              </ol>
            </div>
            <p>
              هذا التقرير لا يعتبر عرضاً مالياً ملزماً، وقد تختلف التكلفة النهائية بنسبة <strong>±15%</strong> حسب ظروف الموقع الفعلية. يتم تعديل الأسعار أسبوعياً تبعاً لتغير التكلفة والبيع في السوق المحلي، وتُحدّث بيانات PVGIS سنوياً وتعليمات EMRC وأسعار التوزيع فور إصدارها.
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
            <span className="text-xs text-slate-600">
              م. مؤمنة أحمد العليمات · 0770795947 · moamenah1995@gmail.com
            </span>
            <button
              type="button"
              onClick={() => {
                onClose();
                onRequestFeasibilityStudy();
              }}
              className="px-4 py-2 text-xs font-extrabold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              طلب دراسة جدوى هندسية ومالية شاملة
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
