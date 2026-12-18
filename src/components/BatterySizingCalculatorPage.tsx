import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { toJpeg } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  BatteryCharging,
  Cable,
  CheckCircle2,
  Download,
  Loader2,
  Plus,
  ShieldCheck,
  Sun,
  ThermometerSnowflake,
  Trash2,
  Zap,
} from 'lucide-react';
import { JORDAN_GOVERNORATES } from '../data/jordanSolarData';
import { LV_VS_HV_COMPARISON_ROWS } from '../data/jordanEquipmentCatalog';
import {
  ApplianceLoadItem,
  BATTERY_LOAD_PRESETS,
  BatterySizingInput,
  BatterySystemMode,
  BatteryVoltageArch,
  LoadPresetId,
  calculateBatteryBankSizing,
  createDefaultBatterySizingInput,
} from '../utils/batterySizingEngine';
import { BRAND_LOGO_SRC, BrandLogo } from './BrandLogo';
import { SurgeLoadCalculator } from './SurgeLoadCalculator';

interface BatterySizingCalculatorPageProps {
  onBackHome?: () => void;
  onOpenProCalculator?: () => void;
  onOpenQuotePage?: () => void;
  initialGovernorateId?: string;
}

const fmt = (val: number, decimals = 0) =>
  new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(val);

