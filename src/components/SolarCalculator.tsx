import React, { Suspense, lazy, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BatteryCharging,
  Building2,
  Cable,
  Calculator,
  CheckCircle2,
  Factory,
  FileText,
  Home,
  Info,
  Leaf,
  LineChart as LineChartIcon,
  MapPin,
  Maximize2,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  InputMode,
  JORDAN_GOVERNORATES,
  LOAD_PROFILE_OPTIONS,
  LoadProfileId,
  MountingType,
  PanelWattage,
  ROOF_STRUCTURE_OPTIONS,
  RoofStructureType,
  SECTOR_OPTIONS,
  SectorType,
} from '../data/jordanSolarData';
import {
  BillingScheme,
  CalculatorInput,
  FullSolarFeasibilityResult,
  Governorate,
  RoofOrientationMode,
  SystemArchitecture,
  computeBatteryUsableKwh,
  computeHybridSelfSufficiencyPct,
  formatJod,
  formatNumber,
  suggestBatteryCapacity,
} from '../utils/calculatorEngine';
import { EngineeringEquationsBreakdown } from './EngineeringEquationsBreakdown';
import { EngineeringDesignAssumptions } from './EngineeringDesignAssumptions';
import { PvgisGovernorateIrradianceTable } from './PvgisGovernorateIrradianceTable';
import { TariffMethodologySection } from './TariffMethodologySection';
import { EquipmentSpecsAndProtection } from './EquipmentSpecsAndProtection';
import { SensitivityAnalysisMatrix } from './SensitivityAnalysisMatrix';
import { UtilityConstraintsComparison } from './UtilityConstraintsComparison';
import { SiteEnvironmentalChecklist } from './SiteEnvironmentalChecklist';
const RoofSolarMapAnalyzer = lazy(() =>
  import('./RoofSolarMapAnalyzer').then((m) => ({ default: m.RoofSolarMapAnalyzer }))
);
const RoofShadingSimulator = lazy(() =>
  import('./RoofShadingSimulator').then((m) => ({ default: m.RoofShadingSimulator }))
);
const FinancialProjectionsChart = lazy(() =>
  import('./FinancialProjectionsChart').then((m) => ({ default: m.FinancialProjectionsChart }))
);
const SolarMaintenanceSchedule = lazy(() =>
  import('./SolarMaintenanceSchedule').then((m) => ({ default: m.SolarMaintenanceSchedule }))
);
const SolarBosComponentsGuide = lazy(() =>
  import('./SolarBosComponentsGuide').then((m) => ({ default: m.SolarBosComponentsGuide }))
);
import { ElectricityCostComparisonChart } from './ElectricityCostComparisonChart';
import { PowerFactorSubCalculator } from './PowerFactorSubCalculator';
import { SolarPdfReport } from './SolarPdfReport';

export type CalculatorResultTab =
  | 'summary'
  | 'financial'
  | 'roof_map'
  | 'shading_sim'
  | 'maintenance'
  | 'bos';

