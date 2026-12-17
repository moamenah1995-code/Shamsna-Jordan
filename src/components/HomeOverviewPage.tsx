import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Building2,
  Cable,
  Calculator,
  Compass,
  FileText,
  HardHat,
  Home,
  MapPin,
  MessageCircle,
  PhoneCall,
  RefreshCw,
  SlidersHorizontal,
  Sun,
  Wrench,
} from 'lucide-react';
import type { AudienceTrack, SiteServiceId } from '../data/siteServices';
import { JORDAN_GOVERNORATES } from '../data/jordanSolarData';
import { formatJordanPriceDateAr, usePrices } from '../lib/hooks/usePrices';
import { calculateSolarFeasibility, formatJod, formatNumber, type SectorType } from '../utils/calculatorEngine';
import { analyzeGovernorateTiltAngles } from '../utils/tiltOptimizerEngine';
import { BrandLogo } from './BrandLogo';

type HomeMarketScenarioId = 'res_high' | 'res_mid' | 'res_unsubsidized' | 'commercial_mid';
type HomeEquipmentTierId = 'standard_tier1' | 'euro_elevated' | 'hybrid_lifepo4';

interface HomeMarketScenarioPreset {
  id: HomeMarketScenarioId;
  shortLabelAr: string;
  tariffNoteAr: string;
  sector: SectorType;
  monthlyKwh: number;
  daytimePct: number;
  phase: '1_phase' | '3_phase';
}

const HOME_MARKET_SCENARIOS: HomeMarketScenarioPreset[] = [
  {
    id: 'res_high',
    shortLabelAr: 'منزلي شريحة عليا (850 kWh)',
    tariffNoteAr: 'مدعوم شريحة 200 فلس',
    sector: 'residential_subsidized',
    monthlyKwh: 850,
    daytimePct: 25,
    phase: '1_phase',
  },
  {
    id: 'res_mid',
    shortLabelAr: 'منزلي متوسط (450 kWh)',
    tariffNoteAr: 'مدعوم 50–100 فلس',
    sector: 'residential_subsidized',
    monthlyKwh: 450,
    daytimePct: 25,
    phase: '1_phase',
  },
  {
    id: 'res_unsubsidized',
    shortLabelAr: 'غير مدعوم (850 kWh)',
    tariffNoteAr: 'تعرفة 120 فلس/kWh',
    sector: 'residential_unsubsidized',
    monthlyKwh: 850,
    daytimePct: 30,
    phase: '1_phase',
  },
  {
    id: 'commercial_mid',
    shortLabelAr: 'تجاري (3,000 kWh)',
    tariffNoteAr: 'تعرفة 120–152 فلس · 3 فاز',
    sector: 'commercial',
    monthlyKwh: 3000,
    daytimePct: 65,
    phase: '3_phase',
  },
];

const HOME_EQUIPMENT_TIERS: Array<{
  id: HomeEquipmentTierId;
  labelAr: string;
  detailAr: string;
}> = [
  {
    id: 'standard_tier1',
    labelAr: 'On-Grid قياسي (Tier-1 + خرسانة)',
    detailAr: 'ألواح N-Type + عاكس صيني معتمد (Huawei/Sungrow)',
  },
  {
    id: 'euro_elevated',
    labelAr: 'مواصفات أوروبية / مظلة مرتفعة',
    detailAr: 'عاكس أوروبي (Fronius/SMA) + هيكل مظلة مجلفن',
  },
  {
    id: 'hybrid_lifepo4',
    labelAr: 'هجين + بطارية LiFePO4 مناسبة للحمل',
    detailAr: 'عاكس Hybrid + بطارية ليثيوم (5–15 kWh حسب حجم الاستهلاك) للانقطاعات والمساء',
  },
];

interface HomeOverviewPageProps {
  onStartCalculator: () => void;
  onOpenInstallGuide: () => void;
  onOpenEngineer: () => void;
  onOpenMethodology: (tab?: string) => void;
  onOpenServices: (track?: AudienceTrack) => void;
  onOpenServiceSection?: (serviceId: SiteServiceId, query?: string) => void;
  onOpenQuotePage?: () => void;
  onOpenAboutContact?: () => void;
}

