import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BatteryCharging,
  Building2,
  Check,
  CheckCircle2,
  ClipboardCheck,
  CloudSun,
  Compass,
  Copy,
  Cpu,
  ExternalLink,
  Factory,
  FileCheck2,
  FileText,
  Home,
  Layers,
  MapPin,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sun,
  ThermometerSnowflake,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  HOUSEHOLD_CONSUMPTION_PATTERNS,
  HouseholdConsumptionPatternId,
  JORDAN_GOVERNORATES,
  LOAD_PROFILE_STUDY_DISCLAIMER_AR,
  NET_BILLING_PATTERN_WHY_NOTE_AR,
  PEAK_CONSUMPTION_PERIODS,
  PanelWattage,
  PeakConsumptionPeriodId,
  ROOF_OBSTACLE_OPTIONS,
  ROOF_STRUCTURE_OPTIONS,
  RoofObstacleId,
  RoofStructureType,
  SECTOR_OPTIONS,
  SectorType,
  getHouseholdPatternOption,
  getPeakConsumptionPeriodOption,
  resolveEffectivePatternDaytimePct,
  resolveSiteWinterMinTempC,
} from '../data/jordanSolarData';
import {
  JORDAN_BATTERIES_CATALOG,
  JORDAN_INVERTERS_CATALOG,
  JORDAN_PV_MODULES_CATALOG,
  LV_VS_HV_COMPARISON_ROWS,
  SelectionPriority,
  recommendEquipmentBundle,
} from '../data/jordanEquipmentCatalog';
import {
  CI_INDUSTRIAL_SPECS,
  EPC_CONTRACT_WARRANTIES,
  EXECUTION_TIMELINE_7_DAYS,
  JORDAN_FIELD_PROBLEMS,
  OM_CLEANING_SCHEDULE,
  QA_QC_CHECKLIST_ITEMS,
  STRUCTURE_COMPARISON_ROWS,
} from '../data/jordanEngineeringManualData';
import {
  CalculatorInput,
  FullSolarFeasibilityResult,
  SiteWeatherSnapshot,
  SystemArchitecture,
  calculateDynamicElectricalDesign,
  calculateDynamicWindAndStructural,
  calculateHybridBatteryEngineering,
  calculateInterRowSpacing,
  computeBatteryUsableKwh,
  computeHybridSelfSufficiencyPct,
  formatJod,
  formatNumber,
  generateGranularBom,
  suggestBatteryCapacity,
} from '../utils/calculatorEngine';
import { PowerFactorSubCalculator } from './PowerFactorSubCalculator';
import { GovernorateGhiPshComparisonChart } from './GovernorateGhiPshComparisonChart';
import { TemperatureCoefficientSummerChart } from './TemperatureCoefficientSummerChart';
import { InverterMarketComparisonPanel } from './InverterMarketComparisonPanel';
const RoofSolarMapAnalyzer = lazy(() =>
  import('./RoofSolarMapAnalyzer').then((m) => ({ default: m.RoofSolarMapAnalyzer }))
);
const RoofShadingSimulator = lazy(() =>
  import('./RoofShadingSimulator').then((m) => ({ default: m.RoofShadingSimulator }))
);

interface SolarEngineerWizardProps {
  input: CalculatorInput;
  onChangeInput: (patch: Partial<CalculatorInput>) => void;
  result: FullSolarFeasibilityResult;
  onOpenLeadModal: () => void;
  onOpenReportModal: () => void;
  onBackHome?: () => void;
}

type EngineerStageId = 1 | 2 | 3 | 4 | 5;

const STAGES: Array<{ id: EngineerStageId; titleAr: string; shortAr: string }> = [
  { id: 1, titleAr: 'المعاينة الميدانية والخريطة', shortAr: '1. المعاينة والموقع' },
  { id: 2, titleAr: 'الحسابات الهندسية والبطاريات', shortAr: '2. التحجيم والنظام' },
  { id: 3, titleAr: 'مقارنة القطع والوكلاء بالأردن', shortAr: '3. مقارنة القطع' },
  { id: 4, titleAr: 'جدول الكميات الدقيق (BOQ)', shortAr: '4. المواصفات والـ BOQ' },
  { id: 5, titleAr: 'التراخيص والتنفيذ والتشغيل', shortAr: '5. التنفيذ والتسليم' },
];

const MONTHS_12_AR = [
  'ك2',
  'شباط',
  'آذار',
  'نيسان',
  'أيار',
  'حزيران',
  'تموز',
  'آب',
  'أيلول',
  'ت1',
  'ت2',
  'ك1',
];

