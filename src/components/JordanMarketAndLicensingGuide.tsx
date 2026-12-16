import React from 'react';
import {
  AlertTriangle,
  Banknote,
  Building2,
  CheckCircle2,
  Cpu,
  FileCheck2,
  FileText,
  Gauge,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import type { UtilityCompanyId } from '../data/jordanSolarData';
import { AccordionCard } from './AccordionCard';

export const JordanMarketGuideSection: React.FC<{
  compact?: boolean;
  showPricing?: boolean;
  showEquipmentAndQuality?: boolean;
  showDatasheetGuide?: boolean;
}> = ({
  compact = false,
  showPricing = true,
  showEquipmentAndQuality = true,
  showDatasheetGuide = true,
}) => {
  return (
    <div className="space-y-3" dir="rtl">
      {/* 1. مؤشر الأسعار التقريبي (Q4 2026) */}
      {showPricing && (
      <AccordionCard
        defaultOpen={false}
        icon={<Banknote className="w-4 h-4 text-amber-600" aria-hidden="true" />}
        title={
          <>
            1. مؤشر الأسعار التقريبي (<span dir="ltr" className="font-mono-num">Q4 2026</span>)
          </>
        }
        subtitle="متوسط الأسعار الإرشادية لتوريد وتركيب أنظمة الطاقة الشمسية تسليم مفتاح في الأردن (قطع Tier-1)"
        meta="0.34 – 1.05+ JOD/Wp"
      >
        <div className="bg-amber-50/75 border border-amber-200 rounded-xl px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm text-slate-900">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
          <span>
            <strong>تنبيه:</strong> التسعير متدرج حسب القدرة ونوع القطع (صيني Tier-1 مقابل أوروبي، خرسانة مقابل مظلة، ورسوم عداد 3 فاز) وقابل للتغير حسب العرض والمخزون.
          </span>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-xs sm:text-sm text-right border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                <th className="py-3 px-4 font-extrabold">فئة النظام</th>
                <th className="py-3 px-4 font-extrabold whitespace-nowrap">
                  السعر التقريبي (دينار أردني / وات ذروة)
                </th>
                <th className="py-3 px-4 font-extrabold">التفسير الهندسي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700">
              <tr className="hover:bg-slate-50/70 transition-colors">
                <td className="py-3.5 px-4 font-bold text-slate-900">
                  أنظمة صغيرة (<span dir="ltr" className="font-mono-num">&lt; 3 kW</span>)
                </td>
                <td
                  dir="ltr"
                  className="py-3.5 px-4 font-mono-num tabular-nums font-extrabold text-rose-800 text-right whitespace-nowrap"
                >
                  0.56 – 0.65 JOD/Wp
                </td>
                <td className="py-3.5 px-4 leading-relaxed">
                  أعلى تكلفة للواط بسبب المصاريف الثابتة (المخطط SLD، التركيب، القواطع، التأريض، الفحص).
                </td>
              </tr>
              <tr className="hover:bg-slate-50/70 transition-colors">
                <td className="py-3.5 px-4 font-bold text-slate-900">
                  أنظمة منزلية قياسية (<span dir="ltr" className="font-mono-num">3 – 10 kW</span>)
                </td>
                <td
                  dir="ltr"
                  className="py-3.5 px-4 font-mono-num tabular-nums font-extrabold text-amber-800 text-right whitespace-nowrap"
                >
                  0.43 – 0.55 JOD/Wp
                </td>
                <td className="py-3.5 px-4 leading-relaxed">يشمل ألواح Tier-1 N-Type، عاكس معتمد، هيكل مجلفن، كوابل وحماية وربط شبكي (ترتفع للعاكس الأوروبي أو المظلات).</td>
              </tr>
              <tr className="hover:bg-slate-50/70 transition-colors">
                <td className="py-3.5 px-4 font-bold text-slate-900">
                  أنظمة كبيرة وتجارية/صناعية (<span dir="ltr" className="font-mono-num">&gt; 10 kW</span>)
                </td>
                <td
                  dir="ltr"
                  className="py-3.5 px-4 font-mono-num tabular-nums font-extrabold text-emerald-800 text-right whitespace-nowrap"
                >
                  0.34 – 0.42 JOD/Wp
                </td>
                <td className="py-3.5 px-4 leading-relaxed">اقتصاديات الحجم تخفض تكلفة كل واط بشكل ملموس للأنظمة ثلاثية الطور.</td>
              </tr>
              <tr className="hover:bg-slate-50/70 transition-colors">
                <td className="py-3.5 px-4 font-bold text-slate-900">نظام هجين (Hybrid + بطاريات LiFePO4)</td>
                <td
                  dir="ltr"
                  className="py-3.5 px-4 font-mono-num tabular-nums font-extrabold text-slate-900 text-right whitespace-nowrap"
                >
                  0.72 – 1.05+ JOD/Wp
                </td>
                <td className="py-3.5 px-4 leading-relaxed">
                  يشمل فرق الإنفيرتر الهجين وبطاريات LiFePO4 (~175–245 د.أ/kWh حسب السعة والجهد LV / HV).
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </AccordionCard>
      )}

      {/* 2. قائمة المعدات المعتمدة والموصى بها (Tier 1 Brands) */}
      {showEquipmentAndQuality && (
      <>
      <AccordionCard
        defaultOpen={false}
        icon={<ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />}
        title={
          <>
            2. قائمة المعدات المعتمدة والموصى بها (<span dir="ltr" className="font-mono-num">Tier 1 Brands</span>)
          </>
        }
        subtitle="Jinko, Longi, JA Solar, Canadian Solar · عواكس Huawei, Sungrow, GoodWe, Deye"
        meta="كفاءة ≥ 20% · ضمان 25 سنة"
      >
        <div className={`grid grid-cols-1 ${compact ? 'lg:grid-cols-2' : 'md:grid-cols-2'} gap-4`}>
          {/* أ) الألواح الشمسية */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 font-extrabold text-sm text-slate-900">
              <Sun className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
              <span>
                أ) الألواح الشمسية (<span dir="ltr" className="font-mono-num">PV Modules</span>)
              </span>
            </div>
            <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  نوصي باستخدام ألواح{' '}
                  <strong dir="ltr" className="font-mono-num text-slate-900">
                    Tier-1 Mono-PERC / N-Type TOPCon
                  </strong>{' '}
                  بكفاءة لا تقل عن <strong className="font-mono-num text-emerald-800">19%</strong> (والموصى به حديثاً <strong className="font-mono-num text-emerald-800">≥ 20%–22.5%</strong>).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-slate-900">الماركات الرائدة في الأردن:</strong>{' '}
                  <span dir="ltr" className="font-mono-num font-bold text-slate-900">
                    Jinko Solar, Longi Green Energy, JA Solar, Canadian Solar
                  </span>
                  .
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-slate-900">المواصفات القياسية:</strong> قدرة{' '}
                  <span dir="ltr" className="font-mono-num font-bold">
                    550W – 620W
                  </span>
                  ، ضمان منتج <strong className="font-mono-num">12–15 سنة</strong>، ضمان أداء{' '}
                  <strong className="font-mono-num">25 سنة</strong> (
                  <span dir="ltr" className="font-mono-num font-bold text-emerald-800">
                    ≥ 80.2%
                  </span>{' '}
                  من القدرة الأصلية).
                </span>
              </li>
            </ul>
          </div>

          {/* ب) العواكس */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 font-extrabold text-sm text-slate-900">
              <Cpu className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
              <span>
                ب) العواكس (<span dir="ltr" className="font-mono-num">Inverters</span>)
              </span>
            </div>
            <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-slate-900">الحد الأدنى الإلزامي:</strong> كفاءة تحويل{' '}
                  <strong className="font-mono-num text-emerald-800">&gt; 96%</strong>، درجة حماية{' '}
                  <strong dir="ltr" className="font-mono-num text-slate-900">IP65</strong>، ومعتمد لدى{' '}
                  <strong dir="ltr" className="font-mono-num text-slate-900">EMRC / JEPCO / IDECO / EDCO</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-slate-900">
                    <span dir="ltr" className="font-mono-num">String Inverters</span>:
                  </strong>{' '}
                  <span dir="ltr" className="font-mono-num font-bold text-slate-900">
                    Huawei (SUN2000), Sungrow, GoodWe, Growatt
                  </span>
                  .
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-slate-900">
                    <span dir="ltr" className="font-mono-num">Hybrid &amp; Microinverters</span>:
                  </strong>{' '}
                  <span dir="ltr" className="font-mono-num font-bold text-slate-900">
                    Deye, Solis, Huawei, Enphase, Hoymiles
                  </span>
                  .
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* ج) الكوابل والحماية والتأريض */}
        <div className="mt-4 bg-slate-900 text-slate-100 rounded-xl p-5 space-y-2.5 text-xs sm:text-sm leading-relaxed">
          <div className="font-extrabold text-amber-300">
            ج) الكوابل الشمسية، الحماية الكهربائية، والتأريض (كود الكهرباء الأردني)
          </div>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-slate-200">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong>كوابل DC الشمسية (UV-Resistant XLPO):</strong> مقطع{' '}
                <span dir="ltr" className="font-mono-num font-bold text-white">6mm²</span> للمسافات{' '}
                <span dir="ltr" className="font-mono-num">&lt; 10m</span>، ومقطع{' '}
                <span dir="ltr" className="font-mono-num font-bold text-white">10mm²</span> للمسافات{' '}
                <span dir="ltr" className="font-mono-num">&gt; 10m</span> للحد من هبوط الجهد.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong>أجهزة الحماية الإلزامية:</strong> قواطع عزل{' '}
                <span dir="ltr" className="font-mono-num font-bold text-white">DC/AC Isolators</span>، مانعات ارتفاع الجهد{' '}
                <span dir="ltr" className="font-mono-num font-bold text-white">SPD Type 2</span>، وقاطع تفاضلي{' '}
                <span dir="ltr" className="font-mono-num font-bold text-white">ELCB / RCCB</span>.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong>التأريض والحماية من الصواعق:</strong> بئر تأريض مستقل بمقاومة{' '}
                <span dir="ltr" className="font-mono-num font-bold text-white">&lt; 5 Ω</span>، ومانعة صواعق (Lightning Protection) للأسطح المرتفعة أو المكشوفة.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong>لوحات التحذير القياسية:</strong> ملصقات واضحة تشير إلى وجود{' '}
                <span dir="ltr" className="font-mono-num font-bold text-white">Dual Power Supply</span> (مصدر تغذية مزدوج) عند اللوحة الرئيسية والعداد.
              </span>
            </li>
          </ul>
        </div>
      </AccordionCard>

      {/* 3. دليل جودة الألواح (كيف تقرأ الـ Datasheet؟) */}
      {showDatasheetGuide && (
      <AccordionCard
        defaultOpen={false}
        icon={<FileText className="w-4 h-4 text-amber-600" aria-hidden="true" />}
        title={
          <>
            3. دليل جودة الألواح (كيف تقرأ الـ <span dir="ltr" className="font-mono-num">Datasheet</span>؟)
          </>
        }
        subtitle="المؤشرات الثلاثة الحاسمة عند فحص النشرة الفنية: الكفاءة، معامل الحرارة، والتدهور السنوي"
        meta=">20% · >-0.35%/°C · <0.55%"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span dir="ltr" className="font-mono-num text-xs font-extrabold text-slate-900">
                Module Efficiency (%)
              </span>
              <span dir="ltr" className="font-mono-num text-xs font-extrabold text-emerald-800">
                &gt; 20%
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              كلما زاد الرقم، قلت المساحة المطلوبة على السطح لتحقيق نفس القدرة. (المطلوب{' '}
              <strong dir="ltr" className="font-mono-num text-slate-900">
                &gt;20%
              </strong>
              ).
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span dir="ltr" className="font-mono-num text-xs font-extrabold text-slate-900">
                Temp. Coeff. of Pmax
              </span>
              <span dir="ltr" className="font-mono-num text-xs font-extrabold text-amber-800">
                &gt; -0.35%/°C
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              كلما اقترب الرقم من الصفر، كان أفضل (المطلوب{' '}
              <strong dir="ltr" className="font-mono-num text-slate-900">
                &gt; -0.35%/°C
              </strong>
              ). هذا يعني أن اللوح يفقد طاقة أقل في حر الصيف الأردني.
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span dir="ltr" className="font-mono-num text-xs font-extrabold text-slate-900">
                Degradation Rate (%)
              </span>
              <span dir="ltr" className="font-mono-num text-xs font-extrabold text-emerald-800">
                &lt; 0.55%/yr
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              معدل تدهور الأداء السنوي على مدى العمر التشغيلي للنظام. (المطلوب{' '}
              <strong dir="ltr" className="font-mono-num text-slate-900">
                &lt; 0.55% سنوياً
              </strong>
              ).
            </p>
          </div>
        </div>
      </AccordionCard>
      )}
      </>
      )}
    </div>
  );
};

