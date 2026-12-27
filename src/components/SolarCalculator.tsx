import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  BatteryCharging,
  Building2,
  Cable,
  Calculator,
  Camera,
  CheckCircle2,
  ChevronDown,
  Compass,
  Factory,
  FileText,
  HardHat,
  HelpCircle,
  Home,
  Info,
  Leaf,
  LineChart as LineChartIcon,
  Loader2,
  MapPin,
  Maximize2,
  MessageCircle,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Thermometer,
  Wrench,
  Zap,
} from 'lucide-react';
import { formatJordanPriceDateAr, usePrices } from '../lib/hooks/usePrices';
import {
  HOUSEHOLD_CONSUMPTION_PATTERNS,
  HouseholdConsumptionPatternId,
  InputMode,
  JORDAN_GOVERNORATES,
  LOAD_PROFILE_OPTIONS,
  LOAD_PROFILE_STUDY_DISCLAIMER_AR,
  LoadProfileId,
  MountingType,
  NET_BILLING_PATTERN_WHY_NOTE_AR,
  PEAK_CONSUMPTION_PERIODS,
  PanelWattage,
  PeakConsumptionPeriodId,
  ROOF_STRUCTURE_OPTIONS,
  RoofStructureType,
  SEASON_PROFILE_OPTIONS,
  SECTOR_OPTIONS,
  SeasonProfileId,
  SectorType,
  getHouseholdPatternOption,
  getPeakConsumptionPeriodOption,
  resolveEffectivePatternDaytimePct,
} from '../data/jordanSolarData';
import {
  JORDAN_INVERTERS_CATALOG,
  JORDAN_PV_MODULES_CATALOG,
} from '../data/jordanEquipmentCatalog';
import {
  PANEL_TECHNOLOGY_PRESETS,
  PanelTechnologyId,
  getPanelTechnologyPreset,
} from '../utils/engineeringAssumptions';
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
import { validateMeterPhaseRequirements } from '../utils/meterPhaseValidator';
import { inputValidator } from '../utils/inputValidator';
import { InputValidationMessage } from './InputValidationMessage';
import { MeterPhaseValidationCard } from './MeterPhaseValidationCard';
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
const JordanGovernoratesClimateCharts = lazy(() =>
  import('./JordanGovernoratesClimateCharts').then((m) => ({
    default: m.JordanGovernoratesClimateCharts,
  }))
);
const PvgisGovernorateIrradianceTable = lazy(() =>
  import('./PvgisGovernorateIrradianceTable').then((m) => ({
    default: m.PvgisGovernorateIrradianceTable,
  }))
);
const TiltAngleOptimizerTool = lazy(() =>
  import('./TiltAngleOptimizerTool').then((m) => ({
    default: m.TiltAngleOptimizerTool,
  }))
);
const ElectricityCostComparisonChart = lazy(() =>
  import('./ElectricityCostComparisonChart').then((m) => ({
    default: m.ElectricityCostComparisonChart,
  }))
);
import { AccordionCard } from './AccordionCard';
import { EngineeringMethodologyModal } from './EngineeringMethodologyModal';
import { InverterMarketComparisonPanel } from './InverterMarketComparisonPanel';
import { PowerFactorSubCalculator } from './PowerFactorSubCalculator';
import { SolarPdfReport } from './SolarPdfReport';

export type CalculatorResultTab =
  | 'summary'
  | 'financial'
  | 'roof_map'
  | 'tilt_angle'
  | 'shading_sim'
  | 'maintenance'
  | 'bos';

const TAB_PANEL_VARIANTS = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir >= 0 ? -18 : 18,
    y: 6,
    scale: 0.992,
  }),
  center: {
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir >= 0 ? 14 : -14,
    y: -4,
    scale: 0.995,
  }),
};

