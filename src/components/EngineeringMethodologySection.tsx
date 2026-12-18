import React from 'react';
import { BookOpen, Calculator, CheckCircle2, FileCheck2, ShieldAlert } from 'lucide-react';

interface EngineeringMethodologySectionProps {
  className?: string;
}

const SEVEN_IEC_LOSSES = [
  { label: 'فقد زاوية السقوط (IAM)', value: '1.5% – 3%' },
  { label: 'فقد الغبار والاتساخ (Soiling)', value: '3% – 7% (حسب قرب الموقع من الطرق والزراعة)' },
  { label: 'فقد درجة الحرارة', value: '5% – 10% (حسب المحافظة والموسم)' },
  { label: 'فقد عدم التطابق بين الألواح (Mismatch)', value: '1.5% – 2%' },
  { label: 'فقد كوابل التيار المستمر (DC Wiring)', value: '1% – 1.5%' },
  { label: 'فقد كوابل التيار المتردد (AC Wiring)', value: '0.5% – 1%' },
  { label: 'فقد كفاءة العاكس (Inverter Efficiency)', value: '2% – 4%' },
];

const FINANCIAL_ASSUMPTIONS = [
  {
    item: 'معدل تدهور الألواح السنوي',
    value: '0.5% (N-Type) / 0.7% (Mono-PERC)',
    source: 'Datasheet المُصنّع',
  },
  {
    item: 'عمر العاكس الافتراضي',
    value: '12 – 15 سنة',
    source: 'معايير IEC',
  },
  {
    item: 'مخصص استبدال العاكس (السنة 12)',
    value: '~115 د.أ/kW (نحو 20%–35% من التكلفة حسب القدرة ونوع العاكس)',
    source: 'مؤشر أسعار السوق الأردني 2026',
  },
  {
    item: 'ارتفاع تعرفة الكهرباء السنوي',
    value: '0% – 2% (الأساس: 2%)',
    source: 'تحليل حساسية وفق سياسات EMRC',
  },
  {
    item: 'تكلفة الصيانة والغسيل السنوية',
    value: '12 د.أ/kWp/سنة (~0.5% – 1% من تكلفة النظام)',
    source: 'المعيار التشغيلي المحلي',
  },
  {
    item: 'تكلفة التنظيف الدوري عند الطلب',
    value: '20 – 35 دينار/مرة (حتى 4 مرات سنوياً حسب الموقع)',
    source: 'أسعار السوق المحلي',
  },
];

