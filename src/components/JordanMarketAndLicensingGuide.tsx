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

export const JordanMarketGuideSection: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  return (
    <div className="space-y-5" dir="rtl">
      {/* 1. مؤشر الأسعار التقريبي (Q4 2026) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-slate-900">
              <Banknote className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
              <h3 className="font-display text-base sm:text-lg font-extrabold">
                1. مؤشر الأسعار التقريبي (<span dir="ltr" className="font-mono-num">Q4 2026</span>)
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-600">
              متوسط الأسعار الإرشادية لتوريد وتركيب أنظمة الطاقة الشمسية تسليم مفتاح في السوق الأردني.
            </p>
          </div>
          <span className="text-xs font-mono-num font-bold text-slate-500">
            مرجع السوق: الربع الرابع 2026
          </span>
        </div>

        <div className="bg-amber-50/75 border border-amber-200 rounded-xl px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm text-slate-900">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
          <span>
            <strong>تنبيه:</strong> الأسعار قابلة للتغير حسب سعر الصرف وتوفر المخزون.
          </span>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-xs sm:text-sm text-right border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                <th className="py-3 px-4 font-extrabold">نوع النظام</th>
                <th className="py-3 px-4 font-extrabold whitespace-nowrap">
                  السعر التقريبي (دينار أردني / وات ذروة)
                </th>
                <th className="py-3 px-4 font-extrabold">ملاحظات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-700">
              <tr className="hover:bg-slate-50/70 transition-colors">
                <td className="py-3.5 px-4 font-bold text-slate-900">
                  نظام منزلي صغير (<span dir="ltr" className="font-mono-num">3-5 kW</span>)
                </td>
                <td dir="ltr" className="py-3.5 px-4 font-mono-num tabular-nums font-extrabold text-amber-800 text-right whitespace-nowrap">
                  0.65 - 0.75 JOD/Wp
                </td>
                <td className="py-3.5 px-4 leading-relaxed">
                  يشمل التركيب والضمان والربط.
                </td>
              </tr>
              <tr className="hover:bg-slate-50/70 transition-colors">
                <td className="py-3.5 px-4 font-bold text-slate-900">
                  نظام تجاري/صناعي (<span dir="ltr" className="font-mono-num">&gt;50 kW</span>)
                </td>
                <td dir="ltr" className="py-3.5 px-4 font-mono-num tabular-nums font-extrabold text-emerald-800 text-right whitespace-nowrap">
                  0.55 - 0.65 JOD/Wp
                </td>
                <td className="py-3.5 px-4 leading-relaxed">
                  اقتصاديات الحجم تخفض التكلفة.
                </td>
              </tr>
              <tr className="hover:bg-slate-50/70 transition-colors">
                <td className="py-3.5 px-4 font-bold text-slate-900">
                  نظام هايبرد (مع بطاريات)
                </td>
                <td dir="ltr" className="py-3.5 px-4 font-mono-num tabular-nums font-extrabold text-slate-900 text-right whitespace-nowrap">
                  1.10 - 1.40 JOD/Wp
                </td>
                <td className="py-3.5 px-4 leading-relaxed">
                  يعتمد بشكل كبير على سعة البطاريات.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. قائمة المعدات المعتمدة والموصى بها (Tier 1 Brands) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-slate-900">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <h3 className="font-display text-base sm:text-lg font-extrabold">
              2. قائمة المعدات المعتمدة والموصى بها (<span dir="ltr" className="font-mono-num">Tier 1 Brands</span>)
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-slate-600">
            العلامات التجارية المصنفة عالمياً والمعتمدة لدى شركات توزيع الكهرباء في الأردن مع مواصفاتها القياسية.
          </p>
        </div>

        <div className={`grid grid-cols-1 ${compact ? 'lg:grid-cols-2' : 'md:grid-cols-2'} gap-4`}>
          {/* أ) الألواح الشمسية */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 font-extrabold text-sm text-slate-900">
              <Sun className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
              <span>أ) الألواح الشمسية (<span dir="ltr" className="font-mono-num">PV Modules</span>)</span>
            </div>
            <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  نوصي باستخدام ألواح{' '}
                  <strong dir="ltr" className="font-mono-num text-slate-900">
                    Mono-crystalline PERC Half-Cut
                  </strong>{' '}
                  بكفاءة لا تقل عن <strong className="font-mono-num text-emerald-800">20%</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-slate-900">الماركات الرائدة في الأردن:</strong>{' '}
                  <span dir="ltr" className="font-mono-num font-bold text-slate-900">
                    Jinko Solar, Longi Green Energy, JA Solar, Canadian Solar
                  </span>.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-slate-900">المواصفات القياسية:</strong> قدرة{' '}
                  <span dir="ltr" className="font-mono-num font-bold">450W - 550W</span>، ضمان منتج{' '}
                  <strong className="font-mono-num">12 سنة</strong>، ضمان أداء{' '}
                  <strong className="font-mono-num">25 سنة</strong> (
                  <span dir="ltr" className="font-mono-num font-bold text-emerald-800">80.2%</span> من القدرة الأصلية).
                </span>
              </li>
            </ul>
          </div>

          {/* ب) العواكس */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 font-extrabold text-sm text-slate-900">
              <Cpu className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
              <span>ب) العواكس (<span dir="ltr" className="font-mono-num">Inverters</span>)</span>
            </div>
            <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-slate-900">
                    <span dir="ltr" className="font-mono-num">String Inverters</span> (الأكثر شيوعاً):
                  </strong>{' '}
                  <span dir="ltr" className="font-mono-num font-bold text-slate-900">
                    Huawei (SUN2000 series), Sungrow, GoodWe, Growatt
                  </span>.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-slate-900">
                    <span dir="ltr" className="font-mono-num">Microinverters</span> (للأسقف المعقدة):
                  </strong>{' '}
                  <span dir="ltr" className="font-mono-num font-bold text-slate-900">
                    Enphase, Hoymiles
                  </span>.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-slate-900">
                    <span dir="ltr" className="font-mono-num">Hybrid Inverters</span>:
                  </strong>{' '}
                  <span dir="ltr" className="font-mono-num font-bold text-slate-900">
                    Deye, Solis, Huawei
                  </span>.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* 3. دليل جودة الألواح (كيف تقرأ الـ Datasheet؟) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-slate-900">
            <FileText className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
            <h3 className="font-display text-base sm:text-lg font-extrabold">
              3. دليل جودة الألواح (كيف تقرأ الـ <span dir="ltr" className="font-mono-num">Datasheet</span>؟)
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-slate-600">
            للعامة والمهندسين المبتدئين، ركز عند فحص النشرة الفنية لأي لوح شمسي على هذه المؤشرات الثلاثة:
          </p>
        </div>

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
              <strong dir="ltr" className="font-mono-num text-slate-900">&gt;20%</strong>).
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
              <strong dir="ltr" className="font-mono-num text-slate-900">&gt; -0.35%/°C</strong>). هذا يعني أن اللوح يفقد طاقة أقل في حر الصيف الأردني.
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
              <strong dir="ltr" className="font-mono-num text-slate-900">&lt; 0.55% سنوياً</strong>).
            </p>
          </div>
        </div>
      </div>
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
  'صورة هوية شخصية (للأفراد) / سجل تجاري (للشركات).',
  'سند ملكية العقار أو عقد إيجار موثق.',
  'فاتورة كهرباء حديثة.',
  'مخطط تمديدات كهربائية واحد خط (Single Line Diagram) موقع من مهندس مختص.',
  'شهادات مطابقة للمعدات (Datasheets) معتمدة للألواح والعاكس، ودراسة ظل مبسطة.',
];

