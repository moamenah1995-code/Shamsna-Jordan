import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BatteryCharging,
  Calendar,
  CheckCircle2,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import type { UtilityCompanyId } from '../data/jordanSolarData';

type HybridScenarioId =
  | 'hybrid_net_billing'
  | 'hybrid_zero_export'
  | 'retrofit_existing'
  | 'off_grid_island';

interface HybridScenarioRule {
  id: HybridScenarioId;
  shortLabelAr: string;
  titleAr: string;
  regulatoryStatusBadgeAr: string;
  exportPermissionAr: string;
  batteryExportRuleAr: string;
  approvalRequiredAr: string;
  financialImpactAr: string;
  mandatoryProtectionsAr: string[];
  recommendedSettingsAr: string[];
}

const HYBRID_SCENARIOS: HybridScenarioRule[] = [
  {
    id: 'hybrid_net_billing',
    shortLabelAr: 'هجين مربوط (صافي الفوترة)',
    titleAr: 'نظام هجين مربوط بالشبكة مع بطاريات LiFePO4 وتصدير فائض PV فقط',
    regulatoryStatusBadgeAr: 'مسموح بشروط Grid Code ومنع تصدير البطارية',
    exportPermissionAr:
      'يُسمح بتصدير فائض الألواح الشمسية نهاراً بعد شحن البطارية وتغطية أحمال المنزل ضمن السقف المسموح به لعقد الربط (1 فاز ≤ 5 kW عاكس / 6 kWp أو 3 فاز للقدرات الأعلى).',
    batteryExportRuleAr:
      'ممنوع تماماً تفريغ طاقة البطارية إلى شبكة التوزيع؛ يجب ضبط ملف العاكس على وضع (Self-Use / Peak Shaving) مع تعطيل خاصية Battery Feed-in to Grid.',
    approvalRequiredAr:
      'يتطلب موافقة ربط قياسية لدى JEPCO / IDECO / EDCO وتقديم كتالوج العاكس الهجين ومخطط SLD يوضح قاطع البطارية ومنفذ الطوارئ EPS المعزول.',
    financialImpactAr:
      'يحفظ أكبر قدر من الكهرباء للاستهلاك الليلي المسائي بدل تصديرها بسعر التصدير المحدود، وتُسوّى أي أرصدة فائضة من الألواح سنوياً وفق تعليمات صافي الفوترة دون صرف نقدي.',
    mandatoryProtectionsAr: [
      'تقرير اختبار فصل الجزيرة (Anti-Islanding Test) وفق IEC 62116 لفصل مدخل الشبكة خلال أجزاء من الثانية عند الانقطاع.',
      'مانعات صواعق Type 2 SPD على جانبي DC و AC، وقاطع بطارية DC MCCB مخصص + اتصال BMS.',
      'فصل كامل بين لوحة الطوارئ (EPS/Backup) ومسار التغذية العكسي إلى الشبكة مع مفتاح Bypass ميكانيكي.',
    ],
    recommendedSettingsAr: [
      'أولوية الحمل أولاً ثم شحن البطارية نهاراً، ثم التصدير للشبكة عند امتلاء البطارية.',
      'تحديد نسبة الاحتياطي الأدنى في البطارية (Backup Reserve SoC 20%–30%) تحسباً للانقطاعات المفاجئة.',
    ],
  },
  {
    id: 'hybrid_zero_export',
    shortLabelAr: 'هجين بوضع Zero Export',
    titleAr: 'نظام هجين مقيد بعدم التصدير (Zero Export) عبر محول تيار CT',
    regulatoryStatusBadgeAr: 'الحل المعتمد في الأحياء المشبعة أو عند عدم الرغبة بالتصدير',
    exportPermissionAr:
      'لا يُصدَّر أي فائض إلى الشبكة (صفر تصدير)، حيث يقوم محول التيار (CT Clamp) بتقليص إنتاج العاكس لحظياً ليطابق مجموع أحمال المنزل وشحن البطارية فقط.',
    batteryExportRuleAr:
      'تتجه 100% من الطاقة الفائضة لشحن بطاريات LiFePO4، ويُقفل التصدير برمجياً وميكانيكياً على الصفر لحماية العداد والشبكة.',
    approvalRequiredAr:
      'يجب إبلاغ شركة التوزيع والتحقق من الإجراءات المحلية (حتى في أنظمة Zero Export، وجود توافق مع الشبكة يتطلب اعتماد العاكس وأجهزة الحماية ومنع الرجوع Anti-Islanding).',
    financialImpactAr:
      'مثالي عند رفض طلب التوسعة على محول الحي المشبع أو للمنازل ذات الاستهلاك المسائي المرتفع، شريطة تحجيم البطارية بدقة كي لا يضيع فائض الظهيرة (Curtailment).',
    mandatoryProtectionsAr: [
      'تركيب محول تيار (CT Clamp) أصلي للعاكس على الخط الرئيسي بعد العداد مع التأكد من اتجاه السهم وتطابق الطور.',
      'استجابة تقليص القدرة (Dynamic Export Curtailment) خلال ≤ 2 ثانية + حماية Anti-Islanding.',
      'مانعات صواعق Type 2 على DC و AC وتأريض مستقل أقل من 5 أوم.',
    ],
    recommendedSettingsAr: [
      'تفعيل وضع Zero Export To CT وضبط حد التغذية العكسي عند 0W–20W لتفادي قراءات العكسي الخاطئة في العداد.',
      'جدولة تشغيل الأحمال الثقيلة (سخان المياه/الغسالة) بين 11 صباحاً و3 عصراً لتفادي هدر إنتاج الظهيرة بعد امتلاء البطارية.',
    ],
  },
  {
    id: 'retrofit_existing',
    shortLabelAr: 'ترقية نظام قائم ببطارية',
    titleAr: 'إضافة بطاريات تخزين أو استبدال العاكس في منظومة On-Grid قائمة',
    regulatoryStatusBadgeAr: 'يتطلب إخطار وموافقة فنية لتعديل التوصيل',
    exportPermissionAr:
      'لا يجوز تغيير العاكس القائم من On-Grid إلى Hybrid أو إضافة وحدة تخزين AC-Coupled دون تحديث ملف الموافقة الفنية لدى شركة التوزيع إذا تغيرت القدرة أو مخطط الحماية.',
    batteryExportRuleAr:
      'يُحظر تصدير طاقة البطاريات أو رفع القدرة التصديرية AC للعاكس الجديد فوق السقف المعتمد في اتفاقية صافي الفوترة/صافي القياس الأصلية.',
    approvalRequiredAr:
      'إعادة تقديم مخطط أحادي الخط محدث (Amended SLD) وكتالوج العاكس الهجين الجديد أو جهاز الربط AC-Coupled لدى JEPCO / IDECO / EDCO.',
    financialImpactAr:
      'انتبه عند الأنظمة القديمة الخاضعة لصافي القياس (Net Metering 1:1): قد يؤدي تعديل السعة أو العقد إلى تحويل الاتفاقية لنظام صافي الفوترة، لذا افحص وضع عقدك القانوني أولاً.',
    mandatoryProtectionsAr: [
      'عدم تجاوز سقف القدرة التعاقدية (5 kW لـ 1 فاز) حتى بعد استبدال العاكس.',
      'إضافة قاطع DC للبطارية ومانعات Type 2 SPD لمنفذ EPS ولوحة الأحمال الاحتياطية.',
      'اختبار فصل الجزيرة وفحص المقاومة الأرضية مجدداً عند الفحص الميداني.',
    ],
    recommendedSettingsAr: [
      'إذا كنت مشتركاً في نظام صافي القياس القديم (1:1)، فكر في خيار AC-Coupled Backup بدون تغيير السعة التعاقدية بعد مراجعة شركة التوزيع.',
      'تحديث الكوابل الواصلة من العاكس للبطارية إلى 35–50 mm² في أنظمة 51.2V.',
    ],
  },
  {
    id: 'off_grid_island',
    shortLabelAr: 'مستقل تماماً (Off-Grid)',
    titleAr: 'نظام هجين مستقل كلياً عن شبكة الكهرباء (مزارع / مواقع نائية)',
    regulatoryStatusBadgeAr: 'لا يتصل بالشبكة العامة ولا يخضع لحدود التصدير',
    exportPermissionAr:
      'غير متصل بشبكة التوزيع العامة إطلاقاً؛ كامل التوليد يغذي الأحمال ويشحن البطاريات، ويمكن دمجه بمولد ديزل احتياطي عبر مدخل Generator Port.',
    batteryExportRuleAr:
      'لا يوجد تصدير؛ يعتمد النظام كلياً على سعة بنك بطاريات LiFePO4 (كحد أدنى يوم إلى يومين استقلالية شتوية) وقدرة إقلاع العاكس للأحمال الحثية.',
    approvalRequiredAr:
      'لا يتطلب موافقة ربط أو عداد صافي فوترة من شركة التوزيع لعدم وجود أي اتصال كهربائي متزامن بالشبكة (Zero Grid Interconnection).',
    financialImpactAr:
      'أعلى تكلفة رأسمالية مقارنة بـ On-Grid بسبب كلفة البطاريات والشتاء، لكنه الحل الوحيد والأكثر وفراً مقارنة بتمديد أعمدة شبكة جديدة أو تشغيل مولد الديزل 24 ساعة.',
    mandatoryProtectionsAr: [
      'حساب ذروة بدء التشغيل (Surge Load) للمضخات الغاطسة والمكيفات وضمان هامش أمان 25% في العاكس والمولد.',
      'حماية DC SPD Type 2 للألواح + DC Battery MCCB + حماية AC وقاطع تسرب أرضي RCD.',
      'تأريض مستقل حقيقي للنظام في التربة الرطبة/المزروعة (< 5 أوم).',
    ],
    recommendedSettingsAr: [
      'ضبط شحن البطاريات مع هامش شتوي كافٍ (ساعات ذروة شمسية شتوية 3.2–3.8 ساعة/يوم).',
      'استخدام مضخات VFD / Soft-Starter ومكيفات Inverter لتقليل تيار الإقلاع إلى الثلث.',
    ],
  },
];

