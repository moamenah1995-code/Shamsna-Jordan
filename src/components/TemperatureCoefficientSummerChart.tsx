import React, { useMemo, useState } from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Thermometer } from 'lucide-react';
import { JORDAN_GOVERNORATES } from '../data/jordanSolarData';
import { formatNumber } from '../utils/calculatorEngine';

interface TemperatureCoefficientSummerChartProps {
  selectedGovernorateId?: string;
  activeTempCoeffPctPerC?: number;
  onSelectGovernorate?: (govId: string) => void;
}

type MetricMode = 'loss' | 'yield';

interface ThermalChartDatum {
  id: string;
  nameAr: string;
  regionAr: string;
  summerAmbientC: number;
  summerCellTempC: number;
  deltaTAbove25C: number;
  selectedCoeffLossPct: number;
  perc40LossPct: number;
  topcon29LossPct: number;
  selectedYieldPct: number;
  topconYieldPct: number;
  isSelected: boolean;
}

const COEFF_PRESETS = [
  { val: -0.4, labelAr: 'PERC قياسي (-0.40%/°C)' },
  { val: -0.35, labelAr: 'PERC محسّن (-0.35%/°C)' },
  { val: -0.29, labelAr: 'N-Type TOPCon (-0.29%/°C)' },
];

export const TemperatureCoefficientSummerChart: React.FC<
  TemperatureCoefficientSummerChartProps
