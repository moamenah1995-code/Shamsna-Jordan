import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BatteryCharging,
  Building2,
  Calculator,
  Camera,
  CheckCircle2,
  Compass,
  Copy,
  Factory,
  FileText,
  Layers,
  MapPin,
  PackageCheck,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Wrench,
} from 'lucide-react';
import onGridRooftopImg from '../assets/images/jordan_ongrid_rooftop_1796558217323.webp';
import hybridBatteryImg from '../assets/images/jordan_hybrid_battery_1796558218063.webp';
import commercialHangarImg from '../assets/images/jordan_commercial_hangar_1796558219014.webp';
import {
  JORDAN_BATTERIES_CATALOG,
  JORDAN_INVERTERS_CATALOG,
  JORDAN_PV_MODULES_CATALOG,
  recommendEquipmentBundle,
} from '../data/jordanEquipmentCatalog';
import {
  HOUSEHOLD_CONSUMPTION_PATTERNS,
  HouseholdConsumptionPatternId,
  JORDAN_GOVERNORATES,
  LOAD_PROFILE_STUDY_DISCLAIMER_AR,
  NET_BILLING_PATTERN_WHY_NOTE_AR,
  PEAK_CONSUMPTION_PERIODS,
  PeakConsumptionPeriodId,
  ROOF_STRUCTURE_OPTIONS,
  RoofStructureType,
  SECTOR_OPTIONS,
  SectorType,
  getHouseholdPatternOption,
  getPeakConsumptionPeriodOption,
  resolveEffectivePatternDaytimePct,
  resolveSiteWinterMinTempC,
} from '../data/jordanSolarData';
import {
  CalculatorInput,
  FullSolarFeasibilityResult,
  SystemArchitecture,
  calculateDynamicElectricalDesign,
  calculateDynamicWindAndStructural,
  calculateInterRowSpacing,
  formatJod,
  formatNumber,
  generateGranularBom,
  getGridConnectionAndMeterFeeJod,
  getTariffBracketBreakdown,
} from '../utils/calculatorEngine';
import { ContractorChecklistAndFieldAlerts } from './ContractorChecklistAndFieldAlerts';
import { PowerFactorSubCalculator } from './PowerFactorSubCalculator';
import { RoofSolarMapAnalyzer } from './RoofSolarMapAnalyzer';
import { ShadingMapper } from './ShadingMapper';
import type { RoofGridBlock } from '../utils/solarShadingSimulation';
import { useGoogleMapsApiKey } from '../lib/hooks/useGoogleMapsApiKey';

interface SystemInstallationGuidePageProps {
  input: CalculatorInput;
  onChangeInput: (patch: Partial<CalculatorInput>) => void;
  result: FullSolarFeasibilityResult;
  onBackToSections: () => void;
  onBackHome: () => void;
  onOpenReportModal: () => void;
  onOpenQuotePage: () => void;
}

type GuideStep = 1 | 2 | 3 | 4;

const STEP_META: Array<{ step: GuideStep; num: string; titleAr: string }> = [
  { step: 1, num: '01', titleAr: 'نوع النظام والمنشأة' },
  { step: 2, num: '02', titleAr: 'الاستهلاك والموقع وحساب النظام' },
  { step: 3, num: '03', titleAr: 'المعاينة، خرائط جوجل، والزوايا' },
  { step: 4, num: '04', titleAr: 'مواصفات القطع والتسعير النهائي' },
];

const SYSTEM_TYPE_CARDS: Array<{
  id: SystemArchitecture;
  titleAr: string;
  subtitleAr: string;
  descAr: string;
  specBadgeAr: string;
  image: string;
}> = [
  {
    id: 'on_grid',
    titleAr: 'نظام متصل بالشبكة (On-Grid)',
    subtitleAr: 'صافي الفوترة (JEPCO / IDECO / EDCO)',
    descAr:
      'الأكثر اقتصادية في الأردن وأسرعها استرداداً لرأس المال. يغذي الأحمال النهارية مباشرة ويصدّر الفائض كرصيد في فاتورة الكهرباء.',
    specBadgeAr: 'بدون بطاريات · استرداد تقريبي ~4–7+ سنوات*',
    image: onGridRooftopImg,
  },
  {
    id: 'hybrid',
    titleAr: 'نظام هجين مع بطاريات (Hybrid LiFePO4)',
    subtitleAr: 'ربط شبكة + تخزين وحماية من الانقطاع',
    descAr:
      'يجمع بين التوفير على الشبكة وتخزين فائض النهار في بطاريات ليثيوم لتشغيل المنزل ليلاً وعند انقطاع التيار (< 10ms).',
    specBadgeAr: 'بطاريات 51.2V / HV · تحويل فوري',
    image: hybridBatteryImg,
  },
  {
    id: 'off_grid',
    titleAr: 'نظام مستقل عن الشبكة (Off-Grid)',
    subtitleAr: 'مزارع، استراحات، ومشاريع بدون شبكة',
    descAr:
      'تشغيل ذاتي بالكامل يعتمد على الألواح الشمسية ومصرف بطاريات محسوب لأيام الاستقلالية دون الحاجة لاشتراك شركة الكهرباء.',
    specBadgeAr: 'اعتماد ذاتي 100% · تخزين متكامل',
    image: commercialHangarImg,
  },
];

