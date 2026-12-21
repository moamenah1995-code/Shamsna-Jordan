import React, { useMemo, useState } from 'react';
import {
  BatteryCharging,
  Cable,
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Gauge,
  Minus,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Wrench,
  Zap,
} from 'lucide-react';
import { AccordionCard } from './AccordionCard';
import { ContractorChecklistAndFieldAlerts } from './ContractorChecklistAndFieldAlerts';
import { CableSizingCalculator } from './CableSizingCalculator';
import {
  BOS_CATEGORIES,
  BOS_COMPONENTS,
  BosCategoryId,
  BosDynamicContext,
  BosRequirementLevel,
  JORDAN_BATTERY_OFFICIAL_DATASHEETS,
  JORDAN_BOS_BUYER_TIPS_AR,
  JORDAN_BOS_MARKET_SUMMARY_ROWS,
  JORDAN_MARKET_DATASHEET_CATALOG,
  QualityTierId,
  buildBosMarketCsv,
} from '../data/jordanBosData';
import { ROOF_STRUCTURE_OPTIONS, RoofStructureType } from '../data/jordanSolarData';
import {
  CalculatorInput,
  FullSolarFeasibilityResult,
  SystemArchitecture,
  formatNumber,
} from '../utils/calculatorEngine';

interface SolarBosComponentsGuideProps {
  input: CalculatorInput;
  result: FullSolarFeasibilityResult;
  compact?: boolean;
}

type CategoryFilter = 'all' | BosCategoryId;
type DatasheetFilter = 'all' | 'mounting' | 'batteries' | 'cables_mc4' | 'protection_earthing';
type TierFilter = 'all' | QualityTierId;
type BatteryVoltageFilter = 'all' | 'LV' | 'HV';
type BatteryInverterFilter = 'all' | 'Deye' | 'Huawei' | 'Victron' | 'Solis' | 'SMA' | 'GoodWe';

interface PresetSizeOption {
  id: string;
  labelAr: string;
  kwp: number;
  panels: number;
  inverterKw: number;
  batteryKwh: number;
  isThreePhase: boolean;
}

const PRESET_SIZES: PresetSizeOption[] = [
  {
    id: '3.6kw',
    labelAr: '3.6 kWp (1 فاز)',
    kwp: 3.6,
    panels: 6,
    inverterKw: 3.6,
    batteryKwh: 5,
    isThreePhase: false,
  },
  {
    id: '6kw',
    labelAr: '6 kWp (3 فاز)',
    kwp: 6.1,
    panels: 10,
    inverterKw: 6,
    batteryKwh: 10,
    isThreePhase: true,
  },
  {
    id: '10kw',
    labelAr: '10 kWp (3 فاز)',
    kwp: 10.4,
    panels: 17,
    inverterKw: 10,
    batteryKwh: 15,
    isThreePhase: true,
  },
  {
    id: '20kw',
    labelAr: '20 kWp (كبير)',
    kwp: 20.1,
    panels: 33,
    inverterKw: 20,
    batteryKwh: 30,
    isThreePhase: true,
  },
];

function getCategoryIcon(id: BosCategoryId) {
  switch (id) {
    case 'mounting_racking':
      return Wrench;
    case 'storage_charge':
      return BatteryCharging;
    case 'cables_connectors':
      return Cable;
    case 'protection_distribution':
      return ShieldCheck;
    case 'earthing_grounding':
      return Zap;
    case 'metering_monitoring':
      return Gauge;
  }
}

function getLevelColorClass(level: BosRequirementLevel): string {
  if (level === 'mandatory') return 'text-emerald-700';
  if (level === 'conditional') return 'text-amber-700';
  return 'text-slate-400';
}

function getTierColorClass(tier: QualityTierId): string {
  if (tier === 'tier1_premium') return 'text-emerald-700 font-bold';
  if (tier === 'mid_high_value') return 'text-amber-700 font-bold';
  return 'text-slate-600 font-semibold';
}

