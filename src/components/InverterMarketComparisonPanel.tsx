import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  CheckCircle2,
  Cpu,
  Gauge,
  ShieldCheck,
  ThermometerSun,
  Zap,
} from 'lucide-react';
import {
  InverterBrandSpec,
  JORDAN_INVERTERS_CATALOG,
} from '../data/jordanEquipmentCatalog';
import type { SystemArchitecture } from '../utils/calculatorEngine';

interface InverterMarketComparisonPanelProps {
  inverterCapacityKw: number;
  isThreePhaseSystem: boolean;
  systemArchitecture?: SystemArchitecture;
  selectedInverterId?: string;
  onSelectInverter?: (inverter: InverterBrandSpec) => void;
  annualYieldKwhBaseline?: number;
  systemSizeKwp?: number;
  compact?: boolean;
}

type ArchFilter = 'all' | SystemArchitecture;

const fmtNum = (val: number, decimals = 0) =>
  new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(val);

export const InverterMarketComparisonPanel: React.FC<InverterMarketComparisonPanelProps> = ({
  inverterCapacityKw,
  isThreePhaseSystem,
  systemArchitecture,
  selectedInverterId,
  onSelectInverter,
  annualYieldKwhBaseline,
  systemSizeKwp,
  compact = false,
}) => {
  const [archFilter, setArchFilter] = useState<ArchFilter>('all');
  const [spotlightIds, setSpotlightIds] = useState<string[]>([
    'huawei_fusionsolar',
    'sungrow_sg_sh',
    'goodwe_solis',
  ]);
  const [showFullDetails, setShowFullDetails] = useState<boolean>(!compact);

  const filteredInverters = useMemo(() => {
    if (archFilter === 'all') return JORDAN_INVERTERS_CATALOG;
    return JORDAN_INVERTERS_CATALOG.filter((inv) =>
      inv.supportedArchitectures.includes(archFilter)
    );
  }, [archFilter]);

  const chartData = useMemo(() => {
    return filteredInverters.map((inv) => {
      const estCostJod = Math.round(inverterCapacityKw * inv.estimatedPricePerKwJod);
      return {
        id: inv.id,
        name: inv.brand.replace(' Solar Technology', '').replace(' FusionSolar', ''),
        maxEff: inv.maxEfficiencyPct,
        euroEff: inv.euroEfficiencyPct,
        costJod: estCostJod,
        qualityPct: Number((inv.qualityScore * 10).toFixed(0)),
      };
    });
  }, [filteredInverters, inverterCapacityKw]);

  const spotlightInverters = useMemo(() => {
    return spotlightIds
      .map((id) => JORDAN_INVERTERS_CATALOG.find((inv) => inv.id === id))
      .filter((x): x is InverterBrandSpec => Boolean(x));
  }, [spotlightIds]);

  const toggleSpotlightBrand = (id: string) => {
    setSpotlightIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 2 ? prev.filter((x) => x !== id) : prev;
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const baselineEuroEff = 97.8;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
      {/* Header + Filter Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
        <div className="flex items-start gap-2.5">
          <Gauge className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
              مقارنة خصائص وكفاءة أشهر العاكسات (Inverters) في السوق الأردني
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              تقييم هندسي لـ Huawei و Sungrow و GoodWe و SMA و Deye و Growatt/Solis على مقاس نظامك الحالي{' '}
              <strong className="font-mono-num text-slate-800">
                ({inverterCapacityKw} kW · {isThreePhaseSystem ? '3 فاز' : '1 فاز'}
                {systemSizeKwp ? ` · ${systemSizeKwp} kWp` : ''})
              </strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex bg-slate-100 rounded-xl p-1 text-[11px] font-bold">
            {(
              [
                { id: 'all', label: 'الكل (6)' },
                { id: 'on_grid', label: 'On-Grid' },
                { id: 'hybrid', label: 'هجين Hybrid' },
                { id: 'off_grid', label: 'مستقل Off-Grid' },
              ] as Array<{ id: ArchFilter; label: string }>
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setArchFilter(f.id)}
                className={`px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  archFilter === f.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Head-to-Head Spotlight Cards (Defaults to Huawei vs Sungrow vs GoodWe) */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-slate-800">
            مقارنة وجهاً لوجه لأشهر 3 عاكسات (اضغط على الماركة لتبديل الاختيارات):
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {JORDAN_INVERTERS_CATALOG.map((inv) => {
              const selectedForSpotlight = spotlightIds.includes(inv.id);
              const shortLabel = inv.brand
                .replace(' Solar Technology', '')
                .replace(' FusionSolar', '')
                .replace(' Hybrid', '');
              return (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => toggleSpotlightBrand(inv.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                    selectedForSpotlight
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  {shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {spotlightInverters.map((inv) => {
            const isActiveCalc = selectedInverterId === inv.id;
            const compatibleWithSystem =
              !systemArchitecture || inv.supportedArchitectures.includes(systemArchitecture);
            const estCostJod = Math.round(inverterCapacityKw * inv.estimatedPricePerKwJod);
            const mpptRangeForPhase = isThreePhaseSystem
              ? `${inv.mpptMinV_3P}–${inv.mpptMaxV_3P}V`
              : `${inv.mpptMinV_1P}–${inv.mpptMaxV_1P}V`;
            const vMaxForPhase = isThreePhaseSystem
              ? inv.maxDcInputVoltageV
              : inv.maxDcInputVoltage1P_V;
            const annualDeltaKwh =
              annualYieldKwhBaseline !== undefined
                ? Math.round(
                    annualYieldKwhBaseline *
                      ((inv.euroEfficiencyPct - baselineEuroEff) / 100)
                  )
                : null;

            return (
              <div
                key={inv.id}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                  isActiveCalc
                    ? 'bg-amber-50/70 border-amber-400'
                    : 'bg-slate-50/60 border-slate-200'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-extrabold text-slate-900">{inv.brand}</div>
                      <div className="text-[11px] text-slate-500 font-mono-num">
                        {inv.modelSeries}
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded whitespace-nowrap ${
                        inv.tier === 'flagship'
                          ? 'bg-slate-900 text-white'
                          : inv.tier === 'best_value'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {inv.tier === 'flagship'
                        ? 'فئة قيادية'
                        : inv.tier === 'best_value'
                          ? 'أفضل قيمة'
                          : 'اقتصادي'}
                    </span>
                  </div>

                  {/* Key Efficiency & Voltage Metrics Grid */}
                  <div className="grid grid-cols-3 gap-1.5 bg-white border border-slate-200/80 rounded-lg p-2 text-center">
                    <div>
                      <div className="text-[10px] text-slate-500">أقصى كفاءة</div>
                      <div className="font-mono-num text-xs font-extrabold text-emerald-700 tabular-nums">
                        {inv.maxEfficiencyPct}%
                      </div>
                    </div>
                    <div className="border-x border-slate-100">
                      <div className="text-[10px] text-slate-500">الأوروبية Euro</div>
                      <div className="font-mono-num text-xs font-extrabold text-slate-900 tabular-nums">
                        {inv.euroEfficiencyPct}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500">سقف DC</div>
                      <div className="font-mono-num text-xs font-extrabold text-amber-800 tabular-nums">
                        {vMaxForPhase}V
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1 text-[11px] text-slate-700">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">نطاق MPPT ({isThreePhaseSystem ? '3P' : '1P'}):</span>
                      <span className="font-mono-num font-bold text-slate-900">
                        {mpptRangeForPhase}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">تيار المدخل MPPT:</span>
                      <span className="font-mono-num font-semibold text-slate-800 truncate max-w-[175px]" title={inv.maxMpptCurrentA}>
                        {inv.maxMpptCurrentA.split(' ')[0]}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">الحماية والتبريد:</span>
                      <span className="font-mono-num font-semibold text-slate-800">
                        {inv.ipRating} · {inv.noiseLevelDb.split(' ')[0]}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">الضمان القياسي:</span>
                      <span className="font-mono-num font-bold text-slate-900">
                        {inv.warrantyYears} سنوات
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">التكلفة التقديرية ({inverterCapacityKw} kW):</span>
                      <span className="font-mono-num font-extrabold text-slate-900 tabular-nums">
                        ~{fmtNum(estCostJod)} د.أ
                      </span>
                    </div>
                    {annualDeltaKwh !== null && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">أثر الكفاءة سنوياً:</span>
                        <span
                          className={`font-mono-num font-bold tabular-nums ${
                            annualDeltaKwh >= 0 ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {annualDeltaKwh >= 0 ? `+${annualDeltaKwh}` : annualDeltaKwh} kWh/سنة
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="text-[11px] bg-white border border-slate-200/80 rounded-lg p-2.5 space-y-1">
                    <div className="text-emerald-800 leading-snug">
                      <strong>الميزة:</strong> {inv.highlightsAr}
                    </div>
                    <div className="text-amber-900 leading-snug">
                      <strong>ملاحظة:</strong> {inv.tradeoffAr}
                    </div>
                  </div>
                </div>

                {onSelectInverter && (
                  <button
                    type="button"
                    disabled={!compatibleWithSystem}
                    onClick={() => onSelectInverter(inv)}
                    className={`w-full py-2 px-3 rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
                      !compatibleWithSystem
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        : isActiveCalc
                          ? 'bg-slate-900 text-white'
                          : 'bg-white border border-slate-300 text-slate-800 hover:border-slate-900'
                    }`}
                  >
                    {!compatibleWithSystem
                      ? 'غير متوافق مع نمط النظام المختار'
                      : isActiveCalc
                        ? 'مُطبّق حالياً على حساب السلاسل ✓'
                        : 'اختبار واعتماد في الحاسبة'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Recharts Comparative Efficiency Chart + Quick Engineering Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-6 bg-slate-50/70 border border-slate-200 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-extrabold text-slate-900">
                مقارنة الكفاءة القصوى والأوروبية الموزونة (Max vs Euro Efficiency %)
              </div>
              <div className="text-[11px] text-slate-500">
                الكفاءة الأوروبية (Euro) تعكس الأداء الفعلي تحت الإشعاع المتغير والغيم طوال العام
              </div>
            </div>
          </div>

          <div dir="ltr" className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 8, left: -14, bottom: 2 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#334155' }} />
                <YAxis
                  domain={[95.5, 99.5]}
                  unit="%"
                  tick={{ fontSize: 10, fill: '#475569' }}
                />
                <Tooltip
                  formatter={(val, name) => [
                    `${val ?? 0}%`,
                    name === 'maxEff' ? 'أقصى كفاءة (Max)' : 'الكفاءة الأوروبية (Euro)',
                  ]}
                />
                <Legend
                  formatter={(val) =>
                    val === 'maxEff' ? 'أقصى كفاءة (Max %)' : 'الكفاءة الأوروبية (Euro %)'
                  }
                  wrapperStyle={{ fontSize: 11 }}
                />
                <Bar
                  dataKey="maxEff"
                  fill="#0f172a"
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="euroEff"
                  fill="#d97706"
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 bg-slate-50/70 border border-slate-200 rounded-xl p-4 space-y-2">
          <div>
            <div className="text-xs font-extrabold text-slate-900">
              مقارنة التكلفة الاستثمارية للعاكس عند قدرة {inverterCapacityKw} kW (د.أ)
            </div>
            <div className="text-[11px] text-slate-500">
              تقدير سوق الأردن الشامل (تتأثر التكلفة بحجم النظام وسعة التخزين المدمجة)
            </div>
          </div>

          <div dir="ltr" className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 8, left: -4, bottom: 2 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#334155' }} />
                <YAxis tick={{ fontSize: 10, fill: '#475569' }} />
                <Tooltip
                  formatter={(val) => [`${fmtNum(Number(val ?? 0))} د.أ`, 'التكلفة التقديرية']}
                />
                <Bar
                  dataKey="costJod"
                  name="التكلفة التقديرية (د.أ)"
                  fill="#059669"
                  radius={[4, 4, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Expandable Full Engineering Comparison Matrix */}
      <div className="border border-slate-200 rounded-xl overflow-hidden">
        <div className="bg-slate-900 text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-extrabold">
            <Cpu className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
            <span>الجدول الهندسي الشامل لمقارنة العاكسات ({filteredInverters.length} علامات معتمدة بالأردن)</span>
          </div>
          <button
            type="button"
            onClick={() => setShowFullDetails((v) => !v)}
            className="text-[11px] font-bold text-amber-300 hover:text-white underline cursor-pointer"
          >
            {showFullDetails ? 'طي التفاصيل الموسعة' : 'عرض كافة المواصفات الهندسية'}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse text-[11px] min-w-[920px]">
            <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-3 font-bold">العلامة والموديل</th>
                <th className="py-2.5 px-3 font-bold">الكفاءة (Max / Euro / MPPT)</th>
                <th className="py-2.5 px-3 font-bold">جهد DC ونافذة MPPT وتيار المدخل</th>
                <th className="py-2.5 px-3 font-bold">الحماية والتبريد والضجيج</th>
                <th className="py-2.5 px-3 font-bold">التخزين والشبكة</th>
                <th className="py-2.5 px-3 font-bold">الضمان والسعر والوكيل</th>
                {onSelectInverter && <th className="py-2.5 px-3 font-bold text-center">إجراء</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredInverters.map((inv) => {
                const isSelected = selectedInverterId === inv.id;
                const compatible =
                  !systemArchitecture || inv.supportedArchitectures.includes(systemArchitecture);
                const estCost = Math.round(inverterCapacityKw * inv.estimatedPricePerKwJod);

                return (
                  <tr
                    key={inv.id}
                    className={`align-top transition-colors ${
                      isSelected ? 'bg-amber-50/85' : 'hover:bg-slate-50/70'
                    } ${!compatible ? 'opacity-55' : ''}`}
                  >
                    <td className="py-3 px-3 space-y-0.5">
                      <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
                        <span>{inv.brand}</span>
                        {inv.tier === 'flagship' && (
                          <Award className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                        )}
                      </div>
                      <div className="font-mono-num text-[10px] text-slate-600">{inv.modelSeries}</div>
                      <div className="text-[10px] text-slate-500">{inv.originAr}</div>
                      <div className="text-[10px] font-semibold text-slate-700 pt-0.5">
                        {inv.phaseSupportAr}
                      </div>
                    </td>

                    <td className="py-3 px-3 font-mono-num space-y-0.5 whitespace-nowrap">
                      <div className="font-extrabold text-emerald-700">
                        Max: {inv.maxEfficiencyPct}%
                      </div>
                      <div className="font-bold text-slate-900">Euro: {inv.euroEfficiencyPct}%</div>
                      <div className="text-[10px] text-slate-600">MPPT: {inv.mpptEfficiencyPct}%</div>
                      <div className="text-[10px] text-amber-800">
                        DC Overload: {inv.dcOverloadRatioPct}%
                      </div>
                    </td>

                    <td className="py-3 px-3 space-y-0.5 max-w-[230px]">
                      <div className="font-mono-num font-bold text-slate-900">
                        Max DC:{' '}
                        {isThreePhaseSystem
                          ? `${inv.maxDcInputVoltageV}V (3P)`
                          : `${inv.maxDcInputVoltage1P_V}V (1P)`}
                      </div>
                      <div className="font-mono-num text-[10px] text-slate-700">
                        MPPT:{' '}
                        {isThreePhaseSystem
                          ? `${inv.mpptMinV_3P}–${inv.mpptMaxV_3P}V`
                          : `${inv.mpptMinV_1P}–${inv.mpptMaxV_1P}V`}
                      </div>
                      <div className="text-[10px] text-slate-600">{inv.mpptTrackersCountAr}</div>
                      <div className="text-[10px] font-semibold text-slate-800">
                        {inv.maxMpptCurrentA}
                      </div>
                    </td>

                    <td className="py-3 px-3 space-y-0.5 max-w-[210px]">
                      <div className="font-mono-num font-bold text-slate-900 flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                        <span>{inv.ipRating} · {inv.noiseLevelDb}</span>
                      </div>
                      <div className="text-[10px] text-slate-700">{inv.afciAndSpdAr}</div>
                      <div className="text-[10px] text-slate-600">{inv.coolingTypeAr}</div>
                      {showFullDetails && (
                        <div className="text-[10px] text-amber-800 flex items-center gap-1 pt-0.5">
                          <ThermometerSun className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>{inv.operatingTempRangeC}</span>
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-3 space-y-0.5 max-w-[200px]">
                      <div className="font-mono-num font-bold text-slate-900">
                        {inv.supportedArchitectures.join(' / ')}
                      </div>
                      {inv.hybridTransferMs && (
                        <div className="font-mono-num text-[10px] text-emerald-700 font-bold">
                          UPS Transfer: &lt;{inv.hybridTransferMs} ms
                        </div>
                      )}
                      {inv.batteryVoltageModeAr && (
                        <div className="text-[10px] text-slate-700">{inv.batteryVoltageModeAr}</div>
                      )}
                      {showFullDetails && (
                        <div className="text-[10px] text-slate-500">{inv.jordanGridComplianceAr}</div>
                      )}
                    </td>

                    <td className="py-3 px-3 space-y-0.5">
                      <div className="font-mono-num font-extrabold text-slate-900">
                        ~{fmtNum(estCost)} د.أ ({inv.estimatedPricePerKwJod} د.أ/kW)
                      </div>
                      <div className="font-mono-num font-bold text-amber-800">
                        ضمان {inv.warrantyYears} سنوات
                      </div>
                      <div className="text-[10px] text-slate-700">{inv.jordanAgentsAr}</div>
                    </td>

                    {onSelectInverter && (
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <button
                          type="button"
                          disabled={!compatible}
                          onClick={() => onSelectInverter(inv)}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                            !compatible
                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                              : isSelected
                                ? 'bg-slate-900 text-white cursor-pointer'
                                : 'bg-amber-100 hover:bg-amber-200 text-slate-900 cursor-pointer'
                          }`}
                        >
                          {isSelected ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>معتمد</span>
                            </>
                          ) : (
                            <>
                              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>تطبيق</span>
                            </>
                          )}
                        </button>
                      </td>
                    )}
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