export const EngineeringMethodologySection: React.FC<EngineeringMethodologySectionProps> = ({
  className = '',
}) => {
  return (
    <section
      id="methodology"
      dir="rtl"
      aria-labelledby="methodology-title"
      className={`methodology-section max-w-5xl mx-auto my-10 sm:my-14 px-4 sm:px-6 ${className}`}
    >
      <div className="bg-slate-50 border border-slate-200 border-r-4 border-r-emerald-600 rounded-2xl p-5 sm:p-8 lg:p-10 space-y-8 text-slate-800">
        {/* Heading & Intro */}
        <header className="space-y-3 border-b-2 border-emerald-600/80 pb-5">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-800">
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>المرجع الهندسي والتوثيقي لمنصة شمسنا الأردن</span>
          </div>
          <h2
            id="methodology-title"
            className="font-display text-xl sm:text-2xl lg:text-[1.75rem] font-extrabold text-slate-900 leading-snug"
          >
            المنهجية الهندسية والمراجع المعتمدة في حسابات «شمسنا الأردن»
          </h2>
          <p className="intro-paragraph text-sm sm:text-base text-slate-600 leading-relaxed max-w-4xl">
            تُقدّم منصة «شمسنا الأردن» تقديراتها الهندسية والمالية بناءً على معادلات فيزيائية معتمدة دولياً، وبيانات إشعاع شمسي مرجعية، ومعايير شركات التوزيع الأردنية الثلاث (JEPCO، IDECO، EDCO). جميع الحسابات قابلة للتدقيق، ومجانية 100%، ولا تُشكّل بديلاً عن الدراسة الميدانية النهائية المعتمدة من مهندس مختص.
          </p>
        </header>

        {/* 1. Irradiance & Climate Data */}
        <div className="space-y-3">
          <h3 className="font-display text-lg sm:text-xl font-bold text-emerald-900">
            أولاً: مصادر بيانات الإشعاع الشمسي والمناخ
          </h3>
          <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed">
            تعتمد المنصة على قاعدة بيانات <strong className="text-slate-950">PVGIS 5.3</strong> الصادرة عن المفوضية الأوروبية (Joint Research Centre)، والمعززة ببيانات <strong className="text-slate-950">Global Solar Atlas</strong> للبنك الدولي. تُستخدم بيانات السنة المناخية النموذجية (TMY - Typical Meteorological Year) لكل محافظة أردنية، وتشمل:
          </p>
          <ul className="space-y-2 text-sm sm:text-[15px] text-slate-700 pr-5 list-disc marker:text-emerald-600">
            <li>
              <strong className="text-slate-900">ساعات الذروة الشمسية (PSH):</strong> تتراوح أفقياً بين{' '}
              <span className="font-mono-num font-semibold">5.21</span> ساعة/يوم في عجلون و
              <span className="font-mono-num font-semibold">5.32</span> في إربد حتى{' '}
              <span className="font-mono-num font-semibold">6.15</span> ساعة/يوم في العقبة، وبمتوسط سنوي{' '}
              <span className="font-mono-num font-semibold">5.45</span> ساعة/يوم للعاصمة عمّان.
            </li>
            <li>
              <strong className="text-slate-900">الإشعاع الأفقي العالمي (GHI):</strong> يُحسب لكل محافظة بناءً على إحداثياتها الجغرافية الدقيقة (خط العرض، خط الطول، والارتفاع عن سطح البحر).
            </li>
            <li>
              <strong className="text-slate-900">درجات الحرارة المحيطة:</strong> تُؤخذ في الاعتبار لحساب <strong className="text-slate-900">الفقد الحراري</strong> للألواح عبر معامل درجة الحرارة (Temperature Coefficient) المُعلن من المُصنّع، والذي يتراوح عادةً بين{' '}
              <span className="font-mono-num" dir="ltr">-0.30%/°C</span> و
              <span className="font-mono-num" dir="ltr">-0.40%/°C</span> للألواح من نوع N-Type TOPCon.
            </li>
          </ul>
        </div>

        {/* 2. Annual Yield Equation & PR */}
        <div className="space-y-3">
          <h3 className="font-display text-lg sm:text-xl font-bold text-emerald-900 flex items-center gap-2">
            <Calculator className="w-5 h-5 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>ثانياً: معادلة حساب الإنتاج السنوي ومعامل الأداء (PR)</span>
          </h3>
          <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed">
            تستخدم المنصة المعادلة الفيزيائية القياسية لحساب الطاقة المنتجة سنوياً:
          </p>
          <div
            role="math"
            aria-label="معادلة الإنتاج السنوي: الطاقة السنوية تساوي القدرة المركبة ضرب الإشعاع على مستوى الألواح ضرب معامل الأداء الصافي"
            className="formula-box bg-white border border-slate-300 rounded-xl px-5 py-4 text-center"
          >
            <code className="font-mono-num text-base sm:text-lg font-bold text-slate-950" dir="ltr">
              E_annual = P_peak × H_POA × PR_pure
            </code>
          </div>
          <ul className="space-y-1.5 text-sm sm:text-[15px] text-slate-700 pr-5 list-disc marker:text-emerald-600">
            <li>
              <strong className="font-mono-num text-slate-900" dir="ltr">E_annual:</strong> الطاقة السنوية المنتجة (كيلوواط/ساعة).
            </li>
            <li>
              <strong className="font-mono-num text-slate-900" dir="ltr">P_peak:</strong> السعة الإجمالية للألواح (كيلوواط ذروة - kWp).
            </li>
            <li>
              <strong className="font-mono-num text-slate-900" dir="ltr">H_POA:</strong> الإشعاع الساقط على مستوى الألواح (كيلوواط/ساعة/م²/سنة)، ويُحسب ديناميكياً بناءً على زاوية الميل والاتجاه (Azimuth).
            </li>
            <li>
              <strong className="font-mono-num text-slate-900" dir="ltr">PR_pure:</strong> معامل الأداء الصافي، ويُحسب بطرح الفواقد السبعة الرئيسية وفق معيار <strong className="text-slate-900">IEC 61724</strong>:
            </li>
          </ul>
          <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-xs sm:text-sm text-slate-700 list-decimal list-inside">
            {SEVEN_IEC_LOSSES.map((loss) => (
              <li
                key={loss.label}
                className="bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 leading-relaxed"
              >
                <strong className="text-slate-900">{loss.label}:</strong>{' '}
                <span className="font-mono-num text-emerald-900 font-semibold">{loss.value}</span>
              </li>
            ))}
          </ol>
          <p className="text-sm text-slate-800 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 leading-relaxed">
            <strong>القيمة المعتمدة لـ PR في حساباتنا: 0.76 – 0.82</strong> (بمتوسط ~0.79 في عمّان و~0.76 في العقبة الحارة)، وهي قيم واقعية للمناخ الأردني بعد خصم جميع الفواقد الحرارية والغبارية والكهربائية.
          </p>
        </div>

        {/* 3. Jordan Distribution Utilities */}
        <div className="space-y-3">
          <h3 className="font-display text-lg sm:text-xl font-bold text-emerald-900">
            ثالثاً: معايير شركات التوزيع الأردنية (JEPCO / IDECO / EDCO)
          </h3>
          <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed">
            تلتزم حسابات المنصة بالحدود التنظيمية الصادرة عن هيئة تنظيم قطاع الطاقة والمعادن (EMRC) وشركات التوزيع:
          </p>
          <ul className="space-y-2 text-sm sm:text-[15px] text-slate-700 pr-5 list-disc marker:text-emerald-600">
            <li>
              <strong className="text-slate-900">عداد 1 فاز:</strong> يُسمح نظرياً بربط عاكس حتى{' '}
              <span className="font-mono-num font-semibold">5.0 kW AC</span> (وحتى{' '}
              <span className="font-mono-num font-semibold">6.0 kWp DC</span> بنسبة تحميل مناسبة)، لكن الحد الفعلي يتراوح بين{' '}
              <span className="font-mono-num font-semibold">3.6 kW</span> و
              <span className="font-mono-num font-semibold">5.0 kW</span> حسب <strong>استيعاب المحول المغذي</strong> في الحي.
            </li>
            <li>
              <strong className="text-slate-900">عداد 3 فاز:</strong> إلزامي للأنظمة التي تتجاوز{' '}
              <span className="font-mono-num font-semibold">5.0 kW AC</span>، ويتطلب ترقية الاشتراك (مخصص تقريبي{' '}
              <span className="font-mono-num font-semibold">320</span> دينار أردني لدى JEPCO).
            </li>
            <li>
              <strong className="text-slate-900">نسبة التحميل (DC/AC Ratio):</strong> تتراوح عادةً بين{' '}
              <span className="font-mono-num font-semibold">1.10</span> و
              <span className="font-mono-num font-semibold">1.25</span> حسب نوع العاكس وتوصيات المُصنّع.
            </li>
            <li>
              <strong className="text-slate-900">نظام صافي الفوترة (Net Billing):</strong> تُسوّى الطاقة الفائضة المصدّرة وفق تعرفة التصدير المعتمدة من EMRC ({' '}
              <span className="font-mono-num font-semibold">45</span> فلس/ك.و.س للقطاع المنزلي و
              <span className="font-mono-num font-semibold">55</span> فلس/ك.و.س للقطاع التجاري والصناعي)، ولا تُرحّل كرصيد نقدي قابل للسحب.
            </li>
          </ul>
        </div>

        {/* 4. 25-Year Financial Assumptions Table */}
        <div className="space-y-3">
          <h3 className="font-display text-lg sm:text-xl font-bold text-emerald-900">
            رابعاً: افتراضات الحسابات المالية (25 سنة)
          </h3>
          <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed">
            تستند المقارنة المالية على مدى العمر الافتراضي للنظام (25 سنة) إلى الافتراضات التالية:
          </p>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table
              className="assumptions-table w-full min-w-[540px] border-collapse text-xs sm:text-sm"
              aria-label="جدول الافتراضات المالية لمدة 25 سنة"
            >
              <thead>
                <tr className="bg-emerald-700 text-white">
                  <th scope="col" className="text-right font-bold px-4 py-3 border-b border-emerald-800">
                    البند
                  </th>
                  <th scope="col" className="text-right font-bold px-4 py-3 border-b border-emerald-800">
                    القيمة المعتمدة
                  </th>
                  <th scope="col" className="text-right font-bold px-4 py-3 border-b border-emerald-800">
                    المصدر
                  </th>
                </tr>
              </thead>
              <tbody>
                {FINANCIAL_ASSUMPTIONS.map((row, idx) => (
                  <tr
                    key={row.item}
                    className={idx % 2 === 1 ? 'bg-slate-50/80' : 'bg-white'}
                  >
                    <td className="px-4 py-3 font-semibold text-slate-900 border-t border-slate-200">
                      {row.item}
                    </td>
                    <td className="px-4 py-3 text-slate-700 font-mono-num border-t border-slate-200">
                      {row.value}
                    </td>
                    <td className="px-4 py-3 text-slate-600 border-t border-slate-200">
                      {row.source}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 5. Engineering & Legal Disclaimer */}
        <div className="space-y-4">
          <h3 className="font-display text-lg sm:text-xl font-bold text-emerald-900">
            خامساً: إخلاء المسؤولية الهندسي والقانوني
          </h3>

          <div
            role="note"
            className="disclaimer-box bg-amber-50 border border-amber-200 border-r-4 border-r-amber-500 rounded-xl p-4 sm:p-5 space-y-2 text-sm text-amber-950 leading-relaxed"
          >
            <div className="flex items-center gap-2 font-bold">
              <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
              <span>تنويه هام:</span>
            </div>
            <p>
              جميع الأرقام والنتائج الصادرة عن حاسبات «شمسنا الأردن» هي <strong>تقديرات جدوى أولية</strong> لأغراض التخطيط والمقارنة فقط، ولا تُشكّل تصميماً تنفيذياً نهائياً (Final Design)، ولا عرض سعر تعاقدياً أو التزاماً مالياً، ولا بديلاً عن الدراسة الميدانية المعتمدة.
            </p>
          </div>

          <div className="space-y-2">
            <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
              <span>للتصميم النهائي والاعتماد الرسمي، يجب:</span>
            </div>
            <ol className="space-y-1.5 text-sm text-slate-700 pr-5 list-decimal marker:font-bold marker:text-emerald-700">
              <li>إجراء <strong>كشف ميداني</strong> لفحص سلامة السطح الإنشائية ومسار الظلال الفعلي.</li>
              <li>التحقق من <strong>استيعاب محول شبكة التوزيع</strong> في موقع المشروع.</li>
              <li>إعداد <strong>مخطط أحادي الخط (SLD)</strong> مختوم من مهندس مختص مسجل في نقابة المهندسين الأردنيين.</li>
              <li>الحصول على <strong>موافقة الربط الرسمية</strong> من شركة التوزيع المختصة قبل بدء التنفيذ.</li>
            </ol>
          </div>

          <div className="engineer-signature bg-emerald-50 border border-emerald-200 border-r-4 border-r-emerald-600 rounded-xl px-5 py-4 space-y-1">
            <p className="text-sm font-bold text-emerald-950 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
              <span>الإشراف الهندسي: م. مؤمنة أحمد العليمات</span>
            </p>
            <p className="text-xs sm:text-sm text-emerald-900">
              بكالوريوس هندسة صناعية | ماجستير هندسة طاقة متجددة | نقابة المهندسين الأردنيين
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default EngineeringMethodologySection;