const TAB_PANEL_TRANSITION = {
  duration: 0.22,
  ease: [0.16, 1, 0.3, 1] as const,
};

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
  asPrimaryHeading?: boolean;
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
  asPrimaryHeading = false,
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const modeParam = searchParams.get('mode');
  const tabParam = searchParams.get('tab');
  const [calcMode, setCalcMode] = useState<'simple' | 'engineer'>(() =>
    modeParam === 'engineer' ? 'engineer' : 'simple'
  );
  const [showFullReportPreview, setShowFullReportPreview] = useState(false);
  const {
    data: livePrices,
    isLoading: isRefreshingPrices,
    refresh: refreshPrices,
  } = usePrices();

  const resultTabs = useMemo(
    () =>
      [
        { id: 'summary' as const, label: 'ملخص النظام' },
        {
          id: 'financial' as const,
          label: calcMode === 'simple' ? 'التوفير المالي' : 'التحليل المالي',
        },
        { id: 'roof_map' as const, label: 'خرائط جوجل والسطح' },
        { id: 'tilt_angle' as const, label: 'زاوية الميل المثلى' },
        ...(calcMode === 'engineer'
          ? [
              { id: 'shading_sim' as const, label: 'محاكي الظلال 3D' },
              { id: 'maintenance' as const, label: 'جدول الصيانة' },
            ]
          : []),
        {
          id: 'bos' as const,
          label: calcMode === 'simple' ? 'القطع المناسبة' : 'مكونات النظام',
        },
      ] satisfies Array<{ id: CalculatorResultTab; label: string }>,
    [calcMode]
  );

  const prevTabRef = useRef<CalculatorResultTab>(activeTab);
  const [tabDirection, setTabDirection] = useState<number>(1);

  useEffect(() => {
    if (prevTabRef.current !== activeTab) {
      const prevIdx = resultTabs.findIndex((t) => t.id === prevTabRef.current);
      const nextIdx = resultTabs.findIndex((t) => t.id === activeTab);
      if (prevIdx !== -1 && nextIdx !== -1) {
        setTabDirection(nextIdx > prevIdx ? 1 : -1);
      }
      prevTabRef.current = activeTab;
    }
  }, [activeTab, resultTabs]);

  const selectResultTab = (nextTab: CalculatorResultTab) => {
    if (nextTab === activeTab) return;
    const prevIdx = resultTabs.findIndex((t) => t.id === activeTab);
    const nextIdx = resultTabs.findIndex((t) => t.id === nextTab);
    if (prevIdx !== -1 && nextIdx !== -1) {
      setTabDirection(nextIdx > prevIdx ? 1 : -1);
    }
    prevTabRef.current = activeTab;
    onTabChange(nextTab);
  };

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    currentIndex: number
  ) => {
    let targetIndex: number | null = null;
    if (e.key === 'ArrowLeft') {
      targetIndex = (currentIndex + 1) % resultTabs.length;
    } else if (e.key === 'ArrowRight') {
      targetIndex = (currentIndex - 1 + resultTabs.length) % resultTabs.length;
    } else if (e.key === 'Home') {
      targetIndex = 0;
    } else if (e.key === 'End') {
      targetIndex = resultTabs.length - 1;
    }
    if (targetIndex !== null) {
      e.preventDefault();
      const targetTab = resultTabs[targetIndex];
      selectResultTab(targetTab.id);
      document.getElementById(`calc-tab-${targetTab.id}`)?.focus();
    }
  };
  const [showMethodologyModal, setShowMethodologyModal] = useState(false);
  const [showGovernoratesMapTable, setShowGovernoratesMapTable] = useState(false);
  const [billOcrStatus, setBillOcrStatus] = useState<{
    loading: boolean;
    error: string | null;
    note: string | null;
  }>({ loading: false, error: null, note: null });

  const handleBillImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setBillOcrStatus({
        loading: false,
        error: 'حجم صورة الفاتورة يتجاوز 6 ميجابايت؛ يرجى ضغط الصورة والمحاولة مجدداً.',
        note: null,
      });
      return;
    }
    setBillOcrStatus({ loading: true, error: null, note: null });
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const dataUrl = typeof reader.result === 'string' ? reader.result : '';
        const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
        const resp = await fetch('/api/bill/extract', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            imageBase64: base64,
            mimeType: file.type || 'image/jpeg',
          }),
          signal: AbortSignal.timeout(15000),
        });
        const contentType = (resp.headers.get('content-type') || '').toLowerCase();
        const rawText = await resp.text();
        if (!contentType.includes('application/json') || rawText.trimStart().startsWith('<')) {
          throw new Error('خدمة قراءة الفاتورة غير متاحة مؤقتاً؛ يمكنك إدخال الاستهلاك (kWh) يدوياً.');
        }
        const data = JSON.parse(rawText) as {
          ok?: boolean;
          error?: string;
          monthlyKwh?: number | null;
          billJod?: number | null;
          auxiliaryFeesJod?: number | null;
          subscriptionNumber?: string | null;
          tariffSectorGuess?: SectorType | 'unknown';
          meterPhaseGuess?: '1_phase' | '3_phase' | 'unknown';
          utilityIdGuess?: 'JEPCO' | 'IDECO' | 'EDCO' | 'unknown';
          billingMonthAr?: string;
          confidence?: string;
          notesAr?: string;
        };
        if (!resp.ok || !data.ok) {
          throw new Error(data.error || 'تعذر قراءة بيانات الفاتورة تلقائياً.');
        }
        const hasReadableValue =
          (typeof data.monthlyKwh === 'number' && data.monthlyKwh > 0) ||
          (typeof data.billJod === 'number' && data.billJod > 0);
        if (!hasReadableValue) {
          setBillOcrStatus({
            loading: false,
            error:
              data.notesAr ||
              'صورة الفاتورة غير واضحة بما يكفي لقراءة الاستهلاك؛ يمكنك إدخال قيمة kWh أو الفاتورة يدوياً.',
            note: null,
          });
          return;
        }
        const patch: Partial<CalculatorInput> = {};
        if (typeof data.monthlyKwh === 'number' && data.monthlyKwh > 0) {
          patch.inputMode = 'kwh';
          patch.monthlyKwh = Math.round(data.monthlyKwh);
        } else if (typeof data.billJod === 'number' && data.billJod > 0) {
          patch.inputMode = 'bill';
          patch.monthlyBillJod = Math.round(data.billJod);
        }
        if (typeof data.auxiliaryFeesJod === 'number' && data.auxiliaryFeesJod >= 0) {
          patch.auxiliaryFeesJod = Math.round(data.auxiliaryFeesJod * 10) / 10;
        }
        if (
          data.tariffSectorGuess &&
          data.tariffSectorGuess !== 'unknown'
        ) {
          patch.sector = data.tariffSectorGuess;
        }
        if (data.meterPhaseGuess === '1_phase' || data.meterPhaseGuess === '3_phase') {
          patch.contractualPhase = data.meterPhaseGuess;
        }
        if (data.utilityIdGuess && data.utilityIdGuess !== 'unknown') {
          const currentGov = JORDAN_GOVERNORATES.find((g) => g.id === input.governorateId);
          if (currentGov && currentGov.utilityId !== data.utilityIdGuess) {
            const matchedGov = JORDAN_GOVERNORATES.find((g) => g.utilityId === data.utilityIdGuess);
            if (matchedGov) patch.governorateId = matchedGov.id;
          }
        }
        onChangeInput(patch);

        const extractedBits: string[] = [];
        if (data.utilityIdGuess && data.utilityIdGuess !== 'unknown') {
          extractedBits.push(`الشركة: ${data.utilityIdGuess}`);
        }
        if (data.subscriptionNumber) {
          extractedBits.push(`رقم الاشتراك: ${data.subscriptionNumber}`);
        }
        if (typeof data.monthlyKwh === 'number' && data.monthlyKwh > 0) {
          extractedBits.push(`الاستهلاك: ${Math.round(data.monthlyKwh)} kWh`);
        }
        if (typeof data.billJod === 'number' && data.billJod > 0) {
          extractedBits.push(`قيمة الفاتورة: ${data.billJod} د.أ`);
        }
        const summaryHeader =
          extractedBits.length > 0 ? `${extractedBits.join(' · ')} — ` : '';

        setBillOcrStatus({
          loading: false,
          error: null,
          note:
            `${summaryHeader}${
              data.notesAr ||
              'تمت قراءة الفاتورة وتحديث حقول الحاسبة تلقائياً.'
            }`,
        });
      } catch (err) {
        setBillOcrStatus({
          loading: false,
          error:
            err instanceof Error
              ? err.message
              : 'حدث خطأ أثناء استخراج بيانات الفاتورة.',
          note: null,
        });
      }
    };
    reader.onerror = () => {
      setBillOcrStatus({
        loading: false,
        error: 'تعذر قراءة الملف المختار من الجهاز.',
        note: null,
      });
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (modeParam === 'engineer' || modeParam === 'simple') {
      setCalcMode(modeParam);
    }
  }, [modeParam]);

  useEffect(() => {
    if (
      tabParam === 'roof_map' ||
      tabParam === 'tilt_angle' ||
      tabParam === 'shading_sim' ||
      tabParam === 'financial' ||
      tabParam === 'maintenance' ||
      tabParam === 'bos' ||
      tabParam === 'summary'
    ) {
      onTabChange(tabParam);
    }
  }, [tabParam]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleCalcModeChange = (nextMode: 'simple' | 'engineer') => {
    setCalcMode(nextMode);
    if (nextMode === 'simple' && (activeTab === 'shading_sim' || activeTab === 'maintenance')) {
      onTabChange('summary');
    }
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('mode', nextMode);
    setSearchParams(nextParams, { replace: true });
  };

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

  const handleHouseholdPatternChange = (patternId: HouseholdConsumptionPatternId) => {
    const opt = getHouseholdPatternOption(patternId);
    const activePeak = input.peakConsumptionPeriod ?? result.peakConsumptionPeriod;
    const patch: Partial<CalculatorInput> = {
      householdPattern: patternId,
      loadProfileId:
        input.sector === 'commercial' || input.sector === 'industrial'
          ? 'commercial_workshop'
          : opt.mappedLoadProfileId,
    };
    if (result.systemArchitecture === 'on_grid') {
      patch.selfConsumptionRatioPct =
        input.sector === 'industrial'
          ? 82
          : resolveEffectivePatternDaytimePct(patternId, activePeak);
    }
    onChangeInput(patch);
  };

  const handlePeakPeriodChange = (periodId: PeakConsumptionPeriodId) => {
    const activePattern = input.householdPattern ?? result.householdPattern;
    const patch: Partial<CalculatorInput> = {
      peakConsumptionPeriod: periodId,
    };
    if (result.systemArchitecture === 'on_grid') {
      patch.selfConsumptionRatioPct =
        input.sector === 'industrial'
          ? 82
          : resolveEffectivePatternDaytimePct(activePattern, periodId);
    }
    onChangeInput(patch);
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
      const activePattern = input.householdPattern ?? result.householdPattern;
      const activePeak = input.peakConsumptionPeriod ?? result.peakConsumptionPeriod;
      const patternOpt = getHouseholdPatternOption(activePattern);
      const usesSolarHeater =
        input.waterHeaterType !== 'electric_heater' && !input.daytimeHeaterOrPump;
      const profileId: LoadProfileId =
        input.loadProfileId ??
        (input.sector === 'commercial' || input.sector === 'industrial'
          ? 'commercial_workshop'
          : patternOpt.mappedLoadProfileId);
      onChangeInput({
        systemArchitecture: 'on_grid',
        selfConsumptionRatioPct:
          input.sector === 'industrial'
            ? 82
            : input.sector === 'commercial'
              ? 70
              : input.householdPattern || input.peakConsumptionPeriod
                ? resolveEffectivePatternDaytimePct(activePattern, activePeak)
                : resolveDaytimePctForProfile(profileId, input.sector, usesSolarHeater),
      });
    }
  };

  const handleSectorChange = (sectorId: SectorType) => {
    const activePattern = input.householdPattern ?? result.householdPattern;
    const activePeak = input.peakConsumptionPeriod ?? result.peakConsumptionPeriod;
    const activePatternOpt = getHouseholdPatternOption(activePattern);
    const nextProfile: LoadProfileId =
      sectorId === 'industrial' || sectorId === 'commercial'
        ? 'commercial_workshop'
        : activePatternOpt.mappedLoadProfileId;
    const patch: Partial<CalculatorInput> = {
      sector: sectorId,
      loadProfileId: nextProfile,
    };
    if (result.systemArchitecture === 'on_grid') {
      patch.selfConsumptionRatioPct =
        sectorId === 'industrial'
          ? 82
          : sectorId === 'commercial'
            ? 55
            : resolveEffectivePatternDaytimePct(activePattern, activePeak);
    }
    onChangeInput(patch);
  };

  const renderConversionBar = () => {
    const whatsappReviewText = encodeURIComponent(
      `مرحباً، أرغب في مراجعة هندسية مستقلة لعرض السعر الذي استلمته قبل التوقيع.\n` +
        `تفاصيل النظام التقديري من شمسنا الأردن:\n` +
        `- المحافظة: ${result.governorate.nameAr}\n` +
        `- الاستهلاك الشهري: ${formatJod(result.monthlyKwh)} kWh\n` +
        `- السعة المقترحة: ${formatNumber(result.systemSizeKwp, 1)} kWp (${result.panelCount} لوح)\n` +
        `- نوع النظام: ${result.systemArchitecture === 'hybrid' ? `هجين + بطارية ${result.batteryKwh} kWh` : result.systemArchitecture === 'off_grid' ? 'مستقل Off-Grid' : 'متصل بالشبكة On-Grid'}`
    );

    return (
      <div className="bg-slate-900 text-white rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-amber-300 font-semibold mb-1">
            الخطوة التالية لتنفيذ مشروعك في {result.governorate.nameAr}
          </div>
          <h3 className="font-display text-base sm:text-lg font-bold">
            اطلب مراجعة هندسية مستقلة لعرض السعر أو حمّل الدراسة الكاملة
          </h3>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 shrink-0">
          <a
            href={`https://wa.me/962770795947?text=${whatsappReviewText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-xl transition-colors whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            <span>طلب مراجعة هندسية لعرض سعر</span>
          </a>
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
            <span>تحميل PDF مجاني</span>
          </button>
        </div>
      </div>
    );
  };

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

        {/* Audience Separation Tabs: Homeowner Simple Mode vs Specialist Engineer Mode */}
        <div className="mb-6 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold text-amber-700 mb-1 flex items-center gap-1.5">
                <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
                <span>تبويبات الفصل بين الحاسبة السريعة والتحليلات المتقدمة</span>
              </p>
              {asPrimaryHeading ? (
                <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                  {calcMode === 'simple'
                    ? 'الحاسبة الشمسية الفورية في الأردن (من الفاتورة أو الاستهلاك)'
                    : 'الحاسبة الشمسية الفورية — وضع التحليل الكهربائي المتقدم'}
                </h1>
              ) : (
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                  {calcMode === 'simple'
                    ? 'الخدمات السريعة للزوار: حاسبة منزلية مبسطة'
                    : 'التحليلات المتقدمة للمهندسين: معادلات وتحقق كهربائي'}
                </h2>
              )}
              <p className="text-xs sm:text-sm text-slate-600 mt-1">
                {calcMode === 'simple' ? (
                  'نتائج مباشرة لحجم النظام والتكلفة والتوفير وعدد الألواح بدون مصطلحات هندسية معقدة.'
                ) : (
                  <>
                    كامل الإعدادات والتحليلات المتقدمة: معامل الأداء PR، الجهد البارد Voc، نافذة MPPT، كوابل IEC 60364، وراسم الظلال. للمشاريع التجارية والصناعية أو التصميم الكامل من 5 مراحل انتقل إلى{' '}
                    <Link to="/pro-calculator" className="font-bold text-amber-800 underline underline-offset-2">
                      الحاسبة المتطورة
                    </Link>{' '}
                    أو{' '}
                    <Link to="/engineer" className="font-bold text-amber-800 underline underline-offset-2">
                      نظام المهندس
                    </Link>
                    .
                  </>
                )}
              </p>
            </div>

            <div
              role="tablist"
              aria-label="فصل الحاسبة بين الخدمات السريعة للزوار والتحليلات المتقدمة للمهندسين"
              className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-1.5 bg-slate-100 border border-slate-200 rounded-2xl shrink-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={calcMode === 'simple'}
                onClick={() => handleCalcModeChange('simple')}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-extrabold rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  calcMode === 'simple'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-700 hover:bg-white hover:text-slate-900'
                }`}
              >
                <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>الخدمات السريعة للزوار</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={calcMode === 'engineer'}
                onClick={() => handleCalcModeChange('engineer')}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-extrabold rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  calcMode === 'engineer'
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-white hover:text-slate-900'
                }`}
              >
                <HardHat className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>التحليلات المتقدمة للمهندسين</span>
              </button>
            </div>
          </div>

          {calcMode === 'engineer' && (
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span className="font-mono-num">
                PR الفعال = {Math.round(result.performanceRatio * 100)}% · Pure PR = {result.pureSystemPrPct}% · PVGIS POA = {result.specificYieldPoaKwhPerKwp} kWh/kWp/yr
              </span>
              {onOpenMethodology ? (
                <button
                  type="button"
                  onClick={onOpenMethodology}
                  className="font-extrabold text-amber-800 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
                >
                  فتح صفحة المنهجية العلمية والمعادلات ←
                </button>
              ) : (
                <Link
                  to="/methodology?track=engineer&tab=equations"
                  className="font-extrabold text-amber-800 hover:text-slate-900 underline underline-offset-4"
                >
                  فتح صفحة المنهجية العلمية والمعادلات ←
                </Link>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Controls Column */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
            {/* 1. Input Mode Toggle (kWh recommended first + OCR Bill Extractor) */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-sm font-bold text-slate-900">
                  1. طريقة إدخال الاستهلاك الشهري
                </label>
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-lg cursor-pointer transition-colors">
                  {billOcrStatus.loading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{billOcrStatus.loading ? 'جاري قراءة الفاتورة...' : 'استخراج من صورة الفاتورة'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleBillImageUpload}
                    disabled={billOcrStatus.loading}
                    className="sr-only"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => handleModeSwitch('kwh')}
                  className={`py-2.5 px-3 text-xs sm:text-sm font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    !isBillMode
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  الاستهلاك الفعلي (kWh) ★
                </button>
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
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                الإدخال بوحدة <strong className="text-slate-900">كيلوواط/ساعة (kWh)</strong> أدق هندسياً لأنه يتجنب تداخل رسوم النفايات وفلس الريف وضرائب الفاتورة.
              </p>

              {billOcrStatus.error && (
                <div className="text-[11px] text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {billOcrStatus.error}
                </div>
              )}
              {billOcrStatus.note && (
                <div className="text-[11px] text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                  {billOcrStatus.note}
                </div>
              )}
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

              {(() => {
                const isResidentialSector =
                  input.sector === 'residential_subsidized' ||
                  input.sector === 'residential_unsubsidized';
                const consumptionValidation = isBillMode
                  ? inputValidator.validateMonthlyBill(input.monthlyBillJod, {
                      isResidential: isResidentialSector,
                    })
                  : inputValidator.validateMonthlyConsumption(input.monthlyKwh, {
                      isResidential: isResidentialSector,
                    });
                const systemSizeValidation = inputValidator.validateSystemSize(
                  result.systemSizeKwp,
                  { isResidential: isResidentialSector }
                );
                const roofRatioValidation = inputValidator.validateRoofToSystemRatio(
                  result.systemSizeKwp,
                  input.availableRoofAreaM2 ?? null,
                  input.mountingType
                );
                const inputBorderClass =
                  consumptionValidation.severity === 'error'
                    ? 'input-error border-rose-500 bg-rose-50/40 focus:ring-rose-500'
                    : consumptionValidation.severity === 'warning'
                    ? 'input-warning border-amber-500 bg-amber-50/30 focus:ring-amber-500'
                    : 'border-slate-200 bg-slate-50 focus:ring-amber-500 focus:bg-white';

                return (
                  <>
                    <div className="relative flex items-center">
                      <input
                        id="consumption-input"
                        type="number"
                        min={isBillMode ? 5 : 50}
                        max={isBillMode ? 50000 : 500000}
                        step={isBillMode ? 5 : 25}
                        aria-invalid={consumptionValidation.severity === 'error'}
                        aria-describedby="consumption-input-error"
                        value={isBillMode ? input.monthlyBillJod : input.monthlyKwh}
                        onChange={(e) => {
                          const raw = e.target.value;
                          const val = raw === '' ? 0 : Number(raw);
                          if (isBillMode) {
                            onChangeInput({ monthlyBillJod: Math.max(0, Number.isFinite(val) ? val : 0) });
                          } else {
                            onChangeInput({ monthlyKwh: Math.max(0, Number.isFinite(val) ? val : 0) });
                          }
                        }}
                        className={`w-full px-4 py-3 text-base sm:text-lg font-mono-num font-bold text-slate-900 border-2 rounded-xl focus:outline-none focus:ring-2 transition-colors ${inputBorderClass}`}
                      />
                      <span className="absolute left-4 text-xs font-semibold text-slate-500 pointer-events-none">
                        {isBillMode ? 'دينار / شهر' : 'kWh / شهر'}
                      </span>
                    </div>
                    <InputValidationMessage
                      id="consumption-input-error"
                      outcome={consumptionValidation}
                    />
                    {consumptionValidation.severity === 'valid' &&
                      systemSizeValidation.severity !== 'valid' && (
                        <InputValidationMessage outcome={systemSizeValidation} />
                      )}
                    {roofRatioValidation.severity !== 'valid' && (
                      <InputValidationMessage outcome={roofRatioValidation} />
                    )}
                  </>
                );
              })()}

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

              {isBillMode && (
                <div className="mt-3 bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <label htmlFor="aux-fees-input" className="font-bold text-slate-800">
                      رسوم النفايات والخدمات غير الكهربائية بالفاتورة (د.أ)
                    </label>
                    <input
                      id="aux-fees-input"
                      type="number"
                      min={0}
                      max={150}
                      step={0.5}
                      value={input.auxiliaryFeesJod ?? 0}
                      onChange={(e) =>
                        onChangeInput({
                          auxiliaryFeesJod: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="w-24 px-2.5 py-1 text-xs font-mono-num font-bold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500">
                    تُخصم هذه الرسوم المقطوعة قبل فك شرائح التعرفة حتى لا تتضخم سعة النظام المقترحة.
                  </p>
                </div>
              )}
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

              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    selectResultTab('roof_map');
                    document.getElementById('site-analyzer')?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'start',
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-300 text-xs font-extrabold text-amber-900 hover:bg-amber-100 transition-colors cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
                  <span>
                    {input.siteLocation
                      ? 'تعديل موقع المنزل والسطح عبر خرائط جوجل'
                      : 'تحديد موقع المنزل والسطح والاتجاه عبر خرائط جوجل'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowGovernoratesMapTable((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-amber-900 underline underline-offset-4 cursor-pointer min-h-[36px]"
                  aria-expanded={showGovernoratesMapTable}
                >
                  <span>
                    {showGovernoratesMapTable
                      ? 'إخفاء مقارنة الإشعاع الشمسي لمحافظات الأردن الـ 12'
                      : 'مقارنة الإشعاع (PSH) للمحافظات الـ 12'}
                  </span>
                </button>
              </div>

              {showGovernoratesMapTable && (
                <div className="mt-2.5">
                  <Suspense
                    fallback={
                      <div className="min-h-[260px] flex items-center justify-center p-4 text-xs text-slate-500 border border-slate-200 rounded-xl bg-slate-50">
                        جاري تحميل جدول المحافظات (PVGIS 5.3)...
                      </div>
                    }
                  >
                    <PvgisGovernorateIrradianceTable
                      selectedGovernorateId={input.governorateId}
                      onSelectGovernorate={(govId) => onChangeInput({ governorateId: govId })}
                      monthlyKwh={result.monthlyKwh}
                      performanceRatio={result.performanceRatio}
                      compact
                    />
                  </Suspense>
                </div>
              )}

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

              {(isIndustrial || (input.sector === 'commercial' && result.systemSizeKwp > 30) || result.systemSizeKwp > 30) && (
                <div className="mt-2.5 bg-amber-50 border border-amber-300 rounded-xl px-3.5 py-2.5 text-xs text-amber-950 leading-relaxed space-y-1.5">
                  <div>
                    <strong className="text-slate-900">شرط إلزامي للمشاريع الصناعية والتجارية (&gt; 30 kW):</strong>{' '}
                    ضرورة فحص معامل القدرة (<span className="font-mono-num">Power Factor</span>) وتركيب بنوك المكثفات (<span className="font-mono-num">PFC</span>) لتجنب غرامات <span className="font-mono-num">JEPCO/EDCO</span> على الطاقة غير الفعالة (<span className="font-mono-num">kVARh</span>)، وتقييم تأثير النظام الشمسي على حماية الشبكة الداخلية.
                  </div>
                  {isIndustrial && (
                    <div className="text-amber-900">
                      ملاحظة: يغطي الحساب استهلاك الطاقة الفعالة (<span className="font-mono-num">kWh</span>) فقط ولا يشمل تعرفة الحمل الأقصى (<span className="font-mono-num">Maximum Demand Charge</span>).
                    </div>
                  )}
                </div>
              )}

              {/* Contractual Phase Type (1-Phase vs 3-Phase) */}
              <div className="mt-3 pt-3 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-900">نوع اشتراك العداد الحالي لديك:</span>
                  <span className="text-[11px] font-mono-num text-slate-500">
                    {result.phaseContractStatusAr}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
                  <button
                    type="button"
                    onClick={() => onChangeInput({ contractualPhase: '1_phase' })}
                    className={`py-2 px-2.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                      (input.contractualPhase ?? '1_phase') === '1_phase'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    1 فاز (Single Phase)
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeInput({ contractualPhase: '3_phase' })}
                    className={`py-2 px-2.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                      input.contractualPhase === '3_phase'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    3 فاز (Three Phase)
                  </button>
                </div>
                {(input.contractualPhase ?? '1_phase') === '1_phase' &&
                  (result.inverterCapacityKw > 5 || result.systemSizeKwp > 6) &&
                  result.systemArchitecture !== 'off_grid' && (
                    <div
                      role="status"
                      aria-live="polite"
                      className="bg-amber-50 border border-amber-300 border-r-4 border-r-amber-500 text-amber-950 rounded-xl px-3.5 py-2.5 text-xs leading-relaxed flex items-start gap-2"
                    >
                      <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        <strong>ملاحظة:</strong> هذا الحجم ({result.systemSizeKwp} kWp / عاكس {result.inverterCapacityKw} kW) يستلزم ترقية العداد لثلاثي الطور (3 فاز)، مما يضيف حوالي <strong>400–550 د.أ</strong> للتكلفة الإجمالية حسب حالة الشبكة ومتطلبات شركة التوزيع.
                      </span>
                    </div>
                  )}
                {result.phaseMismatchAlertAr &&
                  !(
                    (input.contractualPhase ?? '1_phase') === '1_phase' &&
                    (result.inverterCapacityKw > 5 || result.systemSizeKwp > 6)
                  ) && (
                    <div className="bg-amber-50 border border-amber-300 text-amber-950 rounded-xl px-3 py-2 text-[11px] leading-relaxed">
                      {result.phaseMismatchAlertAr}
                    </div>
                  )}
              </div>
            </div>

            {/* Household Consumption Pattern & Peak Period Selectors (Visible in both Simple & Engineer modes under Net Billing) */}
            {result.systemArchitecture !== 'off_grid' && result.billingScheme === 'net_billing' && (
              <div className="pt-3 border-t border-slate-100 space-y-4">
                <fieldset className="space-y-2.5">
                  <legend className="text-sm font-bold text-slate-900 mb-1">
                    4. ما هو النمط الأغلب في منزلك؟
                  </legend>
                  <div
                    className="grid grid-cols-1 sm:grid-cols-2 gap-2"
                    role="radiogroup"
                    aria-label="ما هو النمط الأغلب في منزلك؟"
                  >
                    {HOUSEHOLD_CONSUMPTION_PATTERNS.map((pattern, idx) => {
                      const checked = result.householdPattern === pattern.id;
                      const spanLast = idx === HOUSEHOLD_CONSUMPTION_PATTERNS.length - 1;
                      return (
                        <label
                          key={pattern.id}
                          className={`min-h-[44px] w-full text-right px-3 py-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                            spanLast ? 'sm:col-span-2' : ''
                          } ${
                            checked
                              ? 'bg-amber-50/80 border-amber-500 text-slate-950'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <input
                              type="radio"
                              name="calc-household-pattern"
                              value={pattern.id}
                              checked={checked}
                              onChange={() => handleHouseholdPatternChange(pattern.id)}
                              className="h-4 w-4 accent-amber-600 shrink-0 cursor-pointer"
                            />
                            <span className="min-w-0">
                              <span className="block text-xs sm:text-sm font-bold text-slate-900">
                                {pattern.labelAr}
                              </span>
                              <span className="block text-[11px] text-slate-600 mt-0.5 leading-snug">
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
                  <legend className="text-sm font-bold text-slate-900">
                    5. ما هي الفترة الأكثر استهلاكاً للكهرباء؟
                  </legend>
                  <div
                    className="grid grid-cols-2 sm:grid-cols-5 gap-1.5"
                    role="radiogroup"
                    aria-label="ما هي الفترة الأكثر استهلاكاً للكهرباء؟"
                  >
                    {PEAK_CONSUMPTION_PERIODS.map((period) => {
                      const activePeak = result.peakConsumptionPeriod ?? input.peakConsumptionPeriod;
                      const checked = activePeak === period.id;
                      return (
                        <label
                          key={period.id}
                          className={`min-h-[44px] px-2 py-2 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                            checked
                              ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:text-slate-900'
                          }`}
                        >
                          <input
                            type="radio"
                            name="calc-peak-consumption-period"
                            value={period.id}
                            checked={checked}
                            onChange={() => handlePeakPeriodChange(period.id)}
                            className="sr-only"
                          />
                          <span className="text-xs font-extrabold">{period.labelAr}</span>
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

                {/* Dynamic Season & Governorate Climate Sensitivity Selector */}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-800">الموسم المناخي لحساب التوافق النهاري:</span>
                    <span className="font-mono-num text-[11px] text-slate-600 tabular-nums">
                      صيفاً {result.climatePatternInsights.summerDaytimePct}% · شتاءً {result.climatePatternInsights.winterDaytimePct}%
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl">
                    {SEASON_PROFILE_OPTIONS.map((seasonOpt) => {
                      const isActive = (input.seasonMode ?? 'annual_balanced') === seasonOpt.id;
                      return (
                        <button
                          key={seasonOpt.id}
                          type="button"
                          onClick={() => {
                            const activePattern = result.householdPattern;
                            const activePeak = result.peakConsumptionPeriod ?? input.peakConsumptionPeriod;
                            const nextPct = resolveEffectivePatternDaytimePct(
                              activePattern,
                              activePeak,
                              seasonOpt.id !== 'annual_balanced'
                                ? { seasonMode: seasonOpt.id, governorateId: input.governorateId }
                                : undefined
                            );
                            onChangeInput({
                              seasonMode: seasonOpt.id,
                              selfConsumptionRatioPct:
                                result.systemArchitecture === 'on_grid' ? nextPct : input.selfConsumptionRatioPct,
                            });
                          }}
                          className={`py-1.5 px-1.5 text-[11px] font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap ${
                            isActive
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {seasonOpt.labelAr}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    {result.climatePatternInsights.climateNoteAr}
                  </p>
                </div>

                {/* Live split preview derived from entered consumption */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-700 font-mono-num tabular-nums">
                  <span>
                    نهاري مباشر: <strong className="text-emerald-800">{formatJod(result.monthlyDaytimeDirectKwh)} kWh/شهر</strong>
                  </span>
                  <span>
                    ليلي / شبكة: <strong className="text-slate-900">{formatJod(result.monthlyNighttimeOrGridKwh)} kWh/شهر</strong>
                  </span>
                </div>

                {/* Net Billing engineering why-note */}
                <p className="text-[11px] text-slate-600 leading-relaxed bg-slate-50 border border-slate-200 rounded-xl p-3">
                  {NET_BILLING_PATTERN_WHY_NOTE_AR}
                </p>
              </div>
            )}

            {/* 5. EMRC Net Billing vs Net Metering + Daytime Self-Consumption + Target Coverage (Engineer Mode Only) */}
            {calcMode === 'engineer' && (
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
                        {/* Dynamic Load Profile Selector (Preserved for Engineer / Commercial fine-tuning) */}
                        <div>
                          <label
                            htmlFor="dynamic-load-profile-select"
                            className="block text-xs font-bold text-slate-900 mb-1.5"
                          >
                            تصنيف ملف الحمل الهندسي (حسب القطاع)
                          </label>
                          <select
                            id="dynamic-load-profile-select"
                            value={result.loadProfileId}
                            onChange={(e) => {
                              const nextProfile = e.target.value as LoadProfileId;
                              const usesSolar =
                                input.waterHeaterType !== 'electric_heater' &&
                                !input.daytimeHeaterOrPump;
                              const mappedPattern: HouseholdConsumptionPatternId =
                                nextProfile === 'commercial_workshop'
                                  ? 'active_day'
                                  : nextProfile === 'residential_daytime'
                                    ? 'balanced_high'
                                    : 'empty_day';
                              onChangeInput({
                                loadProfileId: nextProfile,
                                householdPattern: mappedPattern,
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
                                {prof.labelAr}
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

                        {/* Solar Water Heater Toggle Switch (Preserved) */}
                        {(() => {
                          const usesSolarHeater =
                            input.waterHeaterType !== 'electric_heater' &&
                            !input.daytimeHeaterOrPump;
                          const toggleSolarHeater = (nextUsesSolar: boolean) => {
                            onChangeInput({
                              waterHeaterType: nextUsesSolar ? 'solar_heater' : 'electric_heater',
                              daytimeHeaterOrPump: !nextUsesSolar,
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
                                    className={`text-[11px] font-bold ${
                                      !usesSolarHeater ? 'text-emerald-700' : 'text-slate-600'
                                    }`}
                                  >
                                    {usesSolarHeater ? 'نعم (سخان شمسي)' : 'لا (سخان كهربائي)'}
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
                              <p className="text-[11px] text-slate-500 leading-relaxed">
                                تسخين المياه بالكهرباء نهاراً (11 صباحاً – 3 عصراً) يرفع الاستفادة المباشرة من إنتاج الألواح تحت صافي الفوترة.
                              </p>
                            </div>
                          );
                        })()}

                        {/* Calculated Monthly Split Summary (replaces fixed-percentage slider) */}
                        <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-1.5 text-xs">
                          <div className="font-bold text-slate-900">
                            تقسيم الاستهلاك الشهري المعتمد في الحساب:
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-[11px] font-mono-num tabular-nums">
                            <div className="bg-emerald-50/70 border border-emerald-200 rounded-md px-2.5 py-1.5 text-emerald-950">
                              <span className="block text-emerald-800">استهلاك نهاري مباشر</span>
                              <strong>{formatJod(result.monthlyDaytimeDirectKwh)} kWh/شهر</strong>
                            </div>
                            <div className="bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5 text-slate-900">
                              <span className="block text-slate-600">ليلي / فائض مصدّر للشبكة</span>
                              <strong>{formatJod(result.monthlyNighttimeOrGridKwh)} kWh/شهر</strong>
                            </div>
                          </div>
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
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                    <span>
                      الميل الحالي:{' '}
                      <strong className="font-mono tabular-nums text-slate-900">{result.tiltDeg}°</strong>{' '}
                      (الأمثل لمحافظة {result.governorate.nameAr}:{' '}
                      <strong className="font-mono tabular-nums text-emerald-700">
                        {result.governorate.optimalTiltDeg}°
                      </strong>
                      )
                    </span>
                    <button
                      type="button"
                      onClick={() => selectResultTab('tilt_angle')}
                      className="inline-flex items-center gap-1 font-bold text-amber-800 hover:text-slate-950 underline underline-offset-4 cursor-pointer whitespace-nowrap"
                    >
                      <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>حاسبة زاوية الميل المثلى</span>
                    </button>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-slate-900">
                      هل يوجد ظلال جزئية على السطح؟
                    </div>
                    <div className="text-[11px] text-slate-500">
                      (خزانات مياه، بيت درج، أو مبانٍ مجاورة — معامل الأداء الصافي {result.pureSystemPrPct}%)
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
            )}

            {/* 6. System Type: Outage Backup Check + On-Grid vs Hybrid vs Off-Grid */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <label
                htmlFor="outage-backup-toggle"
                className="flex items-start gap-2.5 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 cursor-pointer hover:border-emerald-300 transition-colors"
              >
                <input
                  id="outage-backup-toggle"
                  type="checkbox"
                  checked={result.systemArchitecture !== 'on_grid'}
                  onChange={(e) => {
                    if (e.target.checked) {
                      handleArchitectureChange('hybrid');
                      if (result.batteryKwh < 5) {
                        handleBatterySelect(Math.max(5, recommendedBatteryKwh));
                      }
                    } else {
                      handleArchitectureChange('on_grid');
                    }
                  }}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 cursor-pointer shrink-0"
                />
                <span className="text-xs text-slate-800 leading-relaxed">
                  <strong className="text-slate-900">هل ترغب في تغطية أحمال أساسية (إنارة، ثلاجة، راوتر) أثناء انقطاع الكهرباء؟</strong>
                  <span className="block text-[11px] text-slate-500 mt-0.5">
                    عند التفعيل، يقترح النظام خياراً هجيناً (مثلاً 3–5 kW + بطارية ليثيوم 5 kWh فأعلى).
                  </span>
                </span>
              </label>

              <label className="block text-sm font-bold text-slate-900">
                {calcMode === 'simple' && result.systemArchitecture !== 'off_grid'
                  ? '5'
                  : calcMode === 'simple'
                    ? '4'
                    : '6'}
                . نوع النظام (متصل بالشبكة، هجين، أو مستقل)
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

                  {calcMode === 'engineer' && (
                    <>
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
                    </>
                  )}

                  {result.systemArchitecture === 'hybrid' && (
                    <p className="text-[11px] text-amber-950 bg-white/80 border border-amber-200 rounded-lg px-3 py-2 leading-relaxed">
                      <strong>ملاحظة تنظيمية للأنظمة الهجينة:</strong> يخضع تصدير الطاقة من الأنظمة الهجينة لموافقات فنية إضافية من شركات التوزيع لضمان عدم ضخ الطاقة المخزنة في الشبكة أثناء انقطاعها (<span className="font-mono-num">Anti-Islanding</span>) وفق تعليمات الربط الحديثة.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* 6 & 7. Collapsible Advanced Hardware & Cable Settings (Engineer Mode Only) */}
            {calcMode === 'engineer' ? (
            <details open className="pt-3 border-t border-slate-100 group">
              <summary className="list-none cursor-pointer flex items-center justify-between gap-2 py-1 text-xs font-bold text-slate-900 hover:text-amber-700 transition-colors duration-200">
                <div>
                  <span>6. إعدادات هندسية متقدمة (العاكس، السلاسل، Voc_max، الكوابل)</span>
                  <span className="block text-[11px] font-normal text-slate-500 mt-0.5 font-mono-num">
                    {input.panelWattage}W · سقف {result.electricalDesign.inverterMaxDcLimitV}V · {result.electricalDesign.numberOfStrings}×{result.electricalDesign.recommendedPanelsPerString} ألواح · DC {result.dcCableLengthM}م
                  </span>
                </div>
                <span
                  className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 group-hover:bg-amber-100 group-hover:text-amber-800 group-open:bg-amber-400 group-open:text-slate-950 flex items-center justify-center transition-all duration-300 ease-out motion-reduce:transition-none shrink-0"
                  aria-hidden="true"
                >
                  <ChevronDown className="w-4 h-4 group-open:rotate-180 transition-transform duration-300 ease-out motion-reduce:transition-none" />
                </span>
              </summary>

              <div className="pt-3 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-900 mb-2">
                      نوع التركيب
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

                {/* Dynamic Engineering Derating Parameters: Azimuth, Tilt, Shading 0-20%, Panel Technology & NOCT */}
                <div className="space-y-3.5 pt-3 border-t border-slate-200">
                  <div className="text-xs font-extrabold text-slate-900 flex items-center justify-between gap-2">
                    <span>معاملات الفواقد والتوجيه الديناميكية (بدلاً من النسب الثابتة)</span>
                    <span className="font-mono-num text-[11px] font-bold text-emerald-800">
                      إجمالي الفواقد: {result.engineeringAssumptions.totalSystemLossesPct}%
                    </span>
                  </div>

                  {/* A. Fine Azimuth & North Red Warning */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="eng-azimuth-slider" className="font-bold text-slate-800">
                        اتجاه السطح الدقيق (Azimuth):
                      </label>
                      <span className="font-mono-num font-bold text-slate-900">
                        {result.azimuthDeg}° · {result.engineeringAssumptions.azimuthDirectionAr} ({result.orientationEfficiencyPct}%)
                      </span>
                    </div>
                    <input
                      id="eng-azimuth-slider"
                      type="range"
                      min={0}
                      max={360}
                      step={5}
                      value={result.azimuthDeg}
                      onChange={(e) =>
                        onChangeInput({
                          roofOrientationMode: 'south',
                          azimuthDeg: Number(e.target.value),
                        })
                      }
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] font-mono-num text-slate-500">
                      <span>0° شمال</span>
                      <span>90° شرق</span>
                      <span>180° جنوب (أمثل)</span>
                      <span>270° غرب</span>
                      <span>360° شمال</span>
                    </div>
                    {(result.azimuthDeg <= 45 || result.azimuthDeg >= 315) && (
                      <div className="bg-rose-50 border border-rose-400 text-rose-900 rounded-lg px-3 py-2 flex items-start gap-2 text-[11px] font-bold">
                        <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          تحذير هام: التوجيه نحو الشمال ({result.azimuthDeg}°) غير مُوصى به إطلاقاً في الأردن ويسبب خسارة حادة في الإنتاج السنوي!
                        </span>
                      </div>
                    )}
                  </div>

                  {/* B. Tilt Angle (0-45°) & Optimal Seasonal Modes */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label htmlFor="eng-tilt-slider" className="font-bold text-slate-800">
                        زاوية الميل (Tilt Angle):
                      </label>
                      <span className="font-mono-num font-bold text-slate-900">
                        {result.tiltDeg}° (أمثل {result.governorate.optimalTiltDeg}° · فقد الميل -{result.engineeringAssumptions.tiltLossPct}%)
                      </span>
                    </div>
                    <input
                      id="eng-tilt-slider"
                      type="range"
                      min={0}
                      max={45}
                      step={1}
                      value={Math.min(45, result.tiltDeg)}
                      onChange={(e) =>
                        onChangeInput({
                          tiltDeg: Number(e.target.value),
                        })
                      }
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        {
                          id: 'annual' as const,
                          label: `سنوي (${Math.round(result.governorate.lat * 0.9)}°)`,
                          tilt: Math.round(result.governorate.lat * 0.9),
                        },
                        {
                          id: 'winter' as const,
                          label: `شتوي (${Math.min(45, Math.round(result.governorate.lat + 15))}°)`,
                          tilt: Math.min(45, Math.round(result.governorate.lat + 15)),
                        },
                        {
                          id: 'summer' as const,
                          label: `صيفي (${Math.max(10, Math.round(result.governorate.lat - 15))}°)`,
                          tilt: Math.max(10, Math.round(result.governorate.lat - 15)),
                        },
                      ].map((modeOpt) => {
                        const active = Math.abs(result.tiltDeg - modeOpt.tilt) <= 1;
                        return (
                          <button
                            key={modeOpt.id}
                            type="button"
                            onClick={() =>
                              onChangeInput({
                                tiltOptimizationMode: modeOpt.id,
                                tiltDeg: modeOpt.tilt,
                              })
                            }
                            className={`py-1.5 px-1.5 text-[10px] font-mono-num font-bold rounded-lg border cursor-pointer transition-colors ${
                              active
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            {modeOpt.label}
                          </button>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() => selectResultTab('tilt_angle')}
                      className="w-full py-1.5 px-2.5 text-[11px] font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>فتح منحنى الكفاءة وجدول الزوايا الشهرية لمحافظة {result.governorate.nameAr}</span>
                    </button>
                  </div>

                  {/* C. Linear Shading Slider (0-20%) + >10% Optimizer Warning & Topology */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="eng-shading-slider" className="font-bold text-slate-800">
                        نسبة الظلال الموقعية (0% – 20%):
                      </label>
                      <span className="font-mono-num font-extrabold text-amber-800">
                        {result.shadingLossPct}%
                      </span>
                    </div>
                    <input
                      id="eng-shading-slider"
                      type="range"
                      min={0}
                      max={20}
                      step={0.5}
                      value={Math.min(20, result.shadingLossPct)}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        onChangeInput({
                          hasPartialShading: val > 0,
                          shadingLossPct: val,
                        });
                      }}
                      className="w-full accent-amber-500 cursor-pointer"
                    />
                    {result.shadingLossPct > 10 && (
                      <div className="bg-amber-50 border border-amber-300 text-amber-950 rounded-lg px-3 py-2 flex items-start gap-2 text-[11px]">
                        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          الظلال فوق <strong>10%</strong> تؤثر بشدة على أداء السلسلة؛ يُنصح بدراسة{' '}
                          <strong>Micro-Inverters</strong> أو <strong>Power Optimizers</strong> لتقليل فاقد عدم التطابق.
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/80">
                      <span className="text-[11px] font-semibold text-slate-700">تقنية تقليل عدم التطابق (Mismatch):</span>
                      <div className="grid grid-cols-2 gap-1 bg-white border border-slate-200 p-0.5 rounded-lg text-[10px]">
                        <button
                          type="button"
                          onClick={() =>
                            onChangeInput({ usesMicroInvertersOrOptimizers: false, mismatchLossPct: 2.0 })
                          }
                          className={`px-2 py-1 font-bold rounded-md cursor-pointer ${
                            !result.usesMicroInvertersOrOptimizers
                              ? 'bg-slate-900 text-white'
                              : 'text-slate-600'
                          }`}
                        >
                          String (2.0%)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onChangeInput({ usesMicroInvertersOrOptimizers: true, mismatchLossPct: 0.5 })
                          }
                          className={`px-2 py-1 font-bold rounded-md cursor-pointer ${
                            result.usesMicroInvertersOrOptimizers
                              ? 'bg-emerald-700 text-white'
                              : 'text-slate-600'
                          }`}
                        >
                          Optimizers (0.5%)
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* D. Panel Technology, Datasheet Temp Coefficient & NOCT */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 flex items-center gap-1.5">
                        <Thermometer className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                        <span>تكنولوجيا الألواح ومعامل الحرارة (NOCT)</span>
                      </span>
                      <span className="font-mono-num text-[11px] font-bold text-rose-700">
                        فقد تموز: -{result.engineeringAssumptions.julyThermalLossPct}%
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {PANEL_TECHNOLOGY_PRESETS.map((tech) => {
                        const active = result.engineeringAssumptions.panelTechnology === tech.id;
                        return (
                          <button
                            key={tech.id}
                            type="button"
                            onClick={() =>
                              onChangeInput({
                                panelTechnology: tech.id as PanelTechnologyId,
                                panelTempCoeffPmaxPctPerC: tech.defaultTempCoeffPctPerC,
                                panelNoctC: tech.defaultNoctC,
                              })
                            }
                            className={`py-1.5 px-1.5 rounded-lg border text-center cursor-pointer transition-colors ${
                              active
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <div className="text-[11px] font-bold truncate">{tech.shortAr}</div>
                            <div className={`text-[10px] font-mono-num ${active ? 'text-amber-300' : 'text-slate-500'}`}>
                              {tech.defaultTempCoeffPctPerC}%/°C
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label htmlFor="eng-temp-coeff-input" className="block text-[10px] font-semibold text-slate-600 mb-1">
                          معامل الحرارة Pmax (%/°C)
                        </label>
                        <input
                          id="eng-temp-coeff-input"
                          type="number"
                          min={-0.5}
                          max={-0.15}
                          step={0.01}
                          value={result.engineeringAssumptions.panelTempCoeffPmaxPctPerC}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            if (Number.isFinite(val)) {
                              onChangeInput({
                                panelTempCoeffPmaxPctPerC: val > 0 ? -val : val,
                              });
                            }
                          }}
                          className="w-full px-2.5 py-1.5 font-mono-num font-bold text-slate-900 bg-white border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label htmlFor="eng-noct-input" className="block text-[10px] font-semibold text-slate-600 mb-1">
                          حرارة التشغيل NOCT (°C)
                        </label>
                        <input
                          id="eng-noct-input"
                          type="number"
                          min={40}
                          max={50}
                          step={0.5}
                          value={result.engineeringAssumptions.panelNoctC}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            if (Number.isFinite(val)) {
                              onChangeInput({
                                panelNoctC: Math.max(40, Math.min(50, val)),
                              });
                            }
                          }}
                          className="w-full px-2.5 py-1.5 font-mono-num font-bold text-slate-900 bg-white border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>
                    <p className="text-[10px] text-slate-600 font-mono-num leading-relaxed">
                      تموز ({result.governorate.nameAr}): T_amb {result.engineeringAssumptions.julyAmbientTempC}°C ← T_cell {result.engineeringAssumptions.julyCellTempC}°C · {getPanelTechnologyPreset(result.engineeringAssumptions.panelTechnology).noteAr}
                    </p>
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <div className="text-xs font-bold text-slate-900">
                    مسارات الكوابل (IEC 60364) ونوع السطح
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
                </div>

                {/* Expanded Inverter, PV Voc_max & String Length Engineering Analysis Controls */}
                <div className="space-y-3 pt-3 border-t border-slate-200">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-900">
                      تحليل العاكس، أطوال السلاسل (Strings)، وجهد Voc_max
                    </span>
                    {(input.inverterBrandId ||
                      input.inverterMaxDcLimitOverrideV ||
                      input.mpptMinVOverride ||
                      input.pvModuleBrandId ||
                      input.vocStcOverride ||
                      input.tMinSiteCOverride !== undefined ||
                      input.panelsPerStringOverride) && (
                      <button
                        type="button"
                        onClick={() =>
                          onChangeInput({
                            inverterBrandId: undefined,
                            inverterMaxDcLimitOverrideV: undefined,
                            mpptMinVOverride: undefined,
                            mpptMaxVOverride: undefined,
                            pvModuleBrandId: undefined,
                            vocStcOverride: undefined,
                            vmpStcOverride: undefined,
                            betaVocPctPerCOverride: undefined,
                            betaVmpPctPerCOverride: undefined,
                            tMinSiteCOverride: undefined,
                            panelsPerStringOverride: undefined,
                          })
                        }
                        className="text-[11px] font-bold text-amber-800 hover:text-slate-900 underline underline-offset-2 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        إعادة ضبط تلقائي
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label htmlFor="inv-brand-select" className="block text-[11px] font-semibold text-slate-600 mb-1">
                        طراز العاكس المرجعي (Inverter Spec)
                      </label>
                      <select
                        id="inv-brand-select"
                        value={input.inverterBrandId ?? 'auto'}
                        onChange={(e) => {
                          const brandId = e.target.value;
                          if (brandId === 'auto') {
                            onChangeInput({
                              inverterBrandId: undefined,
                              inverterMaxDcLimitOverrideV: undefined,
                              mpptMinVOverride: undefined,
                              mpptMaxVOverride: undefined,
                            });
                            return;
                          }
                          if (brandId === 'custom') {
                            onChangeInput({
                              inverterBrandId: 'custom',
                              inverterMaxDcLimitOverrideV:
                                input.inverterMaxDcLimitOverrideV ??
                                result.electricalDesign.inverterMaxDcLimitV,
                              mpptMinVOverride:
                                input.mpptMinVOverride ?? result.electricalDesign.mpptMinV,
                              mpptMaxVOverride:
                                input.mpptMaxVOverride ?? result.electricalDesign.mpptMaxV,
                            });
                            return;
                          }
                          const spec = JORDAN_INVERTERS_CATALOG.find((i) => i.id === brandId);
                          if (spec) {
                            const is3P = result.isThreePhaseSystem;
                            onChangeInput({
                              inverterBrandId: spec.id,
                              inverterMaxDcLimitOverrideV: is3P
                                ? spec.maxDcInputVoltageV
                                : spec.maxDcInputVoltage1P_V,
                              mpptMinVOverride: is3P ? spec.mpptMinV_3P : spec.mpptMinV_1P,
                              mpptMaxVOverride: is3P ? spec.mpptMaxV_3P : spec.mpptMaxV_1P,
                            });
                          }
                        }}
                        className="w-full px-2.5 py-2 text-xs font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
                      >
                        <option value="auto">
                          تلقائي ({result.isThreePhaseSystem ? '1000V — 3 فاز' : '600V — 1 فاز'})
                        </option>
                        {JORDAN_INVERTERS_CATALOG.map((inv) => (
                          <option key={inv.id} value={inv.id}>
                            {inv.brand} (
                            {result.isThreePhaseSystem
                              ? `${inv.maxDcInputVoltageV}V`
                              : `${inv.maxDcInputVoltage1P_V}V`}
                            )
                          </option>
                        ))}
                        <option value="custom">مخصص (تعديل حدود الجهد يدوياً)</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="inv-dc-limit-select" className="block text-[11px] font-semibold text-slate-600 mb-1">
                        سقف جهد العاكس الأقصى (V_dc,max)
                      </label>
                      <select
                        id="inv-dc-limit-select"
                        value={input.inverterMaxDcLimitOverrideV ?? 0}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          onChangeInput({
                            inverterBrandId: val > 0 ? input.inverterBrandId ?? 'custom' : undefined,
                            inverterMaxDcLimitOverrideV: val > 0 ? val : undefined,
                          });
                        }}
                        className="w-full px-2.5 py-2 text-xs font-mono-num font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
                      >
                        <option value={0}>
                          تلقائي ({result.isThreePhaseSystem ? '1000V — 3 فاز' : '600V — 1 فاز'})
                        </option>
                        <option value={500}>500V (Deye / هجين 1 فاز)</option>
                        <option value={600}>600V (عاكس قياسي 1 فاز)</option>
                        <option value={800}>800V (Deye LV 3 فاز)</option>
                        <option value={1000}>1000V (SMA / قياسي 3 فاز)</option>
                        <option value={1100}>1100V (Huawei / Sungrow / Solis)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <label htmlFor="mppt-min-input" className="block text-[10px] font-semibold text-slate-600 mb-1">
                        أدنى MPPT (V)
                      </label>
                      <input
                        id="mppt-min-input"
                        type="number"
                        min={60}
                        max={400}
                        step={5}
                        value={result.electricalDesign.mpptMinV}
                        onChange={(e) =>
                          onChangeInput({
                            inverterBrandId: input.inverterBrandId ?? 'custom',
                            mpptMinVOverride: Math.max(60, Number(e.target.value) || 90),
                          })
                        }
                        className="w-full px-2.5 py-1.5 font-mono-num font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label htmlFor="mppt-max-input" className="block text-[10px] font-semibold text-slate-600 mb-1">
                        أعلى MPPT (V)
                      </label>
                      <input
                        id="mppt-max-input"
                        type="number"
                        min={300}
                        max={1050}
                        step={10}
                        value={result.electricalDesign.mpptMaxV}
                        onChange={(e) =>
                          onChangeInput({
                            inverterBrandId: input.inverterBrandId ?? 'custom',
                            mpptMaxVOverride: Math.max(300, Number(e.target.value) || 550),
                          })
                        }
                        className="w-full px-2.5 py-1.5 font-mono-num font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label htmlFor="tmin-site-input" className="block text-[10px] font-semibold text-slate-600 mb-1">
                        أبرد حرارة T_min (°C)
                      </label>
                      <input
                        id="tmin-site-input"
                        type="number"
                        min={-15}
                        max={15}
                        step={1}
                        value={result.electricalDesign.tMinSiteC}
                        onChange={(e) => {
                          const parsed = Number(e.target.value);
                          if (Number.isFinite(parsed)) {
                            onChangeInput({ tMinSiteCOverride: Math.max(-15, Math.min(15, parsed)) });
                          }
                        }}
                        className="w-full px-2.5 py-1.5 font-mono-num font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                    <div className="sm:col-span-1">
                      <label htmlFor="pv-spec-select" className="block text-[10px] font-semibold text-slate-600 mb-1">
                        مرجع اللوح (Voc/β)
                      </label>
                      <select
                        id="pv-spec-select"
                        value={input.pvModuleBrandId ?? 'default'}
                        onChange={(e) => {
                          const pvId = e.target.value;
                          if (pvId === 'default') {
                            onChangeInput({
                              pvModuleBrandId: undefined,
                              vocStcOverride: undefined,
                              vmpStcOverride: undefined,
                              betaVocPctPerCOverride: undefined,
                              betaVmpPctPerCOverride: undefined,
                            });
                            return;
                          }
                          const mod = JORDAN_PV_MODULES_CATALOG.find((m) => m.id === pvId);
                          if (mod) {
                            onChangeInput({
                              pvModuleBrandId: mod.id,
                              vocStcOverride: mod.vocStc,
                              vmpStcOverride: mod.vmpStc,
                              betaVocPctPerCOverride: mod.betaVocPctPerC,
                              betaVmpPctPerCOverride: mod.betaVmpPctPerC,
                              panelWattage: mod.recommendedWattage,
                            });
                          }
                        }}
                        className="w-full px-2 py-1.5 text-[11px] font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg cursor-pointer"
                      >
                        <option value="default">قياسي (51.8V / -0.25%)</option>
                        {JORDAN_PV_MODULES_CATALOG.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.brand} ({m.vocStc}V)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="voc-stc-input" className="block text-[10px] font-semibold text-slate-600 mb-1">
                        Voc_stc للوح (V)
                      </label>
                      <input
                        id="voc-stc-input"
                        type="number"
                        min={30}
                        max={75}
                        step={0.1}
                        value={result.electricalDesign.vocStcPerPanel}
                        onChange={(e) =>
                          onChangeInput({
                            vocStcOverride: Math.max(30, Number(e.target.value) || 51.8),
                          })
                        }
                        className="w-full px-2.5 py-1.5 font-mono-num font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label htmlFor="beta-voc-input" className="block text-[10px] font-semibold text-slate-600 mb-1">
                        معامل β_Voc (%/°C)
                      </label>
                      <input
                        id="beta-voc-input"
                        type="number"
                        min={-0.6}
                        max={-0.1}
                        step={0.01}
                        value={result.electricalDesign.betaVocPctPerC}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          if (Number.isFinite(v)) {
                            onChangeInput({
                              betaVocPctPerCOverride: v > 0 ? -v : v,
                            });
                          }
                        }}
                        className="w-full px-2.5 py-1.5 font-mono-num font-bold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 space-y-2 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label htmlFor="string-len-select" className="text-[11px] font-bold text-slate-900">
                        طول السلسلة المختبر (String Length)
                      </label>
                      <span className="font-mono-num text-[11px] text-slate-600">
                        المجال الآمن: {result.electricalDesign.minMpptPanelsPerString}–{result.electricalDesign.maxSafePanelsPerString} لوح
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        id="string-len-select"
                        value={input.panelsPerStringOverride ?? 0}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          onChangeInput({ panelsPerStringOverride: val > 0 ? val : undefined });
                        }}
                        className="flex-1 px-2.5 py-1.5 text-xs font-mono-num font-bold text-slate-900 bg-white border border-slate-200 rounded-lg cursor-pointer"
                      >
                        <option value={0}>
                          تلقائي آمن ({result.electricalDesign.autoRecommendedPanelsPerString} لوح ×{' '}
                          {Math.max(
                            1,
                            Math.ceil(
                              result.panelCount / result.electricalDesign.autoRecommendedPanelsPerString
                            )
                          )}{' '}
                          سلسلة)
                        </option>
                        {Array.from({ length: result.panelCount }, (_, idx) => idx + 1).map((n) => (
                          <option key={n} value={n}>
                            {n} {n >= 3 && n <= 10 ? 'ألواح' : 'لوح'}/سلسلة ({Math.ceil(result.panelCount / n)} سلاسل)
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={result.electricalDesign.recommendedPanelsPerString <= 1}
                        onClick={() =>
                          onChangeInput({
                            panelsPerStringOverride: Math.max(
                              1,
                              result.electricalDesign.recommendedPanelsPerString - 1
                            ),
                          })
                        }
                        aria-label="تقليل طول السلسلة"
                        className="px-2.5 py-1.5 text-xs font-mono-num font-extrabold bg-white border border-slate-200 rounded-lg hover:border-slate-400 disabled:opacity-40 cursor-pointer"
                      >
                        −
                      </button>
                      <button
                        type="button"
                        disabled={result.electricalDesign.recommendedPanelsPerString >= result.panelCount}
                        onClick={() =>
                          onChangeInput({
                            panelsPerStringOverride: Math.min(
                              result.panelCount,
                              result.electricalDesign.recommendedPanelsPerString + 1
                            ),
                          })
                        }
                        aria-label="زيادة طول السلسلة"
                        className="px-2.5 py-1.5 text-xs font-mono-num font-extrabold bg-white border border-slate-200 rounded-lg hover:border-slate-400 disabled:opacity-40 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </details>
            ) : (
              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-600">تريد ضبط زوايا السطح، الظلال، أو الكوابل؟</span>
                <button
                  type="button"
                  onClick={() => handleCalcModeChange('engineer')}
                  className="font-extrabold text-amber-800 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
                >
                  افتح إعدادات المهندسين ←
                </button>
              </div>
            )}
          </div>

          {/* Results Dashboard Column (Progressive Disclosure Tabs) */}
          <MotionConfig reducedMotion="user">
            <div id="site-analyzer" className="lg:col-span-7 space-y-5 scroll-mt-20">
              {/* Progressive Disclosure Tab Bar with Spring Shared Pill Indicator */}
              <div
                role="tablist"
                aria-label="أقسام نتائج التحليل الشمسي"
                className={`bg-white border border-slate-200 rounded-2xl p-1.5 grid gap-1.5 shadow-2xs ${
                  calcMode === 'simple'
                    ? 'grid-cols-2 sm:grid-cols-5'
                    : 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-7'
                }`}
              >
                {resultTabs.map((tab, idx) => {
                  const isActive = activeTab === tab.id;
                  const renderTabIcon = () => {
                    switch (tab.id) {
                      case 'summary':
                        return (
                          <Calculator
                            className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                              isActive ? 'text-amber-400 scale-105' : 'group-hover/tab:scale-110'
                            }`}
                            aria-hidden="true"
                          />
                        );
                      case 'financial':
                        return (
                          <LineChartIcon
                            className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                              isActive ? 'text-emerald-400 scale-105' : 'group-hover/tab:scale-110'
                            }`}
                            aria-hidden="true"
                          />
                        );
                      case 'roof_map':
                        return (
                          <MapPin
                            className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                              isActive
                                ? 'text-amber-400 scale-105'
                                : 'text-amber-500 group-hover/tab:scale-110'
                            }`}
                            aria-hidden="true"
                          />
                        );
                      case 'tilt_angle':
                        return (
                          <Compass
                            className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                              isActive
                                ? 'text-amber-400 scale-105'
                                : 'text-amber-600 group-hover/tab:scale-110'
                            }`}
                            aria-hidden="true"
                          />
                        );
                      case 'shading_sim':
                        return (
                          <Sun
                            className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                              isActive
                                ? 'text-amber-400 scale-105'
                                : 'text-amber-500 group-hover/tab:scale-110'
                            }`}
                            aria-hidden="true"
                          />
                        );
                      case 'maintenance':
                        return (
                          <Wrench
                            className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                              isActive
                                ? 'text-emerald-400 scale-105'
                                : 'text-emerald-600 group-hover/tab:scale-110'
                            }`}
                            aria-hidden="true"
                          />
                        );
                      case 'bos':
                        return (
                          <Cable
                            className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                              isActive
                                ? 'text-amber-400 scale-105'
                                : 'text-amber-500 group-hover/tab:scale-110'
                            }`}
                            aria-hidden="true"
                          />
                        );
                    }
                  };

                  return (
                    <motion.button
                      key={tab.id}
                      id={`calc-tab-${tab.id}`}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-controls={`calc-tabpanel-${tab.id}`}
                      tabIndex={isActive ? 0 : -1}
                      onClick={() => selectResultTab(tab.id)}
                      onKeyDown={(e) => handleTabKeyDown(e, idx)}
                      whileTap={{ scale: 0.97 }}
                      whileHover={!isActive ? { y: -1 } : undefined}
                      transition={{ duration: 0.16, ease: 'easeOut' }}
                      className={`group/tab relative py-2.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap overflow-hidden transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 ${
                        isActive
                          ? 'text-white'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50/90'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="calc-result-active-tab-pill"
                          transition={{
                            type: 'spring',
                            stiffness: 460,
                            damping: 34,
                            mass: 0.78,
                          }}
                          className="absolute inset-0 bg-slate-900 rounded-xl shadow-sm"
                          aria-hidden="true"
                        >
                          <span className="absolute bottom-0 inset-x-3 h-[2px] rounded-full bg-amber-400" />
                        </motion.span>
                      )}
                      <span className="relative z-10 flex items-center justify-center gap-1.5 min-w-0">
                        {renderTabIcon()}
                        <span className="truncate">{tab.label}</span>
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait" initial={false} custom={tabDirection}>
                {/* TAB 1: System Summary & Grid/Net Billing Insights */}
                {activeTab === 'summary' && (
                  <motion.div
                    key="summary"
                    id="calc-tabpanel-summary"
                    role="tabpanel"
                    aria-labelledby="calc-tab-summary"
                    custom={tabDirection}
                    variants={TAB_PANEL_VARIANTS}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={TAB_PANEL_TRANSITION}
                    className="space-y-5 will-change-transform"
                  >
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
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-slate-600 tabular-nums">
                        {calcMode === 'simple'
                          ? result.systemArchitecture === 'off_grid'
                            ? 'تشغيل مستقل بالبطاريات'
                            : 'ربط قانوني مع شركة الكهرباء'
                          : result.billingScheme === 'net_billing'
                            ? `صافي الفوترة (${result.selfConsumptionRatioPct}% نهاري)`
                            : 'صافي القياس (1:1)'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowMethodologyModal(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <HelpCircle className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
                        <span>كيف تم حساب هذه النتائج؟</span>
                      </button>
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
                      <div className="text-xs text-slate-500 mb-1">فترة الاسترداد (البسيطة)</div>
                      <div className="font-mono-num text-2xl sm:text-3xl font-extrabold text-amber-600">
                        {result.paybackYears !== null ? (
                          <>
                            {result.paybackWholeYears}
                            <span className="text-xs font-semibold text-slate-600 mx-1">سنة</span>
                            {result.paybackRemainingMonths > 0 && (
                              <>
                                {result.paybackRemainingMonths}
                                <span className="text-xs font-semibold text-slate-600 mr-1">شهر</span>
                              </>
                            )}
                          </>
                        ) : (
                          <span className="text-base">&gt; 25 سنة</span>
                        )}
                      </div>
                      {result.discountedPaybackYears !== null && (
                        <div className="text-[11px] text-slate-500 font-mono-num mt-0.5">
                          المخصومة (6%): {formatNumber(result.discountedPaybackYears, 1)} سنة
                        </div>
                      )}
                    </div>

                    <div>
                      <div className="text-xs text-slate-500 mb-1">التوفير السنوي</div>
                      <div className="font-mono-num text-2xl sm:text-3xl font-extrabold text-emerald-700">
                        {formatJod(result.annualSavingsJod)}
                        <span className="text-xs font-semibold text-emerald-700 mr-1">د.أ</span>
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono-num mt-0.5 tabular-nums">
                        ROI سنوي: {formatNumber(result.annualRoiPct, 1)}% · NPV {formatJod(result.npv25YearsJod)} د.أ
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

                  {/* Dynamic Household Pattern Split & Engineering Recommendation */}
                  {result.systemArchitecture !== 'off_grid' && (
                    <div
                      className={`mt-5 rounded-xl border p-4 space-y-3 ${
                        result.dynamicEngineeringRecommendation.severity === 'hybrid_opportunity'
                          ? 'bg-amber-50/85 border-amber-300 text-amber-950'
                          : result.dynamicEngineeringRecommendation.severity === 'optimal'
                            ? 'bg-emerald-50/75 border-emerald-200 text-emerald-950'
                            : 'bg-slate-50 border-slate-200 text-slate-900'
                      }`}
                      role="region"
                      aria-label="التوصية الهندسية الديناميكية"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold">
                          {result.dynamicEngineeringRecommendation.severity === 'hybrid_opportunity' ? (
                            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                          ) : result.dynamicEngineeringRecommendation.severity === 'optimal' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                          ) : (
                            <Info className="w-4 h-4 text-slate-700 shrink-0" aria-hidden="true" />
                          )}
                          <span>{result.dynamicEngineeringRecommendation.titleAr}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono-num tabular-nums">
                          <span>
                            نهاري مباشر: <strong>{formatJod(result.monthlyDaytimeDirectKwh)} kWh/شهر</strong>
                          </span>
                          <span>
                            ليلي / شبكة: <strong>{formatJod(result.monthlyNighttimeOrGridKwh)} kWh/شهر</strong>
                          </span>
                        </div>
                      </div>

                      <p className="text-xs sm:text-[13px] leading-relaxed font-medium">
                        {result.dynamicEngineeringRecommendation.bodyAr}
                      </p>

                      {result.dynamicEngineeringRecommendation.suggestHybridSwitch && (
                        <div>
                          <button
                            type="button"
                            onClick={() => handleArchitectureChange('hybrid')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-lg transition-colors cursor-pointer"
                          >
                            <BatteryCharging className="w-4 h-4" aria-hidden="true" />
                            <span>تجربة إضافة بطارية صغيرة (نظام Hybrid)</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Inverter DC/AC Ratio, Performance Ratio & Engineering Verification (Engineer Mode Only) */}
                  {calcMode === 'engineer' && (
                    <>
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
                            معامل الأداء الصافي <strong className="text-slate-900">Pure PR</strong>:{' '}
                            <strong className="font-mono-num text-emerald-700">
                              {result.pureSystemPrPct}%
                            </strong>{' '}
                            (مضروباً بفعالية التوجيه {result.orientationEfficiencyPct}% ← ناتج {Math.round(result.performanceRatio * 100)}%)
                          </span>
                          <span className="font-mono-num text-amber-800 font-semibold">
                            فقد الحرارة صيفاً ({result.thermalPrBreakdown.cellSummerMaxTempC}°C):{' '}
                            {result.thermalPrBreakdown.summerPeakThermalLossPct}% · LCOE {result.lcoeFilsPerKwh} فلس/kWh
                          </span>
                        </div>
                      </div>

                      {/* Transparent Calculation Assumptions & Field Survey Guardrail Card */}
                      <div className="mt-4 bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 text-xs text-slate-800 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 font-extrabold text-slate-900">
                          <span>
                            افتراضات المحافظة ({result.governorate.nameAr} · {result.governorate.elevationM}م · {result.governorate.climateCode})
                          </span>
                          <span className="font-mono-num text-amber-900 tabular-nums">
                            POA {result.specificYieldPoaKwhPerKwp} kWh/m² · معايرة PVGIS ({result.calibratedSpecificYieldKwhPerKwp} kWh/kWp · Δ{result.pvgisDeviationPct}%)
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono-num">
                          <div className="bg-white/90 border border-amber-200/80 rounded-lg px-2.5 py-1.5">
                            فقد الحرارة: <strong>-{result.engineeringAssumptions.annualThermalLossPct}%</strong> (صيف -{result.thermalPrBreakdown.summerPeakThermalLossPct}%)
                          </div>
                          <div className="bg-white/90 border border-amber-200/80 rounded-lg px-2.5 py-1.5">
                            غبار + توافرية: <strong>-{result.engineeringAssumptions.dustLossPct}% / -{result.engineeringAssumptions.availabilityLossPct}%</strong>
                          </div>
                          <div className="bg-white/90 border border-amber-200/80 rounded-lg px-2.5 py-1.5">
                            كوابل + عاكس + تطابق: <strong>-{result.engineeringAssumptions.cableLossPct}% / -{result.engineeringAssumptions.inverterLossPct}% / -{result.engineeringAssumptions.mismatchLossPct}%</strong>
                          </div>
                          <div className="bg-white/90 border border-amber-200/80 rounded-lg px-2.5 py-1.5">
                            ظل + تدهور + صيانة: <strong>-{result.shadingLossPct}% · {result.annualDegradationRatePct}% · {formatJod(result.annualOmCostJod)} د.أ</strong>
                          </div>
                        </div>
                        <p className="text-[11px] text-amber-950 leading-relaxed">
                          <strong>الشفافية الهندسية:</strong> حُسبت الإنتاجية باستخدام نموذج {result.governorate.nameAr} المستقل وميزانية الـ 7 فواقد (<span dir="ltr" className="font-mono-num">PR = {result.pureSystemPrPct}%</span>)؛ يعتمد التنفيذ النهائي على المعاينة الميدانية للسطح والربط الفعلي.
                        </p>
                      </div>

                      {/* Critical Electrical Safety (Cold Voc, String Lengths Matrix, MPPT 65C Window, IEC 60364 Cables) & Wind Ballast Verification */}
                      <div className="mt-4 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                            <ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                            <span>تحليل العاكس: أطوال السلاسل (String Lengths) والتحقق من Voc_max و MPPT</span>
                          </span>
                          <span className="font-mono-num text-[11px] text-slate-700 font-semibold">
                            T_min = {result.electricalDesign.tMinSiteC}°C · {result.electricalDesign.stringDivisionLabelAr}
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

                        {result.electricalDesign.unevenStringWarningAr && (
                          <div className="bg-amber-50 border border-amber-300 text-amber-950 rounded-xl p-3 flex items-start gap-2.5 text-xs">
                            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                            <div>
                              <div className="font-extrabold text-amber-900">
                                تنبيه توازن السلاسل على مداخل MPPT
                              </div>
                              <p className="mt-0.5 leading-relaxed">
                                {result.electricalDesign.unevenStringWarningAr}
                              </p>
                            </div>
                          </div>
                        )}

                        {result.electricalDesign.impossibleWindowAlertAr && (
                          <div className="bg-rose-50 border-2 border-rose-500 text-rose-950 rounded-xl p-3 flex items-start gap-2.5 text-xs">
                            <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
                            <div>
                              <div className="font-extrabold text-rose-900">
                                تعارض نافذة الجهد (Impossible String Window)
                              </div>
                              <p className="mt-0.5 leading-relaxed">
                                {result.electricalDesign.impossibleWindowAlertAr}
                              </p>
                            </div>
                          </div>
                        )}

                        {result.electricalDesign.currentAlertAr && (
                          <div className="bg-rose-50 border border-rose-400 text-rose-950 rounded-xl p-3 flex items-start gap-2.5 text-xs">
                            <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
                            <div>
                              <div className="font-extrabold text-rose-900">
                                تحذير تجاوز تيار مدخل MPPT المسموح ({result.electricalDesign.totalImpPerMpptA}A / {result.electricalDesign.maxMpptCurrentA}A)
                              </div>
                              <p className="mt-0.5 leading-relaxed">
                                {result.electricalDesign.currentAlertAr}
                              </p>
                            </div>
                          </div>
                        )}

                        {result.electricalDesign.iscAlertAr && (
                          <div className="bg-rose-50 border border-rose-400 text-rose-950 rounded-xl p-3 flex items-start gap-2.5 text-xs">
                            <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
                            <div>
                              <div className="font-extrabold text-rose-900">
                                تحذير تيار القصر على مدخل MPPT ({result.electricalDesign.totalIscPerMpptA}A / {result.electricalDesign.maxMpptIscA}A)
                              </div>
                              <p className="mt-0.5 leading-relaxed">
                                {result.electricalDesign.iscAlertAr}
                              </p>
                            </div>
                          </div>
                        )}

                        {result.electricalDesign.maxPowerAlertAr && (
                          <div className="bg-rose-50 border border-rose-400 text-rose-950 rounded-xl p-3 flex items-start gap-2.5 text-xs">
                            <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
                            <div>
                              <div className="font-extrabold text-rose-900">
                                تجاوز قدرة المدخل DC العظمى للعاكس ({result.systemSizeKwp} / {result.electricalDesign.maxDcInputPowerKw} kWp)
                              </div>
                              <p className="mt-0.5 leading-relaxed">
                                {result.electricalDesign.maxPowerAlertAr}
                              </p>
                            </div>
                          </div>
                        )}

                        {result.electricalDesign.dcAcAlertAr && (
                          <div className="bg-amber-50 border border-amber-300 text-amber-950 rounded-xl p-3 flex items-start gap-2.5 text-xs">
                            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                            <div>
                              <div className="font-extrabold text-amber-900">
                                تنبيه نسبة التحميل DC/AC ({result.electricalDesign.dcAcRatio})
                              </div>
                              <p className="mt-0.5 leading-relaxed">
                                {result.electricalDesign.dcAcAlertAr}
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
                            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                              <span>
                                جهد الدائرة المفتوحة الشتوي Voc_max ({result.electricalDesign.tMinSiteC}°C)
                              </span>
                              <span
                                className={`font-bold px-1.5 py-0.5 rounded text-[10px] whitespace-nowrap shrink-0 ${
                                  result.electricalDesign.stringVoltageLimitStatus === 'exceeded'
                                    ? 'bg-rose-100 text-rose-800'
                                    : result.electricalDesign.stringVoltageLimitStatus === 'near_limit'
                                      ? 'bg-amber-100 text-amber-800'
                                      : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {result.electricalDesign.stringVoltageLimitStatus === 'exceeded'
                                  ? 'تجاوز الحد'
                                  : result.electricalDesign.stringVoltageLimitStatus === 'near_limit'
                                    ? 'هامش ضيق'
                                    : 'ضمن الحد الآمن'}
                              </span>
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
                              Voc للوح شتاءً: <strong className="font-mono-num">{result.electricalDesign.vocMaxPerPanelV}V</strong> · الحد الأقصى الآمن:{' '}
                              <strong className="font-mono-num">
                                {result.electricalDesign.maxSafePanelsPerString} ألواح/سلسلة
                              </strong>{' '}
                              · هامش أمان <strong className="font-mono-num">{result.electricalDesign.vocSafetyMarginPct}%</strong>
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
                            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                              <span>
                                مطابقة نافذة جهد MPPT صيفاً ({result.electricalDesign.cellSummerMaxTempC}°C)
                              </span>
                              <span
                                className={`font-bold px-1.5 py-0.5 rounded text-[10px] whitespace-nowrap shrink-0 ${
                                  result.electricalDesign.isWithinMpptWindow
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-900'
                                }`}
                              >
                                {result.electricalDesign.mpptStatus === 'within_window'
                                  ? 'داخل نافذة MPPT'
                                  : result.electricalDesign.mpptStatus === 'below_min'
                                    ? 'أدنى من MPPT'
                                    : 'أعلى من MPPT'}
                              </span>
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
                              الحد الأدنى لتشغيل MPPT صيفاً:{' '}
                              <strong className="font-mono-num">
                                {result.electricalDesign.minMpptPanelsPerString} ألواح/سلسلة
                              </strong>{' '}
                              · {result.electricalDesign.mpptAlertAr}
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

                        {/* Interactive String Lengths & Voc_max Verification Matrix */}
                        <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <div className="text-xs font-extrabold text-slate-900">
                                مصفوفة أطوال السلاسل المحتملة والتحقق من جهد Voc_max
                              </div>
                              <div className="text-[11px] text-slate-500">
                                اضغط على أي صف لاختبار طول السلسلة مباشرة (النطاق المعتمد: {result.electricalDesign.minMpptPanelsPerString}–{result.electricalDesign.maxSafePanelsPerString} لوح/سلسلة · إجمالي {result.panelCount} لوح)
                              </div>
                            </div>
                            {input.panelsPerStringOverride && (
                              <button
                                type="button"
                                onClick={() => onChangeInput({ panelsPerStringOverride: undefined })}
                                className="px-2.5 py-1 text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer whitespace-nowrap shrink-0"
                              >
                                العودة للطول الموصى ({result.electricalDesign.autoRecommendedPanelsPerString} ألواح)
                              </button>
                            )}
                          </div>

                          <div className="overflow-x-auto">
                            <table className="w-full text-right border-collapse text-[11px]">
                              <thead>
                                <tr className="border-b border-slate-200 text-slate-500 font-semibold">
                                  <th className="py-2 px-2 whitespace-nowrap">طول السلسلة</th>
                                  <th className="py-2 px-2 whitespace-nowrap">التوزيع</th>
                                  <th className="py-2 px-2 whitespace-nowrap">Voc البارد ({result.electricalDesign.tMinSiteC}°C)</th>
                                  <th className="py-2 px-2 whitespace-nowrap">هامش Voc</th>
                                  <th className="py-2 px-2 whitespace-nowrap">Vmp صيفاً ({result.electricalDesign.cellSummerMaxTempC}°C)</th>
                                  <th className="py-2 px-2 whitespace-nowrap">المطابقة الهندسية</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {result.electricalDesign.stringLengthOptions.map((row) => {
                                  const isValidOverall =
                                    row.vocStatus !== 'exceeded' && row.mpptStatus === 'within_window';
                                  return (
                                    <tr
                                      key={row.panelsPerString}
                                      onClick={() =>
                                        onChangeInput({
                                          panelsPerStringOverride:
                                            row.isRecommended && !input.panelsPerStringOverride
                                              ? undefined
                                              : row.panelsPerString,
                                        })
                                      }
                                      className={`cursor-pointer transition-colors ${
                                        row.isSelected
                                          ? 'bg-amber-50/90 font-semibold'
                                          : 'hover:bg-slate-50'
                                      }`}
                                    >
                                      <td className="py-2 px-2 font-mono-num whitespace-nowrap">
                                        <span className="font-bold text-slate-900">
                                          {row.panelsPerString} لوح
                                        </span>
                                        {row.isSelected && (
                                          <span className="mr-1.5 inline-block px-1.5 py-0.5 text-[10px] font-bold bg-slate-900 text-white rounded">
                                            المُختار
                                          </span>
                                        )}
                                        {row.isRecommended && !row.isSelected && (
                                          <span className="mr-1.5 inline-block px-1.5 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-800 rounded">
                                            موصى به
                                          </span>
                                        )}
                                      </td>
                                      <td className="py-2 px-2 font-mono-num text-slate-700 whitespace-nowrap">
                                        <span>{row.remainderLabelAr}</span>
                                        {row.hasUnevenRemainder && (
                                          <span className="mr-1 text-[10px] text-amber-700 font-bold">
                                            (غير متساوٍ)
                                          </span>
                                        )}
                                      </td>
                                      <td
                                        className={`py-2 px-2 font-mono-num font-bold whitespace-nowrap ${
                                          row.vocStatus === 'exceeded'
                                            ? 'text-rose-700'
                                            : row.vocStatus === 'near_limit'
                                              ? 'text-amber-700'
                                              : 'text-slate-900'
                                        }`}
                                      >
                                        {row.vocMaxColdV}V
                                      </td>
                                      <td
                                        className={`py-2 px-2 font-mono-num whitespace-nowrap ${
                                          row.vocStatus === 'exceeded'
                                            ? 'text-rose-700 font-bold'
                                            : row.vocStatus === 'near_limit'
                                              ? 'text-amber-700'
                                              : 'text-emerald-700'
                                        }`}
                                      >
                                        {row.safetyMarginV >= 0 ? `+${row.safetyMarginV}V` : `${row.safetyMarginV}V`} ({row.safetyMarginPct}%)
                                      </td>
                                      <td
                                        className={`py-2 px-2 font-mono-num whitespace-nowrap ${
                                          row.mpptStatus === 'within_window'
                                            ? 'text-slate-800'
                                            : 'text-amber-800 font-bold'
                                        }`}
                                      >
                                        {row.vmpHotV}V
                                      </td>
                                      <td className="py-2 px-2 whitespace-nowrap">
                                        {row.vocStatus === 'exceeded' ? (
                                          <span className="inline-flex items-center gap-1 font-bold text-rose-700">
                                            <ShieldAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                            <span>تجاوز Voc_max</span>
                                          </span>
                                        ) : row.mpptStatus !== 'within_window' ? (
                                          <span className="inline-flex items-center gap-1 font-bold text-amber-800">
                                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                            <span>
                                              {row.mpptStatus === 'below_min' ? 'أدنى من MPPT' : 'أعلى من MPPT'}
                                            </span>
                                          </span>
                                        ) : row.vocStatus === 'near_limit' ? (
                                          <span className="inline-flex items-center gap-1 font-bold text-amber-800">
                                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                            <span>آمن بهامش ضيق</span>
                                          </span>
                                        ) : isValidOverall ? (
                                          <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                            <span>آمن ومطابق</span>
                                          </span>
                                        ) : null}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>

                      {/* Detailed Jordan Market Inverters Comparison (Huawei, Sungrow, GoodWe, SMA, Deye, Growatt/Solis) */}
                      <div className="mt-4">
                        <InverterMarketComparisonPanel
                          inverterCapacityKw={result.inverterCapacityKw}
                          isThreePhaseSystem={result.isThreePhaseSystem}
                          systemArchitecture={input.systemArchitecture}
                          selectedInverterId={
                            input.inverterBrandId && input.inverterBrandId !== 'custom'
                              ? input.inverterBrandId
                              : undefined
                          }
                          systemSizeKwp={result.systemSizeKwp}
                          annualYieldKwhBaseline={result.annualGenerationKwh}
                          onSelectInverter={(inv) => {
                            const is3P = result.isThreePhaseSystem;
                            onChangeInput({
                              inverterBrandId: inv.id,
                              inverterMaxDcLimitOverrideV: is3P
                                ? inv.maxDcInputVoltageV
                                : inv.maxDcInputVoltage1P_V,
                              mpptMinVOverride: is3P ? inv.mpptMinV_3P : inv.mpptMinV_1P,
                              mpptMaxVOverride: is3P ? inv.mpptMaxV_3P : inv.mpptMaxV_1P,
                            });
                          }}
                        />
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
                    </>
                  )}
                </div>

                {/* Concise Energy Formula + Quick Comparison Table + Direct Reference Link */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
                        {calcMode === 'engineer'
                          ? 'معادلة الإنتاج والمقارنة المباشرة للفاتورة'
                          : 'مقارنة فاتورتك قبل وبعد تركيب النظام'}
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {calcMode === 'engineer'
                          ? 'للتحقق من كامل الفرضيات وجداول PVGIS 5.3 واختبار الحساسية راجع صفحة المرجع الهندسي'
                          : `تقدير مبني على مناخ ${result.governorate.nameAr} · لمتابعة تفاصيل المعادلات انتقل إلى تبويب المهندسين`}
                      </p>
                    </div>
                    {calcMode === 'engineer' ? (
                      onOpenMethodology ? (
                        <button
                          type="button"
                          onClick={onOpenMethodology}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-xs font-extrabold text-amber-800 hover:bg-amber-100 cursor-pointer whitespace-nowrap"
                        >
                          <span>المرجع الهندسي الكامل والمعادلات</span>
                          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      ) : (
                        <Link
                          to="/methodology?tab=equations"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-xs font-extrabold text-amber-800 hover:bg-amber-100 whitespace-nowrap"
                        >
                          <span>المرجع الهندسي الكامل والمعادلات</span>
                          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        </Link>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleCalcModeChange('engineer')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-xs font-bold text-slate-800 hover:bg-slate-200 cursor-pointer whitespace-nowrap"
                      >
                        <span>عرض المعادلات والبيانات الهندسية</span>
                        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  {/* Annual Energy Equation Box (Engineer Mode Only) */}
                  {calcMode === 'engineer' && (
                    <div className="bg-slate-900 text-white rounded-xl p-4 space-y-2.5">
                      <div
                        dir="ltr"
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-700/80"
                      >
                        <div className="font-mono-num text-xs sm:text-sm font-extrabold text-amber-400">
                          Energy = kWp × SpecificYield_POA × Pure_PR
                        </div>
                        <div className="font-mono-num text-xs text-slate-200">
                          {formatNumber(result.systemSizeKwp, 1)} × {formatJod(result.specificYieldPoaKwhPerKwp)} × {formatNumber(result.pureSystemPr, 3)} ≈{' '}
                          <strong className="text-emerald-400">{formatJod(result.annualGenerationKwh)} kWh/yr</strong>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 text-[11px] text-slate-300">
                        <div>
                          <strong className="font-mono-num text-amber-300">PSH:</strong> {formatNumber(result.governorate.psh, 1)} س/يوم
                        </div>
                        <div>
                          <strong className="font-mono-num text-amber-300">Pure PR:</strong> {result.pureSystemPrPct}% ({formatNumber(result.pureSystemPr, 3)})
                        </div>
                        <div>
                          <strong className="font-mono-num text-amber-300">تدهور:</strong> {formatNumber(result.annualDegradationRatePct, 1)}%/سنة
                        </div>
                        <div>
                          <strong className="font-mono-num text-amber-300">التعرفة:</strong> {Math.round(result.effectiveTariffJodPerKwh * 1000)} فلس/kWh
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Comparison Table: بدون شمسي vs مع شمسي */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs sm:text-sm text-right border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                          <th className="py-2.5 px-3 font-bold">المقارنة المباشرة</th>
                          <th className="py-2.5 px-3 font-bold text-rose-700">بدون شمسي</th>
                          <th className="py-2.5 px-3 font-bold text-emerald-800">مع شمسي (بعد التركيب)</th>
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
                </div>

                {/* Dynamic Grid Limits (1-Phase vs 3-Phase) & Coastal Engineering Alerts */}
                <div className="space-y-3">
                  {/* 3-Phase Conversion / Off-Grid Utility Exemption Alert */}
                  <MeterPhaseValidationCard
                    validation={validateMeterPhaseRequirements({
                      systemSizeKWp: result.systemSizeKwp,
                      inverterSizeKW: result.inverterCapacityKw,
                      currentMeterPhase:
                        (input.contractualPhase ?? result.contractualPhase) === '3_phase'
                          ? '3'
                          : '1',
                      distributionCompany: result.utility.id,
                      dcAcRatio: result.dcAcRatio,
                      isOffGrid: result.systemArchitecture === 'off_grid',
                    })}
                    extraErrors={result.utilityCompliance.errorsAr}
                    extraWarnings={result.utilityCompliance.warningsAr}
                  />

                  {/* Calm Contextual Internal Link (Net Billing & Engineering Methodology) */}
                  <div className="contextual-link-box bg-emerald-50/70 border border-emerald-200 border-r-4 border-r-emerald-600 rounded-xl px-4 py-3 text-xs sm:text-[13px] text-slate-800 leading-relaxed flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <p className="min-w-0">
                      <strong className="text-emerald-950">هل تعلم؟</strong>{' '}
                      تُحتسب الطاقة الفائضة ضمن نظام صافي الفوترة في الأردن بتعرفة{' '}
                      <span className="font-mono-num font-bold text-emerald-900">
                        {input.sector === 'commercial' || input.sector === 'industrial' ? 55 : 45} فلس/ك.و.س
                      </span>
                      {' '}للقطاع{' '}
                      {input.sector === 'commercial' || input.sector === 'industrial'
                        ? 'التجاري والصناعي'
                        : 'المنزلي'}
                      .
                    </p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 shrink-0">
                      <Link
                        to="/distribution"
                        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                        className="font-bold text-emerald-800 hover:text-emerald-950 underline underline-offset-4 transition-colors"
                      >
                        دليل صافي الفوترة والربط ←
                      </Link>
                      <Link
                        to="/methodology"
                        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                        className="font-semibold text-slate-700 hover:text-emerald-900 underline underline-offset-4 transition-colors"
                      >
                        المنهجية والمعادلات
                      </Link>
                    </div>
                  </div>

                  {/* BOS Protection (SPD Type 2 + RCCB) & Coastal / Net Billing Details (Engineer Mode) */}
                  {calcMode === 'engineer' && (
                    <>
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
                    </>
                  )}
                </div>

                {/* Net Billing / Off-Grid Energy Flow Card (Engineer Mode Only) */}
                {calcMode === 'engineer' && (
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
                    <div className="bg-amber-50/75 border border-amber-300 rounded-xl p-3 space-y-1.5 text-xs text-slate-800 leading-relaxed">
                      <div className="flex items-start gap-2.5">
                        <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          <strong className="text-slate-950">
                            آلية صافي الفوترة في الأردن ({Math.round(result.exportTariffJodPerKwh * 1000)} فلس/kWh تصدير):
                          </strong>{' '}
                          الطاقة المستهلكة مباشرة من الألواح نهاراً توفر عليك <strong>100%</strong> من قيمة التعرفة، بينما يُحتسب الفائض المصدّر رصيداً مقابل فاتورتك ويُسوّى الرصيد السنوي وفق تعرفة شركة التوزيع (ولا يُرحّل كرصيد نقدي مفتوح كما في صافي القياس القديم). لذا فإن التحجيم الدقيق حسب نمط استهلاكك الفعلي يمنع الهدر في التصدير الزائد أو نقص التوفير.
                        </span>
                      </div>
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

                  <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span>
                      يتم تعديل الأسعار أسبوعياً تبعاً لتغير التكلفة والبيع في السوق المحلي · آخر تحديث:{' '}
                      {formatJordanPriceDateAr(livePrices.last_updated)}
                    </span>
                    <button
                      type="button"
                      onClick={() => void refreshPrices()}
                      disabled={isRefreshingPrices}
                      className="inline-flex items-center gap-1 font-bold text-emerald-800 hover:text-emerald-950 cursor-pointer disabled:opacity-60"
                    >
                      <RefreshCw
                        className={`w-3 h-3 ${isRefreshingPrices ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      <span>تحديث الأسعار</span>
                    </button>
                  </div>
                </div>
                )}

                {calcMode === 'engineer' && (
                  <AccordionCard
                    defaultOpen={false}
                    icon={<Sun className="w-4 h-4 text-amber-600" aria-hidden="true" />}
                    title="مقارنة الإشعاع (GHI)، ساعات الذروة (PSH)، ومعامل الحرارة للمحافظات الـ 12"
                    subtitle="رسوم بيانية تفاعلية لمقارنة المحافظة المختارة بباقي محافظات المملكة وتأثير حرارة الصيف"
                    meta={`${result.governorate.nameAr} · ${formatNumber(result.governorate.psh, 1)} PSH`}
                    contentClassName="p-4 sm:p-5"
                  >
                    <Suspense
                      fallback={
                        <div className="min-h-[320px] chart-container bg-slate-50 rounded-xl flex items-center justify-center py-10 text-center text-xs text-slate-500">
                          جاري تحميل الرسوم البيانية التفاعلية...
                        </div>
                      }
                    >
                      <JordanGovernoratesClimateCharts
                        selectedGovernorateId={input.governorateId}
                        activeTempCoeffPctPerC={result.engineeringAssumptions.panelTempCoeffPmaxPctPerC}
                        onSelectGovernorate={(govId) => onChangeInput({ governorateId: govId })}
                      />
                    </Suspense>
                  </AccordionCard>
                )}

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
                            {result.onGridComparison.onGridPaybackYears !== null
                              ? `${formatNumber(result.onGridComparison.onGridPaybackYears, 1)} سنة`
                              : '> 25 سنة'}
                          </td>
                          <td
                            className={`py-3 px-3 font-mono-num font-bold text-amber-800 ${
                              result.systemArchitecture === 'hybrid' ? 'bg-amber-50/50' : ''
                            }`}
                          >
                            {result.onGridComparison.hybridPaybackYears !== null
                              ? `${formatNumber(result.onGridComparison.hybridPaybackYears, 1)} سنة`
                              : '> 25 سنة'}
                            {result.onGridComparison.paybackDeltaYears !== null && (
                              <span className="text-[11px] font-normal text-slate-500 mr-1">
                                (+{formatNumber(result.onGridComparison.paybackDeltaYears, 1)})
                              </span>
                            )}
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
                    {result.onGridComparison.paybackDeltaYears !== null
                      ? `فترة استرداد النظام الهجين أطول بنحو ${formatNumber(result.onGridComparison.paybackDeltaYears, 1)} سنة مقابل استقلالية أعلى عن تسعيرة التصدير وتشغيل مستمر للأحمال الأساسية عند انقطاع الشبكة.`
                      : 'يوفر النظام الهجين استقلالية أعلى عن تسعيرة التصدير وتشغيلاً مستمراً للأحمال الأساسية عند انقطاع الشبكة مقارنة بالنظام المتصل بالشبكة.'}
                  </p>
                </div>

                {/* 25-Year Electricity Cost Comparison Chart (With vs Without Solar) */}
                <Suspense
                  fallback={
                    <div className="min-h-[360px] chart-container bg-slate-50 border border-slate-200 rounded-2xl p-6 flex items-center justify-center text-center text-xs font-semibold text-emerald-700">
                      جاري تحميل مخطط مقارنة تكلفة الكهرباء لـ 25 عاماً...
                    </div>
                  }
                >
                  <ElectricityCostComparisonChart
                    projections={result.cashFlow25Years}
                    totalSystemCostJOD={result.estimatedCostAvgJod}
                    breakEvenYear={result.breakEvenYear}
                    isHybrid={result.systemArchitecture !== 'on_grid'}
                  />
                </Suspense>

                {renderConversionBar()}
                  </motion.div>
                )}

                {/* TAB 2: Financial Projections (Homeowner Savings vs Engineer NPV/IRR) */}
                {activeTab === 'financial' && (
                  <motion.div
                    key="financial"
                    id="calc-tabpanel-financial"
                    role="tabpanel"
                    aria-labelledby="calc-tab-financial"
                    custom={tabDirection}
                    variants={TAB_PANEL_VARIANTS}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={TAB_PANEL_TRANSITION}
                    className="space-y-5 will-change-transform"
                  >
                {calcMode === 'simple' ? (
                  <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div>
                      <div className="text-xs text-slate-500 mb-1">صافي التوفير خلال 25 سنة</div>
                      <div className="font-mono-num text-xl font-extrabold text-emerald-700">
                        {formatJod(result.twentyFiveYearNetProfitJod)} د.أ
                      </div>
                      <div className="text-[11px] text-slate-400">بعد خصم تكلفة النظام</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500 mb-1">التوفير السنوي الحالي</div>
                      <div className="font-mono-num text-xl font-extrabold text-slate-900">
                        {formatJod(result.annualSavingsJod)} د.أ
                      </div>
                      <div className="text-[11px] text-slate-400">توفير مباشر بالفاتورة</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500 mb-1">فترة الاسترداد</div>
                      <div className="font-mono-num text-xl font-extrabold text-amber-600">
                        {result.paybackYears !== null
                          ? `${formatNumber(result.paybackYears, 1)} سنة`
                          : '> 25 سنة'}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {result.discountedPaybackYears !== null
                          ? `مخصومة: ${formatNumber(result.discountedPaybackYears, 1)} سنة`
                          : 'تعادل الاستثمار'}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500 mb-1">نسبة العائد وتكلفة الوحدة</div>
                      <div className="font-mono-num text-xl font-extrabold text-slate-900">
                        {formatNumber(result.roi25YearsPercentage, 0)}%
                      </div>
                      <div className="text-[11px] text-slate-400">
                        تكلفة الكيلوواط: {result.lcoeFilsPerKwh} فلس
                      </div>
                    </div>
                  </div>
                ) : (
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
                        {result.irrPercent !== null ? `${formatNumber(result.irrPercent, 1)}%` : 'غير متاح'}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {result.discountedPaybackYears !== null
                          ? `استرداد مخصوم ${formatNumber(result.discountedPaybackYears, 1)} سنة`
                          : 'استرداد مخصوم > 25 سنة'}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500 mb-1">التكلفة المستوية (LCOE)</div>
                      <div className="font-mono-num text-xl font-extrabold text-amber-600">
                        {result.lcoeFilsPerKwh} فلس
                      </div>
                      <div className="text-[11px] text-slate-400">لكل kWh · كفاءة س25 {formatNumber(result.year25EfficiencyPct, 1)}%</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-500 mb-1">أثر التدهور الكلي (25 سنة)</div>
                      <div className="font-mono-num text-xl font-extrabold text-slate-900">
                        -{formatJod(result.totalDegradationImpactJod)} د.أ
                      </div>
                      <div className="text-[11px] text-slate-400">مقارنة بالإنتاج النظري</div>
                    </div>
                  </div>
                )}

                <Suspense
                  fallback={
                    <div className="min-h-[420px] chart-container bg-white border border-slate-200 rounded-2xl p-8 flex items-center justify-center text-center text-sm text-slate-600">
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
                  </motion.div>
                )}

                {/* TAB 3: Interactive Google Maps Roof & Shade Analyzer */}
                {activeTab === 'roof_map' && (
                  <motion.div
                    key="roof_map"
                    id="calc-tabpanel-roof_map"
                    role="tabpanel"
                    aria-labelledby="calc-tab-roof_map"
                    custom={tabDirection}
                    variants={TAB_PANEL_VARIANTS}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={TAB_PANEL_TRANSITION}
                    className="space-y-5 will-change-transform"
                  >
                    <Suspense
                      fallback={
                        <div className="min-h-[420px] map-container bg-white border border-slate-200 rounded-2xl p-8 flex items-center justify-center text-center text-sm text-slate-600 animate-pulse">
                          جاري تحميل خريطة تحليل السطح والأقمار الصناعية...
                        </div>
                      }
                    >
                      <RoofSolarMapAnalyzer
                        input={input}
                        result={result}
                        onChangeInput={onChangeInput}
                        embedded
                        onOpenShadingSimulator={() => selectResultTab('shading_sim')}
                      />
                    </Suspense>
                    {renderConversionBar()}
                  </motion.div>
                )}

                {/* TAB 3B: Jordan Governorates Optimal Tilt Angle Calculator */}
                {activeTab === 'tilt_angle' && (
                  <motion.div
                    key="tilt_angle"
                    id="calc-tabpanel-tilt_angle"
                    role="tabpanel"
                    aria-labelledby="calc-tab-tilt_angle"
                    custom={tabDirection}
                    variants={TAB_PANEL_VARIANTS}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={TAB_PANEL_TRANSITION}
                    className="space-y-5 will-change-transform"
                  >
                    <Suspense
                      fallback={
                        <div className="min-h-[380px] bg-white border border-slate-200 rounded-2xl p-8 flex items-center justify-center text-center text-sm text-slate-600 animate-pulse">
                          جاري تحميل حاسبة زاوية الميل المثلى لجميع محافظات الأردن...
                        </div>
                      }
                    >
                      <TiltAngleOptimizerTool
                        embedded
                        initialGovernorateId={input.governorateId}
                        initialSystemSizeKwp={result.systemSizeKwp}
                        initialBaselineTiltDeg={result.tiltDeg}
                        onApplyToCalculator={(patch) =>
                          onChangeInput({
                            governorateId: patch.governorateId,
                            tiltDeg: patch.tiltDeg,
                            azimuthDeg: patch.azimuthDeg,
                            roofOrientationMode: 'south',
                          })
                        }
                      />
                    </Suspense>
                    {renderConversionBar()}
                  </motion.div>
                )}

                {/* TAB 4: Interactive Sun-Path & Roof Obstacles Shadow Simulator */}
                {activeTab === 'shading_sim' && (
                  <motion.div
                    key="shading_sim"
                    id="calc-tabpanel-shading_sim"
                    role="tabpanel"
                    aria-labelledby="calc-tab-shading_sim"
                    custom={tabDirection}
                    variants={TAB_PANEL_VARIANTS}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={TAB_PANEL_TRANSITION}
                    className="space-y-5 will-change-transform"
                  >
                    <Suspense
                      fallback={
                        <div className="min-h-[420px] bg-white border border-slate-200 rounded-2xl p-8 flex items-center justify-center text-center text-sm text-slate-600 animate-pulse">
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
                  </motion.div>
                )}

                {/* TAB 5: Governorate & Climate Periodic Maintenance Schedule */}
                {activeTab === 'maintenance' && (
                  <motion.div
                    key="maintenance"
                    id="calc-tabpanel-maintenance"
                    role="tabpanel"
                    aria-labelledby="calc-tab-maintenance"
                    custom={tabDirection}
                    variants={TAB_PANEL_VARIANTS}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={TAB_PANEL_TRANSITION}
                    className="space-y-5 will-change-transform"
                  >
                    <Suspense
                      fallback={
                        <div className="min-h-[320px] bg-white border border-slate-200 rounded-2xl p-8 flex items-center justify-center text-center text-sm text-slate-600 animate-pulse">
                          جاري توليد جدول الصيانة الدوري المخصص للمحافظة...
                        </div>
                      }
                    >
                      <SolarMaintenanceSchedule input={input} result={result} />
                    </Suspense>
                    {renderConversionBar()}
                  </motion.div>
                )}

                {/* TAB 6: Balance of System (BOS) Components & Jordan Market Specs */}
                {activeTab === 'bos' && (
                  <motion.div
                    key="bos"
                    id="calc-tabpanel-bos"
                    role="tabpanel"
                    aria-labelledby="calc-tab-bos"
                    custom={tabDirection}
                    variants={TAB_PANEL_VARIANTS}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={TAB_PANEL_TRANSITION}
                    className="space-y-5 will-change-transform"
                  >
                    <Suspense
                      fallback={
                        <div className="min-h-[320px] bg-white border border-slate-200 rounded-2xl p-8 flex items-center justify-center text-center text-sm text-slate-600 animate-pulse">
                          جاري تحميل دليل مكونات النظام التكميلية...
                        </div>
                      }
                    >
                      <SolarBosComponentsGuide input={input} result={result} compact />
                    </Suspense>
                    {renderConversionBar()}
                  </motion.div>
                )}
              </AnimatePresence>

            {/* Collapsible Inline A4 PDF Report Preview (Engineer Analytics Mode) or Quick Switch Card (Simple Visitor Mode) */}
            {calcMode === 'engineer' ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="font-display text-sm sm:text-base font-extrabold text-slate-900">
                      معاينة التقرير الهندسي الكامل (8 صفحات A4)
                    </div>
                    <p className="text-xs text-slate-500">
                      يتضمن تحليل الظلال، المواصفات، والتدفقات النقدية لـ 25 عاماً جاهزاً للطباعة
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowFullReportPreview((prev) => !prev)}
                      className="px-4 py-2 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {showFullReportPreview ? 'إخفاء معاينة التقرير' : 'عرض معاينة التقرير هنا'}
                    </button>
                    <button
                      type="button"
                      onClick={onOpenReportModal}
                      className="px-4 py-2 text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                    >
                      تحميل PDF مجاني
                    </button>
                  </div>
                </div>

                {showFullReportPreview && (
                  <div className="pt-3 border-t border-slate-200">
                    <SolarPdfReport
                      input={input}
                      result={result}
                      clientName={reportClientName}
                      governorateLabel={result.governorate.nameAr}
                      isUnlocked={isReportUnlocked}
                      onRequestUnlock={onOpenReportModal}
                    />
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="font-display text-sm font-extrabold text-slate-900">
                    هل تحتاج إلى التحليل الهندسي المتقدم أو التقرير التفصيلي A4؟
                  </div>
                  <p className="text-xs text-slate-500">
                    انتقل إلى تبويب «التحليلات المتقدمة للمهندسين» لعرض فحص الجهد البارد Voc، محاكي الظلال 3D، والتقرير الكامل من 8 صفحات.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCalcModeChange('engineer')}
                  className="px-4 py-2 text-xs font-extrabold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  الانتقال لتحليلات المهندسين
                </button>
              </div>
            )}
            </div>
          </MotionConfig>
        </div>

        {/* Bottom Load Profile Study Engineering Disclaimer */}
        <div className="mt-6 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex items-start gap-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <p>{LOAD_PROFILE_STUDY_DISCLAIMER_AR}</p>
        </div>
      </div>

      <EngineeringMethodologyModal
        isOpen={showMethodologyModal}
        onClose={() => setShowMethodologyModal(false)}
        result={result}
        onOpenFullMethodology={onOpenMethodology}
      />
    </section>
  );
};