function triggerCsvDownload(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export const SolarBosComponentsGuide: React.FC<SolarBosComponentsGuideProps> = ({
  input,
  result,
  compact = false,
}) => {
  const [archOverride, setArchOverride] = useState<SystemArchitecture | null>(null);
  const [sizePresetId, setSizePresetId] = useState<string>('calculator');
  const [roofOverride, setRoofOverride] = useState<RoofStructureType | null>(null);
  const [coastalOverride, setCoastalOverride] = useState<boolean | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [datasheetFilter, setDatasheetFilter] = useState<DatasheetFilter>('all');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [batteryVoltageFilter, setBatteryVoltageFilter] = useState<BatteryVoltageFilter>('all');
  const [batteryInverterFilter, setBatteryInverterFilter] = useState<BatteryInverterFilter>('all');
  const [csvFeedback, setCsvFeedback] = useState<string | null>(null);

  const activeArchitecture = archOverride ?? result.systemArchitecture;
  const activeRoof = roofOverride ?? input.roofStructureType ?? 'concrete';
  const activeCoastal = coastalOverride ?? result.governorate.isCoastalMarine;

  const ctx: BosDynamicContext = useMemo(() => {
    const preset = PRESET_SIZES.find((p) => p.id === sizePresetId);
    if (preset) {
      return {
        architecture: activeArchitecture,
        systemSizeKwp: preset.kwp,
        panelCount: preset.panels,
        inverterCapacityKw: preset.inverterKw,
        batteryKwh: activeArchitecture === 'on_grid' ? 0 : preset.batteryKwh,
        isThreePhase: preset.isThreePhase,
        roofType: activeRoof,
        isCoastalMarine: activeCoastal,
        utilityShortName: result.utility.shortName,
      };
    }

    const fallbackBattery =
      activeArchitecture === 'on_grid'
        ? 0
        : result.batteryKwh > 0
          ? result.batteryKwh
          : activeArchitecture === 'off_grid'
            ? 15
            : 10;

    return {
      architecture: activeArchitecture,
      systemSizeKwp: result.systemSizeKwp,
      panelCount: result.panelCount,
      inverterCapacityKw: result.inverterCapacityKw,
      batteryKwh: fallbackBattery,
      isThreePhase: result.isThreePhaseSystem,
      roofType: activeRoof,
      isCoastalMarine: activeCoastal,
      utilityShortName: result.utility.shortName,
    };
  }, [
    sizePresetId,
    activeArchitecture,
    activeRoof,
    activeCoastal,
    result.systemSizeKwp,
    result.panelCount,
    result.inverterCapacityKw,
    result.batteryKwh,
    result.isThreePhaseSystem,
    result.utility.shortName,
  ]);

  const hasOverrides =
    archOverride !== null ||
    sizePresetId !== 'calculator' ||
    roofOverride !== null ||
    coastalOverride !== null;

  const resetToCalculator = () => {
    setArchOverride(null);
    setSizePresetId('calculator');
    setRoofOverride(null);
    setCoastalOverride(null);
  };

  const visibleCategories = useMemo(() => {
    if (categoryFilter === 'all') return BOS_CATEGORIES;
    return BOS_CATEGORIES.filter((c) => c.id === categoryFilter);
  }, [categoryFilter]);

  const visibleDatasheetRows = useMemo(() => {
    return JORDAN_MARKET_DATASHEET_CATALOG.filter((item) => {
      if (datasheetFilter !== 'all' && item.sheetCategoryId !== datasheetFilter) return false;
      if (tierFilter !== 'all' && item.qualityTier !== tierFilter) return false;
      return true;
    });
  }, [datasheetFilter, tierFilter]);

  const visibleBatteryDatasheets = useMemo(() => {
    return JORDAN_BATTERY_OFFICIAL_DATASHEETS.filter((bat) => {
      if (batteryVoltageFilter !== 'all' && bat.voltageArchitecture !== batteryVoltageFilter) {
        return false;
      }
      if (
        batteryInverterFilter !== 'all' &&
        !bat.compatibleInvertersAr.toLowerCase().includes(batteryInverterFilter.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [batteryVoltageFilter, batteryInverterFilter]);

  const handleDownloadBosCsv = () => {
    const csv = buildBosMarketCsv(ctx);
    triggerCsvDownload(
      csv,
      `دليل-مكونات-الطاقة-الشمسية-الأردن-${formatNumber(ctx.systemSizeKwp, 1)}kWp.csv`
    );
    setCsvFeedback('تم تنزيل دليل السوق الأردني والمواصفات الفنية (CSV / Excel).');
  };

  const architectureLabelAr =
    activeArchitecture === 'on_grid'
      ? 'متصل بالشبكة (On-Grid)'
      : activeArchitecture === 'hybrid'
        ? 'هجين ببطاريات (Hybrid)'
        : 'مستقل عن الشبكة (Off-Grid)';

  return (
    <section
      dir="rtl"
      className={compact ? 'space-y-5' : 'py-10 sm:py-14 bg-slate-50'}
    >
      <div className={compact ? 'space-y-5' : 'max-w-6xl mx-auto px-4 sm:px-6 space-y-6'}>
        {/* 1. Interactive Configuration & Sizing Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="space-y-1 max-w-3xl">
              <div className="text-xs font-semibold text-amber-700">
                مكونات النظام التكميلية (Balance of System — BOS)
              </div>
              <h2 className="font-display text-lg sm:text-2xl font-extrabold text-slate-900">
                احتياجات النظام الشمسي ومواصفات السوق الأردني (باستثناء الألواح والعاكس)
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                تفصيل شامل للعلامات التجارية المتوفرة في الأردن، تصنيف الجودة، والمواصفات الفنية (Datasheet Specs) التي يجب التحقق منها عند الشراء حسب نوع النظام وقدرته وطبيعة السقف.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleDownloadBosCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 cursor-pointer whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                <span>تصدير الدليل (Excel CSV)</span>
              </button>

              {hasOverrides && (
                <button
                  type="button"
                  onClick={resetToCalculator}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>العودة لمقاس الحاسبة</span>
                </button>
              )}
            </div>
          </div>

          {csvFeedback && (
            <div className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2 flex items-center justify-between gap-2">
              <span>{csvFeedback}</span>
              <button
                type="button"
                onClick={() => setCsvFeedback(null)}
                className="text-emerald-700 hover:text-emerald-950 font-bold cursor-pointer"
              >
                إغلاق
              </button>
            </div>
          )}

          {/* Interactive Controls: Architecture + System Size + Roof + Coastal */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
            <div className="lg:col-span-5 space-y-1.5">
              <span className="font-bold text-slate-800 block">1. نوع النظام (التشغيل):</span>
              <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl">
                {(
                  [
                    { id: 'on_grid', label: 'متصل On-Grid' },
                    { id: 'hybrid', label: 'هجين Hybrid' },
                    { id: 'off_grid', label: 'مستقل Off-Grid' },
                  ] as const
                ).map((arch) => {
                  const selected = activeArchitecture === arch.id;
                  return (
                    <button
                      key={arch.id}
                      type="button"
                      onClick={() => setArchOverride(arch.id)}
                      className={`py-2 px-2 rounded-lg font-bold transition-colors cursor-pointer whitespace-nowrap truncate ${
                        selected
                          ? 'bg-slate-900 text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {arch.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-7 space-y-1.5">
              <span className="font-bold text-slate-800 block">
                2. قدرة النظام المطلوب تحديد مواصفاته:
              </span>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSizePresetId('calculator')}
                  className={`px-3 py-2 rounded-lg font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                    sizePresetId === 'calculator'
                      ? 'bg-amber-400 border-amber-500 text-slate-950'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  حاسبتك ({formatNumber(result.systemSizeKwp, 1)} kWp)
                </button>
                {PRESET_SIZES.map((p) => {
                  const selected = sizePresetId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSizePresetId(p.id)}
                      className={`px-3 py-2 rounded-lg font-bold border font-mono-num transition-colors cursor-pointer whitespace-nowrap ${
                        selected
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {p.labelAr}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-8 space-y-1.5">
              <span className="font-bold text-slate-800 block">3. طبيعة السطح وموقع التركيب:</span>
              <div className="flex flex-wrap gap-1.5">
                {ROOF_STRUCTURE_OPTIONS.map((roof) => {
                  const selected = activeRoof === roof.id;
                  return (
                    <button
                      key={roof.id}
                      type="button"
                      onClick={() => setRoofOverride(roof.id)}
                      className={`px-3 py-1.5 rounded-lg font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                        selected
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {roof.labelAr}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-4 space-y-1.5">
              <span className="font-bold text-slate-800 block">4. البيئة البحرية / البراغي:</span>
              <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setCoastalOverride(false)}
                  className={`py-1.5 px-2 rounded-lg font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    !activeCoastal ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  داخلي (SUS304)
                </button>
                <button
                  type="button"
                  onClick={() => setCoastalOverride(true)}
                  className={`py-1.5 px-2 rounded-lg font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    activeCoastal ? 'bg-amber-400 text-slate-950 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  العقبة البحري (SS316)
                </button>
              </div>
            </div>
          </div>

          {/* Active Context Readout Strip */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-700">
              <span className="inline-flex items-center gap-1.5 font-bold text-slate-900">
                <SlidersHorizontal className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                <span>المواصفات المحسوبة الآن:</span>
              </span>
              <span>{architectureLabelAr}</span>
              <span className="text-slate-300">·</span>
              <span className="font-mono-num font-bold text-slate-900">
                {formatNumber(ctx.systemSizeKwp, 1)} kWp ({ctx.panelCount} لوح)
              </span>
              <span className="text-slate-300">·</span>
              <span className="font-mono-num">
                إنفيرتر {ctx.inverterCapacityKw} kW ({ctx.isThreePhase ? '3 فاز' : '1 فاز'})
              </span>
              {ctx.batteryKwh > 0 && (
                <>
                  <span className="text-slate-300">·</span>
                  <span className="font-mono-num font-bold text-amber-800">
                    بطارية {ctx.batteryKwh} kWh
                  </span>
                </>
              )}
            </div>

            <span className="text-[11px] text-slate-500">
              تتغير الكميات ومقاطع الكابلات والقواطع تلقائياً حسب اختيارك
            </span>
          </div>
        </div>

        {/* 2. Jordan Market Summary Table (From Reference Sheet) */}
        <AccordionCard
          defaultOpen={false}
          icon={<Wrench className="w-4 h-4 text-amber-600" aria-hidden="true" />}
          title="ملخص دليل مكونات الطاقة الشمسية في السوق الأردني (الماركات والمعايير)"
          subtitle="أشهر العلامات التجارية المتوفرة محلياً وتصنيف جودتها والشهادات المعتمدة"
          meta={`${JORDAN_BOS_MARKET_SUMMARY_ROWS.length} فئات`}
        >
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-2.5 px-3 font-bold">المكون الأساسي</th>
                  <th className="py-2.5 px-3 font-bold">أشهر العلامات التجارية في الأردن</th>
                  <th className="py-2.5 px-3 font-bold whitespace-nowrap">تصنيف الجودة</th>
                  <th className="py-2.5 px-3 font-bold">المعايير والشهادات المطلوبة</th>
                  <th className="py-2.5 px-3 font-bold">ملاحظات فنية للسوق الأردني</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {JORDAN_BOS_MARKET_SUMMARY_ROWS.map((row) => (
                  <tr key={row.componentAr} className="hover:bg-slate-50/70 align-top">
                    <td className="py-3 px-3 font-bold text-slate-900 whitespace-nowrap">
                      {row.componentAr}
                    </td>
                    <td className="py-3 px-3 text-slate-800 font-medium">{row.brandsAr}</td>
                    <td className="py-3 px-3 text-amber-800 font-semibold whitespace-nowrap">
                      {row.qualityTierAr}
                    </td>
                    <td className="py-3 px-3 font-mono-num text-[11px] text-slate-700">
                      {row.standardsAr}
                    </td>
                    <td className="py-3 px-3 text-slate-600 leading-relaxed">{row.notesAr}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AccordionCard>

        {/* 3. Jordan Market Quality Tiers & Datasheet Specs Explorer */}
        <AccordionCard
          defaultOpen={false}
          icon={<ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />}
          title="مقارنة الجودة والمواصفات الفنية (Datasheet Specs) قبل الشراء"
          subtitle="صفّ المكونات حسب الفئة (علامات عالمية معتمدة / قياسي / اقتصادي) — ملاحظة: تصنيف BNEF Tier 1 يُنطبق حصراً على مصنّعي الألواح الشمسية وليس البطاريات أو العواكس"
          meta={`${visibleDatasheetRows.length} صنف`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'جميع الأوراق (4 فئات)' },
                  { id: 'mounting', label: '1. الهياكل المعدنية' },
                  { id: 'batteries', label: '2. البطاريات' },
                  { id: 'cables_mc4', label: '3. الكابلات و MC4' },
                  { id: 'protection_earthing', label: '4. القواطع، SPD والتأريض' },
                ] as const
              ).map((sheet) => (
                <button
                  key={sheet.id}
                  type="button"
                  onClick={() => setDatasheetFilter(sheet.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    datasheetFilter === sheet.id
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {sheet.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'كل المستويات' },
                  { id: 'tier1_premium', label: 'علامات عالمية معتمدة (Top-Tier)' },
                  { id: 'mid_high_value', label: 'قيمة عالية / قياسي' },
                  { id: 'economic', label: 'اقتصادي' },
                ] as const
              ).map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => setTierFilter(tier.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    tierFilter === tier.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tier.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-2.5 px-3 font-bold">النوع / العلامة التجارية</th>
                  <th className="py-2.5 px-3 font-bold">تصنيف الجودة</th>
                  <th className="py-2.5 px-3 font-bold">أبرز مواصفات الـ Datasheet المطلوبة</th>
                  <th className="py-2.5 px-3 font-bold">التوفر والاستخدام في الأردن</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleDatasheetRows.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70 align-top">
                    <td className="py-3 px-3">
                      <div className="font-bold text-slate-900">{item.brandOrTypeAr}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{item.originAr}</div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className={getTierColorClass(item.qualityTier)}>
                        {item.qualityTierLabelAr}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono-num text-[11px] text-slate-800 leading-relaxed">
                      {item.datasheetSpecsAr}
                    </td>
                    <td className="py-3 px-3 text-slate-600 leading-relaxed">
                      {item.jordanAvailabilityAndUseAr}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </AccordionCard>

        {/* 3B. Official Manufacturer Battery Datasheets Comparison (Jordan Market) */}
        <AccordionCard
          defaultOpen={false}
          icon={<BatteryCharging className="w-4 h-4 text-amber-600" aria-hidden="true" />}
          title="أوراق البيانات الرسمية للبطاريات المعتمدة في الأردن (Official Datasheets)"
          subtitle="مقارنة Huawei, BYD, Pylontech, Dyness, Deye حسب الجهد (LV/HV)، السعة الفعلية DoD، والإنفرترات المتوافقة"
          meta={`${JORDAN_BATTERY_OFFICIAL_DATASHEETS.length} بطاريات LiFePO4`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <span className="text-xs text-slate-600">
              يمكنك تصفية الجدول حسب فئة الجهد أو ماركة الإنفيرتر أو تنزيل جدول البيانات كاملاً:
            </span>
            <a
              href="/assets/aistudio/Jordan_Solar_Batteries_Datasheets_de500526.csv"
              download="Jordan_Solar_Batteries_Datasheets.csv"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
              <span>تنزيل ملف مواصفات البطاريات (CSV)</span>
            </a>
          </div>

          {/* Battery Filters: Voltage Architecture + Compatible Inverter */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `كل الفئات (${JORDAN_BATTERY_OFFICIAL_DATASHEETS.length})` },
                  { id: 'LV', label: 'جهد منخفض LV (48V–51.2V)' },
                  { id: 'HV', label: 'جهد عالي HV (204V–600V)' },
                ] as const
              ).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setBatteryVoltageFilter(v.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    batteryVoltageFilter === v.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-500 ml-1">توافق الإنفيرتر:</span>
              {(
                [
                  { id: 'all', label: 'الكل' },
                  { id: 'Deye', label: 'Deye' },
                  { id: 'Huawei', label: 'Huawei' },
                  { id: 'Victron', label: 'Victron' },
                  { id: 'Solis', label: 'Solis' },
                  { id: 'SMA', label: 'SMA' },
                  { id: 'GoodWe', label: 'GoodWe' },
                ] as const
              ).map((inv) => (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => setBatteryInverterFilter(inv.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    batteryInverterFilter === inv.id
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {inv.label}
                </button>
              ))}
            </div>
          </div>

          {visibleBatteryDatasheets.length === 0 ? (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-600 text-center">
              لا توجد بطارية تطابق الفلتر المختار حالياً.{' '}
              <button
                type="button"
                onClick={() => {
                  setBatteryVoltageFilter('all');
                  setBatteryInverterFilter('all');
                }}
                className="font-bold text-amber-700 hover:underline cursor-pointer"
              >
                عرض جميع البطاريات
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right border-collapse min-w-[1040px]">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="py-2.5 px-3 font-bold">الشركة والموديل</th>
                    <th className="py-2.5 px-3 font-bold">تصنيف السوق</th>
                    <th className="py-2.5 px-3 font-bold">الكيمياء والجهد الاسمي</th>
                    <th className="py-2.5 px-3 font-bold">السعة الاسمية / الفعلية (DoD)</th>
                    <th className="py-2.5 px-3 font-bold">تيار / قدرة الشحن والتفريغ</th>
                    <th className="py-2.5 px-3 font-bold">العمر التشغيلي (Cycles)</th>
                    <th className="py-2.5 px-3 font-bold">الحماية (IP) والتركيب والحرارة</th>
                    <th className="py-2.5 px-3 font-bold">الأبعاد والوزن والاتصال</th>
                    <th className="py-2.5 px-3 font-bold">الإنفرترات المتوافقة والشهادات</th>
                    <th className="py-2.5 px-3 font-bold text-center">Datasheet</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleBatteryDatasheets.map((bat) => (
                    <tr key={bat.id} className="hover:bg-slate-50/70 align-top">
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-bold text-slate-900">
                          {bat.brand} {bat.model}
                        </div>
                        <div className="font-mono-num text-[11px] font-semibold text-amber-800 mt-0.5">
                          {bat.voltageArchitecture === 'HV' ? 'جهد عالي (HV)' : 'جهد منخفض (LV)'}
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className={getTierColorClass(bat.qualityTier)}>
                          {bat.tierJordanMarketAr}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-800">{bat.chemistryAr}</div>
                        <div className="font-mono-num text-[11px] text-slate-600 mt-0.5">
                          {bat.nominalVoltageAr}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-mono-num font-semibold text-slate-900">
                          {bat.nominalEnergyAr}
                        </div>
                        <div className="font-mono-num text-[11px] text-emerald-700 font-bold mt-0.5">
                          فعلية: {bat.usableEnergyAr} (DoD {bat.dodPercentAr})
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono-num text-[11px] text-slate-700 leading-relaxed max-w-[190px]">
                        {bat.chargeDischargeRateAr}
                      </td>
                      <td className="py-3 px-3 font-mono-num text-[11px] text-slate-800 leading-relaxed">
                        {bat.cycleLifeAr}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-mono-num font-semibold text-slate-800">
                          {bat.ipRatingAndInstallAr}
                        </div>
                        <div className="font-mono-num text-[11px] text-slate-500 mt-0.5">
                          حرارة: {bat.operatingTempAr}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono-num text-[11px] text-slate-700">
                        <div>{bat.dimensionsMmAr} مم</div>
                        <div className="font-semibold text-slate-900 mt-0.5">{bat.weightKgAr}</div>
                        <div className="text-slate-500 mt-0.5">{bat.communicationAr}</div>
                      </td>
                      <td className="py-3 px-3 max-w-[200px]">
                        <div className="font-semibold text-slate-800 leading-relaxed">
                          {bat.compatibleInvertersAr}
                        </div>
                        <div className="font-mono-num text-[10px] text-slate-500 mt-1">
                          {bat.certificationsAr}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <a
                          href={bat.officialDatasheetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold transition-colors"
                        >
                          <span>فتح الملف</span>
                          <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Direct Links List: Official Manufacturer Datasheets */}
          <div className="pt-3 border-t border-slate-100 space-y-2.5">
            <div className="text-xs font-bold text-slate-900">
              روابط أوراق البيانات الرسمية (Official Manufacturer Datasheets):
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              {JORDAN_BATTERY_OFFICIAL_DATASHEETS.map((bat) => (
                <a
                  key={bat.id}
                  href={bat.officialDatasheetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-amber-50 hover:border-amber-300 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">
                      {bat.brand} {bat.model}
                    </div>
                    <div className="font-mono-num text-[11px] text-slate-500 truncate">
                      {bat.voltageArchitecture} · DoD {bat.dodPercentAr}
                    </div>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        </AccordionCard>

        {/* 4. Quick Buyer Tips + Architecture Requirement Matrix */}
        <AccordionCard
          defaultOpen={false}
          icon={<CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />}
          title="نصائح سريعة ومصفوفة الاحتياج حسب نوع النظام (On-Grid · Hybrid · Off-Grid)"
          subtitle="أي القطع التكميلية إلزامية أو غير مطلوبة في كل بنية تشغيلية بالأردن"
          meta={`${BOS_COMPONENTS.length} عناصر`}
        >
          <div className="space-y-3">
            <h4 className="font-display text-sm font-extrabold text-slate-900">
              نصائح سريعة قبل الشراء في الأردن حسب نوع النظام
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {JORDAN_BOS_BUYER_TIPS_AR.map((tip) => (
                <div
                  key={tip.id}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5"
                >
                  <div className="font-bold text-slate-900">{tip.targetAr}</div>
                  <p className="text-slate-600 leading-relaxed">{tip.tipAr}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-3">
            <div>
              <h4 className="font-display text-sm font-extrabold text-slate-900">
                مقارنة الاحتياج حسب نوع النظام (متصل بالشبكة / هجين / مستقل)
              </h4>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                    <th className="py-2.5 px-3 font-bold">القطعة / المنظومة التكميلية</th>
                    <th className="py-2.5 px-3 font-bold text-center">متصل بالشبكة (On-Grid)</th>
                    <th className="py-2.5 px-3 font-bold text-center">هجين (Hybrid)</th>
                    <th className="py-2.5 px-3 font-bold text-center">مستقل (Off-Grid)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {BOS_COMPONENTS.map((comp) => (
                    <tr key={comp.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-semibold text-slate-900">{comp.titleAr}</td>
                      {(['on_grid', 'hybrid', 'off_grid'] as const).map((arch) => {
                        const need = comp.architectureNeed[arch];
                        const isActiveCol = activeArchitecture === arch;
                        return (
                          <td
                            key={arch}
                            className={`py-2.5 px-3 text-center whitespace-nowrap ${
                              isActiveCol ? 'bg-amber-50/40 font-bold' : ''
                            }`}
                          >
                            <span
                              className={`inline-flex items-center gap-1 ${getLevelColorClass(
                                need.level
                              )}`}
                            >
                              {need.level === 'mandatory' ? (
                                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              ) : need.level === 'not_required' ? (
                                <Minus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              ) : null}
                              <span>{need.levelLabelAr}</span>
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </AccordionCard>

        {/* 5. Category Filter Strip */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              categoryFilter === 'all'
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            جميع الفئات الست ({BOS_COMPONENTS.length} عناصر)
          </button>
          {BOS_CATEGORIES.map((cat) => {
            const active = categoryFilter === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {cat.orderLabel}. {cat.titleAr.split('(')[0].trim()}
              </button>
            );
          })}
        </div>

        {/* 6. Detailed BOS Categories & Sized System Specs */}
        <div className="space-y-3">
          {visibleCategories.map((category, catIdx) => {
            const Icon = getCategoryIcon(category.id);
            const items = BOS_COMPONENTS.filter((c) => c.categoryId === category.id);

            return (
              <AccordionCard
                key={category.id}
                defaultOpen={categoryFilter !== 'all' || catIdx === 0}
                icon={
                  <span className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center">
                    <Icon className="w-4 h-4 text-amber-600" aria-hidden="true" />
                  </span>
                }
                title={`الفئة ${category.orderLabel}: ${category.titleAr}`}
                subtitle={category.subtitleAr}
                meta={`${items.length} عناصر`}
                contentClassName="divide-y divide-slate-200"
              >
                {items.map((comp) => {
                  const need = comp.architectureNeed[activeArchitecture];
                  const sized = comp.getSizedSpecAr(ctx);

                  return (
                    <div key={comp.id} className="p-5 sm:p-6 space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold">
                            <span className="text-slate-500 font-mono-num">
                              {comp.englishName}
                            </span>
                            <span className="text-slate-300">·</span>
                            <span className={getLevelColorClass(need.level)}>
                              حالة الاحتياج لنظام {architectureLabelAr}: {need.levelLabelAr}
                            </span>
                          </div>
                          <h4 className="font-display text-base sm:text-lg font-extrabold text-slate-900 mt-0.5">
                            {comp.titleAr}
                          </h4>
                          <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                            {comp.roleSummaryAr}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
                        <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
                          <div className="font-bold text-slate-900">
                            المواصفة والكمية المطلوبة لحجم نظامك ({formatNumber(ctx.systemSizeKwp, 1)} kWp)
                          </div>
                          <div className="text-slate-800 font-semibold leading-relaxed">
                            {sized.recommendedSpecAr}
                          </div>
                          <div className="pt-2 border-t border-slate-200/80 space-y-1 text-[11px] text-slate-600">
                            <div>
                              <strong className="text-slate-800">الكمية/السعة التقديرية: </strong>
                              <span className="font-mono-num">{sized.estimatedQtyAr}</span>
                            </div>
                            <div>
                              <strong className="text-slate-800">ضابط التحجيم: </strong>
                              {sized.sizingRuleAr}
                            </div>
                            <div>
                              <strong className="text-slate-800">ملاحظة النظام: </strong>
                              {need.noteAr}
                            </div>
                          </div>
                        </div>

                        <div className="lg:col-span-7 space-y-3">
                          <div>
                            <div className="font-bold text-slate-900 mb-1.5">
                              الأنواع والمستويات المتوفرة في السوق الأردني
                            </div>
                            <ul className="space-y-1.5 text-slate-700 list-disc pr-4 leading-relaxed">
                              {comp.jordanMarketTypesAr.map((opt, idx) => (
                                <li key={idx}>{opt}</li>
                              ))}
                            </ul>
                          </div>

                          {comp.datasheetChecksAr.length > 0 && (
                            <div className="pt-2 border-t border-slate-100">
                              <div className="font-bold text-slate-900 mb-1">
                                بنود فحص ورقة المواصفات (Datasheet) قبل الشراء
                              </div>
                              <ul className="space-y-1 text-[11px] text-slate-600">
                                {comp.datasheetChecksAr.map((chk, idx) => (
                                  <li key={idx} className="flex items-start gap-1.5">
                                    <CheckCircle2
                                      className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5"
                                      aria-hidden="true"
                                    />
                                    <span className="font-mono-num">{chk}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </AccordionCard>
            );
          })}
        </div>

        {/* 6B. Interactive IEC 60364-5-52 DC/AC Cable Sizing Calculator */}
        <AccordionCard
          defaultOpen={false}
          icon={<Cable className="w-4 h-4 text-amber-600" aria-hidden="true" />}
          title="حاسبة مقطع الكابلات الكهربائية (DC XLPO / AC) ومعاملات الحرارة والتمديد"
          subtitle="IEC 60364-5-52 · تصحيح حرارة الصيف بالأردن (35°C–45°C) وحساب هبوط الجهد ΔV%"
          meta="H1Z2Z2-K · ≤ 1.5% DC"
        >
          <CableSizingCalculator
            defaultCurrentA={Math.max(10, Math.round((result.electricalDesign?.pvIscA ?? 13.5) * 10) / 10)}
            defaultLengthM={25}
            defaultVoltageV={600}
            defaultSystemType="dc"
          />
        </AccordionCard>

        {/* 7. Contractor Printable Checklist, Buyer Advice & Hidden Field Alerts */}
        <ContractorChecklistAndFieldAlerts
          systemSizeKwp={ctx.systemSizeKwp}
          utilityNameAr={result.utility.shortName}
        />
      </div>
    </section>
  );
};

export default SolarBosComponentsGuide;
