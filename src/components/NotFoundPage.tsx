import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  Compass,
  Cpu,
  Wrench,
} from 'lucide-react';
import { SEOHead } from './SEOHead';

interface NotFoundPageProps {
  attemptedPath?: string;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({ attemptedPath }) => {
  return (
    <>
      <SEOHead
        title="404 — الصفحة غير موجودة | شمسنا الأردن"
        description="لم يتم العثور على الصفحة المطلوبة في منصة شمسنا الأردن. انتقل إلى الحاسبة الشمسية أو دليل المعدات والتركيب."
        canonicalPath={attemptedPath || '/404'}
        noIndex
      />
      <section dir="rtl" className="max-w-4xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
        <div className="bg-white border border-slate-200 rounded-3xl shadow-sm p-6 sm:p-10 text-center space-y-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 mx-auto">
            <AlertTriangle className="w-8 h-8" aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <div className="font-mono-num text-xs font-extrabold tracking-widest uppercase text-amber-700">
              HTTP 404 · PAGE NOT FOUND
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
              عذراً، الصفحة المطلوبة غير موجودة
            </h1>
            <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
              قد يكون الرابط الذي طلبته غير صحيح أو تم نقله إلى مسار أحدث داخل منصة{' '}
              <strong className="text-slate-900">شمسنا الأردن</strong>. يمكنك العودة مباشرة إلى
              الحاسبة الهندسية أو الأدلة التقنية المحدثة أدناه.
            </p>
            {attemptedPath && (
              <div className="inline-block mt-1 px-3 py-1 rounded-lg bg-slate-100 border border-slate-200 font-mono-num text-xs text-slate-600" dir="ltr">
                {attemptedPath}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 text-right">
            <Link
              to="/calculator"
              className="group bg-amber-400 hover:bg-amber-500 text-slate-950 rounded-2xl p-4 transition-colors flex flex-col justify-between gap-2 shadow-xs"
            >
              <Calculator className="w-5 h-5 text-slate-900" aria-hidden="true" />
              <div>
                <div className="font-extrabold text-sm">الحاسبة الشمسية</div>
                <div className="text-xs text-slate-800 mt-0.5">ابدأ الحساب الفوري</div>
              </div>
            </Link>

            <Link
              to="/equipment"
              className="group bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-900 rounded-2xl p-4 transition-colors flex flex-col justify-between gap-2"
            >
              <Cpu className="w-5 h-5 text-amber-600" aria-hidden="true" />
              <div>
                <div className="font-extrabold text-sm">دليل المعدات والقطع</div>
                <div className="text-xs text-slate-600 mt-0.5">الألواح، العواكس، الكوابل</div>
              </div>
            </Link>

            <Link
              to="/installation"
              className="group bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-900 rounded-2xl p-4 transition-colors flex flex-col justify-between gap-2"
            >
              <Wrench className="w-5 h-5 text-emerald-700" aria-hidden="true" />
              <div>
                <div className="font-extrabold text-sm">خطوات التركيب والتراخيص</div>
                <div className="text-xs text-slate-600 mt-0.5">JEPCO · IDECO · EDCO</div>
              </div>
            </Link>

            <Link
              to="/pro-calculator"
              className="group bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-900 rounded-2xl p-4 transition-colors flex flex-col justify-between gap-2"
            >
              <Compass className="w-5 h-5 text-slate-700" aria-hidden="true" />
              <div>
                <div className="font-extrabold text-sm">الحاسبة المتطورة</div>
                <div className="text-xs text-slate-600 mt-0.5">التدقيق المالي والهندسي</div>
              </div>
            </Link>
          </div>

          <div className="pt-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-sm font-bold text-slate-700 hover:text-amber-700 underline underline-offset-4"
            >
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
              <span>العودة إلى الصفحة الرئيسية</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
};

export default NotFoundPage;