const REGULATORY_TIMELINE_NOTES = [
  {
    dateAr: 'ديسمبر 2026',
    authorityAr: 'EMRC + JEPCO / IDECO / EDCO',
    summaryAr:
      'تشديد الفحص الميداني لاختبار فصل الجزيرة (Anti-Islanding)، وإلزامية مانعات الصواعق Type 2 على جانبي DC و AC، وتأكيد التسوية السنوية لرصيد صافي الفوترة دون ترحيل نقدي.',
  },
  {
    dateAr: 'التحديث التنظيمي للهجين',
    authorityAr: 'تعليمات الأنظمة الهجينة وتقييد التصدير',
    summaryAr:
      'اشتراط منع تفريغ البطاريات باتجاه الشبكة العامة وتثبيت محول تيار (CT Sensor) بدقة عند تطبيق Zero Export، مع عزل منفذ الأحمال الاحتياطية (EPS) بالكامل.',
  },
  {
    dateAr: 'حدود الأطوار السكنية',
    authorityAr: 'كود الربط الكهربائي الأردني',
    summaryAr:
      'بقاء سقف 1 فاز عند 5 kW عاكس (حتى 6.0 kWp ألواح في المناطق المستوعبة)، واشتراط 3 فاز وتقديم مخطط SLD مختوم من مهندس نقابي للقدرات الأعلى.',
  },
];