export const SolarEngineerWizard: React.FC<SolarEngineerWizardProps> = ({
  input,
  onChangeInput,
  result,
  onOpenLeadModal,
  onOpenReportModal,
  onBackHome,
}) => {
  const [stage, setStage] = useState<EngineerStageId>(1);
  const [show12MonthBills, setShow12MonthBills] = useState(false);
  const [monthly12Kwh, setMonthly12Kwh] = useState<number[]>(() =>
    MONTHS_12_AR.map((_, idx) => {
      const summerBoost = idx >= 5 && idx <= 8 ? 1.25 : idx === 0 || idx === 11 ? 1.1 : 0.85;
      return Math.round((result.monthlyKwh || 800) * summerBoost);
    })
  );

  // Hybrid detailed engineering inputs
  const [criticalLoadKw, setCriticalLoadKw] = useState<number>(3.5);
  const [backupEnergyKwh, setBackupEnergyKwh] = useState<number>(8.5);
  const [autonomyDays, setAutonomyDays] = useState<number>(1.0);
  const [batteryVoltageMode, setBatteryVoltageMode] = useState<'LV' | 'HV'>('LV');

  // Equipment selection state
  const [priority, setPriority] = useState<SelectionPriority>('best_value');
  const [selectedPvId, setSelectedPvId] = useState<string>('jinko_tiger_neo');
  const [selectedInverterId, setSelectedInverterId] = useState<string>('huawei_fusionsolar');
  const [selectedBatteryId, setSelectedBatteryId] = useState<string>('deye_lifepo4');
  const [bomCategoryFilter, setBomCategoryFilter] = useState<
    'all' | 'core' | 'structure' | 'fasteners' | 'electrical_earthing'
  >('all');
  const [checkedQaIds, setCheckedQaIds] = useState<string[]>([
    'segregation',
    'drip_loops',
    'mc4_elevation',
  ]);
  const [copiedBom, setCopiedBom] = useState(false);

  // Weather state (live Open-Meteo synced from map or governorate endpoint)
  const [govWeather, setGovWeather] = useState<SiteWeatherSnapshot | null>(null);

  const roofStructureType: RoofStructureType = input.roofStructureType ?? 'concrete';
  const selectedObstacles: RoofObstacleId[] = input.obstacles ?? ['parapet', 'water_tank'];
  const contractualPhase = input.contractualPhase ?? (result.systemSizeKwp > 5 ? '3_phase' : '1_phase');

  // Auto-fetch weather for active governorate if no map-pinned weather exists yet
  useEffect(() => {
    if (input.siteLocation?.weather) {
      setGovWeather(input.siteLocation.weather);
      return;
    }
    let cancelled = false;
    fetch(
      `/api/solar/weather?lat=${result.governorate.lat}&lng=${result.governorate.lng}`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { weather?: SiteWeatherSnapshot } | null) => {
        if (!cancelled && data?.weather) {
          setGovWeather(data.weather);
        }
      })
      .catch(() => {
        // Fallback smoothly to static baseline
      });
    return () => {
      cancelled = true;
    };
  }, [input.siteLocation?.weather, result.governorate.lat, result.governorate.lng]);

  const activeWeather: SiteWeatherSnapshot = govWeather ?? {
    temperatureC: 23,
    windSpeedKmh: 14,
    humidityPct: 40,
    cloudCoverPct: 8,
    conditionAr: 'صحو مشمس (المرجع المناخي)',
    winterDesignMinTempC: result.governorate.winterMinTempC,
    summerDesignMaxTempC: result.governorate.summerMaxTempC,
    source: 'governorate_baseline',
  };

  // Sync recommended bundle when priority / architecture / sector changes
  const autoBundle = useMemo(
    () =>
      recommendEquipmentBundle({
        sector: input.sector,
        architecture: result.systemArchitecture,
        systemSizeKwp: result.systemSizeKwp,
        priority,
        isCoastalMarine: result.governorate.isCoastalMarine,
      }),
    [
      input.sector,
      result.systemArchitecture,
      result.systemSizeKwp,
      priority,
      result.governorate.isCoastalMarine,
    ]
  );

  const applyPriorityPreset = (nextPriority: SelectionPriority) => {
    setPriority(nextPriority);
    const bundle = recommendEquipmentBundle({
      sector: input.sector,
      architecture: result.systemArchitecture,
      systemSizeKwp: result.systemSizeKwp,
      priority: nextPriority,
      isCoastalMarine: result.governorate.isCoastalMarine,
    });
    setSelectedPvId(bundle.pvModule.id);
    setSelectedInverterId(bundle.inverter.id);
    if (bundle.battery) {
      setSelectedBatteryId(bundle.battery.id);
    }
    onChangeInput({ panelWattage: bundle.pvModule.recommendedWattage as PanelWattage });
  };

  const selectedPv =
    JORDAN_PV_MODULES_CATALOG.find((p) => p.id === selectedPvId) ?? autoBundle.pvModule;
  const selectedInverter =
    JORDAN_INVERTERS_CATALOG.find(
      (i) =>
        i.id === selectedInverterId &&
        i.supportedArchitectures.includes(result.systemArchitecture)
    ) ?? autoBundle.inverter;
  const selectedBattery =
    result.systemArchitecture === 'on_grid'
      ? null
      : JORDAN_BATTERIES_CATALOG.find((b) => b.id === selectedBatteryId) ?? autoBundle.battery;

  // Live Engineering Computations
  const siteTMinC = resolveSiteWinterMinTempC(
    result.governorate,
    input.municipalityAr,
    activeWeather.winterDesignMinTempC
  );

  const effectiveInverterVmax =
    input.inverterMaxDcLimitOverrideV ??
    (result.isThreePhaseSystem
      ? selectedInverter.maxDcInputVoltageV
      : selectedInverter.maxDcInputVoltage1P_V);

  const electricalDesign = useMemo(
    () =>
      calculateDynamicElectricalDesign({
        panelCount: result.panelCount,
        panelWattage: input.panelWattage,
        systemSizeKwp: result.systemSizeKwp,
        inverterCapacityKw: result.inverterCapacityKw,
        isThreePhaseSystem: result.isThreePhaseSystem,
        tMinSiteC: siteTMinC,
        cellSummerMaxTempC: input.cellSummerMaxTempC ?? 65,
        vocStc: selectedPv.vocStc,
        vmpStc: selectedPv.vmpStc,
        betaVocPctPerC: selectedPv.betaVocPctPerC,
        betaVmpPctPerC: selectedPv.betaVmpPctPerC,
        inverterMaxDcLimitOverrideV: effectiveInverterVmax,
        mpptMinV: result.isThreePhaseSystem
          ? selectedInverter.mpptMinV_3P
          : selectedInverter.mpptMinV_1P,
        mpptMaxV: result.isThreePhaseSystem
          ? selectedInverter.mpptMaxV_3P
          : selectedInverter.mpptMaxV_1P,
        dcCableLengthM: result.dcCableLengthM,
        acCableLengthM: result.acCableLengthM,
      }),
    [
      result.panelCount,
      input.panelWattage,
      result.systemSizeKwp,
      result.inverterCapacityKw,
      result.isThreePhaseSystem,
      siteTMinC,
      input.cellSummerMaxTempC,
      selectedPv,
      effectiveInverterVmax,
      selectedInverter,
      result.dcCableLengthM,
      result.acCableLengthM,
    ]
  );

  const windStructural = useMemo(
    () =>
      calculateDynamicWindAndStructural({
        governorate: result.governorate,
        panelCount: result.panelCount,
        tiltDeg: result.tiltDeg,
        roofStructureType,
        mountingType: input.mountingType,
      }),
    [result.governorate, result.panelCount, result.tiltDeg, roofStructureType, input.mountingType]
  );

  const spacingCalc = useMemo(
    () =>
      calculateInterRowSpacing({
        lat: input.siteLocation?.lat ?? result.governorate.lat,
        tiltDeg: result.tiltDeg,
        panelLengthM: selectedPv.panelLengthM,
        obstacles: selectedObstacles,
      }),
    [
      input.siteLocation?.lat,
      result.governorate.lat,
      result.tiltDeg,
      selectedPv.panelLengthM,
      selectedObstacles,
    ]
  );

  const hybridEng = useMemo(
    () =>
      calculateHybridBatteryEngineering({
        criticalPeakLoadKw: criticalLoadKw,
        nightlyOrBackupEnergyKwh: backupEnergyKwh,
        autonomyDays,
        voltageArchitecture: batteryVoltageMode,
        systemSizeKwp: result.systemSizeKwp,
      }),
    [criticalLoadKw, backupEnergyKwh, autonomyDays, batteryVoltageMode, result.systemSizeKwp]
  );

  const bomReport = useMemo(
    () =>
      generateGranularBom({
        systemSizeKwp: result.systemSizeKwp,
        panelCount: result.panelCount,
        panelWattage: input.panelWattage,
        inverterCapacityKw: result.inverterCapacityKw,
        batteryKwh: result.batteryKwh,
        architecture: result.systemArchitecture,
        sector: input.sector,
        roofStructureType,
        governorate: result.governorate,
        tiltDeg: result.tiltDeg,
        stringsCount: electricalDesign.numberOfStrings,
        pvModule: selectedPv,
        inverter: selectedInverter,
        battery: selectedBattery,
        dcCableLengthM: result.dcCableLengthM,
        acCableLengthM: result.acCableLengthM,
        dcCableMm2Override: electricalDesign.dcCableMm2,
        acCableMm2Override: electricalDesign.acCableMm2,
        dcVoltageDropPct: electricalDesign.dcVoltageDropPct,
        acVoltageDropPct: electricalDesign.acVoltageDropPct,
        dcBreakerAmp: electricalDesign.dcBreakerAmp,
        ballastKgPerLeg: windStructural.ballastKgPerLeg,
      }),
    [
      result.systemSizeKwp,
      result.panelCount,
      input.panelWattage,
      result.inverterCapacityKw,
      result.batteryKwh,
      result.systemArchitecture,
      input.sector,
      roofStructureType,
      result.governorate,
      result.tiltDeg,
      electricalDesign,
      windStructural.ballastKgPerLeg,
      result.dcCableLengthM,
      result.acCableLengthM,
      selectedPv,
      selectedInverter,
      selectedBattery,
    ]
  );

  const handleApply12MonthAverage = (nextArr: number[]) => {
    setMonthly12Kwh(nextArr);
    const avg = Math.round(nextArr.reduce((s, v) => s + (v || 0), 0) / 12);
    onChangeInput({ inputMode: 'kwh', monthlyKwh: Math.max(100, avg) });
  };

  const toggleObstacle = (id: RoofObstacleId) => {
    const exists = selectedObstacles.includes(id);
    const next = exists
      ? selectedObstacles.filter((x) => x !== id)
      : [...selectedObstacles, id];
    onChangeInput({ obstacles: next });
  };

  const handleArchitectureSelect = (arch: SystemArchitecture) => {
    if (arch === 'hybrid' || arch === 'off_grid') {
      const targetBattery =
        input.batteryKwh && input.batteryKwh > 0
          ? input.batteryKwh
          : suggestBatteryCapacity(result.monthlyKwh, arch);
      const usable = computeBatteryUsableKwh(targetBattery);
      const selfPct =
        arch === 'off_grid'
          ? 100
          : computeHybridSelfSufficiencyPct(result.monthlyKwh, usable, input.sector);
      onChangeInput({
        systemArchitecture: arch,
        batteryKwh: targetBattery,
        selfConsumptionRatioPct: selfPct,
      });
      if (arch === 'off_grid') {
        setSelectedInverterId('deye_hybrid');
      }
    } else {
      const patternOpt = getHouseholdPatternOption(
        input.householdPattern ?? result.householdPattern
      );
      onChangeInput({
        systemArchitecture: 'on_grid',
        selfConsumptionRatioPct:
          input.sector === 'industrial'
            ? 72
            : input.sector === 'commercial'
              ? 55
              : patternOpt.daytimeSelfConsumptionPct,
      });
    }
  };

  const handleApplyHybridBatterySizing = () => {
    const rounded5 = Math.max(5, Math.round(hybridEng.selectedBankNominalKwh / 5) * 5);
    const usable = computeBatteryUsableKwh(rounded5);
    const selfPct =
      result.systemArchitecture === 'off_grid'
        ? 100
        : computeHybridSelfSufficiencyPct(result.monthlyKwh, usable, input.sector);
    onChangeInput({
      systemArchitecture:
        result.systemArchitecture === 'on_grid' ? 'hybrid' : result.systemArchitecture,
      batteryKwh: rounded5,
      selfConsumptionRatioPct: selfPct,
    });
  };

  const toggleQaItem = (id: string) => {
    setCheckedQaIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleCopyBom = () => {
    const lines = [
      `دراسة مهندس الطاقة الشمسية — شمسنا الأردن`,
      `الموقع: ${result.governorate.nameAr}${
        input.municipalityAr ? ` (${input.municipalityAr})` : ''
      } · شركة التوزيع: ${result.utility.shortName}`,
      `الحجم: ${result.systemSizeKwp} kWp (${result.panelCount} × ${input.panelWattage}W) · العاكس: ${selectedInverter.brand} ${result.inverterCapacityKw} kW`,
      `المواصفات القياسية: ${bomReport.steelGrade} · كابل DC ${bomReport.dcCableMm2}mm² · تأريض ${bomReport.earthingTargetOhm}`,
      `----------------------------------------`,
      ...bomReport.items.map(
        (it) =>
          `${it.lineNo}. ${it.itemNameAr} | الكمية: ${it.quantity} ${it.unitAr} | ${it.specAr} (~${formatJod(it.estimatedTotalJod)} د.أ)`
      ),
      `الإجمالي التقديري للمواد: ${formatJod(bomReport.totalEstimatedMaterialsJod)} دينار أردني`,
    ].join('\n');

    void navigator.clipboard?.writeText(lines);
    setCopiedBom(true);
    setTimeout(() => setCopiedBom(false), 2200);
  };

  const visibleBomItems =
    bomCategoryFilter === 'all'
      ? bomReport.items
      : bomReport.items.filter((i) => i.category === bomCategoryFilter);

  const selectedSectorInfo =
    SECTOR_OPTIONS.find((s) => s.id === input.sector) ?? SECTOR_OPTIONS[0];
  const selectedRoofInfo =
    ROOF_STRUCTURE_OPTIONS.find((r) => r.id === roofStructureType) ??
    ROOF_STRUCTURE_OPTIONS[0];

  const isCAndI =
    input.sector === 'commercial' ||
    input.sector === 'industrial' ||
    result.systemSizeKwp >= 15;

  return (
    <section id="engineering-wizard" className="py-8 sm:py-12 bg-slate-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Header Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-amber-700 mb-1.5">
                <Wrench className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>نظام المهندس المختص لتصميم وتنفيذ الأنظمة الشمسية في الأردن</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                نظام المهندس الشمسي المتكامل (5 مراحل تصميمية)
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
                رحلة المشروع الكاملة من المعاينة الميدانية حتى التشغيل والربط: إدخال بيانات المنشأة والبلدية، تحديد الموقع والطقس عبر خرائط جوجل، حساب المعادلات الهندسية، مقارنة قطع السوق الأردني ووكلائها، وإصدار جدول الكميات (BOQ) وقائمة الفحص الميداني.
              </p>
            </div>

            {onBackHome && (
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start"
              >
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
                <span>العودة للحاسبة السريعة</span>
              </button>
            )}
          </div>

          {/* Live Telemetry Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-4 border-t border-slate-100 text-xs">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div className="text-slate-500">الموقع والتوزيع</div>
              <div className="font-bold text-slate-900 mt-0.5 truncate">
                {result.governorate.nameAr} · {result.utility.shortName}
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div className="text-slate-500">القطاع والمعمارية</div>
              <div className="font-bold text-slate-900 mt-0.5 truncate">
                {selectedSectorInfo.labelAr} ·{' '}
                {result.systemArchitecture === 'on_grid'
                  ? 'On-Grid'
                  : result.systemArchitecture === 'hybrid'
                    ? 'هجين'
                    : 'Off-Grid'}
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div className="text-slate-500">القدرة التصميمية (P_DC)</div>
              <div className="font-mono-num font-extrabold text-amber-700 text-sm mt-0.5">
                {formatNumber(result.systemSizeKwp, 1)} kWp ({result.panelCount} لوح)
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div className="text-slate-500">المعدات والبراغي</div>
              <div className="font-mono-num font-bold text-slate-900 mt-0.5 truncate">
                {selectedPv.brand} · {bomReport.steelGrade === 'SS 316 Marine Grade' ? 'SS316' : 'SS304'}
              </div>
            </div>
            <div className="bg-slate-900 text-white rounded-xl p-3 col-span-2 sm:col-span-1">
              <div className="text-slate-300">إجمالي المواد التقديري</div>
              <div className="font-mono-num font-extrabold text-amber-400 text-sm mt-0.5">
                {formatJod(bomReport.totalEstimatedMaterialsJod)} د.أ
              </div>
            </div>
          </div>

          {/* 5-Stage Stepper Navigation */}
          <div
            role="tablist"
            aria-label="مراحل عمل مهندس الطاقة الشمسية"
            className="flex items-center gap-2 overflow-x-auto pb-1"
          >
            {STAGES.map((s) => {
              const active = stage === s.id;
              const completed = stage > s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStage(s.id)}
                  className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : completed
                        ? 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  {completed && <Check className="w-3.5 h-3.5 text-emerald-700" />}
                  <span>{s.shortAr}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* =================================================================== */}
        {/* STAGE 1: SITE SURVEY, FACILITY PROFILE, MUNICIPALITY, GOOGLE MAPS & WEATHER */}
        {/* =================================================================== */}
        {stage === 1 && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Facility & Consumption Intake */}
              <div className="lg:col-span-5 space-y-5">
                {/* 1.1 Facility Sector */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center gap-2 font-display font-bold text-base text-slate-900">
                    <Building2 className="w-4 h-4 text-amber-600" />
                    <span>1. تصنيف المنشأة والشريحة الكهربائية</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {SECTOR_OPTIONS.map((sec) => {
                      const active = input.sector === sec.id;
                      return (
                        <button
                          key={sec.id}
                          type="button"
                          onClick={() => {
                            const patternOpt = getHouseholdPatternOption(
                              input.householdPattern ?? result.householdPattern
                            );
                            onChangeInput({
                              sector: sec.id as SectorType,
                              selfConsumptionRatioPct:
                                sec.id === 'industrial'
                                  ? 72
                                  : sec.id === 'commercial'
                                    ? 55
                                    : patternOpt.daytimeSelfConsumptionPct,
                            });
                          }}
                          className={`text-right p-3 rounded-xl border transition-all cursor-pointer ${
                            active
                              ? 'bg-amber-50 border-amber-500 text-slate-950'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs sm:text-sm font-bold flex items-center gap-1.5">
                              {sec.id === 'industrial' ? (
                                <Factory className="w-3.5 h-3.5 text-amber-700" />
                              ) : sec.id === 'commercial' ? (
                                <Building2 className="w-3.5 h-3.5 text-amber-700" />
                              ) : (
                                <Home className="w-3.5 h-3.5 text-amber-700" />
                              )}
                              {sec.labelAr}
                            </span>
                            {active && <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" />}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                            {sec.shortDescAr}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 1.2 Governorate, Municipality & Distribution Company */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 font-display font-bold text-base text-slate-900">
                      <MapPin className="w-4 h-4 text-amber-600" />
                      <span>2. المحافظة، البلدية وشركة التوزيع</span>
                    </div>
                    <span className="font-mono-num text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                      {result.utility.shortName}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        المحافظة
                      </label>
                      <select
                        value={input.governorateId}
                        onChange={(e) => {
                          const gov = JORDAN_GOVERNORATES.find((g) => g.id === e.target.value);
                          onChangeInput({
                            governorateId: e.target.value,
                            municipalityAr: gov?.municipalitiesAr[0] ?? '',
                          });
                        }}
                        className="w-full px-3 py-2.5 text-xs sm:text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-600"
                      >
                        {JORDAN_GOVERNORATES.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.nameAr} ({g.utilityId} · PSH {g.psh})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        البلدية / اللواء التابع له المكان
                      </label>
                      <select
                        value={
                          result.governorate.municipalitiesAr.includes(input.municipalityAr || '')
                            ? input.municipalityAr
                            : '__custom'
                        }
                        onChange={(e) => {
                          if (e.target.value !== '__custom') {
                            onChangeInput({ municipalityAr: e.target.value });
                          }
                        }}
                        className="w-full px-3 py-2.5 text-xs sm:text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-600"
                      >
                        {result.governorate.municipalitiesAr.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                        <option value="__custom">تحديد يدوي / من الخريطة</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      اسم الحي / الشارع / البلدية التفصيلي
                    </label>
                    <input
                      type="text"
                      value={input.municipalityAr ?? ''}
                      onChange={(e) => onChangeInput({ municipalityAr: e.target.value })}
                      placeholder={`مثال: ${result.governorate.municipalitiesAr[0]}`}
                      className="w-full px-3.5 py-2 text-xs sm:text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-600"
                    />
                  </div>

                  <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3 leading-relaxed">
                    الشركة المختصة: <strong className="text-slate-900">{result.utility.nameAr} ({result.utility.shortName})</strong> — مدة الموافقة والربط المتوقعة:{' '}
                    <span className="font-semibold text-slate-900">{result.utility.connectionTimeline}</span> وفق تعليمات صافي الفوترة (EMRC).
                  </p>
                </div>

                {/* 1.3 Consumption & Contractual Phase */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-display font-bold text-base text-slate-900">
                      <Zap className="w-4 h-4 text-amber-600" />
                      <span>3. تحليل الفواتير والقدرة التعاقدية</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShow12MonthBills((p) => !p)}
                      className="text-xs font-bold text-amber-700 hover:text-amber-900 underline cursor-pointer whitespace-nowrap"
                    >
                      {show12MonthBills ? 'إخفاء جدول 12 شهراً' : 'إدخال فواتير 12 شهراً'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {input.inputMode === 'bill'
                          ? 'متوسط الفاتورة الشهرية (د.أ)'
                          : 'متوسط الاستهلاك الشهري (kWh)'}
                      </label>
                      <input
                        type="number"
                        min={10}
                        max={50000}
                        value={input.inputMode === 'bill' ? input.monthlyBillJod : input.monthlyKwh}
                        onChange={(e) => {
                          const v = Math.max(0, Number(e.target.value) || 0);
                          onChangeInput(
                            input.inputMode === 'bill' ? { monthlyBillJod: v } : { monthlyKwh: v }
                          );
                        }}
                        className="w-full px-3 py-2 text-sm font-mono-num font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        طريقة الإدخال
                      </label>
                      <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
                        <button
                          type="button"
                          onClick={() =>
                            onChangeInput({
                              inputMode: 'bill',
                              monthlyBillJod: Math.round(result.monthlyBillJod),
                            })
                          }
                          className={`py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                            input.inputMode === 'bill' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                          }`}
                        >
                          دينار
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onChangeInput({
                              inputMode: 'kwh',
                              monthlyKwh: result.monthlyKwh,
                            })
                          }
                          className={`py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${
                            input.inputMode === 'kwh' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                          }`}
                        >
                          kWh
                        </button>
                      </div>
                    </div>
                  </div>

                  {show12MonthBills && (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
                      <div className="text-[11px] font-bold text-slate-700">
                        أدخل استهلاك الـ 12 شهراً الماضية (kWh/شهر) لحساب المتوسط السنوي الدقيق:
                      </div>
                      <div className="grid grid-cols-4 gap-2">
                        {MONTHS_12_AR.map((mName, idx) => (
                          <div key={mName}>
                            <label className="block text-[10px] text-slate-500 mb-0.5">
                              {mName}
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={monthly12Kwh[idx]}
                              onChange={(e) => {
                                const next = [...monthly12Kwh];
                                next[idx] = Math.max(0, Number(e.target.value) || 0);
                                handleApply12MonthAverage(next);
                              }}
                              className="w-full px-2 py-1 text-xs font-mono-num text-slate-900 bg-white border border-slate-200 rounded-lg"
                            />
                          </div>
                        ))}
                      </div>
                      <div className="text-[11px] text-emerald-800 font-semibold">
                        المتوسط الشهري المحسوب: <span className="font-mono-num">{result.monthlyKwh} kWh</span>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      القدرة التعاقدية للعداد الحالي
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          { id: '1_phase', label: 'عداد 1 فاز (حد أقصى 3.6–5 kW)' },
                          { id: '3_phase', label: 'عداد 3 فاز (حتى 110+ kW)' },
                        ] as const
                      ).map((ph) => {
                        const active = contractualPhase === ph.id;
                        return (
                          <button
                            key={ph.id}
                            type="button"
                            onClick={() => onChangeInput({ contractualPhase: ph.id })}
                            className={`py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                              active
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            {ph.label}
                          </button>
                        );
                      })}
                    </div>
                    {contractualPhase === '1_phase' && result.systemSizeKwp > 5 && (
                      <div className="mt-2 flex items-start gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>
                          حجم النظام المحسوب ({result.systemSizeKwp} kWp) يتجاوز حد 1 فاز (5 kW) لدى {result.utility.shortName}؛ يتطلب تقديم طلب ترقية العداد إلى 3 فاز قبل التركيب.
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Household Consumption Pattern + Peak Period Selectors + Solar Water Heater Toggle */}
                  <div className="space-y-3">
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-3">
                      <fieldset className="space-y-2">
                        <legend className="text-xs font-bold text-slate-900 px-1">
                          ما هو النمط الأغلب في منزلك؟
                        </legend>
                        <div
                          className="grid grid-cols-1 sm:grid-cols-2 gap-1.5"
                          role="radiogroup"
                          aria-label="ما هو النمط الأغلب في منزلك؟"
                        >
                          {HOUSEHOLD_CONSUMPTION_PATTERNS.map((pattern, idx) => {
                            const checked = result.householdPattern === pattern.id;
                            const spanLast = idx === HOUSEHOLD_CONSUMPTION_PATTERNS.length - 1;
                            return (
                              <label
                                key={pattern.id}
                                className={`min-h-[44px] w-full text-right px-3 py-2 rounded-lg border text-xs transition-all cursor-pointer flex items-center justify-between gap-2 ${
                                  spanLast ? 'sm:col-span-2' : ''
                                } ${
                                  checked
                                    ? 'bg-amber-50 border-amber-500 text-slate-950 font-bold'
                                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                                }`}
                              >
                                <span className="flex items-center gap-2 min-w-0">
                                  <input
                                    type="radio"
                                    name="wizard-household-pattern"
                                    value={pattern.id}
                                    checked={checked}
                                    onChange={() => {
                                      const opt = getHouseholdPatternOption(pattern.id);
                                      const activePeak =
                                        input.peakConsumptionPeriod ?? result.peakConsumptionPeriod;
                                      onChangeInput({
                                        householdPattern: pattern.id as HouseholdConsumptionPatternId,
                                        loadProfileId:
                                          input.sector === 'industrial' || input.sector === 'commercial'
                                            ? 'commercial_workshop'
                                            : opt.mappedLoadProfileId,
                                        selfConsumptionRatioPct:
                                          input.sector === 'industrial'
                                            ? 82
                                            : resolveEffectivePatternDaytimePct(
                                                pattern.id,
                                                activePeak
                                              ),
                                      });
                                    }}
                                    className="h-4 w-4 accent-amber-600 shrink-0 cursor-pointer"
                                  />
                                  <span className="min-w-0">
                                    <span className="block font-bold text-slate-900">{pattern.labelAr}</span>
                                    <span className="block text-[11px] font-normal text-slate-600">
                                      {pattern.subtitleAr}
                                    </span>
                                  </span>
                                </span>
                                {checked && (
                                  <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                                )}
                              </label>
                            );
                          })}
                        </div>
                      </fieldset>

                      <fieldset className="space-y-2">
                        <legend className="text-xs font-bold text-slate-900 px-1">
                          ما هي الفترة الأكثر استهلاكاً للكهرباء؟
                        </legend>
                        <div
                          className="grid grid-cols-2 sm:grid-cols-5 gap-1.5"
                          role="radiogroup"
                          aria-label="ما هي الفترة الأكثر استهلاكاً للكهرباء؟"
                        >
                          {PEAK_CONSUMPTION_PERIODS.map((period) => {
                            const activePeak =
                              result.peakConsumptionPeriod ?? input.peakConsumptionPeriod;
                            const checked = activePeak === period.id;
                            return (
                              <label
                                key={period.id}
                                className={`min-h-[44px] px-2 py-1.5 rounded-lg border text-center text-xs transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                                  checked
                                    ? 'bg-slate-900 text-white border-slate-900'
                                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                                }`}
                              >
                                <input
                                  type="radio"
                                  name="wizard-peak-consumption-period"
                                  value={period.id}
                                  checked={checked}
                                  onChange={() => {
                                    const activePattern =
                                      input.householdPattern ?? result.householdPattern;
                                    onChangeInput({
                                      peakConsumptionPeriod: period.id as PeakConsumptionPeriodId,
                                      selfConsumptionRatioPct:
                                        input.sector === 'industrial'
                                          ? 82
                                          : resolveEffectivePatternDaytimePct(
                                              activePattern,
                                              period.id
                                            ),
                                    });
                                  }}
                                  className="sr-only"
                                />
                                <span className="font-extrabold">{period.labelAr}</span>
                                <span
                                  className={`text-[10px] font-mono-num tabular-nums ${
                                    checked ? 'text-amber-300' : 'text-slate-500'
                                  }`}
                                >
                                  {period.timeWindowAr}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                        {(result.peakConsumptionPeriod ?? input.peakConsumptionPeriod) && (
                          <p className="text-[11px] text-slate-600 leading-relaxed">
                            {
                              getPeakConsumptionPeriodOption(
                                result.peakConsumptionPeriod ?? input.peakConsumptionPeriod
                              ).solarOverlapHintAr
                            }
                          </p>
                        )}
                      </fieldset>

                      <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-num tabular-nums">
                        <span>
                          نهاري مباشر: <strong className="text-emerald-800">{formatJod(result.monthlyDaytimeDirectKwh)} kWh</strong>
                        </span>
                        <span>
                          ليلي / شبكة: <strong className="text-slate-900">{formatJod(result.monthlyNighttimeOrGridKwh)} kWh</strong>
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        {NET_BILLING_PATTERN_WHY_NOTE_AR}
                      </p>
                      <div className="bg-amber-50/80 border border-amber-200 rounded-lg p-2.5 text-[11px] text-amber-950 font-medium leading-relaxed">
                        {result.dynamicEngineeringRecommendation.bodyAr}
                      </div>
                    </div>

                    {(() => {
                      const usesSolarHeater =
                        input.waterHeaterType !== 'electric_heater' && !input.daytimeHeaterOrPump;
                      const toggleSolarHeater = (nextUsesSolar: boolean) => {
                        onChangeInput({
                          waterHeaterType: nextUsesSolar ? 'solar_heater' : 'electric_heater',
                          daytimeHeaterOrPump: !nextUsesSolar,
                        });
                      };

                      return (
                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                          <div className="flex items-center justify-between gap-3 text-xs">
                            <label
                              htmlFor="wizard-solar-water-heater-toggle"
                              className="font-bold text-slate-900 cursor-pointer"
                            >
                              هل تستخدم سخاناً شمسياً؟
                            </label>
                            <div className="flex items-center gap-2 shrink-0">
                              <span
                                className={`text-[11px] font-bold ${
                                  !usesSolarHeater ? 'text-emerald-700' : 'text-slate-600'
                                }`}
                              >
                                {usesSolarHeater ? 'نعم (سخان شمسي)' : 'لا (سخان كهربائي)'}
                              </span>
                              <button
                                id="wizard-solar-water-heater-toggle"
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
                          <p className="text-[11px] text-slate-600 leading-relaxed">
                            {LOAD_PROFILE_STUDY_DISCLAIMER_AR}
                          </p>
                        </div>
                      );
                    })()}
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        مسافة كابل DC (متر)
                      </label>
                      <input
                        type="number"
                        min={5}
                        max={200}
                        value={result.dcCableLengthM}
                        onChange={(e) =>
                          onChangeInput({ dcCableLengthM: Math.max(5, Number(e.target.value) || 5) })
                        }
                        className="w-full px-3 py-1.5 text-xs font-mono-num font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        مسافة كابل AC (متر)
                      </label>
                      <input
                        type="number"
                        min={3}
                        max={250}
                        value={result.acCableLengthM}
                        onChange={(e) =>
                          onChangeInput({ acCableLengthM: Math.max(3, Number(e.target.value) || 3) })
                        }
                        className="w-full px-3 py-1.5 text-xs font-mono-num font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>
                </div>

                {/* 1.4 Roof Structure & Obstacles */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center gap-2 font-display font-bold text-base text-slate-900">
                    <Layers className="w-4 h-4 text-amber-600" />
                    <span>4. نوع السطح والعوائق الميدانية</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {ROOF_STRUCTURE_OPTIONS.map((rt) => {
                      const active = roofStructureType === rt.id;
                      return (
                        <button
                          key={rt.id}
                          type="button"
                          onClick={() =>
                            onChangeInput({
                              roofStructureType: rt.id,
                              mountingType: rt.id === 'ground' ? 'elevated' : input.mountingType,
                            })
                          }
                          className={`text-right p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                            active
                              ? 'bg-amber-50 border-amber-500 text-slate-950 font-bold'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          <div>{rt.labelAr}</div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs space-y-1 text-slate-700">
                    <div className="font-bold text-slate-900">مواصفة الهيكل والعزل لهذا السطح:</div>
                    <p>{selectedRoofInfo.structureSpecAr}</p>
                    <p className="text-slate-600">{selectedRoofInfo.waterproofingNoteAr}</p>
                  </div>

                  <div>
                    <div className="text-xs font-bold text-slate-700 mb-2">
                      عوائق السطح (لحساب الارتداد وتجنب التظليل الشتوي):
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {ROOF_OBSTACLE_OPTIONS.map((ob) => {
                        const checked = selectedObstacles.includes(ob.id);
                        return (
                          <button
                            key={ob.id}
                            type="button"
                            onClick={() => toggleObstacle(ob.id)}
                            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs cursor-pointer text-right ${
                              checked
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <span className="truncate">{ob.labelAr}</span>
                            <span className="font-mono-num text-[11px] opacity-80 shrink-0">
                              {ob.typicalHeightM}م
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Live Weather + Google Maps GIS Analyzer */}
              <div className="lg:col-span-7 space-y-5">
                {/* Live Weather & Meteorological Design Conditions Card */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-display font-bold text-base text-slate-900">
                      <CloudSun className="w-4 h-4 text-amber-600" />
                      <span>الطقس المحلي ومعطيات التصميم المناخية للموقع</span>
                    </div>
                    <span className="text-[11px] font-mono-num text-slate-500">
                      {activeWeather.source === 'live_open_meteo'
                        ? 'بيانات طقس حية للموقع'
                        : 'المرجع المناخي للمحافظة'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                      <div className="text-slate-500 flex items-center gap-1">
                        <Sun className="w-3.5 h-3.5 text-amber-600" />
                        <span>الحرارة الحالية</span>
                      </div>
                      <div className="font-mono-num font-extrabold text-base text-slate-900 mt-1">
                        {activeWeather.temperatureC}°C
                      </div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        {activeWeather.conditionAr}
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                      <div className="text-slate-500 flex items-center gap-1">
                        <ThermometerSnowflake className="w-3.5 h-3.5 text-sky-600" />
                        <span>أدنى حرارة شتاءً (T_min)</span>
                      </div>
                      <div className="font-mono-num font-extrabold text-base text-sky-800 mt-1">
                        {activeWeather.winterDesignMinTempC}°C
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        تُستخدم لفحص Voc الأقصى
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                      <div className="text-slate-500 flex items-center gap-1">
                        <Wind className="w-3.5 h-3.5 text-slate-600" />
                        <span>حمل الرياح التصميمي</span>
                      </div>
                      <div className="font-mono-num font-extrabold text-base text-slate-900 mt-1">
                        {result.governorate.designWindKmh} كم/س
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        الرياح الحالية: {activeWeather.windSpeedKmh} كم/س
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                      <div className="text-slate-500">المساحة المطلوبة للنظام</div>
                      <div className="font-mono-num font-extrabold text-base text-emerald-700 mt-1">
                        {result.requiredAreaM2} م²
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {result.availableRoofAreaM2
                          ? `المتاح: ${result.availableRoofAreaM2} م²`
                          : 'حدد المساحة من الخريطة'}
                      </div>
                    </div>
                  </div>

                  {result.governorate.isCoastalMarine && (
                    <div className="flex items-start gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-3">
                      <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                      <span>
                        تنبيه هندسي تلقائي لمنطقة العقبة: ارتفاع الرطوبة والملوحة يتطلب ترقية البراغي والمرابط تلقائياً إلى <strong>SS 316 Marine Grade</strong> واستخدام هياكل ألمنيوم مؤكسد أو HDG سماكة عالية.
                      </span>
                    </div>
                  )}
                </div>

                {/* Embedded Google Maps Site Survey */}
                <Suspense
                  fallback={
                    <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-600">
                      جاري تحميل خريطة المسح الميداني وتحديد الإحداثيات...
                    </div>
                  }
                >
                  <RoofSolarMapAnalyzer
                    embedded={true}
                    input={input}
                    onChangeInput={onChangeInput}
                    result={result}
                  />
                </Suspense>
              </div>
            </div>

            {/* Stage 1.5: Interactive Dual 2D/3D Roof Shading & Sun-Path Simulator */}
            <div id="engineer-shading-sim" className="pt-2 scroll-mt-20">
              <Suspense
                fallback={
                  <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-600">
                    جاري تحميل محاكي الظلال ثنائي وثلاثي الأبعاد...
                  </div>
                }
              >
                <RoofShadingSimulator
                  input={input}
                  result={result}
                  onChangeInput={onChangeInput}
                  compactHeader={true}
                />
              </Suspense>
            </div>

            {/* Stage 1.6: Recharts GHI & PSH Comparison Across All 12 Governorates */}
            <GovernorateGhiPshComparisonChart
              selectedGovernorateId={input.governorateId}
              onSelectGovernorate={(govId) => {
                const gov = JORDAN_GOVERNORATES.find((g) => g.id === govId);
                onChangeInput({
                  governorateId: govId,
                  municipalityAr: gov?.municipalitiesAr[0] ?? '',
                });
              }}
            />
          </div>
        )}

        {/* =================================================================== */}
        {/* STAGE 2: ENGINEERING SIZING EQUATIONS, SOFTWARE STANDARDS & HYBRID/OFF-GRID */}
        {/* =================================================================== */}
        {stage === 2 && (
          <div className="space-y-6">
            {/* 2.1 Core Sizing Equations Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Equation 1: P_DC */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                <div className="text-xs font-bold text-amber-700">المعادلة 1 · تحجيم القدرة الشمسية</div>
                <h3 className="font-display font-extrabold text-base text-slate-900">
                  القدرة المطلوبة بالتيار المستمر (P_DC)
                </h3>
                <div
                  dir="ltr"
                  className="bg-slate-900 text-amber-300 font-mono-num text-xs sm:text-sm rounded-xl p-3 text-center"
                >
                  P_DC (kWp) = E_daily / (PSH × PR)
                </div>
                <div className="text-xs text-slate-700 space-y-1.5 pt-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">الاستهلاك اليومي المستهدف (E_daily):</span>
                    <strong className="font-mono-num">
                      {formatNumber((result.monthlyKwh * (result.coverageTargetPct / 100)) / 30, 1)} kWh/day
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">ساعات الذروة ({result.governorate.nameAr} · PVGIS 5.3):</span>
                    <strong className="font-mono-num">{result.governorate.psh} ساعة/يوم</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">معامل الأداء Performance Ratio (PR):</span>
                    <strong className="font-mono-num text-emerald-700">
                      {Math.round(result.performanceRatio * 100)}% ({result.performanceRatio} · قياسي 75%–80%)
                    </strong>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-500">فواقد الظلال المعتمدة (2D/3D):</span>
                    <div className="flex items-center gap-2">
                      <strong className="font-mono-num text-amber-800">{result.shadingLossPct}%</strong>
                      <button
                        type="button"
                        onClick={() => {
                          setStage(1);
                          setTimeout(() => {
                            document
                              .getElementById('engineer-shading-sim')
                              ?.scrollIntoView({ behavior: 'smooth' });
                          }, 80);
                        }}
                        className="text-[11px] font-semibold text-amber-700 hover:text-amber-900 underline cursor-pointer"
                      >
                        تعديل
                      </button>
                    </div>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">فقدان الحرارة الصيفية (65°C):</span>
                    <strong className="font-mono-num text-amber-700">
                      -{result.thermalPrBreakdown.summerPeakThermalLossPct}%
                    </strong>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-100 text-sm">
                    <span className="font-bold text-slate-900">حجم النظام المحسوب:</span>
                    <strong className="font-mono-num text-emerald-700">
                      {result.systemSizeKwp} kWp ({result.panelCount} × {input.panelWattage}W)
                    </strong>
                  </div>
                </div>
              </div>

              {/* Equation 2: Cold Voc + Hot MPPT + IEC Cable Check */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                <div className="text-xs font-bold text-sky-700">المعادلة 2 · فحص Voc البارد و MPPT الصيفي</div>
                <h3 className="font-display font-extrabold text-base text-slate-900">
                  جهد الدائرة المفتوحة ونافذة MPPT
                </h3>
                <div
                  dir="ltr"
                  className="bg-slate-900 text-sky-300 font-mono-num text-xs rounded-xl p-3 text-center"
                >
                  Voc,max = Voc,STC × [1 + β × (T_min − 25)]
                </div>
                {(!electricalDesign.isWithinInverterVocLimit || electricalDesign.vocAlertAr) && (
                  <div className="bg-rose-50 border border-rose-400 text-rose-900 rounded-lg p-2.5 text-[11px] font-semibold">
                    {electricalDesign.vocAlertAr}
                  </div>
                )}
                <div className="text-xs text-slate-700 space-y-1.5 pt-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">أدنى حرارة تصميم ({result.governorate.nameAr}):</span>
                    <strong className="font-mono-num">{electricalDesign.tMinSiteC}°C</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">توزيع السلاسل والجهد الشتوي:</span>
                    <strong
                      className={`font-mono-num ${
                        electricalDesign.isWithinInverterVocLimit ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {electricalDesign.numberOfStrings}×{electricalDesign.recommendedPanelsPerString} · {electricalDesign.totalStringVocColdV}V / {electricalDesign.inverterMaxDcLimitV}V
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">جهد MPPT صيفاً (65°C):</span>
                    <strong
                      className={`font-mono-num ${
                        electricalDesign.isWithinMpptWindow ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {electricalDesign.totalStringVmpHotV}V ({electricalDesign.mpptMinV}–{electricalDesign.mpptMaxV}V)
                    </strong>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-100 text-xs">
                    <span className="font-bold text-slate-900">هبوط الجهد IEC 60364:</span>
                    <strong className="font-mono-num text-slate-900">
                      DC {electricalDesign.dcCableMm2}mm² ({electricalDesign.dcVoltageDropPct}%) · AC {electricalDesign.acCableMm2}mm² ({electricalDesign.acVoltageDropPct}%)
                    </strong>
                  </div>
                </div>
              </div>

              {/* Equation 3: Winter Solstice Inter-row Spacing & Obstacles */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                <div className="text-xs font-bold text-emerald-700">المعادلة 3 · التباعد وارتدادات الظل</div>
                <h3 className="font-display font-extrabold text-base text-slate-900">
                  مسافة التباعد الشتوي (21 ديسمبر)
                </h3>
                <div
                  dir="ltr"
                  className="bg-slate-900 text-emerald-300 font-mono-num text-xs rounded-xl p-3 text-center"
                >
                  D = L·sin(θ) / tan(α_winter {spacingCalc.winterSunElevDeg}°)
                </div>
                <div className="text-xs text-slate-700 space-y-1.5 pt-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">زاوية الشمس ظهراً (21 كانون الأول):</span>
                    <strong className="font-mono-num">{spacingCalc.winterSunElevDeg}°</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">الفراغ الصافي بين الصفوف (Gap):</span>
                    <strong className="font-mono-num">{spacingCalc.recommendedClearGapM} متر</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">خطوة الصف الكاملة (Row Pitch):</span>
                    <strong className="font-mono-num">{spacingCalc.rowPitchM} متر</strong>
                  </div>
                  {spacingCalc.obstacleSetbacks.length > 0 && (
                    <div className="pt-2 border-t border-slate-100 space-y-1">
                      <span className="font-bold text-slate-900 block">ارتداد العوائق (1.8×H):</span>
                      {spacingCalc.obstacleSetbacks.map((ob) => (
                        <div key={ob.id} className="flex justify-between text-[11px]">
                          <span className="text-slate-600 truncate">{ob.labelAr}</span>
                          <strong className="font-mono-num text-amber-800 shrink-0">
                            ≥ {ob.recommendedSetbackM} م
                          </strong>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Stage 2.1B: Recharts Summer Temperature Coefficient Impact Across All 12 Governorates */}
            <TemperatureCoefficientSummerChart
              selectedGovernorateId={input.governorateId}
              activeTempCoeffPctPerC={selectedPv.betaPmaxPctPerC}
              onSelectGovernorate={(govId) => {
                const gov = JORDAN_GOVERNORATES.find((g) => g.id === govId);
                onChangeInput({
                  governorateId: govId,
                  municipalityAr: gov?.municipalitiesAr[0] ?? '',
                });
              }}
            />

            {/* Smart Net Billing Sizing Rule + Software Suite */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display font-bold text-base text-slate-900">
                    قاعدة التحجيم الذكية في صافي الفوترة (EMRC) والبرمجيات المعتمدة
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    أعلى عائد مالي يتحقق بتغطية 80%–95% من الاستهلاك وترحيل الأحمال الثقيلة إلى (10 ص – 3 عصراً) بدلاً من التصدير بسعر مخفض.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {[85, 95, 100].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => onChangeInput({ coverageTargetPct: pct })}
                      className={`px-3 py-1.5 text-xs font-mono-num font-bold rounded-lg border cursor-pointer ${
                        result.coverageTargetPct === pct
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      تغطية {pct}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                {[
                  {
                    name: 'PVsyst',
                    role: 'محاكاة الإنتاجية (PR)، الفواقد الحرارية، وتوافق جهد السلاسل.',
                  },
                  {
                    name: 'SketchUp + Skelion',
                    role: 'نمذجة المبنى 3D وحساب حركة الظلال السنوية من الستارة والخزانات.',
                  },
                  {
                    name: 'AutoCAD (2D/3D)',
                    role: 'إعداد مخطط SLD و Shop Drawings لنقابة المهندسين وشركة الكهرباء.',
                  },
                  {
                    name: 'STAAD.Pro / Robot',
                    role: `التحقق الإنشائي للهياكل على سرعة رياح ${result.governorate.designWindKmh} كم/ساعة.`,
                  },
                ].map((sw) => (
                  <div
                    key={sw.name}
                    className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1"
                  >
                    <div className="font-mono-num font-extrabold text-slate-900 flex items-center gap-1.5">
                      <Cpu className="w-3.5 h-3.5 text-amber-600" />
                      <span>{sw.name}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{sw.role}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* 2.15 Industrial & Commercial Power Factor Correction (PFC) Calculator */}
            <PowerFactorSubCalculator
              defaultLoadKw={Math.max(
                15,
                Math.round(Math.max(result.systemSizeKwp * 1.25, result.monthlyKwh / 250))
              )}
              monthlyBillJod={result.monthlyBillJod}
              isIndustrialOrCommercial={
                input.sector === 'industrial' ||
                input.sector === 'commercial' ||
                result.systemSizeKwp >= 10
              }
              systemSizeKwp={result.systemSizeKwp}
            />

            {/* 2.2 System Architecture Selector: On-Grid vs Hybrid vs Off-Grid */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
              <div>
                <h3 className="font-display font-extrabold text-lg text-slate-900">
                  تأكيد نوع النظام المطلوب وهندسة البطاريات
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  اختر المعمارية الأنسب لحالة المنشأة: متصل بالشبكة لتحقيق أسرع استرداد، هجين لتشغيل الطوارئ وتعظيم الاستهلاك الذاتي، أو مستقل تماماً (Off-Grid).
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(
                  [
                    {
                      id: 'on_grid',
                      title: 'متصل بالشبكة (On-Grid)',
                      sub: 'الأعلى جدوى مالية بدون بطاريات',
                      points: [
                        `1 فاز (3.6–5 kW) أو 3 فاز Multi-MPPT`,
                        `تكلفة تقديرية: ${formatJod(result.onGridComparison.onGridCostAvgJod)} د.أ`,
                        `فترة الاسترداد: ${result.onGridComparison.onGridPaybackYears} سنة`,
                      ],
                    },
                    {
                      id: 'hybrid',
                      title: 'هجين مع بطاريات LiFePO4 (Hybrid)',
                      sub: 'تحويل فوري < 10ms وتخزين الفائض',
                      points: [
                        'فصل الأحمال الحرجة عن الثقيلة + لوحة ATS/Bypass',
                        `تكلفة تقديرية: ${formatJod(result.onGridComparison.hybridCostAvgJod)} د.أ`,
                        `استقلالية ذاتية: ${result.onGridComparison.hybridSelfSufficiencyPct}%`,
                      ],
                    },
                    {
                      id: 'off_grid',
                      title: 'مستقل تماماً عن الشبكة (Off-Grid)',
                      sub: 'للمزارع والمواقع خارج تغطية الشبكة',
                      points: [
                        'تشغيل ذاتي 100% بدون ربط شركة الكهرباء',
                        'بنك بطاريات LiFePO4 للاستقلالية الليلية',
                        'إلغاء رسوم الترقية لـ 3 فاز وموافقات التصدير',
                      ],
                    },
                  ] as const
                ).map((arch) => {
                  const active = result.systemArchitecture === arch.id;
                  return (
                    <button
                      key={arch.id}
                      type="button"
                      onClick={() => handleArchitectureSelect(arch.id)}
                      className={`text-right p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                        active
                          ? 'bg-amber-50/70 border-amber-500 text-slate-950'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-extrabold text-sm text-slate-900">
                            {arch.title}
                          </span>
                          {active && <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" />}
                        </div>
                        <div className="text-xs text-amber-800 font-semibold mt-0.5">{arch.sub}</div>
                        <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
                          {arch.points.map((pt) => (
                            <li key={pt} className="flex items-start gap-1.5">
                              <span className="text-amber-600 font-bold">•</span>
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Detailed Hybrid & Battery C-Rate / Load Segregation / ATS Workbench */}
              {(result.systemArchitecture === 'hybrid' || result.systemArchitecture === 'off_grid') && (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 font-display font-bold text-base text-slate-900">
                      <BatteryCharging className="w-5 h-5 text-amber-600" />
                      <span>هندسة البطاريات (LiFePO4)، فحص C-Rate، وفصل الأحمال الحرجة</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleApplyHybridBatterySizing}
                      className="px-3.5 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl cursor-pointer whitespace-nowrap"
                    >
                      اعتماد السعة المقترحة ({Math.max(5, Math.round(hybridEng.selectedBankNominalKwh / 5) * 5)} kWh)
                    </button>
                  </div>

                  {/* Inputs for Critical Load, Backup Energy & Autonomy */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        القدرة اللحظية القصوى للأحمال الحرجة (P_critical kW)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={30}
                        step={0.5}
                        value={criticalLoadKw}
                        onChange={(e) => setCriticalLoadKw(Math.max(1, Number(e.target.value) || 1))}
                        className="w-full px-3 py-2 text-sm font-mono-num font-bold bg-white border border-slate-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        الاستهلاك الليلي / الطارئ المطلوب (E_backup kWh)
                      </label>
                      <input
                        type="number"
                        min={2}
                        max={100}
                        step={0.5}
                        value={backupEnergyKwh}
                        onChange={(e) => setBackupEnergyKwh(Math.max(1, Number(e.target.value) || 2))}
                        className="w-full px-3 py-2 text-sm font-mono-num font-bold bg-white border border-slate-300 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        معامل الاستقلالية (N_autonomy بالأيام)
                      </label>
                      <select
                        value={autonomyDays}
                        onChange={(e) => setAutonomyDays(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm font-mono-num font-bold bg-white border border-slate-300 rounded-xl"
                      >
                        <option value={0.5}>0.5 يوم (ليلي فقط)</option>
                        <option value={1}>1.0 يوم (قياسي للأردن)</option>
                        <option value={1.5}>1.5 يوم (شتاء طويل / Off-Grid)</option>
                        <option value={2}>2.0 يوم (استقلالية كاملة)</option>
                      </select>
                    </div>
                  </div>

                  {/* Voltage Architecture Toggle: LV (48V) vs HV (150-800V) */}
                  <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="font-bold text-sm text-slate-900">
                          معمارية جهد البطاريات: الجهد المنخفض (LV 48V) مقابل الجهد العالي (HV 150–800V)
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          قارن بين التوصيل على التوازي (48V/51.2V) والتوصيل على التوالي (350V–450V) على حملك الفعلي ({criticalLoadKw} kW).
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setBatteryVoltageMode('LV');
                            setSelectedBatteryId('deye_lifepo4');
                            setSelectedInverterId('deye_hybrid');
                          }}
                          className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-colors ${
                            batteryVoltageMode === 'LV'
                              ? 'bg-slate-900 text-white'
                              : 'text-slate-700 hover:text-slate-900'
                          }`}
                        >
                          جهد منخفض LV (48V)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setBatteryVoltageMode('HV');
                            setSelectedBatteryId('huawei_luna2000');
                            if (result.systemArchitecture !== 'off_grid') {
                              setSelectedInverterId('huawei_fusionsolar');
                            }
                          }}
                          className={`px-3 py-1.5 text-xs font-bold rounded-lg cursor-pointer transition-colors ${
                            batteryVoltageMode === 'HV'
                              ? 'bg-slate-900 text-white'
                              : 'text-slate-700 hover:text-slate-900'
                          }`}
                        >
                          جهد عالي HV (400V)
                        </button>
                      </div>
                    </div>

                    {/* Live Calculated Battery Engineering Results */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                        <div className="text-slate-500">السعة الاسمية (DoD {hybridEng.dodPct}%)</div>
                        <div className="font-mono-num font-extrabold text-slate-900 text-sm mt-1">
                          {hybridEng.requiredNominalKwh} kWh
                        </div>
                        <div className="text-[11px] text-emerald-700 mt-0.5">
                          المقترح: {hybridEng.recommendedModulesCount5Kwh} × 5.12 = {hybridEng.selectedBankNominalKwh} kWh
                        </div>
                      </div>

                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                        <div className="text-slate-500">التيار المسحوب عند الذروة ({criticalLoadKw} kW)</div>
                        <div className="font-mono-num font-extrabold text-slate-900 text-sm mt-1">
                          {batteryVoltageMode === 'HV'
                            ? `${hybridEng.hvPeakCurrent400V} A (HV)`
                            : `${hybridEng.peakDischargeCurrent48V} A (LV)`}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          المقارنة: LV {hybridEng.peakDischargeCurrent48V}A · HV {hybridEng.hvPeakCurrent400V}A
                        </div>
                      </div>

                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                        <div className="text-slate-500">كفاءة التحويل والتبريد</div>
                        <div className="font-mono-num font-extrabold text-emerald-700 text-sm mt-1">
                          {hybridEng.roundTripEfficiencyPct}% Round-Trip
                        </div>
                        <div className="text-[11px] text-slate-600 mt-0.5">
                          {batteryVoltageMode === 'HV'
                            ? 'تبريد صامت Fanless وفواقد أقل > 90%'
                            : `BMS ${hybridEng.totalBankContinuousCurrent05C}A (فحص 0.5C آمن)`}
                        </div>
                      </div>

                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                        <div className="text-slate-500">مقطع الكابل وقاطع الحماية</div>
                        <div className="font-mono-num font-extrabold text-amber-800 text-sm mt-1">
                          {hybridEng.batteryCableMm2} مم² + {hybridEng.batteryDcBreakerA}A {batteryVoltageMode === 'HV' ? 'BDU' : 'Fuse'}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          SOC Cutoff: {hybridEng.onGridSocCutoffPct}% شبكي / {hybridEng.offGridSocCutoffPct}% طوارئ
                        </div>
                      </div>
                    </div>

                    <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3 text-xs text-slate-800 leading-relaxed">
                      <strong className="text-amber-900">
                        قاعدة القرار الهندسي ({hybridEng.recommendedArchitecture === 'HV' ? 'يُوصى بـ HV' : 'يُوصى بـ LV 48V'}):
                      </strong>{' '}
                      {hybridEng.recommendedArchitectureReasonAr}
                    </div>

                    {/* Comprehensive LV vs HV Comparison Matrix */}
                    <div className="overflow-x-auto border border-slate-200 rounded-xl">
                      <table className="w-full text-xs text-right min-w-[660px]">
                        <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                          <tr>
                            <th className="py-2.5 px-3 font-bold">معيار المقارنة</th>
                            <th className="py-2.5 px-3 font-bold text-slate-900">
                              الجهد المنخفض (LV 48V / 51.2V)
                            </th>
                            <th className="py-2.5 px-3 font-bold text-amber-900">
                              الجهد العالي (HV 150V – 800V)
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {LV_VS_HV_COMPARISON_ROWS.map((row) => (
                            <tr key={row.criterionAr} className="hover:bg-slate-50/70">
                              <td className="py-2 px-3 font-bold text-slate-900">{row.criterionAr}</td>
                              <td className="py-2 px-3 text-slate-700">{row.lv48vAr}</td>
                              <td className="py-2 px-3 text-slate-700">{row.hvAr}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Load Segregation + ATS + N-PE Bonding Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                      <div className="font-bold text-slate-900">
                        فصل لوحة التوزيع (Load Segregation)
                      </div>
                      <p className="text-slate-700 leading-relaxed">
                        <strong>1. الأحمال الحرجة (مخرج EPS / Backup Port):</strong> الإنارة، الثلاجة، الفريزر، الراوتر، مضخة المياه الصغيرة، ومكيف إنفرتر واحد أو السيرفرات.
                      </p>
                      <p className="text-slate-600 leading-relaxed">
                        <strong>2. الأحمال الثقيلة (Grid / Smart Load):</strong> السخانات الكهربائية، الأفران، الغسالات، وشاحن EV — تُفصل تلقائياً عند الانقطاع لعدم استنزاف البطاريات.
                      </p>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                      <div className="font-bold text-slate-900">
                        لوحة Bypass (I-0-II) / ATS وتأريض المحايد (N-PE Bonding)
                      </div>
                      <p className="text-slate-700 leading-relaxed">
                        تركيب مفتاح <strong>Manual Bypass (I-0-II)</strong> + كونتاكتورين بـ Interlock ومؤقت 5–10 ثوانٍ، مع تفعيل <strong>N-PE Relay Bonding</strong> داخل العاكس عند وضع الجزيرة لمنع ظهور جهد محايد عائم (80–110V) وحفظ عمل الغسالات وسخانات الغاز.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* STAGE 3: JORDANIAN MARKET EQUIPMENT & AGENTS COMPARISON */}
        {/* =================================================================== */}
        {stage === 3 && (
          <div className="space-y-6">
            {/* Priority Selector */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display font-extrabold text-lg text-slate-900">
                    مقارنة جودة وتكلفة وحداثة القطع المتوفرة في السوق الأردني
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                    اختر أولوية المشروع أو انقر على أي علامة تجارية لاعتمادها مباشرة في جدول الكميات (BOQ).
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-xl shrink-0">
                  {(
                    [
                      { id: 'best_value', label: 'الأفضل قيمة (متوازن)' },
                      { id: 'top_quality', label: 'أعلى جودة وعمر' },
                      { id: 'budget', label: 'ميزانية اقتصادية' },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyPriorityPreset(p.id)}
                      className={`px-3 py-2 text-xs font-bold rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                        priority === p.id
                          ? 'bg-slate-900 text-white shadow-sm'
                          : 'text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 text-xs text-emerald-950 leading-relaxed">
                <strong>توصية المهندس المختص لهذا المشروع:</strong> {autoBundle.rationaleAr}
              </div>
            </div>

            {/* 3.1 PV Modules Comparison Table */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-extrabold text-base text-slate-900">
                  1. الألواح الشمسية (Tier-1 N-Type TOPCon / HJT Bifacial Double Glass)
                </h3>
                <span className="text-xs font-mono-num text-slate-500">
                  المختار: {selectedPv.brand} ({selectedPv.recommendedWattage}W)
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-right min-w-[780px]">
                  <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3 font-bold">العلامة والموديل</th>
                      <th className="py-2.5 px-3 font-bold">التقنية والكفاءة</th>
                      <th className="py-2.5 px-3 font-bold">القدرة والسعر/واط</th>
                      <th className="py-2.5 px-3 font-bold">الجودة / الحداثة / التكلفة</th>
                      <th className="py-2.5 px-3 font-bold">الضمان والوكلاء في الأردن</th>
                      <th className="py-2.5 px-3 font-bold text-center">الاعتماد</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {JORDAN_PV_MODULES_CATALOG.map((pv) => {
                      const active = selectedPv.id === pv.id;
                      return (
                        <tr key={pv.id} className={active ? 'bg-amber-50/70' : 'hover:bg-slate-50/70'}>
                          <td className="py-3 px-3">
                            <div className="font-bold text-slate-900">{pv.brand}</div>
                            <div className="text-[11px] text-slate-500">{pv.modelSeries}</div>
                            <div className="text-[11px] text-amber-800 mt-0.5">{pv.originAr}</div>
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-semibold text-slate-800">{pv.technologyAr}</div>
                            <div className="font-mono-num text-emerald-700 font-bold">
                              {pv.efficiencyRange}
                            </div>
                          </td>
                          <td className="py-3 px-3 font-mono-num">
                            <div className="font-bold text-slate-900">{pv.wattageRange}</div>
                            <div className="text-slate-600">{pv.pricePerWattJod} د.أ / W</div>
                          </td>
                          <td className="py-3 px-3 font-mono-num">
                            <div>جودة: {pv.qualityScore}/10 · حداثة: {pv.modernityScore}/10</div>
                            <div className="text-slate-600">جدوى سعرية: {pv.costEfficiencyScore}/10</div>
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-semibold text-slate-800">
                              {pv.productWarrantyYears} سنة مصنعي · {pv.linearWarrantyYears} سنة خطي
                            </div>
                            <div className="text-[11px] text-slate-500">{pv.jordanAgentsAr}</div>
                          </td>
                          <td className="py-3 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedPvId(pv.id);
                                onChangeInput({ panelWattage: pv.recommendedWattage });
                              }}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                                active
                                  ? 'bg-slate-900 text-white'
                                  : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                              }`}
                            >
                              {active ? 'معتمد ✓' : 'اختيار'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 3.2 Inverters Comparison & Efficiency Benchmark */}
            <InverterMarketComparisonPanel
              inverterCapacityKw={result.inverterCapacityKw}
              isThreePhaseSystem={result.isThreePhaseSystem}
              systemArchitecture={result.systemArchitecture}
              selectedInverterId={selectedInverter.id}
              systemSizeKwp={result.systemSizeKwp}
              annualYieldKwhBaseline={result.annualGenerationKwh}
              onSelectInverter={(inv) => setSelectedInverterId(inv.id)}
            />

            {/* 3.3 Batteries Comparison (LV 48V vs HV 150-800V vs Lead-Acid) */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display font-extrabold text-base text-slate-900">
                  3. مقارنة البطاريات في السوق الأردني (LV 48V مقابل HV الجهد العالي مقابل Gel)
                </h3>
                <span className="text-xs text-slate-500">
                  {result.systemArchitecture === 'on_grid'
                    ? 'للمقارنة المعرفية (نظامك الحالي On-Grid بدون بطاريات)'
                    : `سعة البنك الحالية: ${result.batteryKwh} kWh`}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-right min-w-[820px]">
                  <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3 font-bold">البطارية والفئة (LV / HV)</th>
                      <th className="py-2.5 px-3 font-bold">الجهد، الكفاءة، DoD والدورات</th>
                      <th className="py-2.5 px-3 font-bold">النطاق السعري بالأردن (اسمي / فعلي)</th>
                      <th className="py-2.5 px-3 font-bold">التوافقية، التبريد والوكلاء</th>
                      <th className="py-2.5 px-3 font-bold">التقييم الهندسي</th>
                      <th className="py-2.5 px-3 font-bold text-center">الاعتماد</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {JORDAN_BATTERIES_CATALOG.map((bat) => {
                      const active = selectedBattery?.id === bat.id;
                      const isLeadAcid = bat.chemistry !== 'LiFePO4';
                      return (
                        <tr
                          key={bat.id}
                          className={
                            active
                              ? 'bg-amber-50/70'
                              : isLeadAcid
                                ? 'bg-rose-50/40'
                                : 'hover:bg-slate-50/70'
                          }
                        >
                          <td className="py-3 px-3">
                            <div className="font-bold text-slate-900">{bat.brand}</div>
                            <div className="text-[11px] text-slate-500">{bat.modelSeries}</div>
                            <div
                              className={`text-[11px] font-bold ${
                                isLeadAcid
                                  ? 'text-rose-700'
                                  : bat.voltageArchitecture === 'HV'
                                    ? 'text-amber-800'
                                    : 'text-emerald-700'
                              }`}
                            >
                              {bat.voltageClassAr}
                            </div>
                          </td>
                          <td className="py-3 px-3 font-mono-num">
                            <div className="font-semibold text-slate-800">
                              كفاءة {bat.roundTripEfficiencyPct}% · DoD {bat.dodPct}%
                            </div>
                            <div className="text-slate-600">
                              {bat.cycleLife} دورة · ضمان {bat.warrantyYears}س
                            </div>
                            {bat.ipRatingAr && (
                              <div className="text-[11px] text-slate-500 mt-0.5">{bat.ipRatingAr}</div>
                            )}
                          </td>
                          <td className="py-3 px-3 font-mono-num">
                            <div className="font-bold text-slate-900">{bat.jordanPriceRangeAr}</div>
                            <div className="text-slate-600">
                              {bat.effectiveCostPerUsableKwhJod} د.أ / kWh فعلي
                            </div>
                          </td>
                          <td className="py-3 px-3 max-w-xs">
                            <div className="font-semibold text-slate-800">{bat.jordanAgentsAr}</div>
                            <div className="text-[11px] text-slate-600 mt-0.5">{bat.compatibilityAr}</div>
                            <div className="text-[11px] text-slate-500 mt-0.5">{bat.coolingAndBalancingAr}</div>
                          </td>
                          <td className="py-3 px-3 max-w-xs text-slate-700 space-y-1.5">
                            <div>{bat.verdictAr}</div>
                            {bat.officialDatasheetUrl && (
                              <a
                                href={bat.officialDatasheetUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 hover:text-amber-950 hover:underline"
                              >
                                <span>Datasheet الرسمي</span>
                                <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                              </a>
                            )}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <button
                              type="button"
                              disabled={result.systemArchitecture === 'on_grid'}
                              onClick={() => {
                                setSelectedBatteryId(bat.id);
                                if (bat.voltageArchitecture === 'HV') {
                                  setBatteryVoltageMode('HV');
                                } else if (bat.voltageArchitecture === 'LV') {
                                  setBatteryVoltageMode('LV');
                                }
                              }}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
                                result.systemArchitecture === 'on_grid'
                                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                  : active
                                    ? 'bg-slate-900 text-white cursor-pointer'
                                    : 'bg-slate-100 text-slate-800 hover:bg-slate-200 cursor-pointer'
                              }`}
                            >
                              {result.systemArchitecture === 'on_grid'
                                ? 'للأنظمة الهجينة'
                                : active
                                  ? 'معتمد ✓'
                                  : 'اختيار'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 3.4 Mounting Structure Comparison Table */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <h3 className="font-display font-extrabold text-base text-slate-900">
                4. مقارنة الهياكل المعدنية في السوق الأردني (HDG vs الألمنيوم المؤكسد vs GI المرفوض)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-right min-w-[680px]">
                  <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3 font-bold">معيار المقارنة</th>
                      <th className="py-2.5 px-3 font-bold text-emerald-900">
                        الحديد المجلفن على الساخن (HDG Steel)
                      </th>
                      <th className="py-2.5 px-3 font-bold text-sky-900">
                        الألمنيوم المؤكسد (6005-T5)
                      </th>
                      <th className="py-2.5 px-3 font-bold text-rose-900">
                        المجلفن مسبقاً (Pre-Galvanized GI)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {STRUCTURE_COMPARISON_ROWS.map((row) => (
                      <tr key={row.criterionAr}>
                        <td className="py-2.5 px-3 font-bold text-slate-900">{row.criterionAr}</td>
                        <td className="py-2.5 px-3 text-slate-700">{row.hdgSteelAr}</td>
                        <td className="py-2.5 px-3 text-slate-700">{row.anodizedAlAr}</td>
                        <td className="py-2.5 px-3 text-rose-800">{row.preGalvanizedGiAr}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* STAGE 4: GRANULAR BOM / BOQ (DOWN TO CLAMPS, BOLTS, WASHERS & CABLES) */}
        {/* =================================================================== */}
        {stage === 4 && (
          <div className="space-y-6">
            {/* Key Technical Standards Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div className="bg-white border border-slate-200 rounded-2xl p-4">
                <div className="text-slate-500">درجة البراغي وحمل الرياح ({windStructural.designWindKmh} كم/س)</div>
                <div className="font-mono-num font-extrabold text-sm text-slate-900 mt-1">
                  {bomReport.steelGrade} · ثقل {windStructural.ballastKgPerLeg} كغم/رجل
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  تثبيت كيميائي Hilti HIT-HY 200
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-4">
                <div className="text-slate-500">مقاطع الكوابل وهبوط الجهد (IEC 60364)</div>
                <div className="font-mono-num font-extrabold text-sm text-amber-800 mt-1">
                  DC {bomReport.dcCableMm2}mm² ({electricalDesign.dcVoltageDropPct}%) · AC {bomReport.acCableMm2}mm² ({electricalDesign.acVoltageDropPct}%)
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Stäubli MC4 + أداة الكبس المعيارية · {electricalDesign.dcBreakerSpecAr}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-4">
                <div className="text-slate-500">توزيع الصفوف والألواح</div>
                <div className="font-mono-num font-extrabold text-sm text-slate-900 mt-1">
                  {bomReport.rowCount} صفوف × {bomReport.panelsPerRow} ألواح
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  تباعد شتوي {spacingCalc.recommendedClearGapM}م · ميل {result.tiltDeg}°
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-2xl p-4">
                <div className="text-slate-500">مقاومة التأريض المستهدفة</div>
                <div className="font-mono-num font-extrabold text-sm text-emerald-700 mt-1">
                  {bomReport.earthingTargetOhm}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  قضيب نحاسي + Grounding Lugs
                </div>
              </div>
            </div>

            {/* Granular BOQ Table */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display font-extrabold text-lg text-slate-900">
                    جدول الكميات والمواصفات الهندسية الدقيق (BOQ) — حتى أصغر برغي وصامولة
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    محسوب آلياً لنظام {result.systemSizeKwp} kWp ({result.panelCount} لوح × {input.panelWattage}W) على {selectedRoofInfo.labelAr} في {result.governorate.nameAr}.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyBom}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer whitespace-nowrap"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedBom ? 'تم نسخ الجدول ✓' : 'نسخ جدول الكميات'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenReportModal}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl cursor-pointer whitespace-nowrap"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>إصدار التقرير الكامل PDF</span>
                  </button>
                </div>
              </div>

              {/* Category Filter Tabs */}
              <div className="flex flex-wrap gap-1.5 bg-slate-100 p-1 rounded-xl">
                {(
                  [
                    { id: 'all', label: 'جميع البنود' },
                    { id: 'core', label: 'الألواح والعاكس والبطاريات' },
                    { id: 'structure', label: 'الهيكل والعزل' },
                    { id: 'fasteners', label: 'البراغي والمرابط والوردات' },
                    { id: 'electrical_earthing', label: 'الكوابل والحماية والتأريض' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setBomCategoryFilter(tab.id)}
                    className={`px-3 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap cursor-pointer ${
                      bomCategoryFilter === tab.id
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-right min-w-[820px]">
                  <thead className="bg-slate-900 text-white">
                    <tr>
                      <th className="py-2.5 px-3 font-bold">#</th>
                      <th className="py-2.5 px-3 font-bold">البند / القطعة</th>
                      <th className="py-2.5 px-3 font-bold">المواصفات الفنية الدقيقة</th>
                      <th className="py-2.5 px-3 font-bold text-center">الكمية</th>
                      <th className="py-2.5 px-3 font-bold">ملاحظات التنفيذ والجودة</th>
                      <th className="py-2.5 px-3 font-bold text-left">التكلفة التقديرية</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibleBomItems.map((item) => (
                      <tr key={item.lineNo} className="hover:bg-slate-50/80">
                        <td className="py-3 px-3 font-mono-num font-bold text-slate-500">
                          {item.lineNo}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-900">{item.itemNameAr}</div>
                          <div className="text-[11px] text-amber-800">{item.categoryAr}</div>
                        </td>
                        <td className="py-3 px-3 text-slate-700 max-w-sm leading-relaxed">
                          {item.specAr}
                        </td>
                        <td className="py-3 px-3 text-center font-mono-num font-extrabold text-slate-900 whitespace-nowrap">
                          {item.quantity} {item.unitAr}
                        </td>
                        <td className="py-3 px-3 text-slate-600 max-w-xs leading-relaxed">
                          {item.notesAr}
                        </td>
                        <td className="py-3 px-3 text-left font-mono-num font-bold text-slate-900 whitespace-nowrap">
                          {formatJod(item.estimatedTotalJod)} د.أ
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-50 border-t-2 border-slate-200 font-bold text-slate-900">
                      <td colSpan={5} className="py-3 px-3 text-sm">
                        إجمالي تكلفة المواد والتجهيزات التقديرية (قبل رسوم الهندسة والترخيص والتركيب)
                      </td>
                      <td className="py-3 px-3 text-left font-mono-num text-base text-amber-800 whitespace-nowrap">
                        {formatJod(bomReport.totalEstimatedMaterialsJod)} د.أ
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {/* C&I Industrial Special Engineering Requirements when Commercial/Industrial or >= 15 kWp */}
            {isCAndI && (
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <div className="flex items-center gap-2 font-display font-extrabold text-base text-slate-900">
                  <Factory className="w-5 h-5 text-amber-600" />
                  <span>الخصوصيات الهندسية لأنظمة المصانع والمنشآت التجارية (C&I)</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  {CI_INDUSTRIAL_SPECS.map((sp) => (
                    <div
                      key={sp.titleAr}
                      className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1"
                    >
                      <div className="font-bold text-slate-900">{sp.titleAr}</div>
                      <p className="text-slate-600 leading-relaxed">{sp.descAr}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* =================================================================== */}
        {/* STAGE 5: PERMITTING, 7-DAY EXECUTION, TROUBLESHOOTING, QA/QC & EPC */}
        {/* =================================================================== */}
        {stage === 5 && (
          <div className="space-y-6">
            {/* 5.1 Grid Connection & Utility Permitting */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display font-extrabold text-lg text-slate-900">
                    إجراءات الترخيص والربط الرسمي لدى {result.utility.nameAr} ({result.utility.shortName})
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {result.systemArchitecture === 'off_grid'
                      ? 'النظام المستقل (Off-Grid) لا يتطلب موافقة ربط شبكي أو عداد صافي فوترة.'
                      : `الخطوات المعتمدة لدى ${result.utility.shortName} ونقابة المهندسين الأردنيين وهيئة EMRC.`}
                  </p>
                </div>
                <span className="font-mono-num text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl">
                  المدة المتوقعة: {result.utility.connectionTimeline}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                {[
                  {
                    step: '1. طلب دراسة الربط',
                    desc: 'سند التسجيل (قوشان)، مخطط الموقع التنظيمي، آخر فاتورة، هوية المالك/السجل التجاري، وتوقيع مخططات SLD + Layout من مكتب هندسي معتمد بنقابة المهندسين.',
                  },
                  {
                    step: '2. الموافقة المبدئية',
                    desc: `تحديد نقطة الربط وسعة المحول واشتراطات Anti-islanding، مع تقديم طلب ترقية العداد إلى 3 فاز إذا تجاوزت القدرة 5 kW.`,
                  },
                  {
                    step: '3. الفحص الفني الميداني',
                    desc: `فحص مهندسي ${result.utility.shortName}: مقاومة بئر التأريض (< 5Ω)، مطابقة Serial Numbers للألواح والعاكس، ملصقات DC/AC، وقاطع AC Isolator الخارجي.`,
                  },
                  {
                    step: '4. العداد ثنائي الاتجاه',
                    desc: 'تركيب العداد الذكي ثنائي الاتجاه (Import/Export) وتفعيل اتفاقية صافي الفوترة (Net Billing) الصادرة عن هيئة EMRC.',
                  },
                ].map((item) => (
                  <div
                    key={item.step}
                    className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5"
                  >
                    <div className="font-bold text-slate-900">{item.step}</div>
                    <p className="text-slate-600 leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* 5.2 7-Day Field Execution Timeline */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 font-display font-extrabold text-base text-slate-900">
                <Compass className="w-5 h-5 text-amber-600" />
                <span>الجدول الزمني والتسلسل الميداني للتركيب (7 أيام عمل)</span>
              </div>
              <div className="space-y-3">
                {EXECUTION_TIMELINE_7_DAYS.map((day) => (
                  <div
                    key={day.dayRangeAr}
                    className="bg-slate-50 border border-slate-200 rounded-xl p-4 grid grid-cols-1 lg:grid-cols-12 gap-3"
                  >
                    <div className="lg:col-span-4">
                      <div className="font-mono-num text-xs font-extrabold text-amber-800">
                        {day.dayRangeAr}
                      </div>
                      <div className="font-bold text-sm text-slate-900 mt-0.5">
                        {day.phaseTitleAr}
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{day.summaryAr}</p>
                    </div>
                    <ul className="lg:col-span-8 space-y-1.5 text-xs text-slate-700">
                      {day.technicalDetails.map((d) => (
                        <li key={d} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                          <span>{d}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {/* 5.3 Interactive QA/QC Checklist & Field Problems */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Interactive QA/QC */}
              <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-display font-extrabold text-base text-slate-900">
                    <ClipboardCheck className="w-5 h-5 text-emerald-700" />
                    <span>قائمة الفحص الهندسي وضبط الجودة (QA/QC)</span>
                  </div>
                  <span className="font-mono-num text-xs font-bold text-slate-600">
                    {checkedQaIds.length} /{' '}
                    {
                      QA_QC_CHECKLIST_ITEMS.filter(
                        (q) =>
                          q.category !== 'hybrid' || result.systemArchitecture !== 'on_grid'
                      ).length
                    }
                  </span>
                </div>

                <div className="space-y-2.5">
                  {QA_QC_CHECKLIST_ITEMS.filter(
                    (q) => q.category !== 'hybrid' || result.systemArchitecture !== 'on_grid'
                  ).map((item) => {
                    const checked = checkedQaIds.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleQaItem(item.id)}
                        className={`w-full text-right p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                          checked
                            ? 'bg-emerald-50/70 border-emerald-300'
                            : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${
                            checked
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'bg-white border-slate-300'
                          }`}
                        >
                          {checked && <Check className="w-3.5 h-3.5" />}
                        </div>
                        <div className="text-xs">
                          <div className="font-bold text-slate-900">{item.titleAr}</div>
                          <p className="text-slate-600 mt-0.5 leading-relaxed">{item.specAr}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Jordan Field Problems & O&M */}
              <div className="lg:col-span-6 space-y-5">
                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center gap-2 font-display font-extrabold text-base text-slate-900">
                    <ShieldAlert className="w-5 h-5 text-amber-600" />
                    <span>المشاكل الميدانية الشائعة في الأردن وحلولها</span>
                  </div>
                  <div className="space-y-3">
                    {JORDAN_FIELD_PROBLEMS.map((prob) => (
                      <div
                        key={prob.id}
                        className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs space-y-1.5"
                      >
                        <div className="font-bold text-slate-900">{prob.problemTitleAr}</div>
                        <p className="text-slate-600">{prob.symptomAr}</p>
                        <ul className="space-y-1 text-emerald-900 font-medium pt-1">
                          {prob.engineeringFixesAr.map((fix) => (
                            <li key={fix} className="flex items-start gap-1.5">
                              <span>✓</span>
                              <span>{fix}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 text-xs">
                  <div className="flex items-center gap-2 font-display font-extrabold text-base text-slate-900">
                    <ShieldCheck className="w-5 h-5 text-amber-600" />
                    <span>برنامج الصيانة (O&M) والضمانات التعاقدية (EPC)</span>
                  </div>
                  <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-3 space-y-1 text-slate-800">
                    <div>
                      <strong>التنظيف (غبار الخماسين 8%–18% فقد):</strong>{' '}
                      {input.sector === 'industrial' || input.sector === 'commercial'
                        ? OM_CLEANING_SCHEDULE.industrial
                        : OM_CLEANING_SCHEDULE.residentialSummer}
                    </div>
                    <div>
                      <strong>الفحص الحراري (IR Camera):</strong>{' '}
                      {OM_CLEANING_SCHEDULE.semiAnnualInspection}
                    </div>
                  </div>
                  <div className="space-y-2 pt-1">
                    {EPC_CONTRACT_WARRANTIES.map((w) => (
                      <div
                        key={w.itemAr}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 bg-slate-50 border border-slate-200 rounded-lg p-2.5"
                      >
                        <strong className="text-slate-900">{w.itemAr}</strong>
                        <span className="font-mono-num text-emerald-800 font-bold">
                          {w.standardTermAr}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="text-[11px] text-slate-600 pt-1">
                    <strong>ملف التسليم النهائي (As-Built Handover):</strong> مخططات SLD/Layout النهائية + خريطة السلاسل وأرقام السيريال + تقرير الفحص (Voc, Isc, Earth Ω, MΩ) + حساب المراقبة باسم المالك.
                  </div>
                </div>
              </div>
            </div>

            {/* Final Conversion Actions */}
            <div className="bg-slate-900 text-white rounded-2xl p-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs text-amber-300 font-bold mb-1 flex items-center gap-1.5">
                  <FileCheck2 className="w-4 h-4" />
                  <span>اكتمال الدراسة الهندسية لـ {result.governorate.nameAr}</span>
                </div>
                <h3 className="font-display text-lg font-extrabold">
                  اطلب تنفيذ هذا التصميم المعتمد أو حمّل التقرير المفصل PDF
                </h3>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={onOpenLeadModal}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-xs sm:text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl cursor-pointer whitespace-nowrap"
                >
                  <Send className="w-4 h-4" />
                  <span>طلب 3 عروض أسعار وفق هذا الـ BOQ</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenReportModal}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 text-xs sm:text-sm font-semibold text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl cursor-pointer whitespace-nowrap"
                >
                  <FileText className="w-4 h-4 text-emerald-400" />
                  <span>تصدير التقرير الهندسي PDF</span>
                </button>
              </div>
            </div>

            {/* Engineering Disclaimer beside Wizard Results */}
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 text-xs text-slate-700 leading-relaxed space-y-1.5">
              <p>
                <strong className="text-slate-900">تنويه:</strong>{' '}
                التقديرات والحسابات المقدمة عبر هذه المنصة هي دراسات جدوى أولية تعتمد على بيانات الإشعاع الشمسي (PVGIS) والمعايير الهندسية القياسية. وهي لا تغني عن الزيارة الميدانية والدراسة التفصيلية من قبل مهندس مختص قبل عملية التنفيذ.
              </p>
              <div className="text-[11px] text-slate-700 flex flex-wrap items-center gap-x-4 gap-y-1">
                <span>
                  <strong className="text-slate-900">الإشراف الهندسي:</strong> م. مؤمنة أحمد العليمات
                </span>
                <a href="tel:+962770795947" dir="ltr" className="font-mono-num font-bold text-amber-900 underline underline-offset-2">
                  +962 77 079 5947
                </a>
                <a href="mailto:moamenah1995@gmail.com" dir="ltr" className="font-mono-num text-slate-800 underline underline-offset-2">
                  moamenah1995@gmail.com
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Prev / Next Stage Navigation Bar */}
        <div className="flex items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-4">
          <button
            type="button"
            disabled={stage === 1}
            onClick={() => setStage((s) => (s > 1 ? ((s - 1) as EngineerStageId) : s))}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold rounded-xl border border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
          >
            <ArrowRight className="w-4 h-4" />
            <span>المرحلة السابقة</span>
          </button>

          <div className="text-xs font-mono-num font-bold text-slate-600">
            المرحلة {stage} من 5
          </div>

          {stage < 5 ? (
            <button
              type="button"
              onClick={() => {
                setStage((s) => (s < 5 ? ((s + 1) as EngineerStageId) : s));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-bold rounded-xl bg-slate-900 text-white hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <span>المرحلة التالية</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenReportModal}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-bold rounded-xl bg-amber-400 text-slate-950 hover:bg-amber-500 cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-4 h-4" />
              <span>إصدار التقرير الهندسي PDF</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
