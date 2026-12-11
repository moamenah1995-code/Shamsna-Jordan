import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Building2, Compass, Droplets, Layers, ShieldAlert, Sun } from 'lucide-react';
import {
  SeasonProfileId,
  ShadingSimulationSnapshot,
  ShadingSourceAttribution,
} from '../utils/solarShadingSimulation';
import { formatJod, formatNumber } from '../utils/calculatorEngine';

interface SeasonalShadingAnalyticsProps {
  snapshot: ShadingSimulationSnapshot;
  activeSeason: SeasonProfileId;
  onSelectSeason: (season: SeasonProfileId) => void;
  annualGenerationKwh: number;
  effectiveTariffJod: number;
  mountingType: 'rooftop' | 'elevated';
  onSwitchToElevated?: () => void;
}

const SEASON_COLORS: Record<SeasonProfileId, string> = {
  winter: '#ea580c',
  spring: '#0284c7',
  summer: '#059669',
  autumn: '#d97706',
};

function getSourceIcon(source: ShadingSourceAttribution['source']) {
  if (source === 'tanks') return <Droplets className="w-4 h-4 text-sky-600 shrink-0" aria-hidden="true" />;
  if (source === 'neighbors') return <Building2 className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />;
  if (source === 'parapet') return <ShieldAlert className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />;
  return <Layers className="w-4 h-4 text-slate-700 shrink-0" aria-hidden="true" />;
}

