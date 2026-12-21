import React, { Suspense, lazy, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { toJpeg } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { BrandLogo } from '../../components/BrandLogo';
import {
  MANDATORY_ENGINEERING_DISCLAIMER_AR,
  SHADING_3D_WARNING_AR,
} from '../../constants/engineeringDisclaimer';
import { useLanguage } from '../../context/LanguageContext';
import {
  EnvironmentalDeratingQuickCards,
  computeEnvironmentalYieldFactor,
} from '../../components/EnvironmentalDeratingQuickCards';
import {
  type CleaningPresetId,
  type SummerHeatZoneId,
  saveProjectSnapshot,
} from '../../utils/savedProjectsStorage';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  BatteryCharging,
  Box,
  Building2,
  Calculator,
  Camera,
  CheckCircle2,
  ChevronDown,
  Download,
  Factory,
  FileText,
  Home,
  Info,
  LayoutGrid,
  Leaf,
  Loader2,
  MapPin,
  RefreshCw,
  Sun,
  Zap,
} from 'lucide-react';
import {
  HOUSEHOLD_CONSUMPTION_PATTERNS,
  HouseholdConsumptionPatternId,
  LOAD_PROFILE_STUDY_DISCLAIMER_AR,
  NET_BILLING_PATTERN_WHY_NOTE_AR,
  PEAK_CONSUMPTION_PERIODS,
  PeakConsumptionPeriodId,
  getPeakConsumptionPeriodOption,
  resolveEffectivePatternDaytimePct,
} from '../../data/jordanSolarData';
import {
  HYBRID_BATTERY_OPTIONS_KWH,
  STANDALONE_GOVERNORATES,
  STANDALONE_PANEL_WATTAGES,
  STANDALONE_SECTORS,
  StandaloneArchitecture,
  StandaloneMountingType,
  StandalonePanelWattage,
  StandaloneSectorId,
} from './standaloneData';
import {
  StandaloneCalculatorInput,
  calculateStandaloneSolarFeasibility,
} from './standaloneEngine';
import { StandaloneEngineeringCard } from './StandaloneEngineeringCard';
import { InverterStringAnalysisPanel } from '../../components/InverterStringAnalysisPanel';
import { PowerFactorSubCalculator } from '../../components/PowerFactorSubCalculator';
import { ShadingMapper } from '../../components/ShadingMapper';
import { EngineeringEquationsBreakdown } from '../../components/EngineeringEquationsBreakdown';
import { EngineeringDesignAssumptions } from '../../components/EngineeringDesignAssumptions';
import { PvgisGovernorateIrradianceTable } from '../../components/PvgisGovernorateIrradianceTable';
import { JordanGovernoratesClimateCharts } from '../../components/JordanGovernoratesClimateCharts';
import { TariffMethodologySection } from '../../components/TariffMethodologySection';
import { EquipmentSpecsAndProtection } from '../../components/EquipmentSpecsAndProtection';
import { SensitivityAnalysisMatrix } from '../../components/SensitivityAnalysisMatrix';
import { UtilityConstraintsComparison } from '../../components/UtilityConstraintsComparison';
import { SiteEnvironmentalChecklist } from '../../components/SiteEnvironmentalChecklist';
import { ShadingAnalysisReportSection } from '../../components/ShadingAnalysisReportSection';
import { buildShadingReportData } from '../../utils/shadingReportExport';
import { calculateSystemCost } from '../../lib/prices/calculator';
import { formatJordanPriceDateAr, usePrices } from '../../lib/hooks/usePrices';

const RoofShadingSimulator = lazy(() =>
  import('../../components/RoofShadingSimulator').then((m) => ({
    default: m.RoofShadingSimulator,
  }))
);

interface StandaloneSolarCalculatorPageProps {
  onBackHome?: () => void;
}

const formatNum = (val: number, decimals = 0) =>
  new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(val);

