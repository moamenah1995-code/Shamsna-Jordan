import React from 'react';
import {
  AlertTriangle,
  Award,
  Building2,
  CheckCircle2,
  FileCheck,
  MapPin,
  Quote,
  Scale,
  ShieldCheck,
} from 'lucide-react';

interface EngineeringTrustSectionProps {
  onOpenReportModal: () => void;
}

const VERIFIED_PORTFOLIO_PROJECTS = [
  {
    id: 'amman-villa',
    cityAr: 'عمّان — دابوق',
    utility: 'JEPCO · 3 فاز',
    sizeKwp: '8.54 kWp',
    specsAr: '14 لوحاً 610W N-Type TOPCon · عاكس Huawei SUN2000-8KTL',
    beforeAfterAr: 'تخفيض الفاتورة من ~195 د.أ شهرياً إلى رسوم الخدمة الثابتة وبنسبة تغطية 96% سنوياً.',
    noteAr: 'زاوية ميل 28° جنوباً مع ترفيع خزان المياه وتفادي ظل التصوينة بالكامل.',
  },
  {
    id: 'irbid-home',
    cityAr: 'إربد — الحي الشرقي',
    utility: 'IDECO · 1 فاز',
    sizeKwp: '4.27 kWp',
    specsAr: '7 ألواح 610W Mono-PERC · عاكس Sungrow 4kW · كوابل 6mm² + SPD Type 2',
    beforeAfterAr: 'استهلاك 580 kWh/شهر — إنتاج سنوي فعلي 7,120 kWh واسترداد محسوب خلال 5.4 سنوات.',
    noteAr: 'تركيب على سطح خرساني مع مانع تسرب EPDM ومقاومة تأريض مقاسة 2.8 أوم.',
  },
  {
    id: 'aqaba-commercial',
    cityAr: 'العقبة — المنطقة التجارية',
    utility: 'EDCO · 3 فاز',
    sizeKwp: '24.4 kWp',
    specsAr: '40 لوحاً 610W · عاكس GoodWe 25kW IP65 · حماية ساحلية ضد التآكل',
    beforeAfterAr: 'معايرة معامل الفقد الحراري (صيف العقبة >42°C) — وفر سنوي ~4,650 د.أ بعد الصيانة.',
    noteAr: 'تطبيق هيكل ألمنيوم 6005-T5 وبراغي SS316 لمقاومة الرطوبة الملحية وزاوية 24°.',
  },
];

const CLIENT_TESTIMONIALS = [
  {
    nameAr: 'م. طارق الحوامدة',
    roleAr: 'صاحب منزل — عمّان',
    quoteAr:
      'أكثر ما أفادني أن الحاسبة أظهرت لي شرط تحويل العداد إلى 3 فاز قبل التعاقد، كما كشفت أن عرض سعر رخيص كان يتجاهل كوابل 10mm² وقواطع SPD.',
  },
  {
    nameAr: 'أحمد النمري',
    roleAr: 'منشأة تجارية — إربد',
    quoteAr:
      'قارنت جدول التدفقات النقدية لـ 25 سنة مع العروض المقدمة لي، واكتشفت أن بعض الشركات تفترض إنتاجاً ثابتاً بدون احتساب تدهور الألواح أو استبدال العاكس.',
  },
  {
    nameAr: 'م. ريم الزغول',
    roleAr: 'مهندسة تصميم طاقة شمسية — الزرقاء',
    quoteAr:
      'أداة محاكاة الظلال ثلاثية الأبعاد وفحص Cold Voc (-2°C) وفّرت علينا وقتاً طويلاً أثناء إعداد ملفات التراخيص والربط مع JEPCO.',
  },
];