export const SystemInstallationGuidePage: React.FC<SystemInstallationGuidePageProps> = ({
  input,
  onChangeInput,
  result,
  onBackToSections,
  onBackHome,
  onOpenReportModal,
  onOpenQuotePage,
}) => {
  const [step, setStep] = useState<GuideStep>(1);
  const [priority, setPriority] = useState<'best_value' | 'top_quality' | 'budget'>('best_value');
  const [selectedPvId, setSelectedPvId] = useState<string>('jinko_tiger_neo');
  const [selectedInverterId, setSelectedInverterId] = useState<string>('deye_hybrid');
  const [selectedBatteryId, setSelectedBatteryId] = useState<string>('pylontech_us5000');
  const [showShadingMapper, setShowShadingMapper] = useState<boolean>(false);
  const [gridBlocks, setGridBlocks] = useState<RoofGridBlock[]>([]);
  const [snapshotError, setSnapshotError] = useState<boolean>(false);
  const [copiedCoords, setCopiedCoords] = useState<boolean>(false);
  const [copiedBom, setCopiedBom] = useState<boolean>(false);
  const { apiKey: mapsApiKey } = useGoogleMapsApiKey();

  React.useEffect(() => {
    setSnapshotError(false);
  }, [mapsApiKey, input.siteLocation?.lat, input.siteLocation?.lng, input.governorateId]);

  const arch: SystemArchitecture = result.systemArchitecture;
  const roofStructureType: RoofStructureType = input.roofStructureType ?? 'concrete';
  const contractualPhase = input.contractualPhase ?? (result.systemSizeKwp > 6 ? '3_phase' : '1_phase');

  const tariffBreakdown = useMemo(
    () => getTariffBracketBreakdown(result.monthlyKwh, input.sector),
    [result.monthlyKwh, input.sector]
  );

  const selectedPv = useMemo(
    () => JORDAN_PV_MODULES_CATALOG.find((p) => p.id === selectedPvId) ?? JORDAN_PV_MODULES_CATALOG[0],
    [selectedPvId]
  );

  const selectedInverter = useMemo(() => {
    const found = JORDAN_INVERTERS_CATALOG.find((inv) => inv.id === selectedInverterId);
    if (found && found.supportedArchitectures.includes(arch)) return found;
    return (
      JORDAN_INVERTERS_CATALOG.find((inv) => inv.supportedArchitectures.includes(arch)) ??
      JORDAN_INVERTERS_CATALOG[0]
    );
  }, [selectedInverterId, arch]);

  const selectedBattery = useMemo(() => {
    if (arch === 'on_grid') return null;
    return (
      JORDAN_BATTERIES_CATALOG.find((b) => b.id === selectedBatteryId) ??
      JORDAN_BATTERIES_CATALOG[0]
    );
  }, [selectedBatteryId, arch]);

  const siteTMinC = resolveSiteWinterMinTempC(
    result.governorate,
    input.municipalityAr,
    input.siteLocation?.weather?.winterDesignMinTempC
  );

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
        inverterMaxDcLimitOverrideV:
          input.inverterMaxDcLimitOverrideV ??
          (result.isThreePhaseSystem
            ? selectedInverter.maxDcInputVoltageV
            : selectedInverter.maxDcInputVoltage1P_V),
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
      selectedInverter,
      input.inverterMaxDcLimitOverrideV,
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
        obstacles: input.obstacles ?? ['parapet', 'water_tank'],
      }),
    [input.siteLocation?.lat, result.governorate.lat, result.tiltDeg, input.obstacles]
  );

  const bomReport = useMemo(
    () =>
      generateGranularBom({
        systemSizeKwp: result.systemSizeKwp,
        panelCount: result.panelCount,
        panelWattage: input.panelWattage,
        inverterCapacityKw: result.inverterCapacityKw,
        batteryKwh: result.batteryKwh,
        architecture: arch,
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
      arch,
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

  const gridFeeJod = useMemo(
    () => getGridConnectionAndMeterFeeJod(result.systemSizeKwp, arch),
    [result.systemSizeKwp, arch]
  );

  const installationLaborAndDesignJod = useMemo(() => {
    const perKwp = arch === 'on_grid' ? 68 : 85;
    return Math.round(Math.max(240, result.systemSizeKwp * perKwp));
  }, [result.systemSizeKwp, arch]);

  const threePhaseUpgradeJod =
    arch !== 'off_grid' && result.systemSizeKwp > 6.0 && contractualPhase === '1_phase' ? 320 : 0;

  const grandTurnkeyTotalJod =
    bomReport.totalEstimatedMaterialsJod +
    installationLaborAndDesignJod +
    gridFeeJod +
    threePhaseUpgradeJod;

  const activeLat = input.siteLocation?.lat ?? result.governorate.lat;
  const activeLng = input.siteLocation?.lng ?? result.governorate.lng;

  const staticSatelliteUrl = mapsApiKey
    ? `https://maps.googleapis.com/maps/api/staticmap?center=${activeLat},${activeLng}&zoom=19&size=640x360&scale=2&maptype=satellite&markers=color:0xd97706%7C${activeLat},${activeLng}&key=${mapsApiKey}`
    : '';

  const applyPriorityPreset = (nextPriority: 'best_value' | 'top_quality' | 'budget') => {
    setPriority(nextPriority);
    const bundle = recommendEquipmentBundle({
      sector: input.sector,
      architecture: arch,
      systemSizeKwp: result.systemSizeKwp,
      isCoastalMarine: result.governorate.isCoastalMarine,
      priority: nextPriority,
    });
    setSelectedPvId(bundle.pvModule.id);
    setSelectedInverterId(bundle.inverter.id);
    if (bundle.battery) setSelectedBatteryId(bundle.battery.id);
    onChangeInput({ panelWattage: bundle.pvModule.recommendedWattage });
  };

  const handleCopyCoordinates = () => {
    const text = `${activeLat.toFixed(6)}, ${activeLng.toFixed(6)}`;
    navigator.clipboard?.writeText(text);
    setCopiedCoords(true);
    setTimeout(() => setCopiedCoords(false), 2000);
  };

  const handleCopyFullBom = () => {
    const lines = [
      `مرشد تركيب النظام الهندسي — شمسنا الأردن`,
      `النظام: ${arch} | القطاع: ${input.sector} | الموقع: ${result.governorate.nameAr}${input.municipalityAr ? ` (${input.municipalityAr})` : ''} | شركة التوزيع: ${result.utility.shortName}`,
      `الإحداثيات: ${activeLat.toFixed(6)}, ${activeLng.toFixed(6)} | الميل: ${result.tiltDeg}° | الاتجاه: ${result.azimuthDeg}° | الفاقد بالظل: ${result.shadingLossPct}%`,
      `القدرة: ${result.systemSizeKwp} kWp (${result.panelCount} لوح × ${input.panelWattage}W) | العاكس: ${selectedInverter.brand} ${result.inverterCapacityKw} kW`,
      `----------------------------------------`,
      ...bomReport.items.map(
        (it) =>
          `${it.lineNo}. ${it.itemNameAr} | ${it.specAr} | الكمية: ${it.quantity} ${it.unitAr} | التكلفة: ${formatJod(it.estimatedTotalJod)} د.أ`
      ),
      `أجور التركيب والهندسة: ${formatJod(installationLaborAndDesignJod)} د.أ`,
      `رسوم الربط والعداد (${result.utility.shortName}): ${formatJod(gridFeeJod + threePhaseUpgradeJod)} د.أ`,
      `الإجمالي الكلي التقديري للنظام جاهزاً للتشغيل: ${formatJod(grandTurnkeyTotalJod)} دينار أردني`,
    ].join('\n');
    navigator.clipboard?.writeText(lines);
    setCopiedBom(true);
    setTimeout(() => setCopiedBom(false), 2500);
  };

  const usesSolarHeater =
    input.waterHeaterType !== 'electric_heater' && !input.daytimeHeaterOrPump;

  const toggleSolarHeater = (nextUsesSolar: boolean) => {
    onChangeInput({
      waterHeaterType: nextUsesSolar ? 'solar_heater' : 'electric_heater',
      daytimeHeaterOrPump: !nextUsesSolar,
      selfConsumptionRatioPct: nextUsesSolar
        ? input.sector === 'industrial'
          ? 82
          : input.sector === 'commercial'
            ? 55
            : 18
        : input.sector === 'industrial'
          ? 82
          : input.sector === 'commercial'
            ? 55
            : 25,
    });
  };

  return (
    <div dir="rtl" className="bg-slate-50 min-h-[80vh] pb-14">
      {/* Top Breadcrumb + Step Navigation Bar */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <button
                type="button"
                onClick={onBackToSections}
                className="inline-flex items-center gap-1.5 font-bold text-slate-900 hover:text-amber-700 transition-colors cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                <span>العودة إلى أقسام الموقع</span>
              </button>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <button
                type="button"
                onClick={onBackHome}
                className="hover:text-slate-900 transition-colors cursor-pointer"
              >
                الصفحة الرئيسية
              </button>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="font-semibold text-amber-700">مرشد تركيب النظام</span>
            </div>

            <span className="text-xs text-slate-500">
              معايير هندسية أردنية: IEC 62548 · IEC 61724 · تعليمات EMRC
            </span>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                المرشد الهندسي المباشر لتركيب منظومة الطاقة الشمسية
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                خطوة بخطوة من اختيار نوع النظام وحساب الفاتورة والموقع، إلى خرائط جوجل والأقمار الصناعية وآلية التركيب، ثم جدول مواصفات وأسعار كل قطعة.
              </p>
            </div>
          </div>

          {/* 4-Step Interactive Stepper */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
            {STEP_META.map((item) => {
              const active = step === item.step;
              const completed = step > item.step;
              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => setStep(item.step)}
                  className={`text-right px-3.5 py-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : completed
                        ? 'bg-emerald-50 text-emerald-950 border-emerald-200 hover:border-emerald-400'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="min-w-0">
                    <div
                      className={`font-mono-num text-[11px] font-bold ${
                        active ? 'text-amber-400' : completed ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      المرحلة {item.num}
                    </div>
                    <div className="text-xs font-bold truncate">{item.titleAr}</div>
                  </div>
                  {completed && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Compact Engineering Telemetry Strip */}
      <div className="bg-slate-900 text-white border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
          <div>
            <span className="text-slate-400 block text-[11px]">النظام والقطاع</span>
            <strong className="font-bold text-amber-300">
              {arch === 'on_grid' ? 'On-Grid' : arch === 'hybrid' ? 'Hybrid' : 'Off-Grid'} ·{' '}
              {SECTOR_OPTIONS.find((s) => s.id === input.sector)?.labelAr}
            </strong>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">الموقع والشركة</span>
            <strong className="font-bold text-white">
              {result.governorate.nameAr} ({result.utility.shortName})
            </strong>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">القدرة وعدد الألواح</span>
            <strong className="font-mono-num font-extrabold text-amber-400">
              {formatNumber(result.systemSizeKwp, 1)} kWp ({result.panelCount} لوح)
            </strong>
          </div>
          <div>
            <span className="text-slate-400 block text-[11px]">سعة الإنفيرتر والسلاسل</span>
            <strong className="font-mono-num font-bold text-white">
              {result.inverterCapacityKw} kW · {electricalDesign.numberOfStrings} سلسلة
            </strong>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <span className="text-slate-400 block text-[11px]">السعر التقديري التفصيلي</span>
            <strong className="font-mono-num font-extrabold text-emerald-400">
              {formatJod(grandTurnkeyTotalJod)} د.أ
            </strong>
          </div>
        </div>
      </div>

      {/* Main Step Content Container */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 space-y-8">
        {/* =============================================================== */}
        {/* STEP 1: SYSTEM TYPE & FACILITY SECTOR */}
        {/* =============================================================== */}
        {step === 1 && (
          <div className="space-y-8">
            {/* Mandatory Red EMRC Contractor & Structural Safety Notice */}
            <div
              role="alert"
              className="bg-red-50 border-2 border-red-400 rounded-2xl p-4 sm:p-5 text-xs sm:text-sm text-red-950 flex items-start gap-3"
            >
              <ShieldAlert className="w-5 h-5 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1.5 leading-relaxed">
                <div className="font-extrabold text-red-900">
                  شروط قانونية إلزامية قبل الشراء أو التركيب في الأردن
                </div>
                <p>
                  <strong>1) المقاول المرخص (EMRC):</strong> أي تصميم أو حساب هنا لا يغني عن التعاقد مع مقاول مرخص من وزارة الطاقة وهيئة تنظيم قطاع الطاقة والمعادن (EMRC)؛ التركيب غير المرخص يعرضك للمساءلة القانونية وفصل الخدمة.
                </p>
                <p>
                  <strong>2) شهادة السلامة الإنشائية:</strong> تطلب شركات التوزيع (JEPCO / IDECO / EDCO) شهادة سلامة إنشائية موقّعة من مهندس مدني مرخص كوثيقة إلزامية خاصة للأنظمة فوق 5 كيلوواط أو على أسطح القرميد والساندويتش بانل.
                </p>
              </div>
            </div>

            {/* 1A. System Architecture Selection */}
            <div className="space-y-4">
              <div>
                <span className="text-xs font-bold text-amber-700">الخطوة 1.1</span>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                  اختر نوع منظومة الطاقة الشمسية المناسبة لمشروعك
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  يحدد نوع النظام آلية التوصيل بالشبكة الكهربائية الأردنية والحاجة إلى بطاريات تخزين أو ألواح تحويل تلقائي.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {SYSTEM_TYPE_CARDS.map((card) => {
                  const active = arch === card.id;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => {
                        const isElectric =
                          input.waterHeaterType === 'electric_heater' || Boolean(input.daytimeHeaterOrPump);
                        const defaultRatio =
                          card.id === 'off_grid'
                            ? 100
                            : card.id === 'hybrid'
                              ? 85
                              : input.sector === 'industrial'
                                ? 82
                                : input.sector === 'commercial'
                                  ? 55
                                  : isElectric
                                    ? 25
                                    : 18;
                        onChangeInput({
                          systemArchitecture: card.id,
                          selfConsumptionRatioPct: defaultRatio,
                          batteryKwh:
                            card.id === 'on_grid'
                              ? 0
                              : input.batteryKwh && input.batteryKwh > 0
                                ? input.batteryKwh
                                : card.id === 'off_grid'
                                  ? 15
                                  : 10,
                        });
                      }}
                      className={`text-right rounded-2xl border overflow-hidden flex flex-col justify-between transition-all cursor-pointer ${
                        active
                          ? 'bg-amber-50/40 border-amber-500 ring-2 ring-amber-400/50'
                          : 'bg-white border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      <div>
                        <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
                          <img
                            src={card.image}
                            alt={card.titleAr}
                            width={960}
                            height={717}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                          {active && (
                            <div className="absolute top-3 left-3 bg-slate-900 text-amber-400 text-xs font-extrabold px-2.5 py-1 rounded-lg flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>مختار</span>
                            </div>
                          )}
                        </div>
                        <div className="p-5 space-y-2">
                          <div className="text-xs font-bold text-amber-700">{card.subtitleAr}</div>
                          <h3 className="font-display text-lg font-extrabold text-slate-900">
                            {card.titleAr}
                          </h3>
                          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                            {card.descAr}
                          </p>
                        </div>
                      </div>
                      <div className="px-5 py-3 border-t border-slate-100 text-xs font-mono-num font-bold text-slate-700 bg-slate-50/60">
                        {card.specBadgeAr}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Battery sizing prompt when Hybrid / Off-Grid selected */}
              {arch !== 'on_grid' && (
                <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 font-display font-bold text-sm text-slate-900">
                      <BatteryCharging className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                      <span>اختر سعة بنك بطاريات الليثيوم (LiFePO4) المبدئية</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      يمكن تعديلها لاحقاً حسب حمل الطوارئ الليلي وساعات الاستقلالية المطلوبة.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 items-center">
                    {[5, 10, 15, 20, 30].map((kwh) => {
                      const active = (input.batteryKwh || result.batteryKwh) === kwh;
                      return (
                        <button
                          key={kwh}
                          type="button"
                          onClick={() => onChangeInput({ batteryKwh: kwh })}
                          className={`px-3.5 py-2 rounded-xl text-xs font-mono-num font-extrabold border cursor-pointer transition-colors ${
                            active
                              ? 'bg-slate-900 text-amber-400 border-slate-900'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400'
                          }`}
                        >
                          {kwh} kWh
                        </button>
                      );
                    })}
                    <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl mr-auto">
                      {[80, 90].map((dodOpt) => (
                        <button
                          key={dodOpt}
                          type="button"
                          onClick={() => onChangeInput({ batteryDodPct: dodOpt })}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-mono-num font-bold cursor-pointer ${
                            (input.batteryDodPct ?? 90) === dodOpt
                              ? 'bg-slate-900 text-white'
                              : 'text-slate-600'
                          }`}
                        >
                          DoD {dodOpt}%
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 1B. Facility / Tariff Sector Selection */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div>
                <span className="text-xs font-bold text-amber-700">الخطوة 1.2</span>
                <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
                  حدد نوع المنشأة والقطاع الكهربائي (حسب تعرفة EMRC)
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {SECTOR_OPTIONS.map((sec) => {
                  const active = input.sector === sec.id;
                  const isElectric =
                    input.waterHeaterType === 'electric_heater' || Boolean(input.daytimeHeaterOrPump);
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => {
                        const ratio =
                          arch === 'off_grid'
                            ? 100
                            : arch === 'hybrid'
                              ? 85
                              : sec.id === 'industrial'
                                ? 82
                                : sec.id === 'commercial'
                                  ? 55
                                  : isElectric
                                    ? 25
                                    : 18;
                        onChangeInput({
                          sector: sec.id as SectorType,
                          selfConsumptionRatioPct: ratio,
                          contractualPhase: sec.id === 'industrial' ? '3_phase' : input.contractualPhase,
                        });
                      }}
                      className={`text-right p-4 rounded-xl border transition-all cursor-pointer space-y-1.5 ${
                        active
                          ? 'bg-amber-50 border-amber-500 text-slate-950'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display font-extrabold text-sm flex items-center gap-1.5">
                          {sec.id === 'industrial' ? (
                            <Factory className="w-4 h-4 text-amber-700" aria-hidden="true" />
                          ) : sec.id === 'commercial' ? (
                            <Building2 className="w-4 h-4 text-amber-700" aria-hidden="true" />
                          ) : (
                            <Sun className="w-4 h-4 text-amber-700" aria-hidden="true" />
                          )}
                          <span>{sec.labelAr}</span>
                        </span>
                      </div>
                      <div className="text-xs text-slate-600">{sec.shortDescAr}</div>
                      <div className="text-[11px] font-mono-num text-amber-800 font-semibold pt-1">
                        {sec.tariffNoteAr}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setStep(2);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-2 px-7 py-3.5 text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors cursor-pointer"
              >
                <span>التالي: الاستهلاك والموقع وشروط التركيب</span>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* STEP 2: CONSUMPTION, LOCATION, WATER HEATER, RULES & SIZING */}
        {/* =============================================================== */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Inputs Column (7 cols) */}
              <div className="lg:col-span-7 space-y-5">
                {/* 2A. Bill or kWh Sizing */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-display font-extrabold text-base text-slate-900">
                      <Calculator className="w-4 h-4 text-amber-600" aria-hidden="true" />
                      <span>1. تحديد الحجم من الفاتورة (د.أ) أو الاستهلاك (kWh/شهر)</span>
                    </div>

                    <div className="flex gap-1 bg-slate-100 p-1 rounded-xl text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          onChangeInput({
                            inputMode: 'bill',
                            monthlyBillJod: Math.round(result.monthlyBillJod),
                          })
                        }
                        className={`px-3 py-1.5 font-bold rounded-lg cursor-pointer ${
                          input.inputMode === 'bill' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                        }`}
                      >
                        قسمة الفاتورة (د.أ)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeInput({
                            inputMode: 'kwh',
                            monthlyKwh: result.monthlyKwh,
                          })
                        }
                        className={`px-3 py-1.5 font-bold rounded-lg cursor-pointer ${
                          input.inputMode === 'kwh' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                        }`}
                      >
                        الاستهلاك (kWh/شهر)
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        {input.inputMode === 'bill'
                          ? 'قيمة الفاتورة الشهرية المتوسطة (دينار أردني)'
                          : 'الاستهلاك الشهري المتوسط (كيلوواط ساعة kWh)'}
                      </label>
                      <input
                        type="number"
                        min={10}
                        max={100000}
                        value={input.inputMode === 'bill' ? input.monthlyBillJod : input.monthlyKwh}
                        onChange={(e) => {
                          const v = Math.max(0, Number(e.target.value) || 0);
                          onChangeInput(
                            input.inputMode === 'bill' ? { monthlyBillJod: v } : { monthlyKwh: v }
                          );
                        }}
                        className="w-full px-4 py-3 text-base font-mono-num font-extrabold text-slate-900 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-amber-600"
                      />
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-500">الاستهلاك المكافئ شهرياً:</span>
                        <strong className="font-mono-num text-slate-900">
                          {formatJod(result.monthlyKwh)} kWh
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">الفاتورة المكافئة:</span>
                        <strong className="font-mono-num text-slate-900">
                          {formatNumber(result.monthlyBillJod, 1)} د.أ
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">متوسط سعر الكيلوواط الشرائحي:</span>
                        <strong className="font-mono-num text-amber-800">
                          {Math.round(tariffBreakdown.effectiveAvgRateJod * 1000)} فلس/kWh
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* Coverage target slider */}
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-slate-700">نسبة التغطية المطلوبة من الاستهلاك</span>
                      <span className="font-mono-num font-extrabold text-slate-900">
                        {input.coverageTargetPct ?? 100}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={100}
                      step={5}
                      value={input.coverageTargetPct ?? 100}
                      onChange={(e) => onChangeInput({ coverageTargetPct: Number(e.target.value) })}
                      className="w-full accent-amber-600 cursor-pointer"
                    />
                  </div>
                </div>

                {/* 2B. Governorate, Municipality & Distribution Company */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-display font-extrabold text-base text-slate-900">
                      <MapPin className="w-4 h-4 text-amber-600" aria-hidden="true" />
                      <span>2. المحافظة، البلدية وشركة الكهرباء المختصة</span>
                    </div>
                    <span className="font-mono-num text-xs font-extrabold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg">
                      {result.utility.shortName}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        المحافظة (من محافظات الأردن الـ 12)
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
                            {g.nameAr} ({g.utilityId} · {g.psh} PSH)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        البلدية / اللواء التابع للموقع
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
                        <option value="__custom">إدخال حي/بلدية يدوياً</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      تفاصيل البلدية أو الحي
                    </label>
                    <input
                      type="text"
                      value={input.municipalityAr ?? ''}
                      onChange={(e) => onChangeInput({ municipalityAr: e.target.value })}
                      placeholder={`مثال: ${result.governorate.municipalitiesAr[0]}`}
                      className="w-full px-3.5 py-2 text-xs sm:text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-600"
                    />
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs space-y-1.5 text-slate-700">
                    <div>
                      <strong>شركة الكهرباء التابعة لها:</strong>{' '}
                      <span className="text-slate-900 font-bold">
                        {result.utility.nameAr} ({result.utility.shortName})
                      </span>
                    </div>
                    <div>
                      <strong>شرط القدرة والطور:</strong> حد ربط 1 فاز{' '}
                      <span className="font-mono-num font-bold">{result.utility.singlePhaseLimitKw} kW</span>{' '}
                      · {result.utility.threePhaseNotes}
                    </div>
                  </div>
                </div>

                {/* 2C. Solar Water Heater Toggle + Installation Standards */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
                  <div className="flex items-center gap-2 font-display font-extrabold text-base text-slate-900">
                    <Wrench className="w-4 h-4 text-amber-600" aria-hidden="true" />
                    <span>3. توافر سخان شمسي ومعايير وشروط التركيب</span>
                  </div>

                  {/* Household Consumption Pattern + Solar Water Heater Toggle Switch */}
                  {arch === 'on_grid' && (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
                      <fieldset className="space-y-2">
                        <legend className="block text-xs font-bold text-slate-900 mb-1">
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
                                    name="guide-household-pattern"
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
                        <legend className="block text-xs font-bold text-slate-900">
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
                                  name="guide-peak-consumption-period"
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

                      <p className="text-[11px] text-slate-600 leading-relaxed bg-white border border-slate-200 rounded-lg p-2.5">
                        {NET_BILLING_PATTERN_WHY_NOTE_AR}
                      </p>

                      <div className="flex items-center justify-between gap-3 text-xs pt-2 border-t border-slate-200/70">
                        <label
                          htmlFor="install-solar-heater-toggle"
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
                            id="install-solar-heater-toggle"
                            type="button"
                            dir="ltr"
                            role="switch"
                            aria-checked={usesSolarHeater}
                            aria-label="هل تستخدم سخاناً شمسياً؟"
                            onClick={() => toggleSolarHeater(!usesSolarHeater)}
                            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 border-transparent transition-colors cursor-pointer ${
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
                        {result.dynamicEngineeringRecommendation.bodyAr}
                      </p>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        {LOAD_PROFILE_STUDY_DISCLAIMER_AR}
                      </p>
                    </div>
                  )}

                  {/* Roof type, phase, panel wattage */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        نوع السطح والتركيب
                      </label>
                      <select
                        value={roofStructureType}
                        onChange={(e) => {
                          const nextRt = e.target.value as RoofStructureType;
                          onChangeInput({
                            roofStructureType: nextRt,
                            mountingType: nextRt === 'concrete' ? 'rooftop' : 'elevated',
                          });
                        }}
                        className="w-full px-3 py-2.5 text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl"
                      >
                        {ROOF_STRUCTURE_OPTIONS.map((rt) => (
                          <option key={rt.id} value={rt.id}>
                            {rt.labelAr}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        قدرة اللوح الشمسي المختارة
                      </label>
                      <select
                        value={input.panelWattage}
                        onChange={(e) =>
                          onChangeInput({ panelWattage: Number(e.target.value) as 550 | 580 | 610 | 700 })
                        }
                        className="w-full px-3 py-2.5 text-xs font-mono-num font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl"
                      >
                        <option value={550}>550 W (Tier-1)</option>
                        <option value={580}>580 W (TOPCon)</option>
                        <option value={610}>610 W (N-Type Bifacial)</option>
                        <option value={700}>700 W (مشاريع وهناجر)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      القدرة التعاقدية للعداد الحالي
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          { id: '1_phase', label: 'عداد 1 فاز (حد أقصى 5 kW)' },
                          { id: '3_phase', label: 'عداد 3 فاز (مشاريع وأحمال أعلى)' },
                        ] as const
                      ).map((ph) => (
                        <button
                          key={ph.id}
                          type="button"
                          onClick={() => onChangeInput({ contractualPhase: ph.id })}
                          className={`py-2 px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                            contractualPhase === ph.id
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                        >
                          {ph.label}
                        </button>
                      ))}
                    </div>

                    {contractualPhase === '1_phase' && result.systemSizeKwp > 5 && arch !== 'off_grid' && (
                      <div className="mt-2 flex items-start gap-2 bg-amber-50 border border-amber-300 rounded-xl p-2.5 text-xs text-amber-950">
                        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                        <span>
                          تحذير قيود الفازات: تجاوز 5 كيلوواط على عداد أحادي الفاز غالباً ما يُرفض لدى {result.utility.shortName} ويتطلب موافقة مسبقة لتحويل العداد إلى ثلاث فازات (3-Phase) مع توازن أحمال (Load Balancing) وتكلفة ترقية إضافية (تبدأ الرسوم الرسمية من ~320 د.أ حسب حالة الشبكة).
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Cable distances (IEC 60364) */}
                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        طول كابل DC (متر)
                      </label>
                      <input
                        type="number"
                        min={5}
                        max={200}
                        value={result.dcCableLengthM}
                        onChange={(e) =>
                          onChangeInput({ dcCableLengthM: Math.max(5, Number(e.target.value) || 5) })
                        }
                        className="w-full px-3 py-2 text-xs font-mono-num font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        طول كابل AC (متر)
                      </label>
                      <input
                        type="number"
                        min={3}
                        max={250}
                        value={result.acCableLengthM}
                        onChange={(e) =>
                          onChangeInput({ acCableLengthM: Math.max(3, Number(e.target.value) || 3) })
                        }
                        className="w-full px-3 py-2 text-xs font-mono-num font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Calculated Engineering Summary Column (5 cols) */}
              <div className="lg:col-span-5 space-y-5">
                <div className="bg-slate-900 text-white rounded-2xl p-6 space-y-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-amber-400">
                      نتيجة الحساب الهندسي للنظام
                    </span>
                    <span className="font-mono-num text-xs text-slate-300">
                      PR = {Math.round(result.performanceRatio * 100)}%
                    </span>
                  </div>

                  <div>
                    <div className="text-xs text-slate-300">السعة الشمسية المطلوبة</div>
                    <div className="font-mono-num text-3xl sm:text-4xl font-extrabold text-amber-400 mt-1">
                      {formatNumber(result.systemSizeKwp, 1)} kWp
                    </div>
                    <div className="text-xs text-slate-300 mt-1">
                      {result.panelCount} لوح شمسي بقدرة {input.panelWattage}W · مساحة ~{result.requiredAreaM2} م²
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-800 text-xs">
                    <div className="bg-slate-800/80 rounded-xl p-3">
                      <span className="text-slate-400 block">العاكس القياسي</span>
                      <strong className="font-mono-num text-sm text-white">
                        {result.inverterCapacityKw} kW ({result.inverterCapacityKw > 5 ? '3 فاز' : '1 فاز'})
                      </strong>
                    </div>
                    <div className="bg-slate-800/80 rounded-xl p-3">
                      <span className="text-slate-400 block">الإنتاج السنوي المتوقع</span>
                      <strong className="font-mono-num text-sm text-emerald-400">
                        {formatJod(result.annualGenerationKwh)} kWh
                      </strong>
                    </div>
                    <div className="bg-slate-800/80 rounded-xl p-3">
                      <span className="text-slate-400 block">نسبة الاستهلاك النهاري</span>
                      <strong className="font-mono-num text-sm text-white">
                        {result.selfConsumptionRatioPct}%
                      </strong>
                    </div>
                    <div className="bg-slate-800/80 rounded-xl p-3">
                      <span className="text-slate-400 block">فقدان الحرارة الصيفية (65°C)</span>
                      <strong className="font-mono-num text-sm text-amber-300">
                        -{result.thermalPrBreakdown.summerPeakThermalLossPct}% · PR {Math.round(result.performanceRatio * 100)}%
                      </strong>
                    </div>
                  </div>

                  <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 text-[11px] font-mono-num text-slate-300 text-center" dir="ltr">
                    Energy = {formatNumber(result.systemSizeKwp, 1)} kWp × {result.governorate.psh} PSH × 365 × {result.performanceRatio} = {formatJod(result.annualGenerationKwh)} kWh/yr
                  </div>
                </div>

                {/* Industrial / Commercial Power Factor Check & Sub-Calculator */}
                {(input.sector === 'industrial' ||
                  input.sector === 'commercial' ||
                  result.systemSizeKwp >= 10) && (
                  <PowerFactorSubCalculator
                    defaultLoadKw={result.inverterCapacityKw}
                    monthlyBillJod={result.monthlyBillJod}
                    isIndustrialOrCommercial={
                      input.sector === 'industrial' || input.sector === 'commercial'
                    }
                    systemSizeKwp={result.systemSizeKwp}
                  />
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-2 px-5 py-3 text-xs sm:text-sm font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
                <span>السابق: نوع النظام والمنشأة</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep(3);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-2 px-7 py-3.5 text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl cursor-pointer"
              >
                <span>التالي: خرائط جوجل، الأقمار الصناعية وآلية التركيب</span>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* STEP 3: SATELLITE MAP, COORDINATES, SHADOWS, ANGLES & ENGINEERING PROTOCOL */}
        {/* =============================================================== */}
        {step === 3 && (
          <div className="space-y-6">
            {/* 3A. Google Maps Satellite Interactive Roof Analyzer */}
            <RoofSolarMapAnalyzer
              input={input}
              result={result}
              onChangeInput={onChangeInput}
              embedded={true}
              onOpenShadingSimulator={() => setShowShadingMapper(true)}
            />

            {/* 3B. Satellite Aerial Snapshot + Exact Site Coordinates & Solar Irradiance Telemetry */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
                    <Camera className="w-4 h-4" aria-hidden="true" />
                    <span>توثيق الإحداثيات وصورة السطح من الأقمار الصناعية</span>
                  </div>
                  <h2 className="font-display text-lg font-extrabold text-slate-900 mt-0.5">
                    بطاقة الموقع الجغرافي والإشعاع الشمسي لمحافظة {result.governorate.nameAr}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={handleCopyCoordinates}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer self-start sm:self-auto"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{copiedCoords ? 'تم نسخ الإحداثيات ✓' : 'نسخ الإحداثيات (Lat, Lng)'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* Satellite Snapshot Frame */}
                <div className="lg:col-span-6 rounded-xl overflow-hidden border border-slate-200 bg-slate-900 relative min-h-[220px]">
                  {staticSatelliteUrl && !snapshotError ? (
                    <img
                      src={staticSatelliteUrl}
                      alt={`صورة فضائية للسطح عند الإحداثيات ${activeLat.toFixed(5)}, ${activeLng.toFixed(5)}`}
                      width={640}
                      height={420}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => setSnapshotError(true)}
                      className="w-full h-full object-cover min-h-[220px]"
                    />
                  ) : (
                    <div className="w-full h-full min-h-[220px] flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-slate-200 space-y-2">
                      <Compass className="w-10 h-10 text-amber-400" aria-hidden="true" />
                      <div className="font-mono-num text-sm font-bold text-white">
                        {activeLat.toFixed(5)}° N, {activeLng.toFixed(5)}° E
                      </div>
                      <p className="text-xs text-slate-400 max-w-xs">
                        لقطة الإحداثيات الجغرافية للسطح في {result.governorate.nameAr} (زاوية الاتجاه {result.azimuthDeg}° · الميل {result.tiltDeg}°)
                      </p>
                    </div>
                  )}
                  <div className="absolute bottom-2 right-2 bg-slate-950/85 text-amber-300 font-mono-num text-[11px] px-2.5 py-1 rounded-lg">
                    {activeLat.toFixed(5)}, {activeLng.toFixed(5)}
                  </div>
                </div>

                {/* Coordinates & Governorate Solar Metrics */}
                <div className="lg:col-span-6 grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                    <span className="text-slate-500 block">خط العرض والطول (GPS)</span>
                    <strong className="font-mono-num text-sm text-slate-900 mt-1 block" dir="ltr">
                      {activeLat.toFixed(5)}, {activeLng.toFixed(5)}
                    </strong>
                    <span className="text-[11px] text-slate-500">
                      {input.siteLocation?.addressAr || input.municipalityAr || `مركز ${result.governorate.nameAr}`}
                    </span>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                    <span className="text-slate-500 block">الإشعاع وساعات الذروة</span>
                    <strong className="font-mono-num text-sm text-amber-700 mt-1 block">
                      {result.governorate.psh} PSH ({formatJod(result.governorate.avgAnnualIrradianceKwhM2)} kWh/m²)
                    </strong>
                    <span className="text-[11px] text-slate-500">PVGIS 5.3 / Global Solar Atlas</span>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                    <span className="text-slate-500 block">الزوايا المعتمدة للسطح</span>
                    <strong className="font-mono-num text-sm text-slate-900 mt-1 block">
                      ميل {result.tiltDeg}° · جنوب {result.azimuthDeg}°
                    </strong>
                    <span className="text-[11px] text-emerald-700">
                      كفاءة التوجيه: {result.orientationEfficiencyPct}%
                    </span>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                    <span className="text-slate-500 block">الارتفاع الشمسي والظل</span>
                    <strong className="font-mono-num text-sm text-slate-900 mt-1 block">
                      شمس الشتاء {spacingCalc.winterSunElevDeg}° · فاقد {result.shadingLossPct}%
                    </strong>
                    <span className="text-[11px] text-slate-500">
                      رياح التصميم: {result.governorate.designWindKmh} كم/س
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 3C. ShadingMapper (1m x 1m Grid for Water Tanks / Stairwells / Buildings) */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
                    خرائط الظلال التفاعلية على شبكة السطح (ShadingMapper)
                  </h3>
                  <p className="text-xs text-slate-600">
                    ارسم عوائق السطح (خزانات المياه، بيت الدرج، أو جدران الجارات Parapet walls). تحذير ميداني: خزانات المياه وجدران الجارات في عمّان وإربد تسبب ظلاً شتوياً حاداً للإنتاج؛ لا تعتمد على الحسابات النظرية دون زيارة ميدانية.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowShadingMapper((p) => !p)}
                  className="px-4 py-2 text-xs font-bold text-slate-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-xl cursor-pointer"
                >
                  {showShadingMapper ? 'إخفاء شبكة الظلال' : 'فتح شبكة رسم عوائق السطح'}
                </button>
              </div>

              {showShadingMapper && (
                <ShadingMapper
                  latitudeDeg={activeLat}
                  governorateNameAr={result.governorate.nameAr}
                  mountingType={input.mountingType}
                  requiredAreaM2={result.requiredAreaM2}
                  availableRoofAreaM2={input.availableRoofAreaM2}
                  panelCount={result.panelCount}
                  panelWattage={input.panelWattage}
                  panelAzimuthDeg={result.azimuthDeg}
                  panelTiltDeg={result.tiltDeg}
                  roofWidthM={14}
                  roofDepthM={12}
                  gridBlocks={gridBlocks}
                  activeShadingLossPct={result.shadingLossPct}
                  onChangeGridBlocks={(blocks, weightedLossPct) => {
                    setGridBlocks(blocks);
                    onChangeInput({
                      shadingLossPct: weightedLossPct,
                      hasPartialShading: weightedLossPct > 0,
                    });
                  }}
                  onApplyShadingLoss={(lossPct) =>
                    onChangeInput({ shadingLossPct: lossPct, hasPartialShading: lossPct > 0 })
                  }
                />
              )}
            </div>

            {/* 3D. Engineering Installation Methodology & Spacing / Cold Voc / MPPT / Wind Ballast */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-display text-lg font-extrabold text-slate-900">
                  <Layers className="w-5 h-5 text-amber-600" aria-hidden="true" />
                  <span>آلية التركيب الهندسية والمواصفات الفنية المعتمدة</span>
                </div>
                <span className="font-mono-num text-xs text-slate-600">
                  فقدان حرارة الصيف (65°C): {result.thermalPrBreakdown.summerPeakThermalLossPct}% · التوفير السنوي:{' '}
                  <strong className="text-emerald-700">{formatJod(result.annualSavingsJod)} د.أ</strong>
                </span>
              </div>

              {(!electricalDesign.isWithinInverterVocLimit || electricalDesign.vocAlertAr) && (
                <div className="bg-rose-50 border-2 border-rose-500 text-rose-950 rounded-xl p-3.5 flex items-start gap-2.5 text-xs">
                  <ShieldAlert className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <div className="font-extrabold text-rose-900">
                      تحذير الجهد الشتوي الأقصى (Cold Voc Alert عند {electricalDesign.tMinSiteC}°C)
                    </div>
                    <p className="mt-0.5">{electricalDesign.vocAlertAr}</p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
                  <div className="font-bold text-amber-800">1. التباعد والارتفاع ومنع الظل</div>
                  <div className="font-mono-num text-base font-extrabold text-slate-900">
                    خلوص بين الصفوف: {spacingCalc.recommendedClearGapM} م
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    زاوية الخطوة (Row Pitch): {spacingCalc.rowPitchM} م · رفع الحافة الخلفية للتهوية 15–20 سم (أو 2.3 م للمظلات) مع الابتعاد {spacingCalc.obstacleSetbacks[0]?.recommendedSetbackM ?? 1.8} م شمال العوائق.
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
                  <div className="font-bold text-amber-800">2. الجهد البارد (Voc) ونافذة MPPT</div>
                  <div className="font-mono-num text-base font-extrabold text-slate-900">
                    {electricalDesign.numberOfStrings} سلاسل × {electricalDesign.recommendedPanelsPerString} ألواح
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    شتاءً ({electricalDesign.tMinSiteC}°C):{' '}
                    <strong className={`font-mono-num ${electricalDesign.isWithinInverterVocLimit ? 'text-slate-900' : 'text-rose-700'}`}>
                      {electricalDesign.totalStringVocColdV}V / {electricalDesign.inverterMaxDcLimitV}V
                    </strong>{' '}
                    · صيفاً (65°C):{' '}
                    <strong className={`font-mono-num ${electricalDesign.isWithinMpptWindow ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {electricalDesign.totalStringVmpHotV}V
                    </strong>{' '}
                    (نطاق {electricalDesign.mpptMinV}–{electricalDesign.mpptMaxV}V).
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
                  <div className="font-bold text-amber-800">3. الهيكل وحمل الرياح ({windStructural.designWindKmh} كم/س)</div>
                  <div className="font-mono-num text-base font-extrabold text-slate-900">
                    ثقل {windStructural.ballastKgPerLeg} كغم/رجل · {bomReport.steelGrade}
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    تثبيت {windStructural.anchorBoltSpecAr} مع <strong>Hilti HIT-HY 200</strong>، ومقاطع HDG ≥ 85µm أو ألمنيوم 6005-T5 وعزل مائي بولي يوريثان.
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
                  <div className="font-bold text-amber-800">4. الكوابل (IEC 60364) والحماية</div>
                  <div className="font-mono-num text-base font-extrabold text-slate-900">
                    DC {bomReport.dcCableMm2}mm² ({electricalDesign.dcVoltageDropPct}%) · AC {bomReport.acCableMm2}mm² ({electricalDesign.acVoltageDropPct}%)
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    كابل PV1-F / H1Z2Z2-K (TÜV)، قاطع {electricalDesign.dcBreakerSpecAr}، SPD Type 2، Stäubli MC4 + أداة الكبس المعيارية، وتأريض {bomReport.earthingTargetOhm}.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setStep(2);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-2 px-5 py-3 text-xs sm:text-sm font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
                <span>السابق: الاستهلاك والموقع</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep(4);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-2 px-7 py-3.5 text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl cursor-pointer"
              >
                <span>التالي: مواصفات القطع والتكلفة النهائية</span>
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* STEP 4: ITEMIZED EQUIPMENT SPECS, QUANTITY, UNIT COST & TOTAL PRICE */}
        {/* =============================================================== */}
        {step === 4 && (
          <div className="space-y-6">
            {/* Equipment Selection / Quality Tier Bar */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-bold text-amber-700">تخصيص الماركات والأسعار</span>
                  <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
                    اختر مستوى التجهيزات أو الماركات المعتمدة في الأردن
                  </h2>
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
                      className={`px-3 py-2 text-xs font-bold rounded-lg whitespace-nowrap cursor-pointer ${
                        priority === p.id
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-700 hover:text-slate-900'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">علامة الألواح الشمسية</label>
                  <select
                    value={selectedPv.id}
                    onChange={(e) => {
                      const next = JORDAN_PV_MODULES_CATALOG.find((p) => p.id === e.target.value);
                      setSelectedPvId(e.target.value);
                      if (next) onChangeInput({ panelWattage: next.recommendedWattage });
                    }}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900"
                  >
                    {JORDAN_PV_MODULES_CATALOG.map((pv) => (
                      <option key={pv.id} value={pv.id}>
                        {pv.brand} ({pv.recommendedWattage}W · {pv.pricePerWattJod} د.أ/W)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">العاكس (Inverter)</label>
                  <select
                    value={selectedInverter.id}
                    onChange={(e) => setSelectedInverterId(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900"
                  >
                    {JORDAN_INVERTERS_CATALOG.filter((inv) =>
                      inv.supportedArchitectures.includes(arch)
                    ).map((inv) => (
                      <option key={inv.id} value={inv.id}>
                        {inv.brand} ({inv.estimatedPricePerKwJod} د.أ/kW)
                      </option>
                    ))}
                  </select>
                </div>

                {arch !== 'on_grid' ? (
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">بنك البطاريات</label>
                    <select
                      value={selectedBattery?.id ?? ''}
                      onChange={(e) => setSelectedBatteryId(e.target.value)}
                      className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900"
                    >
                      {JORDAN_BATTERIES_CATALOG.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.brand} ({b.voltageArchitecture} · {b.pricePerKwhJod} د.أ/kWh)
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col justify-center">
                    <span className="text-slate-500">نوع الهيكل والمثبتات</span>
                    <strong className="text-slate-900 mt-0.5">
                      {ROOF_STRUCTURE_OPTIONS.find((r) => r.id === roofStructureType)?.labelAr} · {bomReport.steelGrade}
                    </strong>
                  </div>
                )}
              </div>
            </div>

            {/* Piece-by-Piece Specifications, Quantity, Unit Cost & Total Table */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
                    <PackageCheck className="w-4 h-4" aria-hidden="true" />
                    <span>جدول المواصفات والكميات والتسعير القطعة بالقطعة (BOQ)</span>
                  </div>
                  <h3 className="font-display text-lg font-extrabold text-slate-900 mt-0.5">
                    تفاصيل كل قطعة: الحجم والمواصفة والعدد والسعر بالدينار الأردني
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={handleCopyFullBom}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer self-start sm:self-auto"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{copiedBom ? 'تم نسخ الجدول ✓' : 'نسخ جدول القطع والأسعار'}</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-right min-w-[820px]">
                  <thead className="bg-slate-900 text-white">
                    <tr>
                      <th className="py-3 px-3 font-bold">#</th>
                      <th className="py-3 px-3 font-bold">القطعة / البند</th>
                      <th className="py-3 px-3 font-bold">المواصفات الفنية والحجم</th>
                      <th className="py-3 px-3 font-bold text-center">العدد / الكمية</th>
                      <th className="py-3 px-3 font-bold text-center">تكلفة الوحدة التقديرية</th>
                      <th className="py-3 px-3 font-bold text-left">الإجمالي</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {bomReport.items.map((item) => {
                      const numericQty = typeof item.quantity === 'number' ? item.quantity : Number(item.quantity) || 1;
                      const unitCost = item.estimatedTotalJod / Math.max(1, numericQty);
                      return (
                        <tr key={item.lineNo} className="hover:bg-slate-50/80">
                          <td className="py-3 px-3 font-mono-num font-bold text-slate-500">
                            {item.lineNo}
                          </td>
                          <td className="py-3 px-3">
                            <div className="font-bold text-slate-900">{item.itemNameAr}</div>
                            <div className="text-[11px] text-amber-800">{item.categoryAr}</div>
                          </td>
                          <td className="py-3 px-3 text-slate-700 max-w-sm leading-relaxed">
                            <div>{item.specAr}</div>
                            <div className="text-[11px] text-slate-500 mt-0.5">{item.notesAr}</div>
                          </td>
                          <td className="py-3 px-3 text-center font-mono-num font-extrabold text-slate-900 whitespace-nowrap">
                            {item.quantity} {item.unitAr}
                          </td>
                          <td className="py-3 px-3 text-center font-mono-num text-slate-700 whitespace-nowrap">
                            {unitCost >= 10 ? formatJod(unitCost) : formatNumber(unitCost, 2)} د.أ
                          </td>
                          <td className="py-3 px-3 text-left font-mono-num font-extrabold text-slate-900 whitespace-nowrap">
                            {formatJod(item.estimatedTotalJod)} د.أ
                          </td>
                        </tr>
                      );
                    })}
                    {/* Labor & Engineering Row */}
                    <tr className="bg-slate-50/80">
                      <td className="py-3 px-3 font-mono-num font-bold text-slate-500">
                        {bomReport.items.length + 1}
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-900">
                        التركيب الميكانيكي والكهربائي والإشراف الهندسي
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        تثبيت القواعد، شد العزم، التمديدات، البرمجة والاختبارات التشغيلية (QA/QC)
                      </td>
                      <td className="py-3 px-3 text-center font-mono-num font-bold text-slate-900">
                        1 مشروع
                      </td>
                      <td className="py-3 px-3 text-center font-mono-num text-slate-700">
                        {formatJod(installationLaborAndDesignJod)} د.أ
                      </td>
                      <td className="py-3 px-3 text-left font-mono-num font-extrabold text-slate-900">
                        {formatJod(installationLaborAndDesignJod)} د.أ
                      </td>
                    </tr>
                    {/* Utility Grid Fees Row */}
                    <tr className="bg-slate-50/80">
                      <td className="py-3 px-3 font-mono-num font-bold text-slate-500">
                        {bomReport.items.length + 2}
                      </td>
                      <td className="py-3 px-3 font-bold text-slate-900">
                        معاملات ورسوم الربط والعداد ({result.utility.shortName})
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        {threePhaseUpgradeJod > 0
                          ? 'تقديم المعاملة، فحص شركة التوزيع، ورسوم ترقية العداد إلى 3 فاز'
                          : 'تقديم المعاملة، الفحص الفني، وبرمجة/تبديل عداد التصدير ثنائي الاتجاه'}
                      </td>
                      <td className="py-3 px-3 text-center font-mono-num font-bold text-slate-900">
                        1 معاملة
                      </td>
                      <td className="py-3 px-3 text-center font-mono-num text-slate-700">
                        {formatJod(gridFeeJod + threePhaseUpgradeJod)} د.أ
                      </td>
                      <td className="py-3 px-3 text-left font-mono-num font-extrabold text-slate-900">
                        {formatJod(gridFeeJod + threePhaseUpgradeJod)} د.أ
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Final Grand Total Banner */}
              <div className="bg-slate-900 text-white rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-amber-400">
                    السعر الإجمالي التقديري للمشروع جاهزاً للتشغيل (Turnkey)
                  </div>
                  <div className="font-mono-num text-2xl sm:text-3xl font-extrabold text-white">
                    {formatJod(grandTurnkeyTotalJod)} دينار أردني
                  </div>
                  <p className="text-xs text-slate-300">
                    يشمل المواد ({formatJod(bomReport.totalEstimatedMaterialsJod)} د.أ) + التركيب والهندسة ({formatJod(installationLaborAndDesignJod)} د.أ) + رسوم الربط ({formatJod(gridFeeJod + threePhaseUpgradeJod)} د.أ) · النطاق السوقي: {formatJod(result.estimatedCostMinJod)} – {formatJod(result.estimatedCostMaxJod)} د.أ
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={onOpenReportModal}
                    className="inline-flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl cursor-pointer"
                  >
                    <FileText className="w-4 h-4" aria-hidden="true" />
                    <span>إصدار التقرير الهندسي PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenQuotePage}
                    className="inline-flex items-center gap-2 px-4 py-3 text-xs sm:text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl cursor-pointer"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>طلب 3 عروض أسعار بهذه المواصفات</span>
                  </button>
                </div>
              </div>

              {/* Engineering Disclaimer beside Results */}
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
              {/* Printable Contractor Checklist, Buyer Advice & Field Alerts */}
              <ContractorChecklistAndFieldAlerts
                systemSizeKwp={result.systemSizeKwp}
                utilityNameAr={result.utility.shortName}
              />
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setStep(3);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="inline-flex items-center gap-2 px-5 py-3 text-xs sm:text-sm font-bold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
                <span>السابق: خرائط جوجل وآلية التركيب</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SystemInstallationGuidePage;
