import React, { useMemo } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import type { ProjectionResult, ScenarioId } from '../../utils/dynamicProjectionEngine';

export interface CashFlowChartProps {
  projection: ProjectionResult;
  activeScenarios: ScenarioId[];
  onToggleScenario?: (id: ScenarioId) => void;
}

const SCENARIO_STYLE: Record<
  ScenarioId,
  { nameAr: string; stroke: string; key: ScenarioId }
> = {
  pessimistic: { nameAr: 'محافظ (+2%)', stroke: '#e11d48', key: 'pessimistic' },
  realistic: { nameAr: 'أساسي (+4%)', stroke: '#F59E0B', key: 'realistic' },
  optimistic: { nameAr: 'متفائل (+6%)', stroke: '#059669', key: 'optimistic' },
};

const fmtInt = (n: number) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n);

interface MergedChartPoint {
  year: number;
  pessimistic: number;
  realistic: number;
  optimistic: number;
  details: Record<
    ScenarioId,
    { savings: number; expenses: number; net: number; cum: number }
  >;
}

export const CashFlowChart: React.FC<CashFlowChartProps> = ({
  projection,
  activeScenarios,
  onToggleScenario,
}) => {
  const chartData = useMemo<MergedChartPoint[]>(() => {
    return projection.scenarios.realistic.years.map((_, idx) => {
      const pRow = projection.scenarios.pessimistic.years[idx];
      const rRow = projection.scenarios.realistic.years[idx];
      const oRow = projection.scenarios.optimistic.years[idx];
      return {
        year: rRow.year,
        pessimistic: pRow.cumulativeCashFlow_JOD,
        realistic: rRow.cumulativeCashFlow_JOD,
        optimistic: oRow.cumulativeCashFlow_JOD,
        details: {
          pessimistic: {
            savings: pRow.savings_JOD,
            expenses: pRow.maintenanceCost_JOD + pRow.capex_JOD,
            net: pRow.netCashFlow_JOD,
            cum: pRow.cumulativeCashFlow_JOD,
          },
          realistic: {
            savings: rRow.savings_JOD,
            expenses: rRow.maintenanceCost_JOD + rRow.capex_JOD,
            net: rRow.netCashFlow_JOD,
            cum: rRow.cumulativeCashFlow_JOD,
          },
          optimistic: {
            savings: oRow.savings_JOD,
            expenses: oRow.maintenanceCost_JOD + oRow.capex_JOD,
            net: oRow.netCashFlow_JOD,
            cum: oRow.cumulativeCashFlow_JOD,
          },
        },
      };
    });
  }, [projection]);

  const paybackDots = useMemo(() => {
    const out: Array<{ id: ScenarioId; year: number; yValue: number; color: string }> = [];
    for (const id of activeScenarios) {
      const firstReached = projection.scenarios[id].years.find((y) => y.paybackReached);
      if (firstReached) {
        out.push({
          id,
          year: firstReached.year,
          yValue: firstReached.cumulativeCashFlow_JOD,
          color: SCENARIO_STYLE[id].stroke,
        });
      }
    }
    return out;
  }, [activeScenarios, projection]);

  return (
    <div dir="rtl" className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-700">
            <TrendingUp className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>مسار التدفق النقدي التراكمي لـ 25 عاماً (د.أ)</span>
          </div>
          <h4 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
            نقطة التعادل والعائد التراكمي بعد احتساب إحلال العاكس والبطاريات
          </h4>
        </div>

        <span className="text-[11px] font-mono-num text-slate-500">
          انقر على مفتاح الرسم أسفله لإظهار أو إخفاء أي مسار
        </span>
      </div>

      <div dir="ltr" className="h-72 sm:h-80 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 14, right: 16, left: 6, bottom: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="year"
              tick={{ fontSize: 11, fill: '#475569' }}
              tickFormatter={(v) => `س${v}`}
            />
            <YAxis
              tick={{ fontSize: 11, fill: '#475569' }}
              tickFormatter={(v) => fmtInt(Number(v))}
            />
            <Tooltip
              content={({ active, payload, label }) => {
                if (!active || !payload || payload.length === 0) return null;
                const pt = payload[0].payload as MergedChartPoint;
                return (
                  <div
                    dir="rtl"
                    className="bg-slate-900 text-white border border-slate-700 rounded-xl p-3 text-xs space-y-2 shadow-lg min-w-[230px]"
                  >
                    <div className="font-extrabold text-amber-300 border-b border-slate-700 pb-1">
                      السنة التشغيلية {label}
                    </div>
                    {activeScenarios.map((id) => {
                      const d = pt.details[id];
                      return (
                        <div key={id} className="space-y-0.5">
                          <div className="flex items-center justify-between gap-3 font-bold">
                            <span style={{ color: SCENARIO_STYLE[id].stroke }}>
                              {SCENARIO_STYLE[id].nameAr}
                            </span>
                            <span dir="ltr" className="font-mono-num tabular-nums">
                              {fmtInt(d.cum)} د.أ
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-slate-300 font-mono-num tabular-nums">
                            <span>توفير: +{fmtInt(d.savings)} د.أ</span>
                            <span>نفقات: -{fmtInt(d.expenses)} د.أ</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              }}
            />
            <Legend
              wrapperStyle={{ fontSize: 12, cursor: onToggleScenario ? 'pointer' : 'default' }}
              onClick={(entry) => {
                if (onToggleScenario && entry && typeof entry.dataKey === 'string') {
                  onToggleScenario(entry.dataKey as ScenarioId);
                }
              }}
            />
            <ReferenceLine
              y={0}
              stroke="#111827"
              strokeWidth={1.5}
              strokeDasharray="5 5"
              label={{ value: 'نقطة التعادل (0 د.أ)', position: 'insideTopRight', fontSize: 10, fill: '#111827' }}
            />

            {(['pessimistic', 'realistic', 'optimistic'] as ScenarioId[]).map((id) => (
              <Line
                key={id}
                type="monotone"
                dataKey={id}
                name={SCENARIO_STYLE[id].nameAr}
                stroke={SCENARIO_STYLE[id].stroke}
                strokeWidth={id === 'realistic' ? 3 : 2.2}
                hide={!activeScenarios.includes(id)}
                dot={false}
                activeDot={{ r: 5 }}
                isAnimationActive={false}
              />
            ))}

            {paybackDots.map((dot) => (
              <ReferenceDot
                key={`pb-${dot.id}`}
                x={dot.year}
                y={dot.yValue}
                r={5}
                fill={dot.color}
                stroke="#ffffff"
                strokeWidth={2}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default CashFlowChart;
