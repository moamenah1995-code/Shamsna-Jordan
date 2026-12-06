import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Copy,
  FileText,
  GraduationCap,
  Send,
  Smartphone,
  Sun,
  X,
} from 'lucide-react';
import { GOVERNORATES_SEO } from '../data/governoratesSeoData';
import { SYSTEM_COST_SEO_PAGES } from '../data/seoPages';
import type { SiteServiceId } from '../data/siteServices';

export interface FooterProps {
  onOpenLeadModal?: () => void;
  onOpenReportModal?: () => void;
  onNavigateSeoPath?: (path: string) => void;
  onNavigateServices?: () => void;
  onNavigateServiceSection?: (serviceId: SiteServiceId) => void;
  onUnlockPremiumReport?: (accessCode: string) => boolean | Promise<boolean>;
  isPremiumUnlocked?: boolean;
  externalModalOpen?: boolean;
  onModalOpenChange?: (open: boolean) => void;
  cliqAlias?: string;
  whatsappNumber?: string;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenLeadModal,
  onOpenReportModal,
  onNavigateSeoPath,
  onNavigateServices,
  onNavigateServiceSection,
  onUnlockPremiumReport,
  isPremiumUnlocked = false,
  externalModalOpen,
  onModalOpenChange,
  cliqAlias = 'SHAMSNA.JO',
  whatsappNumber = '962790000000',
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [accessCode, setAccessCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [copiedCliq, setCopiedCliq] = useState(false);

  const isOpen = externalModalOpen !== undefined ? externalModalOpen : isModalOpen;
  const setOpen = (val: boolean) => {
    setIsModalOpen(val);
    onModalOpenChange?.(val);
  };

  const governoratesList = Object.values(GOVERNORATES_SEO);

  const handleOpenGate = () => {
    if (onOpenReportModal) {
      onOpenReportModal();
    } else {
      setOpen(true);
    }
  };

  const handleCopyCliq = async () => {
    try {
      await navigator.clipboard.writeText(cliqAlias);
      setCopiedCliq(true);
      setTimeout(() => setCopiedCliq(false), 2500);
    } catch {
      // Clipboard fallback ignored safely
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessCode.trim()) {
      setCodeError('يرجى إدخال رمز التفعيل المرسل إليك.');
      return;
    }

    if (onUnlockPremiumReport) {
      setIsVerifying(true);
      setCodeError('');
      try {
        const success = await onUnlockPremiumReport(accessCode.trim());
        if (success) {
          setAccessCode('');
          setCodeError('');
          setOpen(false);
        } else {
          setCodeError('الرمز غير صحيح أو تم استخدامه مسبقاً.');
        }
      } catch {
        setCodeError('تعذر التحقق من الرمز حالياً، يرجى المحاولة لاحقاً.');
      } finally {
        setIsVerifying(false);
      }
    }
  };

  const whatsappPaymentLink = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    'مرحباً، قمت بتحويل رسوم التقرير الهندسي المفصل عبر CliQ وأرغب بالحصول على رمز التفعيل.'
  )}`;

  return (
    <footer
      dir="rtl"
      className="bg-slate-900 text-slate-300 border-t border-slate-800 mt-12"
    >
      {/* Trust, Engineering Authority, Internal SEO Links & Conversion Hub */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Column 1 (5 cols): Brand Identity & Engineering Supervision */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-amber-400 text-slate-950 shrink-0">
              <Sun className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <Link
                to="/"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="font-display text-xl font-extrabold text-white hover:text-amber-400 transition-colors"
              >
                شمسنا الأردن — منصة الجدوى الشمسية
              </Link>
              <p className="text-xs text-amber-400 font-semibold">
                تقديرات هندسية ومالية عالية الدقة لأنظمة الطاقة المتجددة
              </p>
            </div>
          </div>

          <div className="bg-slate-800/60 border border-slate-700/80 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-400">
              <GraduationCap className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>الإشراف الهندسي ومصادر البيانات</span>
            </div>
            <div className="bg-slate-900/70 border border-slate-700/80 rounded-xl p-3 space-y-1 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-slate-400">
                  المهندس المشرف: <strong className="text-white">م. مؤمنه العليمات</strong>
                </span>
                <a
                  href="tel:+962770795947"
                  dir="ltr"
                  className="font-mono-num font-bold text-amber-400 hover:text-amber-300 underline underline-offset-2"
                >
                  0770795947
                </a>
              </div>
              <div className="text-slate-300">
                المؤهل العلمي:{' '}
                <strong className="text-white">
                  بكالوريوس هندسة صناعية · ماجستير هندسة طاقة متجددة
                </strong>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              تعتمد جميع المعادلات على شرائح التعرفة الصادرة عن هيئة تنظيم قطاع الطاقة والمعادن (EMRC)، و
              <strong className="text-white">
                مصدر بيانات الإشعاع: PVGIS 5.3 / Global Solar Atlas
              </strong>
              ، ومعامل الأداء <strong className="text-white">Performance Ratio (PR: 75%–85%)</strong>، ومعايير التحجيم لدى شركات التوزيع (JEPCO, IDECO, EDCO).
            </p>
            <div className="pt-1 flex flex-wrap gap-2 text-[11px] text-slate-200">
              <span className="inline-flex items-center gap-1 bg-slate-900/90 px-2.5 py-1 rounded-md border border-slate-700">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                <span>PVGIS 5.3 / Global Solar Atlas</span>
              </span>
              <span className="inline-flex items-center gap-1 bg-slate-900/90 px-2.5 py-1 rounded-md border border-slate-700">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                <span>PR قياسي 75%–85%</span>
              </span>
              <span className="inline-flex items-center gap-1 bg-slate-900/90 px-2.5 py-1 rounded-md border border-slate-700">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                <span>معايير IEC &amp; EMRC</span>
              </span>
            </div>
          </div>
        </div>

        {/* Column 2 (4 cols): Internal SEO Matrix (All 12 Governorates + Cost Guides) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="space-y-2.5">
            <h3 className="font-display text-sm font-extrabold text-white border-b border-slate-800 pb-2">
              حاسبة الطاقة الشمسية حسب المحافظة
            </h3>
            <p className="text-xs text-slate-400">
              اختر محافظتك لعرض ساعات الذروة الشمسية وشركة الكهرباء المسؤولة:
            </p>
            <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-x-4 gap-y-2 pt-0.5">
              {governoratesList.map((gov) => (
                <li key={gov.slug}>
                  <Link
                    to={`/solar/${gov.slug}`}
                    onClick={() => {
                      if (onNavigateSeoPath) {
                        onNavigateSeoPath(`/solar/${gov.slug}`);
                      } else {
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }
                    }}
                    className="text-xs text-slate-300 hover:text-amber-400 transition-colors inline-flex items-center gap-1.5"
                  >
                    <span className="text-amber-500 text-[10px]" aria-hidden="true">
                      /
                    </span>
                    <span>الطاقة الشمسية في {gov.nameAr}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-2 border-t border-slate-800 space-y-2">
            <h4 className="font-display text-xs font-bold text-slate-200">
              أدلة التكلفة حسب السعة:
            </h4>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
              {SYSTEM_COST_SEO_PAGES.map((page) => (
                <Link
                  key={page.path}
                  to={page.path}
                  onClick={() => {
                    if (onNavigateSeoPath) onNavigateSeoPath(page.path);
                  }}
                  className="text-slate-400 hover:text-amber-400 transition-colors"
                >
                  {page.navLabelAr}
                </Link>
              ))}
              <Link
                to="/services"
                onClick={(e) => {
                  if (onNavigateServices) {
                    e.preventDefault();
                    onNavigateServices();
                  } else {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                }}
                className="text-amber-400 hover:text-amber-300 font-semibold transition-colors"
              >
                جميع خدمات الموقع
              </Link>
              <Link
                to="/services/pro-calculator"
                onClick={(e) => {
                  if (onNavigateServiceSection) {
                    e.preventDefault();
                    onNavigateServiceSection('pro-calculator');
                  } else {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                }}
                className="text-slate-300 hover:text-amber-400 transition-colors"
              >
                الحاسبة المطوّرة المستقلة
              </Link>
              <Link
                to="/services/engineer"
                onClick={(e) => {
                  if (onNavigateServiceSection) {
                    e.preventDefault();
                    onNavigateServiceSection('engineer');
                  } else {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                }}
                className="text-slate-300 hover:text-amber-400 transition-colors"
              >
                نظام المهندس الشمسي
              </Link>
              <Link
                to="/services/news"
                onClick={(e) => {
                  if (onNavigateServiceSection) {
                    e.preventDefault();
                    onNavigateServiceSection('news');
                  } else {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                }}
                className="text-slate-300 hover:text-amber-400 transition-colors"
              >
                أخبار واكتشافات الطاقة الشمسية
              </Link>
              <Link
                to="/services/methodology"
                onClick={(e) => {
                  if (onNavigateServiceSection) {
                    e.preventDefault();
                    onNavigateServiceSection('methodology');
                  } else {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                }}
                className="text-amber-400 hover:text-amber-300 font-semibold transition-colors"
              >
                كيف نحسب النتائج؟ (المعادلات)
              </Link>
            </div>
          </div>
        </div>

        {/* Column 3 (3 cols): Detailed PDF Report & Contractor Quotes Conversion Gate */}
        <div className="lg:col-span-3 space-y-3">
          <div className="bg-slate-800/80 border border-amber-500/35 rounded-2xl p-5 space-y-3.5">
            <div className="text-[11px] font-bold text-amber-400">
              تقرير هندسي معتمد (7 صفحات)
            </div>
            <h3 className="font-display text-base font-extrabold text-white leading-snug">
              احصل على دراسة الجدوى الكاملة PDF
            </h3>
            <ul className="text-xs text-slate-300 space-y-1.5">
              <li>· تحليل الظل وزوايا الميل للسطح</li>
              <li>· مواصفات الإنفيرتر والألواح والبطاريات</li>
              <li>· جدول التدفقات النقدية لـ 25 سنة</li>
              <li>· جاهز للمقارنة وطلب عروض الأسعار</li>
            </ul>

            {isPremiumUnlocked ? (
              <button
                type="button"
                onClick={handleOpenGate}
                className="w-full inline-flex items-center justify-center gap-1.5 bg-emerald-900/60 hover:bg-emerald-900/80 border border-emerald-500/50 text-emerald-200 text-xs font-bold py-2.5 px-3 rounded-xl transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>التقرير المفصل مفعّل — فتح التقرير</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleOpenGate}
                className="w-full inline-flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-500 text-slate-950 font-extrabold text-xs py-3 px-4 rounded-xl transition-colors cursor-pointer"
              >
                <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>فتح بوابة التقرير المفصل (CliQ)</span>
              </button>
            )}

            {onOpenLeadModal && (
              <button
                type="button"
                onClick={onOpenLeadModal}
                className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-200 hover:text-amber-300 bg-slate-900/70 hover:bg-slate-900 border border-slate-700 py-2.5 px-3 rounded-xl transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                <span>طلب 3 عروض أسعار مجانية</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Engineering Disclaimer & Copyright */}
      <div className="bg-slate-950/70 border-t border-slate-800 py-5 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3 text-[11px] text-slate-400">
          <p className="text-center md:text-right leading-relaxed">
            <strong className="text-slate-200">إخلاء مسؤولية هندسية:</strong>{' '}
            الأرقام والأسعار المعروضة تمثل تقديرات هندسية عالية الدقة ومؤشرات مالية استرشادية مبنية على بيانات الإشعاع (PVGIS 5.3 / Global Solar Atlas) ومتوسطات السوق الأردني لعام 2026، بإشراف م. مؤمنه العليمات (بكالوريوس هندسة صناعية، ماجستير هندسة طاقة متجددة · هاتف: 0770795947)، ويحتاج أي تصميم نهائي إلى كشف ميداني وموافقة شركة التوزيع المختصة.
          </p>
          <div className="shrink-0 font-semibold text-slate-300 tabular-nums">
            © {new Date().getFullYear()} شمسنا الأردن — جميع الحقوق محفوظة
          </div>
        </div>
      </div>

      {/* Built-in Controlled CliQ Modal (active when Footer is controlled via externalModalOpen or standalone) */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="تفعيل التقرير الهندسي المفصل عبر CliQ"
        >
          <div className="bg-white text-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 relative">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute left-4 top-4 text-slate-400 hover:text-slate-700 cursor-pointer p-1"
              aria-label="إغلاق"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>

            <div>
              <span className="text-xs font-bold text-amber-700">بوابة التقارير الهندسية</span>
              <h3 className="font-display text-lg font-extrabold text-slate-900 mt-0.5">
                تفعيل التقرير الهندسي المفصل (PDF)
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                يمكنك الحصول على التقرير الكامل فوراً عبر التحويل السريع (CliQ) أو إدخال رمز التفعيل المرسل إليك.
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
              <div className="text-xs font-bold text-slate-700">
                1. حوّل عبر نظام CliQ إلى الاسم المستعار (Alias):
              </div>
              <div className="flex items-center justify-between bg-white border border-slate-300 rounded-lg px-3 py-2">
                <span className="font-mono-num font-extrabold text-base text-slate-900 tracking-wider">
                  {cliqAlias}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyCliq()}
                  className="inline-flex items-center gap-1 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-900 px-3 py-1 rounded-md transition-colors cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{copiedCliq ? 'تم النسخ' : 'نسخ الاسم'}</span>
                </button>
              </div>
              <a
                href={whatsappPaymentLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline pt-1"
              >
                <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                <span>أرسل صورة الإيصال عبر واتساب لاستلام رمز التفعيل</span>
              </a>
            </div>

            <form onSubmit={(e) => void handleVerifyCode(e)} className="space-y-2.5">
              <label
                htmlFor="footer-access-code"
                className="block text-xs font-bold text-slate-700"
              >
                2. أدخل رمز التفعيل لتنزيل التقرير مباشرة:
              </label>
              <div className="flex gap-2">
                <input
                  id="footer-access-code"
                  type="text"
                  placeholder="مثال: JO-2026"
                  value={accessCode}
                  disabled={isVerifying}
                  onChange={(e) => setAccessCode(e.target.value)}
                  className="flex-1 border border-slate-300 rounded-xl px-3.5 py-2 text-sm font-mono-num uppercase focus:ring-2 focus:ring-slate-900 outline-none disabled:bg-slate-100"
                />
                <button
                  type="submit"
                  disabled={isVerifying}
                  className="bg-blue-950 hover:bg-blue-900 text-white font-bold text-xs px-4 py-2 rounded-xl transition disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  {isVerifying ? 'جاري التحقق...' : 'تفعيل الآن'}
                </button>
              </div>
              {codeError && <p className="text-xs text-rose-600 font-semibold">{codeError}</p>}
            </form>
          </div>
        </div>
      )}
    </footer>
  );
};

export default Footer;
