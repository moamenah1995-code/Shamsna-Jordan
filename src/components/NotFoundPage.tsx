import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calculator,
  Compass,
  Cpu,
  Search,
  Wrench,
} from 'lucide-react';
import { STATIC_SITE_PAGES } from '../data/siteSeoConfig';
import { SEOHead } from './SEOHead';

interface NotFoundPageProps {
  attemptedPath?: string;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({ attemptedPath }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const searchablePages = useMemo(
    () => STATIC_SITE_PAGES.filter((p) => !p.noIndex),
    []
  );

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return searchablePages
      .filter(
        (p) =>
          p.h1.toLowerCase().includes(q) ||
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.canonicalPath.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [query, searchablePages]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchResults.length > 0) {
      navigate(searchResults[0].canonicalPath);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <>
      <SEOHead
        title="404 — الصفحة غير موجودة | شمسنا الأردن"
        description="لم يتم العثور على الصفحة المطلوبة في منصة شمسنا الأردن. ابحث أو انتقل إلى الحاسبة الشمسية أو دليل المعدات والتركيب."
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
              <strong className="text-slate-900">شمسنا الأردن</strong>. ابحث عن الأداة أو
              المحافظة المطلوبة، أو انتقل مباشرة إلى الأقسام الرئيسية أدناه.
            </p>
            {attemptedPath && (
              <div
                className="inline-block mt-1 px-3 py-1 rounded-lg bg-slate-100 border border-slate-200 font-mono-num text-xs text-slate-600"
                dir="ltr"
              >
                {attemptedPath}
              </div>
            )}
          </div>

          {/* Search Bar inside 404 Page */}
          <div className="max-w-xl mx-auto text-right space-y-2">
            <form onSubmit={handleSearchSubmit} className="relative flex items-center gap-2">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="ابحث داخل الموقع (مثال: الحاسبة، البطاريات، العقبة، عمّان، التراخيص...)"
                  aria-label="ابحث في صفحات منصة شمسنا الأردن"
                  className="w-full pr-10 pl-4 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                />
              </div>
              <button
                type="submit"
                disabled={searchResults.length === 0}
                className="px-4 py-2.5 text-xs sm:text-sm font-extrabold rounded-xl bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
              >
                انتقال
              </button>
            </form>

            {query.trim() && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl divide-y divide-slate-200 overflow-hidden">
                {searchResults.length > 0 ? (
                  searchResults.map((item) => (
                    <Link
                      key={item.canonicalPath}
                      to={item.canonicalPath}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-amber-50/70 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                          {item.h1}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono-num" dir="ltr">
                          {item.canonicalPath}
                        </div>
                      </div>
                      <ArrowLeft className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                    </Link>
                  ))
                ) : (
                  <div className="px-4 py-3 text-xs text-slate-500">
                    لا توجد نتائج مطابقة لـ «{query}». جرب اختيار أحد الأقسام الرئيسية أدناه.
                  </div>
                )}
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
              to="/faq"
              className="group bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-900 rounded-2xl p-4 transition-colors flex flex-col justify-between gap-2"
            >
              <Compass className="w-5 h-5 text-slate-700" aria-hidden="true" />
              <div>
                <div className="font-extrabold text-sm">الأسئلة الشائعة</div>
                <div className="text-xs text-slate-600 mt-0.5">صافي الفوترة والأسعار</div>
              </div>
            </Link>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-4 text-sm">
            <Link
              to="/"
              className="inline-flex items-center gap-2 font-bold text-slate-700 hover:text-amber-700 underline underline-offset-4"
            >
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
              <span>العودة إلى الصفحة الرئيسية</span>
            </Link>
            <Link
              to="/about"
              className="font-semibold text-slate-600 hover:text-amber-700 underline underline-offset-4"
            >
              من نحن واتصل بنا
            </Link>
          </div>
        </div>
      </section>
    </>
  );
};

export default NotFoundPage;