interface SolarCalculatorProps {
  input: CalculatorInput;
  onChangeInput: (patch: Partial<CalculatorInput>) => void;
  result: FullSolarFeasibilityResult;
  activeTab: CalculatorResultTab;
  onTabChange: (tab: CalculatorResultTab) => void;
  onOpenLeadModal: () => void;
  onOpenReportModal: () => void;
  onOpenMethodology?: () => void;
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
  onOpenMethodology,
  initialGovernorate,
  isReportUnlocked = true,
  reportClientName,
}) => {
  useEffect(() => {
    if (initialGovernorate && input.governorateId !== initialGovernorate) {
      onChangeInput({ governorateId: initialGovernorate });
    }
  }, [initialGovernorate]); // eslint-disable-line react-hooks/exhaustive-deps
  const isBillMode = input.inputMode === 'bill';
  const isIndustrial = input.sector === 'industrial';
  const billPresets = isIndustrial ? [350, 600, 1000, 1500, 2500] : [60, 110, 180, 350, 600];
  const kwhPresets = isIndustrial ? [2000, 4000, 8000, 12000, 20000] : [450, 750, 1100, 1800, 3000];
  const coveragePresets = [70, 85, 100];
  const recommendedBatteryKwh = suggestBatteryCapacity(
    result.monthlyKwh,
    result.systemArchitecture
  );
  const batteryPresets: Array<{ kwh: number; tierAr: string; noteAr: string }> = [
    { kwh: 5, tierAr: 'اقتصادي', noteAr: 'أحمال أساسية' },
    { kwh: 10, tierAr: 'قياسي', noteAr: 'استهلاك ليلي كامل' },
    { kwh: 15, tierAr: 'متكامل', noteAr: 'منازل كبيرة وتكييف' },
    ...(recommendedBatteryKwh > 15
      ? [
          {
            kwh: recommendedBatteryKwh,
            tierAr: result.systemArchitecture === 'off_grid' ? 'استقلالية 1.5–2 يوم' : 'سعة عالية',
            noteAr: 'مقترح للاستهلاك',
          },
        ]
      : []),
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

  const resolveDaytimePctForProfile = (
    profileId: LoadProfileId,
    sectorId: SectorType,
    usesSolarHeater: boolean
  ): number => {
    if (profileId === 'commercial_workshop') {
      return sectorId === 'industrial' ? 82 : 70;
    }
    if (profileId === 'residential_daytime') {
      return usesSolarHeater ? 40 : 45;
    }
    return sectorId === 'industrial'
      ? 82
      : sectorId === 'commercial'
        ? 55
        : usesSolarHeater
          ? 18
          : 25;
  };

  const handleBatterySelect = (kwh: number, dodOverride?: number) => {
    const dod = dodOverride ?? input.batteryDodPct ?? 90;
    const usable = computeBatteryUsableKwh(kwh, dod);
    const boostedSelf = computeHybridSelfSufficiencyPct(
      result.monthlyKwh,
      usable,
      input.sector
    );
    onChangeInput({
      batteryKwh: kwh,
      batteryDodPct: dod,
      selfConsumptionRatioPct: boostedSelf,
    });
  };

  const handleArchitectureChange = (arch: SystemArchitecture) => {
    if (arch === result.systemArchitecture) return;
    if (arch === 'hybrid' || arch === 'off_grid') {
      const targetBattery =
        input.batteryKwh ?? suggestBatteryCapacity(result.monthlyKwh, arch);
      const dod = input.batteryDodPct ?? 90;
      const usable = computeBatteryUsableKwh(targetBattery, dod);
      const boostedSelf =
        arch === 'off_grid'
          ? 100
          : computeHybridSelfSufficiencyPct(result.monthlyKwh, usable, input.sector);
      onChangeInput({
        systemArchitecture: arch,
        batteryKwh: targetBattery,
        batteryDodPct: dod,
        selfConsumptionRatioPct: boostedSelf,
      });
    } else {
      const usesSolarHeater =
        input.waterHeaterType !== 'electric_heater' && !input.daytimeHeaterOrPump;
      const profileId: LoadProfileId =
        input.loadProfileId ??
        (input.sector === 'commercial' || input.sector === 'industrial'
          ? 'commercial_workshop'
          : 'residential_evening');
      onChangeInput({
        systemArchitecture: 'on_grid',
        selfConsumptionRatioPct: resolveDaytimePctForProfile(
          profileId,
          input.sector,
          usesSolarHeater
        ),
      });
    }
  };

  const handleSectorChange = (sectorId: SectorType) => {
    const nextProfile: LoadProfileId =
      sectorId === 'industrial' || sectorId === 'commercial'
        ? 'commercial_workshop'
        : input.loadProfileId === 'residential_daytime'
          ? 'residential_daytime'
          : 'residential_evening';
    const patch: Partial<CalculatorInput> = {
      sector: sectorId,
      loadProfileId: nextProfile,
    };
    if (result.systemArchitecture === 'on_grid') {
      const usesSolarHeater =
        input.waterHeaterType === 'solar_heater' && !input.daytimeHeaterOrPump;
      patch.selfConsumptionRatioPct = resolveDaytimePctForProfile(
        nextProfile,
        sectorId,
        usesSolarHeater
      );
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
          <span>تحميل التقرير الهندسي والمالي المفصل (PDF) - مجاني بالكامل</span>
        </button>
      </div>
    </div>
  );

  return (
    <section id="calculator" className="py-12 sm:py-16 bg-slate-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        {/* 100% Free Engineering Transparency Badge */}
        <div className="mb-5 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-950">
          <span className="flex items-center gap-2 font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>
              هذه الأداة الهندسية مقدمة مجاناً 100% لتعزيز الشفافية في قطاع الطاقة الشمسية الأردني. لا توجد رسوم خفية، ولا يتم بيع بياناتك.
            </span>
          </span>
          <span className="font-mono-num text-[11px] font-bold text-emerald-800">
            مجانية بالكامل · 100% Free
          </span>
        </div>

        <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-amber-700 mb-1.5 flex items-center gap-2">
              <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
              <span>حاسبة الجدوى الهندسية والمالية</span>
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
              صمّم منظومتك الشمسية حسب فاتورتك ونظام المحاسبة
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              تقديرات هندسية عالية الدقة لمساعدتك على التخطيط قبل الكشف الميداني النهائي
            </p>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 font-mono-num">
            PR = {Math.round(result.performanceRatio * 100)}% ({result.performanceRatio} · قياسي 75%–85%) · PVGIS 5.3 / Global Solar Atlas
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
                  max={isBillMode ? 15000 : 120000}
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
                max={isBillMode ? (isIndustrial ? 3000 : 1000) : isIndustrial ? 25000 : 5000}
                step={isBillMode ? (isIndustrial ? 25 : 5) : isIndustrial ? 100 : 25}
                value={
                  isBillMode
                    ? Math.min(isIndustrial ? 3000 : 1000, Math.max(20, input.monthlyBillJod))
                    : Math.min(isIndustrial ? 25000 : 5000, Math.max(150, input.monthlyKwh))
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

              {(input.governorateId === 'aqaba' || result.governorate.isCoastalMarine) && (
                <div className="mt-2.5 bg-amber-50 border border-amber-300 rounded-xl px-3.5 py-2.5 flex items-start gap-2 text-xs text-amber-950">
                  <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong className="font-bold">تنبيه العقبة الساحلي:</strong> يُشترط استخدام براغي ومرابط{' '}
                    <strong className="font-mono-num">SS316</strong> المقاومة للملوحة والتآكل البحري بدلاً من{' '}
                    <span className="font-mono-num">SS304</span>، مع جلفنة <span className="font-mono-num">HDG ≥ 85µm</span>.
                  </span>
                </div>
              )}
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
                          {sec.id === 'industrial' ? (
                            <Factory className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                          ) : sec.id === 'commercial' ? (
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

              {isIndustrial && (
                <div className="mt-2.5 bg-amber-50 border border-amber-300 rounded-xl px-3.5 py-2.5 text-xs text-amber-950 leading-relaxed space-y-1.5">
                  <div>
                    <strong className="text-slate-900">ملاحظة هندسية للمصانع والورش:</strong> يغطي الحساب استهلاك الطاقة الفعالة (<span className="font-mono-num">kWh</span>) والرسوم الثابتة فقط، ولا يشمل تعرفة الحمل الأقصى (<span className="font-mono-num">Maximum Demand Charge</span> — د.أ/كيلوواط شهرياً) أو غرامات معامل القدرة (<span className="font-mono-num">PF &lt; 0.90</span>).
                  </div>
                  <div className="font-semibold text-amber-900">
                    تحذير الأحمال الحثية (مضخات، مكيفات مركزية): تتطلب هذه الأحمال تركيب بنوك مكثفات لتصحيح معامل القدرة (<span className="font-mono-num">Power Factor Correction — PFC</span>) وتجنب الغرامات.
                  </div>
                </div>
              )}
            </div>

            {/* 5. EMRC Net Billing vs Net Metering + Daytime Self-Consumption + Target Coverage */}
            <div className="pt-3 border-t border-slate-100 space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-bold text-slate-900">
                    4. آلية المحاسبة (EMRC الأردن)
                  </label>
                  <span className="text-[11px] font-mono-num text-slate-500">
                    {result.systemArchitecture === 'off_grid'
                      ? 'مستقل عن الشبكة'
                      : result.billingScheme === 'net_billing'
                        ? `تصدير: ${Math.round(result.exportTariffJodPerKwh * 1000)} فلس/kWh`
                        : 'مقاصة 1:1'}
                  </span>
                </div>

                {result.systemArchitecture === 'off_grid' ? (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-600 leading-relaxed">
                    النظام المستقل <strong className="text-slate-900">(Off-Grid)</strong> لا يرتبط بشبكة الكهرباء ولا يخضع لاتفاقيات صافي الفوترة أو التصدير؛ يتم استهلاك وتخزين <strong className="font-mono-num text-emerald-700">100%</strong> من الطاقة المولّدة محلياً.
                  </div>
                ) : (
                  <>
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
                      <div className="mt-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
                        {/* Dynamic Load Profile Dropdown */}
                        <div>
                          <label
                            htmlFor="dynamic-load-profile-select"
                            className="block text-xs font-bold text-slate-900 mb-1.5"
                          >
                            ملف الحمل الديناميكي (توزيع الاستهلاك النهاري)
                          </label>
                          <select
                            id="dynamic-load-profile-select"
                            value={result.loadProfileId}
                            onChange={(e) => {
                              const nextProfile = e.target.value as LoadProfileId;
                              const usesSolar =
                                input.waterHeaterType !== 'electric_heater' &&
                                !input.daytimeHeaterOrPump;
                              onChangeInput({
                                loadProfileId: nextProfile,
                                selfConsumptionRatioPct: resolveDaytimePctForProfile(
                                  nextProfile,
                                  input.sector,
                                  usesSolar
                                ),
                              });
                            }}
                            className="w-full px-3 py-2 text-xs font-semibold text-slate-900 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
                          >
                            {LOAD_PROFILE_OPTIONS.map((prof) => (
                              <option key={prof.id} value={prof.id}>
                                {prof.labelAr} ({prof.rangeLabelAr})
                              </option>
                            ))}
                          </select>
                          <p className="text-[11px] text-slate-500 mt-1">
                            {
                              LOAD_PROFILE_OPTIONS.find((p) => p.id === result.loadProfileId)
                                ?.descriptionAr
                            }
                          </p>
                        </div>

                        {/* Solar Water Heater Toggle Switch */}
                        {(() => {
                          const usesSolarHeater =
                            input.waterHeaterType !== 'electric_heater' &&
                            !input.daytimeHeaterOrPump;
                          const toggleSolarHeater = (nextUsesSolar: boolean) => {
                            onChangeInput({
                              waterHeaterType: nextUsesSolar ? 'solar_heater' : 'electric_heater',
                              daytimeHeaterOrPump: !nextUsesSolar,
                              selfConsumptionRatioPct: resolveDaytimePctForProfile(
                                result.loadProfileId,
                                input.sector,
                                nextUsesSolar
                              ),
                            });
                          };

                          return (
                            <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2">
                              <div className="flex items-center justify-between gap-3 text-xs">
                                <label
                                  htmlFor="solar-water-heater-toggle"
                                  className="font-bold text-slate-900 cursor-pointer"
                                >
                                  هل تستخدم سخاناً شمسياً؟
                                </label>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span
                                    className={`text-[11px] font-bold font-mono-num ${
                                      !usesSolarHeater ? 'text-emerald-700' : 'text-slate-500'
                                    }`}
                                  >
                                    {usesSolarHeater ? 'نعم (18%)' : 'لا (25%)'}
                                  </span>
                                  <button
                                    id="solar-water-heater-toggle"
                                    type="button"
                                    dir="ltr"
                                    role="switch"
                                    aria-checked={usesSolarHeater}
                                    aria-label="هل تستخدم سخاناً شمسياً؟"
                                    onClick={() => toggleSolarHeater(!usesSolarHeater)}
                                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 border-transparent transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                                      usesSolarHeater ? 'bg-slate-900' : 'bg-emerald-600'
                                    }`}
                                  >
                                    <span
                                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                                        usesSolarHeater ? 'translate-x-5' : 'translate-x-0.5'
                                      }`}
                                    />
                                  </button>
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-1 bg-slate-100 p-0.5 rounded-lg text-[11px]">
                                <button
                                  type="button"
                                  onClick={() => toggleSolarHeater(true)}
                                  className={`py-1 px-2 font-bold rounded-md cursor-pointer transition-colors ${
                                    usesSolarHeater
                                      ? 'bg-slate-900 text-white'
                                      : 'text-slate-600 hover:text-slate-900'
                                  }`}
                                >
                                  نعم — سخان شمسي (18%)
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleSolarHeater(false)}
                                  className={`py-1 px-2 font-bold rounded-md cursor-pointer transition-colors ${
                                    !usesSolarHeater
                                      ? 'bg-emerald-700 text-white'
                                      : 'text-slate-600 hover:text-slate-900'
                                  }`}
                                >
                                  لا — سخان كهربائي (25%)
                                </button>
                              </div>
                              <p className="text-[11px] text-slate-500 leading-relaxed">
                                عند اختيار <strong className="text-slate-800">«لا»</strong> ترتفع قيمة{' '}
                                <span className="font-mono-num font-semibold text-slate-700" dir="ltr">
                                  selfConsumptionRatioPct
                                </span>{' '}
                                من <strong className="font-mono-num text-slate-700">18%</strong> إلى{' '}
                                <strong className="font-mono-num text-emerald-700">25%</strong> تلقائياً، مما يعكس واقع استهلاك السخان الكهربائي.
                              </p>
                            </div>
                          );
                        })()}

                        <div>
                          <div className="flex items-center justify-between text-xs mb-1.5">
                            <label htmlFor="self-consumption-slider" className="font-bold text-slate-800">
                              نسبة الاستهلاك النهاري المباشر (Slider)
                            </label>
                            <span className="font-mono-num font-bold text-emerald-700">
                              {result.selfConsumptionRatioPct}%
                            </span>
                          </div>
                          <input
                            id="self-consumption-slider"
                            type="range"
                            min={10}
                            max={85}
                            step={1}
                            value={result.selfConsumptionRatioPct}
                            onChange={(e) => {
                              const pct = Number(e.target.value);
                              onChangeInput({
                                selfConsumptionRatioPct: pct,
                                daytimeHeaterOrPump: pct >= 25,
                                waterHeaterType: pct >= 25 ? 'electric_heater' : 'solar_heater',
                              });
                            }}
                            className="w-full accent-emerald-600 cursor-pointer"
                          />
                        </div>

                        <p className="text-[11px] text-slate-600 leading-relaxed bg-amber-50/60 border border-amber-200/80 rounded-lg p-2.5">
                          <strong className="text-slate-900">
                            سعر التصدير التقديري ({Math.round(result.exportTariffJodPerKwh * 1000)} فلس/kWh):
                          </strong>{' '}
                          سعر تصدير الفائض هو تقدير بناءً على متوسط تعرفة صافي الفوترة المعتمد من هيئة تنظيم قطاع الطاقة والمعادن (EMRC) وقد يخضع للتحديث حسب أحدث التعليمات أو نوع عقد الربط.
                        </p>
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Mandatory Roof Orientation & Partial Shading Controls */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-900 mb-1.5">
                    توجيه السطح (حقل إلزامي)
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'south', label: 'جنوب (0%)' },
                        { id: 'east_west', label: 'شرق/غرب (-5%)' },
                        { id: 'flat', label: 'مسطح (-4%)' },
                      ] as Array<{ id: RoofOrientationMode; label: string }>
                    ).map((opt) => {
                      const active = (input.roofOrientationMode ?? 'south') === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            onChangeInput({
                              roofOrientationMode: opt.id,
                              azimuthDeg: opt.id === 'east_west' ? 90 : 180,
                              tiltDeg:
                                opt.id === 'flat'
                                  ? 10
                                  : opt.id === 'east_west'
                                    ? 15
                                    : result.governorate.optimalTiltDeg,
                            })
                          }
                          className={`py-2 px-1.5 text-[11px] font-bold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-slate-900">
                      هل يوجد ظلال جزئية على السطح؟
                    </div>
                    <div className="text-[11px] text-slate-500">
                      (خزانات مياه، بيت درج، أو مبانٍ مجاورة — يخفض PR إلى 75%–77%)
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1 bg-white border border-slate-200 p-0.5 rounded-lg shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onChangeInput({
                          hasPartialShading: false,
                          shadingLossPct: 0,
                        })
                      }
                      className={`px-3 py-1 text-[11px] font-bold rounded-md cursor-pointer transition-colors ${
                        !input.hasPartialShading
                          ? 'bg-emerald-700 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      لا ({result.engineeringAssumptions.cleanNominalPrPct}%)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeInput({
                          hasPartialShading: true,
                          shadingLossPct: 6.2,
                        })
                      }
                      className={`px-3 py-1 text-[11px] font-bold rounded-md cursor-pointer transition-colors ${
                        input.hasPartialShading
                          ? 'bg-amber-600 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      نعم (خصم الظلال)
                    </button>
                  </div>
                  <div className="w-full flex flex-wrap items-center justify-between gap-2 pt-1.5">
                    <button
                      type="button"
                      onClick={() => onTabChange('shading_sim')}
                      className="text-[11px] font-extrabold text-amber-800 hover:text-slate-900 underline underline-offset-2 cursor-pointer"
                    >
                      فتح راسم الظلال (خزانات، درج، أبنية مجاورة) ←
                    </button>
                    {result.shadingLossPct > 0 && (
                      <span className="font-mono-num text-[11px] font-bold text-amber-800">
                        فاقد الظلال المرجح: {result.shadingLossPct}%
                      </span>
                    )}
                  </div>
                </div>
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

            {/* 6. System Type: On-Grid vs Hybrid vs Off-Grid */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <label className="block text-sm font-bold text-slate-900">
                5. نوع النظام (متصل بالشبكة، هجين، أو مستقل)
              </label>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => handleArchitectureChange('on_grid')}
                  className={`py-2 px-1.5 text-[11px] sm:text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    result.systemArchitecture === 'on_grid'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  متصل (On-Grid)
                </button>
                <button
                  type="button"
                  onClick={() => handleArchitectureChange('hybrid')}
                  className={`py-2 px-1.5 text-[11px] sm:text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    result.systemArchitecture === 'hybrid'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  هجين + بطاريات
                </button>
                <button
                  type="button"
                  onClick={() => handleArchitectureChange('off_grid')}
                  className={`py-2 px-1.5 text-[11px] sm:text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    result.systemArchitecture === 'off_grid'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  مستقل Off-Grid
                </button>
              </div>

              {(result.systemArchitecture === 'hybrid' || result.systemArchitecture === 'off_grid') && (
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

                  <div className={`grid gap-1.5 ${batteryPresets.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}>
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

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-amber-200/70">
                    <span className="text-[11px] font-bold text-slate-800">
                      عمق التفريغ الآمن (DoD) للبطارية:
                    </span>
                    <div className="grid grid-cols-2 gap-1 bg-white border border-amber-200 p-0.5 rounded-lg text-[11px]">
                      {[80, 90].map((dodOpt) => {
                        const activeDod = (input.batteryDodPct ?? 90) === dodOpt;
                        return (
                          <button
                            key={dodOpt}
                            type="button"
                            onClick={() => handleBatterySelect(result.batteryKwh, dodOpt)}
                            className={`px-2.5 py-1 rounded-md font-mono-num font-bold cursor-pointer transition-colors ${
                              activeDod
                                ? 'bg-slate-900 text-amber-300'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {dodOpt}% DoD
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-700 pt-1 border-t border-amber-200/70">
                    <span>
                      صافي مستفاد (DoD {result.batteryLifecycle.dodPct}% × 95%):{' '}
                      <strong className="font-mono-num text-slate-900">
                        {result.batteryUsableKwh} kWh
                      </strong>{' '}
                      · <span className="font-mono-num">{result.batteryLifecycle.cycleLife} دورة</span> (استبدال السنة{' '}
                      <strong className="font-mono-num">{result.batteryReplacementYear}</strong>)
                    </span>
                    <span className="font-mono-num font-bold text-amber-900">
                      بطارية {formatJod(result.batteryCostJod)} + {result.systemArchitecture === 'off_grid' ? 'عاكس Off-Grid' : 'إنفيرتر هجين'} {formatJod(result.hybridInverterExtraCostJod)} د.أ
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
                  قدرة اللوح (N-Type)
                </label>
                <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-xl">
                  {([550, 580, 610, 700] as PanelWattage[]).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => onChangeInput({ panelWattage: w })}
                      className={`py-2 px-1 text-[11px] font-mono-num font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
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

            {/* 8. Dynamic Cable Lengths, Roof Type & Inverter Max DC Check */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div className="text-xs font-bold text-slate-900">
                7. مسارات الكوابل (IEC 60364)، نوع السطح، وحد جهد العاكس
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label htmlFor="dc-cable-len-input" className="block text-[11px] font-semibold text-slate-600 mb-1">
                    مسافة كابل DC (مصفوفة ← عاكس)
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="dc-cable-len-input"
                      type="number"
                      min={5}
                      max={200}
                      value={result.dcCableLengthM}
                      onChange={(e) =>
                        onChangeInput({ dcCableLengthM: Math.max(5, Number(e.target.value) || 5) })
                      }
                      className="w-full px-3 py-2 font-mono-num font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    <span className="absolute left-2.5 text-[11px] text-slate-500 pointer-events-none">م</span>
                  </div>
                </div>
                <div>
                  <label htmlFor="ac-cable-len-input" className="block text-[11px] font-semibold text-slate-600 mb-1">
                    مسافة كابل AC (عاكس ← قاطع رئيسي)
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="ac-cable-len-input"
                      type="number"
                      min={3}
                      max={250}
                      value={result.acCableLengthM}
                      onChange={(e) =>
                        onChangeInput({ acCableLengthM: Math.max(3, Number(e.target.value) || 3) })
                      }
                      className="w-full px-3 py-2 font-mono-num font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                    <span className="absolute left-2.5 text-[11px] text-slate-500 pointer-events-none">م</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label htmlFor="roof-struct-select" className="block text-[11px] font-semibold text-slate-600 mb-1">
                    نوع السطح (لحمل الرياح والوزن)
                  </label>
                  <select
                    id="roof-struct-select"
                    value={input.roofStructureType ?? 'concrete'}
                    onChange={(e) =>
                      onChangeInput({ roofStructureType: e.target.value as RoofStructureType })
                    }
                    className="w-full px-2.5 py-2 text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
                  >
                    {ROOF_STRUCTURE_OPTIONS.map((rt) => (
                      <option key={rt.id} value={rt.id}>
                        {rt.labelAr}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="inv-dc-limit-select" className="block text-[11px] font-semibold text-slate-600 mb-1">
                    سقف جهد العاكس الأقصى (Voc Test)
                  </label>
                  <select
                    id="inv-dc-limit-select"
                    value={input.inverterMaxDcLimitOverrideV ?? 0}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      onChangeInput({ inverterMaxDcLimitOverrideV: val > 0 ? val : undefined });
                    }}
                    className="w-full px-2.5 py-2 text-xs font-mono-num font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
                  >
                    <option value={0}>
                      تلقائي ({result.isThreePhaseSystem ? '1000V — 3 فاز' : '600V — 1 فاز'})
                    </option>
                    <option value={600}>600V (عاكس 1 فاز)</option>
                    <option value={1000}>1000V (عاكس 3 فاز)</option>
                    <option value={1100}>1100V (Huawei / Sungrow)</option>
                  </select>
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
              className="bg-white border border-slate-200 rounded-2xl p-1.5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'summary'}
                onClick={() => onTabChange('summary')}
                className={`py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'summary'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Calculator className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">ملخص النظام</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'financial'}
                onClick={() => onTabChange('financial')}
                className={`py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'financial'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <LineChartIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">التحليل المالي</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'roof_map'}
                onClick={() => onTabChange('roof_map')}
                className={`py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'roof_map'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <MapPin className="w-4 h-4 shrink-0 text-amber-500" aria-hidden="true" />
                <span className="truncate">خريطة السطح</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'shading_sim'}
                onClick={() => onTabChange('shading_sim')}
                className={`py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'shading_sim'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Sun className="w-4 h-4 shrink-0 text-amber-400" aria-hidden="true" />
                <span className="truncate">رسم وخريطة الظلال</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'maintenance'}
                onClick={() => onTabChange('maintenance')}
                className={`py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'maintenance'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Wrench className="w-4 h-4 shrink-0 text-emerald-500" aria-hidden="true" />
                <span className="truncate">جدول الصيانة</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'bos'}
                onClick={() => onTabChange('bos')}
                className={`py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'bos'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Cable className="w-4 h-4 shrink-0 text-amber-400" aria-hidden="true" />
                <span className="truncate">مكونات النظام</span>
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
                        {result.systemArchitecture === 'off_grid'
                          ? `منظومة مستقلة عن الشبكة Off-Grid + بطارية ${result.batteryKwh} kWh`
                          : result.systemArchitecture === 'hybrid'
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

                  {/* Inverter DC/AC Ratio, Performance Ratio & Irradiance Source Strip */}
                  <div className="mt-4 pt-3.5 border-t border-slate-100 space-y-2 text-[11px] text-slate-600">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span>
                        العاكس:{' '}
                        <strong className="font-mono-num text-slate-900">
                          {result.inverterCapacityKw} kW ({result.isThreePhaseSystem ? '3 فاز (3-Phase)' : '1 فاز'})
                        </strong>{' '}
                        · تحميل <strong className="font-mono-num text-slate-800">DC/AC = {result.dcAcRatio}</strong>
                      </span>
                      <span className="font-mono-num">
                        التسعير المتدرج: <strong className="text-slate-900">{result.baseRatePerKwpJod} د.أ/kWp</strong>
                        {result.gridConnectionFeeJod > 0 && (
                          <> · رسوم معاملات وعدّاد: <strong className="text-slate-900">{result.gridConnectionFeeJod} د.أ</strong></>
                        )}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100/80 text-slate-600">
                      <span>
                        معامل الأداء <strong className="text-slate-900">PR الفعال</strong>:{' '}
                        <strong className="font-mono-num text-emerald-700">
                          {result.thermalPrBreakdown.baseSystemPrPct}% أساسي − {result.shadingLossPct}% ظلال ={' '}
                          {Math.round(result.performanceRatio * 100)}% ({result.performanceRatio})
                        </strong>
                      </span>
                      <span className="font-mono-num text-amber-800 font-semibold">
                        فقدان الكفاءة بسبب الحرارة الصيفية ({result.thermalPrBreakdown.cellSummerMaxTempC}°C):{' '}
                        {result.thermalPrBreakdown.summerPeakThermalLossPct}%
                      </span>
                    </div>
                  </div>

                  {/* Critical Electrical Safety (Cold Voc, MPPT 65C Window, IEC 60364 Cables) & Wind Ballast Verification */}
                  <div className="mt-4 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                        <span>التحقق الكهربائي (Voc البارد / MPPT / هبوط الجهد IEC) وحمل الرياح الإنشائي</span>
                      </span>
                      <span className="font-mono-num text-[11px] text-slate-600">
                        T_min = {result.electricalDesign.tMinSiteC}°C · {result.electricalDesign.numberOfStrings} سلسلة ×{' '}
                        {result.electricalDesign.recommendedPanelsPerString} ألواح
                      </span>
                    </div>

                    {(!result.electricalDesign.isWithinInverterVocLimit || result.electricalDesign.vocAlertAr) && (
                      <div className="bg-rose-50 border-2 border-rose-500 text-rose-950 rounded-xl p-3 flex items-start gap-2.5 text-xs">
                        <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
                        <div>
                          <div className="font-extrabold text-rose-900">
                            تحذير حرج: تجاوز حد جهد السلسلة الشتوي للعاكس (Cold Voc Alert)
                          </div>
                          <p className="mt-0.5 leading-relaxed">
                            {result.electricalDesign.vocAlertAr}
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <div
                        className={`rounded-lg border p-3 ${
                          result.electricalDesign.isWithinInverterVocLimit
                            ? 'bg-white border-slate-200'
                            : 'bg-rose-50 border-rose-300'
                        }`}
                      >
                        <div className="text-[11px] text-slate-500">
                          حاسبة الجهد البارد الديناميكية ({result.electricalDesign.tMinSiteC}°C)
                        </div>
                        <div
                          className={`font-mono-num font-extrabold text-sm mt-0.5 ${
                            result.electricalDesign.isWithinInverterVocLimit
                              ? 'text-emerald-700'
                              : 'text-rose-700'
                          }`}
                        >
                          {result.electricalDesign.totalStringVocColdV}V / {result.electricalDesign.inverterMaxDcLimitV}V
                        </div>
                        <div className="text-[11px] text-slate-600 mt-0.5">
                          Voc للوح شتاءً: {result.electricalDesign.vocMaxPerPanelV}V · الحد الأقصى الآمن:{' '}
                          <strong className="font-mono-num">
                            {result.electricalDesign.maxSafePanelsPerString} ألواح/سلسلة
                          </strong>{' '}
                          · هامش أمان {result.electricalDesign.vocSafetyMarginPct}%
                        </div>
                        <div dir="ltr" className="font-mono-num text-[10px] text-slate-500 mt-1 text-right">
                          Voc_max = {result.electricalDesign.vocColdFormulaBreakdownAr}
                        </div>
                      </div>

                      <div
                        className={`rounded-lg border p-3 ${
                          result.electricalDesign.isWithinMpptWindow
                            ? 'bg-white border-slate-200'
                            : 'bg-amber-50 border-amber-300'
                        }`}
                      >
                        <div className="text-[11px] text-slate-500">
                          مطابقة نافذة جهد MPPT صيفاً ({result.electricalDesign.cellSummerMaxTempC}°C)
                        </div>
                        <div
                          className={`font-mono-num font-extrabold text-sm mt-0.5 ${
                            result.electricalDesign.isWithinMpptWindow
                              ? 'text-emerald-700'
                              : 'text-amber-800'
                          }`}
                        >
                          {result.electricalDesign.totalStringVmpHotV}V (النطاق {result.electricalDesign.mpptMinV}–{result.electricalDesign.mpptMaxV}V)
                        </div>
                        <div className="text-[11px] text-slate-600 mt-0.5">
                          {result.electricalDesign.mpptAlertAr}
                        </div>
                      </div>

                      <div className="bg-white border border-slate-200 rounded-lg p-3">
                        <div className="text-[11px] text-slate-500">
                          هبوط الجهد ومقاطع الكوابل (IEC 60364)
                        </div>
                        <div className="font-mono-num font-extrabold text-sm text-slate-900 mt-0.5">
                          DC {result.electricalDesign.dcCableMm2}mm² ({result.electricalDesign.dcVoltageDropPct}% &lt; 1%) · AC {result.electricalDesign.acCableMm2}mm² ({result.electricalDesign.acVoltageDropPct}% &lt; 2%)
                        </div>
                        <div className="text-[11px] text-slate-600 mt-0.5">
                          كابل PV1-F / H1Z2Z2-K (TÜV) · قاطع {result.electricalDesign.dcBreakerSpecAr}
                        </div>
                      </div>

                      <div className="bg-white border border-slate-200 rounded-lg p-3">
                        <div className="text-[11px] text-slate-500">
                          التصميم الإنشائي وحمل الرياح ({result.windStructural.designWindKmh} كم/س)
                        </div>
                        <div className="font-mono-num font-extrabold text-sm text-slate-900 mt-0.5">
                          ثقل خرساني {result.windStructural.ballastKgPerLeg} كغم/رجل · {result.windStructural.steelGrade}
                        </div>
                        <div className="text-[11px] text-slate-600 mt-0.5">
                          تثبيت: {result.windStructural.anchorBoltSpecAr} + {result.windStructural.chemicalAdhesiveAr}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Prominent Industrial & Workshops Power Factor (PFC) Warning + Interactive Sub-Calculator */}
                  <div className="mt-4">
                    <PowerFactorSubCalculator
                      defaultLoadKw={Math.max(
                        15,
                        Math.round(Math.max(result.systemSizeKwp * 1.25, result.monthlyKwh / 250))
                      )}
                      monthlyBillJod={result.monthlyBillJod}
                      isIndustrialOrCommercial={
                        isIndustrial || input.sector === 'commercial' || result.systemSizeKwp >= 10
                      }
                      systemSizeKwp={result.systemSizeKwp}
                    />
                  </div>
                </div>

                {/* Transparent Annual Energy Formula + PSH / Degradation / Tariff + Without vs With Solar Table */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
                        معادلة الإنتاج والافتراضات المستخدمة في الحساب
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        شفافية كاملة للمدخلات الفيزيائية والتسعيرة المعتمدة في تقديرك
                      </p>
                    </div>
                    {onOpenMethodology ? (
                      <button
                        type="button"
                        onClick={onOpenMethodology}
                        className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-700 hover:text-slate-900 underline underline-offset-4 cursor-pointer whitespace-nowrap"
                      >
                        <span>كيف نحسب النتائج؟ (شرح المعادلات)</span>
                        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    ) : (
                      <Link
                        to="/methodology"
                        className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-700 hover:text-slate-900 underline underline-offset-4 whitespace-nowrap"
                      >
                        <span>كيف نحسب النتائج؟ (شرح المعادلات)</span>
                        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    )}
                  </div>

                  {/* Annual Energy Equation Box + Variable Breakdown */}
                  <div className="bg-slate-900 text-white rounded-xl p-4 space-y-3">
                    <div
                      dir="ltr"
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-700/80"
                    >
                      <div className="font-mono-num text-xs sm:text-sm font-extrabold text-amber-400">
                        Energy = kWp × PSH × 365 × PR
                      </div>
                      <div className="font-mono-num text-xs text-slate-200">
                        {formatNumber(result.systemSizeKwp, 1)} × {formatNumber(result.governorate.psh, 1)} × 365 × {result.performanceRatio} ={' '}
                        <strong className="text-emerald-400">{formatJod(result.annualGenerationKwh)} kWh/yr</strong>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px] text-slate-300">
                      <div className="bg-slate-800/80 rounded-lg px-2.5 py-2">
                        <strong className="font-mono-num text-amber-300">kWp:</strong> القدرة المركبة للألواح ({formatNumber(result.systemSizeKwp, 1)} كيلوواط ذروة).
                      </div>
                      <div className="bg-slate-800/80 rounded-lg px-2.5 py-2">
                        <strong className="font-mono-num text-amber-300">PSH:</strong> ساعات الذروة الشمسية اليومية ({formatNumber(result.governorate.psh, 1)} س/يوم من PVGIS 5.3).
                      </div>
                      <div className="bg-slate-800/80 rounded-lg px-2.5 py-2">
                        <strong className="font-mono-num text-amber-300">365:</strong> عدد أيام التشغيل السنوية على مدار العام.
                      </div>
                      <div className="bg-slate-800/80 rounded-lg px-2.5 py-2">
                        <strong className="font-mono-num text-amber-300">PR:</strong> معامل الأداء الفعلي ({Math.round(result.performanceRatio * 100)}% بعد فواقد الحرارة والتوجيه والظلال).
                      </div>
                    </div>
                  </div>

                  {/* Full 4 Engineering & Financial Equations (أ - د) */}
                  <EngineeringEquationsBreakdown
                    compact
                    monthlyKwh={result.monthlyKwh}
                    coverageTargetPct={result.coverageTargetPct}
                    systemSizeKwp={result.systemSizeKwp}
                    panelCount={result.panelCount}
                    panelWattage={result.panelWattage}
                    psh={result.governorate.psh}
                    performanceRatio={result.performanceRatio}
                    totalCostJod={result.estimatedCostAvgJod}
                    annualGenerationKwh={result.annualGenerationKwh}
                    annualSavingsJod={result.annualSavingsJod}
                    annualOmCostJod={result.annualOmCostJod}
                    paybackYears={result.paybackYears}
                    roi25YearsPercentage={result.roi25YearsPercentage}
                    effectiveTariffJodPerKwh={result.effectiveTariffJodPerKwh}
                    pvBenchmarkJodPerWp={result.marketPriceIndex.pvBenchmarkJodPerWp}
                    inverterBenchmarkJodPerKw={result.marketPriceIndex.inverterBenchmarkJodPerKw}
                    inverterCapacityKw={result.inverterCapacityKw}
                    batteryCostJod={result.batteryCostJod}
                    gridFeesJod={result.gridConnectionFeeJod + result.threePhaseUpgradeCostJod}
                    isOffGrid={result.systemArchitecture === 'off_grid'}
                    isElevatedMounting={input.mountingType === 'elevated'}
                  />

                  {/* 4 Explicit Core Parameters: PR, PSH, Degradation, Electricity Tariff */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3">
                      <div className="text-emerald-900 font-semibold">معامل الأداء (Performance Ratio)</div>
                      <div className="font-mono-num font-extrabold text-emerald-700 text-sm mt-0.5">
                        {Math.round(result.performanceRatio * 100)}% ({result.performanceRatio})
                      </div>
                      <div className="text-[11px] text-emerald-800/80 mt-0.5">
                        قياسي 75%–80% (حرارة، غبار، عاكس، ظلال)
                      </div>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                      <div className="text-slate-500">PSH المستخدمة ({result.governorate.nameAr})</div>
                      <div className="font-mono-num font-extrabold text-slate-900 text-sm mt-0.5">
                        {formatNumber(result.governorate.psh, 1)} ساعة/يوم
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">PVGIS 5.3 / Solar Atlas</div>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                      <div className="text-slate-500">معدل التدهور السنوي</div>
                      <div className="font-mono-num font-extrabold text-slate-900 text-sm mt-0.5">
                        {formatNumber(result.annualDegradationRatePct, 1)}% سنوياً
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        سنة 25: {formatNumber(result.year25EfficiencyPct, 1)}%
                      </div>
                    </div>
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                      <div className="text-slate-500">سعر الكهرباء المستخدم</div>
                      <div className="font-mono-num font-extrabold text-slate-900 text-sm mt-0.5">
                        {Math.round(result.effectiveTariffJodPerKwh * 1000)} فلس/kWh
                      </div>
                      <div className="text-[11px] font-semibold text-amber-800 mt-0.5">
                        تصدير الفائض: {Math.round(result.exportTariffJodPerKwh * 1000)} فلس/kWh (تقديري)
                      </div>
                    </div>
                  </div>

                  {/* Interactive Engineering Design Assumptions (Tilt, Azimuth, Temp Coeff & System Losses) */}
                  <EngineeringDesignAssumptions
                    compact
                    governorateNameAr={result.governorate.nameAr}
                    assumptions={result.engineeringAssumptions}
                    onChangeAssumptions={(patch) => onChangeInput(patch)}
                  />

                  <PvgisGovernorateIrradianceTable
                    selectedGovernorateId={result.governorate.id}
                    onSelectGovernorate={(govId) => onChangeInput({ governorateId: govId })}
                    monthlyKwh={result.monthlyKwh}
                    performanceRatio={result.performanceRatio}
                  />

                  <TariffMethodologySection
                    compact
                    monthlyKwh={result.monthlyKwh}
                    monthlyBillJod={result.monthlyBillJod}
                    postSolarMonthlyBillJod={result.postSolarMonthlyBillJod}
                    sector={input.sector}
                    systemSizeKwp={result.systemSizeKwp}
                    billingScheme={result.billingScheme}
                    exportTariffJodPerKwh={result.exportTariffJodPerKwh}
                  />

                  <EquipmentSpecsAndProtection
                    compact
                    systemSizeKwp={result.systemSizeKwp}
                    panelCount={result.panelCount}
                    panelWattage={result.panelWattage}
                    inverterCapacityKw={result.inverterCapacityKw}
                    tiltDeg={result.tiltDeg}
                    designWindKmh={result.governorate.designWindKmh}
                    isCoastalAqaba={result.governorate.isCoastalMarine}
                    architecture={result.systemArchitecture}
                    shadingLossPct={result.shadingLossPct}
                  />

                  <SensitivityAnalysisMatrix
                    compact
                    systemSizeKwp={result.systemSizeKwp}
                    totalCostJod={result.estimatedCostAvgJod}
                    annualGenerationKwh={result.annualGenerationKwh}
                    annualSavingsJod={result.annualSavingsJod}
                    annualOmCostJod={result.annualOmCostJod}
                    paybackYears={result.paybackYears}
                    dustLossPct={result.engineeringAssumptions.dustLossPct}
                    performanceRatio={result.performanceRatio}
                  />

                  <UtilityConstraintsComparison
                    compact
                    selectedUtilityId={result.utility.id}
                    systemSizeKwp={result.systemSizeKwp}
                  />

                  <SiteEnvironmentalChecklist
                    compact
                    requiredAreaM2={result.requiredAreaM2}
                    panelCount={result.panelCount}
                    shadingLossPct={result.shadingLossPct}
                  />

                  {result.billingScheme === 'net_billing' && result.systemArchitecture !== 'off_grid' && (
                    <div className="bg-amber-50/80 border border-amber-300 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-slate-800 leading-relaxed">
                      <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <strong className="text-slate-950">
                          إخلاء مسؤولية فني بجانب سعر التصدير ({Math.round(result.exportTariffJodPerKwh * 1000)} فلس/kWh):
                        </strong>{' '}
                        السعر المعروض لتصدير الفائض هو سعر تقديري بناءً على متوسط تعرفة صافي الفوترة المعتمد من{' '}
                        <strong className="text-slate-950">هيئة تنظيم قطاع الطاقة والمعادن (EMRC)</strong>{' '}
                        وقد يخضع للتحديث حسب أحدث التعليمات التنظيمية أو فئة عقد الربط.
                      </div>
                    </div>
                  )}

                  {/* Annual Automated Market Price Index Strip */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold text-slate-900">
                        {result.marketPriceIndex.labelAr}{' '}
                        <span className="font-mono-num text-[11px] text-amber-800">
                          ({result.marketPriceIndex.indexCode})
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {result.marketPriceIndex.sourceNoteAr}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 font-mono-num text-[11px] font-bold text-slate-800">
                      <span className="bg-white border border-slate-200 rounded-lg px-2.5 py-1">
                        الألواح: {result.marketPriceIndex.pvBenchmarkJodPerWp} د.أ/Wp
                      </span>
                      <span className="bg-white border border-slate-200 rounded-lg px-2.5 py-1">
                        العاكسات: {result.marketPriceIndex.inverterBenchmarkJodPerKw} د.أ/kW
                      </span>
                      <span className="bg-white border border-slate-200 rounded-lg px-2.5 py-1">
                        البطاريات: {result.marketPriceIndex.batteryBenchmarkJodPerKwh} د.أ/kWh
                      </span>
                    </div>
                  </div>

                  {/* Comparison Table: بدون شمسي vs مع شمسي */}
                  <div className="overflow-x-auto pt-1">
                    <table className="w-full text-xs sm:text-sm text-right border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                          <th className="py-2.5 px-3 font-bold">المقارنة المباشرة</th>
                          <th className="py-2.5 px-3 font-bold text-rose-700">بدون شمسي</th>
                          <th className="py-2.5 px-3 font-bold text-emerald-800">مع شمسي (قيمة بعد التركيب)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        <tr>
                          <td className="py-2.5 px-3 font-medium text-slate-700">فاتورة شهرية</td>
                          <td className="py-2.5 px-3 font-mono-num font-bold text-rose-700">
                            {formatNumber(result.monthlyBillJod, 1)} د.أ
                          </td>
                          <td className="py-2.5 px-3 font-mono-num font-extrabold text-emerald-700">
                            {formatNumber(result.postSolarMonthlyBillJod, 1)} د.أ
                          </td>
                        </tr>
                        <tr>
                          <td className="py-2.5 px-3 font-medium text-slate-700">فاتورة سنوية</td>
                          <td className="py-2.5 px-3 font-mono-num font-bold text-rose-700">
                            {formatJod(result.monthlyBillJod * 12)} د.أ/سنة
                          </td>
                          <td className="py-2.5 px-3 font-mono-num font-extrabold text-emerald-700">
                            {formatJod(result.postSolarMonthlyBillJod * 12)} د.أ/سنة{' '}
                            <span className="text-[11px] font-semibold text-slate-500">
                              (توفير +{formatJod(result.annualSavingsJod)} د.أ/سنة)
                            </span>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* High-Precision Engineering & Preliminary Pricing Disclaimer & Supervising Engineer Verification */}
                  <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 space-y-2.5 text-xs text-slate-700 leading-relaxed">
                    <div className="flex items-start gap-2.5">
                      <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="space-y-1.5">
                        <p>
                          <strong className="text-slate-900">تنويه (إخلاء مسؤولية هندسية):</strong>{' '}
                          التقديرات والحسابات المقدمة عبر هذه المنصة هي دراسات جدوى أولية وأرقام تقريبية تعتمد على بيانات الإشعاع الشمسي (PVGIS 5.3 / Global Solar Atlas) والمعايير الهندسية القياسية، ولا تغني عن الزيارة الميدانية.{' '}
                          <strong className="text-amber-900">
                            للمشاريع الكبيرة (&gt; 10 kW، المصانع، والمنشآت التجارية): ندعوك لاستشارة مهندس مختص قبل التصميم والتنفيذ.
                          </strong>
                        </p>
                        <p className="text-[11px] text-slate-600">
                          معامل الأداء المعتمد في الحساب{' '}
                          <strong className="font-mono-num text-slate-900">
                            (PR = {Math.round(result.performanceRatio * 100)}%)
                          </strong>{' '}
                          في {result.governorate.nameAr} وجميع الأسعار استرشادية مرتبطة بمؤشر السوق ·{' '}
                          <strong className="text-slate-800">تاريخ آخر تحديث للبيانات والتعرفة: ديسمبر 2026</strong>.
                        </p>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-amber-200/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-700">
                      <span>
                        <strong className="text-slate-900">الإشراف الهندسي:</strong> م. مؤمنة أحمد العليمات (بكالوريوس هندسة صناعية · ماجستير هندسة طاقة متجددة)
                      </span>
                      <div className="flex flex-wrap items-center gap-3">
                        <a
                          href="tel:+962770795947"
                          dir="ltr"
                          className="font-mono-num font-bold text-amber-900 hover:text-slate-950 underline underline-offset-2"
                        >
                          +962 77 079 5947
                        </a>
                        <a
                          href="https://wa.me/962770795947"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold text-emerald-800 hover:text-emerald-950 underline underline-offset-2"
                        >
                          واتساب
                        </a>
                        <a
                          href="mailto:moamenah1995@gmail.com"
                          dir="ltr"
                          className="font-mono-num font-semibold text-slate-800 hover:text-amber-900 underline underline-offset-2"
                        >
                          moamenah1995@gmail.com
                        </a>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Dynamic Grid Limits (1-Phase vs 3-Phase) & Coastal Engineering Alerts */}
                <div className="space-y-3">
                  {/* 3-Phase Conversion / Off-Grid Utility Exemption Alert */}
                  <div
                    className={`rounded-2xl border p-4 sm:p-5 flex items-start gap-3 ${
                      result.systemArchitecture === 'off_grid'
                        ? 'bg-slate-50 border-slate-200 text-slate-900'
                        : result.gridLimitStatus === 'three_phase_required'
                          ? 'bg-amber-50 border-amber-300 text-amber-950'
                          : result.gridLimitStatus === 'single_phase_borderline'
                            ? 'bg-amber-50/50 border-amber-200 text-slate-900'
                            : 'bg-emerald-50/60 border-emerald-200 text-slate-900'
                    }`}
                  >
                    {result.systemArchitecture === 'off_grid' || result.gridLimitStatus === 'single_phase_ok' ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    <div className="text-xs sm:text-sm space-y-1 leading-relaxed">
                      <div className="font-display font-bold">
                        {result.systemArchitecture === 'off_grid'
                          ? `نظام مستقل عن الشبكة (Off-Grid): غير خاضع لمتطلبات عداد ${result.utility.shortName}`
                          : result.gridLimitStatus === 'three_phase_required'
                            ? `تنبيه تجاوز 6.0 kWp (${result.utility.shortName}): يتطلب النظام تحويل العداد إلى 3 فاز (3-Phase)`
                            : result.gridLimitStatus === 'single_phase_borderline'
                              ? `تحجيم ذكي (DC/AC = ${result.dcAcRatio}): عاكس 5 kW (1 فاز) لتجنب تحويل العداد لـ 3 فاز`
                              : `متوافق مع عداد 1 فاز القياسي لدى ${result.utility.shortName} (≤ 3.6 kWp)`}
                      </div>
                      <p className="text-xs text-slate-700">
                        {result.systemArchitecture === 'off_grid'
                          ? `بما أن النظام معزول بالكامل عن الشبكة العامة، لا يتطلب معاملات ربط أو تحويل العداد إلى 3 فاز لدى ${result.utility.nameAr}، مع مراعاة توزيع قواطع الأحمال المستقلة (Backup/Critical Loads) حسب قدرة العاكس (${result.inverterCapacityKw} kW).`
                          : result.gridLimitStatus === 'three_phase_required'
                            ? `قدرة الألواح (${formatNumber(result.systemSizeKwp, 1)} kWp) تتجاوز حد التحميل المسموح على عاكس 5 kW (DC/AC ≤ 1.20)؛ لذا يُعتمد عاكس ${result.inverterCapacityKw} kW ثلاثي الأطوار ويتطلب طلب تحويل العداد إلى 3 فاز (3-Phase) مع مخصص ~${formatJod(result.threePhaseUpgradeCostJod)} د.أ (رسوم تقديرية لشركة التوزيع وقد تختلف حسب حالة العداد الحالي والموقع) مضافة مع رسوم العداد ثنائي الاتجاه (${result.gridConnectionFeeJod} د.أ).`
                            : result.gridLimitStatus === 'single_phase_borderline'
                              ? `تم تحميل عاكس 5 kW (1 فاز) بنسبة DC/AC تبلغ ${result.dcAcRatio} (ضمن الحد الهندسي 1.20)، مما يتيح ربط حتى 6.0 kWp على اشتراك 1 فاز في أغلب محولات ${result.utility.shortName} دون رسوم تحويل 3 فاز، مع احتساب رسوم معاملات وعدّاد ثنائي الاتجاه (${result.gridConnectionFeeJod} د.أ).`
                              : `هذا الحجم (≤ 3.6 kWp) يُربط مباشرة على عداد 1 فاز دون الحاجة لتحويل العداد إلى 3 فاز، مع احتساب رسوم المعاملات والعداد ثنائي الاتجاه (${result.gridConnectionFeeJod} د.أ) ضمن التكلفة الإجمالية.`}
                      </p>
                    </div>
                  </div>

                  {/* BOS Protection (SPD Type 2 + RCCB) & Inductive Loads Power Factor Notice */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-2.5 text-xs text-slate-700 leading-relaxed">
                    <div className="flex items-start gap-2.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <strong className="text-slate-900">مكونات الحماية والتوازن المشمولة (BOS):</strong>{' '}
                        يشمل العرض التقديري لوحات حماية <span className="font-mono-num font-semibold">DC</span> و <span className="font-mono-num font-semibold">AC</span> مزودة بمانعات صواعق (<span className="font-mono-num font-semibold">SPD Type 2</span>) وقواطع تيار تسربي (<span className="font-mono-num font-semibold">RCCB</span>)، وهو شرط إلزامي لموافقة شركات التوزيع (<span className="font-mono-num">JEPCO / IDECO / EDCO</span>).
                      </div>
                    </div>
                    <div
                      className={`pt-2 border-t flex items-start gap-2.5 ${
                        isIndustrial
                          ? 'bg-amber-50/80 border-amber-300 rounded-xl p-3'
                          : 'border-slate-100'
                      }`}
                    >
                      <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <strong className="text-slate-900">
                          تحذير الأحمال الحثية وتصحيح معامل القدرة (للعملاء الصناعيين والورش والمضخات والمكيفات المركزية):
                        </strong>{' '}
                        في حال وجود أحمال حثية عالية (مضخات، مكيفات مركزية، محركات)، يجب أخذ عامل القدرة في الاعتبار وتركيب <strong className="text-slate-900">بنوك المكثفات (Power Factor Correction — PFC)</strong> لتجنب غرامات معامل القدرة وهبوط الجهد.
                      </div>
                    </div>
                  </div>

                  {/* Aqaba Marine Corrosion Alert (SS316 vs SS304) */}
                  <div
                    className={`rounded-2xl border p-4 sm:p-5 flex items-start gap-3 ${
                      input.governorateId === 'aqaba' || result.governorate.isCoastalMarine
                        ? 'bg-amber-50 border-amber-300 text-amber-950'
                        : 'bg-white border-slate-200 text-slate-900'
                    }`}
                  >
                    {input.governorateId === 'aqaba' || result.governorate.isCoastalMarine ? (
                      <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    <div className="text-xs sm:text-sm space-y-1 leading-relaxed">
                      <div className="font-display font-bold">
                        {input.governorateId === 'aqaba' || result.governorate.isCoastalMarine
                          ? `تنبيه العقبة الساحلي (${result.governorate.nameAr}): استخدام براغي SS316 المقاومة للملوحة إلزامي`
                          : `مواصفات المثبتات والهيكل المعدني لمحافظة ${result.governorate.nameAr}: قياسي SS304`}
                      </div>
                      <p className="text-xs text-slate-700">
                        {input.governorateId === 'aqaba' || result.governorate.isCoastalMarine
                          ? 'بسبب الأجواء البحرية والرطوبة المالحة في العقبة، يجب ترقية كافة البراغي والمرابط المعدنية من SS304 إلى ستانلس ستيل بحري SS316 (A4-80) المقاوم للتآكل، مع هيكل ألمنيوم مؤكسد 6005-T5 أو حديد مجلفن على الساخن HDG ≥ 85 ميكرون ومراقبة تهوية العاكس عند 46°C.'
                          : `توصي المواصفات الأردنية لهذه المحافظة باستخدام براغي ستانلس ستيل SS304 مع مقاطع ألمنيوم مؤكسد 6005-T5 أو حديد مجلفن على الساخن HDG ≥ 85 ميكرون ومقاومة سرعة رياح ${result.governorate.designWindKmh} كم/ساعة.`}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Net Billing / Off-Grid Energy Flow Card */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
                      <Info className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                      <span>
                        {result.systemArchitecture === 'off_grid'
                          ? 'توازن الطاقة السنوي للنظام المستقل (Off-Grid)'
                          : result.billingScheme === 'net_billing'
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
                      <div className="text-slate-500 mb-1">
                        {result.systemArchitecture === 'off_grid' ? 'تغطية الأحمال المباشرة' : 'استهلاك نهاري مباشر'}
                      </div>
                      <div className="font-mono-num text-base font-extrabold text-emerald-700">
                        {formatJod(result.selfConsumedKwhPerYear)} kWh
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {result.systemArchitecture === 'off_grid'
                          ? 'استهلاك وتخزين ذاتي 100%'
                          : 'يوفّر أعلى شريحة تعرفة مباشرة'}
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                      <div className="text-slate-500 mb-1">الفائض المُصدّر للشبكة</div>
                      <div className="font-mono-num text-base font-extrabold text-slate-900">
                        {formatJod(result.exportedKwhPerYear)} kWh
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {result.systemArchitecture === 'off_grid'
                          ? 'لا يوجد ربط أو تصدير للشبكة'
                          : result.billingScheme === 'net_billing'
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
                        {result.systemArchitecture === 'off_grid'
                          ? 'تغطية ليلية من البطاريات (0 د.أ)'
                          : `صافي الفاتورة ≈ ${formatNumber(result.postSolarMonthlyBillJod, 1)} د.أ/شهر`}
                      </div>
                    </div>
                  </div>

                  {result.billingScheme === 'net_billing' && result.systemArchitecture !== 'off_grid' && (
                    <div className="bg-amber-50/75 border border-amber-300 rounded-xl p-3 flex items-start gap-2.5 text-xs text-slate-800 leading-relaxed">
                      <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        <strong className="text-slate-950">
                          ملاحظة تعرفة التصدير ({Math.round(result.exportTariffJodPerKwh * 1000)} فلس/kWh):
                        </strong>{' '}
                        سعر تصدير الكيلوواط تقديري بناءً على متوسط تعرفة صافي الفوترة المعتمد من هيئة تنظيم قطاع الطاقة والمعادن (EMRC) وقد يخضع للتحديث.
                      </span>
                    </div>
                  )}

                  {(result.systemArchitecture === 'hybrid' || result.systemArchitecture === 'off_grid') && (
                    <div className="pt-1">
                      <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-display text-xs sm:text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                            <BatteryCharging className="w-4 h-4 text-amber-700" aria-hidden="true" />
                            <span>مؤشرات التخزين والاستقلالية (LiFePO4 · {result.batteryKwh} kWh)</span>
                          </span>
                          <span className="font-mono-num text-xs font-bold text-amber-900">
                            {result.systemArchitecture === 'off_grid' ? 'عاكس مستقل Off-Grid' : 'إنفيرتر هجين'}{' '}
                            {result.inverterCapacityKw} kW
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2.5 text-xs">
                          <div className="bg-white border border-amber-200/80 rounded-lg p-2.5">
                            <div className="text-slate-500">السعة الفعلية المتاحة</div>
                            <div className="font-mono-num font-extrabold text-slate-900 text-sm mt-0.5">
                              {result.batteryUsableKwh} kWh
                            </div>
                            <div className="text-[10px] text-slate-500">
                              DoD {result.batteryLifecycle.dodPct}% · كفاءة 95% · {result.batteryLifecycle.cycleLife} دورة · استبدال السنة {result.batteryReplacementYear}
                            </div>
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
                            <div className="text-[10px] text-slate-500">
                              {result.systemArchitecture === 'off_grid'
                                ? 'استقلالية 1.5–2 يوم معيارياً'
                                : 'الأحمال الأساسية (إضاءة، ثلاجة، إنترنت)'}
                            </div>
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
                  isHybrid={result.systemArchitecture !== 'on_grid'}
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

                <Suspense
                  fallback={
                    <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-600">
                      جاري تحميل مخططات التحليل المالي لـ 25 عاماً...
                    </div>
                  }
                >
                  <FinancialProjectionsChart
                    projections={result.cashFlow25Years}
                    totalSystemCostJOD={result.estimatedCostAvgJod}
                    paybackPeriodYears={result.paybackYears}
                    netSavings25YearsJOD={result.twentyFiveYearNetProfitJod}
                    roi25YearsPercentage={result.roi25YearsPercentage}
                    breakEvenYear={result.breakEvenYear}
                    isHybrid={result.systemArchitecture !== 'on_grid'}
                  />
                </Suspense>

                {renderConversionBar()}
              </div>
            )}

            {/* TAB 3: Interactive Google Maps Roof & Shade Analyzer */}
            {activeTab === 'roof_map' && (
              <div className="space-y-5">
                <Suspense
                  fallback={
                    <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-600">
                      جاري تحميل خريطة تحليل السطح والأقمار الصناعية...
                    </div>
                  }
                >
                  <RoofSolarMapAnalyzer
                    input={input}
                    result={result}
                    onChangeInput={onChangeInput}
                    embedded
                    onOpenShadingSimulator={() => onTabChange('shading_sim')}
                  />
                </Suspense>
                {renderConversionBar()}
              </div>
            )}

            {/* TAB 4: Interactive Sun-Path & Roof Obstacles Shadow Simulator */}
            {activeTab === 'shading_sim' && (
              <div className="space-y-5">
                <Suspense
                  fallback={
                    <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-600">
                      جاري تحميل محاكي الظلال ومسار الشمس...
                    </div>
                  }
                >
                  <RoofShadingSimulator
                    input={input}
                    result={result}
                    onChangeInput={onChangeInput}
                  />
                </Suspense>
                {renderConversionBar()}
              </div>
            )}

            {/* TAB 5: Governorate & Climate Periodic Maintenance Schedule */}
            {activeTab === 'maintenance' && (
              <div className="space-y-5">
                <Suspense
                  fallback={
                    <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-600">
                      جاري توليد جدول الصيانة الدوري المخصص للمحافظة...
                    </div>
                  }
                >
                  <SolarMaintenanceSchedule input={input} result={result} />
                </Suspense>
                {renderConversionBar()}
              </div>
            )}

            {/* TAB 6: Balance of System (BOS) Components & Jordan Market Specs */}
            {activeTab === 'bos' && (
              <div className="space-y-5">
                <Suspense
                  fallback={
                    <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-600">
                      جاري تحميل دليل مكونات النظام التكميلية...
                    </div>
                  }
                >
                  <SolarBosComponentsGuide input={input} result={result} compact />
                </Suspense>
                {renderConversionBar()}
              </div>
            )}

            {/* Instant A4 PDF Engineering Summary Report */}
            <SolarPdfReport
              input={input}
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
