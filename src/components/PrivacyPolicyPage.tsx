import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  FileText,
  Lock,
  Mail,
  MessageCircle,
  Phone,
  Scale,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';

interface PrivacyPolicyPageProps {
  onBackHome: () => void;
}

export const PrivacyPolicyPage: React.FC<PrivacyPolicyPageProps> = ({ onBackHome }) => {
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
            <span className="font-semibold text-amber-800">سياسة الخصوصية</span>
          </div>
          <span className="font-mono-num tabular-nums text-slate-500">
            آخر تحديث: ديسمبر 2026
          </span>
        </div>

        {/* Main Header Card */}
        <header className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-extrabold text-emerald-800">
            <ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
            <span>الخصوصية وحماية البيانات · إفصاحات إعلانات Google AdSense</span>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
            سياسة الخصوصية وحماية البيانات — منصة شمسنا الأردن
          </h1>

          <p className="text-sm sm:text-base text-slate-700 leading-relaxed">
            تلتزم منصة <strong>«شمسنا الأردن» (engpvjo.com)</strong> بحماية خصوصية زوارها ومستخدميها. توضح هذه السياسة كيفية معالجة المعلومات وملفات تعريف الارتباط والتخزين المحلي عند استخدامك للمقالات والأدوات الهندسية في الموقع.
          </p>
        </header>

        {/* Policy Body */}
        <article className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-7 text-sm sm:text-base text-slate-700 leading-relaxed">
          {/* 1 */}
          <section className="space-y-3">
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <span className="font-mono-num text-amber-700">1.</span>
              <span>المعلومات التي نجمعها</span>
            </h2>
            <ul className="space-y-2.5 pr-1">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-1" aria-hidden="true" />
                <span>
                  <strong className="text-slate-900">المعلومات التي تقدمها طوعاً: </strong>
                  عند التواصل معنا عبر نماذج الاتصال أو طلب استشارة هندسية أو مراجعة عرض سعر، قد نجمع اسمك، بريدك الإلكتروني، رقم هاتفك أو واتساب، ومعلومات أساسية عن مشروعك (مثل المحافظة، موقع المشروع، نوع السطح، واستهلاك الطاقة الشهري) لتقديم خدمة وتقدير هندسي دقيق.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-1" aria-hidden="true" />
                <span>
                  <strong className="text-slate-900">مدخلات الحاسبات المجانية: </strong>
                  البيانات التي تدخلها في الحاسبات الهندسية (مثل قيمة الفاتورة، الاستهلاك، زاوية الميل، أو سعة البطاريات) تُعالج بغرض إظهار النتائج والتقرير الفوري، ولا يتطلب استخدام الحاسبات إنشاء حساب أو دفع أي رسوم.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-1" aria-hidden="true" />
                <span>
                  <strong className="text-slate-900">البيانات التقنية وملفات تعريف الارتباط (Cookies): </strong>
                  قد يتم جمع بيانات تصفح قياسية غير معرِّفة للشخص (مثل نوع المتصفح، نظام التشغيل، الصفحات المُزارة، وملفات الارتباط الخاصة بالتحليل والإعلانات) لضمان استقرار الموقع وتحسين تجربة الاستخدام.
                </span>
              </li>
            </ul>
          </section>

          <hr className="border-slate-100" />

          {/* 2 */}
          <section className="space-y-3">
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <span className="font-mono-num text-amber-700">2.</span>
              <span>كيفية استخدام المعلومات</span>
            </h2>
            <p className="text-slate-700">
              نستخدم المعلومات المجمعة للأغراض المشروعة التالية فقط:
            </p>
            <ul className="space-y-2 pr-1">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-1" aria-hidden="true" />
                <span>تقديم تقديرات هندسية أولية، وتقارير جدوى مجانية، واستشارات فنية دقيقة.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-1" aria-hidden="true" />
                <span>الرد على استفساراتك وطلبات مراجعة عروض الأسعار أو تنسيق المعاينات الميدانية.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-1" aria-hidden="true" />
                <span>
                  تحسين محتوى الموقع وأدواته المجانية (مثل حاسبة الطاقة الشمسية، حاسبة بطاريات الليثيوم، ومحسّن زاوية الميل).
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-1" aria-hidden="true" />
                <span>
                  عرض إعلانات ذات صلة باهتماماتك عبر شبكة جوجل (Google AdSense) بما يدعم تشغيل المنصة وإتاحة جميع أدواتها للجمهور مجاناً دون أي مقابل مادي.
                </span>
              </li>
            </ul>
          </section>

          <hr className="border-slate-100" />

          {/* 3 */}
          <section className="space-y-3">
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <span className="font-mono-num text-amber-700">3.</span>
              <span>ملفات تعريف الارتباط وإعلانات جوجل (Google AdSense)</span>
            </h2>
            <p>
              يستخدم هذا الموقع خدمة <strong>Google AdSense</strong> لعرض الإعلانات. تستعين Google وموردو الطرف الثالث وشبكات الإعلانات بملفات تعريف الارتباط (Cookies)، بما في ذلك ملف تعريف الارتباط الخاص بـ <strong>DoubleClick</strong>، لعرض إعلانات مخصصة للمستخدمين استناداً إلى زياراتهم السابقة لهذا الموقع أو لمواقع أخرى على شبكة الإنترنت.
            </p>
            <p>
              يمكنك تعطيل استخدام ملفات تعريف الارتباط للإعلانات المخصصة عبر{' '}
              <a
                href="https://adssettings.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold text-amber-800 hover:text-slate-900 underline underline-offset-4"
              >
                <span>إعدادات إعلانات Google</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>{' '}
              أو تعطيل ملفات ارتباط بعض موردي الطرف الثالث عبر{' '}
              <a
                href="https://www.aboutads.info/choices/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold text-amber-800 hover:text-slate-900 underline underline-offset-4"
              >
                <span>aboutads.info</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>{' '}
              كما تخضع الإعلانات والخدمات التحليلية لسياسة خصوصية Google.
            </p>
            <p>
              <strong className="text-slate-900">التخزين المحلي في المتصفح (localStorage): </strong>
              تُحفظ المشاريع المقارَنة وقوائم فحص عروض الأسعار وتفضيلات اللغة محلياً داخل متصفحك فقط دون إنشاء حساب أو إرسالها إلى خوادم خارجية ما لم تختر إرسال طلب تواصل أو عرض سعر طوعاً.
            </p>
          </section>

          <hr className="border-slate-100" />

          {/* 4 */}
          <section className="space-y-2.5">
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <span className="font-mono-num text-amber-700">4.</span>
              <span>حماية البيانات</span>
            </h2>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 flex items-start gap-3">
              <Lock className="w-5 h-5 text-slate-700 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                نتخذ إجراءات أمنية معقولة (تقنية وإدارية) لحماية معلوماتك من الوصول غير المصرح به أو التعديل أو الإفصاح أو الإتلاف، كما لا نجمع أي بيانات بطاقات ائتمان أو معلومات بنكية لكون الموقع مجانياً بالكامل. ومع ذلك، لا يوجد نظام إلكتروني آمن بنسبة 100%، ونحن لا نضمن الأمان المطلق للبيانات المنقولة عبر الإنترنت.
              </p>
            </div>
          </section>

          <hr className="border-slate-100" />

          {/* 5 */}
          <section className="space-y-2.5">
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <span className="font-mono-num text-amber-700">5.</span>
              <span>مشاركة المعلومات مع أطراف ثالثة</span>
            </h2>
            <p>
              نحن لا نبيع أو نؤجر أو نشارك معلوماتك الشخصية القابلة للتحديد مع أطراف ثالثة لأغراض تسويقية أو تجارية. قد نشارك المعلومات فقط مع:
            </p>
            <ul className="space-y-2 pr-1">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-1" aria-hidden="true" />
                <span>
                  مزودي الخدمات التقنية الذين يساعدوننا في تشغيل الموقع (مثل استضافة الويب وخدمات الخرائط)، والملتزمين بالسرية التامة.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-1" aria-hidden="true" />
                <span>
                  الجهات القانونية أو التنظيمية المختصة إذا طُلب منا ذلك بموجب قانون ساري المفعول في المملكة الأردنية الهاشمية.
                </span>
              </li>
            </ul>
          </section>

          <hr className="border-slate-100" />

          {/* 6 */}
          <section className="space-y-2.5">
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <span className="font-mono-num text-amber-700">6.</span>
              <span>حقوقك</span>
            </h2>
            <div className="flex items-start gap-2.5">
              <UserCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                يحق لك طلب الوصول إلى المعلومات الشخصية التي لدينا عنك، أو طلب تصحيحها أو حذفها بالكامل، أو إلغاء أي تواصل أو اشتراك في أي وقت عبر التواصل معنا مباشرة عبر قنوات الاتصال الموضحة أدناه.
              </p>
            </div>
          </section>

          <hr className="border-slate-100" />

          {/* 7 */}
          <section className="space-y-2.5">
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <span className="font-mono-num text-amber-700">7.</span>
              <span>روابط لمواقع أخرى</span>
            </h2>
            <p>
              قد يحتوي موقعنا على روابط لمواقع ومراجع خارجية (مثل الجهات التنظيمية وشركات التوزيع وقاعدة بيانات PVGIS ومصادر الأخبار العلمية). نحن لسنا مسؤولين عن ممارسات الخصوصية أو محتوى تلك المواقع، وننصحك بقراءة سياسات الخصوصية الخاصة بها عند مغادرة موقعنا.
            </p>
          </section>

          <hr className="border-slate-100" />

          {/* 8 */}
          <section className="space-y-4">
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <span className="font-mono-num text-amber-700">8.</span>
              <span>التواصل معنا</span>
            </h2>
            <p>
              إذا كان لديك أي استفسار حول سياسة الخصوصية هذه أو رغبت في ممارسة أي من حقوقك المتعلقة ببياناتك، يرجى التواصل معنا عبر:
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
            <Scale className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
            <span>اطلع أيضاً على شروط استخدام المنصة وإخلاء المسؤولية الهندسي:</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              to="/terms"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-1.5 font-extrabold text-amber-800 hover:text-slate-900 underline underline-offset-4"
            >
              <FileText className="w-4 h-4" aria-hidden="true" />
              <span>شروط الاستخدام وإخلاء المسؤولية</span>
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

export default PrivacyPolicyPage;