const LICENSING_STEPS = [
  {
    step: '01',
    titleAr: 'تقديم الطلب',
    descAr: 'عبر بوابة الشركة المعنية (JEPCO/IDECO/EDCO) أو مكاتب الخدمة.',
  },
  {
    step: '02',
    titleAr: 'دراسة الجدوى الأولية',
    descAr: 'الموافقة المبدئية على السعة المطلوبة.',
  },
  {
    step: '03',
    titleAr: 'التنفيذ',
    descAr: 'تركيب النظام من قبل مقاول معتمد من وزارة الطاقة.',
  },
  {
    step: '04',
    titleAr: 'الفحص والاختبار',
    descAr: 'قيام فريق فني من شركة التوزيع بفحص التمديدات والحماية والعاكس.',
  },
  {
    step: '05',
    titleAr: 'تركيب العداد الثنائي',
    descAr: 'استبدال العداد القديم بعداد ذكي ثنائي الاتجاه (Bi-directional Meter).',
  },
  {
    step: '06',
    titleAr: 'التشغيل النهائي',
    descAr: 'تفعيل النظام وبدء عداد صافي القياس.',
  },
];

const REQUIRED_DOCUMENTS = [
  'صورة هوية شخصية سارية (للأفراد) / سجل تجاري ورخصة مهن (للشركات).',
  'سند ملكية العقار الحديث (قوشان) أو عقد إيجار موثق مع موافقة المالك.',
  'أحدث فاتورة كهرباء توضح رقم العداد والاشتراك والاستهلاك (kWh).',
  'مخطط أحادي الخط (Stamped SLD) موقع ومختوم من مهندس كهرباء/طاقة معتمد في نقابة المهندسين الأردنيين.',
  'موافقة شبكة التوزيع المبدئية وكتالوجات/شهادات مطابقة الألواح والعاكس المعتمدة (EMRC).',
];

