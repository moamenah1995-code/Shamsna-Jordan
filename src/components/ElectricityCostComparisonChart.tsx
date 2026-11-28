import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, TrendingDown } from 'lucide-react';
import {
  YearlyCashFlowPoint,
  formatJod,
} from '../utils/calculatorEngine';

export interface ElectricityCostComparisonChartProps {
  projections: YearlyCashFlowPoint[];
  totalSystemCostJOD: number;
  breakEvenYear?: number;
  isHybrid?: boolean;
  embedded?: boolean;
}

type CostChartMode = 'cumulative' | 'annual';

interface CostTooltipProps {
  active?: boolean;
  mode: CostChartMode;
  payload?: Array<{
    payload?: YearlyCashFlowPoint;
  }>;
}

const CostComparisonTooltip: React.FC<CostTooltipProps> = ({ active, mode, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  const withoutVal =
    mode === 'cumulative'
      ? row.cumulativeCostWithoutSolarJod
      : row.annualCostWithoutSolarJod;
  const withVal =
    mode === 'cumulative' ? row.cumulativeCostWithSolarJod : row.annualCostWithSolarJod;
  const diff = withoutVal - withVal;

  return (
    <div
      dir="rtl"
      className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm text-xs space-y-1.5 min-w-[235px]"
    >
      <div className="flex items-center justify-between gap-3 font-display font-bold text-slate-900 border-b border-slate-100 pb-1">
        <span>{row.yearLabel}</span>
        <span className="font-mono-num text-[11px] font-medium text-slate-500">
          {mode === 'cumulative' ? 'التكلفة التراكمية' : 'التكلفة السنوية'}
        </span>
      </div>

      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-600">بدون النظام الشمسي:</span>
        <span className="font-mono-num font-bold text-red-600">
          {formatJod(withoutVal)} د.أ
        </span>
      </div>

      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-600">مع النظام الشمسي:</span>
        <span className="font-mono-num font-bold text-emerald-700">
          {formatJod(withVal)} د.أ
        </span>
      </div>

      {row.year === 0 && mode === 'cumulative' && (
        <div className="text-[11px] text-slate-500">
          يشمل تكلفة الاستثمار الأولي للنظام في السنة 0
        </div>
      )}

      {row.year === 12 && mode === 'annual' && (
        <div className="text-[11px] text-amber-700">
          تتضمن تكلفة صيانة وتجديد العاكس الدورية في السنة 12
        </div>
      )}

      <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-100">
        <span className="text-slate-600">صافي الوفر حتى هذه السنة:</span>
        <span
          className={`font-mono-num font-bold ${
            diff >= 0 ? 'text-emerald-700' : 'text-amber-700'
          }`}
        >
          {diff >= 0 ? `+${formatJod(diff)}` : formatJod(diff)} د.أ
        </span>
      </div>
    </div>
  );
};

export const ElectricityCostComparisonChart: React.FC<ElectricityCostComparisonChartProps> = ({
  projections,
  totalSystemCostJOD,
  breakEvenYear,
  isHybrid = false,
  embedded = false,
}) => {
  const [chartMode, setChartMode] = useState<CostChartMode>('cumulative');
  const [hoveredYear, setHoveredYear] = useState<number | null>(null);

  const annualOnlyData = useMemo(
    () => projections.filter((p) => p.year >= 1),
    [projections]
  );

  const crossoverYear = useMemo(() => {
    const hit = projections.find(
      (p) => p.year >= 1 && p.cumulativeCostWithoutSolarJod >= p.cumulativeCostWithSolarJod
    );
    return hit?.year ?? breakEvenYear ?? 4;
  }, [projections, breakEvenYear]);

  const crossoverPoint = useMemo(
    () =>
      projections.find((p) => p.year === crossoverYear) ??
      projections[projections.length - 1],
    [projections, crossoverYear]
  );

  const year25Row = projections[projections.length - 1];
  const activePoint = useMemo(() => {
    const source = chartMode === 'cumulative' ? projections : annualOnlyData;
    if (hoveredYear !== null) {
      const found = source.find((p) => p.year === hoveredYear);
      if (found) return found;
    }
    return source[source.length - 1];
  }, [chartMode, hoveredYear, projections, annualOnlyData]);

  if (!projections || projections.length === 0 || !year25Row) {
    return null;
  }

  const totalWithoutSolar25 = year25Row.cumulativeCostWithoutSolarJod;
  const totalWithSolar25 = year25Row.cumulativeCostWithSolarJod;
  const net25YearSavings = totalWithoutSolar25 - totalWithSolar25;
  const reductionPct =
    totalWithoutSolar25 > 0
      ? Math.max(0, Math.round((net25YearSavings / totalWithoutSolar25) * 100))
      : 0;

  const content = (
    <div dir="rtl" className="space-y-5">
      {/* Header & Mode Segmented Control */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h4 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
            مقارنة التكلفة التراكمية: الاستهلاك الكهربائي التقليدي مقابل الاستثمار في النظام الشمسي (25 عاماً)
          </h4>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            تقارن هذه المحاكاة فواتير الكهرباء التقليدية المتراكمة (+2% ارتفاع سنوي) مقابل الاستثمار الأولي في النظام الشمسي وتكاليف التشغيل والصيانة
            {isHybrid ? ' + البطاريات' : ''}
          </p>
        </div>

        <div className="inline-flex bg-slate-100 p-1 rounded-xl text-xs font-bold shrink-0">
          <button
            type="button"
            onClick={() => setChartMode('cumulative')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              chartMode === 'cumulative'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>التكلفة التراكمية</span>
          </button>
          <button
            type="button"
            onClick={() => setChartMode('annual')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              chartMode === 'annual'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>التكلفة السنوية</span>
          </button>
        </div>
      </div>

      {/* 25-Year Cost KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-red-50/70 rounded-xl p-3.5">
          <div className="text-xs text-red-900">إجمالي التكلفة بدون نظام شمسي (25 سنة)</div>
          <div className="font-mono-num text-lg font-extrabold text-red-700 mt-0.5">
            {formatJod(totalWithoutSolar25)} د.أ
          </div>
        </div>

        <div className="bg-slate-50 rounded-xl p-3.5">
          <div className="text-xs text-slate-600">التكلفة الإجمالية مع النظام الشمسي</div>
          <div className="font-mono-num text-lg font-extrabold text-slate-900 mt-0.5">
            {formatJod(totalWithSolar25)} د.أ
          </div>
        </div>

        <div className="bg-emerald-50/80 rounded-xl p-3.5">
          <div className="text-xs text-emerald-900">صافي الوفورات على الفواتير ({reductionPct}%)</div>
          <div className="font-mono-num text-lg font-extrabold text-emerald-700 mt-0.5">
            {net25YearSavings >= 0 ? `+${formatJod(net25YearSavings)}` : formatJod(net25YearSavings)} د.أ
          </div>
        </div>
      </div>

      {/* Interactive Year Inspector Strip */}
      {activePoint && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 text-white px-4 py-2.5 rounded-xl text-xs">
          <span className="font-mono-num">
            السنة:{' '}
            <strong className="text-amber-400 text-sm">{activePoint.year}</strong>
          </span>
          <span className="font-mono-num">
            بدون النظام الشمسي:{' '}
            <strong className="text-rose-300">
              {formatJod(
                chartMode === 'cumulative'
                  ? activePoint.cumulativeCostWithoutSolarJod
                  : activePoint.annualCostWithoutSolarJod
              )}{' '}
              د.أ
            </strong>
          </span>
          <span className="font-mono-num">
            مع النظام الشمسي:{' '}
            <strong className="text-emerald-300">
              {formatJod(
                chartMode === 'cumulative'
                  ? activePoint.cumulativeCostWithSolarJod
                  : activePoint.annualCostWithSolarJod
              )}{' '}
              د.أ
            </strong>
          </span>
          <span className="font-mono-num">
            الفرق لصالحك:{' '}
            <strong className="text-amber-300">
              {(() => {
                const withoutVal =
                  chartMode === 'cumulative'
                    ? activePoint.cumulativeCostWithoutSolarJod
                    : activePoint.annualCostWithoutSolarJod;
                const withVal =
                  chartMode === 'cumulative'
                    ? activePoint.cumulativeCostWithSolarJod
                    : activePoint.annualCostWithSolarJod;
                const delta = withoutVal - withVal;
                return `${delta >= 0 ? '+' : ''}${formatJod(delta)} د.أ`;
              })()}
            </strong>
          </span>
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-end gap-4 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-xs bg-red-600 inline-block" />
          <span>الاستهلاك الكهربائي التقليدي (بدون شمسية)</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-xs bg-emerald-600 inline-block" />
          <span>
            الاستثمار في النظام الشمسي (يشمل {formatJod(totalSystemCostJOD)} د.أ كلفة أولية)
          </span>
        </span>
      </div>

      {/* Recharts Interactive Plot */}
      <div dir="ltr" className="w-full h-64 sm:h-72">
        <ResponsiveContainer width="100%" height="100%">
          {chartMode === 'cumulative' ? (
            <AreaChart
              data={projections}
              margin={{ top: 22, right: 16, left: 6, bottom: 8 }}
              onMouseMove={(state) => {
                const labelVal = state?.activeLabel;
                if (labelVal !== undefined && labelVal !== null) {
                  const yr = Number(labelVal);
                  if (!Number.isNaN(yr)) setHoveredYear(yr);
                }
              }}
              onMouseLeave={() => setHoveredYear(null)}
            >
              <defs>
                <linearGradient id="costWithoutSolarFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#dc2626" stopOpacity={0.18} />
                  <stop offset="95%" stopColor="#dc2626" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="costWithSolarFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#059669" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#059669" stopOpacity={0.03} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="year"
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickLine={false}
                axisLine={{ stroke: '#cbd5e1' }}
                ticks={[0, 5, 10, 15, 20, 25]}
                tickFormatter={(v) => `${v}`}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickLine={false}
                axisLine={false}
                width={56}
                tickFormatter={(v) =>
                  v >= 1000 ? `${(v / 1000).toFixed(0)}k` : `${v}`
                }
              />
              <Tooltip content={<CostComparisonTooltip mode="cumulative" />} />
              <ReferenceLine
                x={crossoverYear}
                stroke="#d97706"
                strokeWidth={1.75}
                strokeDasharray="4 4"
                label={{
                  value: `نقطة تقاطع التوفير (Break-even): سنة ${crossoverYear}`,
                  position: 'top',
                  fill: '#b45309',
                  fontSize: 11,
                  fontWeight: 700,
                }}
              />
              <Area
                type="monotone"
                dataKey="cumulativeCostWithoutSolarJod"
                name="بدون النظام الشمسي"
                stroke="#dc2626"
                strokeWidth={2.5}
                fill="url(#costWithoutSolarFill)"
                activeDot={{ r: 5, fill: '#dc2626', stroke: '#ffffff', strokeWidth: 2 }}
              />
              <Area
                type="monotone"
                dataKey="cumulativeCostWithSolarJod"
                name="مع النظام الشمسي"
                stroke="#059669"
                strokeWidth={2.75}
                fill="url(#costWithSolarFill)"
                activeDot={{ r: 5, fill: '#059669', stroke: '#ffffff', strokeWidth: 2 }}
              />
              {crossoverPoint && (
                <ReferenceDot
                  x={crossoverPoint.year}
                  y={crossoverPoint.cumulativeCostWithSolarJod}
                  r={6}
                  fill="#d97706"
                  stroke="#ffffff"
                  strokeWidth={2}
                />
              )}
            </AreaChart>
          ) : (
            <BarChart
              data={annualOnlyData}
              margin={{ top: 16, right: 16, left: 6, bottom: 8 }}
              onMouseMove={(state) => {
                const labelVal = state?.activeLabel;
                if (labelVal !== undefined && labelVal !== null) {
                  const yr = Number(labelVal);
                  if (!Number.isNaN(yr)) setHoveredYear(yr);
                }
              }}
              onMouseLeave={() => setHoveredYear(null)}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="year"
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickLine={false}
                axisLine={{ stroke: '#cbd5e1' }}
                ticks={[1, 5, 10, 15, 20, 25]}
              />
              <YAxis
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickLine={false}
                axisLine={false}
                width={56}
                tickFormatter={(v) =>
                  v >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${v}`
                }
              />
              <Tooltip content={<CostComparisonTooltip mode="annual" />} />
              <Bar
                dataKey="annualCostWithoutSolarJod"
                name="بدون النظام الشمسي"
                fill="#dc2626"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="annualCostWithSolarJod"
                name="مع النظام الشمسي"
                fill="#059669"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>

      <p className="text-[11px] text-slate-400 text-center">
        مرّر المؤشر على أي سنة لمقارنة ما تدفعه لشركة الكهرباء دون شمسية مقابل التكلفة الفعلية مع النظام الشمسي.
      </p>
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
      {content}
    </div>
  );
};

export default ElectricityCostComparisonChart;
