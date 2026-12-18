import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, FileText, Mail, Phone, Send } from 'lucide-react';
import { GOVERNORATES_SEO } from '../data/governoratesSeoData';
import { SYSTEM_COST_SEO_PAGES } from '../data/seoPages';
import type { AudienceTrack, SiteServiceId } from '../data/siteServices';
import { BrandLogo } from './BrandLogo';

export interface FooterProps {
  onOpenLeadModal?: () => void;
  onOpenReportModal?: () => void;
  onNavigateSeoPath?: (path: string) => void;
  onNavigateSections?: () => void;
  onNavigateServices?: (track?: AudienceTrack) => void;
  onNavigateServiceSection?: (serviceId: SiteServiceId, query?: string) => void;
  isPremiumUnlocked?: boolean;
  compactHome?: boolean;
}

const scrollToTop = () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

export const Footer: React.FC<FooterProps> = ({
  onOpenLeadModal,
  onOpenReportModal,
  onNavigateSeoPath,
  onNavigateSections,
  onNavigateServices,
  onNavigateServiceSection,
  compactHome = false,
}) => {
  const governoratesList = Object.values(GOVERNORATES_SEO);
  const currentYear = new Date().getFullYear();

  const handleOpenFreeReport = () => {
    if (onOpenReportModal) {
      onOpenReportModal();
    } else if (onNavigateServiceSection) {
      onNavigateServiceSection('report');
    }
  };

  if (compactHome) {
    return (
      <footer
        dir="rtl"
        role="contentinfo"
        className="site-footer bg-slate-900 text-slate-300 border-t border-slate-800 py-8 px-4 sm:px-6"
      >
        <div className="max-w-6xl mx-auto space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-800 text-xs sm:text-[13px]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-slate-200">
              <span className="inline-flex items-center gap-2.5">
                <BrandLogo
                  variant="icon"
                  sizeClass="w-7 h-7"
                  loading="lazy"
                  alt="شعار شمسنا الأردن"
                />
                <span>
                  الإشراف الهندسي: <strong className="text-white">م. مؤمنة أحمد العليمات</strong>
                </span>
              </span>
              <span className="text-slate-600 hidden sm:inline" aria-hidden="true">·</span>
              <a
                href="tel:+962770795947"
                dir="ltr"
                className="font-mono-num font-bold text-amber-300 hover:text-amber-200 underline underline-offset-4 py-1"
              >
                +962 77 079 5947
              </a>
              <span className="text-slate-600 hidden sm:inline" aria-hidden="true">·</span>
              <a
                href="mailto:moamenah1995@gmail.com"
                dir="ltr"
                className="font-mono-num text-amber-300 hover:text-amber-200 underline underline-offset-4 py-1"
              >
                moamenah1995@gmail.com
              </a>
            </div>

            <nav
              aria-label="روابط الموقع الأساسية"
              className="flex flex-wrap items-center gap-x-5 gap-y-2 shrink-0"
            >
              <Link
                to="/about"
                onClick={scrollToTop}
                className="font-semibold text-slate-200 hover:text-emerald-400 underline-offset-4 hover:underline py-1 transition-colors"
              >
                من نحن
              </Link>
              <Link
                to="/contact"
                onClick={scrollToTop}
                className="font-semibold text-slate-200 hover:text-emerald-400 underline-offset-4 hover:underline py-1 transition-colors"
              >
                اتصل بنا
              </Link>
              <Link
                to="/privacy"
                onClick={scrollToTop}
                className="font-semibold text-slate-200 hover:text-emerald-400 underline-offset-4 hover:underline py-1 transition-colors"
              >
                سياسة الخصوصية
              </Link>
              <Link
                to="/terms"
                onClick={scrollToTop}
                className="font-semibold text-slate-200 hover:text-emerald-400 underline-offset-4 hover:underline py-1 transition-colors"
              >
                شروط الاستخدام
              </Link>
            </nav>
          </div>

          <div className="space-y-1.5 text-xs text-slate-400 leading-relaxed text-center lg:text-right">
            <p>
              <strong className="text-slate-200">تنويه هندسي:</strong>{' '}
              التقديرات المقدمة استرشادية ومبنية على بيانات PVGIS 5.3 وGlobal Solar Atlas واشتراطات JEPCO / IDECO / EDCO، ولا تغني عن الدراسة الميدانية المعتمدة.
            </p>
            <p className="tabular-nums text-slate-400">
              © {currentYear} شمسنا الأردن — جميع الحقوق محفوظة.
            </p>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer
      dir="rtl"
      role="contentinfo"
      className="site-footer bg-slate-900 text-slate-200 border-t border-slate-800 mt-16"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-8 space-y-10">
        {/* Clean, Breathable 3-Column AdSense-Compliant Layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Column 1: Platform Identity & Engineering Supervision */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-3.5">
              <BrandLogo
                variant="seal"
                sizeClass="w-12 h-12"
                loading="lazy"
                alt="شعار شمسنا الأردن"
              />
              <div>
                <Link
                  to="/"
                  onClick={scrollToTop}
                  className="font-display text-lg font-extrabold text-white hover:text-emerald-400 transition-colors"
                >
                  شمسنا الأردن
                </Link>
                <p className="text-xs text-emerald-400 font-semibold">
                  منصة هندسية مستقلة للطاقة الشمسية
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed max-w-md">
              منصة هندسية مجانية لحساب وتصميم أنظمة الطاقة الشمسية في الأردن بإشراف{' '}
              <strong className="text-white">م. مؤمنة أحمد العليمات</strong>، لتعزيز الشفافية والدقة في قطاع الطاقة المتجددة وفق بيانات PVGIS 5.3 ومعايير شركات التوزيع الأردنية.
            </p>

            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-x-5 gap-y-2 pt-1 text-xs sm:text-[13px] text-slate-300">
              <a
                href="tel:+962770795947"
                className="inline-flex items-center gap-2 hover:text-emerald-400 transition-colors py-1"
              >
                <Phone className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span dir="ltr" className="font-mono-num font-semibold">
                  +962 77 079 5947
                </span>
              </a>
              <a
                href="mailto:moamenah1995@gmail.com"
                className="inline-flex items-center gap-2 hover:text-emerald-400 transition-colors py-1"
              >
                <Mail className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span dir="ltr" className="font-mono-num break-all">
                  moamenah1995@gmail.com
                </span>
              </a>
            </div>
          </div>

          {/* Column 2: Mandatory AdSense Trust & Legal Links */}
          <div className="lg:col-span-3 space-y-3.5">
            <h3 className="font-display text-sm sm:text-base font-extrabold text-emerald-400 border-b border-slate-700/80 pb-2.5">
              روابط هامة
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  to="/about"
                  onClick={scrollToTop}
                  className="text-slate-300 hover:text-emerald-400 transition-colors inline-block py-0.5"
                >
                  من نحن
                </Link>
              </li>
              <li>
                <Link
                  to="/contact"
                  onClick={scrollToTop}
                  className="text-slate-300 hover:text-emerald-400 transition-colors inline-block py-0.5"
                >
                  اتصل بنا
                </Link>
              </li>
              <li>
                <Link
                  to="/privacy"
                  onClick={scrollToTop}
                  className="text-slate-300 hover:text-emerald-400 transition-colors inline-block py-0.5"
                >
                  سياسة الخصوصية وحماية البيانات
                </Link>
              </li>
              <li>
                <Link
                  to="/terms"
                  onClick={scrollToTop}
                  className="text-slate-300 hover:text-emerald-400 transition-colors inline-block py-0.5"
                >
                  شروط الاستخدام وإخلاء المسؤولية
                </Link>
              </li>
              <li>
                <Link
                  to="/methodology"
                  onClick={(e) => {
                    if (onNavigateServiceSection) {
                      e.preventDefault();
                      onNavigateServiceSection('methodology');
                    } else {
                      scrollToTop();
                    }
                  }}
                  className="text-slate-300 hover:text-emerald-400 transition-colors inline-block py-0.5"
                >
                  المنهجية والمراجع الهندسية
                </Link>
              </li>
              <li>
                <Link
                  to="/faq"
                  onClick={(e) => {
                    if (onNavigateServiceSection) {
                      e.preventDefault();
                      onNavigateServiceSection('faq');
                    } else {
                      scrollToTop();
                    }
                  }}
                  className="text-slate-300 hover:text-emerald-400 transition-colors inline-block py-0.5"
                >
                  الأسئلة الشائعة
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Primary Tools & Key Guides */}
          <div className="lg:col-span-4 space-y-3.5">
            <h3 className="font-display text-sm sm:text-base font-extrabold text-emerald-400 border-b border-slate-700/80 pb-2.5">
              أدوات الموقع
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  to="/calculator?mode=simple"
                  onClick={(e) => {
                    if (onNavigateServiceSection) {
                      e.preventDefault();
                      onNavigateServiceSection('calculator', 'mode=simple');
                    } else {
                      scrollToTop();
                    }
                  }}
                  className="text-slate-300 hover:text-emerald-400 transition-colors inline-block py-0.5"
                >
                  حاسبة الطاقة الشمسية المنزلية
                </Link>
              </li>
              <li>
                <Link
                  to="/pro-calculator"
                  onClick={(e) => {
                    if (onNavigateServiceSection) {
                      e.preventDefault();
                      onNavigateServiceSection('pro-calculator');
                    } else {
                      scrollToTop();
                    }
                  }}
                  className="text-slate-300 hover:text-emerald-400 transition-colors inline-block py-0.5"
                >
                  الحاسبة الهندسية المتقدمة
                </Link>
              </li>
              <li>
                <Link
                  to="/distribution"
                  onClick={(e) => {
                    if (onNavigateServiceSection) {
                      e.preventDefault();
                      onNavigateServiceSection('distribution');
                    } else {
                      scrollToTop();
                    }
                  }}
                  className="text-slate-300 hover:text-emerald-400 transition-colors inline-block py-0.5"
                >
                  دليل شركات التوزيع وصافي الفوترة
                </Link>
              </li>
              <li>
                <Link
                  to="/solar/amman"
                  onClick={() => {
                    if (onNavigateSeoPath) {
                      onNavigateSeoPath('/solar/amman');
                    } else {
                      scrollToTop();
                    }
                  }}
                  className="text-slate-300 hover:text-emerald-400 transition-colors inline-block py-0.5"
                >
                  دليل الطاقة الشمسية في عمّان
                </Link>
              </li>
              <li>
                <Link
                  to="/battery-calculator"
                  onClick={(e) => {
                    if (onNavigateServiceSection) {
                      e.preventDefault();
                      onNavigateServiceSection('battery-calculator');
                    } else {
                      scrollToTop();
                    }
                  }}
                  className="text-slate-300 hover:text-emerald-400 transition-colors inline-block py-0.5"
                >
                  حاسبة بطاريات الليثيوم
                </Link>
              </li>
              <li>
                <Link
                  to="/news"
                  onClick={(e) => {
                    if (onNavigateServiceSection) {
                      e.preventDefault();
                      onNavigateServiceSection('news');
                    } else {
                      scrollToTop();
                    }
                  }}
                  className="text-slate-300 hover:text-emerald-400 transition-colors inline-block py-0.5"
                >
                  الأخبار والمقالات العلمية
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Uncluttered Quick Actions Strip (Free PDF Report & 3 Contractor Quotes) */}
        <div className="bg-slate-800/50 border border-slate-700/70 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            <strong className="text-white">هل انتهيت من حساب نظامك؟</strong>{' '}
            احصل على التقرير الهندسي المجاني (PDF) أو اطلب 3 عروض أسعار استرشادية دون أي التزام.
          </p>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleOpenFreeReport}
              className="inline-flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-500 text-slate-950 font-bold text-xs sm:text-[13px] py-2.5 px-4 rounded-xl transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>التقرير المجاني (PDF)</span>
            </button>
            {onOpenLeadModal && (
              <button
                type="button"
                onClick={onOpenLeadModal}
                className="inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-950 border border-slate-600 text-slate-100 font-semibold text-xs sm:text-[13px] py-2.5 px-4 rounded-xl transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>طلب 3 عروض أسعار</span>
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Directory for All 12 Governorates, Cost Guides & Extra Tools (clean UX, full crawlability) */}
        <details className="group border-t border-slate-800 pt-5">
          <summary className="flex items-center justify-between gap-3 cursor-pointer list-none text-xs sm:text-sm font-bold text-slate-300 hover:text-emerald-400 transition-colors py-1">
            <span>تصفح جميع المحافظات الـ 12 وأدلة التكلفة والأدوات الهندسية</span>
            <ChevronDown
              className="w-4 h-4 text-slate-400 shrink-0 transition-transform group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>

          <div className="pt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-xs sm:text-[13px]">
            <div className="space-y-2.5">
              <h4 className="font-bold text-amber-400">محافظات المملكة</h4>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-2">
                {governoratesList.map((gov) => (
                  <li key={gov.slug}>
                    <Link
                      to={`/solar/${gov.slug}`}
                      onClick={() => {
                        if (onNavigateSeoPath) {
                          onNavigateSeoPath(`/solar/${gov.slug}`);
                        } else {
                          scrollToTop();
                        }
                      }}
                      className="text-slate-300 hover:text-emerald-400 transition-colors"
                    >
                      {gov.nameAr}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2.5">
              <h4 className="font-bold text-amber-400">أدلة التكلفة والتركيب</h4>
              <ul className="space-y-2">
                {SYSTEM_COST_SEO_PAGES.map((page) => (
                  <li key={page.path}>
                    <Link
                      to={page.path}
                      onClick={() => {
                        if (onNavigateSeoPath) onNavigateSeoPath(page.path);
                      }}
                      className="text-slate-300 hover:text-emerald-400 transition-colors"
                    >
                      {page.navLabelAr}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    to="/equipment"
                    onClick={(e) => {
                      if (onNavigateServiceSection) {
                        e.preventDefault();
                        onNavigateServiceSection('bos-components');
                      } else {
                        scrollToTop();
                      }
                    }}
                    className="text-slate-300 hover:text-emerald-400 transition-colors"
                  >
                    المعدات والقطع المناسبة
                  </Link>
                </li>
                <li>
                  <Link
                    to="/installation"
                    onClick={scrollToTop}
                    className="text-slate-300 hover:text-emerald-400 transition-colors"
                  >
                    خطوات التركيب (4 مراحل)
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <h4 className="font-bold text-amber-400">أدوات هندسية متخصصة</h4>
              <ul className="space-y-2">
                <li>
                  <Link
                    to="/site-map"
                    onClick={(e) => {
                      if (onNavigateServiceSection) {
                        e.preventDefault();
                        onNavigateServiceSection('site-map');
                      } else {
                        scrollToTop();
                      }
                    }}
                    className="text-slate-300 hover:text-emerald-400 transition-colors"
                  >
                    خرائط تحليل السطح والموقع
                  </Link>
                </li>
                <li>
                  <Link
                    to="/tilt-optimizer"
                    onClick={(e) => {
                      if (onNavigateServiceSection) {
                        e.preventDefault();
                        onNavigateServiceSection('tilt-optimizer');
                      } else {
                        scrollToTop();
                      }
                    }}
                    className="text-slate-300 hover:text-emerald-400 transition-colors"
                  >
                    حاسبة زاوية الميل المثلى
                  </Link>
                </li>
                <li>
                  <Link
                    to="/pumping"
                    onClick={(e) => {
                      if (onNavigateServiceSection) {
                        e.preventDefault();
                        onNavigateServiceSection('pumping');
                      } else {
                        scrollToTop();
                      }
                    }}
                    className="text-slate-300 hover:text-emerald-400 transition-colors"
                  >
                    حاسبة الضخ الشمسي والزراعة
                  </Link>
                </li>
                <li>
                  <Link
                    to="/engineer"
                    onClick={(e) => {
                      if (onNavigateServiceSection) {
                        e.preventDefault();
                        onNavigateServiceSection('engineer');
                      } else {
                        scrollToTop();
                      }
                    }}
                    className="text-slate-300 hover:text-emerald-400 transition-colors"
                  >
                    نظام المهندس الشمسي
                  </Link>
                </li>
                <li>
                  <Link
                    to="/services"
                    onClick={(e) => {
                      if (onNavigateServices) {
                        e.preventDefault();
                        onNavigateServices();
                      } else {
                        scrollToTop();
                      }
                    }}
                    className="text-slate-300 hover:text-emerald-400 transition-colors"
                  >
                    دليل جميع الأدوات والخدمات
                  </Link>
                </li>
                <li>
                  <Link
                    to="/sections"
                    onClick={(e) => {
                      if (onNavigateSections) {
                        e.preventDefault();
                        onNavigateSections();
                      } else {
                        scrollToTop();
                      }
                    }}
                    className="text-slate-300 hover:text-emerald-400 transition-colors"
                  >
                    أقسام المنصة
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </details>
      </div>

      {/* Bottom Copyright & Engineering Disclaimer */}
      <div className="bg-slate-950/70 border-t border-slate-800 py-5 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto space-y-2 text-center md:text-right">
          <p className="text-[11px] sm:text-xs text-slate-400 leading-relaxed">
            <strong className="text-slate-200">تنويه (إخلاء مسؤولية هندسية):</strong>{' '}
            الحسابات والتقديرات المعروضة عبر المنصة استرشادية ومبنية على بيانات الإشعاع الشمسي (PVGIS 5.3 / Global Solar Atlas) وتعرفة EMRC ومعايير JEPCO / IDECO / EDCO، ولا تغني عن الدراسة الميدانية المعتمدة من مهندس مختص قبل التصميم والتنفيذ.{' '}
            <strong className="text-white">آخر تحديث: ديسمبر 2026</strong>.
          </p>
          <p className="text-xs text-slate-400 tabular-nums text-center pt-2 border-t border-slate-800/80">
            © {currentYear} شمسنا الأردن. جميع الحقوق محفوظة. الإشراف الهندسي: م. مؤمنة أحمد العليمات.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
