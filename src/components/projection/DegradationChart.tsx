import React, { useMemo, useState } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceArea,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SlidersHorizontal, Sun, Thermometer } from 'lucide-react';
import {
  getClimateStressProfile,
  type ProjectionResult,
  type ScenarioId,
} from '../../utils/dynamicProjectionEngine';
import type { PanelTechnologyId } from '../../utils/engineeringAssumptions';
import {
  computeSeasonalThermalEfficiencyCurve,
  type MountingVentilationId,
} from '../../utils/seasonalThermalModel';

export interface DegradationChartProps {
  projection: ProjectionResult;
  primaryScenario?: ScenarioId;
  initialProductionKwh?: number;
  locationName?: string;
  governorateId?: string;
  defaultPanelTechnology?: PanelTechnologyId;
  defaultMountingVentilation?: MountingVentilationId;
  csfOverride?: number;
  monthlyAmbientTempOverride?: number[] | null;
}

type ChartViewMode = 'seasonal_12mo' | 'annual_25yr';

const fmtInt = (n: number) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n);

const SCENARIO_LABEL: Record<ScenarioId, string> = {
  pessimistic: 'محافظ',
  realistic: 'أساسي',
  optimistic: 'متفائل',
};

const PANEL_TECH_OPTIONS: Array<{ id: PanelTechnologyId; labelAr: string; coeffAr: string }> = [
  { id: 'ntopcon', labelAr: 'N-Type TOPCon', coeffAr: '-0.30%/°C' },
  { id: 'mono_perc', labelAr: 'Mono-PERC', coeffAr: '-0.36%/°C' },
  { id: 'thin_film', labelAr: 'Thin-Film', coeffAr: '-0.20%/°C' },
];

const MOUNTING_OPTIONS: Array<{ id: MountingVentilationId; labelAr: string; deltaAr: string }> = [
  { id: 'rooftop', labelAr: 'سطح ملاصق', deltaAr: '0°C' },
  { id: 'elevated', labelAr: 'هيكل مرتفع', deltaAr: '-3.5°C' },
  { id: 'sandwich_panel', labelAr: 'ساندوتش بانل', deltaAr: '+4.0°C' },
];

