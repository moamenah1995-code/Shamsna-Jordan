import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FileWarning,
  Printer,
  RotateCcw,
  Scale,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  MANDATORY_ENGINEERING_DISCLAIMER_AR,
  MANDATORY_ENGINEERING_DISCLAIMER_EN,
  NEPCO_GRID_COMPLIANCE_ITEMS_AR,
  SHADING_3D_WARNING_AR,
  SHADING_3D_WARNING_EN,
} from '../constants/engineeringDisclaimer';
import { useLanguage } from '../context/LanguageContext';

interface ChecklistItem {
  id: string;
  category: 'electrical' | 'structural' | 'commissioning';
  titleAr: string;
  titleEn: string;
  specAr: string;
  specEn: string;
  standardRef: string;
}

const TECHNICAL_CHECKLIST: ChecklistItem[] = [
  {
    id: 'dc_ac_spd',
    category: 'electrical',
    titleAr: 'مانعات زيادة الجهد والصواعق (DC & AC SPD)',
    titleEn: 'Surge Protection Devices (DC & AC SPD Type II)',
    specAr: 'تركيب SPD Type II بجهد مناسب على جانبي DC (≥1000V) وAC (400V) مع ربط مباشر بمسار التأريض بأقصر طول ممكن.',
    specEn: 'Install Type II SPDs rated for DC (≥1000V) and AC (400V) with shortest possible bonding path to earth.',
    standardRef: 'IEC 61643',
  },
  {
    id: 'isolators_fuses',
    category: 'electrical',
    titleAr: 'القواطع والعوازل والفيوزات (Isolators & gPV Fuses)',
    titleEn: 'DC/AC Isolators & gPV String Fuses',
    specAr: 'عازل DC مخصص لجهد السلاسل، فيوزات gPV لحماية السلاسل المتوازية (>2 سلاسل)، وقاطع AC رباعي/ثنائي معتمد.',
    specEn: 'Rated DC isolator per string, gPV fuses for parallel strings (>2), and compliant AC breaker.',
    standardRef: 'IEC 60947-3',
  },
  {
    id: 'earthing_bonding',
    category: 'electrical',
    titleAr: 'نظام التأريض والربط المتساوي (Earthing & Equipotential Bonding)',
    titleEn: 'Earthing & Equipotential Bonding (< 5Ω)',
    specAr: 'تأريض الهياكل والألواح والعاكس بمقاومة أرضية < 5Ω (يفضل < 2Ω للمشاريع الصناعية) وربط متساوي لمنع الفروق الكامنة.',
    specEn: 'Bond racks, module frames, and inverter chassis to earth (< 5Ω; < 2Ω recommended for industrial sites).',
    standardRef: 'IEC 60364 / NEC 690',
  },
  {
    id: 'dc_cable_sizing',
    category: 'electrical',
    titleAr: 'مقاطع الكوابل الشمسية وهبوط الجهد',
    titleEn: 'Solar Cable Sizing & Voltage Drop',
    specAr: 'استخدام كوابل H1Z2Z2-K / XLPO مقاومة للأشعة فوق البنفسجية (6mm² كحد أدنى للمسافات >25م) بفاقد هبوط جهد DC ≤ 1.5–2% وAC ≤ 1%.',
    specEn: 'Use UV-resistant H1Z2Z2-K / XLPO cables (≥6mm² beyond 25m) keeping DC drop ≤ 1.5–2% and AC ≤ 1%.',
    standardRef: 'EN 50618',
  },
  {
    id: 'wind_load',
    category: 'structural',
    titleAr: 'مقاومة أحمال الرياح حسب المنطقة الجغرافية',
    titleEn: 'Regional Wind Load Structural Rating',
    specAr: 'تصميم الهياكل والأثقال/المراسي وفق سرعة الرياح التصميمية للمحافظة (Wind Pressure = 0.613 × V²)، خصوصاً في المرتفعات والجنوب.',
    specEn: 'Design anchors and ballast using governorate wind speed (Wind Pressure = 0.613 × V²).',
    standardRef: 'Jordan Wind Code / ASCE 7',
  },
  {
    id: 'corrosion_resistance',
    category: 'structural',
    titleAr: 'مقاومة التآكل والملوحة والرطوبة',
    titleEn: 'Corrosion & Marine Salt Resistance',
    specAr: 'هياكل ألمنيوم مؤكسد (Anodized Al 6005-T5) أو فولاذ مجلفن بالغمس الساخن، وبراغي SS304 داخلياً وSS316 في العقبة والأجواء الكيميائية.',
    specEn: 'Anodized Al 6005-T5 or HDG steel with SS304 inland and SS316 fasteners in Aqaba/corrosive zones.',
    standardRef: 'ISO 9223',
  },
  {
    id: 'roof_waterproofing',
    category: 'structural',
    titleAr: 'العزل المائي وسلامة السطح الإنشائية',
    titleEn: 'Roof Waterproofing & Structural Integrity',
    specAr: 'اعتماد أنظمة الأوزان (Ballast) للأسطح المعزولة بالرول/الزفتة عند الإمكان، ومعالجة نقاط التثبيت بسليكون/إيبوكسي مائي لمنع التسريب.',
    specEn: 'Prefer ballasted mounts on bitumen membranes; waterproof all anchor penetrations thoroughly.',
    standardRef: 'Structural Audit',
  },
  {
    id: 'row_spacing_ventilation',
    category: 'structural',
    titleAr: 'ممرات الصيانة والتهوية الخلفية للألواح',
    titleEn: 'Maintenance Walkways & Rear Ventilation',
    specAr: 'ترك فراغات بين الصفوف لتجنب الظلال الذاتية وتأمين تهوية خلفية كافية لتقليل خسائر الحرارة ومخاطر الألواح الملتصقة بالصاج.',
    specEn: 'Maintain inter-row clearance to prevent shading and ensure rear airflow to limit heat losses.',
    standardRef: 'Best Practice',
  },
  {
    id: 'ir_test',
    category: 'commissioning',
    titleAr: 'فحص مقاومة العزل (Insulation Resistance Test)',
    titleEn: 'Insulation Resistance Test (≥ 1 MΩ @ 1000V DC)',
    specAr: 'قياس العزل بين (+ و الأرض) و(− و الأرض) لكل سلسلة بجهاز Megger عند جهد اختبار 1000V DC والتأكد من تجاوز القيمة 1 MΩ.',
    specEn: 'Megger test (+ to Earth) and (− to Earth) per string at 1000V DC; minimum acceptable value is 1 MΩ.',
    standardRef: 'IEC 62446-1 (≥ 1 MΩ)',
  },
  {
    id: 'voc_isc_test',
    category: 'commissioning',
    titleAr: 'فحص جهد الدائرة المفتوحة (Voc) وتيار القصر (Isc)',
    titleEn: 'Open Circuit Voltage (Voc) & Isc Verification',
    specAr: 'قياس Voc لكل سلسلة والتحقق من مطابقته للقيمة النظرية المصححة بدرجة حرارة الخلية (±5%) والتحقق من صحة القطبية (Polarity).',
    specEn: 'Verify measured string Voc matches temperature-corrected expected value (±5%) and confirm polarity.',
    standardRef: 'IEC 62446-1',
  },
  {
    id: 'thermal_imaging',
    category: 'commissioning',
    titleAr: 'التصوير الحراري بالأشعة تحت الحمراء (Thermal Imaging)',
    titleEn: 'Infrared Thermal Imaging (IR Scan)',
    specAr: 'مسح حراري للألواح وعلب التجميع والقواطع ووصلات MC4 تحت إشعاع ≥ 600 W/m² لكشف النقاط الساخنة (Hotspots) والوصلات المرتخية.',
    specEn: 'Scan modules, combiner boxes, breakers, and MC4 connectors above 600 W/m² to detect hotspots early.',
    standardRef: 'IEC TS 62446-3',
  },
  {
    id: 'anti_islanding',
    category: 'commissioning',
    titleAr: 'اختبار الفصل التلقائي وحماية الشبكة (Anti-Islanding)',
    titleEn: 'Anti-Islanding & Grid Protection Test',
    specAr: 'التحقق من توقف العاكس عن التصدير فوراً عند فصل مصدر شركة التوزيع وتوثيق إعدادات التردد والجهد المعتمدة محلياً.',
    specEn: 'Confirm inverter disconnects immediately on utility loss and log local voltage/frequency setpoints.',
    standardRef: 'IEC 62116 / JEPCO-IDECO-EDCO',
  },
];

