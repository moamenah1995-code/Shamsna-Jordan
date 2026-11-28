import React from 'react';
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
import {
  Building2,
  Calculator,
  CheckCircle2,
  FileText,
  Home,
  Leaf,
  Maximize2,
  Send,
  Zap,
} from 'lucide-react';
import {
  InputMode,
  JORDAN_GOVERNORATES,
  MountingType,
  PanelWattage,
  SECTOR_OPTIONS,
  SectorType,
} from '../data/jordanSolarData';
import {
  CalculatorInput,
  FullSolarFeasibilityResult,
  formatJod,
  formatNumber,
} from '../utils/calculatorEngine';

interface SolarCalculatorProps {
  input: CalculatorInput;
  onChangeInput: (patch: Partial<CalculatorInput>) => void;
  result: FullSolarFeasibilityResult;
  onOpenLeadModal: () => void;
  onOpenReportModal: () => void;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number;
    dataKey?: string;
    payload?: {
      year?: number;
      yearLabel?: string;
      panelEfficiencyPct?: number;
      annualSavingsJod?: number;
      cumulativeSavingsJod?: number;
      cumulativeIdealSavingsJod?: number;
      systemCostBaselineJod?: number;
    };
  }>;
  label?: string;
}

const ChartTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  const cumulative = row?.cumulativeSavingsJod ?? 0;
  const cost = row?.systemCostBaselineJod ?? 0;
  const annual = row?.annualSavingsJod ?? 0;
  const efficiency = row?.panelEfficiencyPct ?? 100;
  const net = cumulative - cost;
  const yearLabel = row?.yearLabel ?? '';

  return (
    <div
      dir="rtl"
      className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm text-xs space-y-1.5 min-w-[215px]"
    >
      <div className="flex items-center justify-between gap-3 font-display font-bold text-slate-900 border-b border-slate-100 pb-1">
        <span>{yearLabel}</span>
        <span className="font-mono-num text-[11px] font-medium text-slate-500">
          كفاءة الألواح: {formatNumber(efficiency, 1)}%
        </span>
      </div>
      {(row?.year ?? 0) > 0 && (
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-600">التوفير السنوي الصافي:</span>
          <span className="font-mono-num font-semibold text-slate-800">
            {formatJod(annual)} د.أ
          </span>
        </div>
      )}
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-600">التوفير التراكمي:</span>
        <span className="font-mono-num font-bold text-emerald-700">
          {formatJod(cumulative)} د.أ
        </span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-600">تكلفة النظام:</span>
        <span className="font-mono-num font-semibold text-slate-700">
          {formatJod(cost)} د.أ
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

export const SolarCalculator: React.FC<SolarCalculatorProps> = ({
  input,
  onChangeInput,
  result,
  onOpenLeadModal,
  onOpenReportModal,
}) => {
  const isBillMode = input.inputMode === 'bill';
  const billPresets = [60, 110, 180, 350, 600];
  const kwhPresets = [450, 750, 1100, 1800, 3000];

  const handleModeSwitch = (mode: InputMode) => {
    if (mode === input.inputMode) return;
    if (mode === 'kwh') {
      onChangeInput({ inputMode: 'kwh', monthlyKwh: result.monthlyKwh });
    } else {
      onChangeInput({ inputMode: 'bill', monthlyBillJod: Math.round(result.monthlyBillJod) });
    }
  };

  return (
    <section id="calculator" className="py-12 sm:py-16 bg-slate-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-amber-700 mb-1.5 flex items-center gap-2">
              <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
              <span>حاسبة الجدوى الهندسية والمالية</span>
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
              صمّم منظومتك الشمسية حسب فاتورتك ومحافظتك
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500">
            تحديث فوري للحسابات · معامل أداء فعلي PR = {result.performanceRatio} · ألواح {input.panelWattage} واط
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Controls Column */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-6">
            {/* 1. Input Mode Toggle */}
            <div>
              <label className="block text-sm font-bold text-slate-900 mb-2">
                1. طريقة إدخال الاستهلاك الشهري
              </label>
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => handleModeSwitch('bill')}
                  className={`py-2.5 px-3 text-xs sm:text-sm font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    isBillMode
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  قيمة الفاتورة (د.أ)
                </button>
                <button
                  type="button"
                  onClick={() => handleModeSwitch('kwh')}
                  className={`py-2.5 px-3 text-xs sm:text-sm font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    !isBillMode
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  الاستهلاك (ك.و.س)
                </button>
              </div>
            </div>

            {/* 2. Bill or kWh Slider + Numeric Input */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="consumption-input"
                  className="text-sm font-bold text-slate-900"
                >
                  {isBillMode ? 'متوسط الفاتورة الشهرية (د.أ)' : 'متوسط الاستهلاك الشهري (kWh)'}
                </label>
                <span className="text-xs text-slate-500 tabular-nums">
                  {isBillMode
                    ? `≈ ${formatJod(result.monthlyKwh)} ك.و.س / شهر`
                    : `≈ ${formatNumber(result.monthlyBillJod, 1)} د.أ / شهر`}
                </span>
              </div>

              <div className="relative flex items-center">
                <input
                  id="consumption-input"
                  type="number"
                  min={isBillMode ? 10 : 100}
                  max={isBillMode ? 3000 : 20000}
                  step={isBillMode ? 5 : 25}
                  value={isBillMode ? input.monthlyBillJod : input.monthlyKwh}
                  onChange={(e) => {
                    const val = Number(e.target.value) || 0;
                    if (isBillMode) {
                      onChangeInput({ monthlyBillJod: Math.max(0, val) });
                    } else {
                      onChangeInput({ monthlyKwh: Math.max(0, val) });
                    }
                  }}
                  className="w-full px-4 py-3 text-lg font-mono-num font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white transition-colors"
                />
                <span className="absolute left-4 text-xs font-semibold text-slate-500 pointer-events-none">
                  {isBillMode ? 'دينار / شهر' : 'kWh / شهر'}
                </span>
              </div>

              <input
                type="range"
                aria-label={isBillMode ? 'شريط تحديد قيمة الفاتورة' : 'شريط تحديد الاستهلاك'}
                min={isBillMode ? 20 : 150}
                max={isBillMode ? 1000 : 5000}
                step={isBillMode ? 5 : 25}
                value={
                  isBillMode
                    ? Math.min(1000, Math.max(20, input.monthlyBillJod))
                    : Math.min(5000, Math.max(150, input.monthlyKwh))
                }
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (isBillMode) {
                    onChangeInput({ monthlyBillJod: val });
                  } else {
                    onChangeInput({ monthlyKwh: val });
                  }
                }}
                className="w-full mt-3 accent-amber-500 cursor-pointer"
              />

              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {(isBillMode ? billPresets : kwhPresets).map((preset) => {
                  const isActive = isBillMode
                    ? input.monthlyBillJod === preset
                    : input.monthlyKwh === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        isBillMode
                          ? onChangeInput({ monthlyBillJod: preset })
                          : onChangeInput({ monthlyKwh: preset })
                      }
                      className={`px-2.5 py-1 text-xs font-mono-num font-medium rounded-lg border transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                      }`}
                    >
                      {preset} {isBillMode ? 'د.أ' : 'kWh'}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Governorate Selector */}
            <div>
              <label
                htmlFor="governorate-select"
                className="block text-sm font-bold text-slate-900 mb-2"
              >
                2. المحافظة في الأردن
              </label>
              <select
                id="governorate-select"
                value={input.governorateId}
                onChange={(e) => onChangeInput({ governorateId: e.target.value })}
                className="w-full px-4 py-3 text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white cursor-pointer"
              >
                {JORDAN_GOVERNORATES.map((gov) => (
                  <option key={gov.id} value={gov.id}>
                    {gov.nameAr} — ذروة الإشعاع {gov.psh} ساعة/يوم ({gov.utilityId})
                  </option>
                ))}
              </select>
              <p className="text-xs text-slate-500 mt-1.5">
                شركة التوزيع: {result.utility.nameAr} ({result.utility.shortName}) · زاوية الميل المثلى{' '}
                <span className="font-mono-num font-semibold text-slate-700">
                  {result.governorate.optimalTiltDeg}°
                </span>{' '}
                جنوباً
              </p>
            </div>

            {/* 4. Sector Selector */}
            <div>
              <label className="block text-sm font-bold text-slate-900 mb-2">
                3. نوع الاشتراك الكهربائي
              </label>
              <div className="space-y-2">
                {SECTOR_OPTIONS.map((sec) => {
                  const selected = input.sector === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => onChangeInput({ sector: sec.id as SectorType })}
                      className={`w-full text-right px-4 py-3 rounded-xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                        selected
                          ? 'bg-amber-50/70 border-amber-400 text-slate-900'
                          : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-bold flex items-center gap-2">
                          {sec.id === 'commercial' ? (
                            <Building2 className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                          ) : (
                            <Home className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                          )}
                          <span>{sec.labelAr}</span>
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">{sec.tariffNoteAr}</div>
                      </div>
                      {selected && (
                        <CheckCircle2
                          className="w-4 h-4 text-amber-600 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5. Mounting & Panel Specs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 border-t border-slate-100">
              <div>
                <label className="block text-xs font-bold text-slate-900 mb-2">
                  4. نوع التركيب
                </label>
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
                  {(
                    [
                      { id: 'rooftop', label: 'على السطح' },
                      { id: 'elevated', label: 'هيكل مظلة' },
                    ] as Array<{ id: MountingType; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeInput({ mountingType: opt.id })}
                      className={`py-2 px-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                        input.mountingType === opt.id
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-900 mb-2">
                  قدرة اللوح المستخدم
                </label>
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
                  {([550, 560, 580] as PanelWattage[]).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => onChangeInput({ panelWattage: w })}
                      className={`py-2 px-1 text-xs font-mono-num font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                        input.panelWattage === w
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {w}W
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Results Dashboard Column */}
          <div className="lg:col-span-7 space-y-6">
            {/* Primary KPI Strip */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-slate-100">
                <div>
                  <span className="text-xs font-semibold text-slate-500">
                    نتائج التحليل الفوري لمحافظة {result.governorate.nameAr}
                  </span>
                  <h3 className="font-display text-lg font-extrabold text-slate-900">
                    ملخص المنظومة الشمسية المقترحة
                  </h3>
                </div>
                <div className="text-xs text-slate-600 tabular-nums">
                  {result.systemSizeKwp > 5 ? 'يتطلب عداد 3 فاز' : 'مناسب لعداد 1 فاز أو 3 فاز'}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-6 border-b border-slate-100">
                <div>
                  <div className="text-xs text-slate-500 mb-1">حجم النظام المقترح</div>
                  <div className="font-mono-num text-2xl sm:text-3xl font-extrabold text-slate-900">
                    {formatNumber(result.systemSizeKwp, 1)}
                    <span className="text-xs font-semibold text-slate-500 mr-1">kWp</span>
                  </div>
                </div>

                <div>
                  <div className="text-xs text-slate-500 mb-1">التكلفة التقديرية</div>
                  <div className="font-mono-num text-xl sm:text-2xl font-extrabold text-slate-900">
                    {formatJod(result.estimatedCostMinJod)}–{formatJod(result.estimatedCostMaxJod)}
                  </div>
                  <div className="text-xs text-slate-500">دينار أردني</div>
                </div>

                <div>
                  <div className="text-xs text-slate-500 mb-1">فترة الاسترداد</div>
                  <div className="font-mono-num text-2xl sm:text-3xl font-extrabold text-amber-600">
                    {result.paybackWholeYears}
                    <span className="text-xs font-semibold text-slate-600 mx-1">سنة</span>
                    {result.paybackRemainingMonths > 0 && (
                      <>
                        {result.paybackRemainingMonths}
                        <span className="text-xs font-semibold text-slate-600 mr-1">شهر</span>
                      </>
                    )}
                  </div>
                </div>

                <div>
                  <div className="text-xs text-slate-500 mb-1">التوفير السنوي</div>
                  <div className="font-mono-num text-2xl sm:text-3xl font-extrabold text-emerald-700">
                    {formatJod(result.annualSavingsJod)}
                    <span className="text-xs font-semibold text-emerald-700 mr-1">د.أ</span>
                  </div>
                </div>
              </div>

              {/* Engineering Specifications Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5">
                <div className="flex items-start gap-2.5">
                  <Zap className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="font-mono-num text-sm font-bold text-slate-900">
                      {result.panelCount} لوح ({result.panelWattage}W)
                    </div>
                    <div className="text-xs text-slate-500">عدد الألواح</div>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Maximize2 className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="font-mono-num text-sm font-bold text-slate-900">
                      {result.requiredAreaM2} م²
                    </div>
                    <div className="text-xs text-slate-500">مساحة السطح المطلوبة</div>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Calculator className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="font-mono-num text-sm font-bold text-slate-900">
                      {formatNumber(result.postSolarMonthlyBillJod, 1)} د.أ
                    </div>
                    <div className="text-xs text-slate-500">الفاتورة المتبقية تقريباً</div>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Leaf className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="font-mono-num text-sm font-bold text-slate-900">
                      {formatNumber(result.co2SavedTonsPerYear, 1)} طن/سنة
                    </div>
                    <div className="text-xs text-slate-500">خفض انبعاثات CO₂</div>
                  </div>
                </div>
              </div>
            </div>

            {/* 25-Year Cumulative Savings vs. System Cost Line Chart */}
            {(() => {
              const breakEvenPoint =
                result.cashFlow25Years.find((p) => p.year === result.breakEvenYear) ??
                result.cashFlow25Years[result.cashFlow25Years.length - 1];

              return (
                <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-4">
                    <div>
                      <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
                        التوفير التراكمي مقابل تكلفة النظام خلال 25 عاماً
                      </h3>
                      <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-2">
                        <span>
                          نقطة التعادل:{' '}
                          <strong className="font-mono-num text-amber-700">
                            السنة {result.breakEvenYear}
                          </strong>
                        </span>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span>
                          تكلفة الاستثمار:{' '}
                          <strong className="font-mono-num text-slate-700">
                            {formatJod(result.estimatedCostAvgJod)} د.أ
                          </strong>
                        </span>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span>
                          صافي الربح في السنة 25:{' '}
                          <strong className="font-mono-num text-emerald-700">
                            +{formatJod(result.twentyFiveYearNetProfitJod)} د.أ
                          </strong>
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                        محسوب وفق تدهور كفاءة الألواح 0.5% سنوياً (كفاءة {formatNumber(result.year25EfficiencyPct, 1)}% في السنة 25) وصيانة العاكس في السنة 12
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3.5 text-xs text-slate-600 shrink-0">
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
                        <span>تكلفة النظام</span>
                      </span>
                    </div>
                  </div>

                  <div dir="ltr" className="w-full h-64 sm:h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={result.cashFlow25Years}
                        margin={{ top: 22, right: 16, left: 6, bottom: 8 }}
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
                        <ReferenceLine
                          x={result.breakEvenYear}
                          stroke="#d97706"
                          strokeWidth={1.5}
                          strokeDasharray="4 4"
                          label={{
                            value: `التعادل: سنة ${result.breakEvenYear}`,
                            position: 'top',
                            fill: '#b45309',
                            fontSize: 11,
                            fontWeight: 700,
                          }}
                        />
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
                </div>
              );
            })()}

            {/* Dual Monetization Conversion Action Bar */}
            <div className="bg-slate-900 text-white rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs text-amber-300 font-semibold mb-1">
                  الخطوة التالية لتنفيذ مشروعك في {result.governorate.nameAr}
                </div>
                <h3 className="font-display text-base sm:text-lg font-bold">
                  قارن عروض شركات التركيب المعتمدة أو احصل على الدراسة الكاملة
                </h3>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={onOpenLeadModal}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>اطلب 3 عروض أسعار مجانية</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenReportModal}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                  <span>تحميل التقرير الهندسي والمالي المفصل (PDF)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
