import React, { useEffect } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  Building2,
  Calculator,
  CheckCircle2,
  FileText,
  Home,
  Info,
  Leaf,
  LineChart as LineChartIcon,
  MapPin,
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
  BillingScheme,
  CalculatorInput,
  FullSolarFeasibilityResult,
  Governorate,
  SystemArchitecture,
  computeBatteryUsableKwh,
  computeHybridSelfSufficiencyPct,
  formatJod,
  formatNumber,
  suggestBatteryCapacity,
} from '../utils/calculatorEngine';
import { RoofSolarMapAnalyzer } from './RoofSolarMapAnalyzer';
import { FinancialProjectionsChart } from './FinancialProjectionsChart';
import { ElectricityCostComparisonChart } from './ElectricityCostComparisonChart';
import { SolarPdfReport } from './SolarPdfReport';

export type CalculatorResultTab = 'summary' | 'financial' | 'roof_map';

interface SolarCalculatorProps {
  input: CalculatorInput;
  onChangeInput: (patch: Partial<CalculatorInput>) => void;
  result: FullSolarFeasibilityResult;
  activeTab: CalculatorResultTab;
  onTabChange: (tab: CalculatorResultTab) => void;
  onOpenLeadModal: () => void;
  onOpenReportModal: () => void;
  initialGovernorate?: Governorate;
  isReportUnlocked?: boolean;
  reportClientName?: string;
}