export const EngineeringTrustSection: React.FC<EngineeringTrustSectionProps> = ({
  onOpenReportModal,
}) => {
  return (
    <section id="engineering-trust" className="py-12 sm:py-16 bg-slate-50 border-t border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
        {/* 1. الإشراف الهندسي والاعتماد */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 lg:p-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Lead Engineer Identity & Credentials */}
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-semibold text-amber-700 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>الإشراف الهندسي والمنهجية المعتمدة</span>
              </p>

              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 text-balance">
                منصة أردنية مستقلة بإشراف مهندس طاقة متجددة وكهربائية معتمد
              </h2>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                أُنشئت منصة «شمسنا الأردن» لمعالجة التفاوت الكبير في عروض الأسعار السوقية ومساعدة المواطن والمنشآت في الأردن على امتلاك تقديرات هندسية ومالية دقيقة قبل التوقيع مع أي شركة تركيب. جميع المعادلات مراجعة هندسياً لمطابقة تعليمات هيئة تنظيم قطاع الطاقة والمعادن (EMRC)، وكودات شركات التوزيع الأردنية، ومعايير IEC وNEC وIEEE.
              </p>

              <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm text-slate-700">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>حسابات صافي الفوترة الفعلية بالاعتماد على الاستهلاك (kWh) وشرائح التعرفة</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>التحقق من حدود عداد 1 فاز (≤ 5 kW) ومتطلبات تحويل 3 فاز وتوزيع MPPT</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>استقلالية تامة عن الشركات المُنفّذة وتسعير متدرج واقعي بدون مبالغة تسويقية</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>تحليل مالي لـ 25 سنة يشمل التضخم، الصيانة، استبدال العاكس، IRR، وNPV</span>
                </div>
              </div>
            </div>

            {/* Engineer Credential Card */}
            <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-start gap-4">
                <div
                  className="w-14 h-14 rounded-2xl bg-slate-900 text-amber-400 flex items-center justify-center font-display font-extrabold text-xl shrink-0"
                  aria-hidden="true"
                >
                  م.ع
                </div>
                <div className="space-y-1">
                  <div className="text-[11px] font-bold text-amber-700">
                    الإشراف والتدقيق الهندسي
                  </div>
                  <div className="font-display font-extrabold text-base sm:text-lg text-slate-900">
                    م. مؤمنة أحمد العليمات
                  </div>
                  <div className="text-xs sm:text-sm text-slate-700 font-medium">
                    بكالوريوس هندسة صناعية · ماجستير هندسة طاقة متجددة
                  </div>
                  <div className="text-[11px] text-slate-600 font-semibold">
                    نقابة المهندسين الأردنيين (JEA) · تصميم ومراجعة أنظمة PV وفق EMRC / IEC 61724
                  </div>
                  <div className="text-xs text-emerald-800 font-semibold flex flex-wrap items-center gap-x-2 gap-y-1 pt-1">
                    <span>هاتف / واتساب:</span>
                    <a
                      href="tel:+962770795947"
                      dir="ltr"
                      className="font-mono-num underline underline-offset-2 hover:text-slate-900"
                    >
                      +962 77 079 5947
                    </a>
                    <a
                      href="https://wa.me/962770795947"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-700 hover:text-emerald-900 underline underline-offset-2"
                    >
                      (واتساب)
                    </a>
                  </div>
                  <div className="text-xs text-slate-700 font-semibold flex flex-wrap items-center gap-x-2">
                    <span>البريد الإلكتروني:</span>
                    <a
                      href="mailto:moamenah1995@gmail.com"
                      dir="ltr"
                      className="font-mono-num text-amber-800 underline underline-offset-2 hover:text-slate-900 break-all"
                    >
                      moamenah1995@gmail.com
                    </a>
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4 space-y-2.5 text-xs text-slate-600">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                    <span>مصدر بيانات الإشعاع</span>
                  </span>
                  <span className="font-mono-num font-bold text-slate-900">PVGIS 5.3 / Global Solar Atlas</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Scale className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                    <span>نسبة الأداء (PR ديناميكي)</span>
                  </span>
                  <span className="font-mono-num font-bold text-slate-900">75%–85% (حسب الموقع والظل)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <FileCheck className="w-3.5 h-3.5 text-slate-700" aria-hidden="true" />
                    <span>الامتثال لشركات التوزيع</span>
                  </span>
                  <span className="font-mono-num font-bold text-slate-900">JEPCO · IDECO · EDCO</span>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenReportModal}
                className="w-full py-2.5 px-4 text-xs sm:text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors cursor-pointer"
              >
                تحميل التقرير الهندسي والمالي المفصل (PDF) - مجاني بالكامل
              </button>
              <p className="text-[11px] text-emerald-800 text-center font-semibold">
                هذه الأداة الهندسية مقدمة مجاناً 100% لتعزيز الشفافية في قطاع الطاقة الشمسية الأردني.
              </p>
            </div>
          </div>
        </div>

        {/* 2. معرض أعمال ومشاريع منجزة ومُدقّقة في الأردن */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
                <Building2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>نماذج معايرة هندسية واقعية</span>
              </div>
              <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 mt-0.5">
                معرض أعمال ودراسات مُدقّقة في محافظات الأردن
              </h3>
            </div>
            <span className="text-xs text-slate-500 font-semibold">
              عمّان · إربد · العقبة (قياسات فعلية)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {VERIFIED_PORTFOLIO_PROJECTS.map((proj) => (
              <div
                key={proj.id}
                className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 font-bold text-slate-700">
                      <MapPin className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                      {proj.cityAr}
                    </span>
                    <span dir="ltr" className="font-mono-num font-bold text-emerald-800">
                      {proj.utility}
                    </span>
                  </div>

                  <div dir="ltr" className="font-mono-num text-xl font-extrabold text-slate-900 text-right">
                    {proj.sizeKwp}
                  </div>

                  <p className="text-xs font-semibold text-slate-800 leading-relaxed">
                    {proj.specsAr}
                  </p>
                  <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5 leading-relaxed">
                    {proj.beforeAfterAr}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-600 leading-relaxed">
                  {proj.noteAr}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 3. شهادات وتجارب مستخدمي المنصة */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
              <Quote className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>تجارب موثقة من مستخدمي الحاسبة والمهندسين</span>
            </div>
            <h3 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 mt-0.5">
              شهادات وآراء عملاء ومختصين في السوق الأردني
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {CLIENT_TESTIMONIALS.map((item) => (
              <div
                key={item.nameAr}
                className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3"
              >
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                  «{item.quoteAr}»
                </p>
                <div className="pt-2 border-t border-slate-200">
                  <div className="text-xs font-extrabold text-slate-900">{item.nameAr}</div>
                  <div className="text-[11px] text-slate-500">{item.roleAr}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 4. تحذير قانوني وهندسي واضح */}
        <div className="bg-amber-50/80 border border-amber-300 rounded-2xl p-5 sm:p-6 flex items-start gap-3.5 text-xs sm:text-sm text-slate-800 leading-relaxed">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <div className="font-extrabold text-slate-950">
              تنويه قانوني وهندسي هام (إخلاء مسؤولية عن التقديرات الأولية)
            </div>
            <p>
              جميع الحسابات والأرقام الصادرة عبر موقع «شمسنا الأردن» هي <strong>تقديرات جدوى أولية</strong> مبنية على مدخلاتك وبيانات الإشعاع (PVGIS 5.3) وتعرفة هيئة تنظيم قطاع الطاقة والمعادن (EMRC)، ولا تُعدّ تصميماً تنفيذياً نهائياً أو التزاماً تعاقدياً. يتطلب التصميم النهائي والاعتماد الرسمي إجراء <strong>كشف هندسي ميداني</strong> لفحص سلامة السطح الإنشائية، ومسار الظلال الفعلي، واستيعاب محول شبكة التوزيع، وإصدار مخطط أحادي الخط (SLD) مختوم من مهندس مختص.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
