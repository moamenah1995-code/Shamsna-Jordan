import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Flame, MapPin, Sun, Thermometer, Zap } from 'lucide-react';
import { JORDAN_GOVERNORATES } from '../data/jordanSolarData';
import { formatJod, formatNumber } from '../utils/calculatorEngine';

interface JordanGovernoratesClimateChartsProps {
  selectedGovernorateId?: string;
  activeTempCoeffPctPerC?: number;
  onSelectGovernorate?: (govId: string) => void;
  defaultViewMode?: ChartViewMode;
}

export type ChartViewMode = 'combined' | 'ghi_psh' | 'temp_coeff' | 'specific_yield';
type RegionFilter = 'all' | 'الجنوب' | 'الوسط' | 'الشمال';
type SortMode = 'ghi_desc' | 'temp_desc' | 'yield_desc';

interface UnifiedGovDatum {
  id: string;
  nameAr: string;
  regionAr: string;
  utilityId: string;
  ghi: number;
  psh: number;
  optimalTiltDeg: number;
  summerAmbientC: number;
  summerCellTempC: number;
  avgDaytimeCellTempC: number;
  winterMinTempC: number;
  selectedLossPct: number;
  topconLossPct: number;
  perc40LossPct: number;
  selectedSpecificYield: number;
  topconSpecificYield: number;
  isSelected: boolean;
}

const TEMP_COEFF_PRESETS = [
  { val: -0.29, shortAr: 'N-Type TOPCon', labelAr: 'N-Type TOPCon (-0.29%/°C)' },
  { val: -0.35, shortAr: 'PERC محسّن', labelAr: 'PERC محسّن (-0.35%/°C)' },
  { val: -0.4, shortAr: 'PERC قياسي', labelAr: 'PERC قياسي (-0.40%/°C)' },
];

export const JordanGovernoratesClimateCharts: React.FC<
  JordanGovernoratesClimateChartsProps
