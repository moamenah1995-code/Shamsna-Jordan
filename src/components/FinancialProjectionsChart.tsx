import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Table2, TrendingUp } from 'lucide-react';
import {
  YearlyCashFlowPoint,
  formatJod,
  formatNumber,
} from '../utils/calculatorEngine';
import { ElectricityCostComparisonChart } from './ElectricityCostComparisonChart';

export interface FinancialProjectionsChartProps {
  projections: YearlyCashFlowPoint[];
  totalSystemCostJOD: number;
  paybackPeriodYears: number | null;
  netSavings25YearsJOD: number;
  roi25YearsPercentage: number;
  breakEvenYear?: number | null;
  isHybrid?: boolean;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload?: YearlyCashFlowPoint;
  }>;
}

const ChartTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  const net = row.netPositionJod;

  return (
    <div
      dir="rtl"
      className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm text-xs space-y-1.5 min-w-[225px]"
    >
      <div className="flex items-center justify-between gap-3 font-display font-bold text-slate-900 border-b border-slate-100 pb-1">
        <span>{row.yearLabel}</span>
        <span className="font-mono-num text-[11px] font-medium text-slate-500">
          كفاءة الألواح: {formatNumber(row.panelEfficiencyPct, 1)}%
        </span>
      </div>
      {row.year > 0 && (
        <>
          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-600">الإنتاج السنوي:</span>
            <span className="font-mono-num font-semibold text-slate-800">
              {formatJod(row.generationKwh)} kWh
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-slate-600">التوفير السنوي الصافي:</span>
            <span
              className={`font-mono-num font-semibold ${
                row.annualSavingsJod >= 0 ? 'text-slate-800' : 'text-amber-700'
              }`}
            >
              {formatJod(row.annualSavingsJod)} د.أ
            </span>
          </div>
          {row.replacementCostJod && row.replacementCostJod > 0 ? (
            <div className="flex items-center justify-between gap-4 text-[11px] text-amber-800">
              <span>استبدال السنة 12:</span>
              <span className="font-mono-num font-bold">-{formatJod(row.replacementCostJod)} د.أ</span>
            </div>
          ) : null}
        </>
      )}
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-600">التوفير التراكمي:</span>
        <span className="font-mono-num font-bold text-emerald-700">
          {formatJod(row.cumulativeSavingsJod)} د.أ
        </span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-600">تكلفة النظام:</span>
        <span className="font-mono-num font-semibold text-slate-700">
          {formatJod(row.systemCostBaselineJod)} د.أ
        </span>
      </div>
      <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-100">
        <span className="text-slate-600">صافي الموقف المالي:</span>
        <span
          className={`font-mono-num font-bold ${
            net >= 0 ? 'text-emerald-700' : 'text-amber-700'
          }`}
        >
          {net >= 0 ? `+${formatJod(net)}` : formatJod(net)} د.أ
        </span>
      </div>
    </div>
  );
};

