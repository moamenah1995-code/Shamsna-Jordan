import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Printer,
  RotateCcw,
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

interface AuditItem {
  id: string;
  severity: 'critical' | 'recommended';
  category: 'modules_inverter' | 'cables_protection' | 'structural_earth' | 'contract_handover';
  titleAr: string;
  titleEn: string;
  detailAr: string;
  detailEn: string;
  riskIfMissingAr: string;
  riskIfMissingEn: string;
  standardRef: string;
  batteryOnly?: boolean;
}

const AUDIT_ITEMS: AuditItem[] = [
  {
    id: 'iec_modules',
    severity: 'critical',
    category: 'modules_inverter',
    titleAr: 'شهادات الألواح الشمسية (IEC 61215 / IEC 61730)',
    titleEn: 'PV Module Certifications (IEC 61215 / IEC 61730)',
    detailAr: 'يجب إرفاق رقم الطراز وتقارير Flash/EL وضمان الأداء الخطي (25–30 سنة). تصنيف BNEF Tier 1 يخص الملاءة المالية لمصنّع اللوح فقط.',
    detailEn: 'Model number, Flash/EL test reports, and linear warranty (25–30 yrs). Note: BNEF Tier 1 is module-manufacturer bankability only.',
    riskIfMissingAr: 'خطر استلام ألواح مقلّدة أو ضعيفة الأداء دون ضمان فعلي.',
    riskIfMissingEn: 'Risk of counterfeit or underperforming panels without enforceable warranty.',
    standardRef: 'IEC 61215 / 61730',
  },
  {
    id: 'nepco_inverter',
    severity: 'critical',
    category: 'modules_inverter',
    titleAr: 'العاكس مدرج في قائمة NEPCO Approved Inverters List',
    titleEn: 'Inverter Listed on NEPCO Approved Inverters List',
    detailAr: 'مع تفعيل حماية الفصل التلقائي من الجزر (Anti-Islanding) والتحكم بالقدرة غير الفعالة للمشاريع > 30 kW.',
    detailEn: 'With Anti-Islanding enabled and Reactive Power control capability for C&I systems > 30 kW.',
    riskIfMissingAr: 'رفض معاملة الربط لدى شركة التوزيع JEPCO / IDECO / EDCO.',
    riskIfMissingEn: 'Guaranteed grid-connection rejection by JEPCO / IDECO / EDCO.',
    standardRef: 'NEPCO Grid Code',
  },
  {
    id: 'battery_safety',
    severity: 'critical',
    category: 'modules_inverter',
    titleAr: 'شهادات سلامة البطاريات (IEC 62619 / UL 1973)',
    titleEn: 'Battery Safety Certificates (IEC 62619 / UL 1973)',
    detailAr: 'للأنظمة الهجينة أو المستقلة فقط: تحديد DoD وتوافق BMS (CAN/RS485). لا يُستخدم مصطلح Tier 1 للبطاريات.',
    detailEn: 'For Hybrid/Off-Grid only: explicit DoD and BMS compatibility (CAN/RS485). Do not accept "Tier 1" claims on batteries.',
    riskIfMissingAr: 'مخاطر حرارية وحريق وفقدان الضمان عند عدم توافق BMS.',
    riskIfMissingEn: 'Thermal/fire hazards and voided warranty due to BMS mismatch.',
    standardRef: 'IEC 62619 / UL 1973',
    batteryOnly: true,
  },
  {
    id: 'dc_cable_h1z2',
    severity: 'critical',
    category: 'cables_protection',
    titleAr: 'كابلات DC من نوع H1Z2Z2-K مقاومة UV (6 مم² فأكثر)',
    titleEn: 'UV-Resistant H1Z2Z2-K DC Cables (≥ 6 mm²)',
    detailAr: 'التحقق من نوع العزل والمقطع ومقاومة الحرارة والشمس وعدم استخدام أسلاك PVC عادية، مع هبوط جهد DC ≤ 1.5–2%.',
    detailEn: 'Verify insulation type, cross-section (≥6mm² long runs), UV rating, and DC voltage drop ≤ 1.5–2%.',
    riskIfMissingAr: 'تشقق العزل وارتفاع الحرارة وفقد طاقة دائم وخطر حريق.',
    riskIfMissingEn: 'Insulation cracking, overheating, permanent energy loss, and fire risk.',
    standardRef: 'EN 50618 / IEC 62930',
  },
  {
    id: 'spd_type2',
    severity: 'critical',
    category: 'cables_protection',
    titleAr: 'مانعات زيادة الجهد SPD Type 2 (DC و AC)',
    titleEn: 'Surge Protection Devices SPD Type 2 (DC & AC)',
    detailAr: 'على جانبي التيار المستمر والمتردد مع ربط مباشر بمسار التأريض.',
    detailEn: 'Installed on both DC and AC sides with shortest bonding path to earth.',
    riskIfMissingAr: 'تلف العاكس أو البطارية عند أول صاعقة أو تذبذب في الشبكة.',
    riskIfMissingEn: 'Inverter or battery burnout during winter surges or grid spikes.',
    standardRef: 'IEC 61643',
  },
  {
    id: 'ac_dc_breakers',
    severity: 'critical',
    category: 'cables_protection',
    titleAr: 'قواطع DC مخصصة وقواطع AC بمنحنيات فصل (B/C/D)',
    titleEn: 'Dedicated DC Isolators & AC Breakers (B/C/D Curves)',
    detailAr: 'منع استخدام قواطع AC على خطوط DC، وتحديد منحنى الفصل المناسب للحمل وقدرة القطع (kA).',
    detailEn: 'Never allow AC breakers on DC lines; specify curve B/C/D and breaking capacity (kA).',
    riskIfMissingAr: 'عدم إخماد القوس الكهربائي (DC Arc) ونشوب حرائق في اللوحة.',
    riskIfMissingEn: 'Failure to extinguish DC arcs causing severe combiner/panel fires.',
    standardRef: 'IEC 60947-2 / 60947-3',
  },
  {
    id: 'wind_load_code',
    severity: 'critical',
    category: 'structural_earth',
    titleAr: 'هيكل مصمم لأحمال رياح 120–150 كم/س (كود الأبنية الأردني)',
    titleEn: 'Wind-Rated Mounting (120–150 km/h — Jordan Code)',
    detailAr: 'ألمنيوم مؤكسد AL6005-T5 أو حديد مجلفن على الساخن / مطلي إيبوكسي، مع فحص إنشائي لأسطح الساندويش بانل.',
    detailEn: 'Anodized AL6005-T5 or HDG/epoxy steel; structural audit required for industrial sandwich panels.',
    riskIfMissingAr: 'تطاير الألواح في العواصف الشتوية أو تسريب/تلف السطح.',
    riskIfMissingEn: 'Panel uplift during winter storms or roof structural damage/leaks.',
    standardRef: 'Jordan Building Code',
  },
  {
    id: 'earthing_5ohm',
    severity: 'critical',
    category: 'structural_earth',
    titleAr: 'نظام تأريض بمقاومة ≤ 5 أوم (أو 10 أوم حسب الشركة)',
    titleEn: 'Earthing System ≤ 5 Ω (or 10 Ω per Utility)',
    detailAr: 'تأريض الهياكل والألواح والعاكس وربط متساوي وقياس المقاومة بجهاز Earth Tester قبل التشغيل.',
    detailEn: 'Bond racks, frames, and inverter chassis with verified Earth Tester reading prior to handover.',
    riskIfMissingAr: 'خطر الصعق الكهربائي ورفض استلام شركة الكهرباء.',
    riskIfMissingEn: 'Electrocution hazard and utility inspection failure.',
    standardRef: 'EMRC / IEC 60364',
  },
  {
    id: 'mc4_crimping',
    severity: 'recommended',
    category: 'cables_protection',
    titleAr: 'موصلات MC4 أصلية متطابقة وكبس معياري',
    titleEn: 'Matching Genuine MC4 Connectors & Proper Crimping',
    detailAr: 'عدم خلط ماركات MC4 مختلفة ورفع الكوابل عن أرضية السطح بعيداً عن تجمع المياه.',
    detailEn: 'Never mix MC4 brands; route cables clear of standing rainwater.',
    riskIfMissingAr: 'نقاط ساخنة (Hotspots) وانصهار الموصلات بعد 1–3 سنوات.',
    riskIfMissingEn: 'Hotspots and melted connectors within 1–3 years of operation.',
    standardRef: 'IEC 62852',
  },
  {
    id: 'shading_and_losses',
    severity: 'recommended',
    category: 'contract_handover',
    titleAr: 'تضمين دراسة الظلال وفقد الغبار والحرارة في العرض',
    titleEn: 'Written Shading, Soiling & Temperature Loss Disclosure',
    detailAr: 'التحقق من أن الإنتاج السنوي الموعود يأخذ بعين الاعتبار الغبار، حرارة صيف الأردن، والتظليل الجزئي (3D).',
    detailEn: 'Ensure promised annual kWh accounts for dust, Jordan summer heat, and 3D shading.',
    riskIfMissingAr: 'توقعات إنتاج مبالغ فيها وفترة استرداد غير واقعية.',
    riskIfMissingEn: 'Inflated energy promises and unrealistic payback expectations.',
    standardRef: 'PVGIS / 3D Shading',
  },
  {
    id: 'commissioning_tests',
    severity: 'recommended',
    category: 'contract_handover',
    titleAr: 'التزام كتابي بفحوصات التشغيل والتسليم (IEC 62446-1)',
    titleEn: 'Written IEC 62446-1 Commissioning Test Commitment',
    detailAr: 'قياس Voc وIsc ومقاومة العزل (≥ 1 MΩ) والتصوير الحراري وتسليم مخطط أحادي الخط (SLD) وضمانات أصلية.',
    detailEn: 'Voc, Isc, Insulation Resistance (≥ 1 MΩ), IR scan, As-Built SLD, and original warranties.',
    riskIfMissingAr: 'صعوبة إثبات العيوب المصنعية أو التعاقدية بعد دفع كامل المبلغ.',
    riskIfMissingEn: 'Hard to prove defects or warranty claims after final payment.',
    standardRef: 'IEC 62446-1',
  },
  {
    id: 'licensed_contractor_emrc',
    severity: 'critical',
    category: 'contract_handover',
    titleAr: 'تنفيذ عبر مقاول مرخص من وزارة الطاقة وهيئة (EMRC)',
    titleEn: 'MEMR & EMRC Licensed Contractor Approval',
    detailAr: 'التحقق من سريان ترخيص المقاول لدى وزارة الطاقة والثروة المعدنية وهيئة تنظيم قطاع الطاقة والمعادن (EMRC) وعدم التعاقد مع جهات غير مرخصة.',
    detailEn: 'Verify active contractor license with MEMR and EMRC; avoid unlicensed installers.',
    riskIfMissingAr: 'رفض قانوني للربط على شبكة التوزيع وغياب الحماية التنظيمية والتعاقدية.',
    riskIfMissingEn: 'Guaranteed legal rejection of grid interconnection and zero regulatory protection.',
    standardRef: 'MEMR / EMRC License',
  },
  {
    id: 'structural_safety_cert',
    severity: 'critical',
    category: 'structural_earth',
    titleAr: 'شهادة السلامة الإنشائية (موقّعة من مهندس مدني مرخص)',
    titleEn: 'Civil-Engineer Structural Safety Certificate',
    detailAr: 'وثيقة إلزامية حالياً للربط خصوصاً للأنظمة فوق 5 كيلوواط أو على أسطح القرميد والساندويتش بانل والهياكل المرتفعة.',
    detailEn: 'Mandatory for grid approval—especially > 5 kWp or tiled, raised, and sandwich-panel roofs.',
    riskIfMissingAr: 'تعطيل معاملة الربط لدى شركة التوزيع أو خطر انهيار/تسريب السقف.',
    riskIfMissingEn: 'Utility application rejection or severe roof structural failure / leakage risk.',
    standardRef: 'JEA / Utility Requirement',
  },
  {
    id: 'local_agent_warranty',
    severity: 'critical',
    category: 'contract_handover',
    titleAr: 'ضمان صادر عن الوكيل المحلي المعتمد في الأردن (بالرقم التسلسلي)',
    titleEn: 'Authorized Local Agent Warranty (Serial Verified)',
    detailAr: 'لا يُكتفى بتعهد ورقي من شركة التركيب وحدها؛ يجب تثبيت كفالة الوكيل المحلي المعتمد للمصنّع في الأردن وإمكانية فحصها بالرقم التسلسلي.',
    detailEn: 'Do not rely on an installer-only paper warranty; require manufacturer/authorized local agent warranty verified by serial number.',
    riskIfMissingAr: 'فقدان الضمان بالكامل في حال إغلاق شركة التركيب أو توقفها عن العمل.',
    riskIfMissingEn: 'Complete loss of warranty coverage if the installation company goes out of business.',
    standardRef: 'Consumer Protection',
  },
];