export const SolarCalculator: React.FC<SolarCalculatorProps> = ({
  input,
  onChangeInput,
  result,
  activeTab,
  onTabChange,
  onOpenLeadModal,
  onOpenReportModal,
  initialGovernorate,
  isReportUnlocked = false,
  reportClientName,
}) => {
  useEffect(() => {
    if (initialGovernorate && input.governorateId !== initialGovernorate) {
      onChangeInput({ governorateId: initialGovernorate });
    }
  }, [initialGovernorate]); // eslint-disable-line react-hooks/exhaustive-deps
  const isBillMode = input.inputMode === 'bill';
  const billPresets = [60, 110, 180, 350, 600];
  const kwhPresets = [450, 750, 1100, 1800, 3000];
  const coveragePresets = [70, 85, 100];
  const recommendedBatteryKwh = suggestBatteryCapacity(result.monthlyKwh);
  const batteryPresets: Array<{ kwh: number; tierAr: string; noteAr: string }> = [
    { kwh: 5, tierAr: 'اقتصادي', noteAr: 'أحمال أساسية' },
    { kwh: 10, tierAr: 'قياسي', noteAr: 'استهلاك ليلي كامل' },
    { kwh: 15, tierAr: 'متكامل', noteAr: 'منازل كبيرة وتكييف' },
  ];

  const handleModeSwitch = (mode: InputMode) => {
    if (mode === input.inputMode) return;
    if (mode === 'kwh') {
      onChangeInput({ inputMode: 'kwh', monthlyKwh: result.monthlyKwh });
    } else {
      onChangeInput({ inputMode: 'bill', monthlyBillJod: Math.round(result.monthlyBillJod) });
    }
  };

  const handleBillingSchemeChange = (scheme: BillingScheme) => {
    onChangeInput({ billingScheme: scheme });
  };

  const handleBatterySelect = (kwh: number) => {
    const usable = computeBatteryUsableKwh(kwh);
    const boostedSelf = computeHybridSelfSufficiencyPct(
      result.monthlyKwh,
      usable,
      input.sector
    );
    onChangeInput({
      batteryKwh: kwh,
      selfConsumptionRatioPct: boostedSelf,
    });
  };

  const handleArchitectureChange = (arch: SystemArchitecture) => {
    if (arch === result.systemArchitecture) return;
    if (arch === 'hybrid') {
      const targetBattery = input.batteryKwh ?? recommendedBatteryKwh;
      const usable = computeBatteryUsableKwh(targetBattery);
      const boostedSelf = computeHybridSelfSufficiencyPct(
        result.monthlyKwh,
        usable,
        input.sector
      );
      onChangeInput({
        systemArchitecture: 'hybrid',
        batteryKwh: targetBattery,
        selfConsumptionRatioPct: boostedSelf,
      });
    } else {
      onChangeInput({
        systemArchitecture: 'on_grid',
        selfConsumptionRatioPct: input.sector === 'commercial' ? 55 : 38,
      });
    }
  };

  const handleSectorChange = (sectorId: SectorType) => {
    const patch: Partial<CalculatorInput> = { sector: sectorId };
    if (result.systemArchitecture === 'on_grid') {
      patch.selfConsumptionRatioPct = sectorId === 'commercial' ? 55 : 38;
    }
    onChangeInput(patch);
  };

  const renderConversionBar = () => (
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
          <span>التقرير الهندسي والمالي (PDF)</span>
        </button>
      </div>
    </div>
  );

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
              صمّم منظومتك الشمسية حسب فاتورتك ونظام المحاسبة
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 tabular-nums">
            PR الفعلي = {result.performanceRatio} · ألواح {input.panelWattage}W ·{' '}
            {result.billingScheme === 'net_billing' ? 'صافي الفوترة' : 'صافي القياس'}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Controls Column */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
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

              <div className="mt-2 flex flex-wrap gap-1.5">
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
                      onClick={() => handleSectorChange(sec.id as SectorType)}
                      className={`w-full text-right px-4 py-2.5 rounded-xl border transition-all cursor-pointer flex items-start justify-between gap-3 ${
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

            {/* 5. EMRC Net Billing vs Net Metering + Daytime Self-Consumption + Target Coverage */}
            <div className="pt-3 border-t border-slate-100 space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-bold text-slate-900">
                    4. آلية المحاسبة (EMRC الأردن)
                  </label>
                  <span className="text-[11px] font-mono-num text-slate-500">
                    {result.billingScheme === 'net_billing'
                      ? `تصدير: ${Math.round(result.exportTariffJodPerKwh * 1000)} فلس/kWh`
                      : 'مقاصة 1:1'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
                  <button
                    type="button"
                    onClick={() => handleBillingSchemeChange('net_billing')}
                    className={`py-2 px-2.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                      result.billingScheme === 'net_billing'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    صافي الفوترة (الفعلي)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleBillingSchemeChange('net_metering')}
                    className={`py-2 px-2.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                      result.billingScheme === 'net_metering'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    صافي القياس (القديم)
                  </button>
                </div>

                {result.billingScheme === 'net_billing' && (
                  <div className="mt-3 bg-slate-50 border border-slate-200 rounded-xl p-3">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <label htmlFor="self-consumption-slider" className="font-bold text-slate-800">
                        نسبة الاستهلاك النهاري المباشر
                      </label>
                      <span className="font-mono-num font-bold text-emerald-700">
                        {result.selfConsumptionRatioPct}%
                      </span>
                    </div>
                    <input
                      id="self-consumption-slider"
                      type="range"
                      min={20}
                      max={85}
                      step={1}
                      value={result.selfConsumptionRatioPct}
                      onChange={(e) =>
                        onChangeInput({ selfConsumptionRatioPct: Number(e.target.value) })
                      }
                      className="w-full accent-emerald-600 cursor-pointer"
                    />
                    <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                      في صافي الفوترة، الاستهلاك أثناء النهار يوفّر كامل سعر الشريحة، بينما الفائض المُصدّر للشبكة يُباع بسعر{' '}
                      <strong className="font-mono-num text-slate-700">
                        {Math.round(result.exportTariffJodPerKwh * 1000)} فلس
                      </strong>
                      /وحدة.
                    </p>
                  </div>
                )}
              </div>

              {/* Coverage Target Slider */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="coverage-target-slider" className="text-xs sm:text-sm font-bold text-slate-900">
                    نسبة التغطية المستهدفة من الاستهلاك
                  </label>
                  <span className="font-mono-num text-xs font-bold text-amber-700">
                    {result.coverageTargetPct}%
                  </span>
                </div>
                <input
                  id="coverage-target-slider"
                  type="range"
                  min={40}
                  max={100}
                  step={5}
                  value={result.coverageTargetPct}
                  onChange={(e) => onChangeInput({ coverageTargetPct: Number(e.target.value) })}
                  className="w-full accent-amber-500 cursor-pointer"
                />
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <div className="flex gap-1.5">
                    {coveragePresets.map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => onChangeInput({ coverageTargetPct: pct })}
                        className={`px-2 py-0.5 text-[11px] font-mono-num font-semibold rounded-md border cursor-pointer ${
                          result.coverageTargetPct === pct
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {pct === 100 ? '100% تصفير' : `${pct}%`}
                      </button>
                    ))}
                  </div>
                  <span className="text-[11px] text-slate-500">
                    {result.coverageTargetPct < 100
                      ? 'تحجيم اقتصادي لتخفيض التكلفة'
                      : 'تغطية كاملة'}
                  </span>
                </div>
              </div>
            </div>

            {/* 6. System Type: On-Grid vs Hybrid + LiFePO4 Batteries */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <label className="block text-sm font-bold text-slate-900">
                5. نوع النظام (متصل بالشبكة أو هجين)
              </label>
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => handleArchitectureChange('on_grid')}
                  className={`py-2 px-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    result.systemArchitecture === 'on_grid'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  متصل بالشبكة (On-Grid)
                </button>
                <button
                  type="button"
                  onClick={() => handleArchitectureChange('hybrid')}
                  className={`py-2 px-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    result.systemArchitecture === 'hybrid'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  هجين + بطاريات ليثيوم
                </button>
              </div>

              {result.systemArchitecture === 'hybrid' && (
                <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-900 flex items-center gap-1.5">
                      <BatteryCharging className="w-4 h-4 text-amber-700" aria-hidden="true" />
                      <span>سعة بطاريات الليثيوم (LiFePO4)</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleBatterySelect(recommendedBatteryKwh)}
                      className="text-[11px] font-semibold text-amber-800 hover:text-slate-900 underline cursor-pointer"
                    >
                      اقتراح تلقائي ({recommendedBatteryKwh} kWh)
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5">
                    {batteryPresets.map((opt) => {
                      const isActive = result.batteryKwh === opt.kwh;
                      const isRecommended = recommendedBatteryKwh === opt.kwh;
                      return (
                        <button
                          key={opt.kwh}
                          type="button"
                          onClick={() => handleBatterySelect(opt.kwh)}
                          className={`py-2 px-1.5 rounded-lg border text-center cursor-pointer transition-colors ${
                            isActive
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-800 border-amber-200 hover:border-amber-400'
                          }`}
                        >
                          <div className="font-mono-num text-xs font-extrabold">
                            {opt.kwh} kWh
                          </div>
                          <div className={`text-[10px] mt-0.5 ${isActive ? 'text-amber-300' : 'text-slate-500'}`}>
                            {opt.tierAr}{isRecommended ? ' ★' : ''}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-700 pt-1 border-t border-amber-200/70">
                    <span>
                      صافي مستفاد (DoD 90% × 95%):{' '}
                      <strong className="font-mono-num text-slate-900">
                        {result.batteryUsableKwh} kWh
                      </strong>
                    </span>
                    <span className="font-mono-num font-bold text-amber-900">
                      بطارية {formatJod(result.batteryCostJod)} + إنفيرتر {formatJod(result.hybridInverterExtraCostJod)} د.أ
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* 7. Mounting & Panel Specs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
              <div>
                <label className="block text-xs font-bold text-slate-900 mb-2">
                  6. نوع التركيب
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

          {/* Results Dashboard Column (Progressive Disclosure Tabs) */}
          <div id="site-analyzer" className="lg:col-span-7 space-y-5 scroll-mt-20">
            {/* Progressive Disclosure Tab Bar */}
            <div
              role="tablist"
              aria-label="أقسام نتائج التحليل الشمسي"
              className="bg-white border border-slate-200 rounded-2xl p-1.5 grid grid-cols-3 gap-1.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'summary'}
                onClick={() => onTabChange('summary')}
                className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  activeTab === 'summary'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Calculator className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">ملخص النظام والتوفير</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'financial'}
                onClick={() => onTabChange('financial')}
                className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  activeTab === 'financial'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <LineChartIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">التحليل المالي و25 عاماً</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'roof_map'}
                onClick={() => onTabChange('roof_map')}
                className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  activeTab === 'roof_map'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <MapPin className="w-4 h-4 shrink-0 text-amber-500" aria-hidden="true" />
                <span className="truncate">خريطة السطح والظلال</span>
              </button>
            </div>

            {/* TAB 1: System Summary & Grid/Net Billing Insights */}
            {activeTab === 'summary' && (
              <div className="space-y-5">
                <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-slate-100">
                    <div>
                      <span className="text-xs font-semibold text-slate-500">
                        نتائج التحليل الفوري لمحافظة {result.governorate.nameAr} · تغطية {result.coverageTargetPct}%
                      </span>
                      <h3 className="font-display text-lg font-extrabold text-slate-900">
                        {result.systemArchitecture === 'hybrid'
                          ? `منظومة هجينة + بطارية ${result.batteryKwh} kWh`
                          : 'منظومة متصلة بالشبكة (On-Grid)'}
                      </h3>
                    </div>
                    <div className="text-xs font-semibold text-slate-600 tabular-nums">
                      {result.billingScheme === 'net_billing'
                        ? `صافي الفوترة (${result.selfConsumptionRatioPct}% نهاري)`
                        : 'صافي القياس (1:1)'}
                    </div>
                  </div>

                  {/* Primary KPI Strip */}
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

                {/* Smart Grid Limits Alert (1-Phase vs 3-Phase) */}
                <div
                  className={`rounded-2xl border p-4 sm:p-5 flex items-start gap-3 ${
                    result.gridLimitStatus === 'three_phase_required'
                      ? 'bg-amber-50 border-amber-300 text-amber-950'
                      : result.gridLimitStatus === 'single_phase_borderline'
                        ? 'bg-amber-50/50 border-amber-200 text-slate-900'
                        : 'bg-emerald-50/60 border-emerald-200 text-slate-900'
                  }`}
                >
                  {result.gridLimitStatus === 'single_phase_ok' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                  )}
                  <div className="text-xs sm:text-sm space-y-1 leading-relaxed">
                    <div className="font-display font-bold">
                      {result.gridLimitStatus === 'three_phase_required'
                        ? `تنبيه حدود الشبكة (${result.utility.shortName}): يتطلب النظام عداد 3 فاز`
                        : result.gridLimitStatus === 'single_phase_borderline'
                          ? `تنبيه فني (3.6 – 5 kWp): الحد الأعلى لعداد 1 فاز لدى ${result.utility.shortName}`
                          : `متوافق مع عداد 1 فاز القياسي لدى ${result.utility.shortName} (≤ 3.6 kWp)`}
                    </div>
                    <p className="text-xs text-slate-700">
                      {result.gridLimitStatus === 'three_phase_required'
                        ? `بموجب تعليمات شركات التوزيع في الأردن، السعات التي تتجاوز 5 kWp تستلزم تحويل الاشتراك إلى 3 فاز (بتكلفة تقديرية ~${formatJod(result.threePhaseUpgradeCostJod)} د.أ مضافة ضمن التكلفة الإجمالية) وموافقة فنية على قدرة المحول.`
                        : result.gridLimitStatus === 'single_phase_borderline'
                          ? 'تسمح شركات التوزيع غالباً بربط أنظمة حتى 3.6–5 kWp على عداد 1 فاز حسب استيعاب المحول، وقد تطلب بعض المناطق تخفيض قدرة الإنفرتر أو الترقية إلى 3 فاز.'
                          : 'هذا الحجم (≤ 3.6 kWp) يُربط مباشرة على عداد 1 فاز دون الحاجة لتحويل العداد إلى 3 فاز، مما يختصر الرسوم ومدة الموافقة.'}
                    </p>
                  </div>
                </div>

                {/* Net Billing & Energy Flow Card */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                      <Info className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                      <span>
                        {result.billingScheme === 'net_billing'
                          ? 'تفصيل حساب صافي الفوترة السنوي (EMRC)'
                          : 'تفصيل حساب صافي القياس السنوي (1:1)'}
                      </span>
                    </h4>
                    <span className="text-xs font-mono-num text-slate-500">
                      إنتاج سنوي: {formatJod(result.annualGenerationKwh)} kWh
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                      <div className="text-slate-500 mb-1">استهلاك نهاري مباشر</div>
                      <div className="font-mono-num text-base font-extrabold text-emerald-700">
                        {formatJod(result.selfConsumedKwhPerYear)} kWh
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        يوفّر أعلى شريحة تعرفة مباشرة
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                      <div className="text-slate-500 mb-1">الفائض المُصدّر للشبكة</div>
                      <div className="font-mono-num text-base font-extrabold text-slate-900">
                        {formatJod(result.exportedKwhPerYear)} kWh
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {result.billingScheme === 'net_billing'
                          ? `رصيد تصدير ≈ ${formatJod(result.annualExportCreditJod)} د.أ/سنة`
                          : 'يُقاص 1:1 مع المسحوب ليلاً'}
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                      <div className="text-slate-500 mb-1">سحب ليلي من الشبكة</div>
                      <div className="font-mono-num text-base font-extrabold text-slate-900">
                        {formatJod(result.gridImportKwhPerYear)} kWh
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        صافي الفاتورة ≈ {formatNumber(result.postSolarMonthlyBillJod, 1)} د.أ/شهر
                      </div>
                    </div>
                  </div>

                  {result.systemArchitecture === 'hybrid' && (
                    <div className="pt-1">
                      <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-display text-xs sm:text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                            <BatteryCharging className="w-4 h-4 text-amber-700" aria-hidden="true" />
                            <span>مؤشرات التخزين والاستقلالية (LiFePO4 · {result.batteryKwh} kWh)</span>
                          </span>
                          <span className="font-mono-num text-xs font-bold text-amber-900">
                            إنفيرتر هجين {result.inverterCapacityKw} kW
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2.5 text-xs">
                          <div className="bg-white border border-amber-200/80 rounded-lg p-2.5">
                            <div className="text-slate-500">السعة الفعلية المتاحة</div>
                            <div className="font-mono-num font-extrabold text-slate-900 text-sm mt-0.5">
                              {result.batteryUsableKwh} kWh
                            </div>
                            <div className="text-[10px] text-slate-500">DoD 90% · كفاءة 95%</div>
                          </div>
                          <div className="bg-white border border-amber-200/80 rounded-lg p-2.5">
                            <div className="text-slate-500">الاستقلالية عن الشبكة</div>
                            <div className="font-mono-num font-extrabold text-emerald-700 text-sm mt-0.5">
                              {result.selfSufficiencyPct}%
                            </div>
                            <div className="text-[10px] text-slate-500">استهلاك ذاتي وتخزين</div>
                          </div>
                          <div className="bg-white border border-amber-200/80 rounded-lg p-2.5">
                            <div className="text-slate-500">تشغيل احتياطي (Backup)</div>
                            <div className="font-mono-num font-extrabold text-amber-800 text-sm mt-0.5">
                              ~{result.backupAutonomyHours} ساعة
                            </div>
                            <div className="text-[10px] text-slate-500">أحمال أساسية 0.6 kW</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Always-Visible Side-by-Side Comparison: On-Grid vs Hybrid */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
                        مقارنة مباشرة: النظام المتصل بالشبكة مقابل النظام الهجين
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        تقييم فوري لكلا الخيارين على نفس فاتورتك ({result.systemSizeKwp} kWp) مع بطارية {result.onGridComparison.hybridBatteryKwh} kWh
                      </p>
                    </div>
                    <span className="font-mono-num text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1">
                      فرق الاستثمار +{formatJod(result.onGridComparison.costDeltaJod)} د.أ
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs sm:text-sm text-right border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2.5 pl-3 font-semibold w-[36%]">وجه المقارنة</th>
                          <th
                            className={`py-2.5 px-3 font-bold rounded-t-lg ${
                              result.systemArchitecture === 'on_grid'
                                ? 'bg-slate-100 text-slate-900'
                                : 'text-slate-700'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span>متصل بالشبكة (On-Grid)</span>
                              {result.systemArchitecture !== 'on_grid' && (
                                <button
                                  type="button"
                                  onClick={() => onChangeInput({ systemArchitecture: 'on_grid' })}
                                  className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 underline cursor-pointer"
                                >
                                  تفعيل
                                </button>
                              )}
                            </div>
                          </th>
                          <th
                            className={`py-2.5 px-3 font-bold rounded-t-lg ${
                              result.systemArchitecture === 'hybrid'
                                ? 'bg-amber-50 text-amber-950'
                                : 'text-amber-800'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span>هجين ({result.onGridComparison.hybridBatteryKwh} kWh)</span>
                              {result.systemArchitecture !== 'hybrid' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onChangeInput({
                                      systemArchitecture: 'hybrid',
                                      batteryKwh: result.onGridComparison.hybridBatteryKwh,
                                    })
                                  }
                                  className="text-[11px] font-semibold text-amber-800 hover:text-amber-950 underline cursor-pointer"
                                >
                                  تفعيل
                                </button>
                              )}
                            </div>
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        <tr>
                          <td className="py-3 pl-3 text-slate-600 font-medium">التكلفة الإجمالية التقديرية</td>
                          <td
                            className={`py-3 px-3 font-mono-num font-bold text-slate-900 ${
                              result.systemArchitecture === 'on_grid' ? 'bg-slate-50/80' : ''
                            }`}
                          >
                            {formatJod(result.onGridComparison.onGridCostAvgJod)} د.أ
                          </td>
                          <td
                            className={`py-3 px-3 font-mono-num font-bold text-amber-950 ${
                              result.systemArchitecture === 'hybrid' ? 'bg-amber-50/50' : ''
                            }`}
                          >
                            {formatJod(result.onGridComparison.hybridCostAvgJod)} د.أ
                          </td>
                        </tr>
                        <tr>
                          <td className="py-3 pl-3 text-slate-600 font-medium">فترة استرداد رأس المال</td>
                          <td
                            className={`py-3 px-3 font-mono-num font-bold text-emerald-700 ${
                              result.systemArchitecture === 'on_grid' ? 'bg-slate-50/80' : ''
                            }`}
                          >
                            {formatNumber(result.onGridComparison.onGridPaybackYears, 1)} سنة
                          </td>
                          <td
                            className={`py-3 px-3 font-mono-num font-bold text-amber-800 ${
                              result.systemArchitecture === 'hybrid' ? 'bg-amber-50/50' : ''
                            }`}
                          >
                            {formatNumber(result.onGridComparison.hybridPaybackYears, 1)} سنة
                            <span className="text-[11px] font-normal text-slate-500 mr-1">
                              (+{formatNumber(result.onGridComparison.paybackDeltaYears, 1)})
                            </span>
                          </td>
                        </tr>
                        <tr>
                          <td className="py-3 pl-3 text-slate-600 font-medium">الاستهلاك الذاتي المباشر</td>
                          <td
                            className={`py-3 px-3 font-mono-num font-semibold text-slate-800 ${
                              result.systemArchitecture === 'on_grid' ? 'bg-slate-50/80' : ''
                            }`}
                          >
                            {result.onGridComparison.onGridSelfSufficiencyPct}%
                          </td>
                          <td
                            className={`py-3 px-3 font-mono-num font-semibold text-emerald-700 ${
                              result.systemArchitecture === 'hybrid' ? 'bg-amber-50/50' : ''
                            }`}
                          >
                            {result.onGridComparison.hybridSelfSufficiencyPct}%
                          </td>
                        </tr>
                        <tr>
                          <td className="py-3 pl-3 text-slate-600 font-medium">العمل عند انقطاع الكهرباء</td>
                          <td
                            className={`py-3 px-3 text-xs font-medium text-slate-600 ${
                              result.systemArchitecture === 'on_grid' ? 'bg-slate-50/80' : ''
                            }`}
                          >
                            يتوقف تلقائياً (أمان الشبكة)
                          </td>
                          <td
                            className={`py-3 px-3 text-xs font-semibold text-emerald-700 font-mono-num ${
                              result.systemArchitecture === 'hybrid' ? 'bg-amber-50/50' : ''
                            }`}
                          >
                            يعمل تلقائياً (~{result.onGridComparison.hybridBackupAutonomyHours} ساعة)
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    فترة استرداد النظام الهجين أطول بنحو {formatNumber(result.onGridComparison.paybackDeltaYears, 1)} سنة مقابل استقلالية أعلى عن تسعيرة التصدير وتشغيل مستمر للأحمال الأساسية عند انقطاع الشبكة.
                  </p>
                </div>

                {/* 25-Year Electricity Cost Comparison Chart (With vs Without Solar) */}
                <ElectricityCostComparisonChart
                  projections={result.cashFlow25Years}
                  totalSystemCostJOD={result.estimatedCostAvgJod}
                  breakEvenYear={result.breakEvenYear}
                  isHybrid={result.systemArchitecture === 'hybrid'}
                />

                {renderConversionBar()}
              </div>
            )}

            {/* TAB 2: 25-Year Financial Analysis & Projections */}
            {activeTab === 'financial' && (
              <div className="space-y-5">
                {/* Key Engineering & Valuation Metrics Strip */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div>
                    <div className="text-xs text-slate-500 mb-1">صافي القيمة الحالية (NPV)</div>
                    <div className="font-mono-num text-xl font-extrabold text-emerald-700">
                      {formatJod(result.npv25YearsJod)} د.أ
                    </div>
                    <div className="text-[11px] text-slate-400">بمعدل خصم 6%</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 mb-1">معدل العائد الداخلي (IRR)</div>
                    <div className="font-mono-num text-xl font-extrabold text-slate-900">
                      {formatNumber(result.irrPercent, 1)}%
                    </div>
                    <div className="text-[11px] text-slate-400">عائد سنوي مركب</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 mb-1">كفاءة الألواح في السنة 25</div>
                    <div className="font-mono-num text-xl font-extrabold text-amber-600">
                      {formatNumber(result.year25EfficiencyPct, 1)}%
                    </div>
                    <div className="text-[11px] text-slate-400">تدهور سنوي 0.5%</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 mb-1">أثر التدهور الكلي (25 سنة)</div>
                    <div className="font-mono-num text-xl font-extrabold text-slate-900">
                      -{formatJod(result.totalDegradationImpactJod)} د.أ
                    </div>
                    <div className="text-[11px] text-slate-400">مقارنة بالإنتاج النظري</div>
                  </div>
                </div>

                <FinancialProjectionsChart
                  projections={result.cashFlow25Years}
                  totalSystemCostJOD={result.estimatedCostAvgJod}
                  paybackPeriodYears={result.paybackYears}
                  netSavings25YearsJOD={result.twentyFiveYearNetProfitJod}
                  roi25YearsPercentage={result.roi25YearsPercentage}
                  breakEvenYear={result.breakEvenYear}
                  isHybrid={result.systemArchitecture === 'hybrid'}
                />

                {renderConversionBar()}
              </div>
            )}

            {/* TAB 3: Interactive Google Maps Roof & Shade Analyzer */}
            {activeTab === 'roof_map' && (
              <div className="space-y-5">
                <RoofSolarMapAnalyzer
                  input={input}
                  result={result}
                  onChangeInput={onChangeInput}
                  embedded
                />
                {renderConversionBar()}
              </div>
            )}

            {/* Instant A4 PDF Engineering Summary Report */}
            <SolarPdfReport
              result={result}
              clientName={reportClientName}
              governorateLabel={result.governorate.nameAr}
              isUnlocked={isReportUnlocked}
              onRequestUnlock={onOpenReportModal}
            />
          </div>
        </div>
      </div>
    </section>
  );
};
