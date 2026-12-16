import React from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  FileText,
  GraduationCap,
  Send,
} from 'lucide-react';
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
        className="bg-slate-900 text-slate-300 border-t border-slate-800 py-6 px-4 sm:px-6"
      >
        <div className="max-w-6xl mx-auto space-y-4">
          {/* Compact About & Direct Contact Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-slate-800 text-xs">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-slate-300">
              <span className="inline-flex items-center gap-2">
                <BrandLogo variant="icon" sizeClass="w-7 h-7" loading="lazy" alt="شعار شمسنا الأردن" />
                <span>
                  الإشراف الهندسي: <strong className="text-white">م. مؤمنة أحمد العليمات</strong>
                </span>
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <span>الهاتف / واتساب:</span>
                <a
                  href="tel:+962770795947"
                  dir="ltr"
                  className="font-mono-num font-bold text-amber-400 hover:text-amber-300 underline underline-offset-2"
                >
                  +962 77 079 5947
                </a>
                <a
                  href="https://wa.me/962770795947"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-emerald-400 hover:text-emerald-300 underline underline-offset-2"
                >
                  (واتساب)
                </a>
              </span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <span>البريد الإلكتروني:</span>
                <a
                  href="mailto:moamenah1995@gmail.com"
                  dir="ltr"
                  className="font-mono-num text-amber-300 hover:text-amber-200 underline underline-offset-2"
                >
                  moamenah1995@gmail.com
                </a>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-4 shrink-0">
              <Link
                to="/about"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="font-bold text-amber-400 hover:text-amber-300 underline underline-offset-4"
              >
                من نحن واتصل بنا
              </Link>
              <Link
                to="/privacy"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="font-semibold text-slate-200 hover:text-amber-300 underline underline-offset-4"
              >
                سياسة الخصوصية
              </Link>
              <Link
                to="/terms"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="font-semibold text-slate-200 hover:text-amber-300 underline underline-offset-4"
              >
                شروط الاستخدام
              </Link>
              <span className="text-slate-400 tabular-nums">
                © {new Date().getFullYear()} شمسنا الأردن
              </span>
            </div>
          </div>

          {/* Clear Engineering Disclaimer & Large-Project Engineer Invitation */}
          <div className="space-y-1.5 text-[11px] text-slate-400 leading-relaxed text-center lg:text-right">
            <p>
              <strong className="text-slate-200">تنويه (إخلاء مسؤولية هندسية):</strong>{' '}
              التقديرات والحسابات المقدمة عبر هذه المنصة هي دراسات جدوى أولية وأرقام تقريبية تعتمد على بيانات الإشعاع الشمسي (PVGIS 5.3 / Global Solar Atlas) والمعايير الهندسية القياسية، ولا تغني عن الزيارة الميدانية.{' '}
              <strong className="text-amber-300">
                للمشاريع الكبيرة (&gt; 10 kW، المصانع، والمنشآت التجارية): ندعوك لاستشارة مهندس طاقة متجددة مختص لإعداد الدراسة الموقعية والتصميم التنفيذي.
              </strong>
            </p>
            <p className="text-slate-300">
              مصادر البيانات: PVGIS 5.3 (1994–2023) · Global Solar Atlas · هيئة تنظيم قطاع الطاقة والمعادن (EMRC) · شركات التوزيع الأردنية ·{' '}
              <strong className="text-white">تاريخ آخر تحديث: ديسمبر 2026</strong>.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-1 text-[11px] text-slate-300">
              <span>✓ الحسابات مبنية على بيانات PVGIS 5.3 / Global Solar Atlas</span>
              <span>✓ متوافق مع اشتراطات الربط لدى JEPCO / IDECO / EDCO</span>
              <span>✓ دعم معايير السلامة الكهربائية (SPD Type 2، التأريض &lt; 5Ω، قواطع DC/AC)</span>
              <span>✓ منهجية حساب ديناميكية مبنية على مناخ وظروف كل موقع</span>
            </div>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer
      dir="rtl"
      className="bg-slate-900 text-slate-300 border-t border-slate-800 mt-12"
    >
      {/* Trust, Engineering Authority, Internal SEO Links & Conversion Hub */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Column 1 (5 cols): Brand Identity & Engineering Supervision */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center gap-3.5">
            <BrandLogo variant="seal" sizeClass="w-14 h-14" loading="lazy" alt="شعار شمسنا الأردن" />
            <div>
              <Link
                to="/"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="font-display text-xl font-extrabold text-white hover:text-amber-400 transition-colors"
              >
                شمسنا الأردن
              </Link>
              <p className="text-xs text-amber-400 font-semibold">
                هندسة وحسابات الطاقة الشمسية في الأردن
              </p>
            </div>
          </div>

          <div className="bg-slate-800/60 border border-slate-700/80 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-amber-400">
              <span className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>من نحن والإشراف الهندسي والتواصل</span>
              </span>
              <Link
                to="/about"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="text-[11px] text-amber-300 hover:text-white underline underline-offset-4"
              >
                صفحة اتصل بنا
              </Link>
            </div>
            <div className="bg-slate-900/70 border border-slate-700/80 rounded-xl p-3.5 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-slate-300">
                  الإشراف الهندسي: <strong className="text-white">م. مؤمنة أحمد العليمات</strong>
                </span>
              </div>
              <div className="text-slate-300">
                المؤهل العلمي:{' '}
                <strong className="text-white">
                  بكالوريوس هندسة صناعية · ماجستير هندسة طاقة متجددة
                </strong>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 border-t border-slate-800">
                <span className="text-slate-400">رقم الهاتف / واتساب:</span>
                <a
                  href="tel:+962770795947"
                  dir="ltr"
                  className="font-mono-num font-bold text-amber-400 hover:text-amber-300 underline underline-offset-2"
                >
                  +962 77 079 5947
                </a>
                <a
                  href="https://wa.me/962770795947"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-emerald-400 hover:text-emerald-300 underline underline-offset-2"
                >
                  تواصل واتساب
                </a>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-slate-400">البريد الإلكتروني:</span>
                <a
                  href="mailto:moamenah1995@gmail.com"
                  dir="ltr"
                  className="font-mono-num text-amber-300 hover:text-amber-200 underline underline-offset-2 break-all"
                >
                  moamenah1995@gmail.com
                </a>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              تعتمد جميع المعادلات على شرائح التعرفة الصادرة عن هيئة تنظيم قطاع الطاقة والمعادن (EMRC)، و
              <strong className="text-white">
                مصدر بيانات الإشعاع: PVGIS 5.3 / Global Solar Atlas
              </strong>
              ، ومعامل الأداء <strong className="text-white">Performance Ratio (PR: 75%–85%)</strong>، ومعايير التحجيم لدى شركات التوزيع (JEPCO, IDECO, EDCO).
            </p>
            <ul className="pt-1 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-slate-200">
              <li className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>الحسابات مبنية على بيانات PVGIS 5.3 / Global Solar Atlas</span>
              </li>
              <li className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>متوافق مع اشتراطات الربط لدى JEPCO / IDECO / EDCO</span>
              </li>
              <li className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>دعم معايير السلامة (SPD Type 2، التأريض &lt; 5Ω، قواطع DC/AC)</span>
              </li>
              <li className="flex items-start gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span>منهجية حساب ديناميكية مبنية على مناخ وظروف كل موقع</span>
              </li>
            </ul>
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

          <div className="pt-2 border-t border-slate-800 space-y-3">
            <div className="space-y-1.5">
              <h4 className="font-display text-xs font-bold text-amber-400">
                أدلة التكلفة ومسار الزوار وأصحاب المنازل:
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
                  to="/calculator?mode=simple"
                  onClick={(e) => {
                    if (onNavigateServiceSection) {
                      e.preventDefault();
                      onNavigateServiceSection('calculator', 'mode=simple');
                    } else {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className="text-amber-400 hover:text-amber-300 font-semibold transition-colors"
                >
                  احسب نظامك
                </Link>
                <Link
                  to="/site-map"
                  onClick={(e) => {
                    if (onNavigateServiceSection) {
                      e.preventDefault();
                      onNavigateServiceSection('site-map');
                    } else {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className="text-amber-400 hover:text-amber-300 font-semibold transition-colors"
                >
                  خرائط جوجل (الموقع والسطح)
                </Link>
                <Link
                  to="/equipment"
                  onClick={(e) => {
                    if (onNavigateServiceSection) {
                      e.preventDefault();
                      onNavigateServiceSection('bos-components');
                    } else {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className="text-amber-400 hover:text-amber-300 font-semibold transition-colors"
                >
                  القطع المناسبة
                </Link>
                <Link
                  to="/methodology?tab=clients"
                  onClick={(e) => {
                    if (onNavigateServiceSection) {
                      e.preventDefault();
                      onNavigateServiceSection('methodology', 'tab=clients');
                    } else {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className="text-amber-400 hover:text-amber-300 font-semibold transition-colors"
                >
                  دليل الأسعار المبسط
                </Link>
                <Link
                  to="/installation"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="text-amber-400 hover:text-amber-300 font-semibold transition-colors"
                >
                  خطوات التركيب (4 مراحل)
                </Link>
                <Link
                  to="/pumping"
                  onClick={(e) => {
                    if (onNavigateServiceSection) {
                      e.preventDefault();
                      onNavigateServiceSection('pumping');
                    } else {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className="text-amber-400 hover:text-amber-300 font-semibold transition-colors"
                >
                  حاسبة الضخ الشمسي والزراعة
                </Link>
                <Link
                  to="/faq"
                  onClick={(e) => {
                    if (onNavigateServiceSection) {
                      e.preventDefault();
                      onNavigateServiceSection('faq');
                    } else {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className="text-slate-300 hover:text-amber-400 transition-colors"
                >
                  الأسئلة الشائعة
                </Link>
                <Link
                  to="/services?track=visitor"
                  onClick={(e) => {
                    if (onNavigateServices) {
                      e.preventDefault();
                      onNavigateServices('visitor');
                    } else {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className="text-slate-300 hover:text-amber-400 transition-colors"
                >
                  أدوات الزوار
                </Link>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800/80 space-y-1.5">
              <h4 className="font-display text-xs font-bold text-slate-200">
                بوابة المهندسين والمختصين:
              </h4>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                <Link
                  to="/engineer"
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
                  to="/site-map?track=engineer"
                  onClick={(e) => {
                    if (onNavigateServiceSection) {
                      e.preventDefault();
                      onNavigateServiceSection('site-map', 'track=engineer');
                    } else {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className="text-slate-300 hover:text-amber-400 transition-colors"
                >
                  خرائط جوجل للمواقع والأسطح
                </Link>
                <Link
                  to="/pro-calculator"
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
                  الحاسبة المتطورة
                </Link>
                <Link
                  to="/battery-calculator"
                  onClick={(e) => {
                    if (onNavigateServiceSection) {
                      e.preventDefault();
                      onNavigateServiceSection('battery-calculator');
                    } else {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className="text-slate-300 hover:text-amber-400 transition-colors"
                >
                  حاسبة بطاريات الليثيوم
                </Link>
                <Link
                  to="/tilt-optimizer"
                  onClick={(e) => {
                    if (onNavigateServiceSection) {
                      e.preventDefault();
                      onNavigateServiceSection('tilt-optimizer');
                    } else {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className="text-slate-300 hover:text-amber-400 transition-colors"
                >
                  حاسبة زاوية الميل المثلى
                </Link>
                <Link
                  to="/methodology?tab=equations"
                  onClick={(e) => {
                    if (onNavigateServiceSection) {
                      e.preventDefault();
                      onNavigateServiceSection('methodology', 'tab=equations');
                    } else {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className="text-slate-300 hover:text-amber-400 transition-colors"
                >
                  المرجع والمعادلات (PVGIS)
                </Link>
                <Link
                  to="/news"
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
                  الأخبار والمقالات العلمية (PV)
                </Link>
                <Link
                  to="/services?track=engineer"
                  onClick={(e) => {
                    if (onNavigateServices) {
                      e.preventDefault();
                      onNavigateServices('engineer');
                    } else {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className="text-amber-400 hover:text-amber-300 font-semibold transition-colors"
                >
                  جميع أدوات المهندسين
                </Link>
                <Link
                  to="/sections"
                  onClick={(e) => {
                    if (onNavigateSections) {
                      e.preventDefault();
                      onNavigateSections();
                    } else {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className="text-slate-400 hover:text-amber-400 transition-colors"
                >
                  أقسام الموقع
                </Link>
                <Link
                  to="/about"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="text-amber-400 hover:text-amber-300 font-semibold transition-colors"
                >
                  من نحن واتصل بنا
                </Link>
                <Link
                  to="/privacy"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="text-slate-300 hover:text-amber-400 transition-colors"
                >
                  سياسة الخصوصية
                </Link>
                <Link
                  to="/terms"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="text-slate-300 hover:text-amber-400 transition-colors"
                >
                  شروط الاستخدام
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Column 3 (3 cols): 100% Free Detailed PDF Report & Contractor Quotes */}
        <div className="lg:col-span-3 space-y-3">
          <div className="bg-slate-800/80 border border-emerald-500/35 rounded-2xl p-5 space-y-3.5">
            <div className="text-[11px] font-bold text-emerald-400">
              تقرير هندسي مجاني 100% (8 صفحات)
            </div>
            <h3 className="font-display text-base font-extrabold text-white leading-snug">
              احصل على دراسة الجدوى الكاملة PDF
            </h3>
            <ul className="text-xs text-slate-300 space-y-1.5">
              <li>· تحليل الظل وتوجيه السطح ومعامل PR</li>
              <li>· مواصفات الإنفيرتر والألواح والبطاريات</li>
              <li>· جدول التدفقات النقدية لـ 25 سنة</li>
              <li>· متاح مجاناً بدون رسوم أو رموز تفعيل</li>
            </ul>

            <button
              type="button"
              onClick={handleOpenFreeReport}
              className="w-full inline-flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-500 text-slate-950 font-extrabold text-xs py-3 px-4 rounded-xl transition-colors cursor-pointer"
            >
              <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>تحميل التقرير الهندسي والمالي المفصل (PDF) - مجاني بالكامل</span>
            </button>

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

      {/* Bottom Engineering Disclaimer & Free Transparency Statement */}
      <div className="bg-slate-950/70 border-t border-slate-800 py-5 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto space-y-2.5">
          <div className="text-[11px] font-semibold text-emerald-400 text-center md:text-right">
            هذه الأداة الهندسية مقدمة مجاناً 100% لتعزيز الشفافية في قطاع الطاقة الشمسية الأردني. لا توجد رسوم خفية، ولا يتم بيع بياناتك.
          </div>
          <div className="flex flex-col md:flex-row items-center justify-between gap-3 text-[11px] text-slate-400">
            <div className="text-center md:text-right leading-relaxed space-y-1">
              <p>
                <strong className="text-slate-200">تنويه (إخلاء مسؤولية هندسية):</strong>{' '}
                التقديرات والحسابات المقدمة عبر هذه المنصة هي دراسات جدوى أولية وأرقام تقريبية تعتمد على بيانات الإشعاع الشمسي (PVGIS 5.3 / Global Solar Atlas) والمعايير الهندسية القياسية، ولا تغني عن الزيارة الميدانية.{' '}
                <strong className="text-amber-300">
                  للمشاريع الكبيرة (&gt; 10 kW، المنشآت التجارية، المصانع، والمزارع): ندعوك لاستشارة مهندس مختص قبل التصميم والتنفيذ
                </strong>{' '}
                (الإشراف الهندسي: م. مؤمنة أحمد العليمات ·{' '}
                <span dir="ltr" className="font-mono-num text-slate-300">+962 77 079 5947</span> ·{' '}
                <span dir="ltr" className="font-mono-num text-slate-300">moamenah1995@gmail.com</span>).
              </p>
              <p className="text-slate-300">
                مصادر البيانات وتحديثاتها: PVGIS 5.3 (متوسط 1994–2023) · Global Solar Atlas · تعرفة EMRC · اشتراطات JEPCO / IDECO / EDCO ·{' '}
                <strong className="text-white">تاريخ آخر تحديث: ديسمبر 2026</strong>.
              </p>
            </div>
            <div className="shrink-0 font-semibold text-slate-300 tabular-nums">
              © {new Date().getFullYear()} شمسنا الأردن — جميع الحقوق محفوظة
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