export const BatterySizingCalculatorPage: React.FC<BatterySizingCalculatorPageProps> = ({
  onBackHome,
  onOpenProCalculator,
  onOpenQuotePage,
  initialGovernorateId,
}) => {
  const location = useLocation();
  const [activeToolTab, setActiveToolTab] = useState<'battery' | 'surge'>('battery');
  const [input, setInput] = useState<BatterySizingInput>(() => {
    const def = createDefaultBatterySizingInput();
    if (initialGovernorateId) def.governorateId = initialGovernorateId;
    return def;
  });

  useEffect(() => {
    const tabParam = new URLSearchParams(location.search).get('tab');
    if (tabParam === 'surge') {
      setActiveToolTab('surge');
    } else if (tabParam === 'battery') {
      setActiveToolTab('battery');
    }
  }, [location.search]);
  const [activePresetId, setActivePresetId] = useState<LoadPresetId>('apartment_backup');
  const [newApplianceName, setNewApplianceName] = useState('');
  const [newApplianceWatts, setNewApplianceWatts] = useState(250);
  const [newApplianceNightHours, setNewApplianceNightHours] = useState(4);
  const [newApplianceSurge, setNewApplianceSurge] = useState(1.2);
  const [showLvHvTable, setShowLvHvTable] = useState(false);

  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportError, setExportError] = useState('');
  const pdfStageRef = useRef<HTMLDivElement | null>(null);

  const result = useMemo(() => calculateBatteryBankSizing(input), [input]);

  const updateInput = (patch: Partial<BatterySizingInput>) => {
    setInput((prev) => ({ ...prev, ...patch }));
  };

  const handleApplyPreset = (presetId: LoadPresetId) => {
    const found = BATTERY_LOAD_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setActivePresetId(presetId);
    updateInput({
      systemMode: found.defaultMode,
      autonomyDays: found.defaultMode === 'off_grid' ? 1.5 : 1.0,
      loads: found.loads.map((l) => ({ ...l })),
    });
  };

  const handleUpdateLoad = (id: string, patch: Partial<ApplianceLoadItem>) => {
    setInput((prev) => ({
      ...prev,
      loads: prev.loads.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const handleRemoveLoad = (id: string) => {
    setInput((prev) => ({
      ...prev,
      loads: prev.loads.filter((item) => item.id !== id),
    }));
  };

  const handleAddCustomLoad = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newApplianceName.trim() || 'جهاز مخصص إضافي';
    const item: ApplianceLoadItem = {
      id: `custom-${Date.now()}`,
      nameAr: label,
      category: 'electronics',
      enabled: true,
      watts: Math.max(5, Math.min(15000, Number(newApplianceWatts) || 100)),
      qty: 1,
      dayHours: 2,
      nightHours: Math.max(0, Math.min(18, Number(newApplianceNightHours) || 0)),
      surgeMultiplier: Math.max(1, Math.min(3.5, Number(newApplianceSurge) || 1)),
    };
    setInput((prev) => ({ ...prev, loads: [...prev.loads, item] }));
    setNewApplianceName('');
  };

  const handleExportPdf = async () => {
    if (isExportingPdf) return;
    setExportError('');
    setIsExportingPdf(true);

    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      await new Promise((r) => setTimeout(r, 420));

      const stage = pdfStageRef.current;
      if (!stage) throw new Error('PDF stage unavailable');

      const imgData = await toJpeg(stage, {
        quality: 0.94,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
        width: 794,
        cacheBust: false,
      });

      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageW = 210;
      const pageH = 297;
      const props = pdf.getImageProperties(imgData);
      const renderedH = (props.height * pageW) / props.width;

      let heightLeft = renderedH;
      let position = 0;

      pdf.addImage(imgData, 'JPEG', 0, position, pageW, renderedH, undefined, 'FAST');
      heightLeft -= pageH;

      while (heightLeft > 4) {
        position = heightLeft - renderedH;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, position, pageW, renderedH, undefined, 'FAST');
        heightLeft -= pageH;
      }

      pdf.save(
        `shamsna-lifepo4-battery-sizing-${input.systemMode}-${result.selectedModelMatch.totalNominalKwh}kWh.pdf`
      );
    } catch (err) {
      console.error('Battery PDF export error:', err);
      setExportError('تعذر تصدير ملف PDF حالياً في هذا المتصفح، يرجى المحاولة مرة أخرى.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const selectedModel = result.selectedModelMatch;

  return (
    <section dir="rtl" className="py-8 sm:py-12 bg-slate-50 min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Header Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <BrandLogo variant="seal" sizeClass="w-14 h-14 sm:w-16 sm:h-16" alt="شعار شمسنا الأردن" />
            <div className="space-y-1">
              <div className="text-xs font-semibold text-amber-700 flex flex-wrap items-center gap-2">
                <span>حاسبة التخزين المستقلة</span>
                <span aria-hidden="true">·</span>
                <span>بطاريات LiFePO4 (LV 51.2V / HV 400V)</span>
              </div>
              <h1 className="font-display text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 text-balance">
                تقدير حجم وطاقة بطاريات الليثيوم لأنظمة الهجين (Hybrid) والاستقلالية التامة (Off-Grid)
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 max-w-3xl leading-relaxed">
                أدخل أحمال أجهزتك الكهربائية، معامل الإقلاع (Surge)، ساعات الاستقلالية الشتوية، ودرجة حرارة موقع التركيب لحساب السعة الاسمية والمفيدة، تيار التفريغ (C-Rate)، مقطع كابلات DC، ومقارنة موديلات السوق الأردني.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {activeToolTab === 'battery' && (
              <button
                type="button"
                onClick={() => void handleExportPdf()}
                disabled={isExportingPdf}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-500 disabled:opacity-65 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                {isExportingPdf ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>جاري التصدير...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" aria-hidden="true" />
                    <span>تصدير دراسة البطاريات PDF</span>
                  </>
                )}
              </button>
            )}

            {onOpenProCalculator && (
              <button
                type="button"
                onClick={onOpenProCalculator}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                <span>الحاسبة الشاملة للنظام</span>
              </button>
            )}

            {onBackHome && (
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                <span>الرئيسية</span>
              </button>
            )}
          </div>
        </div>

        {/* 2-Tool Switcher: Battery Sizing vs Surge Load Calculator */}
        <div
          role="tablist"
          aria-label="أدوات التخزين وأحمال بدء التشغيل"
          className="flex flex-wrap items-center gap-2 p-1.5 bg-white border border-slate-200 rounded-2xl"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeToolTab === 'battery'}
            onClick={() => setActiveToolTab('battery')}
            className={`flex-1 min-w-[220px] px-4 py-2.5 text-xs sm:text-sm font-extrabold rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
              activeToolTab === 'battery'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            1. تحجيم بطاريات الليثيوم ومحاكاة 24 ساعة
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeToolTab === 'surge'}
            onClick={() => setActiveToolTab('surge')}
            className={`flex-1 min-w-[220px] px-4 py-2.5 text-xs sm:text-sm font-extrabold rounded-xl transition-colors cursor-pointer whitespace-nowrap ${
              activeToolTab === 'surge'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            2. حاسبة أحمال بدء التشغيل (Surge) للمضخات والمكيفات والمولدات
          </button>
        </div>

        {activeToolTab === 'battery' ? (
          <>
            {exportError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl px-4 py-3">
                {exportError}
              </div>
            )}

            {/* Quick Scenario Presets Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {BATTERY_LOAD_PRESETS.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplyPreset(preset.id)}
                className={`text-right p-3.5 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-800 border-slate-200 hover:border-amber-300'
                }`}
              >
                <div className="text-xs sm:text-sm font-extrabold">{preset.labelAr}</div>
                <div
                  className={`text-[11px] mt-1 leading-snug ${
                    active ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {preset.subtitleAr}
                </div>
              </button>
            );
          })}
        </div>

        {/* Main 2-Column Engineering Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT / RIGHT IN RTL (lg:col-span-5): Parameters & Load Table */}
          <div className="lg:col-span-5 space-y-5">
            {/* System Mode & Battery Parameters Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <h2 className="font-display text-base font-extrabold text-slate-900 pb-2.5 border-b border-slate-100">
                1. معمارية النظام ومعاملات التشغيل الفيزيائية
              </h2>

              {/* Hybrid vs Off-Grid Toggle */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700">
                  نمط التشغيل المطلوب
                </label>
                <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                  {(
                    [
                      {
                        id: 'hybrid',
                        title: 'نظام هجين (Hybrid)',
                        sub: 'احتياطي انقطاع + تغطية مسائية',
                      },
                      {
                        id: 'off_grid',
                        title: 'استقلالية تامة (Off-Grid)',
                        sub: 'معزول 100% + أيام غائمة',
                      },
                    ] as Array<{ id: BatterySystemMode; title: string; sub: string }>
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => updateInput({ systemMode: m.id })}
                      className={`px-3 py-2 rounded-lg text-right transition-colors cursor-pointer ${
                        input.systemMode === m.id
                          ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <div className="text-xs font-extrabold">{m.title}</div>
                      <div className="text-[10px] text-slate-500">{m.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Voltage Architecture: LV 48V vs HV 400V */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">
                    جهد حزمة البطاريات (Voltage Bus)
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowLvHvTable((v) => !v)}
                    className="text-[11px] font-bold text-amber-700 hover:text-slate-900 underline cursor-pointer"
                  >
                    {showLvHvTable ? 'إخفاء مقارنة LV و HV' : 'مقارنة 48V مقابل الجهد العالي'}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'lv_48v', label: 'جهد منخفض LV (51.2V)', sub: 'اقتصادي ومرن (Deye/Pylontech)' },
                      { id: 'hv_400v', label: 'جهد عالي HV (350–450V)', sub: 'كفاءة أعلى وكابلات رفيعة (LUNA/BYD)' },
                    ] as Array<{ id: BatteryVoltageArch; label: string; sub: string }>
                  ).map((arch) => (
                    <button
                      key={arch.id}
                      type="button"
                      onClick={() =>
                        updateInput({
                          voltageArch: arch.id,
                          batteryRoundTripEffPct: arch.id === 'hv_400v' ? 96 : 92,
                          selectedBrandId: arch.id === 'hv_400v' ? 'huawei_luna2000' : 'deye_lifepo4',
                        })
                      }
                      className={`p-2.5 rounded-xl border text-right transition-colors cursor-pointer ${
                        input.voltageArch === arch.id
                          ? 'bg-amber-50 border-amber-400 text-slate-900'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <div className="text-xs font-extrabold">{arch.label}</div>
                      <div className="text-[10px] text-slate-500 mt-0.5">{arch.sub}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Governorate & Season Focus */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="bat-gov" className="block text-xs font-bold text-slate-700 mb-1">
                    المحافظة (لشحن الشتاء)
                  </label>
                  <select
                    id="bat-gov"
                    value={input.governorateId}
                    onChange={(e) => updateInput({ governorateId: e.target.value })}
                    className="w-full px-3 py-2 text-xs font-bold bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                  >
                    {JORDAN_GOVERNORATES.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.nameAr} ({g.psh} س/يوم)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="bat-dod" className="block text-xs font-bold text-slate-700 mb-1">
                    عمق التفريغ (DoD)
                  </label>
                  <select
                    id="bat-dod"
                    value={input.dodPct}
                    onChange={(e) => updateInput({ dodPct: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs font-mono-num font-bold bg-slate-50 border border-slate-200 rounded-xl text-slate-900"
                  >
                    <option value={80}>80% (أقصى عمر افتراضي)</option>
                    <option value={90}>90% (قياسي LiFePO4)</option>
                    <option value={95}>95% (احتياطي أقصى)</option>
                  </select>
                </div>
              </div>

              {/* Autonomy Slider (Hours for Hybrid / Days for Off-Grid) */}
              {input.systemMode === 'hybrid' ? (
                <div className="space-y-1.5 bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <div className="flex justify-between text-xs font-bold text-slate-800">
                    <span>ساعات الصمود المطلوبة ليلاً / وقت الانقطاع</span>
                    <span className="font-mono-num text-amber-800 tabular-nums">
                      {input.autonomyHours} ساعة
                    </span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={48}
                    step={2}
                    value={input.autonomyHours}
                    onChange={(e) => updateInput({ autonomyHours: Number(e.target.value) })}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono-num">
                    <span>4 ساعات (مساء)</span>
                    <span>14 ساعة (ليلة كاملة)</span>
                    <span>48 ساعة</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5 bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <div className="flex justify-between text-xs font-bold text-slate-800">
                    <span>أيام الاستقلالية التامة بدون شمس (Autonomy Days)</span>
                    <span className="font-mono-num text-amber-800 tabular-nums">
                      {input.autonomyDays} يوم
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={4}
                    step={0.5}
                    value={input.autonomyDays}
                    onChange={(e) => updateInput({ autonomyDays: Number(e.target.value) })}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-500 font-mono-num">
                    <span>1 يوم (مع مولد احتياط)</span>
                    <span>1.5–2 يوم (قياسي)</span>
                    <span>4 أيام (عواصف شتوية)</span>
                  </div>
                </div>
              )}

              {/* Temperature Derating & Aging Margin */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1">
                  <div className="flex justify-between font-bold text-slate-700">
                    <span className="flex items-center gap-1">
                      <ThermometerSnowflake className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                      <span>أبرد حرارة للغرفة</span>
                    </span>
                    <span className="font-mono-num tabular-nums">{input.ambientTempC}°C</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={35}
                    step={1}
                    value={input.ambientTempC}
                    onChange={(e) => updateInput({ ambientTempC: Number(e.target.value) })}
                    className="w-full accent-sky-600 cursor-pointer"
                  />
                  <div className="text-[10px] text-slate-500 font-mono-num">
                    معامل السعة الفعلي: {Math.round(result.tempDeratingFactor * 100)}%
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1">
                  <div className="flex justify-between font-bold text-slate-700">
                    <span>معامل التزامن والهامش</span>
                    <span className="font-mono-num tabular-nums">{input.simultaneousPeakRatioPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={50}
                    max={100}
                    step={5}
                    value={input.simultaneousPeakRatioPct}
                    onChange={(e) =>
                      updateInput({ simultaneousPeakRatioPct: Number(e.target.value) })
                    }
                    className="w-full accent-slate-800 cursor-pointer"
                  />
                  <div className="text-[10px] text-slate-500 font-mono-num">
                    هامش تقادم 10 سنوات: +{input.eolReservePct}%
                  </div>
                </div>
              </div>
            </div>

            {/* Appliance Load Table Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                <h2 className="font-display text-base font-extrabold text-slate-900">
                  2. جدول أحمال الأجهزة وساعات التشغيل
                </h2>
                <span className="font-mono-num text-xs font-bold text-emerald-700 tabular-nums">
                  {result.totalDailyKwh} kWh/يوم
                </span>
              </div>

              <div className="space-y-2.5">
                {input.loads.map((item) => (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-3 space-y-2 transition-colors ${
                      item.enabled
                        ? 'bg-slate-50/70 border-slate-200'
                        : 'bg-slate-50 border-slate-100 opacity-55'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-2 text-xs font-extrabold text-slate-900 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.enabled}
                          onChange={(e) => handleUpdateLoad(item.id, { enabled: e.target.checked })}
                          className="accent-amber-500 rounded cursor-pointer"
                        />
                        <span>{item.nameAr}</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => handleRemoveLoad(item.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        aria-label={`حذف ${item.nameAr}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-4 gap-2 text-[11px]">
                      <div>
                        <span className="block text-[10px] text-slate-500 mb-0.5">القدرة (W)</span>
                        <input
                          type="number"
                          min={5}
                          max={20000}
                          value={item.watts}
                          onChange={(e) =>
                            handleUpdateLoad(item.id, { watts: Math.max(1, Number(e.target.value)) })
                          }
                          className="w-full px-2 py-1 font-mono-num font-bold bg-white border border-slate-200 rounded-lg text-slate-900"
                        />
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-500 mb-0.5">العدد</span>
                        <input
                          type="number"
                          min={1}
                          max={50}
                          value={item.qty}
                          onChange={(e) =>
                            handleUpdateLoad(item.id, { qty: Math.max(1, Number(e.target.value)) })
                          }
                          className="w-full px-2 py-1 font-mono-num font-bold bg-white border border-slate-200 rounded-lg text-slate-900"
                        />
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-500 mb-0.5">نهار (س)</span>
                        <input
                          type="number"
                          min={0}
                          max={12}
                          step={0.5}
                          value={item.dayHours}
                          onChange={(e) =>
                            handleUpdateLoad(item.id, {
                              dayHours: Math.max(0, Math.min(12, Number(e.target.value))),
                            })
                          }
                          className="w-full px-2 py-1 font-mono-num font-bold bg-white border border-slate-200 rounded-lg text-slate-900"
                        />
                      </div>
                      <div>
                        <span className="block text-[10px] text-slate-500 mb-0.5">ليل/انقطاع (س)</span>
                        <input
                          type="number"
                          min={0}
                          max={18}
                          step={0.5}
                          value={item.nightHours}
                          onChange={(e) =>
                            handleUpdateLoad(item.id, {
                              nightHours: Math.max(0, Math.min(18, Number(e.target.value))),
                            })
                          }
                          className="w-full px-2 py-1 font-mono-num font-bold bg-white border border-slate-200 rounded-lg text-slate-900"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono-num pt-1">
                      <span>معامل الإقلاع (Surge): {item.surgeMultiplier}×</span>
                      <span>
                        استهلاك يومي: {fmt((item.watts * item.qty * (item.dayHours + item.nightHours)) / 1000, 2)} kWh
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add Custom Appliance Form */}
              <form
                onSubmit={handleAddCustomLoad}
                className="pt-3 border-t border-slate-200 space-y-2"
              >
                <div className="text-xs font-bold text-slate-800">إضافة جهاز أو مضخة جديدة</div>
                <div className="grid grid-cols-12 gap-2">
                  <input
                    type="text"
                    placeholder="اسم الجهاز (مثلاً: براد أو غاطس)"
                    value={newApplianceName}
                    onChange={(e) => setNewApplianceName(e.target.value)}
                    className="col-span-5 px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                  />
                  <input
                    type="number"
                    min={10}
                    max={15000}
                    value={newApplianceWatts}
                    onChange={(e) => setNewApplianceWatts(Number(e.target.value))}
                    title="القدرة بالواط"
                    className="col-span-3 px-2 py-1.5 text-xs font-mono-num bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                  />
                  <input
                    type="number"
                    min={0}
                    max={16}
                    step={0.5}
                    value={newApplianceNightHours}
                    onChange={(e) => setNewApplianceNightHours(Number(e.target.value))}
                    title="ساعات التشغيل الليلية"
                    className="col-span-2 px-2 py-1.5 text-xs font-mono-num bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                  />
                  <button
                    type="submit"
                    className="col-span-2 inline-flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold cursor-pointer"
                    aria-label="إضافة جهاز"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-500">
                  <span>تيار إقلاع الجهاز الجديد (Surge):</span>
                  <select
                    value={newApplianceSurge}
                    onChange={(e) => setNewApplianceSurge(Number(e.target.value))}
                    className="bg-slate-50 border border-slate-200 rounded px-2 py-0.5 text-[11px] font-mono-num"
                  >
                    <option value={1.0}>1.0× (إنارة / إلكترونيات)</option>
                    <option value={1.3}>1.3× (مكيف انفيرتر)</option>
                    <option value={1.8}>1.8× (ثلاجة / غسالة)</option>
                    <option value={2.6}>2.6× (مضخة مياه / كمبرسور)</option>
                  </select>
                </div>
              </form>
            </div>
          </div>

          {/* RIGHT / LEFT IN RTL (lg:col-span-7): Sizing Results, 24h SoC Simulation & Catalog */}
          <div className="lg:col-span-7 space-y-5">
            {/* Hero KPI Strip (4 Metrics) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-900 text-white rounded-2xl p-4 space-y-1">
                <div className="text-[11px] text-amber-300 font-semibold flex items-center gap-1">
                  <BatteryCharging className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>سعة البطارية المطلوبة</span>
                </div>
                <div className="font-mono-num text-2xl font-extrabold tabular-nums">
                  {result.recommendedNominalKwh} <span className="text-xs font-normal">kWh</span>
                </div>
                <div className="text-[10px] font-mono-num text-slate-300 tabular-nums">
                  {fmt(result.recommendedAhAtBus)} Ah @ {result.busVoltageV}V
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1">
                <div className="text-[11px] text-slate-500 font-semibold">الحمل المتزامن / الإقلاع</div>
                <div className="font-mono-num text-2xl font-extrabold text-slate-900 tabular-nums">
                  {result.continuousPeakKw} <span className="text-xs font-normal">kW</span>
                </div>
                <div className="text-[10px] font-mono-num text-amber-700 font-bold tabular-nums">
                  ذروة الإقلاع (Surge): {result.surgePeakKw} kW
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1">
                <div className="text-[11px] text-slate-500 font-semibold">العاكس والألواح المقترحة</div>
                <div className="font-mono-num text-xl font-extrabold text-emerald-700 tabular-nums">
                  {result.recommendedInverterKw} kW · {result.recommendedPvKwp} kWp
                </div>
                <div className="text-[10px] font-mono-num text-slate-500 tabular-nums">
                  شحن شتوي مضمون ({result.pshWinter} س ذروة)
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1">
                <div className="text-[11px] text-slate-500 font-semibold">كابلات وقاطع DC</div>
                <div className="font-mono-num text-xl font-extrabold text-slate-900 tabular-nums">
                  {result.recommendedDcCableMm2} mm² · {result.recommendedDcBreakerA}A
                </div>
                <div className="text-[10px] font-mono-num text-slate-500 tabular-nums">
                  أقصى تيار: {result.maxDischargeCurrentA} A
                </div>
              </div>
            </div>

            {/* Optional LV vs HV Comparison Drawer */}
            {showLvHvTable && (
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="bg-slate-900 text-white px-4 py-2.5 text-xs font-extrabold">
                  المقارنة الهندسية بين بطاريات الجهد المنخفض LV (48V/51.2V) والجهد العالي HV (400V)
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-right">
                    <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                      <tr>
                        <th className="py-2 px-3 font-bold">المعيار الهندسي</th>
                        <th className="py-2 px-3 font-bold">جهد منخفض LV (48V)</th>
                        <th className="py-2 px-3 font-bold">جهد عالي HV (400V)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {LV_VS_HV_COMPARISON_ROWS.map((r) => (
                        <tr key={r.criterionAr}>
                          <td className="py-2 px-3 font-bold text-slate-900">{r.criterionAr}</td>
                          <td className="py-2 px-3 text-slate-700">{r.lv48vAr}</td>
                          <td className="py-2 px-3 text-slate-700">{r.hvAr}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Engineering Diagnostics & BMS Verification Strip */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                  <span>التحقق الهندسي للحزمة المختارة ({selectedModel.spec.brand})</span>
                </h3>
                <span className="font-mono-num text-xs font-extrabold text-slate-900">
                  {selectedModel.moduleCount} × {selectedModel.moduleUnitKwh} kWh = {selectedModel.totalNominalKwh} kWh (صافي مفيد {selectedModel.usableKwh} kWh)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div
                  className={`rounded-xl border p-3 flex items-start gap-2 ${
                    selectedModel.cRatePass
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  {selectedModel.cRatePass ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-bold">فحص قدرة التفريغ (C-Rate)</div>
                    <div className="text-[11px] font-mono-num mt-0.5">
                      تتحمل الحزمة {selectedModel.maxContinuousPowerKw} kW مستمر مقابل حمل ذروة {result.continuousPeakKw} kW.
                    </div>
                  </div>
                </div>

                <div
                  className={`rounded-xl border p-3 flex items-start gap-2 ${
                    result.survivesNightWithoutCutoff
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                      : 'bg-amber-50 border-amber-200 text-amber-950'
                  }`}
                >
                  <Sun className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold">الصمود حتى الشروق (SoC%)</div>
                    <div className="text-[11px] font-mono-num mt-0.5">
                      أدنى شحن خلال 24 ساعة: {result.minSimulatedSocPct}% (حد الفصل {100 - selectedModel.spec.dodPct}%).
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-start gap-2 text-slate-800">
                  <Cable className="w-4 h-4 text-slate-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-bold">مقارنة التكلفة بـ 10 سنوات</div>
                    <div className="text-[11px] font-mono-num mt-0.5">
                      توفير {fmt(result.leadAcidComparison.tenYearSavingsJod)} د.أ مقارنة ببطاريات الجل/الأنبوبية.
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-[11px] sm:text-xs text-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <strong className="text-slate-900">معادلة التحجيم القياسية (LiFePO4):</strong>{' '}
                  <code dir="ltr" className="font-mono-num bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-800">
                    Required kWh = (Nightly kWh × Autonomy) / (Eff × DoD)
                  </code>
                </div>
                <div className="font-mono-num text-slate-600">
                  مقارنة معدل التفريغ: 0.5C (Huawei LUNA: 2.5 kW/5kWh) مقابل 1.0C (Deye/Pylontech)
                </div>
              </div>
            </div>

            {/* 24-Hour SoC% & PV/Load Balance Recharts Simulation */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
                    محاكاة حالة الشحن (SoC %) وتوازن الألواح والأحمال على مدار 24 ساعة
                  </h3>
                  <p className="text-xs text-slate-500">
                    تمثيل استهلاك الليل وإعادة الشحن نهاراً في شتاء {result.governorateNameAr} ({result.pshWinter} PSH) لحزمة {selectedModel.totalNominalKwh} kWh.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-700">
                    منسوب شحن البطارية (State of Charge %)
                  </div>
                  <div dir="ltr" className="h-52 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={result.hourlySimulation}
                        margin={{ top: 8, right: 8, left: -12, bottom: 2 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis
                          dataKey="hourLabel"
                          tick={{ fontSize: 10, fill: '#475569' }}
                          interval={3}
                        />
                        <YAxis
                          domain={[0, 100]}
                          unit="%"
                          tick={{ fontSize: 10, fill: '#475569' }}
                        />
                        <Tooltip
                          formatter={(val) => [`${val ?? 0}%`, 'الشحن (SoC)']}
                          labelFormatter={(l) => `الساعة ${l}`}
                        />
                        <ReferenceLine
                          y={100 - selectedModel.spec.dodPct}
                          stroke="#dc2626"
                          strokeDasharray="4 4"
                        />
                        <Area
                          type="monotone"
                          dataKey="socPct"
                          stroke="#059669"
                          fill="#d1fae5"
                          strokeWidth={2.5}
                          isAnimationActive={false}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-700">
                    توليد الألواح (kW) مقابل سحب الأحمال (kW)
                  </div>
                  <div dir="ltr" className="h-52 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart
                        data={result.hourlySimulation}
                        margin={{ top: 8, right: 8, left: -12, bottom: 2 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis
                          dataKey="hourLabel"
                          tick={{ fontSize: 10, fill: '#475569' }}
                          interval={3}
                        />
                        <YAxis unit="kW" tick={{ fontSize: 10, fill: '#475569' }} />
                        <Tooltip labelFormatter={(l) => `الساعة ${l}`} />
                        <Area
                          type="monotone"
                          dataKey="pvGenerationKw"
                          name="توليد الألواح (kW)"
                          stroke="#d97706"
                          fill="#fef3c7"
                          strokeWidth={2}
                          isAnimationActive={false}
                        />
                        <Line
                          type="monotone"
                          dataKey="loadDemandKw"
                          name="الأحمال (kW)"
                          stroke="#0f172a"
                          strokeWidth={2}
                          dot={false}
                          isAnimationActive={false}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>

            {/* Jordan Market Compatible LiFePO4 Battery Catalog Table */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
                    ترشيح حزم بطاريات LiFePO4 المتوفرة في السوق الأردني (انقر للاعتماد)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    الأسعار شاملة للوحدات المعيارية؛ التكلفة الفعلية لكل kWh مُسلّم طوال العمر التشغيلي بالفلس.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-right">
                  <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3 font-bold">الماركة والفئة</th>
                      <th className="py-2.5 px-3 font-bold">التشكيلة والعدد</th>
                      <th className="py-2.5 px-3 font-bold">المستفاد الفعلي</th>
                      <th className="py-2.5 px-3 font-bold">العمر والدورات</th>
                      <th className="py-2.5 px-3 font-bold">التكلفة التقديرية</th>
                      <th className="py-2.5 px-3 font-bold">كلفة kWh العمري</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {result.matchedModels.map((m) => {
                      const isSel = m.spec.id === selectedModel.spec.id;
                      return (
                        <tr
                          key={m.spec.id}
                          onClick={() => updateInput({ selectedBrandId: m.spec.id })}
                          className={`cursor-pointer transition-colors ${
                            isSel ? 'bg-amber-50/90 font-semibold' : 'hover:bg-slate-50'
                          }`}
                        >
                          <td className="py-2.5 px-3">
                            <div className="font-extrabold text-slate-900">{m.spec.brand}</div>
                            <div className="text-[10px] text-slate-500">{m.spec.voltageClassAr}</div>
                          </td>
                          <td className="py-2.5 px-3 font-mono-num text-slate-800">
                            {m.moduleCount} × {m.moduleUnitKwh} kWh ({m.totalNominalKwh} kWh)
                          </td>
                          <td className="py-2.5 px-3 font-mono-num font-bold text-emerald-700">
                            {m.usableKwh} kWh ({m.spec.dodPct}% DoD)
                          </td>
                          <td className="py-2.5 px-3 font-mono-num text-slate-700">
                            {fmt(m.spec.cycleLife)} دورة · {m.spec.warrantyYears} س
                          </td>
                          <td className="py-2.5 px-3 font-mono-num font-extrabold text-slate-900">
                            {fmt(m.estimatedCostJod)} د.أ
                          </td>
                          <td className="py-2.5 px-3 font-mono-num text-amber-800 font-bold">
                            {m.costPerDeliveredLifetimeKwhFils} فلس
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-600">
                  الحزمة المعتمدة: <strong className="text-slate-900">{selectedModel.spec.brand}</strong> ({selectedModel.spec.compatibilityAr})
                </span>
                {onOpenQuotePage && (
                  <button
                    type="button"
                    onClick={onOpenQuotePage}
                    className="font-extrabold text-amber-800 hover:text-slate-950 underline underline-offset-4 cursor-pointer"
                  >
                    طلب عروض أسعار لهذ الحزمة في الأردن
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
          </>
        ) : (
          <SurgeLoadCalculator />
        )}
      </div>

      {/* Offscreen Fixed 794px A4 Capture Stage for Battery PDF Export */}
      {isExportingPdf && (
        <div
          ref={pdfStageRef}
          aria-hidden="true"
          dir="rtl"
          style={{
            position: 'fixed',
            top: 0,
            left: '-12000px',
            width: '794px',
            backgroundColor: '#ffffff',
            padding: '28px 32px',
            boxSizing: 'border-box',
            pointerEvents: 'none',
            zIndex: -1,
          }}
          className="space-y-4"
        >
          <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4">
            <div className="flex items-center gap-3.5">
              <img
                src={BRAND_LOGO_SRC}
                alt="الشعار الرسمي لمنصة شمسنا الأردن"
                width={64}
                height={64}
                decoding="async"
                className="w-16 h-16 rounded-2xl object-cover border border-slate-200"
              />
              <div>
                <div className="text-xs font-bold text-amber-700">
                  شمسنا الأردن · دراسة تحجيم بطاريات الليثيوم (LiFePO4)
                </div>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  تقرير تحجيم التخزين لأنظمة{' '}
                  {input.systemMode === 'off_grid' ? 'الاستقلالية التامة (Off-Grid)' : 'الهجين (Hybrid)'}
                </h2>
              </div>
            </div>
            <div className="text-left font-mono-num text-xs text-slate-600">
              <div className="font-bold text-slate-900">{result.governorateNameAr}</div>
              <div>
                {selectedModel.totalNominalKwh} kWh ({selectedModel.moduleCount} × {selectedModel.moduleUnitKwh} kWh)
              </div>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-3 text-xs">
            <div className="border border-slate-200 bg-slate-50 rounded-xl p-3">
              <div className="text-slate-500">الاستهلاك اليومي</div>
              <div className="font-mono-num font-extrabold text-slate-900 text-base mt-0.5">
                {result.totalDailyKwh} kWh
              </div>
              <div className="text-[10px] text-slate-500 font-mono-num">
                نهاري {result.dayLoadKwh} · ليلي {result.nightLoadKwh}
              </div>
            </div>
            <div className="border border-slate-200 bg-slate-50 rounded-xl p-3">
              <div className="text-slate-500">السعة الاسمية المطلوبة</div>
              <div className="font-mono-num font-extrabold text-amber-800 text-base mt-0.5">
                {result.recommendedNominalKwh} kWh
              </div>
              <div className="text-[10px] text-slate-500 font-mono-num">
                {fmt(result.recommendedAhAtBus)} Ah @ {result.busVoltageV}V
              </div>
            </div>
            <div className="border border-slate-200 bg-slate-50 rounded-xl p-3">
              <div className="text-slate-500">الحزمة المعتمدة</div>
              <div className="font-mono-num font-extrabold text-emerald-700 text-base mt-0.5">
                {selectedModel.totalNominalKwh} kWh
              </div>
              <div className="text-[10px] text-slate-500 font-mono-num">
                مستفاد {selectedModel.usableKwh} kWh · {fmt(selectedModel.estimatedCostJod)} د.أ
              </div>
            </div>
            <div className="border border-slate-200 bg-slate-50 rounded-xl p-3">
              <div className="text-slate-500">العاكس وكابلات DC</div>
              <div className="font-mono-num font-extrabold text-slate-900 text-base mt-0.5">
                {result.recommendedInverterKw} kW · {result.recommendedDcCableMm2} mm²
              </div>
              <div className="text-[10px] text-slate-500 font-mono-num">
                قاطع {result.recommendedDcBreakerA}A · {result.recommendedPvKwp} kWp ألواح
              </div>
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="bg-slate-900 text-white px-4 py-2 text-xs font-extrabold">
              جدول أحمال الأجهزة الكهربائية المعتمدة في التحجيم
            </div>
            <table className="w-full text-[11px] text-right">
              <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="py-1.5 px-3 font-bold">الجهاز</th>
                  <th className="py-1.5 px-3 font-bold">القدرة × العدد</th>
                  <th className="py-1.5 px-3 font-bold">نهار / ليل</th>
                  <th className="py-1.5 px-3 font-bold">معامل الإقلاع</th>
                  <th className="py-1.5 px-3 font-bold">الطاقة اليومية</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono-num">
                {input.loads
                  .filter((l) => l.enabled)
                  .map((l) => (
                    <tr key={l.id}>
                      <td className="py-1.5 px-3 font-sans font-bold text-slate-900">{l.nameAr}</td>
                      <td className="py-1.5 px-3">{l.watts}W × {l.qty}</td>
                      <td className="py-1.5 px-3">{l.dayHours}س / {l.nightHours}س</td>
                      <td className="py-1.5 px-3">{l.surgeMultiplier}×</td>
                      <td className="py-1.5 px-3 font-bold">
                        {fmt((l.watts * l.qty * (l.dayHours + l.nightHours)) / 1000, 2)} kWh
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          <div className="border border-slate-200 rounded-xl p-3 bg-slate-50 text-[11px] text-slate-700 leading-relaxed">
            <strong>الخلاصة الهندسية والتوصيات:</strong> تم تحجيم المنظومة وفق {input.systemMode === 'off_grid' ? `${input.autonomyDays} يوم استقلالية` : `${input.autonomyHours} ساعة صمود`} وبعمق تفريغ {input.dodPct}% ومعامل تصحيح حراري {Math.round(result.tempDeratingFactor * 100)}% عند {input.ambientTempC}°C، مما يحقق صموداً ليلياً بنسبة أدنى {result.minSimulatedSocPct}% من الشحن مع قدرة تفريغ مستمرة {selectedModel.maxContinuousPowerKw} kW؛ إشراف: م. مؤمنة أحمد العليمات.
          </div>
        </div>
      )}
    </section>
  );
};

export default BatterySizingCalculatorPage;
