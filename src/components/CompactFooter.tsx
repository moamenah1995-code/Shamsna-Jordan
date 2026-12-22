import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { BrandLogo } from './BrandLogo';

export const CompactFooter: React.FC = () => {
  const { t, dir, isEn } = useLanguage();

  return (
    <footer
      dir={dir}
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
                alt={t('شعار شمسنا الأردن', 'Shamsna Jordan Logo')}
              />
              <span>
                {t('الإشراف الهندسي:', 'Engineering Supervision:')}{' '}
                <strong className="text-white">
                  {t('م. مؤمنة أحمد العليمات', 'Eng. Moameneh Ahmad Al-Oleimat')}
                </strong>
              </span>
            </span>
            <span className="text-slate-400 hidden sm:inline" aria-hidden="true">·</span>
            <span className="inline-flex flex-wrap items-center gap-2">
              <span>{t('الهاتف / واتساب:', 'Phone / WhatsApp:')}</span>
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
                {t('(واتساب)', '(WhatsApp)')}
              </a>
            </span>
            <span className="text-slate-400 hidden sm:inline" aria-hidden="true">·</span>
            <span className="inline-flex flex-wrap items-center gap-2">
              <span>{t('البريد الإلكتروني:', 'Email:')}</span>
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
              to="/methodology"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg font-bold text-slate-100 hover:text-amber-200 hover:bg-slate-800 underline underline-offset-4 transition-colors"
            >
              {t('المنهجية والافتراضات', 'Methodology')}
            </Link>
            <Link
              to="/standards"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg font-bold text-emerald-300 hover:text-emerald-200 hover:bg-slate-800 underline underline-offset-4 transition-colors"
            >
              {t('معايير السلامة والفحص', 'Safety & Standards')}
            </Link>
            <Link
              to="/quote-audit"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg font-bold text-amber-300 hover:text-amber-200 hover:bg-slate-800 underline underline-offset-4 transition-colors"
            >
              {t('فحص عرض السعر', 'Quote Audit')}
            </Link>
            <Link
              to="/saved-projects"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg font-semibold text-slate-100 hover:text-amber-200 hover:bg-slate-800 underline underline-offset-4 transition-colors"
            >
              {t('المشاريع المحفوظة', 'Saved Projects')}
            </Link>
            <Link
              to="/engineering-check"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg font-semibold text-emerald-200 hover:text-emerald-100 hover:bg-slate-800 underline underline-offset-4 transition-colors"
            >
              {t('الكوابل والقواطع والرياح', 'Cables & Wind Check')}
            </Link>
            <Link
              to="/consumer-tools"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg font-bold text-amber-200 hover:text-amber-100 hover:bg-slate-800 underline underline-offset-4 transition-colors"
            >
              {t('التسوية وBOQ والضمان', 'Settlement, BOQ & Warranty')}
            </Link>
            <Link
              to="/admin/market-prices"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg font-semibold text-amber-200 hover:text-amber-100 hover:bg-slate-800 underline underline-offset-4 transition-colors"
            >
              {t('تحديث الأسعار', 'Price Manager')}
            </Link>
            <Link
              to="/news"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg font-bold text-emerald-300 hover:text-emerald-200 hover:bg-slate-800 underline underline-offset-4 transition-colors"
            >
              {t('المعرفة والأخبار', 'Knowledge Hub')}
            </Link>
            <Link
              to="/about"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg font-bold text-amber-300 hover:text-amber-200 hover:bg-slate-800 underline underline-offset-4 transition-colors"
            >
              {t('من نحن', 'About')}
            </Link>
            <Link
              to="/contact"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center min-h-[44px] px-2.5 py-2 rounded-lg font-bold text-amber-300 hover:text-amber-200 hover:bg-slate-800 underline underline-offset-4 transition-colors"
            >
              {t('اتصل بنا', 'Contact')}
            </Link>
            <Link
              to="/privacy"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center min-h-[44px] px-2 py-2 rounded-lg font-semibold text-slate-200 hover:text-amber-200 hover:bg-slate-800 underline underline-offset-4 transition-colors"
            >
              {t('سياسة الخصوصية', 'Privacy')}
            </Link>
            <Link
              to="/terms"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center min-h-[44px] px-2 py-2 rounded-lg font-semibold text-slate-200 hover:text-amber-200 hover:bg-slate-800 underline underline-offset-4 transition-colors"
            >
              {t('شروط الاستخدام', 'Terms')}
            </Link>
            <span className="text-slate-300 tabular-nums px-1">
              © {new Date().getFullYear()} {t('شمسنا الأردن', 'Shamsna Jordan')}
            </span>
          </div>
        </div>

        {/* Clear Engineering Disclaimer & Large-Project Engineer Invitation */}
        <div className={`space-y-2 text-xs text-slate-300 leading-relaxed text-center ${isEn ? 'lg:text-left' : 'lg:text-right'}`}>
          <p>
            <strong className="text-white">
              {t('تنويه (إخلاء مسؤولية هندسية):', 'Engineering Disclaimer:')}
            </strong>{' '}
            {t(
              'التقديرات والحسابات المقدمة عبر هذه المنصة هي دراسات جدوى أولية وأرقام تقريبية تعتمد على بيانات الإشعاع الشمسي (PVGIS 5.3 / Global Solar Atlas) والمعايير الهندسية القياسية، ولا تغني عن الزيارة الميدانية.',
              'Calculations on this platform are pre-feasibility estimates based on PVGIS 5.3 / Global Solar Atlas irradiation data and standard engineering benchmarks; they do not replace a certified site inspection.'
            )}{' '}
            <strong className="text-amber-300">
              {t(
                'للمشاريع التجارية والصناعية (> 10 kW): تتوفر حاسبات تقدير أولي متخصصة للقطاعين داخل المنصة، لكن التنفيذ يتطلب دراسة موقعية لملف الأحمال وتصميماً مختوماً من مهندس نقابي مختص.',
                'For C&I projects (> 10 kW), dedicated pre-feasibility calculators are available inside the platform; final execution requires a smart-meter load study and stamped engineering design.'
              )}
            </strong>
          </p>
          <p className="text-slate-300">
            {t(
              'مصادر البيانات: PVGIS 5.3 (1994–2023) · Global Solar Atlas · هيئة تنظيم قطاع الطاقة والمعادن (EMRC) · شركات التوزيع الأردنية ·',
              'Data sources: PVGIS 5.3 (1994–2023) · Global Solar Atlas · EMRC Jordan · JEPCO / IDECO / EDCO ·'
            )}{' '}
            <strong className="text-white">
              {t('تاريخ آخر تحديث: ديسمبر 2026', 'Last updated: December 2026')}
            </strong>.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-1 text-[11px] text-slate-300">
            <span>{t('✓ بيانات PVGIS 5.3 / Global Solar Atlas', '✓ PVGIS 5.3 / Global Solar Atlas irradiance')}</span>
            <span>{t('✓ متوافق مع اشتراطات JEPCO / IDECO / EDCO', '✓ Compliant with JEPCO / IDECO / EDCO rules')}</span>
            <span>{t('✓ معايير السلامة: SPD Type 2، التأريض ≤ 5–10 Ω، قواطع DC/AC، فحوصات IEC 62446-1', '✓ Safety: SPD Type 2, Earthing ≤ 5–10 Ω, DC/AC isolators, IEC 62446-1')}</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default CompactFooter;