export const JordanLicensingProcedureSection: React.FC<{
  selectedUtilityId?: UtilityCompanyId;
  defaultOpenFirst?: boolean;
  audienceMode?: 'visitor' | 'engineer';
}> = ({ selectedUtilityId, defaultOpenFirst = false, audienceMode = 'engineer' }) => {
  const isVisitor = audienceMode === 'visitor';
  return (
    <div className="space-y-3" dir="rtl">
      {/* 1. السعات المسموحة (Capacity Limits) */}
      <AccordionCard
        defaultOpen={defaultOpenFirst}
        icon={<Gauge className="w-4 h-4 text-amber-600" aria-hidden="true" />}
        title={
          isVisitor ? (
            '1. القدرة المسموحة للمنازل ونظام احتساب الفائض'
          ) : (
            <>
              1. السعات المسموحة ونظام التعرفة (<span dir="ltr" className="font-mono-num">EMRC Capacity Limits</span>)
            </>
          )
        }
        subtitle={
          isVisitor
            ? `أنظمة الربط المنزلي المعتمدة${selectedUtilityId ? ` في نطاق ${selectedUtilityId}` : ''}`
            : `أنظمة هيئة تنظيم قطاع الطاقة والمعادن${selectedUtilityId ? ` · نطاق شركة ${selectedUtilityId}` : ''}`
        }
        meta={isVisitor ? 'منزلي حتى 10 kW' : 'منزلي 10 kW · تجاري 1 MW · صناعي 5 MW'}
      >
        {isVisitor ? (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
            <div className="text-xs font-extrabold text-amber-800">للمنازل والشقق السكنية</div>
            <div className="font-mono-num text-xl font-extrabold text-slate-900">حتى 10 كيلوواط لكل عداد</div>
            <p className="text-xs text-slate-600">
              يغطي هذا الحد أغلب المنازل والفلل في الأردن، ويُحتسب الفائض الشهري تلقائياً عبر العداد الذكي وفق تعليمات شركة الكهرباء.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
              <div className="text-xs font-extrabold text-amber-800">القطاع المنزلي</div>
              <div className="font-mono-num text-xl font-extrabold text-slate-900">حتى 10 كيلوواط</div>
              <p className="text-xs text-slate-600">لكل عدادة منزلية (وفق استيعاب الشبكة).</p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
              <div className="text-xs font-extrabold text-emerald-800">القطاع التجاري / الخدمي</div>
              <div className="font-mono-num text-xl font-extrabold text-slate-900">حتى 1 ميجاواط</div>
              <p className="text-xs text-slate-600">حسب حاجة الحمل الفعلي وسعة المحول المغذي.</p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
              <div className="text-xs font-extrabold text-slate-700">القطاع الصناعي</div>
              <div className="font-mono-num text-xl font-extrabold text-slate-900">حتى 5 ميجاواط</div>
              <p className="text-xs text-slate-600">أو أكثر بدراسات فنية وتوافقية خاصة على الشبكة.</p>
            </div>
          </div>
        )}

        <div className="bg-amber-50/60 border border-amber-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-700">
          <strong className="text-slate-900">نظام المحاسبة المعتمد:</strong>{' '}
          {isVisitor
            ? 'يتم خصم الكهرباء التي تنتجها ألواحك مباشرة من فاتورتك، ويُرحّل الفائض كرصيد شهري في فاتورة شركة الكهرباء وفق التعليمات المعتمدة.'
            : (
              <>
                صافي القياس (<span dir="ltr" className="font-mono-num font-semibold text-slate-900">Net Metering</span>) وصافي الفوترة (<span dir="ltr" className="font-mono-num font-semibold text-slate-900">Net Billing</span>) حسب تاريخ الموافقة وتعرفة القطاع، مع تسوية دورية/سنوية للرصيد الفائض وفق تعليمات <strong dir="ltr" className="font-mono-num text-slate-900">EMRC</strong>.
              </>
            )}
        </div>
      </AccordionCard>

      {/* 2. خطوات الربط على الشبكة (Flowchart) */}
      <AccordionCard
        defaultOpen={false}
        icon={<Building2 className="w-4 h-4 text-amber-600" aria-hidden="true" />}
        title={
          <>
            2. خطوات الربط على الشبكة (<span dir="ltr" className="font-mono-num">Connection Workflow</span>)
          </>
        }
        subtitle="من تقديم الطلب الأولي وحتى تركيب العداد الذكي ثنائي الاتجاه والتشغيل"
        meta="6 مراحل إجرائية"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {LICENSING_STEPS.map((item) => (
            <div
              key={item.step}
              className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-num text-xs font-extrabold text-amber-700">
                  {item.step}.
                </span>
                <span className="text-xs font-extrabold text-slate-900 flex-1">{item.titleAr}</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{item.descAr}</p>
            </div>
          ))}
        </div>
      </AccordionCard>

      {/* 3. الوثائق المطلوبة (Checklist) */}
      <AccordionCard
        defaultOpen={false}
        icon={<FileCheck2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />}
        title={
          isVisitor ? (
            '3. الأوراق المطلوبة من صاحب المنزل'
          ) : (
            <>
              3. الوثائق المطلوبة (<span dir="ltr" className="font-mono-num">Required Checklist</span>)
            </>
          )
        }
        subtitle={
          isVisitor
            ? 'المستندات الشخصية البسيطة التي تجهزها لشركة التركيب المعتمدة'
            : 'المستندات القانونية والفنية المطلوبة لملف الربط في JEPCO و IDECO و EDCO'
        }
        meta={isVisitor ? '3 أوراق أساسية + ملف الشركة' : '5 وثائق أساسية'}
      >
        <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
          {(isVisitor ? REQUIRED_DOCUMENTS.slice(0, 3) : REQUIRED_DOCUMENTS).map((doc) => (
            <li
              key={doc}
              className="flex items-start gap-2.5 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{doc}</span>
            </li>
          ))}
          {isVisitor && (
            <li className="flex items-start gap-2.5 bg-amber-50/70 border border-amber-200 rounded-xl px-3.5 py-2.5 text-slate-800">
              <CheckCircle2 className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>تتولى شركة التركيب المعتمدة إعداد وتوقيع المخططات الهندسية وكتالوجات الألواح نيابةً عنك.</span>
            </li>
          )}
        </ul>
      </AccordionCard>

      {/* 4. رسوم الربط التقريبية */}
      <AccordionCard
        defaultOpen={false}
        icon={<Banknote className="w-4 h-4 text-amber-600" aria-hidden="true" />}
        title="4. رسوم الربط والمعاملة التقريبية"
        subtitle="رسوم دراسة الطلب، العداد الذكي ثنائي الاتجاه، ومتطلبات ضمان التنفيذ"
        meta="~60 – 120 د.أ"
      >
        <div className="space-y-3 text-xs sm:text-sm">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3">
            <div>
              <div className="font-bold text-slate-900">رسوم دراسة الطلب</div>
              <div className="text-xs text-slate-500">تُدفع عند تقديم المعاملة لدى شركة التوزيع</div>
            </div>
            <strong className="font-mono-num tabular-nums text-slate-900 whitespace-nowrap">
              ~10 - 20 دينار
            </strong>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3">
            <div>
              <div className="font-bold text-slate-900">رسوم تركيب العداد الثنائي</div>
              <div className="text-xs text-slate-500">حسب نوع العداد (1 فاز / 3 فاز) والسعة</div>
            </div>
            <strong className="font-mono-num tabular-nums text-amber-800 whitespace-nowrap">
              50 - 100 دينار
            </strong>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-start justify-between gap-3">
            <div>
              <div className="font-bold text-slate-900">ضمانة حسن تنفيذ</div>
              <div className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                قد تطلب بعض الشركات ضمانة مالية بسيطة للمقاول وفقاً لتعليمات الربط وسعة المشروع.
              </div>
            </div>
            <span className="text-xs font-bold text-slate-600 whitespace-nowrap">حسب الشركة</span>
          </div>
        </div>
      </AccordionCard>
    </div>
  );
};