const AUDIT_STORAGE_KEY = 'shams_quote_audit_v1';

interface AuditSavedState {
  checkedIds: string[];
  includesBattery: boolean;
  clientName: string;
  contractorName: string;
  quotedPriceJod: string;
  systemKwp: string;
}

const DEFAULT_AUDIT_STATE: AuditSavedState = {
  checkedIds: ['iec_modules', 'nepco_inverter'],
  includesBattery: false,
  clientName: '',
  contractorName: '',
  quotedPriceJod: '',
  systemKwp: '',
};

function loadAuditState(): AuditSavedState {
  if (typeof window === 'undefined') return DEFAULT_AUDIT_STATE;
  try {
    const raw = window.localStorage.getItem(AUDIT_STORAGE_KEY);
    if (!raw) return DEFAULT_AUDIT_STATE;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_AUDIT_STATE,
      ...parsed,
      checkedIds: Array.isArray(parsed?.checkedIds) ? parsed.checkedIds : DEFAULT_AUDIT_STATE.checkedIds,
    };
  } catch {
    return DEFAULT_AUDIT_STATE;
  }
}

interface QuoteAuditChecklistPageProps {
  onBackHome?: () => void;
}

export const QuoteAuditChecklistPage: React.FC<QuoteAuditChecklistPageProps> = ({ onBackHome }) => {
  const { t, dir, isEn } = useLanguage();
  const [state, setState] = useState<AuditSavedState>(loadAuditState);
  const [showPdfPreview, setShowPdfPreview] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }, [state]);

  const activeItems = useMemo(
    () => AUDIT_ITEMS.filter((item) => state.includesBattery || !item.batteryOnly),
    [state.includesBattery]
  );

  const passedItems = useMemo(
    () => activeItems.filter((item) => state.checkedIds.includes(item.id)),
    [activeItems, state.checkedIds]
  );

  const missingCritical = useMemo(
    () =>
      activeItems.filter(
        (item) => item.severity === 'critical' && !state.checkedIds.includes(item.id)
      ),
    [activeItems, state.checkedIds]
  );

  const missingRecommended = useMemo(
    () =>
      activeItems.filter(
        (item) => item.severity === 'recommended' && !state.checkedIds.includes(item.id)
      ),
    [activeItems, state.checkedIds]
  );

  const scorePct = activeItems.length
    ? Math.round((passedItems.length / activeItems.length) * 100)
    : 0;

  const riskLevel =
    missingCritical.length >= 3
      ? 'high'
      : missingCritical.length >= 1
        ? 'medium'
        : 'low';

  const pricePerKwp = useMemo(() => {
    const p = Number(state.quotedPriceJod);
    const k = Number(state.systemKwp);
    if (!Number.isFinite(p) || !Number.isFinite(k) || p <= 0 || k <= 0) return null;
    return Math.round(p / k);
  }, [state.quotedPriceJod, state.systemKwp]);

  const toggleItem = (id: string) => {
    setState((prev) => ({
      ...prev,
      checkedIds: prev.checkedIds.includes(id)
        ? prev.checkedIds.filter((item) => item !== id)
        : [...prev.checkedIds, id],
    }));
  };

  return (
    <section dir={dir} className="py-10 sm:py-14 bg-slate-50 min-h-[75vh]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Header */}
        <div className="space-y-2 border-b border-slate-200 pb-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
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
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-bold text-amber-800">
              {t('فحص عرض سعر المقاول', 'Contractor Quote Audit')}
            </span>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
            {t(
              'قائمة فحص ومراجعة عرض سعر المقاول قبل التوقيع',
              'Contractor Quote Technical Audit Checklist'
            )}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-3xl leading-relaxed">
            {t(
              'علّم البنود الموجودة فعلياً في عرض السعر المكتوب لتكتشف النواقص والمخاطر الفنية قبل دفع أي دفعة مالية، مع إمكانية تصدير تقرير الفحص PDF. تُحفظ اختياراتك تلقائياً في متصفحك.',
              'Check off every specification clearly stated in your written quote to expose missing items and technical risks before signing. Progress auto-saves locally and exports to printable PDF.'
            )}
          </p>
        </div>

        {/* Summary Score & Actions */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-slate-900 text-white rounded-xl p-4">
              <div className="text-slate-300">{t('درجة الجاهزية الفنية', 'Technical Readiness')}</div>
              <div dir="ltr" className="font-mono-num text-2xl font-extrabold text-amber-300 mt-1">
                {scorePct}%
              </div>
              <div className="text-[11px] text-slate-300 mt-0.5">
                {passedItems.length} / {activeItems.length} {t('بند متوفر', 'items met')}
              </div>
            </div>

            <div
              className={`rounded-xl p-4 border ${
                riskLevel === 'high'
                  ? 'bg-rose-50 border-rose-300 text-rose-950'
                  : riskLevel === 'medium'
                    ? 'bg-amber-50 border-amber-300 text-amber-950'
                    : 'bg-emerald-50 border-emerald-300 text-emerald-950'
              }`}
            >
              <div className="font-bold flex items-center gap-1.5">
                {riskLevel === 'low' ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-rose-700" aria-hidden="true" />
                )}
                <span>{t('مستوى المخاطر', 'Risk Level')}</span>
              </div>
              <div className="text-lg font-extrabold mt-1">
                {riskLevel === 'high'
                  ? t('مرتفع — لا توقّع بعد', 'High — Do Not Sign')
                  : riskLevel === 'medium'
                    ? t('متوسط — استكمل البنود', 'Medium — Clarify Gaps')
                    : t('مقبول أولياً', 'Acceptable Baseline')}
              </div>
              <div className="text-[11px] mt-0.5">
                {missingCritical.length} {t('نواقص حرجة', 'critical gaps')}
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div className="text-slate-600">{t('سعر الكيلوواط التقديري', 'Price per kWp')}</div>
              <div dir="ltr" className="font-mono-num text-xl font-extrabold text-slate-900 mt-1">
                {pricePerKwp ? `${pricePerKwp} JOD` : '—'}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {t('أدخل السعر والقدرة أدناه', 'Enter quote total & kWp below')}
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-2">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.includesBattery}
                  onChange={(e) =>
                    setState((p) => ({ ...p, includesBattery: e.target.checked }))
                  }
                  className="w-4 h-4 accent-amber-500"
                />
                <span>{t('العرض يشمل بطاريات', 'Includes Batteries')}</span>
              </label>
              <button
                type="button"
                onClick={() => setShowPdfPreview(true)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-xs font-extrabold text-slate-950 cursor-pointer"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                <span>{t('تصدير تقرير الفحص PDF', 'Export Audit PDF')}</span>
              </button>
            </div>
          </div>

          {/* Quote Metadata Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs pt-2 border-t border-slate-200">
            <label className="space-y-1">
              <span className="font-bold text-slate-700">{t('اسم العميل / المنشأة', 'Client / Site')}</span>
              <input
                type="text"
                value={state.clientName}
                onChange={(e) => setState((p) => ({ ...p, clientName: e.target.value }))}
                placeholder={t('اختياري', 'Optional')}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">{t('اسم المقاول / الشركة', 'Contractor Name')}</span>
              <input
                type="text"
                value={state.contractorName}
                onChange={(e) => setState((p) => ({ ...p, contractorName: e.target.value }))}
                placeholder={t('اختياري', 'Optional')}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">{t('قدرة النظام (kWp)', 'System Size (kWp)')}</span>
              <input
                type="number"
                dir="ltr"
                value={state.systemKwp}
                onChange={(e) => setState((p) => ({ ...p, systemKwp: e.target.value }))}
                placeholder="e.g. 6.1"
                className="w-full px-3 py-2 font-mono-num bg-slate-50 border border-slate-300 rounded-lg"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-700">{t('إجمالي العرض (د.أ)', 'Total Quote (JOD)')}</span>
              <input
                type="number"
                dir="ltr"
                value={state.quotedPriceJod}
                onChange={(e) => setState((p) => ({ ...p, quotedPriceJod: e.target.value }))}
                placeholder="e.g. 3200"
                className="w-full px-3 py-2 font-mono-num bg-slate-50 border border-slate-300 rounded-lg"
              />
            </label>
          </div>
        </div>

        {/* Checklist Items */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
            <div className="flex items-center gap-2 font-display font-extrabold text-slate-900">
              <ClipboardCheck className="w-5 h-5 text-emerald-700" aria-hidden="true" />
              <span>{t('بنود التدقيق الفني والتنظيمي', 'Technical & Regulatory Audit Items')}</span>
            </div>
            <button
              type="button"
              onClick={() => setState((p) => ({ ...p, checkedIds: [] }))}
              className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('تصفير الاختيارات', 'Reset')}</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {activeItems.map((item) => {
              const checked = state.checkedIds.includes(item.id);
              return (
                <label
                  key={item.id}
                  className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                    checked
                      ? 'bg-emerald-50/50 border-emerald-300'
                      : item.severity === 'critical'
                        ? 'bg-rose-50/35 border-rose-200 hover:border-rose-400'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleItem(item.id)}
                    className="w-4 h-4 mt-1 accent-emerald-600 shrink-0"
                  />
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-xs sm:text-sm text-slate-900">
                        {t(item.titleAr, item.titleEn)}
                      </span>
                      <div className="flex items-center gap-1.5 text-[10px] font-bold">
                        <span
                          className={`px-2 py-0.5 rounded-md ${
                            item.severity === 'critical'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {item.severity === 'critical'
                            ? t('حرج / إلزامي', 'Critical')
                            : t('موصى به', 'Recommended')}
                        </span>
                        <span dir="ltr" className="font-mono-num text-slate-500">
                          {item.standardRef}
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {t(item.detailAr, item.detailEn)}
                    </p>
                    {!checked && (
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-700 pt-0.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {t('الخطر عند الغياب: ', 'Risk if missing: ')}
                          {t(item.riskIfMissingAr, item.riskIfMissingEn)}
                        </span>
                      </div>
                    )}
                  </div>
                </label>
              );
            })}
          </div>
        </div>

        {/* Missing Items Callout */}
        {(missingCritical.length > 0 || missingRecommended.length > 0) && (
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-5 space-y-2 text-xs text-amber-950">
            <div className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-700" aria-hidden="true" />
              <span>
                {t(
                  `اطلب من المقاول توثيق هذه البنود الناقصة كتابياً (${missingCritical.length + missingRecommended.length}):`,
                  `Ask the contractor to confirm these missing items in writing (${missingCritical.length + missingRecommended.length}):`
                )}
              </span>
            </div>
            <ul className="list-disc ps-5 space-y-1">
              {[...missingCritical, ...missingRecommended].map((m) => (
                <li key={m.id}>
                  <strong>{t(m.titleAr, m.titleEn)}</strong> — {t(m.riskIfMissingAr, m.riskIfMissingEn)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Quick Links */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap gap-2">
            <Link
              to="/saved-projects"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="px-4 py-2 rounded-xl bg-white border border-slate-300 font-bold text-slate-800 hover:border-slate-900"
            >
              {t('مقارنة المشاريع المحفوظة', 'Compare Saved Projects')}
            </Link>
            <Link
              to="/standards"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="px-4 py-2 rounded-xl bg-white border border-slate-300 font-bold text-slate-800 hover:border-slate-900"
            >
              {t('قائمة فحوصات التسليم (Commissioning)', 'Commissioning Checklist')}
            </Link>
            <Link
              to="/engineering-check"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="px-4 py-2 rounded-xl bg-white border border-slate-300 font-bold text-slate-800 hover:border-slate-900"
            >
              {t('فحص الكوابل والقواطع والرياح', 'Cables, Breakers & Wind')}
            </Link>
          </div>
          <span className="text-slate-500">
            {t('حفظ تلقائي داخل المتصفح · بدون تسجيل دخول', 'Auto-saved locally · No login required')}
          </span>
        </div>
      </div>

      {/* Printable A4 PDF Audit Modal */}
      {showPdfPreview && (
        <div
          dir={dir}
          className="fixed inset-0 z-50 bg-slate-950/75 overflow-y-auto p-3 sm:p-6 flex items-start justify-center"
          role="dialog"
          aria-modal="true"
          aria-label={t('معاينة تقرير فحص عرض السعر PDF', 'Quote Audit PDF Preview')}
        >
          <div className="bg-white rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl my-auto">
            <div className="no-print px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-3">
              <span className="font-display text-sm font-extrabold">
                {t('تقرير فحص ومراجعة عرض سعر المقاول (PDF)', 'Contractor Quote Audit Report (PDF)')}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-500 text-xs font-extrabold text-slate-950 cursor-pointer"
                >
                  <Printer className="w-4 h-4" aria-hidden="true" />
                  <span>{t('طباعة / حفظ PDF', 'Print / Save PDF')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowPdfPreview(false)}
                  aria-label={t('إغلاق', 'Close')}
                  className="w-8 h-8 rounded-lg border border-slate-700 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                <div>
                  <h2 className="font-display text-lg font-extrabold text-slate-900">
                    {t('شمسنا الأردن — تقرير فحص عرض سعر منظومة شمسية', 'Shamsna Jordan — Solar Quote Audit Report')}
                  </h2>
                  <p className="text-slate-600 mt-0.5">
                    {t('العميل:', 'Client:')} {state.clientName || '—'} ·{' '}
                    {t('المقاول:', 'Contractor:')} {state.contractorName || '—'} ·{' '}
                    {t('القدرة:', 'Size:')} {state.systemKwp || '—'} kWp ·{' '}
                    {t('السعر:', 'Total:')} {state.quotedPriceJod || '—'} JOD
                  </p>
                </div>
                <div className="text-end shrink-0">
                  <div dir="ltr" className="font-mono-num text-xl font-extrabold text-slate-900">
                    {scorePct}%
                  </div>
                  <div className="text-[11px] font-bold text-slate-600">
                    {riskLevel === 'high'
                      ? t('مخاطر مرتفعة', 'High Risk')
                      : riskLevel === 'medium'
                        ? t('مخاطر متوسطة', 'Medium Risk')
                        : t('مقبول أولياً', 'Acceptable')}
                  </div>
                </div>
              </div>

              <table className="w-full border border-slate-200 border-collapse text-[11px]">
                <thead>
                  <tr className="bg-slate-900 text-white">
                    <th className="py-2 px-3 text-start">{t('البند الفني', 'Audit Item')}</th>
                    <th className="py-2 px-3 text-center">{t('المعيار', 'Standard')}</th>
                    <th className="py-2 px-3 text-center">{t('الحالة', 'Status')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {activeItems.map((item) => {
                    const ok = state.checkedIds.includes(item.id);
                    return (
                      <tr key={item.id} className={ok ? 'bg-emerald-50/40' : 'bg-rose-50/30'}>
                        <td className="py-2 px-3">
                          <div className="font-bold text-slate-900">{t(item.titleAr, item.titleEn)}</div>
                          {!ok && (
                            <div className="text-rose-700 mt-0.5">
                              {t(item.riskIfMissingAr, item.riskIfMissingEn)}
                            </div>
                          )}
                        </td>
                        <td dir="ltr" className="py-2 px-3 font-mono-num text-center text-slate-600">
                          {item.standardRef}
                        </td>
                        <td className="py-2 px-3 text-center font-bold">
                          {ok ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700">
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              {t('متوفر', 'Present')}
                            </span>
                          ) : (
                            <span className="text-rose-700">{t('ناقص', 'Missing')}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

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
    </section>
  );
};

export default QuoteAuditChecklistPage;