export const JordanLicensingProcedureSection: React.FC<{
  selectedUtilityId?: UtilityCompanyId;
}> = ({ selectedUtilityId }) => {
  return (
    <div className="space-y-5" dir="rtl">
      {/* 1. السعات المسموحة (Capacity Limits) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-slate-900">
              <Gauge className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
              <h3 className="font-display text-base sm:text-lg font-extrabold">
                1. السعات المسموحة (<span dir="ltr" className="font-mono-num">Capacity Limits</span>)
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-600">
              وفقاً لأنظمة هيئة تنظيم قطاع الطاقة والمعادن (<strong dir="ltr" className="font-mono-num text-slate-900">EMRC</strong>):
            </p>
          </div>
          {selectedUtilityId && (
            <span className="font-mono-num text-xs font-bold text-slate-500">
              نطاق شركة: <strong className="text-slate-900">{selectedUtilityId}</strong>
            </span>
          )}
        </div>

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

        <div className="bg-amber-50/60 border border-amber-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-700">
          <strong className="text-slate-900">نظام التعرفة المعتمد:</strong> صافي القياس (
          <span dir="ltr" className="font-mono-num font-semibold text-slate-900">Net Metering</span>
          ) وصافي الفوترة (<span dir="ltr" className="font-mono-num font-semibold text-slate-900">Net Billing</span>) حسب تاريخ الموافقة وتعرفة القطاع، مع تسوية دورية/سنوية للرصيد الفائض وفق تعليمات{' '}
          <strong dir="ltr" className="font-mono-num text-slate-900">EMRC</strong>.
        </div>
      </div>

      {/* 2. خطوات الربط على الشبكة (Flowchart) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2 text-slate-900">
          <Building2 className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
          <h3 className="font-display text-base sm:text-lg font-extrabold">
            2. خطوات الربط على الشبكة (<span dir="ltr" className="font-mono-num">Connection Workflow</span>)
          </h3>
        </div>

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
                <span className="text-xs font-extrabold text-slate-900 flex-1">
                  {item.titleAr}
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{item.descAr}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 3. الوثائق المطلوبة (Checklist) + 4. رسوم الربط التقريبية */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-slate-900">
            <FileCheck2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <h3 className="font-display text-base font-extrabold">
              3. الوثائق المطلوبة (<span dir="ltr" className="font-mono-num">Checklist</span>)
            </h3>
          </div>

          <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700">
            {REQUIRED_DOCUMENTS.map((doc) => (
              <li
                key={doc}
                className="flex items-start gap-2.5 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{doc}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-slate-900">
            <Banknote className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
            <h3 className="font-display text-base font-extrabold">
              4. رسوم الربط التقريبية
            </h3>
          </div>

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
        </div>
      </div>
    </div>
  );
};
