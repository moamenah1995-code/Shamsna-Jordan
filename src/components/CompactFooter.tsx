import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo';

export const CompactFooter: React.FC = () => {
  return (
    <footer
      dir="rtl"
      className="bg-slate-900 text-slate-200 border-t border-slate-800 py-6 px-4 sm:px-6"
    >
      <div className="max-w-6xl mx-auto space-y-4">
        {/* Compact About & Direct Contact Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-slate-800 text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-slate-200">
            <span className="inline-flex items-center gap-2">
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
            <span className="text-slate-400 hidden sm:inline" aria-hidden="true">·</span>
            <span className="inline-flex flex-wrap items-center gap-2">
              <span>الهاتف / واتساب:</span>
              <a
                href="tel:+962770795947"
                dir="ltr"
                className="inline-flex items-center min-h-[44px] px-2 py-2 rounded-lg font-mono-num font-bold text-amber-300 hover:text-amber-200 hover:bg-slate-800 underline underline-offset-4 transition-colors"
              >
                +962 77 079 5947
              </a>
              <a
                href="https://wa.me/962770795947"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center min-h-[44px] px-2 py-2 rounded-lg font-semibold text-emerald-300 hover:text-emerald-200 hover:bg-slate-800 underline underline-offset-4 transition-colors"
              >
                (واتساب)
              </a>
            </span>
            <span className="text-slate-400 hidden sm:inline" aria-hidden="true">·</span>
            <span className="inline-flex flex-wrap items-center gap-2">
              <span>البريد الإلكتروني:</span>
              <a
                href="mailto:moamenah1995@gmail.com"
                dir="ltr"
                className="inline-flex items-center min-h-[44px] px-2 py-2 rounded-lg font-mono-num text-amber-300 hover:text-amber-200 hover:bg-slate-800 underline underline-offset-4 transition-colors"
              >
                moamenah1995@gmail.com
              </a>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 shrink-0">
            <Link
              to="/news"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg font-bold text-emerald-300 hover:text-emerald-200 hover:bg-slate-800 underline underline-offset-4 transition-colors"
            >
              المعرفة والأخبار
            </Link>
            <Link
              to="/about"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg font-bold text-amber-300 hover:text-amber-200 hover:bg-slate-800 underline underline-offset-4 transition-colors"
            >
              من نحن
            </Link>
            <Link
              to="/contact"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg font-bold text-amber-300 hover:text-amber-200 hover:bg-slate-800 underline underline-offset-4 transition-colors"
            >
              اتصل بنا
            </Link>
            <Link
              to="/privacy"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center min-h-[44px] px-2 py-2 rounded-lg font-semibold text-slate-200 hover:text-amber-200 hover:bg-slate-800 underline underline-offset-4 transition-colors"
            >
              سياسة الخصوصية
            </Link>
            <Link
              to="/terms"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center min-h-[44px] px-2 py-2 rounded-lg font-semibold text-slate-200 hover:text-amber-200 hover:bg-slate-800 underline underline-offset-4 transition-colors"
            >
              شروط الاستخدام
            </Link>
            <span className="text-slate-300 tabular-nums px-1">
              © {new Date().getFullYear()} شمسنا الأردن
            </span>
          </div>
        </div>

        {/* Clear Engineering Disclaimer & Large-Project Engineer Invitation */}
        <div className="space-y-2 text-xs text-slate-300 leading-relaxed text-center lg:text-right">
          <p>
            <strong className="text-white">تنويه (إخلاء مسؤولية هندسية):</strong>{' '}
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
};

export default CompactFooter;
