import React, { useMemo, useState } from 'react';
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Sun } from 'lucide-react';
import { JORDAN_GOVERNORATES } from '../data/jordanSolarData';
import { formatJod, formatNumber } from '../utils/calculatorEngine';

interface GovernorateGhiPshComparisonChartProps {
  selectedGovernorateId?: string;
  onSelectGovernorate?: (govId: string) => void;
}

type RegionFilter = 'all' | 'الجنوب' | 'الوسط' | 'الشمال';

interface ChartDatum {
  id: string;
  nameAr: string;
  regionAr: string;
  ghi: number;
  psh: number;
  optimalTiltDeg: number;
  utilityId: string;
  isSelected: boolean;
}

export const GovernorateGhiPshComparisonChart: React.FC<GovernorateGhiPshComparisonChartProps> = ({
  selectedGovernorateId,
  onSelectGovernorate,
}) => {
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('all');

  const chartData: ChartDatum[] = useMemo(() => {
    const filtered =
      regionFilter === 'all'
        ? JORDAN_GOVERNORATES
        : JORDAN_GOVERNORATES.filter((g) => g.regionAr === regionFilter);

    return [...filtered]
      .sort((a, b) => b.avgAnnualIrradianceKwhM2 - a.avgAnnualIrradianceKwhM2)
      .map((gov) => ({
        id: gov.id,
        nameAr: gov.nameAr,
        regionAr: gov.regionAr,
        ghi: gov.avgAnnualIrradianceKwhM2,
        psh: gov.psh,
        optimalTiltDeg: gov.optimalTiltDeg,
        utilityId: gov.utilityId,
        isSelected: gov.id === selectedGovernorateId,
      }));
  }, [regionFilter, selectedGovernorateId]);

  const activeGov = useMemo(
    () => JORDAN_GOVERNORATES.find((g) => g.id === selectedGovernorateId) ?? JORDAN_GOVERNORATES[0],
    [selectedGovernorateId]
  );

  const summaryStats = useMemo(() => {
    const sorted = [...JORDAN_GOVERNORATES].sort(
      (a, b) => b.avgAnnualIrradianceKwhM2 - a.avgAnnualIrradianceKwhM2
    );
    const highest = sorted[0];
    const lowest = sorted[sorted.length - 1];
    const spreadPct = Math.round(
      ((highest.avgAnnualIrradianceKwhM2 - lowest.avgAnnualIrradianceKwhM2) /
        lowest.avgAnnualIrradianceKwhM2) *
        100
    );
    return { highest, lowest, spreadPct };
  }, []);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4" dir="rtl">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
            <BarChart3 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>مقارنة الإشعاع الشمسي وساعات الذروة · PVGIS 5.3</span>
          </div>
          <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
            مقارنة الإشعاع الشمسي السنوي (GHI) وساعات الذروة (PSH) عبر المحافظات الـ 12
          </h3>
          <p className="text-xs text-slate-500">
            الأعمدة تمثل الإشعاع السنوي (<span dir="ltr" className="font-mono-num">kWh/m²/year</span>) والخط يمثل متوسط ساعات الذروة اليومية (
            <span dir="ltr" className="font-mono-num">PSH</span>){onSelectGovernorate ? ' · انقر على أي عمود لاختيار المحافظة' : ''}
          </p>
        </div>

        {/* Region Filter Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start lg:self-auto">
          {(
            [
              { id: 'all', label: 'الكل (12)' },
              { id: 'الجنوب', label: 'الجنوب' },
              { id: 'الوسط', label: 'الوسط' },
              { id: 'الشمال', label: 'الشمال' },
            ] as Array<{ id: RegionFilter; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRegionFilter(tab.id)}
              className={`px-2.5 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                regionFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Inline Legend & Key Telemetry */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1.5 font-semibold text-slate-700">
            <span className="w-3 h-3 rounded-sm bg-amber-500 inline-block" aria-hidden="true" />
            <span>الإشعاع السنوي GHI (kWh/m²)</span>
          </div>
          <div className="flex items-center gap-1.5 font-semibold text-slate-700">
            <span className="w-3 h-0.5 bg-slate-900 inline-block" aria-hidden="true" />
            <span>ساعات الذروة الشمسية PSH (ساعة/يوم)</span>
          </div>
          <div className="flex items-center gap-1.5 font-semibold text-emerald-800">
            <span className="w-3 h-3 rounded-sm bg-emerald-600 inline-block" aria-hidden="true" />
            <span>المحافظة المختارة ({activeGov.nameAr})</span>
          </div>
        </div>

        <div className="font-mono-num tabular-nums text-slate-600">
          أعلى إشعاع: <strong className="text-slate-900">{summaryStats.highest.nameAr}</strong> ({summaryStats.highest.psh} PSH) · الفارق شمال/جنوب:{' '}
          <strong className="text-amber-800">+{summaryStats.spreadPct}%</strong>
        </div>
      </div>

      {/* Recharts Dual-Axis ComposedChart */}
      <div className="h-72 sm:h-80 w-full" dir="ltr">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartData}
            margin={{ top: 14, right: 12, left: 4, bottom: 12 }}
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
              yAxisId="ghi"
              orientation="left"
              domain={[1750, 2300]}
              tick={{ fontSize: 11, fill: '#64748b' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${v}`}
              width={48}
            />
            <YAxis
              yAxisId="psh"
              orientation="right"
              domain={[4.8, 6.4]}
              tick={{ fontSize: 11, fill: '#0f172a', fontWeight: 600 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${v}h`}
              width={42}
            />
            <Tooltip
              cursor={{ fill: '#f8fafc' }}
              content={({ active, payload }) => {
                if (!active || !payload || !payload.length) return null;
                const d = payload[0]?.payload as ChartDatum | undefined;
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
                      <span className="font-mono-num text-[11px] text-slate-300">
                        {d.utilityId}
                      </span>
                    </div>
                    <div className="font-mono-num tabular-nums flex justify-between gap-4">
                      <span className="text-slate-300">الإشعاع السنوي (GHI):</span>
                      <strong dir="ltr" className="text-white">
                        {formatJod(d.ghi)} kWh/m²/yr
                      </strong>
                    </div>
                    <div className="font-mono-num tabular-nums flex justify-between gap-4">
                      <span className="text-slate-300">ساعات الذروة (PSH):</span>
                      <strong className="text-emerald-400">
                        {formatNumber(d.psh, 1)} ساعة/يوم
                      </strong>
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
              maxBarSize={38}
              className={onSelectGovernorate ? 'cursor-pointer' : ''}
              onClick={(entry) => {
                const payload = (entry as unknown as { id?: string; payload?: ChartDatum })?.payload
                  ?? (entry as unknown as ChartDatum);
                if (payload?.id && onSelectGovernorate) {
                  onSelectGovernorate(payload.id);
                }
              }}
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
              dot={{ r: 4, fill: '#0f172a', stroke: '#ffffff', strokeWidth: 1.5 }}
              activeDot={{ r: 6, fill: '#d97706', stroke: '#0f172a', strokeWidth: 2 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Selected Governorate Quick Readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs text-slate-600">
        <div className="flex items-center gap-1.5">
          <Sun className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
          <span>
            المحافظة النشطة حالياً:{' '}
            <strong className="text-slate-900">{activeGov.nameAr}</strong>
          </span>
        </div>
        <div className="font-mono-num tabular-nums">
          GHI: <strong dir="ltr" className="text-slate-900">{formatJod(activeGov.avgAnnualIrradianceKwhM2)} kWh/m²</strong> ·{' '}
          PSH: <strong className="text-emerald-800">{formatNumber(activeGov.psh, 1)} ساعة/يوم</strong> ·{' '}
          الميل الأمثل: <strong className="text-slate-900">{activeGov.optimalTiltDeg}°</strong>
        </div>
      </div>
    </div>
  );
};

export default GovernorateGhiPshComparisonChart;
