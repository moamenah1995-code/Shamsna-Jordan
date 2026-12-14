import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Mail,
  MessageCircle,
  Phone,
  Scale,
  ShieldCheck,
} from 'lucide-react';

interface TermsOfServicePageProps {
  onBackHome: () => void;
}

export const TermsOfServicePage: React.FC<TermsOfServicePageProps> = ({ onBackHome }) => {
  return (
    <section dir="rtl" className="py-10 sm:py-14 bg-slate-50 min-h-[75vh]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        {/* Breadcrumb */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 font-bold text-slate-900 hover:text-amber-700 transition-colors cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span>العودة إلى الصفحة الرئيسية</span>
            </button>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-semibold text-amber-800">شروط الاستخدام</span>
          </div>
          <span className="font-mono-num tabular-nums text-slate-500">
            آخر تحديث: ديسمبر 2026
          </span>
        </div>

        {/* Main Header Card */}
        <header className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-extrabold text-amber-800">
            <Scale className="w-4 h-4 text-amber-700" aria-hidden="true" />
            <span>الشروط والأحكام القانونية · منصة شمسنا الأردن (مجانية 100%)</span>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
            شروط الاستخدام وإخلاء المسؤولية الهندسي
          </h1>

          <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
            مرحباً بك في منصة <strong>«شمسنا الأردن» (engpvjo.com)</strong>. يرجى قراءة هذه الشروط بعناية قبل استخدام الموقع وأدواته الهندسية المجانية. باستخدامك للموقع، فإنك توافق على الالتزام بهذه الشروط والأحكام.
          </p>
        </header>

        {/* Terms Body */}
        <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-7 text-sm sm:text-base text-slate-700 leading-relaxed">
          {/* 1 */}
          <section className="space-y-2.5">
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <span className="font-mono-num text-amber-700">1.</span>
              <span>طبيعة الخدمة</span>
            </h2>
            <p>
              تقدم «شمسنا الأردن» منصة إلكترونية مجانية تهدف إلى توفير معلومات هندسية، ومقالات علمية وتعليمية، وأدوات حسابية أولية (مثل حاسبة تكلفة وإنتاج الطاقة الشمسية، وحاسبة البطاريات، ومحسّن زاوية الميل) لمساعدة أصحاب المنازل والمهندسين في الأردن على فهم مبادئ وجدوى أنظمة الطاقة الشمسية.
            </p>
          </section>

          <hr className="border-slate-100" />

          {/* 2 - Critical Engineering Disclaimer */}
          <section className="bg-amber-50/70 border border-amber-300 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-800 shrink-0" aria-hidden="true" />
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
                2. إخلاء المسؤولية الهندسي الهام (Engineering Disclaimer)
              </h2>
            </div>

            <p className="text-xs sm:text-sm font-bold text-amber-950">
              يرجى قراءة هذا البند بعناية:
            </p>

            <div className="space-y-3 text-xs sm:text-sm text-slate-800 leading-relaxed">
              <p>
                <strong className="text-slate-950">تقديرات أولية فقط: </strong>
                جميع النتائج والأرقام التي تنتجها «حاسبة الطاقة الشمسية» أو أي أداة أخرى في الموقع هي تقديرات أولية تقريبية تعتمد على مدخلات المستخدم ومعايير هندسية قياسية (مثل بيانات الإشعاع الشمسي من PVGIS 5.3، ومعاملات الأداء الحراري والبيئي المقدّرة).
              </p>

              <div className="space-y-2">
                <p>
                  <strong className="text-slate-950">لا تغني عن الدراسة الميدانية: </strong>
                  هذه التقديرات لا تعتبر بديلاً عن التصميم الهندسي التنفيذي. أي مشروع طاقة شمسية يتطلب زيارة ميدانية إلزامية من قبل مهندس مختص لتقييم:
                </p>
                <ul className="space-y-2 pr-1">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>الأحمال الإنشائية للسطح وملاءمته للتركيب.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>تحليل الظل الدقيق (Shading Analysis) باستخدام أدوات احترافية.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>فحص حالة الشبكة الكهربائية الداخلية ومطابقتها للكود الكهربائي الأردني.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>تحديد المقاطع العرضية الدقيقة للكابلات وأماكن وضع قواطع الحماية.</span>
                  </li>
                </ul>
              </div>

              <div className="bg-white/85 border border-amber-200 rounded-xl p-3.5 text-slate-900">
                <strong>إخلاء المسؤولية: </strong>
                لا تتحمل منصة «شمسنا الأردن» أو المشرفون الهندسيون عليها أي مسؤولية قانونية أو مالية عن أي خسائر، أضرار، أو نقص في الإنتاج ينتج عن الاعتماد الكلي على تقديرات الموقع دون إجراء دراسة ميدانية وتصميم تنفيذي معتمد.
              </div>
            </div>
          </section>

          <hr className="border-slate-100" />

          {/* 3 */}
          <section className="space-y-2.5">
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <span className="font-mono-num text-amber-700">3.</span>
              <span>الملكية الفكرية</span>
            </h2>
            <p>
              جميع المحتويات المنشورة على هذا الموقع، بما في ذلك النصوص، المقالات الهندسية، الرسوم البيانية، شعارات الموقع، ومنطق عمل الحاسبات، هي ملكية فكرية حصرية لـ «شمسنا الأردن» ومحمية بموجب قوانين حقوق النشر في المملكة الأردنية الهاشمية. يُسمح بالاقتباس لأغراض تعليمية غير تجارية بشرط ذكر المصدر ورابط الموقع بوضوح.
            </p>
          </section>

          <hr className="border-slate-100" />

          {/* 4 */}
          <section className="space-y-2.5">
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <span className="font-mono-num text-amber-700">4.</span>
              <span>سلوك المستخدم</span>
            </h2>
            <p>
              يوافق المستخدم على عدم استخدام الموقع لأي غرض غير قانوني أو محظور، بما في ذلك محاولة اختراق الموقع، أو تعطيل خدماته، أو إدخال بيانات خاطئة ومتعمدة في الحاسبات لإنتاج نتائج مضللة، أو استخدام المحتوى بطريقة تنتهك حقوق الآخرين.
            </p>
          </section>

          <hr className="border-slate-100" />

          {/* 5 */}
          <section className="space-y-2.5">
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <span className="font-mono-num text-amber-700">5.</span>
              <span>دقة المعلومات</span>
            </h2>
            <p>
              نبذل قصارى جهدنا لضمان دقة المعلومات الهندسية والأخبار المنشورة وتحديثها باستمرار وفق أحدث تعليمات هيئة تنظيم قطاع الطاقة والمعادن (EMRC) وشركات التوزيع الأردنية. ومع ذلك، لا نضمن أن تكون جميع المعلومات خالية تماماً من الأخطاء أو الانقطاعات، ونحتفظ بالحق في تعديل أو تحديث أي معلومة دون إشعار مسبق.
            </p>
          </section>

          <hr className="border-slate-100" />

          {/* 6 */}
          <section className="space-y-2.5">
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <span className="font-mono-num text-amber-700">6.</span>
              <span>التعديلات على الشروط</span>
            </h2>
            <p>
              تحتفظ «شمسنا الأردن» بالحق في تعديل هذه الشروط في أي وقت. سيتم نشر التعديلات على هذه الصفحة مع تحديث تاريخ «آخر تحديث». استمرارك في استخدام الموقع بعد أي تعديلات يعني قبولك للشروط الجديدة.
            </p>
          </section>

          <hr className="border-slate-100" />

          {/* 7 */}
          <section className="space-y-2.5">
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <span className="font-mono-num text-amber-700">7.</span>
              <span>القانون الحاكم</span>
            </h2>
            <p>
              تخضع هذه الشروط وتُفسر وفقاً لقوانين المملكة الأردنية الهاشمية، وأي نزاع ينشأ عنها يخضع للاختصاص الحصري للمحاكم الأردنية المختصة.
            </p>
          </section>

          <hr className="border-slate-100" />

          {/* 8 */}
          <section className="space-y-4">
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <span className="font-mono-num text-amber-700">8.</span>
              <span>التواصل</span>
            </h2>
            <p>
              لأي استفسار بشأن شروط الاستخدام هذه أو لطلب استشارة هندسية أو زيارة ميدانية، يرجى التواصل عبر:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <a
                href="mailto:moamenah1995@gmail.com"
                className="bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl p-4 flex items-center gap-3 transition-colors"
              >
                <Mail className="w-5 h-5 text-amber-700 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-xs text-slate-500">البريد الإلكتروني</div>
                  <div
                    dir="ltr"
                    className="font-mono-num text-xs sm:text-sm font-bold text-slate-900 truncate"
                  >
                    moamenah1995@gmail.com
                  </div>
                </div>
              </a>

              <a
                href="tel:+962770795947"
                className="bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl p-4 flex items-center gap-3 transition-colors"
              >
                <Phone className="w-5 h-5 text-slate-800 shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-xs text-slate-500">الهاتف المباشر</div>
                  <div dir="ltr" className="font-mono-num text-xs sm:text-sm font-bold text-slate-900">
                    +962 77 079 5947
                  </div>
                </div>
              </a>

              <a
                href="https://wa.me/962770795947"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-emerald-50/70 hover:bg-emerald-100/70 border border-emerald-200 rounded-xl p-4 flex items-center gap-3 transition-colors"
              >
                <MessageCircle className="w-5 h-5 text-emerald-700 shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-xs text-emerald-800 font-semibold">واتساب (WhatsApp)</div>
                  <div dir="ltr" className="font-mono-num text-xs sm:text-sm font-bold text-emerald-950">
                    +962 77 079 5947
                  </div>
                </div>
              </a>
            </div>
          </section>
        </article>

        {/* Related Legal Pages Strip */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm">
          <div className="flex items-center gap-2 text-slate-600">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>راجع أيضاً سياسة حماية البيانات والخصوصية للمنصة:</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              to="/privacy"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="font-extrabold text-emerald-800 hover:text-slate-900 underline underline-offset-4"
            >
              سياسة الخصوصية
            </Link>
            <Link
              to="/about"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="font-bold text-slate-700 hover:text-slate-900 underline underline-offset-4"
            >
              من نحن واتصل بنا
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default TermsOfServicePage;