const CATEGORY_META = {
  electrical: {
    labelAr: 'الحماية الكهربائية',
    labelEn: 'Electrical Protection',
    icon: ShieldCheck,
  },
  structural: {
    labelAr: 'السلامة الإنشائية والبيئية',
    labelEn: 'Structural & Environmental',
    icon: Wrench,
  },
  commissioning: {
    labelAr: 'اختبارات التشغيل والتسليم (Commissioning)',
    labelEn: 'Commissioning Tests',
    icon: ClipboardCheck,
  },
} as const;

const STORAGE_KEY = 'shams_commissioning_checklist_v1';

interface SavedCommissioningState {
  checkedIds: string[];
  projectName: string;
  siteLocation: string;
  systemKwp: string;
  engineerName: string;
  inspectionDate: string;
}

const DEFAULT_STATE: SavedCommissioningState = {
  checkedIds: ['dc_ac_spd', 'earthing_bonding', 'ir_test', 'voc_isc_test'],
  projectName: '',
  siteLocation: '',
  systemKwp: '',
  engineerName: 'م. مؤمنة أحمد العليمات',
  inspectionDate: new Date().toISOString().slice(0, 10),
};

function loadSavedState(): SavedCommissioningState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<SavedCommissioningState>;
    return {
      ...DEFAULT_STATE,
      ...parsed,
      checkedIds: Array.isArray(parsed.checkedIds) ? parsed.checkedIds : DEFAULT_STATE.checkedIds,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

interface RegulatoryAndCommissioningSectionProps {
  standalonePage?: boolean;
  onBackHome?: () => void;
  compact?: boolean;
}

export const RegulatoryAndCommissioningSection: React.FC<
  RegulatoryAndCommissioningSectionProps
> = ({ standalonePage = false, onBackHome, compact = false }) => {
  const { t, dir, isEn } = useLanguage();
  const [state, setState] = useState<SavedCommissioningState>(loadSavedState);
  const [activeCategory, setActiveCategory] = useState<
    'all' | 'electrical' | 'structural' | 'commissioning'
  >('all');
  const [showPdfModal, setShowPdfModal] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage restrictions
    }
  }, [state]);

  const toggleItem = (id: string) => {
    setState((prev) => ({
      ...prev,
      checkedIds: prev.checkedIds.includes(id)
        ? prev.checkedIds.filter((item) => item !== id)
        : [...prev.checkedIds, id],
    }));
  };

  const resetChecklist = () => {
    setState({ ...DEFAULT_STATE, checkedIds: [] });
  };

  const filteredItems = useMemo(
    () =>
      activeCategory === 'all'
        ? TECHNICAL_CHECKLIST
        : TECHNICAL_CHECKLIST.filter((i) => i.category === activeCategory),
    [activeCategory]
  );

  const progressPct = Math.round((state.checkedIds.length / TECHNICAL_CHECKLIST.length) * 100);

  const body = (
    <div className="space-y-8">
      {/* 1. Jordan Regulatory Comparison: Net Billing vs Legacy Net Metering */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800">
              <Scale className="w-4 h-4" aria-hidden="true" />
              <span>
                {t(
                  'الإطار التنظيمي للربط الكهربائي في الأردن (EMRC / JEPCO / IDECO / EDCO)',
                  'Jordan Grid-Connection Regulatory Framework (EMRC / JEPCO / IDECO / EDCO)'
                )}
              </span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
              {t(
                'التمييز الدقيق بين نظام صافي الفوترة (الساري) وصافي القياس (السابق)',
                'Net Billing (Current) vs. Legacy Net Metering (Historical)'
              )}
            </h2>
          </div>
          <span className="text-[11px] font-bold text-slate-600 bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1">
            {t('آخر مراجعة تنظيمية: ديسمبر 2026', 'Last regulatory review: Dec 2026')}
          </span>
        </div>

        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
          {t(
            'لا يجوز الخلط بين النظامين في دراسات الجدوى المالية؛ إذ يؤثر كل نظام بصورة جوهرية على قيمة الفائض المُصدَّر للشبكة وفترة استرداد رأس المال:',
            'These two schemes must never be conflated in feasibility studies—they fundamentally change export credit value and payback period:'
          )}
        </p>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className={`w-full ${isEn ? 'text-left' : 'text-right'} text-xs sm:text-sm border-collapse min-w-[620px]`}>
            <thead>
              <tr className="bg-slate-900 text-white">
                <th className="py-3 px-4 font-bold">{t('وجه المقارنة', 'Criteria')}</th>
                <th className="py-3 px-4 font-bold text-amber-300">
                  {t(
                    'صافي الفوترة (Net Billing) — النظام الساري حالياً',
                    'Net Billing — Current Active Scheme'
                  )}
                </th>
                <th className="py-3 px-4 font-bold text-slate-300">
                  {t(
                    'صافي القياس (Net Metering) — النظام السابق / التاريخي',
                    'Net Metering — Legacy / Historical Scheme'
                  )}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              <tr>
                <td className="py-3 px-4 font-bold text-slate-900 bg-slate-50">
                  {t('حالة التقديم للطلبات الجديدة', 'New Applications Status')}
                </td>
                <td className="py-3 px-4 text-emerald-800 font-bold">
                  {t(
                    'ساري ومعتمد للطلبات الجديدة وفق تعليمات هيئة تنظيم قطاع الطاقة والمعادن (EMRC).',
                    'Active and required for new grid-tied applications under EMRC regulations.'
                  )}
                </td>
                <td className="py-3 px-4 text-slate-600">
                  {t(
                    'متوقف للطلبات الجديدة؛ يقتصر على المشاريع القديمة المرتبطة باتفاقيات سابقة.',
                    'Closed to new applications; applies only to grandfathered legacy contracts.'
                  )}
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-bold text-slate-900 bg-slate-50">
                  {t('آلية احتساب الطاقة الفائضة', 'Surplus Energy Accounting')}
                </td>
                <td className="py-3 px-4 text-slate-800">
                  {t(
                    'مقاصة مالية: يُحتسب الاستهلاك النهاري المباشر لتوفير سعر الشريحة، بينما يُباع الفائض للشبكة بتعرفة شراء محددة (فلس/kWh) وتُخصم قيمته من الفاتورة.',
                    'Monetary settlement: self-consumed daytime PV offsets retail tariff; exported surplus is credited at the approved export rate (fils/kWh).'
                  )}
                </td>
                <td className="py-3 px-4 text-slate-600">
                  {t(
                    'مقاصة كمية (1:1 kWh): كل كيلوواط ساعة مُصدَّر يُخصم من كيلوواط ساعة مستهلك خلال فترة التدوير.',
                    'Volumetric 1:1 kWh credit: each exported kWh offsets one imported kWh during rollover.'
                  )}
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-bold text-slate-900 bg-slate-50">
                  {t('أهمية الاستهلاك الذاتي النهاري (SCF)', 'Daytime Self-Consumption (SCF)')}
                </td>
                <td className="py-3 px-4 text-slate-800">
                  {t(
                    'حاسمة جداً — كلما ارتفع التطابق مع ساعات الشمس تحسّنت فترة الاسترداد وتقليل أثر فرق التعرفة.',
                    'Critical — higher alignment with solar hours directly improves payback and avoids export rate spread.'
                  )}
                </td>
                <td className="py-3 px-4 text-slate-600">
                  {t(
                    'منخفضة الأثر مالياً مقارنة بصافي الفوترة لوجود رصيد كمي متكافئ.',
                    'Lower financial sensitivity compared to Net Billing.'
                  )}
                </td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-bold text-slate-900 bg-slate-50">
                  {t('المشاريع التجارية والصناعية (C&I)', 'Commercial & Industrial (C&I)')}
                </td>
                <td className="py-3 px-4 text-slate-800">
                  {t(
                    'تخضع لدراسة ملف الأحمال (Load Profile) من عداد ذكي، وموافقات شبكة متقدمة للمشاريع > 500 kW / > 1 MW لدى JEPCO أو IDECO أو EDCO.',
                    'Requires smart-meter Load Profile study and advanced grid studies (>500 kW / >1 MW) with JEPCO, IDECO, or EDCO.'
                  )}
                </td>
                <td className="py-3 px-4 text-slate-600">
                  {t(
                    'خاضعة لشروط العقود الموقعة سابقاً فقط ولا تنطبق على التوسعات الجديدة.',
                    'Governed solely by legacy signed contracts; not applicable to new expansions.'
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Tariff Update & Pre-Feasibility Disclaimer */}
        <div className="bg-amber-50/70 border border-amber-300 rounded-xl p-4 sm:p-5 space-y-2 text-xs text-amber-950">
          <div className="flex items-center gap-2 font-extrabold text-amber-950">
            <FileWarning className="w-4 h-4 text-amber-800 shrink-0" aria-hidden="true" />
            <span>
              {t(
                'تنويه تنظيمي وإخلاء مسؤولية هندسية (Pre-Feasibility Study)',
                'Regulatory Notice & Engineering Pre-Feasibility Disclaimer'
              )}
            </span>
          </div>
          <p className="leading-relaxed">
            {t(
              'التعرفات، رسوم الترقية (مثل التحويل من 1 فاز إلى 3 فاز)، وأسعار شراء الفائض أو بدلات عبور الشبكة (Wheeling) قابلة للتحديث بموجب قرارات هيئة تنظيم قطاع الطاقة والمعادن (EMRC) وشركات التوزيع (JEPCO، IDECO، EDCO).',
              'Tariffs, 1-phase to 3-phase upgrade fees, export rates, and wheeling charges are subject to updates by EMRC and local utilities (JEPCO, IDECO, EDCO).'
            )}
          </p>
          <p className="leading-relaxed">
            {t(
              'تُعدّ مخرجات المنصة دراسة جدوى أولية ولا تغني عن الكشف الميداني المعتمد من مهندس مسجل في نقابة المهندسين الأردنيين، أو دراسة ملف الأحمال بالعداد الذكي (للمنشآت التجارية والصناعية)، أو الفحص الإنشائي ودراسات الشبكة الرسمية للمشاريع الكبرى.',
              'Platform outputs represent a pre-feasibility study and do not replace certified site inspection, smart-meter Load Profile study (C&I), structural audit, or formal utility grid studies.'
            )}
          </p>
          <p className="leading-relaxed pt-1 border-t border-amber-200/80">
            <strong>{t('تصحيح مصطلحي (Tier 1):', 'Terminology Clarification (Tier 1):')}</strong>{' '}
            {t(
              'تصنيف BloombergNEF Tier 1 هو تصنيف ملاءة مالية يُنطبق حصراً على مصنّعي الألواح الشمسية (Module Manufacturers) ولا يُطلق أبداً على البطاريات أو العواكس. يُقيّم اختيار البطاريات بشهادات السلامة الدولية (IEC 62619 و UL 1973)، والألواح بشهادات (IEC 61215 و IEC 61730)، والعواكس بإدراجها في قائمة شركة الكهرباء الوطنية (NEPCO Approved Inverters List).',
              'BloombergNEF Tier 1 is a financial bankability classification applying exclusively to PV module manufacturers—never to batteries or inverters. Evaluate batteries via IEC 62619 / UL 1973 safety standards, modules via IEC 61215 / IEC 61730, and inverters via the NEPCO Approved Inverters List.'
            )}
          </p>
        </div>

        {/* NEPCO Grid Code & Structural Compliance Box */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2 font-extrabold text-slate-900">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>
              {t(
                'متطلبات الامتثال لكود الشبكة الأردني (NEPCO Grid Code) وكود الأبنية',
                'NEPCO Grid Code & Jordan Building Code Compliance'
              )}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {NEPCO_GRID_COMPLIANCE_ITEMS_AR.map((item) => (
              <div
                key={item.titleAr}
                className="bg-white border border-slate-200 rounded-lg p-3 space-y-1"
              >
                <div className="font-bold text-slate-900">{item.titleAr}</div>
                <p className="text-slate-600 leading-relaxed">{item.detailAr}</p>
              </div>
            ))}
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex items-start gap-2 text-amber-950">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <strong>{t('تحذير التظليل الجزئي: ', '3D Shading Warning: ')}</strong>
              {t(SHADING_3D_WARNING_AR, SHADING_3D_WARNING_EN)}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Technical Standards & Field Commissioning Checklist with Auto-Save & PDF Export */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
              <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
              <span>
                {t(
                  'قائمة التحقق الميداني المعتمدة · حفظ تلقائي',
                  'Field Commissioning Checklist · Auto-Saved'
                )}
              </span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
              {t(
                'معايير السلامة الفنية واختبارات التشغيل والتسليم (Commissioning)',
                'Technical Safety Standards & Commissioning Tests'
              )}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              {t(
                'تُحفظ اختياراتك تلقائياً داخل متصفحك، ويمكنك تصدير محضر فحص وتسليم جاهز للطباعة (PDF).',
                'Your checked items save automatically in your browser and export to a printable PDF handover sheet.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="space-y-1 min-w-[140px]">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-600">{t('الجاهزية', 'Readiness')}</span>
                <span dir="ltr" className="font-mono-num text-slate-900 tabular-nums">
                  {state.checkedIds.length}/{TECHNICAL_CHECKLIST.length} ({progressPct}%)
                </span>
              </div>
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                <div
                  className="h-full bg-emerald-600 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowPdfModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-500 text-xs font-extrabold text-slate-950 cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>{t('تصدير محضر الفحص PDF', 'Export Handover PDF')}</span>
            </button>
          </div>
        </div>

        {/* Category Filter Tabs & Reset */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'all', labelAr: `الكل (${TECHNICAL_CHECKLIST.length})`, labelEn: `All (${TECHNICAL_CHECKLIST.length})` },
                { id: 'electrical', labelAr: 'الحماية الكهربائية (4)', labelEn: 'Electrical (4)' },
                { id: 'structural', labelAr: 'الإنشائية والطقس (4)', labelEn: 'Structural (4)' },
                { id: 'commissioning', labelAr: 'اختبارات التشغيل (4)', labelEn: 'Commissioning (4)' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveCategory(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  activeCategory === tab.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400'
                }`}
              >
                {t(tab.labelAr, tab.labelEn)}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={resetChecklist}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-rose-700 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t('إعادة ضبط القائمة', 'Clear Checklist')}</span>
          </button>
        </div>

        {/* Checklist Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredItems.map((item) => {
            const checked = state.checkedIds.includes(item.id);
            const meta = CATEGORY_META[item.category];
            const Icon = meta.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleItem(item.id)}
                className={`${isEn ? 'text-left' : 'text-right'} rounded-xl p-4 border transition-colors cursor-pointer flex items-start gap-3 ${
                  checked
                    ? 'bg-emerald-50/50 border-emerald-300'
                    : 'bg-slate-50/70 border-slate-200 hover:border-slate-400'
                }`}
              >
                <div
                  className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                    checked
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-white border-slate-300 text-transparent'
                  }`}
                  aria-hidden="true"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </div>
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-extrabold text-slate-900">
                      {t(item.titleAr, item.titleEn)}
                    </span>
                    <span
                      dir="ltr"
                      className="font-mono-num text-[10px] font-bold text-slate-600 bg-white border border-slate-200 rounded px-1.5 py-0.5"
                    >
                      {item.standardRef}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {t(item.specAr, item.specEn)}
                  </p>
                  <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                    <Icon className="w-3 h-3" aria-hidden="true" />
                    <span>{t(meta.labelAr, meta.labelEn)}</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Highlight on Mandatory Commissioning Triplet */}
        {!compact && (
          <div className="bg-slate-900 text-slate-100 rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1">
              <div dir="ltr" className="font-mono-num text-amber-300 font-bold">
                1. Insulation Resistance &gt; 1 MΩ
              </div>
              <p className="text-slate-300 leading-relaxed">
                {t(
                  'يُنفّذ عند جهد اختبار 1000V DC قبل توصيل السلاسل بالعاكس لاكتشاف أي تلف في عزل الكوابل أو تسرب رطوبة.',
                  'Measured at 1000V DC before inverter energization to detect damaged insulation or moisture ingress.'
                )}
              </p>
            </div>
            <div className="space-y-1">
              <div dir="ltr" className="font-mono-num text-amber-300 font-bold">
                2. Open Circuit Voltage (Voc)
              </div>
              <p className="text-slate-300 leading-relaxed">
                {t(
                  'مطابقة جهد كل سلسلة للقيمة المتوقعة بدرجة حرارة التشغيل لضمان عدد الألواح الصحيح وسلامة توصيلات MC4.',
                  'Confirms string count, polarity, and MC4 continuity against temperature-adjusted expected voltage.'
                )}
              </p>
            </div>
            <div className="space-y-1">
              <div dir="ltr" className="font-mono-num text-amber-300 font-bold">
                3. Thermal Imaging (IR Scan)
              </div>
              <p className="text-slate-300 leading-relaxed">
                {t(
                  'التصوير الحراري أثناء الحمل الكامل هو الوسيلة الوحيدة لاكتشاف النقاط الساخنة والوصلات المرتخية مبكراً قبل تطورها لحريق.',
                  'Full-load IR inspection identifies hotspots and loose connectors early before fire risk develops.'
                )}
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 text-xs text-slate-600">
          <div className="inline-flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
            <span>
              {t(
                'عدم تنفيذ اختبارات التشغيل الثلاثية يُعد سبباً رئيسياً لرفض مطالبات الضمان أو تعثر الربط مع شركة التوزيع.',
                'Skipping these commissioning tests is a common cause of warranty rejection and utility connection delays.'
              )}
            </span>
          </div>
          {!standalonePage && (
            <Link
              to="/standards"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="font-bold text-amber-800 hover:text-slate-950 underline underline-offset-4 whitespace-nowrap"
            >
              {t('فتح الصفحة المستقلة للمعايير ←', 'Open full standards page →')}
            </Link>
          )}
        </div>
      </div>

      {/* Printable A4 Handover & Commissioning PDF Modal */}
      {showPdfModal && (
        <div
          dir={dir}
          className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={t('معاينة محضر الفحص والتسليم PDF', 'Handover PDF Preview')}
        >
          <div className="bg-white rounded-2xl w-full max-w-3xl border border-slate-200 overflow-hidden my-auto">
            <div className="no-print px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-slate-50">
              <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
                {t('محضر فحص وتسليم منظومة طاقة شمسية (PDF)', 'Solar PV Commissioning & Handover Report (PDF)')}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-500 text-xs font-extrabold text-slate-950 cursor-pointer"
                >
                  <Printer className="w-4 h-4" aria-hidden="true" />
                  <span>{t('طباعة / حفظ كـ PDF', 'Print / Save PDF')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowPdfModal(false)}
                  aria-label={t('إغلاق', 'Close')}
                  className="w-8 h-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto text-xs">
              {/* Project Metadata Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
                <label className="space-y-1 block">
                  <span className="font-bold text-slate-700">{t('اسم المشروع / العميل', 'Project / Client')}</span>
                  <input
                    type="text"
                    value={state.projectName}
                    onChange={(e) => setState((p) => ({ ...p, projectName: e.target.value }))}
                    placeholder={t('مثال: مصنع الأمل', 'e.g. Al-Amal Facility')}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="font-bold text-slate-700">{t('الموقع / المحافظة', 'Site / Governorate')}</span>
                  <input
                    type="text"
                    value={state.siteLocation}
                    onChange={(e) => setState((p) => ({ ...p, siteLocation: e.target.value }))}
                    placeholder={t('عمّان - سحاب', 'Amman - Sahab')}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="font-bold text-slate-700">{t('قدرة النظام (kWp)', 'System Capacity (kWp)')}</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={state.systemKwp}
                    onChange={(e) => setState((p) => ({ ...p, systemKwp: e.target.value }))}
                    placeholder="12.2"
                    className="w-full px-2.5 py-1.5 font-mono-num bg-white border border-slate-300 rounded-lg"
                  />
                </label>
                <label className="space-y-1 block">
                  <span className="font-bold text-slate-700">{t('تاريخ الفحص', 'Inspection Date')}</span>
                  <input
                    type="date"
                    dir="ltr"
                    value={state.inspectionDate}
                    onChange={(e) => setState((p) => ({ ...p, inspectionDate: e.target.value }))}
                    className="w-full px-2.5 py-1.5 font-mono-num bg-white border border-slate-300 rounded-lg"
                  />
                </label>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className={`w-full ${isEn ? 'text-left' : 'text-right'} border-collapse`}>
                  <thead>
                    <tr className="bg-slate-900 text-white">
                      <th className="py-2 px-3">{t('البند الفني', 'Inspection Item')}</th>
                      <th className="py-2 px-3">{t('المعيار', 'Standard')}</th>
                      <th className="py-2 px-3 text-center">{t('الحالة', 'Status')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {TECHNICAL_CHECKLIST.map((item) => {
                      const passed = state.checkedIds.includes(item.id);
                      return (
                        <tr key={item.id} className={passed ? 'bg-emerald-50/40' : 'bg-white'}>
                          <td className="py-2 px-3 font-semibold text-slate-900">
                            {t(item.titleAr, item.titleEn)}
                          </td>
                          <td dir="ltr" className="py-2 px-3 font-mono-num text-[11px] text-slate-600">
                            {item.standardRef}
                          </td>
                          <td className="py-2 px-3 text-center font-bold">
                            {passed ? (
                              <span className="text-emerald-700">{t('✓ مطابق', '✓ Pass')}</span>
                            ) : (
                              <span className="text-amber-700">{t('قيد الفحص', 'Pending')}</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-200">
                <div className="space-y-1">
                  <div className="font-bold text-slate-800">{t('المهندس الفاحص / المشرف', 'Inspecting Engineer')}</div>
                  <input
                    type="text"
                    value={state.engineerName}
                    onChange={(e) => setState((p) => ({ ...p, engineerName: e.target.value }))}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg font-semibold"
                  />
                  <div className="pt-4 text-[11px] text-slate-500">
                    {t('التوقيع والختم: _______________________', 'Signature & Stamp: _______________________')}
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="font-bold text-slate-800">{t('ممثل المقاول / المستلم', 'Contractor / Client Representative')}</div>
                  <div className="h-8 border-b border-slate-300" />
                  <div className="pt-4 text-[11px] text-slate-500">
                    {t('التوقيع والتاريخ: ______________________', 'Signature & Date: ______________________')}
                  </div>
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-[10.5px] text-amber-950 leading-relaxed">
                <strong className="text-slate-900 block mb-0.5">
                  {t('إخلاء مسؤولية هندسي:', 'Engineering Disclaimer:')}
                </strong>
                {t(MANDATORY_ENGINEERING_DISCLAIMER_AR, MANDATORY_ENGINEERING_DISCLAIMER_EN)}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (!standalonePage) {
    return body;
  }

  return (
    <section dir={dir} className="py-10 sm:py-14 bg-slate-50 min-h-[75vh]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="space-y-2 border-b border-slate-200 pb-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            {onBackHome ? (
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-1 font-bold text-slate-800 hover:text-amber-700 cursor-pointer"
              >
                {isEn ? (
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{t('الرئيسية', 'Home')}</span>
              </button>
            ) : (
              <Link to="/" className="font-bold text-slate-800 hover:text-amber-700">
                {t('الرئيسية', 'Home')}
              </Link>
            )}
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-bold text-amber-800">
              {t('معايير السلامة والفحص والإطار التنظيمي', 'Safety Standards & Regulatory Framework')}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
            {t(
              'معايير السلامة الفنية، فحوصات التسليم، وتعليمات الربط في الأردن',
              'Technical Safety Standards, Commissioning Tests & Jordan Regulations'
            )}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-3xl leading-relaxed">
            {t(
              'مرجع هندسي واضح يفرّق بين صافي الفوترة (الساري) وصافي القياس (السابق)، ويوثّق متطلبات الحماية والهيكل واختبارات التشغيل المعتمدة (Commissioning).',
              'Clear engineering reference separating active Net Billing from legacy Net Metering, documenting electrical/structural protections and commissioning tests.'
            )}
          </p>
        </div>

        {body}

        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm">
          <div className="space-y-0.5">
            <div className="font-bold text-slate-900">
              {t(
                'هل تحتاج مراجعة هندسية لمشروعك أو قائمة الفحص الميداني؟',
                'Need an engineering review or field commissioning inspection?'
              )}
            </div>
            <div className="text-slate-600">
              {t(
                'إشراف م. مؤمنة أحمد العليمات — نقابة المهندسين الأردنيين · ',
                'Eng. Moameneh Ahmad Al-Oleimat — Jordan Engineers Association · '
              )}
              <span dir="ltr" className="font-mono-num">0770795947</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/methodology"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="px-4 py-2 rounded-xl border border-slate-300 text-slate-800 font-bold hover:border-slate-900 transition-colors"
            >
              {t('المنهجية والافتراضات', 'Methodology & Assumptions')}
            </Link>
            <Link
              to="/contact"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="px-4 py-2 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 transition-colors"
            >
              {t('تواصل هندسي', 'Engineering Contact')}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default RegulatoryAndCommissioningSection;