export const SeasonalShadingAnalytics: React.FC<SeasonalShadingAnalyticsProps> = ({
  snapshot,
  activeSeason,
  onSelectSeason,
  annualGenerationKwh,
  effectiveTariffJod,
  mountingType,
  onSwitchToElevated,
}) => {
  const annualLostKwh = Math.round(
    (annualGenerationKwh * snapshot.annualWeightedShadingLossPct) /
      Math.max(55, 100 - snapshot.annualWeightedShadingLossPct)
  );
  const annualLostJod = Math.round(annualLostKwh * (effectiveTariffJod || 0.12));

  const chartData = snapshot.seasonalDetails.map((d) => ({
    ...d,
    name: d.shortAr,
    electricalLossPct: d.electricalLossPct,
    geometricShadedPct: d.geometricShadedPct,
    fill: SEASON_COLORS[d.season],
  }));

  return (
    <div className="space-y-5 pt-1">
      {/* 4-Season Quantitative Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {snapshot.seasonalDetails.map((s) => {
          const isSelected = activeSeason === s.season;
          return (
            <button
              key={s.season}
              type="button"
              onClick={() => onSelectSeason(s.season)}
              className={`text-right rounded-xl border p-3.5 transition-all cursor-pointer ${
                isSelected
                  ? 'bg-amber-50/70 border-amber-400 shadow-xs'
                  : 'bg-slate-50 border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-display font-extrabold text-slate-900">{s.shortAr}</span>
                <span className="font-mono-num text-[11px] font-bold text-slate-500">
                  وزن {s.irradianceWeightPct}%
                </span>
              </div>
              <div className="font-mono-num text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">
                {formatNumber(s.electricalLossPct, 1)}%
              </div>
              <div className="text-[11px] text-slate-600 mt-0.5">{s.dateHintAr}</div>
              <div className="mt-2 pt-2 border-t border-slate-200/80 flex items-center justify-between text-[10px] font-mono-num text-slate-600 tabular-nums">
                <span>ارتفاع الظهر: {s.noonAltitudeDeg}°</span>
                <span>طول الظل: {s.shadowMultiplier}×</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Recharts 4-Season Shading Loss Comparison + Obstacle Attribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Recharts Seasonal Bar Chart */}
        <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-display text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                <Sun className="w-4 h-4 text-amber-600" aria-hidden="true" />
                <span>مقارنة فواقد الظلال الكهربائية عبر الفصول الأربعة (%)</span>
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                انقر على أي عمود أو بطاقة فصل لتحديث المشهد ثلاثي الأبعاد فوراً
              </p>
            </div>
            <span className="font-mono-num text-xs font-bold text-amber-800 bg-amber-100/70 px-2.5 py-1 rounded-lg">
              المتوسط السنوي المرجّح: {formatNumber(snapshot.annualWeightedShadingLossPct, 1)}%
            </span>
          </div>

          <div className="h-56 w-full min-w-0" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 12, left: -12, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#334155', fontSize: 12, fontWeight: 700 }}
                  axisLine={{ stroke: '#cbd5e1' }}
                  tickLine={false}
                />
                <YAxis
                  unit="%"
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  domain={[0, (max: number) => Math.max(10, Math.ceil((max + 4) / 5) * 5)]}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(148, 163, 184, 0.14)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const row = payload[0].payload;
                    return (
                      <div
                        dir="rtl"
                        className="bg-slate-900 text-white text-xs rounded-xl px-3.5 py-2.5 shadow-lg border border-slate-700 space-y-1"
                      >
                        <div className="font-display font-bold text-amber-300">{row.labelAr}</div>
                        <div className="flex justify-between gap-4 font-mono-num">
                          <span className="text-slate-300">الفاقد الكهربائي (مع الدايود):</span>
                          <strong>{row.electricalLossPct}%</strong>
                        </div>
                        <div className="flex justify-between gap-4 font-mono-num">
                          <span className="text-slate-300">الظل الهندسي المباشر:</span>
                          <strong>{row.geometricShadedPct}%</strong>
                        </div>
                        <div className="flex justify-between gap-4 font-mono-num">
                          <span className="text-slate-300">زاوية الظهر / نسبة الظل:</span>
                          <strong>
                            {row.noonAltitudeDeg}° ({row.shadowMultiplier}×)
                          </strong>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="electricalLossPct"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={54}
                  onClick={(_barData, index) => {
                    const row = chartData[index];
                    if (row?.season) onSelectSeason(row.season);
                  }}
                  className="cursor-pointer"
                >
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.season}
                      fill={entry.fill}
                      fillOpacity={entry.season === activeSeason ? 1 : 0.72}
                      stroke={entry.season === activeSeason ? '#0f172a' : 'none'}
                      strokeWidth={entry.season === activeSeason ? 2 : 0}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200 text-xs text-slate-600">
            <span className="flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
              <span>
                نافذة الذروة الصافية ({snapshot.seasonalDetails.find((d) => d.season === activeSeason)?.shortAr}):{' '}
                <strong className="text-slate-900 font-mono-num">{snapshot.clearWindowSummaryAr}</strong>
              </span>
            </span>
            <span className="font-mono-num">
              أثر الظلال السنوي ≈ <strong className="text-rose-700">{formatJod(annualLostKwh)} kWh</strong> (
              {formatJod(annualLostJod)} د.أ/سنة)
            </span>
          </div>
        </div>

        {/* Right: Obstacle Attribution Breakdown */}
        <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between space-y-3">
          <div className="space-y-3">
            <div>
              <h4 className="font-display text-sm font-extrabold text-slate-900">
                توزيع مسببات الظل حسب نوع العائق
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                نسبة مساهمة كل عائق في الفاقد السنوي المرجّح لتحديد الحل الهندسي الأنسب
              </p>
            </div>

            {snapshot.sourceBreakdown.length === 0 ? (
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 text-xs text-emerald-900">
                لا توجد عوائق مؤثرة على مصفوفة الألواح حالياً. الإنتاج السنوي يعمل بأعلى كفاءة هندسية (0% فاقد ظلال).
              </div>
            ) : (
              <div className="space-y-2.5">
                {snapshot.sourceBreakdown.map((item) => (
                  <div
                    key={item.source}
                    className="bg-white border border-slate-200 rounded-xl p-3 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 flex items-center gap-1.5">
                        {getSourceIcon(item.source)}
                        <span>{item.labelAr}</span>
                      </span>
                      <span className="font-mono-num font-extrabold text-amber-800 tabular-nums">
                        {item.sharePct}% من الظل ({item.annualWeightedLossPct}% سنوياً)
                      </span>
                    </div>

                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${Math.max(4, Math.min(100, item.sharePct))}%` }}
                        className="h-full bg-amber-500 rounded-full transition-all duration-300"
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-mono-num text-slate-500 tabular-nums">
                      <span>التغطية الآنية الآن: {item.instantShadedPct}%</span>
                      <span>أقصى ظل شتوي: {item.maxWinterShadowM} م</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {snapshot.annualWeightedShadingLossPct >= 5 && mountingType === 'rooftop' && onSwitchToElevated && (
            <button
              type="button"
              onClick={onSwitchToElevated}
              className="w-full py-2 px-3 text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors cursor-pointer"
            >
              ترقية التركيب إلى «هيكل مظلة 2.1م» لتجاوز ظل الخزانات والتصوينة
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default SeasonalShadingAnalytics;