export const FinancialProjectionsChart: React.FC<FinancialProjectionsChartProps> = ({
  projections,
  totalSystemCostJOD,
  paybackPeriodYears,
  netSavings25YearsJOD,
  roi25YearsPercentage,
  breakEvenYear,
  isHybrid = false,
}) => {
  const [viewMode, setViewMode] = useState<'chart' | 'cost_comparison' | 'table'>('chart');
  const [hoveredYearNum, setHoveredYearNum] = useState<number | null>(null);

  const operationalYears = useMemo(
    () => projections.filter((row) => row.year >= 1),
    [projections]
  );

  const resolvedBreakEvenYear = useMemo(() => {
    if (breakEvenYear !== undefined) return breakEvenYear;
    const hit = projections.find((p) => p.year >= 1 && p.netPositionJod >= 0);
    if (hit) return hit.year;
    return paybackPeriodYears !== null ? Math.max(1, Math.ceil(paybackPeriodYears)) : null;
  }, [breakEvenYear, projections, paybackPeriodYears]);

  const breakEvenPoint = useMemo(
    () =>
      resolvedBreakEvenYear !== null
        ? projections.find((p) => p.year === resolvedBreakEvenYear) ?? null
        : null,
    [projections, resolvedBreakEvenYear]
  );

  const activePoint = useMemo(() => {
    if (hoveredYearNum !== null) {
      const found = projections.find((p) => p.year === hoveredYearNum);
      if (found) return found;
    }
    return projections[projections.length - 1];
  }, [hoveredYearNum, projections]);

  if (!projections || projections.length === 0) {
    return null;
  }

  return (
    <div dir="rtl" className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
      {/* Header & Chart/Table Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
            التحليل المالي وتدهور الألواح على مدار 25 سنة
          </h3>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            يشمل التدهور السنوي (0.5%)، صيانة وغسيل (12 د.أ/kWp سنوياً)، واستبدال العاكس في السنة 12 (115 د.أ/kW ضمن هامش أمان 110–120 د.أ/kW)
            {isHybrid ? ' + استبدال البطاريات (140 د.أ/kWh)' : ''}
          </p>
        </div>

        <div className="inline-flex flex-wrap bg-slate-100 p-1 rounded-xl text-xs font-bold shrink-0 gap-1">
          <button
            type="button"
            onClick={() => setViewMode('chart')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'chart'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>التدفق النقدي</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('cost_comparison')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'cost_comparison'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>مقارنة تكلفة الكهرباء</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === 'table'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>الجدول التفصيلي (25 سنة)</span>
          </button>
        </div>
      </div>

      {/* ROI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5">
          <div className="text-xs text-slate-500">نقطة التعادل (استرداد التكلفة)</div>
          <div className="font-mono-num text-lg font-extrabold text-slate-900 mt-0.5">
            {resolvedBreakEvenYear !== null ? (
              <>
                السنة {resolvedBreakEvenYear}
                <span className="text-xs font-normal text-slate-500 mr-1.5">
                  ({paybackPeriodYears !== null ? `${formatNumber(paybackPeriodYears, 1)} سنة فعلياً` : '—'})
                </span>
              </>
            ) : (
              <span className="text-amber-700 text-base">لا تُسترد خلال 25 سنة</span>
            )}
          </div>
        </div>

        <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl p-3.5">
          <div className="text-xs text-emerald-800">صافي الربح التراكمي (25 سنة)</div>
          <div className="font-mono-num text-lg font-extrabold text-emerald-700 mt-0.5">
            +{formatJod(netSavings25YearsJOD)} د.أ
          </div>
        </div>

        <div className="bg-amber-50/70 border border-amber-200/80 rounded-xl p-3.5">
          <div className="text-xs text-amber-900">العائد الإجمالي على الاستثمار (ROI)</div>
          <div className="font-mono-num text-lg font-extrabold text-amber-700 mt-0.5">
            {formatJod(roi25YearsPercentage)}%
          </div>
        </div>
      </div>

      {viewMode === 'chart' ? (
        <div className="space-y-3.5">
          {/* Interactive Year Inspector Strip */}
          {activePoint && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 text-white px-4 py-2.5 rounded-xl text-xs">
              <span className="font-mono-num">
                السنة:{' '}
                <strong className="text-amber-400 text-sm">{activePoint.year}</strong>
              </span>
              <span className="font-mono-num">
                الإنتاج السنوي:{' '}
                <strong>{formatJod(activePoint.generationKwh)} kWh</strong> (
                {formatNumber(activePoint.panelEfficiencyPct, 1)}% كفاءة)
              </span>
              <span className="font-mono-num">
                التوفير السنوي:{' '}
                <strong className="text-emerald-300">
                  {formatJod(activePoint.annualSavingsJod)} د.أ
                </strong>
              </span>
              <span className="font-mono-num">
                صافي التدفق التراكمي:{' '}
                <strong
                  className={
                    activePoint.netPositionJod >= 0 ? 'text-emerald-400' : 'text-amber-300'
                  }
                >
                  {activePoint.netPositionJod >= 0 ? '+' : ''}
                  {formatJod(activePoint.netPositionJod)} د.أ
                </strong>
              </span>
            </div>
          )}

          {/* Legend */}
          <div className="flex flex-wrap items-center justify-end gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-0.5 bg-emerald-600 inline-block" />
              <span>التوفير الفعلي (0.5% تدهور)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-0.5 border-t-2 border-dotted border-slate-400 inline-block" />
              <span>دون تدهور</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-0.5 border-t-2 border-dashed border-amber-500 inline-block" />
              <span>تكلفة النظام ({formatJod(totalSystemCostJOD)} د.أ)</span>
            </span>
          </div>

          {/* Recharts 25-Year Cumulative Savings vs. System Cost Line Chart */}
          <div dir="ltr" className="w-full h-64 sm:h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={projections}
                margin={{ top: 22, right: 16, left: 6, bottom: 8 }}
                onMouseMove={(state) => {
                  const labelVal = state?.activeLabel;
                  if (labelVal !== undefined && labelVal !== null) {
                    const yr = Number(labelVal);
                    if (!Number.isNaN(yr)) setHoveredYearNum(yr);
                  }
                }}
                onMouseLeave={() => setHoveredYearNum(null)}
              >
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
                  width={54}
                  tickFormatter={(v) =>
                    v >= 1000 ? `${(v / 1000).toFixed(0)}k` : `${v}`
                  }
                />
                <Tooltip content={<ChartTooltip />} />
                {resolvedBreakEvenYear !== null && (
                  <ReferenceLine
                    x={resolvedBreakEvenYear}
                    stroke="#d97706"
                    strokeWidth={1.5}
                    strokeDasharray="4 4"
                    label={{
                      value: `التعادل: سنة ${resolvedBreakEvenYear}`,
                      position: 'top',
                      fill: '#b45309',
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  />
                )}
                <Line
                  type="monotone"
                  dataKey="systemCostBaselineJod"
                  name="تكلفة النظام"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  strokeDasharray="6 4"
                  dot={false}
                  activeDot={false}
                />
                <Line
                  type="monotone"
                  dataKey="cumulativeIdealSavingsJod"
                  name="التوفير التراكمي النظري"
                  stroke="#94a3b8"
                  strokeWidth={1.5}
                  strokeDasharray="2 3"
                  dot={false}
                  activeDot={false}
                />
                <Line
                  type="monotone"
                  dataKey="cumulativeSavingsJod"
                  name="التوفير التراكمي الفعلي"
                  stroke="#059669"
                  strokeWidth={2.75}
                  dot={false}
                  activeDot={{ r: 5, fill: '#059669', stroke: '#ffffff', strokeWidth: 2 }}
                />
                {breakEvenPoint && (
                  <ReferenceDot
                    x={breakEvenPoint.year}
                    y={breakEvenPoint.cumulativeSavingsJod}
                    r={6}
                    fill="#d97706"
                    stroke="#ffffff"
                    strokeWidth={2}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>

          <p className="text-[11px] text-slate-400 text-center">
            مرّر المؤشر على أي سنة في المنحنى لعرض تفاصيل الإنتاج والتدفق النقدي التراكمي لتلك السنة.
          </p>
        </div>
      ) : viewMode === 'cost_comparison' ? (
        <ElectricityCostComparisonChart
          projections={projections}
          totalSystemCostJOD={totalSystemCostJOD}
          breakEvenYear={resolvedBreakEvenYear}
          isHybrid={isHybrid}
          embedded
        />
      ) : (
        /* Full 25-Year Detailed Table */
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>الجدول السنوي الكامل للأداء والتدفقات النقدية (25 سنة)</span>
            <span className="font-mono-num">
              تكلفة المرجع: {formatJod(totalSystemCostJOD)} د.أ
            </span>
          </div>
          <div className="max-h-96 overflow-y-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs sm:text-sm text-right border-collapse">
              <thead className="bg-slate-100 text-slate-700 sticky top-0 z-10 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 font-bold">السنة</th>
                  <th className="py-2.5 px-3 font-bold">كفاءة الألواح</th>
                  <th className="py-2.5 px-3 font-bold">الإنتاج السنوي (kWh)</th>
                  <th className="py-2.5 px-3 font-bold">التوفير السنوي</th>
                  <th className="py-2.5 px-3 font-bold">التراكمي</th>
                  <th className="py-2.5 px-3 font-bold">صافي التدفق التراكمي</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {operationalYears.map((row) => {
                  const isPositive = row.netPositionJod >= 0;
                  const isYear12 = row.year === 12;

                  return (
                    <tr
                      key={row.year}
                      className={`hover:bg-slate-50 transition-colors ${
                        isPositive ? 'bg-emerald-50/20' : ''
                      }`}
                    >
                      <td className="py-2.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                        السنة {row.year}
                        {isYear12 && (
                          <span className="text-[11px] font-medium text-amber-700 mr-1.5">
                            ({isHybrid ? 'استبدال عاكس + بطارية' : 'استبدال عاكس'})
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono-num text-slate-600">
                        {formatNumber(row.panelEfficiencyPct, 1)}%
                      </td>
                      <td className="py-2.5 px-3 font-mono-num font-medium text-slate-800">
                        {formatJod(row.generationKwh)}
                      </td>
                      <td
                        className={`py-2.5 px-3 font-mono-num font-semibold ${
                          row.annualSavingsJod >= 0 ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {formatJod(row.annualSavingsJod)} د.أ
                      </td>
                      <td className="py-2.5 px-3 font-mono-num text-slate-700">
                        {formatJod(row.cumulativeSavingsJod)} د.أ
                      </td>
                      <td
                        className={`py-2.5 px-3 font-mono-num font-bold ${
                          isPositive ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {isPositive ? '+' : ''}
                        {formatJod(row.netPositionJod)} د.أ
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default FinancialProjectionsChart;