> = ({
  selectedGovernorateId,
  activeTempCoeffPctPerC = -0.4,
  onSelectGovernorate,
}) => {
  const [coeffVal, setCoeffVal] = useState<number>(activeTempCoeffPctPerC);
  const [metricMode, setMetricMode] = useState<MetricMode>('loss');

  const chartData: ThermalChartDatum[] = useMemo(() => {
    const absCoeff = Math.abs(coeffVal);
    return [...JORDAN_GOVERNORATES]
      .sort((a, b) => b.summerMaxTempC - a.summerMaxTempC)
      .map((gov) => {
        const summerCellTempC = Math.round(Math.max(60, gov.summerMaxTempC + 25));
        const deltaTAbove25C = Math.max(0, summerCellTempC - 25);

        const selectedCoeffLossPct = Number((absCoeff * deltaTAbove25C).toFixed(1));
        const perc40LossPct = Number((0.4 * deltaTAbove25C).toFixed(1));
        const topcon29LossPct = Number((0.29 * deltaTAbove25C).toFixed(1));

        return {
          id: gov.id,
          nameAr: gov.nameAr,
          regionAr: gov.regionAr,
          summerAmbientC: gov.summerMaxTempC,
          summerCellTempC,
          deltaTAbove25C,
          selectedCoeffLossPct,
          perc40LossPct,
          topcon29LossPct,
          selectedYieldPct: Number((100 - selectedCoeffLossPct).toFixed(1)),
          topconYieldPct: Number((100 - topcon29LossPct).toFixed(1)),
          isSelected: gov.id === selectedGovernorateId,
        };
      });
  }, [coeffVal, selectedGovernorateId]);

  const selectedGovDatum = useMemo(
    () => chartData.find((d) => d.id === selectedGovernorateId) ?? chartData[0],
    [chartData, selectedGovernorateId]
  );

  const hottestDatum = chartData[0];
  const coolestDatum = chartData[chartData.length - 1];

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4" dir="rtl">
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-rose-700">
            <Thermometer className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>الأثر الحراري على القدرة الصيفية · ΔP = γ_Pmax × (T_cell − 25°C)</span>
          </div>
          <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
            تأثير معامل الحرارة على إنتاجية الألواح صيفاً عبر محافظات الأردن الـ 12
          </h3>
          <p className="text-xs text-slate-600">
            مقارنة الفقد الحراري عند ذروة الصيف بين المعامل المختار (<span dir="ltr" className="font-mono-num font-bold">{coeffVal.toFixed(2)}%/°C</span>) وتقنية{' '}
            <span dir="ltr" className="font-mono-num font-bold text-emerald-800">N-Type TOPCon (-0.29%/°C)</span> مع منحنى حرارة الخلية (<span dir="ltr" className="font-mono-num">T_cell</span>)
          </p>
        </div>

        {/* Interactive Controls */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setMetricMode('loss')}
              className={`px-2.5 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                metricMode === 'loss'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              الفقد الحراري (-%)
            </button>
            <button
              type="button"
              onClick={() => setMetricMode('yield')}
              className={`px-2.5 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                metricMode === 'yield'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              الإنتاج المتبقي (% STC)
            </button>
          </div>
        </div>
      </div>

      {/* Coefficient Selector Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-bold text-slate-700 ml-1">معامل الحرارة للمقارنة:</span>
          {COEFF_PRESETS.map((preset) => {
            const active = Math.abs(coeffVal - preset.val) < 0.01;
            return (
              <button
                key={preset.val}
                type="button"
                onClick={() => setCoeffVal(preset.val)}
                className={`px-2.5 py-1.5 text-[11px] font-bold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                {preset.labelAr}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-slate-700">
            <span className="w-3 h-3 rounded-sm bg-rose-500 inline-block" aria-hidden="true" />
            <span>
              المعامل المختار (<span dir="ltr" className="font-mono-num">{coeffVal.toFixed(2)}%/°C</span>)
            </span>
          </div>
          <div className="flex items-center gap-1.5 font-semibold text-slate-700">
            <span className="w-3 h-3 rounded-sm bg-emerald-600 inline-block" aria-hidden="true" />
            <span>N-Type TOPCon (-0.29%/°C)</span>
          </div>
          <div className="flex items-center gap-1.5 font-semibold text-slate-700">
            <span className="w-3 h-0.5 bg-amber-600 inline-block" aria-hidden="true" />
            <span>حرارة الخلية T_cell (°C)</span>
          </div>
        </div>
      </div>

      {/* Recharts Grouped Bar + Temperature Line Chart */}
      <div className="h-72 sm:h-80 w-full" dir="ltr">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartData}
            margin={{ top: 14, right: 14, left: 2, bottom: 14 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="nameAr"
              tick={{ fontSize: 11, fill: '#334155', fontWeight: 700 }}
              axisLine={{ stroke: '#cbd5e1' }}
              tickLine={false}
              interval={0}
              angle={-20}
              textAnchor="end"
              height={48}
            />
            <YAxis
              yAxisId="pct"
              orientation="left"
              domain={metricMode === 'loss' ? [0, 22] : [78, 95]}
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
              width={46}
            />
            <Tooltip
              cursor={{ fill: '#f8fafc' }}
              content={({ active, payload }) => {
                if (!active || !payload || !payload.length) return null;
                const d = payload[0]?.payload as ThermalChartDatum | undefined;
                if (!d) return null;
                const advantagePct = Number(
                  (d.selectedCoeffLossPct - d.topcon29LossPct).toFixed(1)
                );
                return (
                  <div
                    dir="rtl"
                    className="bg-slate-900 text-slate-50 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs space-y-1 shadow-lg min-w-[230px]"
                  >
                    <div className="font-extrabold text-amber-300 flex items-center justify-between gap-4">
                      <span>
                        {d.nameAr} ({d.regionAr})
                      </span>
                      <span className="font-mono-num text-[11px] text-slate-300">
                        محيط {d.summerAmbientC}°C
                      </span>
                    </div>
                    <div className="font-mono-num tabular-nums flex justify-between gap-4">
                      <span className="text-slate-300">حرارة الخلية صيفاً (T_cell):</span>
                      <strong className="text-amber-300">{d.summerCellTempC}°C</strong>
                    </div>
                    <div className="font-mono-num tabular-nums flex justify-between gap-4">
                      <span className="text-slate-300">
                        فقد المعامل ({coeffVal.toFixed(2)}%/°C):
                      </span>
                      <strong className="text-rose-400">-{d.selectedCoeffLossPct}%</strong>
                    </div>
                    <div className="font-mono-num tabular-nums flex justify-between gap-4">
                      <span className="text-slate-300">إنتاجية متبقية من STC:</span>
                      <strong className="text-white">{d.selectedYieldPct}%</strong>
                    </div>
                    <div className="font-mono-num tabular-nums flex justify-between gap-4 pt-1 border-t border-slate-800">
                      <span className="text-slate-300">فقد TOPCon (-0.29%/°C):</span>
                      <strong className="text-emerald-400">-{d.topcon29LossPct}%</strong>
                    </div>
                    {advantagePct > 0 && (
                      <div className="text-[11px] text-emerald-300 font-semibold">
                        وفر TOPCon بالحرارة: +{advantagePct}% قدرة صيفية إضافية
                      </div>
                    )}
                  </div>
                );
              }}
            />

            <Bar
              yAxisId="pct"
              dataKey={metricMode === 'loss' ? 'selectedCoeffLossPct' : 'selectedYieldPct'}
              name="selected"
              fill="#e11d48"
              radius={[5, 5, 0, 0]}
              maxBarSize={20}
              className={onSelectGovernorate ? 'cursor-pointer' : ''}
              onClick={(entry) => {
                const payload =
                  (entry as unknown as { payload?: ThermalChartDatum })?.payload ??
                  (entry as unknown as ThermalChartDatum);
                if (payload?.id && onSelectGovernorate) {
                  onSelectGovernorate(payload.id);
                }
              }}
            />
            <Bar
              yAxisId="pct"
              dataKey={metricMode === 'loss' ? 'topcon29LossPct' : 'topconYieldPct'}
              name="topcon"
              fill="#059669"
              radius={[5, 5, 0, 0]}
              maxBarSize={20}
              className={onSelectGovernorate ? 'cursor-pointer' : ''}
              onClick={(entry) => {
                const payload =
                  (entry as unknown as { payload?: ThermalChartDatum })?.payload ??
                  (entry as unknown as ThermalChartDatum);
                if (payload?.id && onSelectGovernorate) {
                  onSelectGovernorate(payload.id);
                }
              }}
            />
            <Line
              yAxisId="temp"
              type="monotone"
              dataKey="summerCellTempC"
              name="cellTemp"
              stroke="#d97706"
              strokeWidth={2.5}
              dot={{ r: 3.5, fill: '#d97706', stroke: '#ffffff', strokeWidth: 1.5 }}
              activeDot={{ r: 5.5, fill: '#b45309', stroke: '#ffffff', strokeWidth: 2 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Engineering Bottom Readout */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-xs">
        <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
          <span className="text-slate-600">المحافظة المختارة ({selectedGovDatum.nameAr}):</span>
          <strong dir="ltr" className="font-mono-num tabular-nums text-rose-700">
            -{formatNumber(selectedGovDatum.selectedCoeffLossPct, 1)}% ({selectedGovDatum.summerCellTempC}°C خلية)
          </strong>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
          <span className="text-slate-600">أعلى فقد صيفي ({hottestDatum.nameAr}):</span>
          <strong dir="ltr" className="font-mono-num tabular-nums text-slate-900">
            -{formatNumber(hottestDatum.selectedCoeffLossPct, 1)}% ({hottestDatum.summerCellTempC}°C)
          </strong>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2">
          <span className="text-slate-600">أقل فقد صيفي ({coolestDatum.nameAr}):</span>
          <strong dir="ltr" className="font-mono-num tabular-nums text-emerald-800">
            -{formatNumber(coolestDatum.selectedCoeffLossPct, 1)}% ({coolestDatum.summerCellTempC}°C)
          </strong>
        </div>
      </div>
    </div>
  );
};

export default TemperatureCoefficientSummerChart;