interface HybridEmrcRegulatoryTrackerProps {
  selectedUtilityId?: UtilityCompanyId;
}

export const HybridEmrcRegulatoryTracker: React.FC<HybridEmrcRegulatoryTrackerProps> = ({
  selectedUtilityId = 'JEPCO',
}) => {
  const [scenarioId, setScenarioId] = useState<HybridScenarioId>('hybrid_net_billing');

  const activeScenario = useMemo(
    () => HYBRID_SCENARIOS.find((s) => s.id === scenarioId) ?? HYBRID_SCENARIOS[0],
    [scenarioId]
  );

  return (
    <div id="hybrid-emrc-tracker" className="space-y-6">
      {/* Header + Dynamic Scenario Switcher */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-extrabold text-emerald-800 flex items-center gap-1.5">
              <Scale className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              <span>تحديث ديناميكي للأنظمة الهجينة · تعليمات EMRC وشركات التوزيع ({selectedUtilityId})</span>
            </div>
            <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
              موقف الأنظمة الهجينة (Hybrid) وحدود تصدير الفائض في الأردن
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
              اختر حالة التشغيل الهجينة لمشروعك لمعرفة الموقف التنظيمي المحدث، شروط تصدير الفائض، منع تفريغ البطاريات للشبكة، ومتطلبات الفحص الفني.
            </p>
          </div>

          <div className="inline-flex items-center gap-1.5 text-xs font-mono-num text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 shrink-0 self-start lg:self-auto">
            <Calendar className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
            <span>آخر مراجعة تنظيمية: ديسمبر 2026</span>
          </div>
        </div>

        {/* 4 Interactive Scenario Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {HYBRID_SCENARIOS.map((sc) => {
            const isActive = sc.id === scenarioId;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => setScenarioId(sc.id)}
                className={`text-right rounded-xl p-3.5 border transition-colors cursor-pointer space-y-1 ${
                  isActive
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-slate-900'
                }`}
              >
                <div className={`text-[11px] font-bold ${isActive ? 'text-amber-300' : 'text-emerald-800'}`}>
                  سيناريو التشغيل
                </div>
                <div className="font-display text-sm font-extrabold">{sc.shortLabelAr}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dynamic Output Panel */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <h4 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
            {activeScenario.titleAr}
          </h4>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5 shrink-0 self-start sm:self-auto">
            <ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
            <span>{activeScenario.regulatoryStatusBadgeAr}</span>
          </span>
        </div>

        {/* 4 Core Regulatory Dimensions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm leading-relaxed">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
            <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
              <SlidersHorizontal className="w-4 h-4 text-amber-700" aria-hidden="true" />
              <span>حدود تصدير الفائض للشبكة:</span>
            </div>
            <p className="text-slate-700">{activeScenario.exportPermissionAr}</p>
          </div>

          <div className="bg-amber-50/60 border border-amber-200 rounded-xl p-4 space-y-1.5">
            <div className="font-extrabold text-amber-950 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-800" aria-hidden="true" />
              <span>حكم تصدير طاقة البطارية للشبكة:</span>
            </div>
            <p className="text-slate-800">{activeScenario.batteryExportRuleAr}</p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
            <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              <span>الموافقة وإجراءات الترخيص ({selectedUtilityId}):</span>
            </div>
            <p className="text-slate-700">{activeScenario.approvalRequiredAr}</p>
          </div>

          <div className="bg-emerald-50/55 border border-emerald-200 rounded-xl p-4 space-y-1.5">
            <div className="font-extrabold text-emerald-950 flex items-center gap-1.5">
              <BatteryCharging className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              <span>الأثر المالي في صافي الفوترة:</span>
            </div>
            <p className="text-slate-800">{activeScenario.financialImpactAr}</p>
          </div>
        </div>

        {/* Mandatory Protections & Settings */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
          <div className="space-y-2.5">
            <h5 className="font-display text-sm font-extrabold text-slate-900">
              متطلبات الحماية الإلزامية قبل الفحص والربط:
            </h5>
            <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
              {activeScenario.mandatoryProtectionsAr.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2.5">
            <h5 className="font-display text-sm font-extrabold text-slate-900">
              توصيات الضبط البرمجي الموصى بها (شمسنا الأردن):
            </h5>
            <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
              {activeScenario.recommendedSettingsAr.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Regulatory Log + Internal Links */}
        <div className="pt-4 border-t border-slate-200 space-y-3">
          <div className="text-xs font-extrabold text-slate-900">
            ملخص التحديثات التنظيمية الأخيرة (EMRC وشركات التوزيع):
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {REGULATORY_TIMELINE_NOTES.map((note, idx) => (
              <div key={idx} className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
                <div className="text-[11px] font-bold text-amber-800">{note.dateAr} · {note.authorityAr}</div>
                <p className="text-xs text-slate-700 leading-relaxed">{note.summaryAr}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2 text-xs">
            <Link
              to="/battery-calculator"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-1 font-extrabold text-emerald-800 hover:text-slate-900 underline underline-offset-4"
            >
              <span>افتح حاسبة بطاريات الليثيوم وتيار بدء التشغيل (Surge)</span>
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
            <Link
              to="/quote"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-1 font-extrabold text-amber-800 hover:text-slate-900 underline underline-offset-4"
            >
              <span>اطلب مراجعة هندسية لعرض سعر نظام هجين</span>
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HybridEmrcRegulatoryTracker;
