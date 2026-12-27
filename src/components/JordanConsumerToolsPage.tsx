import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  Calculator,
  CheckCircle2,
  ExternalLink,
  FileSpreadsheet,
  Info,
  Printer,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  MANDATORY_ENGINEERING_DISCLAIMER_AR,
  MANDATORY_ENGINEERING_DISCLAIMER_EN,
} from '../constants/engineeringDisclaimer';
import { useLanguage } from '../context/LanguageContext';

type ToolTab = 'settlement' | 'boq' | 'agents' | 'regulatory';
type QualityTier = 'economy' | 'standard' | 'top_tier';
type RoofKind = 'concrete' | 'sandwich_panel' | 'tile';

interface BrandEntry {
  brand: string;
  category: 'modules' | 'inverters' | 'batteries';
  standardNoteAr: string;
  standardNoteEn: string;
  verifyMethodAr: string;
  verifyMethodEn: string;
  officialUrl: string;
}

const BRAND_VERIFICATION_GUIDE: BrandEntry[] = [
  {
    brand: 'JinkoSolar',
    category: 'modules',
    standardNoteAr: 'ألواح شمسية (BNEF Tier 1 لمصنّع اللوح · IEC 61215 / 61730)',
    standardNoteEn: 'PV modules (BNEF Tier 1 bankability · IEC 61215 / 61730)',
    verifyMethodAr: 'اطلب رقم الباركود التسلسلي وتقرير Flash List ورسالة الوكيل المحلي المعتمد في الأردن.',
    verifyMethodEn: 'Verify serial barcodes, Flash List report, and official Jordan distributor letter.',
    officialUrl: 'https://www.jinkosolar.com/',
  },
  {
    brand: 'LONGi Solar',
    category: 'modules',
    standardNoteAr: 'ألواح شمسية (BNEF Tier 1 لمصنّع اللوح · IEC 61215 / 61730)',
    standardNoteEn: 'PV modules (BNEF Tier 1 bankability · IEC 61215 / 61730)',
    verifyMethodAr: 'التحقق من الأصالة عبر البوابة الرسمية للمصنع ومطابقة بطاقة ضمان الوكيل المحلي.',
    verifyMethodEn: 'Authenticate via manufacturer portal and match local authorized importer warranty card.',
    officialUrl: 'https://www.longi.com/',
  },
  {
    brand: 'JA Solar',
    category: 'modules',
    standardNoteAr: 'ألواح شمسية (BNEF Tier 1 لمصنّع اللوح · IEC 61215 / 61730)',
    standardNoteEn: 'PV modules (BNEF Tier 1 bankability · IEC 61215 / 61730)',
    verifyMethodAr: 'فحص شهادات الجودة ومطابقة بيانات اللوح الخلفية (Nameplate) مع العرض الموقع.',
    verifyMethodEn: 'Check IEC certificates and match nameplate ratings against the signed contract.',
    officialUrl: 'https://www.jasolar.com/',
  },
  {
    brand: 'Trina Solar',
    category: 'modules',
    standardNoteAr: 'ألواح شمسية (BNEF Tier 1 لمصنّع اللوح · IEC 61215 / 61730)',
    standardNoteEn: 'PV modules (BNEF Tier 1 bankability · IEC 61215 / 61730)',
    verifyMethodAr: 'اطلب شهادة المنشأ وكفالة الأداء الخطي الصادرة عبر الموزع المعتمد محلياً.',
    verifyMethodEn: 'Request origin certificate and linear power warranty via authorized local distributor.',
    officialUrl: 'https://www.trinasolar.com/',
  },
  {
    brand: 'Canadian Solar',
    category: 'modules',
    standardNoteAr: 'ألواح شمسية (BNEF Tier 1 لمصنّع اللوح · IEC 61215 / 61730)',
    standardNoteEn: 'PV modules (BNEF Tier 1 bankability · IEC 61215 / 61730)',
    verifyMethodAr: 'مطابقة الأرقام التسلسلية في تقرير الاستلام وتثبيتها داخل ملحق الضمان.',
    verifyMethodEn: 'Record module serial numbers inside the handover warranty annex.',
    officialUrl: 'https://www.csisolar.com/',
  },
  {
    brand: 'Huawei (SUN2000 & LUNA2000)',
    category: 'inverters',
    standardNoteAr: 'عاكس شمسي / بطارية (علامة عالمية معتمدة · قائمة NEPCO / IEC 62619 — ليس Tier 1)',
    standardNoteEn: 'Inverter / Battery (Top-Tier Global Brand · NEPCO / IEC 62619 — not Tier 1)',
    verifyMethodAr: 'تحقق من حالة الضمان عبر بوابة المصنع الرسمية وتأكد من اسم الوكيل المحلي المعتمد بالرقم التسلسلي.',
    verifyMethodEn: 'Verify serial warranty status in official portal and confirm local Jordan service partner.',
    officialUrl: 'https://solar.huawei.com/',
  },
  {
    brand: 'Sungrow',
    category: 'inverters',
    standardNoteAr: 'عاكس شمسي (علامة عالمية معتمدة · قائمة NEPCO المعتمدة)',
    standardNoteEn: 'Inverter (Top-Tier Global Brand · NEPCO Approved List)',
    verifyMethodAr: 'التحقق من إدراج الطراز في قائمة NEPCO الحديثة وكتاب دعم محلي لقطع الغيار.',
    verifyMethodEn: 'Confirm model on latest NEPCO list and written local spare-parts support.',
    officialUrl: 'https://en.sungrowpower.com/',
  },
  {
    brand: 'Fronius',
    category: 'inverters',
    standardNoteAr: 'عاكس شمسي (علامة عالمية معتمدة · قائمة NEPCO المعتمدة)',
    standardNoteEn: 'Inverter (Top-Tier Global Brand · NEPCO Approved List)',
    verifyMethodAr: 'تسجيل الرقم التسلسلي لتفعيل ضمان المصنع والتحقق من مركز الخدمة المعتمد محلياً.',
    verifyMethodEn: 'Register serial number for factory warranty and verify authorized service partner.',
    officialUrl: 'https://www.fronius.com/',
  },
  {
    brand: 'Growatt',
    category: 'inverters',
    standardNoteAr: 'عاكس شمسي / هجين (يجب التحقق من الطراز ضمن قائمة NEPCO المعتمدة)',
    standardNoteEn: 'String/Hybrid inverter (verify exact model on NEPCO Approved List)',
    verifyMethodAr: 'التأكد من كتاب كفالة الوكيل المحلي المعتمد وتحديد مدة الاستبدال وتوفر الصيانة.',
    verifyMethodEn: 'Require authorized local agent warranty letter specifying SLA and replacement terms.',
    officialUrl: 'https://en.growatt.com/',
  },
  {
    brand: 'Deye',
    category: 'inverters',
    standardNoteAr: 'عاكس هجين (تحقق من إدراج الطراز ضمن قائمة NEPCO المعتمدة)',
    standardNoteEn: 'Hybrid inverter (verify exact model on NEPCO Approved List)',
    verifyMethodAr: 'طلب شهادة الضمان من الوكيل المحلي المعتمد والتحقق من الرقم التسلسلي وتوافق BMS.',
    verifyMethodEn: 'Require authorized local agent warranty card, serial check & BMS compatibility.',
    officialUrl: 'https://www.deyeinverter.com/',
  },
  {
    brand: 'BYD Battery-Box',
    category: 'batteries',
    standardNoteAr: 'بطاريات تخزين LFP (شهادات IEC 62619 / UL 1973 — لا يُستخدم Tier 1 للبطاريات)',
    standardNoteEn: 'LFP batteries (IEC 62619 / UL 1973 safety — never labeled Tier 1)',
    verifyMethodAr: 'التحقق من توافق BMS مع العاكس، عدد الدورات وDoD، وشهادة كفالة الوكيل المحلي المعتمد.',
    verifyMethodEn: 'Confirm BMS compatibility, cycle life/DoD, and local authorized importer warranty.',
    officialUrl: 'https://www.bydbatterybox.com/',
  },
  {
    brand: 'Pylontech',
    category: 'batteries',
    standardNoteAr: 'بطاريات تخزين LFP (شهادات IEC 62619 / UL 1973 — لا يُستخدم Tier 1 للبطاريات)',
    standardNoteEn: 'LFP batteries (IEC 62619 / UL 1973 safety — never labeled Tier 1)',
    verifyMethodAr: 'فحص الرقم التسلسلي وضمان الوكيل المحلي المعتمد وتوافق البروتوكول CAN/RS485.',
    verifyMethodEn: 'Check serial number, authorized local agent warranty & CAN/RS485 BMS protocol.',
    officialUrl: 'https://en.pylontech.com.cn/',
  },
];