> = ({
  selectedGovernorateId = 'amman',
  activeTempCoeffPctPerC = -0.29,
  onSelectGovernorate,
  defaultViewMode = 'combined',
}) => {
  const [viewMode, setViewMode] = useState<ChartViewMode>(defaultViewMode);
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('all');
  const [sortMode, setSortMode] = useState<SortMode>('ghi_desc');
  const [coeffVal, setCoeffVal] = useState<number>(activeTempCoeffPctPerC);
  const [thermalMetric, setThermalMetric] = useState<'loss' | 'yield'>('loss');
  const [hoveredGovId, setHoveredGovId] = useState<string | null>(null);

  const allGovernoratesData: UnifiedGovDatum[] = useMemo(() => {
    const absCoeff = Math.abs(coeffVal);
    return JORDAN_GOVERNORATES.map((gov) => {
      const summerCellTempC = Math.round(Math.max(60, gov.summerMaxTempC + 25));
      const peakDeltaT = Math.max(0, summerCellTempC - 25);
      const avgDayDeltaT = Math.max(0, gov.avgDaytimeCellTempC - 25);

      const selectedLossPct = Number((absCoeff * peakDeltaT).toFixed(1));
      const topconLossPct = Number((0.29 * peakDeltaT).toFixed(1));
      const perc40LossPct = Number((0.4 * peakDeltaT).toFixed(1));

      // Non-thermal base losses (cable + inverter + dust + mismatch ≈ 14.5% -> 0.855 factor)
      const baseNonThermalFactor = 0.855;
      const selectedPr = baseNonThermalFactor * (1 - (absCoeff / 100) * avgDayDeltaT);
      const topconPr = baseNonThermalFactor * (1 - 0.0029 * avgDayDeltaT);

      const selectedSpecificYield = Math.round(gov.psh * 365 * selectedPr);
      const topconSpecificYield = Math.round(gov.psh * 365 * topconPr);

      return {
        id: gov.id,
        nameAr: gov.nameAr,
        regionAr: gov.regionAr,
        utilityId: gov.utilityId,
        ghi: gov.avgAnnualIrradianceKwhM2,
        psh: gov.psh,
        optimalTiltDeg: gov.optimalTiltDeg,
        summerAmbientC: gov.summerMaxTempC,
        summerCellTempC,
        avgDaytimeCellTempC: gov.avgDaytimeCellTempC,
        winterMinTempC: gov.winterMinTempC,
        selectedLossPct,
        topconLossPct,
        perc40LossPct,
        selectedSpecificYield,
        topconSpecificYield,
        isSelected: gov.id === selectedGovernorateId,
      };
    });
  }, [coeffVal, selectedGovernorateId]);

  const chartData = useMemo(() => {
    const filtered =
      regionFilter === 'all'
        ? allGovernoratesData
        : allGovernoratesData.filter((d) => d.regionAr === regionFilter);

    return [...filtered].sort((a, b) => {
      if (sortMode === 'temp_desc') return b.summerCellTempC - a.summerCellTempC;
      if (sortMode === 'yield_desc') return b.selectedSpecificYield - a.selectedSpecificYield;
      return b.ghi - a.ghi;
    });
  }, [allGovernoratesData, regionFilter, sortMode]);

  const activeDatum = useMemo(() => {
    const targetId = hoveredGovId ?? selectedGovernorateId;
    return (
      allGovernoratesData.find((d) => d.id === targetId) ??
      allGovernoratesData[0]
    );
  }, [allGovernoratesData, hoveredGovId, selectedGovernorateId]);

  const handleBarSelect = (entry: unknown) => {
    const payload =
      (entry as { payload?: UnifiedGovDatum })?.payload ??
      (entry as UnifiedGovDatum);
    if (payload?.id && onSelectGovernorate) {
      onSelectGovernorate(payload.id);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5" dir="rtl">
      {/* Header + View Switcher */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
            <BarChart3 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>تحليلات Recharts التفاعلية عبر محافظات الأردن الـ 12 · PVGIS 5.3</span>
          </div>
          <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
            مقارنة الإشعاع الشمسي (GHI)، ساعات الذروة (PSH)، ومعامل الحرارة الصيفي
          </h3>
          <p className="text-xs text-slate-500">
            استكشف الفارق المناخي والحراري بين محافظات المملكة الـ 12 وتأثير معامل الحرارة (<span dir="ltr" className="font-mono-num">γ_Pmax</span>) على الإنتاج الفعلي
            {onSelectGovernorate ? ' · انقر على أي عمود لاختيار المحافظة وتحديث الحسابات' : ''}
          </p>
        </div>

        {/* Chart Mode Tabs */}
        <div
          role="tablist"
          aria-label="أوضاع الرسوم البيانية للمحافظات"
          className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl self-start xl:self-auto"
        >
          {(
            [
              { id: 'combined', label: 'المقارنة الشاملة' },
              { id: 'ghi_psh', label: 'GHI وساعات الذروة' },
              { id: 'temp_coeff', label: 'معامل الحرارة γ' },
              { id: 'specific_yield', label: 'صافي الإنتاج النوعي' },
            ] as Array<{ id: ChartViewMode; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={viewMode === tab.id}
              onClick={() => setViewMode(tab.id)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                viewMode === tab.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Filter, Sort & Coefficient Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold text-slate-600">الإقليم:</span>
          <div className="flex items-center gap-1 bg-white border border-slate-200 p-0.5 rounded-lg">
            {(
              [
                { id: 'all', label: 'الكل (12)' },
                { id: 'الجنوب', label: 'الجنوب' },
                { id: 'الوسط', label: 'الوسط' },
                { id: 'الشمال', label: 'الشمال' },
              ] as Array<{ id: RegionFilter; label: string }>
            ).map((reg) => (
              <button
                key={reg.id}
                type="button"
                onClick={() => setRegionFilter(reg.id)}
                className={`px-2.5 py-1 text-[11px] font-bold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  regionFilter === reg.id
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {reg.label}
              </button>
            ))}
          </div>

          <span className="text-[11px] font-bold text-slate-600 mr-1">ترتيب:</span>
          <select
            aria-label="ترتيب المحافظات في الرسم البياني"
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as SortMode)}
            className="px-2.5 py-1 text-[11px] font-bold text-slate-800 bg-white border border-slate-200 rounded-lg cursor-pointer"
          >
            <option value="ghi_desc">الأعلى إشعاعاً (GHI)</option>
            <option value="yield_desc">الأعلى إنتاجاً نوعياً (kWh/kWp)</option>
            <option value="temp_desc">الأشد حرارة صيفاً (T_cell)</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-slate-600">معامل الحرارة (γ_Pmax):</span>
          {TEMP_COEFF_PRESETS.map((preset) => {
            const active = Math.abs(coeffVal - preset.val) < 0.01;
            return (
              <button
                key={preset.val}
                type="button"
                onClick={() => setCoeffVal(preset.val)}
                className={`px-2.5 py-1 text-[11px] font-mono-num font-bold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-amber-300 border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                {preset.labelAr}
              </button>
            );
          })}
        </div>
      </div>

      {/* Synchronized Active Governorate Live Readout Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5">
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>المحافظة المعروضة</span>
          </div>
          <div className="font-display font-extrabold text-sm text-slate-900 mt-0.5">
            {activeDatum.nameAr}{' '}
            <span className="text-[11px] font-normal text-slate-500">
              ({activeDatum.regionAr} · {activeDatum.utilityId})
            </span>
          </div>
        </div>

        <div className="bg-amber-50/60 border border-amber-200 rounded-xl px-3.5 py-2.5">
          <div className="text-[11px] text-amber-900 flex items-center gap-1.5">
            <Sun className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
            <span>الإشعاع السنوي وساعات الذروة</span>
          </div>
          <div className="font-mono-num tabular-nums font-extrabold text-sm text-slate-900 mt-0.5">
            <span dir="ltr">{formatJod(activeDatum.ghi)} kWh/m²</span> ·{' '}
            <span className="text-amber-800">{formatNumber(activeDatum.psh, 1)} PSH</span>
          </div>
        </div>

        <div className="bg-rose-50/60 border border-rose-200 rounded-xl px-3.5 py-2.5">
          <div className="text-[11px] text-rose-900 flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-rose-600 shrink-0" aria-hidden="true" />
            <span>فقد معامل الحرارة صيفاً ({activeDatum.summerCellTempC}°C)</span>
          </div>
          <div className="font-mono-num tabular-nums font-extrabold text-sm text-rose-700 mt-0.5">
            -{formatNumber(activeDatum.selectedLossPct, 1)}%{' '}
            <span className="text-[11px] font-semibold text-slate-600">
              (مقارنة بـ -{formatNumber(activeDatum.perc40LossPct, 1)}% لـ PERC)
            </span>
          </div>
        </div>

        <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl px-3.5 py-2.5">
          <div className="text-[11px] text-emerald-900 flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>صافي الإنتاج النوعي السنوي</span>
          </div>
          <div className="font-mono-num tabular-nums font-extrabold text-sm text-emerald-800 mt-0.5">
            <span dir="ltr">{formatJod(activeDatum.selectedSpecificYield)} kWh/kWp</span>{' '}
            <span className="text-[11px] font-normal text-slate-600">
              (ميل {activeDatum.optimalTiltDeg}°)
            </span>
          </div>
        </div>
      </div>

      {/* CHARTS SECTION */}
      {(viewMode === 'combined' || viewMode === 'ghi_psh') && (
        <div
          className={`grid gap-5 ${
            viewMode === 'combined' ? 'grid-cols-1 xl:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {/* Chart A: GHI & PSH Across 12 Governorates */}
          <div className="border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-display text-sm font-extrabold text-slate-900">
                  الإشعاع الشمسي السنوي (GHI) وساعات الذروة (PSH)
                </h4>
                <p className="text-[11px] text-slate-500">
                  الأعمدة: GHI (kWh/m²/yr) · الخط: PSH (ساعة/يوم)
                </p>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" aria-hidden="true" />
                  <span>GHI</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-3 h-0.5 bg-slate-900 inline-block" aria-hidden="true" />
                  <span>PSH</span>
                </span>
                <span className="inline-flex items-center gap-1 text-emerald-800">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" aria-hidden="true" />
                  <span>المُختارة</span>
                </span>
              </div>
            </div>

            <div className={viewMode === 'combined' ? 'h-72 w-full' : 'h-80 w-full'} dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={chartData}
                  margin={{ top: 10, right: 10, left: 2, bottom: 14 }}
                  onMouseMove={(state) => {
                    const idx = state?.activeTooltipIndex;
                    if (typeof idx === 'number' && chartData[idx]) {
                      setHoveredGovId(chartData[idx].id);
                    }
                  }}
                  onMouseLeave={() => setHoveredGovId(null)}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="nameAr"
                    tick={{ fontSize: 11, fill: '#334155', fontWeight: 700 }}
                    axisLine={{ stroke: '#cbd5e1' }}
                    tickLine={false}
                    interval={0}
                    angle={chartData.length > 6 ? -24 : 0}
                    textAnchor={chartData.length > 6 ? 'end' : 'middle'}
                    height={chartData.length > 6 ? 50 : 30}
                  />
                  <YAxis
                    yAxisId="ghi"
                    orientation="left"
                    domain={[1750, 2300]}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    width={46}
                  />
                  <YAxis
                    yAxisId="psh"
                    orientation="right"
                    domain={[4.8, 6.4]}
                    tick={{ fontSize: 11, fill: '#0f172a', fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v}h`}
                    width={40}
                  />
                  <Tooltip
                    cursor={{ fill: '#f8fafc' }}
                    content={({ active, payload }) => {
                      if (!active || !payload || !payload.length) return null;
                      const d = payload[0]?.payload as UnifiedGovDatum | undefined;
                      if (!d) return null;
                      return (
                        <div
                          dir="rtl"
                          className="bg-slate-900 text-slate-50 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs space-y-1 shadow-lg"
                        >
                          <div className="font-extrabold text-amber-300 flex items-center justify-between gap-4">
                            <span>
                              {d.nameAr} ({d.regionAr})
                            </span>
                            <span className="font-mono-num text-[11px] text-slate-300">{d.utilityId}</span>
                          </div>
                          <div className="font-mono-num tabular-nums flex justify-between gap-4">
                            <span className="text-slate-300">الإشعاع السنوي (GHI):</span>
                            <strong dir="ltr">{formatJod(d.ghi)} kWh/m²/yr</strong>
                          </div>
                          <div className="font-mono-num tabular-nums flex justify-between gap-4">
                            <span className="text-slate-300">ساعات الذروة (PSH):</span>
                            <strong className="text-emerald-400">{formatNumber(d.psh, 1)} ساعة/يوم</strong>
                          </div>
                          <div className="font-mono-num tabular-nums flex justify-between gap-4 pt-1 border-t border-slate-800">
                            <span className="text-slate-400">زاوية الميل المثلى:</span>
                            <span className="text-amber-200">{d.optimalTiltDeg}°</span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    yAxisId="ghi"
                    dataKey="ghi"
                    name="GHI"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={34}
                    className={onSelectGovernorate ? 'cursor-pointer' : ''}
                    onClick={handleBarSelect}
                  >
                    {chartData.map((entry) => (
                      <Cell
                        key={entry.id}
                        fill={
                          entry.isSelected
                            ? '#059669'
                            : entry.psh >= 5.7
                              ? '#d97706'
                              : '#f59e0b'
                        }
                      />
                    ))}
                  </Bar>
                  <Line
                    yAxisId="psh"
                    type="monotone"
                    dataKey="psh"
                    name="PSH"
                    stroke="#0f172a"
                    strokeWidth={2.5}
                    dot={{ r: 3.5, fill: '#0f172a', stroke: '#ffffff', strokeWidth: 1.5 }}
                    activeDot={{ r: 5.5, fill: '#d97706', stroke: '#0f172a', strokeWidth: 2 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart B (Shown alongside in Combined Mode): Temperature Coefficient Impact Across 12 Governorates */}
          {viewMode === 'combined' && (
            <div className="border border-slate-200 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-display text-sm font-extrabold text-slate-900">
                    أثر معامل الحرارة الصيفي (ΔP%) وحرارة الخلية (T_cell)
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    مقارنة الفقد عند <span dir="ltr" className="font-mono-num">{coeffVal.toFixed(2)}%/°C</span> مقابل TOPCon (-0.29%)
                  </p>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-rose-600 inline-block" aria-hidden="true" />
                    <span>المختار</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" aria-hidden="true" />
                    <span>TOPCon</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-3 h-0.5 bg-amber-600 inline-block" aria-hidden="true" />
                    <span>T_cell</span>
                  </span>
                </div>
              </div>

              <div className="h-72 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={chartData}
                    margin={{ top: 10, right: 10, left: 2, bottom: 14 }}
                    onMouseMove={(state) => {
                      const idx = state?.activeTooltipIndex;
                      if (typeof idx === 'number' && chartData[idx]) {
                        setHoveredGovId(chartData[idx].id);
                      }
                    }}
                    onMouseLeave={() => setHoveredGovId(null)}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="nameAr"
                      tick={{ fontSize: 11, fill: '#334155', fontWeight: 700 }}
                      axisLine={{ stroke: '#cbd5e1' }}
                      tickLine={false}
                      interval={0}
                      angle={chartData.length > 6 ? -24 : 0}
                      textAnchor={chartData.length > 6 ? 'end' : 'middle'}
                      height={chartData.length > 6 ? 50 : 30}
                    />
                    <YAxis
                      yAxisId="pct"
                      orientation="left"
                      domain={[0, 22]}
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `${v}%`}
                      width={40}
                    />
                    <YAxis
                      yAxisId="temp"
                      orientation="right"
                      domain={[52, 76]}
                      tick={{ fontSize: 11, fill: '#b45309', fontWeight: 600 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(v) => `${v}°`}
                      width={38}
                    />
                    <Tooltip
                      cursor={{ fill: '#f8fafc' }}
                      content={({ active, payload }) => {
                        if (!active || !payload || !payload.length) return null;
                        const d = payload[0]?.payload as UnifiedGovDatum | undefined;
                        if (!d) return null;
                        const gain = Number((d.perc40LossPct - d.topconLossPct).toFixed(1));
                        return (
                          <div
                            dir="rtl"
                            className="bg-slate-900 text-slate-50 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs space-y-1 shadow-lg"
                          >
                            <div className="font-extrabold text-amber-300 flex items-center justify-between gap-4">
                              <span>{d.nameAr}</span>
                              <span className="font-mono-num text-[11px] text-slate-300">
                                محيط {d.summerAmbientC}°C
                              </span>
                            </div>
                            <div className="font-mono-num tabular-nums flex justify-between gap-4">
                              <span className="text-slate-300">حرارة الخلية T_cell:</span>
                              <strong className="text-amber-300">{d.summerCellTempC}°C</strong>
                            </div>
                            <div className="font-mono-num tabular-nums flex justify-between gap-4">
                              <span className="text-slate-300">فقد المعامل ({coeffVal.toFixed(2)}%):</span>
                              <strong className="text-rose-400">-{d.selectedLossPct}%</strong>
                            </div>
                            <div className="font-mono-num tabular-nums flex justify-between gap-4">
                              <span className="text-slate-300">فقد TOPCon (-0.29%):</span>
                              <strong className="text-emerald-400">-{d.topconLossPct}%</strong>
                            </div>
                            <div className="text-[11px] text-emerald-300 pt-1 border-t border-slate-800">
                              ميزة N-Type على PERC التقليدي: +{gain}% قدرة صيفاً
                            </div>
                          </div>
                        );
                      }}
                    />
                    <Bar
                      yAxisId="pct"
                      dataKey="selectedLossPct"
                      name="selectedLoss"
                      fill="#e11d48"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={16}
                      className={onSelectGovernorate ? 'cursor-pointer' : ''}
                      onClick={handleBarSelect}
                    />
                    <Bar
                      yAxisId="pct"
                      dataKey="topconLossPct"
                      name="topconLoss"
                      fill="#059669"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={16}
                      className={onSelectGovernorate ? 'cursor-pointer' : ''}
                      onClick={handleBarSelect}
                    />
                    <Line
                      yAxisId="temp"
                      type="monotone"
                      dataKey="summerCellTempC"
                      name="cellTemp"
                      stroke="#d97706"
                      strokeWidth={2.5}
                      dot={{ r: 3.5, fill: '#d97706', stroke: '#ffffff', strokeWidth: 1.5 }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Standalone Full-Width Temperature Coefficient View */}
      {viewMode === 'temp_coeff' && (
        <div className="border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Thermometer className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
              <div>
                <h4 className="font-display text-sm font-extrabold text-slate-900">
                  تأثير معامل الحرارة (γ_Pmax) عند ذروة الصيف عبر المحافظات الـ 12
                </h4>
                <p className="text-[11px] text-slate-500">
                  الفقد الحراري ΔP = γ_Pmax × (T_cell − 25°C) مع مقارنة تقنية PERC القياسية (-0.40%/°C) و N-Type TOPCon (-0.29%/°C)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setThermalMetric('loss')}
                className={`px-2.5 py-1 text-xs font-bold rounded-md cursor-pointer ${
                  thermalMetric === 'loss' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                الفقد الحراري (-%)
              </button>
              <button
                type="button"
                onClick={() => setThermalMetric('yield')}
                className={`px-2.5 py-1 text-xs font-bold rounded-md cursor-pointer ${
                  thermalMetric === 'yield' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                الكفاءة المتبقية (% STC)
              </button>
            </div>
          </div>

          <div className="h-80 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={chartData.map((d) => ({
                  ...d,
                  displaySelected:
                    thermalMetric === 'loss'
                      ? d.selectedLossPct
                      : Number((100 - d.selectedLossPct).toFixed(1)),
                  displayPerc:
                    thermalMetric === 'loss'
                      ? d.perc40LossPct
                      : Number((100 - d.perc40LossPct).toFixed(1)),
                  displayTopcon:
                    thermalMetric === 'loss'
                      ? d.topconLossPct
                      : Number((100 - d.topconLossPct).toFixed(1)),
                }))}
                margin={{ top: 14, right: 14, left: 4, bottom: 14 }}
                onMouseMove={(state) => {
                  const idx = state?.activeTooltipIndex;
                  if (typeof idx === 'number' && chartData[idx]) {
                    setHoveredGovId(chartData[idx].id);
                  }
                }}
                onMouseLeave={() => setHoveredGovId(null)}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="nameAr"
                  tick={{ fontSize: 11, fill: '#334155', fontWeight: 700 }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                  interval={0}
                  angle={chartData.length > 6 ? -20 : 0}
                  textAnchor={chartData.length > 6 ? 'end' : 'middle'}
                  height={chartData.length > 6 ? 48 : 30}
                />
                <YAxis
                  yAxisId="pct"
                  orientation="left"
                  domain={thermalMetric === 'loss' ? [0, 22] : [78, 95]}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}%`}
                  width={44}
                />
                <YAxis
                  yAxisId="temp"
                  orientation="right"
                  domain={[52, 76]}
                  tick={{ fontSize: 11, fill: '#b45309', fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}°C`}
                  width={44}
                />
                <Tooltip
                  cursor={{ fill: '#f8fafc' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const d = payload[0]?.payload as UnifiedGovDatum | undefined;
                    if (!d) return null;
                    return (
                      <div
                        dir="rtl"
                        className="bg-slate-900 text-slate-50 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs space-y-1 shadow-lg"
                      >
                        <div className="font-extrabold text-amber-300">
                          {d.nameAr} — حرارة خلية صيفاً {d.summerCellTempC}°C
                        </div>
                        <div className="font-mono-num tabular-nums flex justify-between gap-4">
                          <span className="text-slate-300">PERC قياسي (-0.40%):</span>
                          <strong className="text-rose-400">-{d.perc40LossPct}%</strong>
                        </div>
                        <div className="font-mono-num tabular-nums flex justify-between gap-4">
                          <span className="text-slate-300">المعامل المختار ({coeffVal.toFixed(2)}%):</span>
                          <strong className="text-amber-300">-{d.selectedLossPct}%</strong>
                        </div>
                        <div className="font-mono-num tabular-nums flex justify-between gap-4">
                          <span className="text-slate-300">N-Type TOPCon (-0.29%):</span>
                          <strong className="text-emerald-400">-{d.topconLossPct}%</strong>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  yAxisId="pct"
                  dataKey="displayPerc"
                  name="PERC (-0.40%)"
                  fill="#fb7185"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={18}
                  className={onSelectGovernorate ? 'cursor-pointer' : ''}
                  onClick={handleBarSelect}
                />
                <Bar
                  yAxisId="pct"
                  dataKey="displaySelected"
                  name="المختار"
                  fill="#d97706"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={18}
                  className={onSelectGovernorate ? 'cursor-pointer' : ''}
                  onClick={handleBarSelect}
                />
                <Bar
                  yAxisId="pct"
                  dataKey="displayTopcon"
                  name="TOPCon (-0.29%)"
                  fill="#059669"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={18}
                  className={onSelectGovernorate ? 'cursor-pointer' : ''}
                  onClick={handleBarSelect}
                />
                <Line
                  yAxisId="temp"
                  type="monotone"
                  dataKey="summerCellTempC"
                  name="T_cell"
                  stroke="#0f172a"
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#0f172a', stroke: '#ffffff', strokeWidth: 1.5 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Specific Yield View: Combining PSH + Temperature Coefficient into Actual kWh/kWp/yr */}
      {viewMode === 'specific_yield' && (
        <div className="border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-display text-sm font-extrabold text-slate-900">
                صافي الإنتاجية النوعية السنوية الفعلية (kWh لكل 1 kWp) بعد الفقد الحراري
              </h4>
              <p className="text-[11px] text-slate-500">
                تجمع هذه المقارنة ساعات الذروة (PSH) مع معامل الأداء الحراري الفعلي (PR_thermal) عند حرارة النهار المتوسطة في كل محافظة
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-amber-500 inline-block" aria-hidden="true" />
                <span>المعامل المختار ({coeffVal.toFixed(2)}%)</span>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" aria-hidden="true" />
                <span>N-Type TOPCon (-0.29%)</span>
              </span>
            </div>
          </div>

          <div className="h-80 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 14, right: 12, left: 4, bottom: 14 }}
                onMouseMove={(state) => {
                  const idx = state?.activeTooltipIndex;
                  if (typeof idx === 'number' && chartData[idx]) {
                    setHoveredGovId(chartData[idx].id);
                  }
                }}
                onMouseLeave={() => setHoveredGovId(null)}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="nameAr"
                  tick={{ fontSize: 11, fill: '#334155', fontWeight: 700 }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                  interval={0}
                  angle={chartData.length > 6 ? -20 : 0}
                  textAnchor={chartData.length > 6 ? 'end' : 'middle'}
                  height={chartData.length > 6 ? 48 : 30}
                />
                <YAxis
                  domain={[1350, 1950]}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}`}
                  width={48}
                />
                <Tooltip
                  cursor={{ fill: '#f8fafc' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const d = payload[0]?.payload as UnifiedGovDatum | undefined;
                    if (!d) return null;
                    return (
                      <div
                        dir="rtl"
                        className="bg-slate-900 text-slate-50 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs space-y-1 shadow-lg"
                      >
                        <div className="font-extrabold text-amber-300">
                          {d.nameAr} (PSH {d.psh} · خلية {d.avgDaytimeCellTempC}°C)
                        </div>
                        <div className="font-mono-num tabular-nums flex justify-between gap-4">
                          <span className="text-slate-300">بالمعامل المختار ({coeffVal.toFixed(2)}%):</span>
                          <strong dir="ltr">{formatJod(d.selectedSpecificYield)} kWh/kWp/yr</strong>
                        </div>
                        <div className="font-mono-num tabular-nums flex justify-between gap-4">
                          <span className="text-slate-300">مع N-Type TOPCon (-0.29%):</span>
                          <strong dir="ltr" className="text-emerald-400">
                            {formatJod(d.topconSpecificYield)} kWh/kWp/yr
                          </strong>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="selectedSpecificYield"
                  name="المعامل المختار"
                  fill="#f59e0b"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={22}
                  className={onSelectGovernorate ? 'cursor-pointer' : ''}
                  onClick={handleBarSelect}
                />
                <Bar
                  dataKey="topconSpecificYield"
                  name="TOPCon (-0.29%)"
                  fill="#059669"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={22}
                  className={onSelectGovernorate ? 'cursor-pointer' : ''}
                  onClick={handleBarSelect}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};

export default JordanGovernoratesClimateCharts;
