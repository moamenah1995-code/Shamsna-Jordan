import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarRange,
  CheckCircle2,
  Compass,
  MapPin,
  Sliders,
  Sun,
  TrendingUp,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { JORDAN_GOVERNORATES } from '../data/jordanSolarData';
import {
  TiltStrategyId,
  analyzeGovernorateTiltAngles,
  getAllGovernoratesTiltComparison,
} from '../utils/tiltOptimizerEngine';
import { formatJod, formatNumber } from '../utils/calculatorEngine';

interface TiltAngleOptimizerToolProps {
  initialGovernorateId?: string;
  initialSystemSizeKwp?: number;
  initialBaselineTiltDeg?: number;
  onApplyToCalculator?: (patch: { governorateId: string; tiltDeg: number; azimuthDeg: number }) => void;
  onBackHome?: () => void;
}

export const TiltAngleOptimizerTool: React.FC<TiltAngleOptimizerToolProps> = ({
  initialGovernorateId = 'amman',
  initialSystemSizeKwp = 6,
  initialBaselineTiltDeg = 10,
  onApplyToCalculator,
  onBackHome,
}) => {
  const [governorateId, setGovernorateId] = useState<string>(initialGovernorateId);
  const [systemSizeKwp, setSystemSizeKwp] = useState<number>(
    Math.max(1, Math.min(200, initialSystemSizeKwp))
  );
  const [customBaselineTiltDeg, setCustomBaselineTiltDeg] = useState<number>(
    Math.max(0, Math.min(60, Math.round(initialBaselineTiltDeg)))
  );
  const [albedo, setAlbedo] = useState<number>(0.2);
  const [selectedStrategy, setSelectedStrategy] = useState<TiltStrategyId>('two_season');
  const [selectedMonthIndex, setSelectedMonthIndex] = useState<number>(12); // Dec default or adjustable
  const [appliedBannerAr, setAppliedBannerAr] = useState<string | null>(null);

  const analysis = useMemo(
    () =>
      analyzeGovernorateTiltAngles({
        governorateId,
        systemPr: 0.79,
        customBaselineTiltDeg,
        albedo,
      }),
    [governorateId, customBaselineTiltDeg, albedo]
  );

  const allGovRows = useMemo(() => getAllGovernoratesTiltComparison(0.79), []);

  const activeStrategyObj =
    analysis.strategies.find((s) => s.id === selectedStrategy) ?? analysis.strategies[2];

  const activeMonthPoint =
    analysis.monthlyPoints.find((m) => m.monthIndex === selectedMonthIndex) ??
    analysis.monthlyPoints[0];

  const baselineStrategy = analysis.strategies[0]; // 10 deg baseline
  const fixedStrategy = analysis.strategies[1]; // fixed annual

  const annualKwhGainVsFlat = Math.round(
    (activeStrategyObj.annualSpecificYieldKwhPerKwp -
      baselineStrategy.annualSpecificYieldKwhPerKwp) *
      systemSizeKwp
  );
  const annualKwhGainVsCustom = Math.round(
    (activeStrategyObj.annualSpecificYieldKwhPerKwp - analysis.annualSpecificYieldCustom) *
      systemSizeKwp
  );

  const handleApplyTilt = (tiltDeg: number, labelAr: string) => {
    if (!onApplyToCalculator) return;
    onApplyToCalculator({
      governorateId,
      tiltDeg,
      azimuthDeg: 180,
    });
    setAppliedBannerAr(
      `تم اعتماد ${labelAr} (${tiltDeg}° جنوباً) لمحافظة ${analysis.governorate.nameAr} داخل الحاسبة.`
    );
    setTimeout(() => setAppliedBannerAr(null), 5000);
  };

  // SVG angle geometry helper
  const radTilt = (activeMonthPoint.optimalTiltDeg * Math.PI) / 180;
  const radFixed = (analysis.optimalFixedAnnualTiltDeg * Math.PI) / 180;
  const sunElevRad = (activeMonthPoint.noonSunElevationDeg * Math.PI) / 180;
  const rayX = 160 + Math.cos(sunElevRad) * 95;
  const rayY = 128 - Math.sin(sunElevRad) * 95;

  return (
    <div dir="rtl" className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Header */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 border border-slate-800 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-400">
              <Compass className="w-4 h-4" aria-hidden="true" />
              <span>محرك الهندسة الشمسية · Hay-Davies POA Transposition · جميع المحافظات الـ 12</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight">
              أداة حساب زاوية الميل المثالية (Tilt Angle) شهرياً وموسمياً في الأردن
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              تعتمد الأداة معادلات الهندسة الفلكية (Solar Declination, Liu-Jordan &amp; Hay-Davies Anisotropic Sky Model)
              المعايرة مع إشعاع <strong className="text-white">PVGIS 5.3</strong> لحساب الزاوية المثلى لكل شهر ولكل فصل،
              ومقارنة الزاوية الثابتة بالضبط الموسمي لرفع التوليد السنوي بنسبة{' '}
              <strong className="text-emerald-400 font-mono-num">
                +{analysis.bestGainVsCustomBaselinePct > 0 ? analysis.bestGainVsCustomBaselinePct : activeStrategyObj.gainVsFlatPct}%
              </strong>
              .
            </p>
          </div>
          {onBackHome && (
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4 rotate-180" aria-hidden="true" />
              <span>العودة</span>
            </button>
          )}
        </div>

        {/* Interactive Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-slate-800 text-xs">
          <div>
            <label htmlFor="tilt-gov-select" className="block text-slate-400 font-semibold mb-1.5">
              المحافظة (خط العرض Lat)
            </label>
            <select
              id="tilt-gov-select"
              value={governorateId}
              onChange={(e) => setGovernorateId(e.target.value)}
              className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 text-white rounded-xl font-bold cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400"
            >
              {JORDAN_GOVERNORATES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.nameAr} ({g.lat.toFixed(2)}°N · {g.psh} PSH)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="tilt-kwp-input" className="block text-slate-400 font-semibold mb-1.5">
              قدرة النظام للمحاكاة (kWp)
            </label>
            <input
              id="tilt-kwp-input"
              type="number"
              min={1}
              max={500}
              step={0.5}
              value={systemSizeKwp}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v)) setSystemSizeKwp(Math.max(1, Math.min(500, v)));
              }}
              className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 text-white rounded-xl font-mono-num font-bold focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          <div>
            <label htmlFor="tilt-baseline-range" className="block text-slate-400 font-semibold mb-1.5">
              زاوية السطح الحالية/المرجعية: <strong className="text-amber-400 font-mono-num">{customBaselineTiltDeg}°</strong>
            </label>
            <input
              id="tilt-baseline-range"
              type="range"
              min={0}
              max={45}
              step={1}
              value={customBaselineTiltDeg}
              onChange={(e) => setCustomBaselineTiltDeg(Number(e.target.value))}
              className="w-full accent-amber-400 cursor-pointer mt-1.5"
            />
          </div>

          <div>
            <label htmlFor="tilt-albedo-select" className="block text-slate-400 font-semibold mb-1.5">
              انعكاس السطح (Ground Albedo)
            </label>
            <select
              id="tilt-albedo-select"
              value={albedo}
              onChange={(e) => setAlbedo(Number(e.target.value))}
              className="w-full px-3 py-2.5 bg-slate-800 border border-slate-700 text-white rounded-xl font-bold cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-400"
            >
              <option value={0.2}>خرسانة قياسية / إسفلت (0.20)</option>
              <option value={0.28}>بلاط حجري أبيض / حجر عمّاني (0.28)</option>
              <option value={0.35}>سطح معزول أبيض عاكس Cool Roof (0.35)</option>
              <option value={0.14}>ساندوتش بانل داكن / تربة (0.14)</option>
            </select>
          </div>
        </div>
      </div>

      {appliedBannerAr && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-950 rounded-2xl px-4 py-3 text-xs sm:text-sm font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
          <span>{appliedBannerAr}</span>
        </div>
      )}

      {/* Strategy KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1.5">
          <div className="text-xs font-semibold text-slate-500">الزاوية الثابتة المثلى (سنوياً)</div>
          <div className="font-mono-num text-2xl font-extrabold text-slate-900">
            {analysis.optimalFixedAnnualTiltDeg}°{' '}
            <span className="text-xs font-bold text-slate-500">جنوباً 180°</span>
          </div>
          <div className="text-xs text-slate-600 font-mono-num">
            {formatJod(fixedStrategy.annualSpecificYieldKwhPerKwp)} kWh/kWp/yr
          </div>
          {onApplyToCalculator && (
            <button
              type="button"
              onClick={() => handleApplyTilt(analysis.optimalFixedAnnualTiltDeg, 'الزاوية السنوية المثلى')}
              className="mt-1 text-[11px] font-extrabold text-amber-800 hover:text-slate-900 underline cursor-pointer"
            >
              تطبيق في الحاسبة
            </button>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1.5">
          <div className="text-xs font-semibold text-slate-500">زاوية الصيف والشتاء (تعديل مرتين)</div>
          <div className="font-mono-num text-xl font-extrabold text-amber-700">
            {analysis.twoSeasonTilts.summerAprToSepDeg}° صيف · {analysis.twoSeasonTilts.winterOctToMarDeg}° شتاء
          </div>
          <div className="text-xs text-emerald-700 font-bold font-mono-num">
            +{analysis.strategies[2].gainVsFlatPct}% عن 10° · +{analysis.strategies[2].gainVsFixedPct}% عن الثابتة
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1.5">
          <div className="text-xs font-semibold text-slate-500">التعديل الفصلي (4 فصول)</div>
          <div className="font-mono-num text-sm font-extrabold text-slate-900 leading-relaxed">
            شتاء {analysis.fourSeasonTilts.winterDecFebDeg}° · ربيع {analysis.fourSeasonTilts.springMarMayDeg}°
            <br />
            صيف {analysis.fourSeasonTilts.summerJunAugDeg}° · خريف {analysis.fourSeasonTilts.autumnSepNovDeg}°
          </div>
          <div className="text-xs text-emerald-700 font-bold font-mono-num">
            +{analysis.strategies[3].gainVsFlatPct}% عن 10° · +{analysis.strategies[3].gainVsFixedPct}% عن الثابتة
          </div>
        </div>

        <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 space-y-1.5">
          <div className="text-xs font-bold text-emerald-900">التعديل الشهري (أقصى إنتاج)</div>
          <div className="font-mono-num text-2xl font-extrabold text-emerald-800">
            +{analysis.strategies[4].gainVsFlatPct}%{' '}
            <span className="text-xs font-semibold text-emerald-700">عن السطح 10°</span>
          </div>
          <div className="text-xs text-slate-700 font-mono-num">
            إنتاج إضافي: +{formatJod(annualKwhGainVsFlat)} kWh/سنة ({systemSizeKwp} kWp)
          </div>
          <div className="text-[11px] text-emerald-800 font-mono-num">
            (+{analysis.strategies[4].gainVsFixedPct}% فوق الزاوية الثابتة {analysis.optimalFixedAnnualTiltDeg}°)
          </div>
        </div>
      </div>

      {/* Strategy Selector + Interactive Sun/Panel SVG Diagram */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Strategy Table */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-amber-600" aria-hidden="true" />
              <h2 className="font-display text-base font-extrabold text-slate-900">
                مقارنة استراتيجيات ضبط الميل ({analysis.governorate.nameAr})
              </h2>
            </div>
            <span className="text-xs font-mono-num text-slate-500">
              {systemSizeKwp} kWp · مقارنة بالمرجع {customBaselineTiltDeg}°
            </span>
          </div>

          <div className="space-y-2.5">
            {analysis.strategies.map((strat) => {
              const isSelected = strat.id === selectedStrategy;
              const deltaVsCustomPct = Number(
                (
                  ((strat.annualSpecificYieldKwhPerKwp - analysis.annualSpecificYieldCustom) /
                    Math.max(1, analysis.annualSpecificYieldCustom)) *
                  100
                ).toFixed(1)
              );

              return (
                <button
                  key={strat.id}
                  type="button"
                  onClick={() => setSelectedStrategy(strat.id)}
                  className={`w-full text-right rounded-xl border p-3.5 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-amber-50/70 border-amber-400'
                      : 'bg-slate-50/60 border-slate-200 hover:bg-slate-100/80'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-display text-xs sm:text-sm font-extrabold text-slate-900">
                      {strat.labelAr}
                    </div>
                    <div className="flex items-center gap-3 font-mono-num text-xs">
                      <span className="font-bold text-slate-800">
                        {formatJod(strat.annualSpecificYieldKwhPerKwp)} kWh/kWp
                      </span>
                      <span
                        className={`font-extrabold ${
                          strat.gainVsFlatPct >= 0 ? 'text-emerald-700' : 'text-slate-600'
                        }`}
                      >
                        {strat.gainVsFlatPct >= 0 ? `+${strat.gainVsFlatPct}%` : `${strat.gainVsFlatPct}%`} vs 10°
                      </span>
                      <span className="text-amber-800 font-bold">
                        {deltaVsCustomPct >= 0 ? `+${deltaVsCustomPct}%` : `${deltaVsCustomPct}%`} vs {customBaselineTiltDeg}°
                      </span>
                    </div>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                    <span>{strat.scheduleSummaryAr}</span>
                    <span className="font-mono-num text-slate-500">
                      تباعد صفوف (21 Dec): {strat.requiredRowPitchM} م
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {analysis.winterPitchWarningAr && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 flex items-start gap-2.5 text-xs text-amber-950 leading-relaxed">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{analysis.winterPitchWarningAr}</span>
            </div>
          )}

          {annualKwhGainVsCustom > 0 && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-950 font-medium">
              اعتماد استراتيجية <strong className="font-bold">{activeStrategyObj.labelAr}</strong> بدلاً من زاويتك
              المرجعية ({customBaselineTiltDeg}°) يزيد التوليد السنوي بمقدار{' '}
              <strong className="font-mono-num font-extrabold text-emerald-800">
                +{formatJod(annualKwhGainVsCustom)} kWh/سنة
              </strong>{' '}
              لنظام {systemSizeKwp} kWp.
            </div>
          )}
        </div>

        {/* Right: Interactive Monthly Angle Geometry Visualizer */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-amber-600" aria-hidden="true" />
                <span>محاكاة الزاوية لشهر: {activeMonthPoint.monthNameAr}</span>
              </h3>
              <span className="font-mono-num text-xs font-extrabold text-amber-700">
                زاوية مثلى: {activeMonthPoint.optimalTiltDeg}°
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              اختر الشهر لمعاينة ارتفاع الشمس وقت الظهيرة ({activeMonthPoint.noonSunElevationDeg}°) وزاوية التعامد المثالية.
            </p>
          </div>

          {/* Clean Technical SVG Diagram */}
          <div className="bg-slate-950 rounded-xl border border-slate-800 p-3">
            <svg viewBox="0 0 320 175" className="w-full h-44" role="img" aria-label="رسم هندسي لزاوية ميل اللوح وارتفاع الشمس">
              {/* Horizon / Roof Surface */}
              <line x1="20" y1="138" x2="300" y2="138" stroke="#475569" strokeWidth="2" />
              <text x="292" y="154" fill="#94a3b8" fontSize="10" textAnchor="end">الجنوب 180°</text>
              <text x="28" y="154" fill="#94a3b8" fontSize="10" textAnchor="start">الشمال 0°</text>

              {/* Sun Ray */}
              <line
                x1="160"
                y1="128"
                x2={rayX}
                y2={rayY}
                stroke="#fbbf24"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
              <circle cx={rayX} cy={rayY} r="9" fill="#f59e0b" />

              {/* Fixed Annual Reference Panel (dashed) */}
              <line
                x1={160 - Math.cos(radFixed) * 48}
                y1={128 + Math.sin(radFixed) * 48 - 18}
                x2={160 + Math.cos(radFixed) * 48}
                y2={128 - Math.sin(radFixed) * 48 - 18}
                stroke="#64748b"
                strokeWidth="2"
                strokeDasharray="3 3"
              />

              {/* Active Monthly Optimal Panel */}
              <line
                x1={160 - Math.cos(radTilt) * 52}
                y1={128 + Math.sin(radTilt) * 52 - 18}
                x2={160 + Math.cos(radTilt) * 52}
                y2={128 - Math.sin(radTilt) * 52 - 18}
                stroke="#38bdf8"
                strokeWidth="6"
                strokeLinecap="round"
              />

              {/* Labels */}
              <text x="22" y="24" fill="#f8fafc" fontSize="11" fontWeight="bold">
                الميل المثالي ({activeMonthPoint.monthNameAr}): {activeMonthPoint.optimalTiltDeg}°
              </text>
              <text x="22" y="42" fill="#fbbf24" fontSize="10">
                ارتفاع الشمس ظهراً: {activeMonthPoint.noonSunElevationDeg}°
              </text>
              <text x="22" y="58" fill="#94a3b8" fontSize="10">
                المرجع الثابت: {analysis.optimalFixedAnnualTiltDeg}°
              </text>
            </svg>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span>الشهر المختار ({activeMonthPoint.seasonAr}):</span>
              <span className="font-mono-num text-emerald-700">
                +{activeMonthPoint.monthlyOptimalGainVsFlatPct}% عن 10° ({activeMonthPoint.poaMonthlyOptKwhM2Day} kWh/m²/d)
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={12}
              step={1}
              value={selectedMonthIndex}
              onChange={(e) => setSelectedMonthIndex(Number(e.target.value))}
              aria-label="اختر الشهر"
              className="w-full accent-amber-500 cursor-pointer"
            />
            <div className="grid grid-cols-6 gap-1 text-[10px]">
              {analysis.monthlyPoints.map((m) => (
                <button
                  key={m.monthIndex}
                  type="button"
                  onClick={() => setSelectedMonthIndex(m.monthIndex)}
                  className={`py-1 px-1 rounded border font-bold transition-colors cursor-pointer ${
                    m.monthIndex === selectedMonthIndex
                      ? 'bg-slate-900 text-amber-400 border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {m.monthShortAr} ({m.optimalTiltDeg}°)
                </button>
              ))}
            </div>
          </div>

          {onApplyToCalculator && (
            <button
              type="button"
              onClick={() =>
                handleApplyTilt(
                  activeMonthPoint.optimalTiltDeg,
                  `زاوية شهر ${activeMonthPoint.monthNameAr}`
                )
              }
              className="w-full py-2.5 px-4 bg-amber-400 hover:bg-amber-500 text-slate-950 font-extrabold text-xs rounded-xl transition-colors cursor-pointer"
            >
              اعتماد زاوية {activeMonthPoint.optimalTiltDeg}° في الحاسبة الرئيسية
            </button>
          )}
        </div>
      </div>

      {/* Recharts Monthly Tilt Angle & POA Yield Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
              <CalendarRange className="w-4 h-4 text-amber-600" aria-hidden="true" />
              <span>تغيّر زاوية الميل المثالية على مدار 12 شهراً</span>
            </h3>
            <span className="text-[11px] font-mono-num text-slate-500">درجة (°)</span>
          </div>
          <div dir="ltr" className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={analysis.monthlyPoints} margin={{ top: 10, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="monthShortAr" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis domain={[0, 65]} tick={{ fontSize: 11, fill: '#64748b' }} width={36} />
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [
                    `${value}°`,
                    String(name),
                  ]}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar
                  dataKey="optimalTiltDeg"
                  name="الميل الشهري الأمثل (°)"
                  fill="#f59e0b"
                  radius={[4, 4, 0, 0]}
                />
                <Line
                  type="monotone"
                  dataKey="noonSunElevationDeg"
                  name="ارتفاع الشمس ظهراً (°)"
                  stroke="#0284c7"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Sun className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              <span>مقارنة الإشعاع اليومي على السطح المائل (POA kWh/m²/day)</span>
            </h3>
          </div>
          <div dir="ltr" className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analysis.monthlyPoints} margin={{ top: 10, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="monthShortAr" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} width={36} />
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [
                    `${formatNumber(Number(value), 2)} kWh/m²/d`,
                    String(name),
                  ]}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="poaFlat10KwhM2Day" name="ثابت 10°" fill="#94a3b8" radius={[3, 3, 0, 0]} />
                <Bar
                  dataKey="poaFixedAnnualKwhM2Day"
                  name={`ثابت ${analysis.optimalFixedAnnualTiltDeg}°`}
                  fill="#0f172a"
                  radius={[3, 3, 0, 0]}
                />
                <Bar dataKey="poaMonthlyOptKwhM2Day" name="ضبط شهري" fill="#059669" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 12-Month Breakdown Table */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
        <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
          الجدول الشهري والموسمي لزاوية الميل والإشعاع في {analysis.governorate.nameAr}
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-2.5 px-3 font-bold">الشهر</th>
                <th className="py-2.5 px-3 font-bold">الفصل</th>
                <th className="py-2.5 px-3 font-bold">الميل الشهري الأمثل</th>
                <th className="py-2.5 px-3 font-bold">ارتفاع الشمس ظهراً</th>
                <th className="py-2.5 px-3 font-bold">POA @ 10°</th>
                <th className="py-2.5 px-3 font-bold">POA @ {analysis.optimalFixedAnnualTiltDeg}°</th>
                <th className="py-2.5 px-3 font-bold">POA @ ضبط شهري</th>
                <th className="py-2.5 px-3 font-bold">نسبة الزيادة عن 10°</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {analysis.monthlyPoints.map((m) => (
                <tr
                  key={m.monthIndex}
                  onClick={() => setSelectedMonthIndex(m.monthIndex)}
                  className={`cursor-pointer hover:bg-amber-50/40 ${
                    m.monthIndex === selectedMonthIndex ? 'bg-amber-50/70' : ''
                  }`}
                >
                  <td className="py-2 px-3 font-bold text-slate-900">{m.monthNameAr}</td>
                  <td className="py-2 px-3 text-slate-600">{m.seasonAr}</td>
                  <td className="py-2 px-3 font-mono-num font-extrabold text-amber-800">{m.optimalTiltDeg}°</td>
                  <td className="py-2 px-3 font-mono-num text-slate-700">{m.noonSunElevationDeg}°</td>
                  <td className="py-2 px-3 font-mono-num text-slate-600">{formatNumber(m.poaFlat10KwhM2Day, 2)}</td>
                  <td className="py-2 px-3 font-mono-num text-slate-800 font-semibold">{formatNumber(m.poaFixedAnnualKwhM2Day, 2)}</td>
                  <td className="py-2 px-3 font-mono-num text-emerald-700 font-extrabold">{formatNumber(m.poaMonthlyOptKwhM2Day, 2)}</td>
                  <td className="py-2 px-3 font-mono-num font-bold text-emerald-700">
                    +{m.monthlyOptimalGainVsFlatPct}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* All 12 Jordanian Governorates Comparison Matrix */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-amber-600" aria-hidden="true" />
            <span>مقارنة زوايا الميل المثالية لجميع محافظات الأردن الـ 12</span>
          </h3>
          <span className="text-[11px] text-slate-500">اضغط على أي محافظة لتحديث المحاكاة</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-2.5 px-3 font-bold">المحافظة</th>
                <th className="py-2.5 px-3 font-bold">خط العرض</th>
                <th className="py-2.5 px-3 font-bold">الثابتة المثلى</th>
                <th className="py-2.5 px-3 font-bold">زاوية الصيف</th>
                <th className="py-2.5 px-3 font-bold">زاوية الشتاء</th>
                <th className="py-2.5 px-3 font-bold">الإنتاج الثابت (kWh/kWp)</th>
                <th className="py-2.5 px-3 font-bold">الإنتاج الشهري (kWh/kWp)</th>
                <th className="py-2.5 px-3 font-bold">زيادة التوليد</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allGovRows.map((row) => {
                const isActive = row.governorateId === governorateId;
                return (
                  <tr
                    key={row.governorateId}
                    onClick={() => setGovernorateId(row.governorateId)}
                    className={`cursor-pointer hover:bg-slate-50 ${
                      isActive ? 'bg-amber-50/70 font-bold' : ''
                    }`}
                  >
                    <td className="py-2 px-3 font-bold text-slate-900">{row.governorateNameAr}</td>
                    <td className="py-2 px-3 font-mono-num text-slate-600">{row.latitudeDeg.toFixed(2)}°N</td>
                    <td className="py-2 px-3 font-mono-num font-bold text-slate-900">{row.computedFixedAnnualTiltDeg}°</td>
                    <td className="py-2 px-3 font-mono-num text-amber-700">{row.summerOptimalDeg}°</td>
                    <td className="py-2 px-3 font-mono-num text-sky-700">{row.winterOptimalDeg}°</td>
                    <td className="py-2 px-3 font-mono-num text-slate-800">{formatJod(row.fixedAnnualYieldKwhPerKwp)}</td>
                    <td className="py-2 px-3 font-mono-num font-bold text-emerald-700">{formatJod(row.monthlyAdjustableYieldKwhPerKwp)}</td>
                    <td className="py-2 px-3 font-mono-num font-extrabold text-emerald-700">
                      +{row.gainMonthlyVsFlat10Pct}% (+{row.gainMonthlyVsFixedPct}% عن الثابت)
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default TiltAngleOptimizerTool;
