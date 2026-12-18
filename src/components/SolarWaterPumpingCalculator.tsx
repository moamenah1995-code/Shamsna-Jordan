import React, { useMemo, useRef, useState } from 'react';
import { toJpeg } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  AlertTriangle,
  ArrowRight,
  Cable,
  CheckCircle2,
  Download,
  Droplets,
  Fuel,
  Gauge,
  Loader2,
  MapPin,
  Sprout,
  Sun,
  Waves,
  Zap,
} from 'lucide-react';
import { JORDAN_GOVERNORATES } from '../data/jordanSolarData';
import {
  PUMPING_REGION_PRESETS,
  PumpingRegionPresetId,
  PumpingSystemType,
  SolarPumpingInput,
  calculateSolarWaterPumping,
  createDefaultPumpingInput,
} from '../utils/solarPumpingEngine';
import { BRAND_LOGO_SRC, BrandLogo } from './BrandLogo';

interface SolarWaterPumpingCalculatorProps {
  onBackHome?: () => void;
  onOpenQuotePage?: () => void;
  initialGovernorateId?: string;
}

const fmt = (val: number, decimals = 0) =>
  new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(val);

export const SolarWaterPumpingCalculator: React.FC<SolarWaterPumpingCalculatorProps> = ({
  onBackHome,
  onOpenQuotePage,
  initialGovernorateId,
}) => {
  const [activePresetId, setActivePresetId] = useState<PumpingRegionPresetId>('azraq_deep');
  const [input, setInput] = useState<SolarPumpingInput>(() => {
    const def = createDefaultPumpingInput();
    if (initialGovernorateId) def.governorateId = initialGovernorateId;
    return def;
  });
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportError, setExportError] = useState('');
  const pdfStageRef = useRef<HTMLDivElement | null>(null);

  const result = useMemo(() => calculateSolarWaterPumping(input), [input]);

  const updateInput = (patch: Partial<SolarPumpingInput>) => {
    setInput((prev) => ({ ...prev, ...patch }));
  };

  const handleApplyPreset = (presetId: PumpingRegionPresetId) => {
    const preset = PUMPING_REGION_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePresetId(presetId);
    updateInput({
      governorateId: preset.governorateId,
      regionLabelAr: preset.regionLabelAr,
      systemType: preset.systemType,
      dailyWaterM3: preset.dailyWaterM3,
      staticDepthM: preset.staticDepthM,
      drawdownM: preset.drawdownM,
      tankElevationM: preset.tankElevationM,
      pipeLengthM: preset.pipeLengthM,
      pipeDiameterInch: preset.pipeDiameterInch,
      pumpingHoursPerDay: preset.pumpingHoursPerDay,
      dripPressureBar: preset.dripPressureBar,
    });
  };

  const handleExportPdf = async () => {
    if (isExportingPdf) return;
    setExportError('');
    setIsExportingPdf(true);
    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      await new Promise((r) => setTimeout(r, 400));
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

      pdf.save(`shamsna-solar-pumping-${result.recommendedPvKwp}kWp.pdf`);
    } catch (err) {
      console.error('Solar pumping PDF error:', err);
      setExportError('تعذر تصدير ملف PDF حالياً، يرجى المحاولة مرة أخرى.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <section dir="rtl" className="py-8 sm:py-12 bg-slate-50 min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Header Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <BrandLogo variant="seal" sizeClass="w-14 h-14 sm:w-16 sm:h-16" alt="شعار شمسنا الأردن" />
            <div className="space-y-1">
              <div className="text-xs font-semibold text-emerald-800 flex flex-wrap items-center gap-2">
                <Sprout className="w-3.5 h-3.5" aria-hidden="true" />
                <span>حاسبة الزراعة والضخ الشمسي في الأردن</span>
                <span aria-hidden="true">·</span>
                <span>الأزرق · المفرق · غور الأردن · البادية</span>
              </div>
              <h1 className="font-display text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 text-balance">
                تحجيم أنظمة ضخ المياه والآبار الزراعية بالطاقة الشمسية (AC VFD / DC)
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 max-w-3xl leading-relaxed">
                وحدة هندسية متخصصة لحساب إجمالي الرفع الهيدروليكي (TDH)، قدرة المضخة (HP/kW)، محول التردد (Solar VFD)، مصفوفة الألواح (بدون صافي فوترة وبدون بطاريات)، كابل البئر، وسعة البركة التجميعية مقارنة بالديزل.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => void handleExportPdf()}
              disabled={isExportingPdf}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-500 disabled:opacity-65 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              {isExportingPdf ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>جاري التجهيز...</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>تصدير دراسة الضخ PDF</span>
                </>
              )}
            </button>

            {onBackHome && (
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                <span>العودة</span>
              </button>
            )}
          </div>
        </div>

        {exportError && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl px-4 py-3">
            {exportError}
          </div>
        )}

        {/* Regional Agricultural Presets */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PUMPING_REGION_PRESETS.map((preset) => {
            const active = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplyPreset(preset.id)}
                className={`text-right p-3.5 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-800 border-slate-200 hover:border-emerald-500'
                }`}
              >
                <div className="text-xs sm:text-sm font-extrabold">{preset.titleAr}</div>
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

        {/* Main 2-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Controls */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <h2 className="font-display text-base font-extrabold text-slate-900 pb-2.5 border-b border-slate-100">
              1. معطيات البئر والمضخة والري
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label htmlFor="pump-gov" className="block font-bold text-slate-700 mb-1">
                  المحافظة / المنطقة الزراعية
                </label>
                <select
                  id="pump-gov"
                  value={input.governorateId}
                  onChange={(e) => {
                    const g = JORDAN_GOVERNORATES.find((x) => x.id === e.target.value);
                    updateInput({
                      governorateId: e.target.value,
                      regionLabelAr: g?.nameAr ?? input.regionLabelAr,
                    });
                  }}
                  className="w-full px-3 py-2 font-bold bg-slate-50 border border-slate-300 rounded-xl"
                >
                  {JORDAN_GOVERNORATES.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.nameAr} ({g.psh} PSH)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="pump-type" className="block font-bold text-slate-700 mb-1">
                  نوع المضخة ونظام القيادة
                </label>
                <select
                  id="pump-type"
                  value={input.systemType}
                  onChange={(e) =>
                    updateInput({ systemType: e.target.value as PumpingSystemType })
                  }
                  className="w-full px-3 py-2 font-bold bg-slate-50 border border-slate-300 rounded-xl"
                >
                  <option value="ac_vfd_submersible">غاطسة AC 3 فاز + Solar VFD</option>
                  <option value="ac_surface_drip">سطحية / ري بالتنقيط + VFD</option>
                  <option value="dc_brushless">مضخة DC Brushless مباشرة</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  الاحتياج اليومي (م³/يوم)
                </label>
                <input
                  type="number"
                  min={2}
                  max={2000}
                  value={input.dailyWaterM3}
                  onChange={(e) => updateInput({ dailyWaterM3: Number(e.target.value) })}
                  className="w-full px-3 py-2 font-mono-num font-bold bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  ساعات الضخ الفعالة (ساعة/يوم)
                </label>
                <input
                  type="number"
                  min={3.5}
                  max={8.5}
                  step={0.5}
                  value={input.pumpingHoursPerDay}
                  onChange={(e) => updateInput({ pumpingHoursPerDay: Number(e.target.value) })}
                  className="w-full px-3 py-2 font-mono-num font-bold bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  العمق الساكن للبئر (متر)
                </label>
                <input
                  type="number"
                  min={0}
                  max={400}
                  value={input.staticDepthM}
                  onChange={(e) => updateInput({ staticDepthM: Number(e.target.value) })}
                  className="w-full px-3 py-2 font-mono-num font-bold bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  هبوط المنسوب Drawdown (متر)
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={input.drawdownM}
                  onChange={(e) => updateInput({ drawdownM: Number(e.target.value) })}
                  className="w-full px-3 py-2 font-mono-num font-bold bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  ارتفاع الخزان/البركة (متر)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={input.tankElevationM}
                  onChange={(e) => updateInput({ tankElevationM: Number(e.target.value) })}
                  className="w-full px-3 py-2 font-mono-num font-bold bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  ضغط شبكة التنقيط (Bar)
                </label>
                <input
                  type="number"
                  min={0}
                  max={6}
                  step={0.1}
                  value={input.dripPressureBar}
                  onChange={(e) => updateInput({ dripPressureBar: Number(e.target.value) })}
                  className="w-full px-3 py-2 font-mono-num font-bold bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  طول الأنبوب الكلي (متر)
                </label>
                <input
                  type="number"
                  min={10}
                  max={2000}
                  value={input.pipeLengthM}
                  onChange={(e) => updateInput({ pipeLengthM: Number(e.target.value) })}
                  className="w-full px-3 py-2 font-mono-num font-bold bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  قطر الأنبوب (إنش)
                </label>
                <select
                  value={input.pipeDiameterInch}
                  onChange={(e) => updateInput({ pipeDiameterInch: Number(e.target.value) })}
                  className="w-full px-3 py-2 font-mono-num font-bold bg-slate-50 border border-slate-300 rounded-xl"
                >
                  {[1.5, 2, 2.5, 3, 4, 6].map((d) => (
                    <option key={d} value={d}>
                      {d} إنش
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  سعر الديزل للمقارنة (د.أ/لتر)
                </label>
                <input
                  type="number"
                  min={0.2}
                  max={2.5}
                  step={0.02}
                  value={input.dieselPriceJodPerL}
                  onChange={(e) => updateInput({ dieselPriceJodPerL: Number(e.target.value) })}
                  className="w-full px-3 py-2 font-mono-num font-bold bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  أيام الضخ سنوياً
                </label>
                <input
                  type="number"
                  min={60}
                  max={365}
                  value={input.operatingDaysPerYear}
                  onChange={(e) => updateInput({ operatingDaysPerYear: Number(e.target.value) })}
                  className="w-full px-3 py-2 font-mono-num font-bold bg-slate-50 border border-slate-300 rounded-xl"
                />
              </div>
            </div>
          </div>

          {/* Right Engineering Results */}
          <div className="lg:col-span-7 space-y-5">
            {/* Key Sizing Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-slate-900 text-white rounded-2xl p-4">
                <div className="text-[11px] text-amber-300 font-bold flex items-center gap-1">
                  <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>قدرة الألواح المطلوبة</span>
                </div>
                <div className="font-mono-num text-2xl font-extrabold mt-1">
                  {result.recommendedPvKwp} kWp
                </div>
                <div className="text-[11px] text-slate-300 font-mono-num mt-0.5">
                  {result.panelCount} لوح ({input.panelWattage}W) · ×{result.pvOversizingFactor}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-4">
                <div className="text-[11px] text-slate-500 font-bold flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                  <span>المضخة والإنفيرتر VFD</span>
                </div>
                <div className="font-mono-num text-xl font-extrabold text-slate-900 mt-1">
                  {result.recommendedPumpMotorHp} HP ({result.recommendedPumpMotorKw} kW)
                </div>
                <div className="text-[11px] text-emerald-700 font-bold mt-0.5 font-mono-num">
                  {result.recommendedVfdKw ? `VFD مقترح: ${result.recommendedVfdKw} kW` : 'تحكم DC MPPT مباشر'}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-4">
                <div className="text-[11px] text-slate-500 font-bold flex items-center gap-1">
                  <Waves className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                  <span>الرفع الكلي (TDH)</span>
                </div>
                <div className="font-mono-num text-2xl font-extrabold text-slate-900 mt-1">
                  {result.totalDynamicHeadM} م
                </div>
                <div className="text-[11px] text-slate-500 font-mono-num mt-0.5">
                  التدفق: {result.flowRateM3PerHr} م³/س ({result.flowRateLitersPerMin} ل/د)
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-4">
                <div className="text-[11px] text-slate-500 font-bold flex items-center gap-1">
                  <Fuel className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  <span>استرداد مقابل الديزل</span>
                </div>
                <div className="font-mono-num text-2xl font-extrabold text-emerald-700 mt-1">
                  {result.paybackYears ? `${result.paybackYears} سنة` : '—'}
                </div>
                <div className="text-[11px] text-slate-600 font-mono-num mt-0.5">
                  وفر: {fmt(result.annualDieselCostSavedJod)} د.أ/سنة
                </div>
              </div>
            </div>

            {/* Hydraulic & Cable Engineering Breakdown */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <h3 className="font-display text-base font-extrabold text-slate-900 flex items-center gap-2">
                  <Gauge className="w-4 h-4 text-amber-700" aria-hidden="true" />
                  <span>تفاصيل الحسابات الهيدروليكية والكهربائية والجدوى الزراعية</span>
                </h3>
                <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1">
                  بدون صافي فوترة · بدون بطاريات
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1.5">
                  <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
                    <Droplets className="w-3.5 h-3.5 text-sky-700" aria-hidden="true" />
                    <span>مكونات الرفع الكلي (TDH = {result.totalDynamicHeadM} م)</span>
                  </div>
                  <div className="flex justify-between text-slate-600 font-mono-num">
                    <span>العمق الساكن + الهبوط:</span>
                    <strong>{input.staticDepthM + input.drawdownM} م</strong>
                  </div>
                  <div className="flex justify-between text-slate-600 font-mono-num">
                    <span>ارتفاع الخزان + ضغط التنقيط:</span>
                    <strong>{(input.tankElevationM + result.pressureHeadM).toFixed(1)} م</strong>
                  </div>
                  <div className="flex justify-between text-slate-600 font-mono-num">
                    <span>ضياع الاحتكاك (Hazen-Williams):</span>
                    <strong>{result.frictionLossM} م</strong>
                  </div>
                  <div className="flex justify-between text-slate-800 font-bold pt-1 border-t border-slate-200 font-mono-num">
                    <span>سعة البركة التجميعية الموصى بها:</span>
                    <span>{result.recommendedReservoirM3} م³ (صمود 1.5 يوم)</span>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1.5">
                  <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
                    <Cable className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                    <span>المواصفات الكهربائية والكلفة التقديرية</span>
                  </div>
                  <div className="flex justify-between text-slate-600 font-mono-num">
                    <span>كابل البئر الغاطس:</span>
                    <strong>{result.submersibleCableMm2} mm² (هبوط {result.cableVoltageDropPct}%)</strong>
                  </div>
                  <div className="flex justify-between text-slate-600 font-mono-num">
                    <span>زاوية التركيب المثلى في {result.governorateNameAr}:</span>
                    <strong>{result.optimalTiltDeg}° جنوباً</strong>
                  </div>
                  <div className="flex justify-between text-slate-600 font-mono-num">
                    <span>التكلفة التقديرية للألواح + VFD:</span>
                    <strong>{fmt(result.estimatedSolarCapexJod)} د.أ</strong>
                  </div>
                  <div className="flex justify-between text-emerald-800 font-bold pt-1 border-t border-slate-200 font-mono-num">
                    <span>الديزل الموفّر سنوياً:</span>
                    <span>{fmt(result.annualDieselLitersSaved)} لتر ({result.co2AvoidedTonsPerYear} طن CO₂)</span>
                  </div>
                </div>
              </div>

              <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 space-y-2">
                <div className="text-xs font-extrabold text-amber-950 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                  <span>تنبيهات التنفيذ الميداني لأنظمة الضخ الزراعي في الأردن:</span>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-800 leading-relaxed">
                  {result.fieldWarningsAr.map((warn, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{warn}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {onOpenQuotePage && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
                  <span className="text-slate-600 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                    <span>مخصص لمناطق {input.regionLabelAr || result.governorateNameAr}</span>
                  </span>
                  <button
                    type="button"
                    onClick={onOpenQuotePage}
                    className="font-extrabold text-emerald-800 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
                  >
                    اطلب دراسة ومقارنة عروض أسعار لأنظمة الضخ الزراعي
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Offscreen A4 PDF Capture Stage */}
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
          <div className="flex items-center justify-between border-b-2 border-slate-900 pb-3">
            <div className="flex items-center gap-3">
              <img
                src={BRAND_LOGO_SRC}
                alt="شعار شمسنا الأردن"
                width={56}
                height={56}
                decoding="async"
                className="w-14 h-14 rounded-xl object-cover border border-slate-200"
              />
              <div>
                <div className="text-xs font-bold text-emerald-800">
                  شمسنا الأردن · دراسة هندسية للضخ الشمسي الزراعي
                </div>
                <h2 className="font-display text-lg font-extrabold text-slate-900">
                  تقرير تحجيم منظومة الضخ الشمسي ({result.governorateNameAr} — {result.recommendedPvKwp} kWp)
                </h2>
              </div>
            </div>
            <div className="text-left text-xs font-mono-num text-slate-600">
              <div className="font-bold text-slate-900">{fmt(input.dailyWaterM3)} م³/يوم</div>
              <div>TDH: {result.totalDynamicHeadM} m</div>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-3 text-xs">
            <div className="border border-slate-200 bg-slate-50 rounded-xl p-3">
              <div className="text-slate-500">الألواح المطلوبة</div>
              <div className="font-mono-num font-extrabold text-slate-900 text-base">
                {result.recommendedPvKwp} kWp
              </div>
              <div className="text-[10px] text-slate-600">{result.panelCount} لوح ({input.panelWattage}W)</div>
            </div>
            <div className="border border-slate-200 bg-slate-50 rounded-xl p-3">
              <div className="text-slate-500">المضخة والمحول</div>
              <div className="font-mono-num font-extrabold text-slate-900 text-base">
                {result.recommendedPumpMotorHp} HP
              </div>
              <div className="text-[10px] text-slate-600">
                {result.recommendedVfdKw ? `VFD ${result.recommendedVfdKw} kW` : 'DC Direct'}
              </div>
            </div>
            <div className="border border-slate-200 bg-slate-50 rounded-xl p-3">
              <div className="text-slate-500">كلفة التأسيس التقديرية</div>
              <div className="font-mono-num font-extrabold text-amber-800 text-base">
                {fmt(result.estimatedSolarCapexJod)} د.أ
              </div>
              <div className="text-[10px] text-slate-600">بدون صافي فوترة/بطاريات</div>
            </div>
            <div className="border border-slate-200 bg-slate-50 rounded-xl p-3">
              <div className="text-slate-500">الاسترداد مقابل الديزل</div>
              <div className="font-mono-num font-extrabold text-emerald-700 text-base">
                {result.paybackYears ? `${result.paybackYears} سنة` : '—'}
              </div>
              <div className="text-[10px] text-slate-600">وفر {fmt(result.annualDieselCostSavedJod)} د.أ/سنة</div>
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl p-4 text-xs space-y-1.5 text-slate-700">
            <div className="font-bold text-slate-900">ملاحظات التنفيذ والحماية (شمسنا الأردن):</div>
            {result.fieldWarningsAr.map((w, idx) => (
              <div key={idx}>• {w}</div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

export default SolarWaterPumpingCalculator;