export const StandaloneSolarCalculatorPage: React.FC<StandaloneSolarCalculatorPageProps> = ({
  onBackHome,
}) => {
  const { t, dir, isEn } = useLanguage();
  const [cleaningPreset, setCleaningPreset] = useState<CleaningPresetId>('monthly');
  const [heatZone, setHeatZone] = useState<SummerHeatZoneId>('standard_urban');
  const [justSavedProject, setJustSavedProject] = useState(false);
  const [input, setInput] = useState<StandaloneCalculatorInput>({
    inputMode: 'kwh',
    monthlyBillJod: 140,
    monthlyKwh: 1000,
    auxiliaryFeesJod: 0,
    sector: 'residential_subsidized',
    industrialTariffFils: 95,
    governorateId: 'amman',
    architecture: 'on_grid',
    mountingType: 'concrete_rooftop',
    panelWattage: 610,
    contractualPhase: '1_phase',
    coverageTargetPct: 95,
    householdPattern: 'empty_day',
    peakConsumptionPeriod: 'isha_night',
    selfConsumptionPct: 15,
    hybridBatteryKwh: 5,
    offGridAutonomyDays: 1.5,
    roofOrientationMode: 'south',
    hasPartialShading: false,
    shadingLossPct: 0,
    gridBlocks: [],
    daytimeHeaterOrPump: false,
    waterHeaterType: 'solar_heater',
  });
  const [showGridMapper, setShowGridMapper] = useState(false);
  const [show3dSimulator, setShow3dSimulator] = useState(false);
  const [gridRoofSize, setGridRoofSize] = useState({ widthM: 14, depthM: 12 });
  const [billOcrState, setBillOcrState] = useState<{
    loading: boolean;
    error: string | null;
    note: string | null;
  }>({ loading: false, error: null, note: null });

  const [showReportPreview, setShowReportPreview] = useState(false);
  const [showPriceBreakdown, setShowPriceBreakdown] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportError, setExportError] = useState('');
  const reportContainerRef = useRef<HTMLDivElement | null>(null);
  const {
    data: livePrices,
    isLoading: isRefreshingPrices,
    error: priceFetchError,
    refresh: refreshPrices,
    versionTick: priceVersionTick,
  } = usePrices();

  const handleBillImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setBillOcrState({
        loading: false,
        error: 'حجم صورة الفاتورة يتجاوز 6 ميجابايت؛ يرجى ضغط الصورة والمحاولة مجدداً.',
        note: null,
      });
      return;
    }
    setBillOcrState({ loading: true, error: null, note: null });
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
          tariffSectorGuess?: StandaloneSectorId | 'unknown';
          utilityIdGuess?: 'JEPCO' | 'IDECO' | 'EDCO' | 'unknown';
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
          setBillOcrState({
            loading: false,
            error:
              data.notesAr ||
              'صورة الفاتورة غير واضحة بما يكفي لقراءة الاستهلاك؛ يمكنك إدخال قيمة kWh أو الفاتورة يدوياً.',
            note: null,
          });
          return;
        }
        const patch: Partial<StandaloneCalculatorInput> = {};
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
        if (data.tariffSectorGuess && data.tariffSectorGuess !== 'unknown') {
          patch.sector = data.tariffSectorGuess;
        }
        updateInput(patch);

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
          extractedBits.push(`الفاتورة: ${data.billJod} د.أ`);
        }
        const summaryHeader = extractedBits.length > 0 ? `${extractedBits.join(' · ')} — ` : '';

        setBillOcrState({
          loading: false,
          error: null,
          note: `${summaryHeader}${
            data.notesAr || 'تمت قراءة الفاتورة وتحديث الحقول تلقائياً.'
          }`,
        });
      } catch (err) {
        setBillOcrState({
          loading: false,
          error: err instanceof Error ? err.message : 'تعذر تحليل الفاتورة.',
          note: null,
        });
      }
    };
    reader.onerror = () => {
      setBillOcrState({
        loading: false,
        error: 'تعذر قراءة الملف المختار من الجهاز.',
        note: null,
      });
    };
    reader.readAsDataURL(file);
  };

  const result = useMemo(
    () => calculateStandaloneSolarFeasibility(input),
    [input, priceVersionTick]
  );

  const dynamicCostEstimate = useMemo(() => {
    const sysType =
      input.architecture === 'hybrid'
        ? 'hybrid'
        : input.architecture === 'off_grid'
          ? 'off-grid'
          : 'on-grid';
    return calculateSystemCost(result.systemSizeKwp, sysType, livePrices, {
      batteryKwh: result.batteryKwh,
      includeMeterUpgrade:
        input.architecture !== 'off_grid' &&
        result.inverterKw > 5.0 &&
        input.contractualPhase !== '3_phase',
    });
  }, [
    input.architecture,
    input.contractualPhase,
    livePrices,
    result.batteryKwh,
    result.inverterKw,
    result.systemSizeKwp,
  ]);

  const shadingReportData = useMemo(
    () =>
      buildShadingReportData({
        latitudeDeg: result.governorate.lat,
        optimalTiltDeg: result.governorate.optimalTiltDeg,
        mountingType: input.mountingType === 'elevated_canopy' ? 'elevated' : 'rooftop',
        requiredAreaM2: result.requiredAreaM2,
        panelCount: result.panelCount,
        panelWattage: input.panelWattage,
        azimuthDeg: input.azimuthDeg,
        tiltDeg: input.tiltDeg,
        shadingSimConfig: input.shadingSimConfig,
      }),
    [
      result.governorate.lat,
      result.governorate.optimalTiltDeg,
      input.mountingType,
      result.requiredAreaM2,
      result.panelCount,
      input.panelWattage,
      input.azimuthDeg,
      input.tiltDeg,
      input.shadingSimConfig,
    ]
  );

  const updateInput = (patch: Partial<StandaloneCalculatorInput>) => {
    setInput((prev) => ({ ...prev, ...patch }));
  };

  const handleSectorChange = (sectorId: StandaloneSectorId) => {
    const cfg = STANDALONE_SECTORS.find((s) => s.id === sectorId) ?? STANDALONE_SECTORS[0];
    const isResidential =
      sectorId === 'residential_subsidized' || sectorId === 'residential_unsubsidized';
    const activePattern = input.householdPattern ?? result.householdPattern;
    const activePeak = input.peakConsumptionPeriod ?? result.peakConsumptionPeriod;
    updateInput({
      sector: sectorId,
      selfConsumptionPct: isResidential
        ? resolveEffectivePatternDaytimePct(activePattern, activePeak)
        : cfg.defaultSelfConsumptionPct,
      mountingType:
        sectorId === 'industrial' ? 'industrial_hangar' : input.mountingType,
    });
  };

  const handleHouseholdPatternChange = (patternId: HouseholdConsumptionPatternId) => {
    const activePeak = input.peakConsumptionPeriod ?? result.peakConsumptionPeriod;
    updateInput({
      householdPattern: patternId,
      selfConsumptionPct:
        input.sector === 'industrial'
          ? 82
          : resolveEffectivePatternDaytimePct(patternId, activePeak),
    });
  };

  const handlePeakPeriodChange = (periodId: PeakConsumptionPeriodId) => {
    const activePattern = input.householdPattern ?? result.householdPattern;
    updateInput({
      peakConsumptionPeriod: periodId,
      selfConsumptionPct:
        input.sector === 'industrial'
          ? 82
          : resolveEffectivePatternDaytimePct(activePattern, periodId),
    });
  };

  const handleExportPdf = async () => {
    if (!reportContainerRef.current || isExportingPdf) return;
    setIsExportingPdf(true);
    setExportError('');
    try {
      const node = reportContainerRef.current;
      const imgData = await toJpeg(node, {
        quality: 0.94,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
      });
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const props = pdf.getImageProperties(imgData);
      const renderedHeight = (props.height * pdfWidth) / props.width;

      let heightLeft = renderedHeight;
      let position = 0;

      pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, renderedHeight);
      heightLeft -= pdfHeight;

      while (heightLeft > 2) {
        position = heightLeft - renderedHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'JPEG', 0, position, pdfWidth, renderedHeight);
        heightLeft -= pdfHeight;
      }

      pdf.save(`Shamsna-Standalone-Report-${result.governorate.id}-${result.systemSizeKwp}kWp.pdf`);
    } catch {
      setExportError('تعذر توليد ملف PDF حالياً، يرجى المحاولة مرة أخرى.');
    } finally {
      setIsExportingPdf(false);
    }
  };

  const envFactor = computeEnvironmentalYieldFactor(cleaningPreset, heatZone);

  const handleSaveSnapshot = () => {
    const adjYield = Math.round(result.annualGenerationKwh * envFactor.multiplier);
    saveProjectSnapshot({
      name: `${isEn ? 'Standalone' : 'مستقلة'} — ${result.governorate.nameAr} (${formatNum(result.systemSizeKwp, 1)} kWp)`,
      sector: 'standalone',
      governorateNameAr: result.governorate.nameAr,
      systemSizeKwp: result.systemSizeKwp,
      annualYieldKwh: adjYield,
      estimatedCapexJod: Math.round(dynamicCostEstimate.totalCost),
      paybackYears: result.breakEvenYear,
      soilingLossPct: envFactor.soilingLossPct,
      tempDeratingPct: envFactor.peakTempLossPct,
      cleaningPreset,
      heatZone,
    });
    setJustSavedProject(true);
    window.setTimeout(() => setJustSavedProject(false), 2200);
  };

  return (
    <section dir={dir} className="py-8 sm:py-12 bg-slate-50 min-h-screen">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        {/* 100% Free Engineering Transparency Badge */}
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-950">
          <span className="flex items-center gap-2 font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>
              {t(
                'هذه الأداة الهندسية مقدمة مجاناً 100% لتعزيز الشفافية في قطاع الطاقة الشمسية الأردني. لا توجد رسوم خفية، ولا يتم بيع بياناتك.',
                'This estimation tool is 100% free to promote transparency in Jordan\'s solar market. No hidden fees, no data selling.'
              )}
            </span>
          </span>
          <span className="font-mono-num text-[11px] font-bold text-emerald-800">
            {t('مجانية بالكامل · 100% Free', '100% Free Tool')}
          </span>
        </div>

        {/* Header Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
              <Calculator className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {t(
                  'القسم المستقل للحاسبة الهندسية والمالية المتقدمة — شمسنا الأردن',
                  'Standalone Engineering & Financial Solar Estimator — Shamsna Jordan'
                )}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
              {t(
                'المحرك الحسابي المطوّر للقطاعات الأردنية (منزلي، تجاري، وصناعي)',
                'Jordan Multi-Sector PV Pre-Feasibility Calculator'
              )}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-3xl leading-relaxed">
              {t(
                'محرك مستقل لإعداد تقديرات أولية ودراسة جدوى مبدئية لشرائح التعرفة الأردنية الأربعة، مقارنة أنظمة التشغيل الثلاثة (On-Grid، هجين LiFePO4، و Off-Grid)، وإصدار ملخص مواصفات تمهيداً للكشف الميداني والتصميم المختوم.',
                'Independent pre-feasibility tool comparing Jordan tariff brackets and On-Grid, Hybrid LiFePO4, and Off-Grid architectures ahead of certified field inspection and stamped design.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/battery-calculator"
              className="inline-flex items-center gap-2 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition-colors whitespace-nowrap"
            >
              <BatteryCharging className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              <span>{t('حاسبة البطاريات المستقلة (LiFePO4)', 'Battery Calculator (LiFePO4)')}</span>
            </Link>

            <button
              type="button"
              onClick={() => setShowReportPreview((p) => !p)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-4 h-4" aria-hidden="true" />
              <span>
                {showReportPreview
                  ? t('إخفاء التقرير المفصل', 'Hide PDF Report')
                  : t('تحميل التقرير الهندسي والمالي المفصل (PDF) - مجاني بالكامل', 'Download Free PDF Report')}
              </span>
            </button>

            {onBackHome && (
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
                <span>{t('العودة للرئيسية', 'Back Home')}</span>
              </button>
            )}
          </div>
        </div>

        <EnvironmentalDeratingQuickCards
          cleaningPreset={cleaningPreset}
          heatZone={heatZone}
          onChangeCleaning={setCleaningPreset}
          onChangeHeatZone={setHeatZone}
          onSaveProject={handleSaveSnapshot}
          justSaved={justSavedProject}
          baselineAnnualKwh={result.annualGenerationKwh}
          baselineAnnualSavingsJod={result.annualSavingsJod}
          baselineCapexJod={dynamicCostEstimate.totalCost}
          baselinePaybackYears={result.breakEvenYear}
          rfpContext={{
            sector: 'standalone',
            governorateNameAr: result.governorate.nameAr,
            systemSizeKwp: result.systemSizeKwp,
            includesBatteryDefault: input.architecture !== 'on_grid',
          }}
        />

        {/* Main Calculator Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Controls Column (5 cols) */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-6">
            {/* 1. Sector Selection */}
            <div className="space-y-2.5">
              <label className="block text-xs font-extrabold text-slate-900">
                {t('1. القطاع الكهربائي والتعرفة الأردنية', '1. Sector & Jordan Electricity Tariff')}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {STANDALONE_SECTORS.map((sec) => {
                  const active = input.sector === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => handleSectorChange(sec.id)}
                      className={`text-right p-3 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? 'bg-amber-50 border-amber-500 text-slate-950'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-bold flex items-center gap-1.5">
                          {sec.id === 'industrial' ? (
                            <Factory className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                          ) : sec.id === 'commercial' ? (
                            <Building2 className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                          ) : (
                            <Home className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                          )}
                          <span>{sec.labelAr}</span>
                        </span>
                        {active && <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
                      </div>
                      <p className="text-[10px] text-slate-500 mt-1 leading-snug">
                        {sec.tariffSummaryAr}
                      </p>
                    </button>
                  );
                })}
              </div>

              {input.sector === 'industrial' && (
                <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="ind-tariff" className="font-bold text-slate-800">
                      تعديل التعرفة الصناعية / الزمنية (فلس / kWh):
                    </label>
                    <span className="font-mono-num font-extrabold text-amber-900">
                      {input.industrialTariffFils} فلس ({(input.industrialTariffFils / 1000).toFixed(3)} د.أ)
                    </span>
                  </div>
                  <input
                    id="ind-tariff"
                    type="range"
                    min={65}
                    max={145}
                    step={5}
                    value={input.industrialTariffFils}
                    onChange={(e) =>
                      updateInput({ industrialTariffFils: Number(e.target.value) })
                    }
                    className="w-full accent-amber-600 cursor-pointer"
                  />
                  <div className="text-[11px] text-slate-600">
                    تسعير التركيب الصناعي المعتمد: <strong className="font-mono-num">340 – 390 د.أ / kWp</strong> · استهلاك نهاري افتراضي <strong className="font-mono-num">82%</strong>.
                  </div>
                  <div className="text-[11px] text-amber-950 bg-white/80 border border-amber-200/90 rounded-lg p-2.5 leading-relaxed space-y-1">
                    <div>
                      <strong>ملاحظة للقطاع الصناعي:</strong> يغطي الحساب استهلاك الطاقة الفعالة (kWh) والرسوم الثابتة فقط، ولا يشمل تعرفة الحمل الأقصى (Maximum Demand Charge - دينار/كيلوواط شهرياً) أو غرامات معامل القدرة (Power Factor &lt; 0.90).
                    </div>
                    <div className="font-semibold text-amber-900">
                      تحذير الأحمال الحثية (مضخات، مكيفات مركزية): تتطلب هذه الأحمال تركيب بنوك مكثفات لتصحيح معامل القدرة (Power Factor Correction — PFC).
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 2. Bill or kWh Input + OCR + Contractual Phase */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-extrabold text-slate-900">
                  {t('2. الاستهلاك أو الفاتورة الشهرية', '2. Monthly Consumption or Bill')}
                </label>
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-lg cursor-pointer transition-colors">
                  {billOcrState.loading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{billOcrState.loading ? 'جاري التحليل...' : 'استخراج من صورة الفاتورة'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleBillImageUpload}
                    disabled={billOcrState.loading}
                    className="sr-only"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() =>
                    updateInput({
                      inputMode: 'kwh',
                      monthlyKwh: result.monthlyKwh,
                    })
                  }
                  className={`px-2.5 py-1.5 text-xs font-bold rounded-md cursor-pointer ${
                    input.inputMode === 'kwh' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  كيلوواط (kWh) ★
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateInput({
                      inputMode: 'bill',
                      monthlyBillJod: Math.round(result.monthlyBillJod),
                    })
                  }
                  className={`px-2.5 py-1.5 text-xs font-bold rounded-md cursor-pointer ${
                    input.inputMode === 'bill' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  بالدينار (JOD)
                </button>
              </div>

              {billOcrState.error && (
                <div className="text-[11px] text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">
                  {billOcrState.error}
                </div>
              )}
              {billOcrState.note && (
                <div className="text-[11px] text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
                  {billOcrState.note}
                </div>
              )}

              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min={input.inputMode === 'bill' ? 10 : 50}
                  max={50000}
                  value={input.inputMode === 'bill' ? input.monthlyBillJod : input.monthlyKwh}
                  onChange={(e) => {
                    const v = Math.max(0, Number(e.target.value) || 0);
                    updateInput(
                      input.inputMode === 'bill' ? { monthlyBillJod: v } : { monthlyKwh: v }
                    );
                  }}
                  className="w-32 px-3 py-2 text-base font-mono-num font-extrabold text-slate-900 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-amber-600"
                />
                <div className="text-xs text-slate-600">
                  {input.inputMode === 'bill' ? (
                    <span>
                      يعادل ≈ <strong className="font-mono-num text-slate-900">{formatNum(result.monthlyKwh)} kWh</strong> شهرياً
                    </span>
                  ) : (
                    <span>
                      الفاتورة الشهرية ≈ <strong className="font-mono-num text-slate-900">{formatNum(result.monthlyBillJod, 1)} د.أ</strong>
                    </span>
                  )}
                </div>
              </div>

              {input.inputMode === 'bill' && (
                <div className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-[11px]">
                  <label htmlFor="standalone-aux-fees" className="font-bold text-slate-700">
                    رسوم النفايات والخدمات المقطوعة (د.أ)
                  </label>
                  <input
                    id="standalone-aux-fees"
                    type="number"
                    min={0}
                    max={150}
                    step={0.5}
                    value={input.auxiliaryFeesJod ?? 0}
                    onChange={(e) =>
                      updateInput({ auxiliaryFeesJod: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-20 px-2 py-1 font-mono-num font-bold text-slate-900 bg-white border border-slate-300 rounded-md"
                  />
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-slate-800">اشتراك العداد الحالي:</span>
                  <span className="font-mono-num text-slate-500">
                    {input.contractualPhase === '3_phase' ? '3 فاز قائم' : '1 فاز قائم'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg text-[11px]">
                  <button
                    type="button"
                    onClick={() => updateInput({ contractualPhase: '1_phase' })}
                    className={`py-1.5 font-bold rounded-md cursor-pointer ${
                      (input.contractualPhase ?? '1_phase') === '1_phase'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600'
                    }`}
                  >
                    1 فاز
                  </button>
                  <button
                    type="button"
                    onClick={() => updateInput({ contractualPhase: '3_phase' })}
                    className={`py-1.5 font-bold rounded-md cursor-pointer ${
                      input.contractualPhase === '3_phase'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600'
                    }`}
                  >
                    3 فاز
                  </button>
                </div>
              </div>
            </div>

            {/* 3. Governorate */}
            <div className="space-y-2 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <label htmlFor="standalone-gov" className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-amber-600" />
                  <span>3. المحافظة وشركة التوزيع</span>
                </label>
                <span className="font-mono-num text-xs font-bold text-amber-800">
                  {result.governorate.utilityId} · PSH {result.governorate.psh}
                </span>
              </div>
              <select
                id="standalone-gov"
                value={input.governorateId}
                onChange={(e) => updateInput({ governorateId: e.target.value })}
                className="w-full px-3 py-2.5 text-xs sm:text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-amber-600"
              >
                {STANDALONE_GOVERNORATES.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.nameAr} — {g.utilityId} (ذروة {g.psh} ساعة/يوم)
                  </option>
                ))}
              </select>
            </div>

            {/* 4. Three System Architectures */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <label className="block text-xs font-extrabold text-slate-900">
                {t('4. نوع النظام المطلوب', '4. System Architecture')}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'on_grid', title: 'متصل بالشبكة', sub: 'On-Grid' },
                    { id: 'hybrid', title: 'هجين + بطاريات', sub: 'Hybrid LiFePO4' },
                    { id: 'off_grid', title: 'خارج الشبكة', sub: 'Off-Grid' },
                  ] as Array<{ id: StandaloneArchitecture; title: string; sub: string }>
                ).map((arch) => {
                  const active = input.architecture === arch.id;
                  return (
                    <button
                      key={arch.id}
                      type="button"
                      onClick={() => updateInput({ architecture: arch.id })}
                      className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="text-xs font-bold">{arch.title}</div>
                      <div
                        className={`font-mono-num text-[10px] mt-0.5 ${
                          active ? 'text-amber-300' : 'text-slate-500'
                        }`}
                      >
                        {arch.sub}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Household Consumption Pattern & Peak Period Selectors (under Net Billing / On-Grid & Hybrid) */}
              {input.architecture !== 'off_grid' && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3.5 text-xs">
                  <fieldset className="space-y-2">
                    <legend className="font-extrabold text-slate-900 px-1">
                      ما هو النمط الأغلب في منزلك؟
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
                            className={`min-h-[44px] w-full text-right px-3 py-2 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                              spanLast ? 'sm:col-span-2' : ''
                            } ${
                              checked
                                ? 'bg-amber-50 border-amber-500 text-slate-950'
                                : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <input
                                type="radio"
                                name="standalone-household-pattern"
                                value={pattern.id}
                                checked={checked}
                                onChange={() => handleHouseholdPatternChange(pattern.id)}
                                className="h-4 w-4 accent-amber-600 shrink-0 cursor-pointer"
                              />
                              <span className="min-w-0">
                                <span className="block font-bold text-slate-900">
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
                    <legend className="font-extrabold text-slate-900 px-1">
                      ما هي الفترة الأكثر استهلاكاً للكهرباء؟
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
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                            }`}
                          >
                            <input
                              type="radio"
                              name="standalone-peak-consumption-period"
                              value={period.id}
                              checked={checked}
                              onChange={() => handlePeakPeriodChange(period.id)}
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

                  <div className="bg-white border border-slate-200 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-num tabular-nums">
                    <span>
                      نهاري مباشر: <strong className="text-emerald-800">{formatNum(result.monthlyDaytimeDirectKwh)} kWh/شهر</strong>
                    </span>
                    <span>
                      ليلي / شبكة: <strong className="text-slate-900">{formatNum(result.monthlyNighttimeOrGridKwh)} kWh/شهر</strong>
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-600 leading-relaxed bg-white border border-slate-200 rounded-lg p-2.5">
                    {NET_BILLING_PATTERN_WHY_NOTE_AR}
                  </p>
                </div>
              )}

              {/* Architecture Specific Controls */}
              {input.architecture === 'on_grid' && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3 text-xs">
                  {(() => {
                    const usesSolarHeater =
                      input.waterHeaterType !== 'electric_heater' && !input.daytimeHeaterOrPump;
                    const toggleSolarHeater = (nextUsesSolar: boolean) => {
                      updateInput({
                        waterHeaterType: nextUsesSolar ? 'solar_heater' : 'electric_heater',
                        daytimeHeaterOrPump: !nextUsesSolar,
                      });
                    };

                    return (
                      <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="standalone-solar-heater-toggle"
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
                              id="standalone-solar-heater-toggle"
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
                          برمجة السخان الكهربائي بين 11 صباحاً و 3 عصراً تعظم الاستهلاك المباشر من الألواح الشمسية.
                        </p>
                      </div>
                    );
                  })()}
                  <div>
                    <div className="flex justify-between font-bold text-slate-800 mb-1">
                      <span>نسبة التغطية المطلوبة من الاستهلاك:</span>
                      <span className="font-mono-num text-amber-800">{input.coverageTargetPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={100}
                      step={5}
                      value={input.coverageTargetPct}
                      onChange={(e) =>
                        updateInput({ coverageTargetPct: Number(e.target.value) })
                      }
                      className="w-full accent-amber-600 cursor-pointer"
                    />
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed bg-amber-50/70 border border-amber-200 rounded-lg p-2">
                    <strong className="text-slate-900">
                      سعر التصدير التقديري ({Math.round(result.sectorConfig.exportTariffJod * 1000)} فلس/kWh):
                    </strong>{' '}
                    سعر تصدير الفائض هو تقدير بناءً على متوسط تعرفة صافي الفوترة المعتمد من هيئة تنظيم قطاع الطاقة والمعادن (EMRC) وقد يخضع للتحديث حسب أحدث التعليمات أو نوع عقد الربط.
                  </p>
                </div>
              )}

              {input.architecture === 'hybrid' && (
                <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-3.5 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between font-bold text-slate-900">
                    <span>سعة بطاريات الليثيوم (LiFePO4):</span>
                    <span className="font-mono-num text-amber-800">DoD 90% · كفاءة 95%</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {HYBRID_BATTERY_OPTIONS_KWH.map((kwh) => {
                      const active = input.hybridBatteryKwh === kwh;
                      return (
                        <button
                          key={kwh}
                          type="button"
                          onClick={() => updateInput({ hybridBatteryKwh: kwh })}
                          className={`py-2 rounded-lg border font-mono-num font-bold cursor-pointer ${
                            active
                              ? 'bg-slate-900 text-amber-300 border-slate-900'
                              : 'bg-white text-slate-800 border-slate-200 hover:border-amber-400'
                          }`}
                        >
                          {kwh} kWh
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex justify-between text-[11px] text-slate-700 pt-1">
                    <span>
                      صافي مستفاد: <strong className="font-mono-num">{result.batteryUsableKwh} kWh</strong>
                    </span>
                    <span>
                      تشغيل احتياطي: <strong className="font-mono-num">~{result.backupAutonomyHours} ساعة</strong>
                    </span>
                  </div>
                </div>
              )}

              {input.architecture === 'off_grid' && (
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5 space-y-2.5 text-xs">
                  <div className="font-bold text-slate-900">
                    أيام الاستقلالية المطلوبة للمواقع خارج الشبكة (Autonomy):
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {([1.5, 2.0] as const).map((days) => (
                      <button
                        key={days}
                        type="button"
                        onClick={() => updateInput({ offGridAutonomyDays: days })}
                        className={`py-2 rounded-lg border font-mono-num font-bold cursor-pointer ${
                          input.offGridAutonomyDays === days
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-800 border-slate-200'
                        }`}
                      >
                        {days} يوم استقلالية
                      </button>
                    ))}
                  </div>
                  <div className="text-[11px] text-emerald-950 font-semibold">
                    بنك البطاريات المحسوب تلقائياً: <strong className="font-mono-num">{result.batteryKwh} kWh</strong> (مع عاكس Off-Grid ولوحة حماية)
                  </div>
                </div>
              )}
            </div>

            {/* 5. Orientation, Shading, Mounting & Wattage */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5 text-xs">
                <div>
                  <label className="block font-extrabold text-slate-900 mb-1.5">
                    توجيه السطح (حقل إلزامي)
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'south', label: 'جنوب (0%)' },
                        { id: 'east_west', label: 'شرق/غرب (-5%)' },
                        { id: 'flat', label: 'مسطح (-4%)' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          updateInput({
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
                        className={`py-1.5 px-1.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                          (input.roofOrientationMode ?? 'south') === opt.id
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2 pt-2 border-t border-slate-200">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">
                      هل يوجد ظلال جزئية على السطح؟
                    </span>
                    <div className="grid grid-cols-2 gap-1 bg-white border border-slate-200 p-0.5 rounded-lg">
                      <button
                        type="button"
                        onClick={() => updateInput({ hasPartialShading: false, shadingLossPct: 0 })}
                        className={`px-2.5 py-1 text-[11px] font-bold rounded-md cursor-pointer ${
                          !input.hasPartialShading
                            ? 'bg-emerald-700 text-white'
                            : 'text-slate-600'
                        }`}
                      >
                        لا ({result.engineeringAssumptions.cleanNominalPrPct}%)
                      </button>
                      <button
                        type="button"
                        onClick={() => updateInput({ hasPartialShading: true, shadingLossPct: 6.2 })}
                        className={`px-2.5 py-1 text-[11px] font-bold rounded-md cursor-pointer ${
                          input.hasPartialShading
                            ? 'bg-amber-600 text-white'
                            : 'text-slate-600'
                        }`}
                      >
                        نعم (خصم الظلال)
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShow3dSimulator((prev) => !prev)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-extrabold transition-colors cursor-pointer ${
                          show3dSimulator
                            ? 'bg-slate-900 text-amber-300 border-slate-900'
                            : 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
                        }`}
                      >
                        <Box className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {show3dSimulator ? 'إخفاء محاكي الظلال 3D' : 'محاكي الظلال 3D وقبة الشمس'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowGridMapper((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-amber-800 hover:text-slate-900 underline underline-offset-2 cursor-pointer"
                      >
                        <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {showGridMapper
                            ? 'إخفاء الراسم الشبكي'
                            : 'راسم الشبكة السريع'}
                        </span>
                      </button>
                    </div>
                    {result.shadingLossPct > 0 && (
                      <span className="font-mono-num text-[11px] font-bold text-amber-800">
                        فاقد مرجّح: {result.shadingLossPct}%
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-900 mb-1.5">
                  {t('5. طبيعة السطح والهيكل', '5. Roof & Mounting Structure')}
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'concrete_rooftop', label: 'سطح خرساني' },
                      { id: 'industrial_hangar', label: 'هنجر صناعي' },
                      { id: 'elevated_canopy', label: 'هيكل مظلة' },
                    ] as Array<{ id: StandaloneMountingType; label: string }>
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => updateInput({ mountingType: m.id })}
                      className={`py-2 px-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                        input.mountingType === m.id
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-900 mb-1.5">
                  قدرة اللوح الشمسي (N-Type TOPCon)
                </label>
                <div className="grid grid-cols-4 gap-1.5">
                  {STANDALONE_PANEL_WATTAGES.map((w: StandalonePanelWattage) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => updateInput({ panelWattage: w })}
                      className={`py-2 rounded-xl border text-xs font-mono-num font-bold cursor-pointer ${
                        input.panelWattage === w
                          ? 'bg-amber-400 text-slate-950 border-amber-500'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {w}W
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right Results Column (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            {/* KPI Summary Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <div className="text-xs text-slate-500">
                    {result.sectorConfig.labelAr} · {result.governorate.nameAr} ({result.governorate.utilityId})
                  </div>
                  <h2 className="font-display text-lg font-extrabold text-slate-900">
                    {result.architecture === 'on_grid'
                      ? 'نظام متصل بالشبكة (On-Grid · صافي الفوترة)'
                      : result.architecture === 'hybrid'
                        ? `نظام هجين (Hybrid · بطاريات ${result.batteryKwh} kWh)`
                        : `نظام خارج الشبكة (Off-Grid · ${input.offGridAutonomyDays} يوم استقلالية)`}
                  </h2>
                </div>
                <span className="font-mono-num text-xs font-bold text-slate-700 bg-slate-100 px-3 py-1 rounded-lg">
                  التسعير الأساسي: {result.baseRateMinPerKwp}–{result.baseRateMaxPerKwp} د.أ/kWp
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-4 border-b border-slate-100">
                <div>
                  <div className="text-xs text-slate-500">حجم النظام المطلوب</div>
                  <div className="font-mono-num text-2xl sm:text-3xl font-extrabold text-slate-900 mt-0.5">
                    {formatNum(result.systemSizeKwp, 1)} <span className="text-xs text-slate-500">kWp</span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">التكلفة الاستثمارية</div>
                  <div className="font-mono-num text-lg sm:text-xl font-extrabold text-slate-900 mt-1">
                    {formatNum(result.estimatedCostMinJod)}–{formatNum(result.estimatedCostMaxJod)}
                  </div>
                  <div className="text-[11px] text-slate-500">دينار أردني</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">فترة الاسترداد (البسيطة)</div>
                  <div className="font-mono-num text-2xl sm:text-3xl font-extrabold text-amber-600 mt-0.5">
                    {result.paybackYears !== null ? (
                      <>
                        {formatNum(result.paybackYears, 1)}{' '}
                        <span className="text-xs text-slate-600">سنة</span>
                      </>
                    ) : (
                      <span className="text-lg">&gt; 25 سنة</span>
                    )}
                  </div>
                  {result.discountedPaybackYears !== null && (
                    <div className="text-[11px] font-mono-num text-slate-500">
                      مخصومة: {formatNum(result.discountedPaybackYears, 1)} سنة
                    </div>
                  )}
                </div>
                <div>
                  <div className="text-xs text-slate-500">التوفير السنوي · IRR</div>
                  <div className="font-mono-num text-2xl sm:text-3xl font-extrabold text-emerald-700 mt-0.5">
                    {formatNum(result.annualSavingsJod)} <span className="text-xs text-emerald-700">د.أ</span>
                  </div>
                  <div className="text-[11px] font-mono-num text-slate-500">
                    IRR {result.irrPercent !== null ? `${formatNum(result.irrPercent, 1)}%` : '—'} · LCOE {result.lcoeFilsPerKwh} فلس
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div className="flex items-start gap-2">
                  <Sun className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-mono-num font-bold text-slate-900">
                      {result.panelCount} لوح ({input.panelWattage}W)
                    </div>
                    <div className="text-slate-500">مساحة {result.requiredAreaM2} م²</div>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Zap className="w-4 h-4 text-slate-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-mono-num font-bold text-slate-900">
                      {formatNum(result.annualGenerationKwh)} kWh/سنة
                    </div>
                    <div className="text-slate-500">عاكس {result.inverterKw} kW</div>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <BatteryCharging className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-mono-num font-bold text-slate-900">
                      {result.selfSufficiencyPct}% اكتفاء
                    </div>
                    <div className="text-slate-500">
                      فاتورة متبقية {result.postSolarMonthlyBillJod} د.أ
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Leaf className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-mono-num font-bold text-slate-900">
                      {result.co2SavedTonsPerYear} طن CO₂
                    </div>
                    <div className="text-slate-500">توفير سنوي بيئي</div>
                  </div>
                </div>
              </div>

              {/* Dynamic Household Consumption Pattern Split & Engineering Recommendation */}
              {result.architecture !== 'off_grid' && (
                <div
                  className={`rounded-xl border p-4 space-y-2.5 ${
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
                    <div className="flex items-center gap-2 text-xs font-extrabold">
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
                        نهاري مباشر: <strong>{formatNum(result.monthlyDaytimeDirectKwh)} kWh/شهر</strong>
                      </span>
                      <span>
                        ليلي / شبكة: <strong>{formatNum(result.monthlyNighttimeOrGridKwh)} kWh/شهر</strong>
                      </span>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed font-medium">
                    {result.dynamicEngineeringRecommendation.bodyAr}
                  </p>

                  {result.dynamicEngineeringRecommendation.suggestHybridSwitch && (
                    <div>
                      <button
                        type="button"
                        onClick={() => updateInput({ architecture: 'hybrid' })}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-lg transition-colors cursor-pointer"
                      >
                        <BatteryCharging className="w-4 h-4" aria-hidden="true" />
                        <span>تجربة إضافة بطارية صغيرة (نظام Hybrid)</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 space-y-3 text-[11px] text-slate-600">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    معامل الأداء الصافي <strong className="text-slate-900">Pure PR</strong>:{' '}
                    <strong className="font-mono-num text-emerald-700">
                      {result.pureSystemPrPct}% ({formatNum(result.pureSystemPr, 3)})
                    </strong>{' '}
                    <span className="text-slate-500">
                      (توجيه {result.orientationEfficiencyPct}% · ظلال {result.shadingLossPct}%)
                    </span>
                  </span>
                  <span>
                    مصدر بيانات الإشعاع:{' '}
                    <strong className="font-mono-num text-slate-800">
                      PVGIS 5.3 / Global Solar Atlas ({formatNum(result.specificYieldPoaKwhPerKwp)} kWh/kWp/yr)
                    </strong>
                  </span>
                </div>

                {/* Annual Energy Equation + Variable Breakdown + Parameters */}
                <div className="bg-slate-900 text-white rounded-xl p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-700/80" dir="ltr">
                    <span className="font-mono-num font-extrabold text-amber-400">
                      Energy = kWp × SpecificYield_POA × Pure_PR
                    </span>
                    <span className="font-mono-num text-slate-200">
                      {result.systemSizeKwp} × {formatNum(result.specificYieldPoaKwhPerKwp)} × {formatNum(result.pureSystemPr, 3)} ={' '}
                      <strong className="text-emerald-400">{formatNum(result.annualGenerationKwh)} kWh/yr</strong>
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-300">
                    <div>
                      <strong className="font-mono-num text-amber-300">kWp:</strong> القدرة المركبة ({result.systemSizeKwp})
                    </div>
                    <div>
                      <strong className="font-mono-num text-amber-300">NPV (6%):</strong> {formatNum(result.npv25YearsJod)} د.أ
                    </div>
                    <div>
                      <strong className="font-mono-num text-amber-300">LCOE:</strong> {result.lcoeFilsPerKwh} فلس/kWh
                    </div>
                    <div>
                      <strong className="font-mono-num text-amber-300">Pure PR:</strong> {result.pureSystemPrPct}%
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                  <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-2.5">
                    <span className="text-emerald-900 font-semibold block">معامل الأداء الصافي (PR)</span>
                    <strong className="font-mono-num text-emerald-700">
                      {result.pureSystemPrPct}% ({formatNum(result.pureSystemPr, 3)})
                    </strong>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                    <span className="text-slate-500 block">الإنتاج النوعي POA</span>
                    <strong className="font-mono-num text-slate-900">{formatNum(result.specificYieldPoaKwhPerKwp)} kWh/kWp</strong>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                    <span className="text-slate-500 block">معدل التدهور السنوي</span>
                    <strong className="font-mono-num text-slate-900">{result.annualDegradationPct}% سنوياً</strong>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                    <span className="text-slate-500 block">سعر الكهرباء والتصدير</span>
                    <strong className="font-mono-num text-slate-900 block">
                      {Math.round(result.effectiveTariffRateJod * 1000)} فلس/kWh
                    </strong>
                    {input.architecture !== 'off_grid' && (
                      <span className="font-mono-num text-[11px] font-bold text-amber-800 block mt-0.5">
                        تصدير: {Math.round(result.sectorConfig.exportTariffJod * 1000)} فلس/kWh (تقديري)
                      </span>
                    )}
                  </div>
                </div>

                {/* Dynamic Jordan Market Price Index (with Opt-In Breakdown & Live Refresh) */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-2.5">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <strong className="text-slate-900">{result.marketPriceIndex.labelAr}</strong>
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <span className="font-mono-num text-[11px] text-amber-800 font-bold">
                          {result.marketPriceIndex.indexCode}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">·</span>
                        <span className="text-[11px] text-slate-500">
                          آخر تحديث: {formatJordanPriceDateAr(livePrices.last_updated)}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {result.marketPriceIndex.sourceNoteAr}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setShowPriceBreakdown((v) => !v)}
                        aria-expanded={showPriceBreakdown}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-slate-800 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>{showPriceBreakdown ? 'إخفاء التفصيل' : 'تفصيل التكلفة والماركات'}</span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform ${showPriceBreakdown ? 'rotate-180' : ''}`}
                          aria-hidden="true"
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => void refreshPrices()}
                        disabled={isRefreshingPrices}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60"
                      >
                        <RefreshCw
                          className={`w-3 h-3 ${isRefreshingPrices ? 'animate-spin' : ''}`}
                          aria-hidden="true"
                        />
                        <span>تحديث الأسعار</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono-num tabular-nums text-[11px] font-bold text-slate-800 pt-1 border-t border-slate-200/70">
                    <span>ألواح: {result.marketPriceIndex.pvBenchmarkJodPerWp} د.أ/Wp</span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span>عاكس: {result.marketPriceIndex.inverterBenchmarkJodPerKw} د.أ/kW</span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span>بطاريات LiFePO4: {result.marketPriceIndex.batteryBenchmarkJodPerKwh} د.أ/kWh</span>
                  </div>

                  <div className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
                    {priceFetchError
                      ? 'يتم تعديل الأسعار أسبوعياً تبعاً لتغير التكلفة والبيع في السوق المحلي.'
                      : 'يتم تعديل الأسعار أسبوعياً تبعاً لتغير التكلفة والبيع في السوق المحلي.'}
                  </div>

                  {showPriceBreakdown && (
                    <div className="pt-2.5 border-t border-slate-200 space-y-3">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono-num tabular-nums text-[11px]">
                        <div className="bg-white border border-slate-200 rounded-lg p-2">
                          <span className="text-slate-500 block">الألواح الشمسية</span>
                          <strong className="text-slate-900">{formatNum(dynamicCostEstimate.breakdown.panels)} د.أ</strong>
                        </div>
                        <div className="bg-white border border-slate-200 rounded-lg p-2">
                          <span className="text-slate-500 block">العاكس (Inverter)</span>
                          <strong className="text-slate-900">{formatNum(dynamicCostEstimate.breakdown.inverter)} د.أ</strong>
                        </div>
                        <div className="bg-white border border-slate-200 rounded-lg p-2">
                          <span className="text-slate-500 block">الهيكل والكوابل والتركيب</span>
                          <strong className="text-slate-900">
                            {formatNum(
                              dynamicCostEstimate.breakdown.structure +
                                dynamicCostEstimate.breakdown.cables +
                                dynamicCostEstimate.breakdown.installation
                            )}{' '}
                            د.أ
                          </strong>
                        </div>
                        <div className="bg-white border border-slate-200 rounded-lg p-2">
                          <span className="text-slate-500 block">
                            {dynamicCostEstimate.breakdown.battery > 0
                              ? 'البطاريات'
                              : dynamicCostEstimate.breakdown.meterUpgrade > 0
                                ? 'ترقية العداد 3 فاز'
                                : 'التكلفة المرجعية / Wp'}
                          </span>
                          <strong className="text-emerald-800">
                            {dynamicCostEstimate.breakdown.battery > 0
                              ? `${formatNum(dynamicCostEstimate.breakdown.battery)} د.أ`
                              : dynamicCostEstimate.breakdown.meterUpgrade > 0
                                ? `${formatNum(dynamicCostEstimate.breakdown.meterUpgrade)} د.أ`
                                : `${dynamicCostEstimate.costPerWp} د.أ/Wp`}
                          </strong>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
                        <div className="bg-white border border-slate-200 rounded-lg p-2.5 space-y-1">
                          <div className="font-extrabold text-slate-900">أسعار العاكسات المرجعية (د.أ/kW)</div>
                          <div className="space-y-0.5 text-slate-600 font-mono-num tabular-nums">
                            {Object.values(livePrices.inverter_brands).slice(0, 4).map((inv) => (
                              <div key={inv.brand} className="flex justify-between gap-2">
                                <span>{inv.brand} (ضمان {inv.warranty_years}س)</span>
                                <strong className="text-slate-900">{inv.price_per_kw} د.أ/kW</strong>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="bg-white border border-slate-200 rounded-lg p-2.5 space-y-1">
                          <div className="font-extrabold text-slate-900">أسعار بطاريات LiFePO4 المرجعية</div>
                          <div className="space-y-0.5 text-slate-600 font-mono-num tabular-nums">
                            {Object.values(livePrices.battery_brands).slice(0, 4).map((bat) => (
                              <div key={bat.brand} className="flex justify-between gap-2">
                                <span>{bat.brand} ({bat.voltage})</span>
                                <strong className="text-slate-900">{bat.price_per_kwh} د.أ/kWh</strong>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-right border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <th className="py-2 px-3 font-bold">المقارنة المباشرة</th>
                        <th className="py-2 px-3 font-bold text-rose-700">بدون شمسي</th>
                        <th className="py-2 px-3 font-bold text-emerald-800">مع شمسي (قيمة بعد التركيب)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <tr>
                        <td className="py-2 px-3 font-medium text-slate-700">فاتورة سنوية</td>
                        <td className="py-2 px-3 font-mono-num font-bold text-rose-700">
                          {formatNum(result.monthlyBillJod * 12)} د.أ/سنة
                        </td>
                        <td className="py-2 px-3 font-mono-num font-extrabold text-emerald-700">
                          {formatNum(result.postSolarMonthlyBillJod * 12)} د.أ/سنة (توفير +{formatNum(result.annualSavingsJod)} د.أ)
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Transparent Engineering Guardrail */}
                <div className="bg-amber-50/75 border border-amber-300 rounded-xl p-3.5 text-xs text-slate-800 leading-relaxed flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <strong className="text-slate-950">افتراضات الحساب وإخلاء المسؤولية:</strong>{' '}
                    النتائج تقديرات أولية مبنية على بيانات PVGIS 5.3، فقد الحرارة والغبار، تدهور 0.5%/سنة، وصافي الفوترة من EMRC (تصدير {Math.round(result.sectorConfig.exportTariffJod * 1000)} فلس/kWh)؛ ولا تغني عن الكشف الميداني لتحديد التصميم النهائي.
                  </div>
                  <span className="font-mono-num font-bold text-amber-900">
                    إشراف: م. مؤمنة العليمات
                  </span>
                </div>

                {/* Prominent Technical Warning + Interactive Power Factor Correction (PFC) Sub-Calculator */}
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

                {/* Full 4 Engineering & Financial Equations (أ - د) */}
                <EngineeringEquationsBreakdown
                  compact
                  monthlyKwh={result.monthlyKwh}
                  coverageTargetPct={input.coverageTargetPct}
                  systemSizeKwp={result.systemSizeKwp}
                  panelCount={result.panelCount}
                  panelWattage={input.panelWattage}
                  psh={result.governorate.psh}
                  performanceRatio={result.performanceRatio}
                  totalCostJod={result.estimatedCostAvgJod}
                  annualGenerationKwh={result.annualGenerationKwh}
                  annualSavingsJod={result.annualSavingsJod}
                  annualOmCostJod={Math.round(result.systemSizeKwp * 12)}
                  paybackYears={result.paybackYears}
                  roi25YearsPercentage={result.roi25YearsPct}
                  effectiveTariffJodPerKwh={result.effectiveTariffRateJod}
                  pvBenchmarkJodPerWp={result.marketPriceIndex.pvBenchmarkJodPerWp}
                  inverterBenchmarkJodPerKw={result.marketPriceIndex.inverterBenchmarkJodPerKw}
                  inverterCapacityKw={result.inverterKw}
                  batteryCostJod={result.batteryKwh * result.marketPriceIndex.batteryBenchmarkJodPerKwh}
                  gridFeesJod={input.architecture !== 'off_grid' && result.systemSizeKwp > 5.0 ? 320 : 0}
                  isOffGrid={input.architecture === 'off_grid'}
                  isElevatedMounting={input.mountingType === 'elevated_canopy'}
                />

                {/* Interactive Engineering Design Assumptions (Tilt, Azimuth, Temp Coeff & System Losses) */}
                <EngineeringDesignAssumptions
                  compact
                  governorateNameAr={result.governorate.nameAr}
                  assumptions={result.engineeringAssumptions}
                  onChangeAssumptions={(patch) => updateInput(patch)}
                />

                <JordanGovernoratesClimateCharts
                  selectedGovernorateId={result.governorate.id}
                  activeTempCoeffPctPerC={result.engineeringAssumptions.panelTempCoeffPmaxPctPerC}
                  onSelectGovernorate={(govId) => updateInput({ governorateId: govId })}
                />

                <PvgisGovernorateIrradianceTable
                  selectedGovernorateId={result.governorate.id}
                  onSelectGovernorate={(govId) => updateInput({ governorateId: govId })}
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
                  exportTariffJodPerKwh={result.sectorConfig.exportTariffJod}
                />

                <EquipmentSpecsAndProtection
                  compact
                  systemSizeKwp={result.systemSizeKwp}
                  panelCount={result.panelCount}
                  panelWattage={input.panelWattage}
                  inverterCapacityKw={result.inverterKw}
                  tiltDeg={result.engineeringAssumptions.activeTiltDeg}
                  isCoastalAqaba={result.governorate.isCoastalAqaba}
                  architecture={input.architecture}
                  shadingLossPct={result.shadingLossPct}
                />

                <SensitivityAnalysisMatrix
                  compact
                  systemSizeKwp={result.systemSizeKwp}
                  totalCostJod={result.estimatedCostAvgJod}
                  annualGenerationKwh={result.annualGenerationKwh}
                  annualSavingsJod={result.annualSavingsJod}
                  annualOmCostJod={Math.round(result.systemSizeKwp * 12)}
                  paybackYears={result.paybackYears}
                  dustLossPct={result.engineeringAssumptions.dustLossPct}
                  performanceRatio={result.performanceRatio}
                />

                <UtilityConstraintsComparison
                  compact
                  selectedUtilityId={result.governorate.utilityId}
                  systemSizeKwp={result.systemSizeKwp}
                />

                <SiteEnvironmentalChecklist
                  compact
                  requiredAreaM2={result.requiredAreaM2}
                  panelCount={result.panelCount}
                  shadingLossPct={result.shadingLossPct}
                />

                <div className="flex justify-end">
                  <Link
                    to="/methodology"
                    className="text-xs font-extrabold text-amber-700 hover:text-slate-900 underline underline-offset-4"
                  >
                    كيف نحسب النتائج؟ عرض جميع المعادلات الهندسية
                  </Link>
                </div>
              </div>
            </div>

            {/* Advanced 3D Sun-Path & Shading Simulator */}
            {show3dSimulator && (
              <Suspense
                fallback={
                  <div className="bg-slate-950 text-white rounded-2xl p-8 flex items-center justify-center gap-3 border border-slate-800">
                    <Loader2 className="w-5 h-5 animate-spin text-amber-400" aria-hidden="true" />
                    <span className="text-sm font-bold">
                      جاري تشغيل محاكي الظلال ثلاثي الأبعاد وقبة الشمس...
                    </span>
                  </div>
                }
              >
                <RoofShadingSimulator
                  compactHeader
                  input={{
                    mountingType:
                      input.mountingType === 'elevated_canopy' ? 'elevated' : 'rooftop',
                    azimuthDeg: input.azimuthDeg,
                    tiltDeg: input.tiltDeg,
                    shadingLossPct: input.shadingLossPct,
                    hasPartialShading: input.hasPartialShading,
                    availableRoofAreaM2: gridRoofSize.widthM * gridRoofSize.depthM,
                    shadingSimConfig: input.shadingSimConfig,
                  }}
                  result={{
                    governorate: {
                      nameAr: result.governorate.nameAr,
                      lat: result.governorate.lat,
                      optimalTiltDeg: result.governorate.optimalTiltDeg,
                    },
                    requiredAreaM2: result.requiredAreaM2,
                    panelCount: result.panelCount,
                    panelWattage: input.panelWattage,
                    systemSizeKwp: result.systemSizeKwp,
                    annualGenerationKwh: result.annualGenerationKwh,
                    performanceRatio: result.performanceRatio,
                    effectiveTariffJod: result.effectiveTariffRateJod,
                    thermalPrBreakdown: {
                      baseSystemPrPct: result.engineeringAssumptions.cleanNominalPrPct,
                    },
                  }}
                  onChangeInput={(patch) => {
                    const next: Partial<StandaloneCalculatorInput> = {};
                    if (patch.mountingType !== undefined) {
                      next.mountingType =
                        patch.mountingType === 'elevated'
                          ? 'elevated_canopy'
                          : 'concrete_rooftop';
                    }
                    if (patch.azimuthDeg !== undefined) next.azimuthDeg = patch.azimuthDeg;
                    if (patch.tiltDeg !== undefined) next.tiltDeg = patch.tiltDeg;
                    if (patch.shadingLossPct !== undefined)
                      next.shadingLossPct = patch.shadingLossPct;
                    if (patch.hasPartialShading !== undefined)
                      next.hasPartialShading = patch.hasPartialShading;
                    if (patch.shadingSimConfig !== undefined)
                      next.shadingSimConfig = patch.shadingSimConfig;
                    updateInput(next);
                  }}
                />
              </Suspense>
            )}

            {/* Interactive ShadingMapper (Available Roof Grid & Weighted Shading Loss) */}
            {showGridMapper && (
              <ShadingMapper
                governorateNameAr={result.governorate.nameAr}
                latitudeDeg={result.governorate.lat}
                mountingType={input.mountingType === 'elevated_canopy' ? 'elevated' : 'rooftop'}
                requiredAreaM2={result.requiredAreaM2}
                availableRoofAreaM2={gridRoofSize.widthM * gridRoofSize.depthM}
                panelCount={result.panelCount}
                panelWattage={input.panelWattage}
                roofWidthM={gridRoofSize.widthM}
                roofDepthM={gridRoofSize.depthM}
                gridBlocks={input.gridBlocks ?? []}
                activeShadingLossPct={result.shadingLossPct}
                onChangeGridBlocks={(blocks, weightedLossPct) =>
                  updateInput({
                    gridBlocks: blocks,
                    shadingLossPct: weightedLossPct,
                    hasPartialShading: weightedLossPct > 0,
                  })
                }
                onResizeRoof={(widthM, depthM) => {
                  setGridRoofSize({ widthM, depthM });
                  updateInput({
                    gridBlocks: (input.gridBlocks ?? []).filter(
                      (b) => b.gx < widthM && b.gy < depthM
                    ),
                  });
                }}
                onApplyShadingLoss={(lossPct) =>
                  updateInput({
                    shadingLossPct: lossPct,
                    hasPartialShading: lossPct > 0,
                  })
                }
                compact
              />
            )}

            {/* Inverter String Lengths & Cold-Weather Voc_max Analysis Panel */}
            <InverterStringAnalysisPanel
              panelCount={result.panelCount}
              panelWattage={input.panelWattage}
              systemSizeKwp={result.systemSizeKwp}
              inverterCapacityKw={result.inverterKw}
              isThreePhaseSystem={result.inverterKw > 5.0}
              governorateId={result.governorate.id}
              governorateNameAr={result.governorate.nameAr}
              cellSummerMaxTempC={65}
              systemArchitecture={input.architecture}
              annualYieldKwhBaseline={result.annualGenerationKwh}
            />

            {/* Dynamic Jordanian Engineering Specs & Field Guidelines Card */}
            <StandaloneEngineeringCard result={result} />

            {/* 25-Year Financial Break-Even Chart */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display font-extrabold text-base text-slate-900">
                    مقارنة التكلفة التراكمية لـ 25 عاماً (مع النظام مقابل دون طاقة شمسية)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {result.breakEvenYear !== null ? (
                      <>
                        نقطة التعادل (Break-even) تتحقق في{' '}
                        <strong className="text-emerald-700 font-mono-num">السنة {result.breakEvenYear}</strong> بصافي ربح{' '}
                        {formatNum(result.netProfit25YearsJod)} د.أ (عائد {result.roi25YearsPct}%).
                      </>
                    ) : (
                      `تتجاوز نقطة التعادل 25 عاماً للوضع المختار (صافي 25 سنة: ${formatNum(result.netProfit25YearsJod)} د.أ).`
                    )}
                  </p>
                </div>
              </div>

              <div className="h-64 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={result.cashFlow25Years}
                    margin={{ top: 10, right: 16, left: 6, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`}
                    />
                    <Tooltip
                      formatter={(value, name) => [
                        `${formatNum(Number(value ?? 0))} د.أ`,
                        name === 'cumulativeWithoutSolarJod'
                          ? 'دون طاقة شمسية'
                          : 'مع المنظومة الشمسية',
                      ]}
                      labelFormatter={(yr) => `السنة ${yr}`}
                    />
                    {result.breakEvenYear !== null && (
                      <ReferenceLine
                        x={result.breakEvenYear}
                        stroke="#d97706"
                        strokeDasharray="4 4"
                        label={{
                          value: `Break-even: Y${result.breakEvenYear}`,
                          position: 'top',
                          fill: '#92400e',
                          fontSize: 11,
                        }}
                      />
                    )}
                    <Area
                      type="monotone"
                      dataKey="cumulativeWithoutSolarJod"
                      stroke="#dc2626"
                      fill="#fee2e2"
                      fillOpacity={0.55}
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="cumulativeWithSolarJod"
                      stroke="#059669"
                      fill="#d1fae5"
                      fillOpacity={0.65}
                      strokeWidth={2.5}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Load Profile Study Engineering Disclaimer */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex items-start gap-3 text-xs sm:text-sm text-slate-700 leading-relaxed">
          <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <p>{LOAD_PROFILE_STUDY_DISCLAIMER_AR}</p>
        </div>

        {/* Standalone Printable / PDF Engineering Report Section */}
        {showReportPreview && (
          <div className="bg-white border border-slate-300 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <BrandLogo variant="seal" sizeClass="w-10 h-10" alt="شعار شمسنا الأردن" />
                <div>
                  <h3 className="font-display font-extrabold text-lg text-slate-900">
                    التقرير الهندسي والمالي المستقل (جاهز للتصدير PDF)
                  </h3>
                  <p className="text-xs text-slate-500">
                    {result.breakEvenYear !== null
                      ? `يتضمن ملخص الحسابات، نقطة التعادل (السنة ${result.breakEvenYear})، وبطاقة المواصفات الهندسية الديناميكية.`
                      : 'يتضمن ملخص الحسابات، التدفقات النقدية لـ 25 سنة، وبطاقة المواصفات الهندسية الديناميكية.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleExportPdf}
                disabled={isExportingPdf}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-xl cursor-pointer disabled:opacity-60"
              >
                {isExportingPdf ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جاري التصدير...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 text-amber-400" />
                    <span>تحميل التقرير الهندسي والمالي المفصل (PDF) - مجاني بالكامل</span>
                  </>
                )}
              </button>
            </div>

            {exportError && (
              <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">
                {exportError}
              </div>
            )}

            <div
              ref={reportContainerRef}
              dir="rtl"
              className="bg-white p-5 sm:p-8 border border-slate-200 rounded-xl space-y-5"
            >
              <div className="flex items-center justify-between gap-4 border-b-2 border-slate-900 pb-4">
                <div className="flex items-center gap-3.5">
                  <BrandLogo
                    variant="seal"
                    sizeClass="w-16 h-16"
                    alt="الشعار الرسمي لمنصة شمسنا الأردن"
                  />
                  <div>
                    <div className="text-xs font-bold text-amber-700">شمسنا الأردن — القسم الحسابي المستقل</div>
                    <h4 className="font-display text-xl font-extrabold text-slate-900">
                      تقرير الجدوى والمواصفات الهندسية للطاقة الشمسية
                    </h4>
                  </div>
                </div>
                <div className="text-left text-xs font-mono-num text-slate-600 shrink-0">
                  <div>{result.governorate.nameAr} ({result.governorate.utilityId})</div>
                  <div>{result.sectorConfig.labelAr}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <div className="text-slate-500">القدرة والتشغيل</div>
                  <div className="font-mono-num font-extrabold text-slate-900 text-sm mt-0.5">
                    {result.systemSizeKwp} kWp ({result.panelCount} لوح)
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <div className="text-slate-500">التكلفة المتوقعة</div>
                  <div className="font-mono-num font-extrabold text-slate-900 text-sm mt-0.5">
                    {formatNum(result.estimatedCostAvgJod)} د.أ
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <div className="text-slate-500">استرداد رأس المال</div>
                  <div className="font-mono-num font-extrabold text-amber-700 text-sm mt-0.5">
                    {result.breakEvenYear !== null ? `السنة ${result.breakEvenYear} (Break-even)` : '> 25 سنة'}
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                  <div className="text-slate-500">صافي ربح 25 سنة</div>
                  <div className="font-mono-num font-extrabold text-emerald-700 text-sm mt-0.5">
                    {formatNum(result.netProfit25YearsJod)} د.أ
                  </div>
                </div>
              </div>

              <StandaloneEngineeringCard result={result} compactForPrint />

              <ShadingAnalysisReportSection
                mode="compact_inline"
                governorateNameAr={result.governorate.nameAr}
                systemSizeKwp={result.systemSizeKwp}
                annualGenerationKwh={result.annualGenerationKwh}
                effectiveTariffJod={result.effectiveTariffRateJod}
                config={shadingReportData.config}
                snapshot={shadingReportData.snapshot}
                season={shadingReportData.season}
                solarHour={shadingReportData.solarHour}
              />

              {/* BOM & Hardware Specs Table (A4 Print Ready) */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-slate-900 text-white px-4 py-2.5 text-xs font-extrabold flex items-center justify-between">
                  <span>جدول المواصفات الفنية للقطع والتركيب (BOM & Hardware Specs)</span>
                  <span className="font-mono-num text-amber-300">
                    {result.engineeringSpecs.fastenerGrade} · XLPO {result.systemSizeKwp <= 6 ? '4/6' : '6'}mm²
                  </span>
                </div>
                <table className="w-full text-xs text-right">
                  <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-3 font-bold">البند</th>
                      <th className="py-2 px-3 font-bold">المواصفة الهندسية المعتمدة</th>
                      <th className="py-2 px-3 font-bold">الكمية / القيمة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="py-2.5 px-3 font-bold text-slate-900">الألواح الشمسية</td>
                      <td className="py-2.5 px-3 text-slate-700">
                        N-Type TOPCon ثنائية الوجه (IEC 61215/61730 — Jinko / LONGi / Trina / Canadian Solar / Philadelphia Solar)
                      </td>
                      <td className="py-2.5 px-3 font-mono-num font-bold whitespace-nowrap">
                        {result.panelCount} × {input.panelWattage}W
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-bold text-slate-900">العاكس (Inverter)</td>
                      <td className="py-2.5 px-3 text-slate-700">
                        {result.architecture === 'on_grid'
                          ? `علامة عالمية معتمدة (مدرج في NEPCO Approved Inverters List · Anti-Islanding${result.systemSizeKwp >= 30 ? ' · تحكم Reactive Power' : ''}) — Huawei SUN2000 / SMA / Sungrow (${result.systemSizeKwp > 5 ? '3 فاز' : '1 فاز'})`
                          : `علامة عالمية معتمدة (Hybrid/Off-Grid · Anti-Islanding) — Deye / SolaX (${result.systemSizeKwp > 5 ? '3 فاز' : '1 فاز'})`}
                      </td>
                      <td className="py-2.5 px-3 font-mono-num font-bold whitespace-nowrap">
                        {result.inverterKw} kW
                      </td>
                    </tr>
                    {result.architecture !== 'on_grid' && (
                      <tr className="bg-amber-50/50">
                        <td className="py-2.5 px-3 font-bold text-slate-900">بطاريات التخزين</td>
                        <td className="py-2.5 px-3 text-slate-700">
                          LiFePO4 — شهادات سلامة IEC 62619 / UL 1973 (DoD 90% · كفاءة 95%) · صافي مستفاد {result.batteryUsableKwh} kWh (~{result.backupAutonomyHours} ساعة احتياطي)
                        </td>
                        <td className="py-2.5 px-3 font-mono-num font-bold text-amber-800 whitespace-nowrap">
                          {result.batteryKwh} kWh
                        </td>
                      </tr>
                    )}
                    <tr>
                      <td className="py-2.5 px-3 font-bold text-slate-900">الهيكل المعدني وأحمال الرياح</td>
                      <td className="py-2.5 px-3 text-slate-700">
                        {input.mountingType === 'industrial_hangar' || input.sector === 'industrial'
                          ? 'سكك ألمنيوم مؤكسد (Mini Rails AL6005-T5) + عزل EPDM للهناجر (الساندويش بانل) — مصممة لأحمال رياح 120–150 كم/ساعة حسب كود الأبنية الأردني'
                          : 'حديد مجلفن على الساخن (HDG ≥ 85µm) أو ألمنيوم مؤكسد / مطلي إيبوكسي — مصمم لأحمال رياح 120–150 كم/ساعة حسب كود الأبنية الأردني'}
                      </td>
                      <td className="py-2.5 px-3 font-mono-num font-bold whitespace-nowrap">
                        {result.requiredAreaM2} م²
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-bold text-slate-900">البراغي والمرابط</td>
                      <td className="py-2.5 px-3 text-slate-700">
                        {result.governorate.isCoastalAqaba
                          ? 'ستانلس ستيل بحري SS316 المقاوم للملوحة والرطوبة (مخصص لمحافظة العقبة)'
                          : 'ستانلس ستيل SS304 مقاوم للصدأ للمحافظات الداخلية'}
                      </td>
                      <td className="py-2.5 px-3 font-mono-num font-bold whitespace-nowrap">
                        {result.engineeringSpecs.fastenerGrade}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 px-3 font-bold text-slate-900">الكابلات والحماية والتأريض (BOS)</td>
                      <td className="py-2.5 px-3 text-slate-700">
                        كابلات DC من نوع H1Z2Z2-K مقطع 6 مم² مقاومة للأشعة UV والحرارة · مانع زيادة جهد SPD Type 2 (لجانبي DC و AC) · قواطع AC ذات منحنيات فصل B/C/D حسب الحمل · قاطع تسربي RCCB · نظام تأريض
                      </td>
                      <td className="py-2.5 px-3 font-mono-num font-bold whitespace-nowrap">
                        ≤ 5–10 Ω
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Tariff & 25-Year Cash Flow Summary (Industrial / Off-Grid Ready) */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-emerald-50 border-b border-emerald-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-extrabold text-emerald-950">
                    ملخص التعرفة والتدفق النقدي لـ 25 عاماً ({result.sectorConfig.labelAr} · {result.architecture === 'off_grid' ? 'Off-Grid' : result.architecture === 'hybrid' ? 'Hybrid' : 'On-Grid'})
                  </span>
                  <span className="font-mono-num font-bold text-amber-900">
                    {result.breakEvenYear !== null
                      ? `Break-even reached in Year ${result.breakEvenYear} (نقطة التعادل في السنة ${result.breakEvenYear})`
                      : 'فترة الاسترداد > 25 سنة للوضع المختار'}
                  </span>
                </div>
                <table className="w-full text-xs text-right">
                  <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-3 font-bold">السنة</th>
                      <th className="py-2 px-3 font-bold">التكلفة التراكمية دون شمسية</th>
                      <th className="py-2 px-3 font-bold">التكلفة التراكمية مع الشمسية</th>
                      <th className="py-2 px-3 font-bold">التوفير السنوي</th>
                      <th className="py-2 px-3 font-bold">صافي المركز المالي</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono-num">
                    {result.cashFlow25Years
                      .filter(
                        (r) =>
                          [0, 1, 3, 5, 10, 15, 20, 25].includes(r.year) ||
                          (result.breakEvenYear !== null && r.year === result.breakEvenYear)
                      )
                      .map((row) => {
                        const isBreakEven =
                          result.breakEvenYear !== null && row.year === result.breakEvenYear;
                        return (
                        <tr
                          key={row.year}
                          className={isBreakEven ? 'bg-amber-50 font-bold' : ''}
                        >
                          <td className="py-2 px-3 text-slate-900">
                            {row.yearLabel}
                            {isBreakEven ? ' (نقطة التعادل)' : ''}
                          </td>
                          <td className="py-2 px-3 text-rose-700">
                            {formatNum(row.cumulativeWithoutSolarJod)} د.أ
                          </td>
                          <td className="py-2 px-3 text-emerald-800">
                            {formatNum(row.cumulativeWithSolarJod)} د.أ
                          </td>
                          <td className="py-2 px-3 text-slate-800">
                            {formatNum(row.annualSavingsJod)} د.أ
                          </td>
                          <td
                            className={`py-2 px-3 font-bold ${
                              row.netPositionJod >= 0 ? 'text-emerald-700' : 'text-slate-600'
                            }`}
                          >
                            {row.netPositionJod >= 0 ? '+' : ''}
                            {formatNum(row.netPositionJod)} د.أ
                          </td>
                        </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>

              <div className="bg-amber-50/70 border border-amber-300 rounded-xl p-3.5 text-[11px] text-amber-950 leading-relaxed space-y-2">
                <div>
                  <strong className="text-slate-900">تحذير التظليل الجزئي:</strong>{' '}
                  {SHADING_3D_WARNING_AR}
                </div>
                <div className="pt-2 border-t border-amber-200">
                  <strong className="text-slate-900 block mb-0.5">إخلاء مسؤولية هندسي:</strong>
                  {MANDATORY_ENGINEERING_DISCLAIMER_AR}
                </div>
                <div className="pt-2 border-t border-amber-200/80 text-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <BrandLogo variant="icon" sizeClass="w-7 h-7" alt="شعار منصة شمسنا الأردن" />
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                      <span>
                        <strong>الإشراف الهندسي:</strong> م. مؤمنة أحمد العليمات (بكالوريوس هندسة صناعية · ماجستير هندسة طاقة متجددة · نقابة المهندسين الأردنيين)
                      </span>
                      <span dir="ltr" className="font-mono-num font-bold">+962 77 079 5947</span>
                      <span dir="ltr" className="font-mono-num">moamenah1995@gmail.com</span>
                    </div>
                  </div>
                  <span className="text-slate-600 font-semibold">تاريخ التحديث: ديسمبر 2026</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