export const DegradationChart: React.FC<DegradationChartProps> = ({
  projection,
  primaryScenario = 'realistic',
  initialProductionKwh,
  locationName = 'عمّان',
  governorateId,
  defaultPanelTechnology = 'ntopcon',
  defaultMountingVentilation = 'rooftop',
  csfOverride,
  monthlyAmbientTempOverride,
}) => {
  const [scenarioOverride, setScenarioOverride] = useState<ScenarioId | null>(null);
  const [viewMode, setViewMode] = useState<ChartViewMode>('annual_25yr');
  const [inspectionYear, setInspectionYear] = useState<number>(25);
  const [panelTechOverride, setPanelTechOverride] = useState<PanelTechnologyId | null>(null);
  const [mountingOverride, setMountingOverride] = useState<MountingVentilationId | null>(null);
  const [irradianceWm2, setIrradianceWm2] = useState<800 | 1000>(1000);
  const [showCellTempLine, setShowCellTempLine] = useState<boolean>(true);
  const [showCompareCurve, setShowCompareCurve] = useState<boolean>(true);
  const [showNoCsfCurve, setShowNoCsfCurve] = useState<boolean>(true);
  const [showJulyDeratedCurve, setShowJulyDeratedCurve] = useState<boolean>(false);
  const [pinnedMonthIndex, setPinnedMonthIndex] = useState<number | null>(null);

  const activeScenario = scenarioOverride ?? primaryScenario;
  const activePanelTech = panelTechOverride ?? defaultPanelTechnology;
  const activeMounting = mountingOverride ?? defaultMountingVentilation;

  const rows = projection.scenarios[activeScenario].years;
  const climateProfile = useMemo(
    () => getClimateStressProfile(governorateId || locationName),
    [governorateId, locationName]
  );

  const csfFactor =
    typeof csfOverride === 'number' && Number.isFinite(csfOverride)
      ? Math.max(0.001, Math.min(0.025, csfOverride))
      : climateProfile.csf;
  const csfPctLabel = (csfFactor * 100).toFixed(2).replace(/\.?0+$/, '');

  const year1Prod = rows[0]?.production_kWh ?? 1;
  const nameplateBaselineKwh = Math.round(
    initialProductionKwh ?? year1Prod / (0.985 * (1 - csfFactor))
  );
  const warranty85ThresholdKwh = Math.round(nameplateBaselineKwh * 0.85);

  const safeInspectionYear = Math.max(1, Math.min(25, inspectionYear));
  const selectedYearRow = rows[safeInspectionYear - 1] ?? rows[0];
  const selectedYearRetentionRatio = useMemo(() => {
    if (!selectedYearRow || nameplateBaselineKwh <= 0) return 0.98;
    return Math.max(0.65, Math.min(1.05, selectedYearRow.production_kWh / nameplateBaselineKwh));
  }, [nameplateBaselineKwh, selectedYearRow]);

  // Seasonal 12-month thermal + aging curve for Jordan governorates or site-measured monthly temps
  const seasonalSummary = useMemo(
    () =>
      computeSeasonalThermalEfficiencyCurve({
        governorateIdOrName: governorateId || locationName,
        panelTechnology: activePanelTech,
        mountingVentilation: activeMounting,
        irradianceWm2,
        inspectionYear: safeInspectionYear,
        yearRetentionRatio: Math.min(1, selectedYearRetentionRatio),
        monthlyAmbientTempOverride,
      }),
    [
      activeMounting,
      activePanelTech,
      governorateId,
      irradianceWm2,
      locationName,
      monthlyAmbientTempOverride,
      safeInspectionYear,
      selectedYearRetentionRatio,
    ]
  );

  // 25-year non-linear degradation curve with exact CSF deduction & Year 25 85% warranty floor
  const annualChartData = useMemo(() => {
    const julyThermalRatio = 1 - seasonalSummary.julyThermalLossPct / 100;
    const annualThermalRatio = 1 - seasonalSummary.annualAvgThermalLossPct / 100;

    return rows.map((row) => {
      const climateRetention = Math.max(
        0.88,
        (1 - csfFactor) * Math.pow(1 - csfFactor * 0.15, row.year - 1)
      );
      const standardNoCsfKwh = Math.round(row.production_kWh / climateRetention);
      const csfGapKwh = Math.max(0, standardNoCsfKwh - row.production_kWh);
      const retainedPct = Number(
        ((row.production_kWh / Math.max(1, nameplateBaselineKwh)) * 100).toFixed(1)
      );
      const noCsfRetainedPct = Number(
        ((standardNoCsfKwh / Math.max(1, nameplateBaselineKwh)) * 100).toFixed(1)
      );
      const julyDeratedKwh = Math.round(
        row.production_kWh * (julyThermalRatio / Math.max(0.75, annualThermalRatio))
      );

      const phaseLabel =
        row.year === 1
          ? 'السنة 1: تدهور LID الأولي (-1.5%)'
          : row.year <= 10
            ? 'السنوات 2–10: استقرار نسبي (-0.4%/سنة + CSF)'
            : 'السنوات 11–25: تدهور متسارع (-0.6%/سنة + CSF)';

      return {
        year: row.year,
        production_kWh: row.production_kWh,
        standardNoCsfKwh,
        julyDeratedKwh,
        warrantyFloorKwh: warranty85ThresholdKwh,
        csfGapKwh,
        retainedPct,
        noCsfRetainedPct,
        phaseLabel,
      };
    });
  }, [
    csfFactor,
    nameplateBaselineKwh,
    rows,
    seasonalSummary.annualAvgThermalLossPct,
    seasonalSummary.julyThermalLossPct,
    warranty85ThresholdKwh,
  ]);

  const year1ChartPoint = annualChartData[0];
  const year25ChartPoint = annualChartData[annualChartData.length - 1];
  const selectedAnnualPoint = annualChartData[safeInspectionYear - 1] ?? year1ChartPoint;
  const total25YrCsfLossKwh = useMemo(
    () => annualChartData.reduce((sum, pt) => sum + pt.csfGapKwh, 0),
    [annualChartData]
  );

  const annualYAxisDomain = useMemo<[number, number]>(() => {
    const values: number[] = [warranty85ThresholdKwh, nameplateBaselineKwh];
    for (const pt of annualChartData) {
      values.push(pt.production_kWh);
      if (showNoCsfCurve) values.push(pt.standardNoCsfKwh);
      if (showJulyDeratedCurve) values.push(pt.julyDeratedKwh);
    }
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const pad = Math.max(250, Math.round((maxVal - minVal) * 0.14));
    return [Math.max(0, Math.floor(minVal - pad)), Math.ceil(maxVal + pad * 0.6)];
  }, [
    annualChartData,
    nameplateBaselineKwh,
    showJulyDeratedCurve,
    showNoCsfCurve,
    warranty85ThresholdKwh,
  ]);

  const focusedMonthPoint = useMemo(() => {
    if (pinnedMonthIndex !== null) {
      return seasonalSummary.points[pinnedMonthIndex] ?? seasonalSummary.lowestEfficiencyMonth;
    }
    return seasonalSummary.lowestEfficiencyMonth;
  }, [pinnedMonthIndex, seasonalSummary.lowestEfficiencyMonth, seasonalSummary.points]);

  const summerTechAdvantagePct = Number(
    (
      seasonalSummary.lowestEfficiencyMonth.effectiveModuleEffPct -
      seasonalSummary.lowestEfficiencyMonth.compareModuleEffPct
    ).toFixed(2)
  );

  const effMinDomain = useMemo(() => {
    const mins = seasonalSummary.points.flatMap((p) => [
      p.effectiveModuleEffPct,
      p.compareModuleEffPct,
    ]);
    return Math.max(12, Math.floor(Math.min(...mins) - 1.5));
  }, [seasonalSummary.points]);

  const effMaxDomain = useMemo(() => {
    return Math.ceil(seasonalSummary.stcModuleEffPct + 1.2);
  }, [seasonalSummary.stcModuleEffPct]);

  return (
    <div dir="rtl" className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 text-xs font-extrabold text-amber-700">
            <Sun className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              تدهور الإنتاج غير الخطي والإجهاد المناخي ({seasonalSummary.governorate.nameAr} · CSF = {csfPctLabel}%)
            </span>
          </div>
          <h4 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
            {viewMode === 'annual_25yr'
              ? 'منحنى تدهور الإنتاج (س1–25)، أثر الإجهاد المناخي CSF، وضمان المصنع 85% في السنة 25'
              : `منحنى كفاءة الألواح وتغير حرارة الخلية على مدار السنة (${seasonalSummary.panelTechLabelAr} · السنة ${safeInspectionYear})`}
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* View Mode Segmented Switcher */}
          <div
            role="tablist"
            aria-label="نمط عرض منحنى الكفاءة والتدهور"
            className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'annual_25yr'}
              onClick={() => setViewMode('annual_25yr')}
              className={`px-2.5 py-1 text-[11px] font-extrabold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'annual_25yr'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              تدهور 25 سنة وضمان 85%
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'seasonal_12mo'}
              onClick={() => setViewMode('seasonal_12mo')}
              className={`px-2.5 py-1 text-[11px] font-extrabold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'seasonal_12mo'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              الحرارة الموسمية (12 شهراً)
            </button>
          </div>

          {/* Scenario Selector */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            {(['pessimistic', 'realistic', 'optimistic'] as ScenarioId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setScenarioOverride(id)}
                className={`px-2 py-1 text-[11px] font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  activeScenario === id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {SCENARIO_LABEL[id]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Engineering Control Strip */}
      <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          {/* Panel Technology Switcher */}
          <div className="md:col-span-5 space-y-1">
            <div className="text-[11px] font-bold text-slate-600 flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
              <span>تقنية الألواح ومعامل الحرارة</span>
            </div>
            <div className="grid grid-cols-3 gap-1 bg-white border border-slate-200 p-1 rounded-lg">
              {PANEL_TECH_OPTIONS.map((opt) => {
                const active = activePanelTech === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPanelTechOverride(opt.id)}
                    className={`px-2 py-1 rounded-md text-[10px] font-bold transition-colors cursor-pointer text-center leading-tight ${
                      active
                        ? 'bg-emerald-700 text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div>{opt.labelAr}</div>
                    <div
                      dir="ltr"
                      className={`font-mono-num text-[9px] ${
                        active ? 'text-emerald-100' : 'text-slate-500'
                      }`}
                    >
                      {opt.coeffAr}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mounting Ventilation Switcher */}
          <div className="md:col-span-4 space-y-1">
            <div className="text-[11px] font-bold text-slate-600 flex items-center gap-1.5">
              <Thermometer className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
              <span>تهوية الهيكل (تبريد الخلية)</span>
            </div>
            <div className="grid grid-cols-3 gap-1 bg-white border border-slate-200 p-1 rounded-lg">
              {MOUNTING_OPTIONS.map((opt) => {
                const active = activeMounting === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMountingOverride(opt.id)}
                    className={`px-1.5 py-1 rounded-md text-[10px] font-bold transition-colors cursor-pointer text-center leading-tight ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div className="truncate">{opt.labelAr}</div>
                    <div
                      dir="ltr"
                      className={`font-mono-num text-[9px] ${
                        active ? 'text-amber-300' : 'text-slate-500'
                      }`}
                    >
                      {opt.deltaAr}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Solar Irradiance Condition */}
          <div className="md:col-span-3 space-y-1">
            <div className="text-[11px] font-bold text-slate-600">شدة الإشعاع الحرارية</div>
            <div className="grid grid-cols-2 gap-1 bg-white border border-slate-200 p-1 rounded-lg">
              {([800, 1000] as const).map((irr) => {
                const active = irradianceWm2 === irr;
                return (
                  <button
                    key={irr}
                    type="button"
                    onClick={() => setIrradianceWm2(irr)}
                    className={`px-2 py-1 rounded-md text-[10px] font-bold transition-colors cursor-pointer text-center leading-tight ${
                      active
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div dir="ltr" className="font-mono-num">
                      {irr} W/m²
                    </div>
                    <div className="text-[9px]">{irr === 800 ? 'NOCT قياسي' : 'ذروة الظهيرة'}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Inspection Year Scrubber + Layer Toggles */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/70 text-xs">
          <div className="flex items-center gap-3 flex-1 min-w-[220px]">
            <label htmlFor="degradation-year-slider" className="font-bold text-slate-700 whitespace-nowrap">
              السنة التشغيلية للفحص:
            </label>
            <input
              id="degradation-year-slider"
              type="range"
              min={1}
              max={25}
              step={1}
              value={safeInspectionYear}
              onChange={(e) => setInspectionYear(Number(e.target.value))}
              className="flex-1 accent-emerald-700 cursor-pointer"
            />
            <span className="font-mono-num tabular-nums font-extrabold text-emerald-800 whitespace-nowrap">
              السنة {safeInspectionYear} ({(selectedYearRetentionRatio * 100).toFixed(1)}%)
            </span>
          </div>

          {viewMode === 'seasonal_12mo' ? (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowCellTempLine((v) => !v)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap ${
                  showCellTempLine
                    ? 'bg-rose-50 border-rose-300 text-rose-800'
                    : 'bg-white border-slate-200 text-slate-500'
                }`}
              >
                {showCellTempLine ? 'إخفاء حرارة الخلية °C' : 'إظهار حرارة الخلية °C'}
              </button>
              <button
                type="button"
                onClick={() => setShowCompareCurve((v) => !v)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap ${
                  showCompareCurve
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-200 text-slate-500'
                }`}
              >
                مقارنة {seasonalSummary.compareTechLabelAr}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowNoCsfCurve((v) => !v)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap ${
                  showNoCsfCurve
                    ? 'bg-amber-50 border-amber-300 text-amber-900'
                    : 'bg-white border-slate-200 text-slate-500'
                }`}
              >
                {showNoCsfCurve ? 'إخفاء الخط بدون CSF' : 'إظهار الخط بدون CSF'}
              </button>
              <button
                type="button"
                onClick={() => setShowJulyDeratedCurve((v) => !v)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap ${
                  showJulyDeratedCurve
                    ? 'bg-rose-50 border-rose-300 text-rose-800'
                    : 'bg-white border-slate-200 text-slate-500'
                }`}
              >
                {showJulyDeratedCurve ? 'إخفاء ذروة تموز' : 'إظهار ذروة تموز'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Interactive Recharts Canvas */}
      <div dir="ltr" className="h-64 sm:h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          {viewMode === 'seasonal_12mo' ? (
            <ComposedChart
              data={seasonalSummary.points}
              margin={{ top: 12, right: 12, left: 6, bottom: 8 }}
              onClick={(state) => {
                const idx = typeof state?.activeTooltipIndex === 'number' ? state.activeTooltipIndex : null;
                if (idx !== null && idx >= 0 && idx < 12) {
                  setPinnedMonthIndex(idx);
                }
              }}
            >
              <defs>
                <linearGradient id="seasonalEffFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#059669" stopOpacity={0.34} />
                  <stop offset="95%" stopColor="#059669" stopOpacity={0.04} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              {/* Highlight Peak Summer Thermal Stress Window (Jun-Aug) */}
              <ReferenceArea x1="حزيران" x2="آب" fill="#ffe4e6" fillOpacity={0.42} />
              <XAxis
                dataKey="monthShortAr"
                tick={{ fontSize: 11, fill: '#475569' }}
              />
              <YAxis
                yAxisId="eff"
                domain={[effMinDomain, effMaxDomain]}
                tick={{ fontSize: 11, fill: '#059669' }}
                tickFormatter={(v) => `${Number(v).toFixed(0)}%`}
              />
              {showCellTempLine && (
                <YAxis
                  yAxisId="temp"
                  orientation="right"
                  domain={[10, 75]}
                  tick={{ fontSize: 11, fill: '#e11d48' }}
                  tickFormatter={(v) => `${v}°C`}
                />
              )}
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const pt = payload[0].payload as (typeof seasonalSummary.points)[number];
                  return (
                    <div
                      dir="rtl"
                      className="bg-slate-900 text-white border border-slate-700 rounded-xl p-3 text-xs space-y-1.5 shadow-lg min-w-[245px]"
                    >
                      <div className="flex items-center justify-between gap-2 font-extrabold text-amber-300">
                        <span>
                          {pt.monthNameAr} ({pt.seasonAr})
                        </span>
                        <span className="font-mono-num text-[11px] text-slate-300">
                          السنة {safeInspectionYear}
                        </span>
                      </div>
                      <div className="font-mono-num tabular-nums">
                        كفاءة {seasonalSummary.panelTechLabelAr}:{' '}
                        <strong className="text-emerald-300">{pt.effectiveModuleEffPct}%</strong>{' '}
                        <span className="text-slate-300">({pt.combinedRetentionPct}% من STC)</span>
                      </div>
                      {showCompareCurve && (
                        <div className="font-mono-num tabular-nums text-[11px] text-slate-300">
                          كفاءة {seasonalSummary.compareTechLabelAr}: {pt.compareModuleEffPct}%
                        </div>
                      )}
                      <div className="border-t border-slate-700 pt-1.5 font-mono-num tabular-nums text-[11px] space-y-0.5">
                        <div>
                          حرارة الخلية ({irradianceWm2} W/m²):{' '}
                          <strong className="text-rose-300">{pt.cellTempC}°C</strong>
                        </div>
                        <div className="text-slate-300">
                          حرارة الجو: متوسط {pt.ambientMeanTempC}°C · ذروة الظهيرة {pt.daytimePeakAmbientC}°C
                        </div>
                        <div className="text-amber-300">
                          الفقد الحراري عن STC 25°C: {pt.thermalLossPct > 0 ? `-${pt.thermalLossPct}%` : `+${Math.abs(pt.thermalLossPct)}%`} · إشعاع POA: {pt.poaIrradiationKwhM2} kWh/m²
                        </div>
                      </div>
                    </div>
                  );
                }}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <ReferenceLine
                yAxisId="eff"
                y={seasonalSummary.stcModuleEffPct}
                stroke="#0f172a"
                strokeWidth={1.2}
                strokeDasharray="3 3"
                label={{
                  value: `STC ${seasonalSummary.stcModuleEffPct}%`,
                  position: 'insideTopLeft',
                  fontSize: 10,
                  fill: '#0f172a',
                }}
              />
              <Area
                yAxisId="eff"
                type="monotone"
                dataKey="effectiveModuleEffPct"
                name={`كفاءة ${seasonalSummary.panelTechLabelAr} (%)`}
                stroke="#059669"
                strokeWidth={2.5}
                fill="url(#seasonalEffFill)"
                isAnimationActive={false}
              />
              {showCompareCurve && (
                <Line
                  yAxisId="eff"
                  type="monotone"
                  dataKey="compareModuleEffPct"
                  name={`مقارنة ${seasonalSummary.compareTechLabelAr} (%)`}
                  stroke="#64748b"
                  strokeWidth={1.8}
                  strokeDasharray="4 4"
                  dot={false}
                  isAnimationActive={false}
                />
              )}
              {showCellTempLine && (
                <Line
                  yAxisId="temp"
                  type="monotone"
                  dataKey="cellTempC"
                  name="حرارة الخلية (°C)"
                  stroke="#e11d48"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: '#e11d48' }}
                  isAnimationActive={false}
                />
              )}
            </ComposedChart>
          ) : (
            <ComposedChart
              data={annualChartData}
              margin={{ top: 12, right: 16, left: 6, bottom: 8 }}
              onClick={(state) => {
                const idx = typeof state?.activeTooltipIndex === 'number' ? state.activeTooltipIndex : null;
                if (idx !== null && idx >= 0 && idx < 25) {
                  setInspectionYear(idx + 1);
                }
              }}
            >
              <defs>
                <linearGradient id="degradationProdFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#059669" stopOpacity={0.32} />
                  <stop offset="95%" stopColor="#059669" stopOpacity={0.04} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <ReferenceArea x1={1} x2={2} fill="#fef3c7" fillOpacity={0.55} />
              <ReferenceArea x1={2} x2={10} fill="#ecfdf5" fillOpacity={0.35} />
              <ReferenceArea x1={10} x2={25} fill="#fff1f2" fillOpacity={0.35} />
              <XAxis
                dataKey="year"
                tick={{ fontSize: 11, fill: '#475569' }}
                tickFormatter={(v) => `س${v}`}
              />
              <YAxis
                domain={annualYAxisDomain}
                tick={{ fontSize: 11, fill: '#475569' }}
                tickFormatter={(v) => fmtInt(Number(v))}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const d = payload[0].payload as (typeof annualChartData)[number];
                  const warrantyDeltaPct = Number((d.retainedPct - 85).toFixed(1));
                  return (
                    <div
                      dir="rtl"
                      className="bg-slate-900 text-white border border-slate-700 rounded-xl p-3 text-xs space-y-1.5 shadow-lg min-w-[250px]"
                    >
                      <div className="font-extrabold text-amber-300">
                        السنة {d.year} · السيناريو {SCENARIO_LABEL[activeScenario]}
                      </div>
                      <div className="font-mono-num tabular-nums">
                        الإنتاج الفعلي (مع CSF): <strong>{fmtInt(d.production_kWh)} kWh</strong> ({d.retainedPct}%)
                      </div>
                      <div className="font-mono-num tabular-nums text-[11px] text-amber-200">
                        الخط النظري بدون CSF: {fmtInt(d.standardNoCsfKwh)} kWh ({d.noCsfRetainedPct}%)
                        {d.csfGapKwh > 0 && (
                          <span className="text-rose-300"> · أثر CSF: -{fmtInt(d.csfGapKwh)} kWh</span>
                        )}
                      </div>
                      {showJulyDeratedCurve && (
                        <div className="font-mono-num tabular-nums text-[11px] text-rose-300">
                          المكافئ في ذروة الصيف (تموز): {fmtInt(d.julyDeratedKwh)} kWh
                        </div>
                      )}
                      <div className="font-mono-num tabular-nums text-[11px] text-slate-300">
                        مقارنة بضمان 85% ({fmtInt(d.warrantyFloorKwh)} kWh):{' '}
                        <span className={warrantyDeltaPct >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                          {warrantyDeltaPct >= 0 ? `+${warrantyDeltaPct}%` : `${warrantyDeltaPct}%`}
                        </span>
                      </div>
                      <div className="text-[11px] text-emerald-300 border-t border-slate-700 pt-1">
                        {d.phaseLabel} (انقر لتثبيت السنة)
                      </div>
                    </div>
                  );
                }}
              />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <ReferenceLine
                x={safeInspectionYear}
                stroke="#0f172a"
                strokeWidth={1.5}
                strokeDasharray="3 3"
              />
              <ReferenceLine
                y={warranty85ThresholdKwh}
                stroke="#dc2626"
                strokeWidth={1.6}
                strokeDasharray="5 4"
                label={{
                  value: `ضمان المصنع 85% في س25 (${fmtInt(warranty85ThresholdKwh)} kWh)`,
                  position: 'insideTopLeft',
                  fontSize: 10,
                  fill: '#dc2626',
                }}
              />
              <Area
                type="monotone"
                dataKey="production_kWh"
                name="الإنتاج الفعلي بعد CSF (kWh)"
                stroke="#059669"
                strokeWidth={2.5}
                fill="url(#degradationProdFill)"
                isAnimationActive={false}
              />
              {showNoCsfCurve && (
                <Line
                  type="monotone"
                  dataKey="standardNoCsfKwh"
                  name="الخط النظري بدون CSF (kWh)"
                  stroke="#F59E0B"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  dot={false}
                  isAnimationActive={false}
                />
              )}
              {showJulyDeratedCurve && (
                <Line
                  type="monotone"
                  dataKey="julyDeratedKwh"
                  name="الأداء الحراري في ذروة الصيف (kWh)"
                  stroke="#e11d48"
                  strokeWidth={1.6}
                  dot={false}
                  isAnimationActive={false}
                />
              )}
              {year25ChartPoint && (
                <ReferenceDot
                  x={25}
                  y={year25ChartPoint.production_kWh}
                  r={5}
                  fill={year25ChartPoint.retainedPct >= 85 ? '#059669' : '#dc2626'}
                  stroke="#ffffff"
                  strokeWidth={2}
                />
              )}
            </ComposedChart>
          )}
        </ResponsiveContainer>
      </div>

      {/* Interactive Month Selector Strip in Seasonal Mode */}
      {viewMode === 'seasonal_12mo' && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span>انقر على أي شهر لعرض تفاصيل الحرارة وفقد الكفاءة بدقة:</span>
            {pinnedMonthIndex !== null && (
              <button
                type="button"
                onClick={() => setPinnedMonthIndex(null)}
                className="font-bold text-emerald-700 hover:underline cursor-pointer"
              >
                إرجاع لأكثر شهر إجهاداً ({seasonalSummary.lowestEfficiencyMonth.monthNameAr})
              </button>
            )}
          </div>
          <div className="grid grid-cols-6 sm:grid-cols-12 gap-1">
            {seasonalSummary.points.map((pt, idx) => {
              const isSelected =
                pinnedMonthIndex === idx ||
                (pinnedMonthIndex === null &&
                  pt.monthIndex === seasonalSummary.lowestEfficiencyMonth.monthIndex);
              return (
                <button
                  key={pt.monthIndex}
                  type="button"
                  onClick={() => setPinnedMonthIndex(idx)}
                  className={`py-1.5 px-1 rounded-lg border text-center transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-400'
                  }`}
                >
                  <div className="text-[10px] font-bold truncate">{pt.monthShortAr}</div>
                  <div
                    dir="ltr"
                    className={`font-mono-num tabular-nums text-[9px] ${
                      isSelected ? 'text-amber-300' : 'text-slate-500'
                    }`}
                  >
                    {pt.cellTempC.toFixed(0)}°C
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 4 Mode-Aware Degradation & Telemetry Readouts */}
      {viewMode === 'annual_25yr' ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2 border-t border-slate-100 text-xs">
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-0.5">
            <div className="text-[11px] text-slate-500">السنة 1 (تدهور LID الأولي)</div>
            <div className="font-mono-num tabular-nums font-extrabold text-slate-900 text-sm">
              {fmtInt(year1ChartPoint?.production_kWh ?? 0)} kWh
            </div>
            <div className="text-[10px] text-slate-600 font-mono-num tabular-nums">
              احتفاظ {year1ChartPoint?.retainedPct ?? 98}% · أساسي {fmtInt(nameplateBaselineKwh)} kWh
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-0.5">
            <div className="text-[11px] text-slate-500">أثر الإجهاد المناخي (CSF = {csfPctLabel}%)</div>
            <div className="font-mono-num tabular-nums font-extrabold text-amber-700 text-sm">
              -{fmtInt(total25YrCsfLossKwh)} kWh / 25 سنة
            </div>
            <div className="text-[10px] text-slate-600 font-mono-num tabular-nums">
              فقد السنة 25: -{fmtInt(year25ChartPoint?.csfGapKwh ?? 0)} kWh/سنة
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-0.5">
            <div className="text-[11px] text-slate-500">السنة 25 مقابل ضمان المصنع 85%</div>
            <div
              className={`font-mono-num tabular-nums font-extrabold text-sm ${
                (year25ChartPoint?.retainedPct ?? 0) >= 85 ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {fmtInt(year25ChartPoint?.production_kWh ?? 0)} kWh ({year25ChartPoint?.retainedPct ?? 0}%)
            </div>
            <div className="text-[10px] text-slate-600 font-mono-num tabular-nums">
              حد الضمان 85%: {fmtInt(warranty85ThresholdKwh)} kWh ·{' '}
              {(year25ChartPoint?.retainedPct ?? 0) >= 85 ? 'مطابق للضمان' : 'دون 85% (إجهاد محافظ)'}
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-0.5">
            <div className="text-[11px] text-slate-500">نقطة الفحص (السنة {safeInspectionYear})</div>
            <div className="font-mono-num tabular-nums font-extrabold text-slate-900 text-sm">
              {fmtInt(selectedAnnualPoint?.production_kWh ?? 0)} kWh ({selectedAnnualPoint?.retainedPct ?? 0}%)
            </div>
            <div className="text-[10px] text-slate-600 font-mono-num tabular-nums">
              بدون CSF: {fmtInt(selectedAnnualPoint?.standardNoCsfKwh ?? 0)} kWh
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2 border-t border-slate-100 text-xs">
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-0.5">
            <div className="text-[11px] text-slate-500">ذروة الكفاءة الشتوية</div>
            <div className="font-mono-num tabular-nums font-extrabold text-emerald-700 text-sm">
              {seasonalSummary.peakEfficiencyMonth.effectiveModuleEffPct}% (
              {seasonalSummary.peakEfficiencyMonth.monthShortAr})
            </div>
            <div className="text-[10px] text-slate-600 font-mono-num">
              حرارة الخلية: {seasonalSummary.peakEfficiencyMonth.cellTempC}°C
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-0.5">
            <div className="text-[11px] text-slate-500">
              الشهر المحدد ({focusedMonthPoint.monthNameAr})
            </div>
            <div className="font-mono-num tabular-nums font-extrabold text-rose-700 text-sm">
              {focusedMonthPoint.effectiveModuleEffPct}% (فقد -{focusedMonthPoint.thermalLossPct}%)
            </div>
            <div className="text-[10px] text-slate-600 font-mono-num">
              خلية {focusedMonthPoint.cellTempC}°C · جو {focusedMonthPoint.daytimePeakAmbientC}°C
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-0.5">
            <div className="text-[11px] text-slate-500">التذبذب الحراري وميزة التقنية</div>
            <div className="font-mono-num tabular-nums font-extrabold text-slate-900 text-sm">
              فرق {seasonalSummary.seasonalEfficiencySwingPct}% شتاء/صيف
            </div>
            <div className="text-[10px] text-slate-600 font-mono-num">
              {summerTechAdvantagePct >= 0
                ? `يتفوق على ${seasonalSummary.compareTechLabelAr} بـ +${summerTechAdvantagePct}% صيفاً`
                : `أقل من ${seasonalSummary.compareTechLabelAr} بـ ${summerTechAdvantagePct}% صيفاً`}
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-0.5">
            <div className="text-[11px] text-slate-500">إنتاج السنة {safeInspectionYear}</div>
            <div className="font-mono-num tabular-nums font-extrabold text-slate-900 text-sm">
              {fmtInt(selectedYearRow?.production_kWh ?? 0)} kWh
            </div>
            <div className="text-[10px] text-slate-600 font-mono-num">
              احتفاظ {(selectedYearRetentionRatio * 100).toFixed(1)}% · CSF {csfPctLabel}%
            </div>
          </div>
        </div>
      )}

      {/* 3-Phase Non-Linear Degradation Legend */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-center">
        <div className="rounded-lg bg-amber-50 border border-amber-200 py-1.5 px-2 font-bold text-amber-900">
          سنة 1: تدهور LID الأولي (-1.5%)
        </div>
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 py-1.5 px-2 font-bold text-emerald-900">
          سنوات 2–10: استقرار نسبي (-0.4%/سنة)
        </div>
        <div className="rounded-lg bg-rose-50 border border-rose-200 py-1.5 px-2 font-bold text-rose-900">
          سنوات 11–25: شيخوخة (-0.6%/سنة) + CSF ({csfPctLabel}%)
        </div>
      </div>
    </div>
  );
};

export default DegradationChart;