export const HomeOverviewPage: React.FC<HomeOverviewPageProps> = ({
  onStartCalculator,
  onOpenInstallGuide,
  onOpenEngineer,
  onOpenMethodology,
  onOpenServices,
  onOpenServiceSection,
  onOpenQuotePage,
  onOpenAboutContact,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [activeTrack, setActiveTrack] = useState<AudienceTrack>('visitor');
  const [marketScenarioId, setMarketScenarioId] = useState<HomeMarketScenarioId>('res_high');
  const [equipmentTierId, setEquipmentTierId] = useState<HomeEquipmentTierId>('standard_tier1');
  const [tiltGovId, setTiltGovId] = useState<string>('amman');
  const { data: livePrices, versionTick: pricesVersionTick, isLoading: pricesLoading, refresh: refreshPrices } = usePrices();

  const homeTiltEval = useMemo(() => {
    const gov = JORDAN_GOVERNORATES.find((g) => g.id === tiltGovId) ?? JORDAN_GOVERNORATES[0];
    const analysis = analyzeGovernorateTiltAngles({
      governorateId: gov.id,
      latitudeDegOverride: gov.lat,
      systemPr: 0.79,
    });
    return { gov, analysis };
  }, [tiltGovId]);

  const quickMarketEval = useMemo(() => {
    const scenario =
      HOME_MARKET_SCENARIOS.find((s) => s.id === marketScenarioId) ?? HOME_MARKET_SCENARIOS[0];
    const isHybrid = equipmentTierId === 'hybrid_lifepo4';
    const isEuroElevated = equipmentTierId === 'euro_elevated';

    const baseRes = calculateSolarFeasibility({
      inputMode: 'kwh',
      monthlyBillJod: 0,
      monthlyKwh: scenario.monthlyKwh,
      governorateId: 'amman',
      sector: scenario.sector,
      mountingType: isEuroElevated ? 'elevated' : 'rooftop',
      panelWattage: 610,
      billingScheme: 'net_billing',
      selfConsumptionRatioPct: isHybrid ? undefined : scenario.daytimePct,
      coverageTargetPct: 100,
      systemArchitecture: isHybrid ? 'hybrid' : 'on_grid',
      batteryKwh: undefined,
      contractualPhase: scenario.phase,
      inverterBrandId: isEuroElevated ? 'sma_sunny' : isHybrid ? 'deye_hybrid' : 'huawei_fusionsolar',
    });

    // European inverter brand (SMA/Fronius) adds ~38–48 JOD/kW hardware differential above baseline
    const euroHardwarePremiumJod = isEuroElevated ? Math.round(baseRes.inverterCapacityKw * 45) : 0;
    const costMin = baseRes.estimatedCostMinJod + euroHardwarePremiumJod;
    const costMax = baseRes.estimatedCostMaxJod + euroHardwarePremiumJod;
    const costAvg = baseRes.estimatedCostAvgJod + euroHardwarePremiumJod;

    const minWp = Number((costMin / (baseRes.systemSizeKwp * 1000)).toFixed(2));
    const maxWp = Number((costMax / (baseRes.systemSizeKwp * 1000)).toFixed(2));

    // Recompute payback cleanly if European inverter premium was added
    const annualNetY1 = Math.max(1, baseRes.annualSavingsJod - baseRes.annualOmCostJod);
    const simplePayback =
      baseRes.paybackYears !== null
        ? isEuroElevated
          ? Number((baseRes.paybackYears + euroHardwarePremiumJod / annualNetY1).toFixed(1))
          : baseRes.paybackYears
        : null;
    const discPayback =
      baseRes.discountedPaybackYears !== null
        ? isEuroElevated
          ? Number((baseRes.discountedPaybackYears + (euroHardwarePremiumJod / annualNetY1) * 1.15).toFixed(1))
          : baseRes.discountedPaybackYears
        : null;

    return {
      scenario,
      res: baseRes,
      costMin,
      costMax,
      costAvg,
      minWp,
      maxWp,
      simplePayback,
      discPayback,
      tierInfo: HOME_EQUIPMENT_TIERS.find((t) => t.id === equipmentTierId) ?? HOME_EQUIPMENT_TIERS[0],
    };
  }, [marketScenarioId, equipmentTierId, livePrices, pricesVersionTick]);

  const openService = (id: SiteServiceId, query?: string) => {
    if (onOpenServiceSection) {
      onOpenServiceSection(id, query);
    } else if (id === 'calculator') {
      onStartCalculator();
    } else if (id === 'engineer') {
      onOpenEngineer();
    } else if (id === 'methodology') {
      onOpenMethodology(query === 'tab=clients' ? 'clients' : 'equations');
    } else {
      onOpenServices(activeTrack);
    }
  };

  const visitorPaths = [
    {
      id: 'visitor-calculator',
      num: '01',
      eyebrow: 'الخطوة الأولى · معرفة السعة والتكلفة',
      title: 'اعرف واحسب نظامك المناسب',
      desc: 'أدخل فاتورة الكهرباء الشهرية أو استهلاكك بالكيلوواط لتعرف حجم النظام المناسب لمنزلك، التكلفة المتوقعة، ومدة الاسترداد.',
      cta: 'احسب نظامك الآن',
      icon: Calculator,
      featured: true,
      onClick: onStartCalculator,
      secondaryLinkLabel: 'كم يكلف النظام في الأردن؟ (الأسعار)',
      onSecondaryClick: () => onOpenMethodology('clients'),
    },
    {
      id: 'visitor-components',
      num: '02',
      eyebrow: 'الخطوة الثانية · اختيار المعدات',
      title: 'القطع المناسبة لنظامك',
      desc: 'دليل واضح يرشّح لك الألواح والإنفيرتر والقواطع والكابلات المناسبة لقدرة نظامك ونوع سقفك بعيداً عن التعقيد الفني.',
      cta: 'اعرف القطع المناسبة',
      icon: Cable,
      featured: false,
      onClick: () => openService('bos-components'),
      secondaryLinkLabel: 'أسئلة شائعة قبل الشراء',
      onSecondaryClick: () => openService('faq'),
    },
    {
      id: 'visitor-install',
      num: '03',
      eyebrow: 'الخطوة الثالثة · التنفيذ والربط',
      title: 'خطوات التركيب وإجراءات الترخيص',
      desc: 'مرشد عملي من 4 خطوات: اختيار نوع المنظومة، تحديد السطح على الخريطة، خطوات التمديد، وإجراءات الموافقة مع شركة الكهرباء.',
      cta: 'ابدأ خطوات التركيب',
      icon: Wrench,
      featured: false,
      onClick: onOpenInstallGuide,
      secondaryLinkLabel: 'إجراءات JEPCO و IDECO و EDCO',
      onSecondaryClick: () => openService('distribution'),
    },
  ];

  const engineerPaths = [
    {
      id: 'eng-wizard',
      num: '01',
      eyebrow: 'التصميم التنفيذي · 5 مراحل',
      title: 'نظام المهندس الشمسي المتكامل',
      desc: 'معاينة موقعية عبر خرائط جوجل، حساب جهد الدارة المفتوحة البارد Voc، بطاريات LV/HV، وجدول الكميات التفصيلي BOQ.',
      cta: 'دخول نظام المهندس',
      icon: Compass,
      featured: true,
      onClick: onOpenEngineer,
    },
    {
      id: 'eng-pro-calc',
      num: '02',
      eyebrow: 'التحليل الاقتصادي والتعرفة',
      title: 'الحاسبة الهندسية والمالية المتطورة',
      desc: 'محرك حسابي مستقل لشرائح التعرفة الأردنية (منزلي، تجاري، صناعي) ومقارنة أنظمة On-Grid و Hybrid و Off-Grid.',
      cta: 'فتح الحاسبة المتطورة',
      icon: SlidersHorizontal,
      featured: false,
      onClick: () => openService('pro-calculator'),
    },
    {
      id: 'eng-methodology',
      num: '03',
      eyebrow: 'PVGIS 5.3 · IEC 61724',
      title: 'المرجع الهندسي والمعادلات والحرارة',
      desc: 'نموذج الفواقد (PR)، زوايا الميل للمحافظات، مقارنة الإشعاع الشمسي GHI، وتأثير معامل الحرارة الصيفي عبر Recharts.',
      cta: 'تصفح المرجع الهندسي',
      icon: BookOpen,
      featured: false,
      onClick: () => onOpenMethodology('equations'),
    },
    {
      id: 'eng-report',
      num: '04',
      eyebrow: 'A4 PDF · QA/QC',
      title: 'التقارير الهندسية ومعايير الاستلام',
      desc: 'استعراض وتحميل دراسة الجدوى الكاملة من 8 صفحات بصيغة A4 مع تحليل الظلال ثلاثي الأبعاد، تحليل الحساسية، وقوائم الفحص قبل استلام المشاريع.',
      cta: 'فتح التقارير والجودة',
      icon: FileText,
      featured: false,
      onClick: () => openService('report'),
    },
  ];

  return (
    <div dir="rtl" className="bg-white">
      <section className="w-full py-10 sm:py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-12">
          {/* 1. Hero Section: Crisp Value Proposition */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="flex items-center gap-3.5">
                <BrandLogo
                  variant="seal"
                  sizeClass="w-16 h-16"
                  alt="شعار شمسنا الأردن"
                />
                <div>
                  <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 leading-tight tracking-tight">
                    شمسنا الأردن
                  </h1>
                  <p className="text-xs sm:text-sm font-semibold text-amber-800 mt-0.5">
                    هندسة وحسابات الطاقة الشمسية في الأردن
                  </p>
                </div>
              </div>

              <div className="space-y-3 max-w-xl">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 leading-snug text-balance">
                  طريقك الواضح لحساب نظامك الشمسي واختيار قطعه وخطوات تركيبه في الأردن
                </h2>
                <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                  سواء كنت صاحب منزل تبحث عن معرفة النظام المناسب وتكلفته وخطوات التركيب ببساطة، أو مهندساً مختصاً تحتاج أدوات التصميم وجدول الكميات — صممنا لك مساراً مخصصاً دون تشتت.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onStartCalculator}
                  className="inline-flex items-center justify-center gap-2.5 min-h-[48px] px-6 py-3.5 text-sm sm:text-base font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 active:scale-[0.98] rounded-xl transition-all whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
                >
                  <Calculator className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>احسب نظامك في دقيقة</span>
                  <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onOpenInstallGuide}
                  className="inline-flex items-center justify-center gap-2.5 min-h-[48px] px-6 py-3.5 text-sm sm:text-base font-bold text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 active:scale-[0.98] rounded-xl transition-all whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700"
                >
                  <Wrench className="w-5 h-5 text-amber-800 shrink-0" aria-hidden="true" />
                  <span>خطوات التركيب والقطع</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-slate-600 pt-1">
                <span>مجاني 100% بدون تسجيل</span>
                <span aria-hidden="true">·</span>
                <span>تغطية المحافظات الـ 12</span>
                <span aria-hidden="true">·</span>
                <span>إشراف م. مؤمنة أحمد العليمات</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-72 sm:h-96 lg:h-full lg:min-h-[380px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                {!heroImgFailed ? (
                  <img
                    src="/assets/images/hero-rooftop-960.webp"
                    srcSet="/assets/images/hero-rooftop-480.webp 480w, /assets/images/hero-rooftop-680.webp 680w, /assets/images/hero-rooftop-960.webp 960w"
                    sizes="(max-width: 1024px) calc(100vw - 2rem), 560px"
                    alt="منظومة ألواح شمسية مركبة على سطح منزل حجري في عمّان، الأردن"
                    width={960}
                    height={717}
                    loading="eager"
                    decoding="sync"
                    fetchPriority="high"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-amber-50 via-slate-100 to-emerald-50 p-6 text-center">
                    <Sun className="w-12 h-12 text-amber-700 mb-3" aria-hidden="true" />
                    <p className="font-display font-bold text-slate-800">
                      شمسنا الأردن — منصة الطاقة الشمسية الهندسية
                    </p>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent pointer-events-none" />
                <div className="absolute bottom-0 inset-x-0 p-5 text-white">
                  <p className="text-xs text-amber-300 font-semibold mb-1">
                    بيانات الإشعاع: PVGIS 5.3 / Global Solar Atlas
                  </p>
                  <p className="text-sm font-medium text-white">
                    تقديرات دقيقة متوافقة مع JEPCO و IDECO و EDCO
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Clear Dual-Track Experience: Quick Visitor Services vs Advanced Engineering Analytics */}
          <div className="pt-8 border-t border-slate-200 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
                  اختر المسار المناسب لك
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  تبويبان واضحان يفصلان تماماً بين الخدمات السريعة للزوار والتحليلات المتقدمة للمهندسين
                </p>
              </div>

              {/* Clean Segmented Audience Track Switcher */}
              <div
                role="tablist"
                aria-label="فصل الواجهة بين الخدمات السريعة للزوار والتحليلات المتقدمة للمهندسين"
                className="inline-flex flex-wrap p-1.5 bg-slate-100 border border-slate-200 rounded-2xl gap-1.5 self-start lg:self-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTrack === 'visitor'}
                  onClick={() => setActiveTrack('visitor')}
                  className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 text-xs sm:text-sm font-extrabold rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTrack === 'visitor'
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
                  aria-selected={activeTrack === 'engineer'}
                  onClick={() => setActiveTrack('engineer')}
                  className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 text-xs sm:text-sm font-extrabold rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    activeTrack === 'engineer'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-700 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  <HardHat className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>التحليلات المتقدمة للمهندسين</span>
                </button>
              </div>
            </div>

            {activeTrack === 'visitor' ? (
              <div role="tabpanel" aria-label="الخدمات السريعة للزوار" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {visitorPaths.map((path) => {
                    const Icon = path.icon;
                    return (
                      <div
                        key={path.id}
                        className={`rounded-2xl p-6 flex flex-col justify-between gap-5 border transition-colors ${
                          path.featured
                            ? 'bg-amber-50/45 border-amber-400 hover:border-slate-900'
                            : 'bg-slate-50/60 border-slate-200 hover:border-slate-900 hover:bg-white'
                        }`}
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div
                              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                                path.featured
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'bg-white border border-slate-200 text-amber-700'
                              }`}
                            >
                              <Icon className="w-5 h-5" aria-hidden="true" />
                            </div>
                            <span className="font-mono-num text-xs font-bold text-slate-600">
                              {path.num}
                            </span>
                          </div>

                          <div className="space-y-1.5">
                            <div className="text-xs font-bold text-amber-800">
                              {path.eyebrow}
                            </div>
                            <h3 className="font-display text-lg font-extrabold text-slate-900">
                              {path.title}
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                              {path.desc}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-1.5 pt-3 border-t border-slate-200/80">
                          <button
                            type="button"
                            onClick={path.onClick}
                            className={`w-full inline-flex items-center justify-between min-h-[44px] px-4 py-2.5 text-xs sm:text-sm font-extrabold rounded-xl transition-colors cursor-pointer ${
                              path.featured
                                ? 'bg-slate-900 text-white hover:bg-slate-800'
                                : 'bg-white border border-slate-300 text-slate-900 hover:border-slate-900'
                            }`}
                          >
                            <span>{path.cta}</span>
                            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                          </button>

                          <button
                            type="button"
                            onClick={path.onSecondaryClick}
                            className="w-full inline-flex items-center min-h-[44px] text-right text-xs font-semibold text-amber-800 hover:text-slate-900 underline underline-offset-4 px-2 py-2 rounded-lg hover:bg-amber-50/70 transition-colors cursor-pointer"
                          >
                            {path.secondaryLinkLabel} ←
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Quiet Visitor Quick Links */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2 text-slate-700">
                    <span className="font-bold text-slate-900 px-1 py-2">روابط سريعة لأصحاب المنازل:</span>
                    <button
                      type="button"
                      onClick={() => openService('site-map')}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-2.5 py-2 rounded-lg font-bold text-amber-800 bg-white border border-amber-200 hover:border-amber-400 transition-colors cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
                      <span>خرائط جوجل: تحديد المنزل والسطح والاتجاهات</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openService('tilt-optimizer')}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-2.5 py-2 rounded-lg font-bold text-slate-900 bg-white border border-slate-200 hover:border-amber-400 transition-colors cursor-pointer"
                    >
                      <Compass className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
                      <span>زاوية الميل المثلى للمحافظات</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openService('distribution')}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-2.5 py-2 rounded-lg font-semibold text-slate-800 hover:text-amber-800 hover:bg-white transition-colors cursor-pointer"
                    >
                      <Building2 className="w-3.5 h-3.5 text-amber-800 shrink-0" aria-hidden="true" />
                      <span>شركات التوزيع في محافظتك</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openService('faq')}
                      className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg font-semibold text-slate-800 hover:text-amber-800 hover:bg-white transition-colors cursor-pointer"
                    >
                      الأسئلة الشائعة
                    </button>
                    <button
                      type="button"
                      onClick={() => openService('news')}
                      className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg font-semibold text-slate-800 hover:text-amber-800 hover:bg-white transition-colors cursor-pointer"
                    >
                      أخبار الطاقة والمقالات العلمية (PV)
                    </button>
                    {onOpenQuotePage && (
                      <button
                        type="button"
                        onClick={onOpenQuotePage}
                        className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg font-bold text-emerald-800 hover:text-emerald-950 hover:bg-white transition-colors cursor-pointer"
                      >
                        اطلب 3 عروض أسعار مجانية
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenServices('visitor')}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-lg font-bold text-amber-800 hover:text-slate-950 hover:bg-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>كل خدمات الزوار</span>
                    <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <div role="tabpanel" aria-label="التحليلات المتقدمة للمهندسين" className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {engineerPaths.map((path) => {
                    const Icon = path.icon;
                    return (
                      <button
                        key={path.id}
                        type="button"
                        onClick={path.onClick}
                        className={`group text-right rounded-2xl p-5 flex flex-col justify-between gap-4 border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 ${
                          path.featured
                            ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
                            : 'bg-slate-50/70 border-slate-200 hover:border-slate-900 hover:bg-white'
                        }`}
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div
                              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                                path.featured
                                  ? 'bg-amber-400 text-slate-950'
                                  : 'bg-white border border-slate-200 text-amber-700 group-hover:bg-slate-900 group-hover:text-amber-400'
                              }`}
                            >
                              <Icon className="w-5 h-5" aria-hidden="true" />
                            </div>
                            <span
                              className={`font-mono-num text-xs font-bold ${
                                path.featured ? 'text-slate-300' : 'text-slate-600'
                              }`}
                            >
                              {path.num}
                            </span>
                          </div>

                          <div className="space-y-1">
                            <div
                              className={`text-xs font-semibold ${
                                path.featured ? 'text-amber-300' : 'text-amber-800'
                              }`}
                            >
                              {path.eyebrow}
                            </div>
                            <h3
                              className={`font-display text-base font-extrabold transition-colors ${
                                path.featured
                                  ? 'text-white'
                                  : 'text-slate-900 group-hover:text-amber-800'
                              }`}
                            >
                              {path.title}
                            </h3>
                            <p
                              className={`text-xs leading-relaxed ${
                                path.featured ? 'text-slate-300' : 'text-slate-700'
                              }`}
                            >
                              {path.desc}
                            </p>
                          </div>
                        </div>

                        <div
                          className={`pt-3 border-t flex items-center justify-between text-xs font-extrabold ${
                            path.featured
                              ? 'border-slate-800 text-amber-300'
                              : 'border-slate-200/70 text-slate-900'
                          }`}
                        >
                          <span>{path.cta}</span>
                          <ArrowLeft
                            className={`w-4 h-4 group-hover:translate-x-[-2px] transition-transform shrink-0 ${
                              path.featured ? 'text-amber-300' : 'text-amber-800'
                            }`}
                            aria-hidden="true"
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Quiet Engineer Quick Links */}
                <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2 text-slate-700">
                    <span className="font-bold text-slate-900 px-1 py-2">أدوات التحليل المتقدمة:</span>
                    <button
                      type="button"
                      onClick={() => openService('site-map', 'track=engineer')}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-2.5 py-2 rounded-lg font-bold text-slate-900 bg-white border border-slate-300 hover:border-amber-500 hover:text-amber-900 transition-colors cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
                      <span>خرائط جوجل للمواقع والأسطح والاتجاهات</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openService('tilt-optimizer')}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-2.5 py-2 rounded-lg font-bold text-slate-900 bg-white border border-slate-300 hover:border-amber-500 hover:text-amber-900 transition-colors cursor-pointer"
                    >
                      <Compass className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
                      <span>حاسبة زاوية الميل المثلى للمحافظات</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openService('calculator', 'mode=engineer')}
                      className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg font-bold text-amber-800 hover:text-slate-950 hover:bg-white transition-colors cursor-pointer"
                    >
                      الحاسبة التحليلية (Voc البارد و IEC 60364)
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenMethodology('solar_data')}
                      className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg font-semibold text-slate-800 hover:text-amber-800 hover:bg-white transition-colors cursor-pointer"
                    >
                      جداول PVGIS ومعامل الحرارة
                    </button>
                    <button
                      type="button"
                      onClick={() => openService('news')}
                      className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg font-semibold text-slate-800 hover:text-amber-800 hover:bg-white transition-colors cursor-pointer"
                    >
                      أخبار الطاقة الشمسية والمقالات العلمية (PV)
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenServices('engineer')}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-lg font-bold text-slate-900 hover:text-amber-800 hover:bg-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>كل تحليلات المهندسين</span>
                    <ArrowLeft className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 3. Track-Aligned Snapshot + Direct Engineering Consultation */}
          <div className="pt-8 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            {activeTrack === 'visitor' ? (
              <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-amber-800">
                      <span>مؤشر السوق الأردني الرسمي ({livePrices.index_code})</span>
                      <span className="text-slate-400" aria-hidden="true">·</span>
                      <span className="text-slate-600 font-semibold">
                        {formatJordanPriceDateAr(livePrices.last_updated)}
                      </span>
                    </div>
                    <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900 mt-0.5">
                      التكلفة وفترة الاسترداد وفق ظروف النظام ونوع القطع
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void refreshPrices()}
                      disabled={pricesLoading}
                      title="تحديث أسعار السوق"
                      className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-700 hover:border-slate-400 transition-colors cursor-pointer disabled:opacity-60"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${pricesLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
                      <span>تحديث</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenMethodology('clients')}
                      className="inline-flex items-center min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-bold text-amber-800 hover:text-slate-950 hover:bg-white underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      دليل الأسعار ←
                    </button>
                  </div>
                </div>

                {/* Condition Selectors: EMRC Tariff Bracket + Equipment/Architecture */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="اختر شريحة الاستهلاك والقطاع">
                    {HOME_MARKET_SCENARIOS.map((sc) => {
                      const active = sc.id === marketScenarioId;
                      return (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => setMarketScenarioId(sc.id)}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                          }`}
                        >
                          {sc.shortLabelAr}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="اختر نوع القطع ومواصفات التركيب">
                    {HOME_EQUIPMENT_TIERS.map((tier) => {
                      const active = tier.id === equipmentTierId;
                      return (
                        <button
                          key={tier.id}
                          type="button"
                          onClick={() => setEquipmentTierId(tier.id)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-amber-400 text-slate-950 border-amber-500 font-extrabold'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-amber-400'
                          }`}
                        >
                          {tier.labelAr}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Engine-Computed Conditional KPIs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="bg-white border border-slate-200 rounded-xl p-3">
                    <div className="text-[11px] text-slate-600">سعر التركيب الكامل</div>
                    <div className="font-mono-num text-sm font-extrabold text-slate-900 mt-0.5 tabular-nums">
                      {formatJod(quickMarketEval.costMin)}–{formatJod(quickMarketEval.costMax)} د.أ
                    </div>
                    <div dir="ltr" className="font-mono-num text-[11px] font-bold text-amber-800 mt-0.5">
                      {quickMarketEval.minWp}–{quickMarketEval.maxWp} JOD/Wp
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-3">
                    <div className="text-[11px] text-slate-600">فترة الاسترداد المشروطة</div>
                    <div className="font-mono-num text-sm font-extrabold text-emerald-700 mt-0.5 tabular-nums">
                      {quickMarketEval.simplePayback !== null
                        ? quickMarketEval.discPayback !== null && quickMarketEval.discPayback > quickMarketEval.simplePayback
                          ? `${formatNumber(quickMarketEval.simplePayback, 1)}–${formatNumber(quickMarketEval.discPayback, 1)} سنة`
                          : quickMarketEval.discPayback === null
                            ? `${formatNumber(quickMarketEval.simplePayback, 1)} سنة (مخصوم > 25)`
                            : `${formatNumber(quickMarketEval.simplePayback, 1)} سنة`
                        : '> 25 سنة'}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {quickMarketEval.scenario.tariffNoteAr}
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-3">
                    <div className="text-[11px] text-slate-600">التوفير السنوي المتوقع</div>
                    <div className="font-mono-num text-sm font-extrabold text-slate-900 mt-0.5 tabular-nums">
                      {formatJod(quickMarketEval.res.annualSavingsJod)} د.أ/سنة
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      نهاري {quickMarketEval.res.selfConsumptionRatioPct}% · {quickMarketEval.res.billingScheme === 'net_billing' ? 'صافي فوترة' : 'صافي قياس'}
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-3">
                    <div className="text-[11px] text-slate-600">مواصفات النظام</div>
                    <div dir="ltr" className="font-mono-num text-sm font-extrabold text-slate-900 mt-0.5 tabular-nums">
                      {formatNumber(quickMarketEval.res.systemSizeKwp, 1)} kWp ({quickMarketEval.res.panelCount}×610W)
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {quickMarketEval.res.batteryKwh > 0
                        ? `عاكس ${quickMarketEval.res.inverterCapacityKw} kW + بطارية ${quickMarketEval.res.batteryKwh} kWh`
                        : `لوح ${livePrices.prices_jod.panel_per_wp} د.أ/Wp · عاكس ${quickMarketEval.res.inverterCapacityKw} kW`}
                    </div>
                  </div>
                </div>

                {/* Transparent Assumptions Line + Direct Custom Calc Link */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-200/80 text-[11px] text-slate-600">
                  <p className="leading-relaxed">
                    <strong className="text-slate-800">شروط الحسبة:</strong> عمّان (PR {Math.round(quickMarketEval.res.performanceRatio * 100)}%)،
                    تصدير EMRC ({quickMarketEval.res.exportTariffJodPerKwh * 1000} فلس/kWh)، صيانة {formatJod(quickMarketEval.res.annualOmCostJod)} د.أ/سنة واستبدال العاكس سنة 12؛{' '}
                    <span className="text-slate-800 font-semibold">{quickMarketEval.tierInfo.detailAr}</span>.
                  </p>
                  <button
                    type="button"
                    onClick={onStartCalculator}
                    className="inline-flex items-center gap-1 font-extrabold text-amber-800 hover:text-slate-950 underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>احسب على فاتورتك بدقة</span>
                    <ArrowLeft className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-slate-700">مرتكزات التحليل الهندسي المتقدم</div>
                    <h3 className="font-display text-lg font-extrabold text-slate-900 mt-0.5">
                      معايير المحاكاة والتحقق الكهربائي المعتمدة في المنصة
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenMethodology('equations')}
                    className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg text-xs font-bold text-amber-800 hover:text-slate-950 hover:bg-white underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    استعراض المعادلات وجداول PVGIS ←
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-white border border-slate-200 rounded-xl p-3">
                    <div className="text-xs text-slate-600">بيانات الإشعاع</div>
                    <div dir="ltr" className="font-mono-num text-sm font-extrabold text-slate-900 mt-0.5">
                      PVGIS 5.3
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-3">
                    <div className="text-xs text-slate-600">نسبة الأداء المعيارية</div>
                    <div dir="ltr" className="font-mono-num text-sm font-extrabold text-emerald-700 mt-0.5">
                      PR 75%–85%
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-3">
                    <div className="text-xs text-slate-600">فحص الجهد البارد</div>
                    <div dir="ltr" className="font-mono-num text-sm font-extrabold text-amber-800 mt-0.5">
                      Cold Voc (-2°C)
                    </div>
                  </div>
                  <div className="bg-white border border-slate-200 rounded-xl p-3">
                    <div className="text-xs text-slate-600">مخرجات الدراسة</div>
                    <div className="font-mono-num text-sm font-extrabold text-slate-900 mt-0.5">
                      BOQ + 8 ص A4
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="lg:col-span-5 bg-slate-900 text-white rounded-2xl p-6 flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                  <PhoneCall className="w-4 h-4" aria-hidden="true" />
                  <span>استشارة هندسية أو كشف ميداني</span>
                </div>
                <h3 className="font-display text-base sm:text-lg font-extrabold">
                  بإشراف م. مؤمنة أحمد العليمات
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  للمشاريع الكبيرة (&gt; 10 kW) أو مراجعة عروض الأسعار قبل التوقيع، تواصل مباشرة للحصول على تقييم هندسي مستقل.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href="https://wa.me/962770795947"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2.5 text-xs font-extrabold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>واتساب مباشر</span>
                </a>
                <a
                  href="tel:+962770795947"
                  dir="ltr"
                  className="inline-flex items-center min-h-[44px] font-mono-num px-3.5 py-2.5 text-xs font-bold text-amber-300 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap"
                >
                  +962 77 079 5947
                </a>
                {onOpenAboutContact && (
                  <button
                    type="button"
                    onClick={onOpenAboutContact}
                    className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg text-xs font-semibold text-slate-200 hover:text-white hover:bg-slate-800 underline underline-offset-4 mr-auto transition-colors cursor-pointer whitespace-nowrap"
                  >
                    من نحن
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 4. Optimal Solar Panel Tilt Angle Calculator by Governorate Coordinates */}
          <div className="pt-8 border-t border-slate-200">
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-800">
                    <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>حاسبة هندسية · معادلات الشمس لخط عرض المحافظة</span>
                  </div>
                  <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
                    حساب زاوية الميل المثلى للألواح الشمسية بناءً على إحداثيات المحافظة
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600">
                    اختر محافظتك لعرض إحداثياتها الجغرافية والزاوية الثابتة السنوية والزوايا الموسمية المثلى لتعظيم الإنتاج السنوي.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => openService('tilt-optimizer')}
                  className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 text-xs sm:text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>فتح الحاسبة التفصيلية (12 شهراً)</span>
                  <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5" role="group" aria-label="اختر المحافظة لحساب زاوية الميل المثلى">
                {JORDAN_GOVERNORATES.map((gov) => {
                  const active = gov.id === homeTiltEval.gov.id;
                  return (
                    <button
                      key={gov.id}
                      type="button"
                      onClick={() => setTiltGovId(gov.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-amber-500'
                      }`}
                    >
                      {gov.nameAr}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                  <div className="text-[11px] text-slate-500">إحداثيات {homeTiltEval.gov.nameAr}</div>
                  <div dir="ltr" className="font-mono-num text-sm font-extrabold text-slate-900 mt-1 tabular-nums">
                    {homeTiltEval.gov.lat.toFixed(4)}°N, {homeTiltEval.gov.lng.toFixed(4)}°E
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    شركة التوزيع: {homeTiltEval.gov.utilityId}
                  </div>
                </div>

                <div className="bg-white border border-amber-300 rounded-xl p-3.5">
                  <div className="text-[11px] text-slate-500">زاوية الميل السنوية المثلى</div>
                  <div className="font-mono-num text-xl font-extrabold text-amber-800 mt-0.5 tabular-nums">
                    {homeTiltEval.analysis.pvgisCalibratedAnnualTiltDeg}°{' '}
                    <span className="text-xs font-bold text-slate-600">جنوباً 180°</span>
                  </div>
                  <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                    حساب فلكي: {homeTiltEval.analysis.optimalFixedAnnualTiltDeg}°
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                  <div className="text-[11px] text-slate-500">الزاوية الموسمية (صيف / شتاء)</div>
                  <div className="font-mono-num text-sm font-extrabold text-slate-900 mt-1 tabular-nums">
                    صيف {homeTiltEval.analysis.twoSeasonTilts.summerAprToSepDeg}° · شتاء{' '}
                    {homeTiltEval.analysis.twoSeasonTilts.winterOctToMarDeg}°
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    رفع إنتاجية مقارنة بالتمديد المسطح
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-3.5">
                  <div className="text-[11px] text-slate-500">الإنتاج النوعي والتباعد الموصى به</div>
                  <div className="font-mono-num text-sm font-extrabold text-emerald-700 mt-1 tabular-nums">
                    {formatNumber(homeTiltEval.analysis.strategies[1].annualSpecificYieldKwhPerKwp, 0)} kWh/kWp
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5 font-mono-num">
                    تباعد الصفوف ≥ {homeTiltEval.analysis.strategies[1].requiredRowPitchM} م
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomeOverviewPage;