export const JordanConsumerToolsPage: React.FC = () => {
  const { t, dir, isEn } = useLanguage();
  const BackArrow = isEn ? ArrowLeft : ArrowRight;
  const textAlign = isEn ? 'text-left' : 'text-right';

  const [activeTab, setActiveTab] = useState<ToolTab>('settlement');
  const [showPrintModal, setShowPrintModal] = useState(false);

  // Tab 1: Annual Net Billing Settlement Calculator
  const [monthlyConsKwh, setMonthlyConsKwh] = useState(850);
  const [annualPvKwh, setAnnualPvKwh] = useState(11800);
  const [selfConsPct, setSelfConsPct] = useState(35);
  const [retailTariffFils, setRetailTariffFils] = useState(125);
  const [exportRateFils, setExportRateFils] = useState(45);
  const [fixedMonthlyJod, setFixedMonthlyJod] = useState(6);
  const [annualSystemFeeJod, setAnnualSystemFeeJod] = useState(0);
  const [estSystemCostJod, setEstSystemCostJod] = useState(3850);

  // Tab 2: BOQ Quality-Tier Generator
  const [boqKwp, setBoqKwp] = useState(7);
  const [boqTier, setBoqTier] = useState<QualityTier>('standard');
  const [boqRoof, setBoqRoof] = useState<RoofKind>('concrete');
  const [includeTaxAndFees, setIncludeTaxAndFees] = useState(true);

  const settlement = useMemo(() => {
    const annualConsKwh = Math.max(0, monthlyConsKwh * 12);
    const retailJod = retailTariffFils / 1000;
    const exportJod = exportRateFils / 1000;
    const selfRatio = Math.max(0, Math.min(100, selfConsPct)) / 100;

    const billWithoutSolarJod = annualConsKwh * retailJod + fixedMonthlyJod * 12;
    const selfConsumedKwh = Math.min(annualConsKwh, annualPvKwh * selfRatio);
    const exportedSurplusKwh = Math.max(0, annualPvKwh - selfConsumedKwh);
    const gridImportedKwh = Math.max(0, annualConsKwh - selfConsumedKwh);

    const selfSavingsJod = selfConsumedKwh * retailJod;
    const exportCreditJod = exportedSurplusKwh * exportJod;
    const netImportCostJod = gridImportedKwh * retailJod;

    // Net Billing settlement: imported energy billed at retail; surplus credited at lower regulated export rate
    const rawBillWithSolar = Math.max(
      fixedMonthlyJod * 12,
      netImportCostJod - exportCreditJod + fixedMonthlyJod * 12
    );
    const billWithSolarJod = rawBillWithSolar + annualSystemFeeJod;
    const annualNetSavingsJod = Math.max(0, billWithoutSolarJod - billWithSolarJod);

    // Naive 1:1 Net Metering comparison (legacy) to show the financial impact
    const legacyOffsetKwh = Math.min(annualConsKwh, annualPvKwh);
    const legacySavingsJod = Math.max(0, legacyOffsetKwh * retailJod - annualSystemFeeJod);

    const netBillingPaybackYrs =
      annualNetSavingsJod > 0 ? estSystemCostJod / annualNetSavingsJod : null;
    const legacyPaybackYrs =
      legacySavingsJod > 0 ? estSystemCostJod / legacySavingsJod : null;

    return {
      annualConsKwh,
      selfConsumedKwh,
      exportedSurplusKwh,
      gridImportedKwh,
      billWithoutSolarJod,
      billWithSolarJod,
      selfSavingsJod,
      exportCreditJod,
      annualNetSavingsJod,
      legacySavingsJod,
      annualGapVsLegacyJod: Math.max(0, legacySavingsJod - annualNetSavingsJod),
      netBillingPaybackYrs,
      legacyPaybackYrs,
    };
  }, [
    monthlyConsKwh,
    annualPvKwh,
    selfConsPct,
    retailTariffFils,
    exportRateFils,
    fixedMonthlyJod,
    annualSystemFeeJod,
    estSystemCostJod,
  ]);

  const boq = useMemo(() => {
    const tierConfig: Record<
      QualityTier,
      {
        labelAr: string;
        labelEn: string;
        panelPerWp: number;
        invPerKw: number;
        structPerKw: number;
        bosPerKw: number;
        epcLaborAndMarginPct: number;
        moduleSpecAr: string;
        inverterSpecAr: string;
        cableSpecAr: string;
        warrantyAr: string;
      }
    > = {
      economy: {
        labelAr: 'اقتصادي (مكونات أساسية قياسية)',
        labelEn: 'Economy (Base Standard Hardware)',
        panelPerWp: 0.105,
        invPerKw: 70,
        structPerKw: 42,
        bosPerKw: 32,
        epcLaborAndMarginPct: 0.22,
        moduleSpecAr: 'ألواح Mono-PERC قياسية (IEC 61215 / 61730) · ضمان أداء 25 سنة',
        inverterSpecAr: 'عاكس سلسلة اقتصادي مدرج في قائمة NEPCO المعتمدة · ضمان 5 سنوات',
        cableSpecAr: 'H1Z2Z2-K 6mm² + SPD Type 2 أساسي + قواطع DC/AC قياسية',
        warrantyAr: 'تأكد من كتاب كفالة الوكيل المحلي المعتمد — تجنب العروض بدون SPD أو تأريض',
      },
      standard: {
        labelAr: 'قياسي متوازن (الأكثر شيوعاً في الأردن)',
        labelEn: 'Standard Balanced (Typical Jordan Spec)',
        panelPerWp: 0.125,
        invPerKw: 90,
        structPerKw: 52,
        bosPerKw: 40,
        epcLaborAndMarginPct: 0.28,
        moduleSpecAr: 'ألواح N-Type TOPCon (مصنّع BNEF Tier 1 · IEC 61215 / 61730)',
        inverterSpecAr: 'عاكس علامة عالمية معتمدة (قائمة NEPCO) · ضمان 10 سنوات + Anti-Islanding',
        cableSpecAr: 'H1Z2Z2-K 6mm² UV + SPD Type 2 DC/AC + قواطع B/C/D + MC4 أصلي',
        warrantyAr: 'ضمان وكيل محلي معتمد للألواح (25–30 سنة أداء) والعاكس (10 سنوات)',
      },
      top_tier: {
        labelAr: 'مواصفات عليا (مشاريع طويلة العمر وC&I)',
        labelEn: 'Premium Spec (Long-Life & C&I)',
        panelPerWp: 0.145,
        invPerKw: 118,
        structPerKw: 65,
        bosPerKw: 52,
        epcLaborAndMarginPct: 0.34,
        moduleSpecAr: 'ألواح N-Type ثنائية الوجه/عالية الكفاءة (BNEF Tier 1 · معامل حرارة منخفض)',
        inverterSpecAr: 'عاكس أوروبي/رائد عالمياً (قائمة NEPCO) + AFCI + مراقبة متقدمة وتوازن قدرة',
        cableSpecAr: 'H1Z2Z2-K 6–10mm² + SPD Type 1+2 / Type 2 + حفر وتأريض ≤ 5 Ω موثق',
        warrantyAr: 'كفالة مصنّع + وكيل محلي معتمد + عقد صيانة وفحص IEC 62446-1 شامل',
      },
    };

    const roofAddonPerKw = boqRoof === 'sandwich_panel' ? 22 : boqRoof === 'tile' ? 30 : 0;
    const structuralCertJod = boqKwp > 5 || boqRoof !== 'concrete' ? 220 : 120;
    const meterUpgradeAndGridJod = boqKwp > 6 ? 320 : 220;

    const cfg = tierConfig[boqTier];
    const panelsJod = boqKwp * 1000 * cfg.panelPerWp;
    const inverterJod = boqKwp * cfg.invPerKw;
    const structureJod = boqKwp * (cfg.structPerKw + roofAddonPerKw);
    const bosJod = boqKwp * cfg.bosPerKw;

    const hardwareSubtotalJod = panelsJod + inverterJod + structureJod + bosJod;
    const epcLaborMarginJod = hardwareSubtotalJod * cfg.epcLaborAndMarginPct;
    const engineeringAndUtilityJod = includeTaxAndFees ? structuralCertJod + meterUpgradeAndGridJod : 0;
    const totalEstimatedJod = hardwareSubtotalJod + epcLaborMarginJod + engineeringAndUtilityJod;

    const hardwarePerWp = hardwareSubtotalJod / (boqKwp * 1000);
    const totalPerWp = totalEstimatedJod / (boqKwp * 1000);

    return {
      cfg,
      panelsJod,
      inverterJod,
      structureJod,
      bosJod,
      hardwareSubtotalJod,
      epcLaborMarginJod,
      structuralCertJod,
      meterUpgradeAndGridJod,
      engineeringAndUtilityJod,
      totalEstimatedJod,
      hardwarePerWp,
      totalPerWp,
    };
  }, [boqKwp, boqTier, boqRoof, includeTaxAndFees]);

  const tabs: Array<{ id: ToolTab; labelAr: string; labelEn: string; icon: React.ReactNode }> = [
    {
      id: 'settlement',
      labelAr: 'التسوية السنوية (صافي الفوترة)',
      labelEn: 'Net Billing Settlement',
      icon: <Calculator className="w-4 h-4" aria-hidden="true" />,
    },
    {
      id: 'boq',
      labelAr: 'تقدير تكلفة المستهلك حسب الجودة (BOQ)',
      labelEn: 'Consumer Cost Tiers (BOQ)',
      icon: <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />,
    },
    {
      id: 'agents',
      labelAr: 'التحقق من الوكيل والضمان',
      labelEn: 'Agent & Warranty Guide',
      icon: <BadgeCheck className="w-4 h-4" aria-hidden="true" />,
    },
    {
      id: 'regulatory',
      labelAr: 'الدعم · الفازات · C&I',
      labelEn: 'Support · Phases · C&I',
      icon: <Building2 className="w-4 h-4" aria-hidden="true" />,
    },
  ];

  return (
    <div dir={dir} className="min-h-screen bg-slate-50 py-8 sm:py-12 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-amber-800"
            >
              <BackArrow className="w-4 h-4" aria-hidden="true" />
              <span>{t('العودة للرئيسية', 'Back to Home')}</span>
            </Link>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
              {t(
                'أدوات حماية المستهلك والتنظيم الأردني للطاقة الشمسية',
                'Jordan Consumer Protection & Regulatory Tools'
              )}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl leading-relaxed">
              {t(
                'أدوات مرجعية لفهم التسوية السنوية لصافي الفوترة، تفاوت أسعار السوق حسب مستوى الجودة، شروط الوكيل المحلي المعتمد، قيود الفازات، والتمييز بين الدعم والتعرفة.',
                'Reference calculators for Net Billing annual settlement, hardware vs. turnkey BOQ pricing, local warranty verification, phase limits, and C&I Wheeling/PPA.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowPrintModal(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>{t('معاينة / طباعة الملخص PDF', 'Preview / Print PDF')}</span>
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center justify-center gap-2 px-3 py-3 rounded-xl text-xs font-extrabold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-amber-400'
                }`}
              >
                {tab.icon}
                <span>{t(tab.labelAr, tab.labelEn)}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: Annual Net Billing Settlement */}
        {activeTab === 'settlement' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-6">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-extrabold text-slate-900">
                {t('حاسبة التسوية السنوية لصافي الفوترة (Net Billing Annual Settlement)', 'Net Billing Annual Settlement Calculator')}
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                {t(
                  'تُظهر الفرق الجوهري بين تعرفة الاستهلاك المستورد من الشبكة وسعر احتساب الفائض المصدّر بالتعرفة المنظمة (مقابل صافي القياس 1:1 السابق).',
                  'Shows the real financial gap between retail import tariffs and lower regulated export credits under Jordan Net Billing vs. legacy 1:1 Net Metering.'
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <label className="space-y-1.5">
                <span className="font-bold text-slate-800">{t('متوسط الاستهلاك الشهري (kWh)', 'Monthly Usage (kWh)')}</span>
                <input
                  type="number"
                  min={50}
                  value={monthlyConsKwh}
                  onChange={(e) => setMonthlyConsKwh(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 font-mono-num font-bold bg-slate-50 border border-slate-200 rounded-xl"
                />
              </label>
              <label className="space-y-1.5">
                <span className="font-bold text-slate-800">{t('إنتاج المنظومة السنوي (kWh)', 'Annual PV Yield (kWh)')}</span>
                <input
                  type="number"
                  min={500}
                  value={annualPvKwh}
                  onChange={(e) => setAnnualPvKwh(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 font-mono-num font-bold bg-slate-50 border border-slate-200 rounded-xl"
                />
              </label>
              <label className="space-y-1.5">
                <span className="font-bold text-slate-800">{t('نسبة الاستهلاك النهاري (%)', 'Daytime Self-Consumption (%)')}</span>
                <input
                  type="number"
                  min={5}
                  max={100}
                  value={selfConsPct}
                  onChange={(e) => setSelfConsPct(Math.max(0, Math.min(100, Number(e.target.value))))}
                  className="w-full px-3 py-2 font-mono-num font-bold bg-slate-50 border border-slate-200 rounded-xl"
                />
              </label>
              <label className="space-y-1.5">
                <span className="font-bold text-slate-800">{t('تكلفة النظام التقديرية (د.أ)', 'Estimated CAPEX (JOD)')}</span>
                <input
                  type="number"
                  min={500}
                  value={estSystemCostJod}
                  onChange={(e) => setEstSystemCostJod(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 font-mono-num font-bold bg-slate-50 border border-slate-200 rounded-xl"
                />
              </label>
              <label className="space-y-1.5">
                <span className="font-bold text-slate-800">{t('متوسط تعرفة الاستهلاك (فلس/kWh)', 'Retail Tariff (fils/kWh)')}</span>
                <input
                  type="number"
                  min={30}
                  value={retailTariffFils}
                  onChange={(e) => setRetailTariffFils(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 font-mono-num font-bold bg-slate-50 border border-slate-200 rounded-xl"
                />
              </label>
              <label className="space-y-1.5">
                <span className="font-bold text-slate-800">{t('تعرفة شراء الفائض المصدّر (فلس/kWh)', 'Export Rate (fils/kWh)')}</span>
                <input
                  type="number"
                  min={0}
                  value={exportRateFils}
                  onChange={(e) => setExportRateFils(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 font-mono-num font-bold bg-slate-50 border border-slate-200 rounded-xl"
                />
              </label>
              <label className="space-y-1.5">
                <span className="font-bold text-slate-800">{t('الرسوم الشهرية الثابتة (د.أ)', 'Fixed Monthly Fee (JOD)')}</span>
                <input
                  type="number"
                  min={0}
                  value={fixedMonthlyJod}
                  onChange={(e) => setFixedMonthlyJod(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 font-mono-num font-bold bg-slate-50 border border-slate-200 rounded-xl"
                />
              </label>
              <label className="space-y-1.5">
                <span className="font-bold text-slate-800">{t('بدل استخدام الشبكة سنوياً (د.أ)', 'Annual Grid Fee (JOD)')}</span>
                <input
                  type="number"
                  min={0}
                  value={annualSystemFeeJod}
                  onChange={(e) => setAnnualSystemFeeJod(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 font-mono-num font-bold bg-slate-50 border border-slate-200 rounded-xl"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <div className="text-slate-500 font-semibold">{t('الفاتورة السنوية قبل النظام', 'Annual Bill Without Solar')}</div>
                <div className="font-mono-num text-xl font-extrabold text-slate-900 mt-1">
                  {Math.round(settlement.billWithoutSolarJod).toLocaleString()} {t('د.أ', 'JOD')}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {Math.round(settlement.annualConsKwh).toLocaleString()} kWh/{t('سنة', 'yr')}
                </div>
              </div>
              <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4">
                <div className="text-amber-900 font-semibold">{t('الفاتورة بعد التسوية (صافي الفوترة)', 'Annual Bill (Net Billing)')}</div>
                <div className="font-mono-num text-xl font-extrabold text-amber-950 mt-1">
                  {Math.round(settlement.billWithSolarJod).toLocaleString()} {t('د.أ', 'JOD')}
                </div>
                <div className="text-[11px] text-amber-900/80 mt-1">
                  {t('فائض مصدّر:', 'Exported:')} {Math.round(settlement.exportedSurplusKwh).toLocaleString()} kWh ({Math.round(settlement.exportCreditJod).toLocaleString()} {t('د.أ', 'JOD')})
                </div>
              </div>
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4">
                <div className="text-emerald-900 font-semibold">{t('الوفر السنوي الفعلي', 'Net Annual Savings')}</div>
                <div className="font-mono-num text-xl font-extrabold text-emerald-950 mt-1">
                  {Math.round(settlement.annualNetSavingsJod).toLocaleString()} {t('د.أ', 'JOD')}
                </div>
                <div className="text-[11px] text-emerald-900/80 mt-1">
                  {t('الاسترداد:', 'Payback:')} {settlement.netBillingPaybackYrs ? `${settlement.netBillingPaybackYrs.toFixed(1)} ${t('سنة', 'yrs')}` : '—'}
                </div>
              </div>
              <div className="bg-slate-900 text-white rounded-xl p-4">
                <div className="text-slate-300 font-semibold">{t('الفرق عن صافي القياس 1:1', 'Gap vs Legacy 1:1')}</div>
                <div className="font-mono-num text-xl font-extrabold text-amber-300 mt-1">
                  -{Math.round(settlement.annualGapVsLegacyJod).toLocaleString()} {t('د.أ/سنة', 'JOD/yr')}
                </div>
                <div className="text-[11px] text-slate-300 mt-1">
                  {t('استرداد القياس القديم:', 'Legacy payback:')} {settlement.legacyPaybackYrs ? `${settlement.legacyPaybackYrs.toFixed(1)} ${t('سنة', 'yrs')}` : '—'}
                </div>
              </div>
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-950 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">
                {t(
                  'ملاحظة هندسية: رفع الاستهلاك النهاري المباشر (مثلاً تشغيل المضخات أو التبريد أو السخان نهاراً) يقلّص الفائض المصدّر بسعر منخفض ويرفع الوفر السنوي ويقصر فترة الاسترداد بشكل مباشر. يُنصح بالتحقق من أحدث تعرفة للتصدير ورسوم الشبكة في تعميم EMRC الجاري.',
                  'Engineering note: Shifting loads (pumps, HVAC, water heaters) to daytime hours directly cuts low-rate exports and improves payback. Verify current export tariffs and grid fees against the latest EMRC circular.'
                )}
              </p>
            </div>
          </div>
        )}

        {/* TAB 2: Quality-Tier BOQ Generator */}
        {activeTab === 'boq' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-6">
            <div className="space-y-1">
              <h2 className="font-display text-lg font-extrabold text-slate-900">
                {t('مولد جدول الكميات (BOQ) حسب مستوى الجودة', 'Quality-Tier BOQ & Price Transparency Generator')}
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                {t(
                  'يُفكك سبب تفاوت أسعار السوق (مثلاً لماذا يقترب 3,850 د.أ لنظام 7 kWp ≈ 0.55 د.أ/واط من تكلفة المكونات الأساسية المتوسطة بينما تختلف تكلفة التنفيذ المرخّص والتصميم والضرائب والربط).',
                  'Breaks down why market quotes vary—showing core hardware cost separately from licensed EPC labor, margin, civil certificate, and meter/grid fees.'
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <label className="space-y-1.5">
                <span className="font-bold text-slate-800">{t('القدرة المطلوبة (kWp)', 'System Capacity (kWp)')}</span>
                <input
                  type="number"
                  min={2}
                  max={500}
                  step={0.5}
                  value={boqKwp}
                  onChange={(e) => setBoqKwp(Math.max(1, Number(e.target.value)))}
                  className="w-full px-3 py-2 font-mono-num font-bold bg-slate-50 border border-slate-200 rounded-xl"
                />
              </label>

              <label className="space-y-1.5">
                <span className="font-bold text-slate-800">{t('نوع السطح', 'Roof Type')}</span>
                <select
                  value={boqRoof}
                  onChange={(e) => setBoqRoof(e.target.value as RoofKind)}
                  className="w-full px-3 py-2 font-bold bg-slate-50 border border-slate-200 rounded-xl"
                >
                  <option value="concrete">{t('سطح باطون مستوٍ', 'Flat Concrete')}</option>
                  <option value="sandwich_panel">{t('شينكو / ساندويتش بانل (دراسة إنشائية)', 'Sandwich Panel (Audit req.)')}</option>
                  <option value="tile">{t('قرميد (تثبيت وموانع تسريب)', 'Tiled Roof (Flashing req.)')}</option>
                </select>
              </label>

              <label className="flex items-center gap-2.5 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 cursor-pointer mt-auto min-h-[40px]">
                <input
                  type="checkbox"
                  checked={includeTaxAndFees}
                  onChange={(e) => setIncludeTaxAndFees(e.target.checked)}
                  className="w-4 h-4 accent-amber-600"
                />
                <span className="font-bold text-slate-800">
                  {t('تضمين الشهادة الإنشائية وترقية العداد', 'Include Structural Cert & Meter Fees')}
                </span>
              </label>
            </div>

            {/* Quality Tier Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {(['economy', 'standard', 'top_tier'] as QualityTier[]).map((tierKey) => {
                const selected = boqTier === tierKey;
                const titles: Record<QualityTier, [string, string]> = {
                  economy: ['اقتصادي', 'Economy'],
                  standard: ['قياسي متوازن', 'Standard'],
                  top_tier: ['مواصفات عليا', 'Premium Spec'],
                };
                return (
                  <button
                    key={tierKey}
                    type="button"
                    onClick={() => setBoqTier(tierKey)}
                    className={`${textAlign} p-4 rounded-xl border-2 transition-colors cursor-pointer ${
                      selected
                        ? 'border-amber-500 bg-amber-50/60'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="font-extrabold text-sm text-slate-900">
                      {t(titles[tierKey][0], titles[tierKey][1])}
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">
                      {tierKey === 'economy'
                        ? t('أقل كلفة ابتدائية · ضمان عاكس 5 سنوات', 'Lowest upfront · 5-yr inverter warranty')
                        : tierKey === 'standard'
                          ? t('ألواح N-Type BNEF Tier 1 + عاكس عالمي 10 سنوات', 'N-Type BNEF Tier 1 + 10-yr inverter')
                          : t('مواصفات C&I طويلة العمر + AFCI + تأريض ≤ 5Ω', 'C&I long-life + AFCI + earth ≤ 5Ω')}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-slate-900 text-white">
                  <tr>
                    <th className={`py-2.5 px-3 font-bold ${textAlign}`}>{t('البند', 'BOQ Line Item')}</th>
                    <th className={`py-2.5 px-3 font-bold ${textAlign}`}>{t('المواصفة المرجعية', 'Reference Spec')}</th>
                    <th className={`py-2.5 px-3 font-bold ${textAlign}`}>{t('تقدير الكلفة (د.أ)', 'Est. Cost (JOD)')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <td className="py-2.5 px-3 font-bold text-slate-900">{t('الألواح الشمسية', 'PV Modules')}</td>
                    <td className="py-2.5 px-3 text-slate-600">{boq.cfg.moduleSpecAr}</td>
                    <td className="py-2.5 px-3 font-mono-num font-bold whitespace-nowrap">{Math.round(boq.panelsJod).toLocaleString()}</td>
                  </tr>
                  <tr className="bg-slate-50/50">
                    <td className="py-2.5 px-3 font-bold text-slate-900">{t('العاكس (Inverter)', 'Inverter')}</td>
                    <td className="py-2.5 px-3 text-slate-600">{boq.cfg.inverterSpecAr}</td>
                    <td className="py-2.5 px-3 font-mono-num font-bold whitespace-nowrap">{Math.round(boq.inverterJod).toLocaleString()}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-bold text-slate-900">{t('الهيكل المعدني والتثبيت', 'Mounting Structure')}</td>
                    <td className="py-2.5 px-3 text-slate-600">{t('أحمال رياح 120–150 كم/س حسب كود البناء الأردني', '120–150 km/h wind load (Jordan Building Code)')}</td>
                    <td className="py-2.5 px-3 font-mono-num font-bold whitespace-nowrap">{Math.round(boq.structureJod).toLocaleString()}</td>
                  </tr>
                  <tr className="bg-slate-50/50">
                    <td className="py-2.5 px-3 font-bold text-slate-900">{t('الكوابل والحمايات (BOS)', 'Cables & Protection (BOS)')}</td>
                    <td className="py-2.5 px-3 text-slate-600">{boq.cfg.cableSpecAr}</td>
                    <td className="py-2.5 px-3 font-mono-num font-bold whitespace-nowrap">{Math.round(boq.bosJod).toLocaleString()}</td>
                  </tr>
                  <tr className="bg-amber-50/70 font-extrabold text-slate-900">
                    <td className="py-2.5 px-3">{t('إجمالي المكونات الأساسية فقط', 'Core Hardware Subtotal Only')}</td>
                    <td className="py-2.5 px-3 font-mono-num">{boq.hardwarePerWp.toFixed(2)} {t('د.أ/Wp', 'JOD/Wp')}</td>
                    <td className="py-2.5 px-3 font-mono-num">{Math.round(boq.hardwareSubtotalJod).toLocaleString()}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-bold text-slate-900">{t('التركيب والهامش والتشغيل (مقاول EMRC مرخص)', 'EPC Installation, Margin & Commissioning')}</td>
                    <td className="py-2.5 px-3 text-slate-600">{t('تنفيذ، فحوصات IEC 62446-1، مخططات SLD، وإدارة الضمان', 'Installation, IEC 62446-1 tests, SLD & warranty')}</td>
                    <td className="py-2.5 px-3 font-mono-num font-bold whitespace-nowrap">{Math.round(boq.epcLaborMarginJod).toLocaleString()}</td>
                  </tr>
                  {includeTaxAndFees && (
                    <tr className="bg-slate-50/50">
                      <td className="py-2.5 px-3 font-bold text-slate-900">{t('شهادة إنشائية + ترقية عداد/ربط أولي', 'Structural Cert + Utility Meter Fees')}</td>
                      <td className="py-2.5 px-3 text-slate-600">{t('تقديرات غير شاملة لتدعيم الأسقف أو محولات الجهد المتوسط', 'Excludes roof reinforcement or MV grid upgrades')}</td>
                      <td className="py-2.5 px-3 font-mono-num font-bold whitespace-nowrap">{Math.round(boq.engineeringAndUtilityJod).toLocaleString()}</td>
                    </tr>
                  )}
                  <tr className="bg-slate-900 text-white font-extrabold">
                    <td className="py-3 px-3">{t('التقدير الكلي الاسترشادي (تسليم مفتاح مرخص)', 'Indicative Turnkey Total')}</td>
                    <td className="py-3 px-3 font-mono-num text-amber-300">{boq.totalPerWp.toFixed(2)} {t('د.أ/Wp', 'JOD/Wp')}</td>
                    <td className="py-3 px-3 font-mono-num text-amber-300">{Math.round(boq.totalEstimatedJod).toLocaleString()} {t('د.أ', 'JOD')}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3.5 leading-relaxed">
              <strong className="text-slate-900">{t('ملاحظة شفافية الأسعار:', 'Pricing Transparency Note:')}</strong>{' '}
              {t(
                'أي رقم تقديري قريب من 0.55 د.أ/واط (مثل 3,850 د.أ لنظام 7 كيلوواط) يعكس المكونات الأساسية فقط (Excl. VAT & Full Installation)، وقد لا يشمل الهياكل/القواطع الكاملة أو كابلات XLPO/H1Z2Z2-K أو هامش المقاول المرخص أو الاستشارات أو الضرائب أو رسوم ترقية العداد والربط. لا تُنطبق صفة BNEF Tier 1 إلا على مصنّعي الألواح الشمسية فقط.',
                'Indicative benchmarks near 0.55 JOD/Wp (e.g., 3,850 JOD for 7 kWp) reflect base equipment only (Excl. VAT & Full Installation) and may exclude mounting/protection upgrades, H1Z2Z2-K cables, licensed EPC margin, engineering fees, taxes, or meter upgrades. BNEF Tier 1 applies strictly to PV module manufacturers.'
              )}
            </div>
          </div>
        )}

        {/* TAB 3: Authorized Local Agent & Warranty Verification Guide */}
        {activeTab === 'agents' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 space-y-5">
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 text-xs text-amber-950 flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <div className="font-extrabold text-slate-900">
                  {t('قاعدة حماية المستهلك في الضمان داخل الأردن', 'Consumer Protection Rule for Solar Warranties in Jordan')}
                </div>
                <p className="leading-relaxed">
                  {t(
                    'الضمان الفعلي لا قيمة له إذا كان مجرد ورقة من شركة التركيب وحدها (التي قد تتوقف عن العمل لاحقاً). يجب اشتراط ضمان صادر أو مصادق عليه من "الوكيل المحلي المعتمد" للمصنّع في الأردن مع إثبات الرقم التسلسلي. ولأن عقود الوكالات الرسمية تتجدد وتُحدّث دورياً، لا ندرج أرقام هواتف أو أسماء موزعين غير مؤكدين؛ تحقق دائماً من قائمة الوكلاء الحالية على موقع المصنّع الرسمي قبل التوقيع.',
                    'A warranty paper issued solely by an installer has weak protection if the installer closes. Require a warranty backed by the manufacturer’s Authorized Local Agent in Jordan verified via serial number. Because official distributor contracts change over time, we never list unverified agent phone numbers—always confirm via the brand’s official portal before signing.'
                  )}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-slate-900 text-white">
                  <tr>
                    <th className={`py-2.5 px-3 font-bold ${textAlign}`}>{t('العلامة التجارية', 'Brand')}</th>
                    <th className={`py-2.5 px-3 font-bold ${textAlign}`}>{t('التصنيف الصحيح والمعيار', 'Correct Classification & Standard')}</th>
                    <th className={`py-2.5 px-3 font-bold ${textAlign}`}>{t('كيف تتحقق من الوكيل والضمان؟', 'How to Verify Agent & Warranty')}</th>
                    <th className={`py-2.5 px-3 font-bold ${textAlign}`}>{t('الموقع الرسمي', 'Official Portal')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {BRAND_VERIFICATION_GUIDE.map((row) => (
                    <tr key={row.brand} className="even:bg-slate-50/50">
                      <td className="py-3 px-3 font-extrabold text-slate-900 whitespace-nowrap">{row.brand}</td>
                      <td className="py-3 px-3 text-slate-700">{t(row.standardNoteAr, row.standardNoteEn)}</td>
                      <td className="py-3 px-3 text-slate-600">{t(row.verifyMethodAr, row.verifyMethodEn)}</td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <a
                          href={row.officialUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-amber-800 hover:underline underline-offset-4 font-bold"
                        >
                          <span>{t('الموقع الرسمي', 'Official')}</span>
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: Subsidized Tariff vs JREEEF Support, Phase Rules & C&I Behind-the-Meter / Wheeling / PPA */}
        {activeTab === 'regulatory' && (
          <div className="space-y-5">
            {/* Subsidized vs Unsubsidized & JREEEF */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
              <h2 className="font-display text-lg font-extrabold text-slate-900">
                {t('التمييز الدقيق: التعرفة المنزلية المدعومة مقابل دعم صندوق تشجيع الطاقة المتجددة (JREEEF)', 'Tariff Subsidy vs. JREEEF Solar Grant Eligibility')}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
                  <div className="font-extrabold text-slate-900">{t('التعرفة الكهربائية (مدعوم vs غير مدعوم)', 'Electricity Tariff (Subsidized vs Unsubsidized)')}</div>
                  <p className="text-slate-600 leading-relaxed">
                    {t(
                      'الشريحة المنزلية المدعومة تنطبق على الحسابات المسجلة كمستفيدة من الدعم الحكومي (50 / 100 / 200 فلس حسب الاستهلاك الشهري)، بينما الحساب غير المدعوم يدفع تعرفة أعلى ثابتة الشرائح. هذا تصنيف لفاتورة الكهرباء وليس منحة لتركيب الألواح.',
                      'Subsidized residential tariffs apply to government-eligible electricity accounts (tiered 50/100/200 fils), while unsubsidized accounts pay higher flat tiers. This describes your utility bill—not a solar installation grant.'
                    )}
                  </p>
                </div>
                <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 space-y-2">
                  <div className="font-extrabold text-amber-950">{t('دعم الطاقة المتجددة (وزارة الطاقة / JREEEF)', 'Solar Support (MEMR / JREEEF Programs)')}</div>
                  <p className="text-slate-700 leading-relaxed">
                    {t(
                      'تُدار منح/دعم تركيب الأنظمة المنزلية عبر وزارة الطاقة والثروة المعدنية وصندوق تشجيع الطاقة المتجددة وترشيد الطاقة (JREEEF) وفق جولات محددة. تخضع الأهلية لسقف استهلاك وقدرة، معايير دخل/ملكية عقار، المحافظات المشمولة، ونسبة دعم متغيرة حسب التعميم الرسمي النافذ (تحقق من إعلان JREEEF الحالي قبل التخطيط المالي).',
                      'Residential solar grants are managed by MEMR and the Jordan Renewable Energy & Energy Efficiency Fund (JREEEF) through periodic rounds. Eligibility depends on consumption/capacity caps, income/ownership rules, eligible governorates, and varying subsidy rates—verify the active official JREEEF circular before budgeting.'
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* Phase Constraints */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1.5">
                  <h3 className="font-display text-base font-extrabold text-slate-900">
                    {t('قيود الفازات وتوازن الأحمال (أحادي vs ثلاثي الفازات)', 'Single-Phase vs. Three-Phase & Load Balancing Rules')}
                  </h3>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {t(
                      'الأنظمة أحادية الفاز (1-Phase) مسموحة حتى حد أقصى للقدرة (عادة 5–6 كيلوواط وفق تعميم هيئة تنظيم قطاع الطاقة والمعادن EMRC وشركة التوزيع الحالي)، وما يتجاوز ذلك يتطلب نظاماً ثلاثي الفازات (3-Phase) مع موافقة فنية على توازن الأحمال (Load Balancing) بين الفازات كشرط ربط إلزامي.',
                      'Single-phase (1-Phase) grid-tied PV systems are capped (typically 5–6 kW per current EMRC and utility circulars). Anything above requires a three-phase (3-Phase) system and technical approval on load balancing across phases.'
                    )}
                  </p>
                </div>
              </div>
            </div>

            {/* C&I Behind-the-Meter, Wheeling & PPA */}
            <div className="bg-slate-900 text-white rounded-2xl p-5 sm:p-6 space-y-4">
              <h3 className="font-display text-lg font-extrabold text-amber-300">
                {t('حلول القطاع التجاري والصناعي (C&I): ما وراء العداد · نقل الطاقة (Wheeling) · PPA', 'Commercial & Industrial (C&I): Behind-the-Meter · Wheeling · PPA')}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 space-y-1.5">
                  <div className="font-extrabold text-white">{t('ما وراء العداد (Behind-the-Meter)', 'Behind-the-Meter (On-Site)')}</div>
                  <p className="text-slate-300 leading-relaxed">
                    {t(
                      'تركيب المحطة داخل موقع المصنع أو المنشأة لتغطية الاستهلاك النهاري مباشرة وتخفيف الحمل الأقصى دون الاعتماد على تصدير الفائض.',
                      'On-site PV tied to the facility load to displace daytime grid demand and trim peak exposure.'
                    )}
                  </p>
                </div>
                <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 space-y-1.5">
                  <div className="font-extrabold text-white">{t('نقل الطاقة (Wheeling)', 'Wheeling Mechanism')}</div>
                  <p className="text-slate-300 leading-relaxed">
                    {t(
                      'إنشاء محطة شمسية في موقع خارجي متاح (أرض أوسع/إشعاع أعلى) ونقل الطاقة المنتجة عبر شبكة التوزيع أو النقل إلى منشآت الشركة مع دفع بدل استخدام الشبكة وفق تعليمات EMRC.',
                      'Generating solar energy at an off-site location and wheeling it via utility grid to industrial facilities, subject to EMRC grid-wheeling fees.'
                    )}
                  </p>
                </div>
                <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 space-y-1.5">
                  <div className="font-extrabold text-white">{t('اتفاقيات شراء الطاقة (PPA)', 'Power Purchase Agreements (PPA)')}</div>
                  <p className="text-slate-300 leading-relaxed">
                    {t(
                      'تمويل وبناء المحطة من مستثمر خارجي دون عبء رأسمالي مباشر على المصنع، مقابل شراء الكيلوواط ساعة بسعر متفق عليه أقل من تعرفة الشبكة لعدة سنوات.',
                      'Third-party financed PV where the factory buys generated kWh at a contracted tariff without upfront CAPEX.'
                    )}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to="/visitor/commercial"
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 px-4 py-2 rounded-xl"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>{t('فتح حاسبة القطاع التجاري', 'Open Commercial Calculator')}</span>
                </Link>
                <Link
                  to="/visitor/industrial"
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-white bg-slate-700 hover:bg-slate-600 px-4 py-2 rounded-xl"
                >
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>{t('فتح حاسبة القطاع الصناعي', 'Open Industrial Calculator')}</span>
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* Legal & Engineering Disclaimer */}
        <div className="bg-amber-50/80 border border-amber-300 rounded-2xl p-4 sm:p-5 text-xs text-amber-950 leading-relaxed">
          <div className="font-extrabold text-slate-900 mb-1">
            {t('إخلاء مسؤولية قانوني وهندسي', 'Legal & Engineering Disclaimer')}
          </div>
          {t(MANDATORY_ENGINEERING_DISCLAIMER_AR, MANDATORY_ENGINEERING_DISCLAIMER_EN)}
        </div>
      </div>

      {/* Printable Summary Modal */}
      {showPrintModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4 overflow-y-auto print:bg-white print:p-0">
          <div
            dir={dir}
            className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-4 border border-slate-200 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 print:hidden">
              <h3 className="font-display text-base font-extrabold text-slate-900">
                {t('معاينة طباعة التقرير (PDF)', 'Printable Summary Preview (PDF)')}
              </h3>
              <button
                type="button"
                onClick={() => setShowPrintModal(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-800">
              <div className="font-display text-lg font-extrabold text-slate-900">
                {t('شمسنا الأردن (engpvjo.com) — ملخص أدوات حماية المستهلك والتنظيم', 'Shamsna Jordan — Consumer Protection & Regulatory Summary')}
              </div>
              <div className="grid grid-cols-2 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3">
                <div>
                  <div className="text-slate-500">{t('التسوية السنوية (صافي الفوترة)', 'Net Billing Annual Savings')}</div>
                  <div className="font-mono-num font-extrabold text-slate-900">
                    {Math.round(settlement.annualNetSavingsJod).toLocaleString()} {t('د.أ/سنة', 'JOD/yr')}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">{t('تقدير BOQ الكلي', 'BOQ Turnkey Estimate')} ({boqKwp} kWp)</div>
                  <div className="font-mono-num font-extrabold text-slate-900">
                    {Math.round(boq.totalEstimatedJod).toLocaleString()} {t('د.أ', 'JOD')} ({boq.totalPerWp.toFixed(2)} JOD/Wp)
                  </div>
                </div>
              </div>
              <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-[11px] leading-relaxed text-amber-950">
                <strong>{t('إخلاء مسؤولية إلزامي:', 'Mandatory Disclaimer:')}</strong>{' '}
                {t(MANDATORY_ENGINEERING_DISCLAIMER_AR, MANDATORY_ENGINEERING_DISCLAIMER_EN)}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl cursor-pointer"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span>{t('طباعة / حفظ كـ PDF', 'Print / Save PDF')}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default JordanConsumerToolsPage;
