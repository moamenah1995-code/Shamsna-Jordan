import React, { useEffect } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, MapPin } from 'lucide-react';
import { GOVERNORATES_SEO } from '../data/governoratesSeoData';
import { findSeoPageByPath } from '../data/seoPages';
import {
  CalculatorInput,
  FullSolarFeasibilityResult,
  Governorate,
} from '../utils/calculatorEngine';
import { CalculatorResultTab, SolarCalculator } from './SolarCalculator';
import { EngineeringReportSection } from './EngineeringReportSection';
import { EngineeringTrustSection } from './EngineeringTrustSection';
import { DistributionGuideSection } from './DistributionGuideSection';
import { FaqSection } from './FaqSection';

interface GovernorateLandingPageProps {
  input: CalculatorInput;
  onChangeInput: (patch: Partial<CalculatorInput>) => void;
  result: FullSolarFeasibilityResult;
  activeTab: CalculatorResultTab;
  onTabChange: (tab: CalculatorResultTab) => void;
  onOpenLeadModal: () => void;
  onOpenReportModal: () => void;
  onNavigateSeoPath: (path: string) => void;
  isReportUnlocked?: boolean;
  reportClientName?: string;
}

const INTER_GOV_LINKS: Array<{ slug: Governorate; label: string }> = [
  { slug: 'amman', label: 'عمّان' },
  { slug: 'irbid', label: 'إربد' },
  { slug: 'zarqa', label: 'الزرقاء' },
  { slug: 'aqaba', label: 'العقبة' },
  { slug: 'mafraq', label: 'المفرق' },
  { slug: 'balqa', label: 'البلقاء' },
  { slug: 'madaba', label: 'مأدبا' },
  { slug: 'karak', label: 'الكرك' },
  { slug: 'tafilah', label: 'الطفيلة' },
  { slug: 'maan', label: 'معان' },
  { slug: 'jerash', label: 'جرش' },
  { slug: 'ajloun', label: 'عجلون' },
];

export const GovernorateLandingPage: React.FC<GovernorateLandingPageProps> = ({
  input,
  onChangeInput,
  result,
  activeTab,
  onTabChange,
  onOpenLeadModal,
  onOpenReportModal,
  onNavigateSeoPath,
  isReportUnlocked = false,
  reportClientName,
}) => {
  const { citySlug } = useParams<{ citySlug: string }>();
  const cityData = citySlug ? GOVERNORATES_SEO[citySlug as Governorate] : undefined;
  const activeSeoPage = cityData ? findSeoPageByPath(`/solar/${cityData.slug}`) : null;

  useEffect(() => {
    if (!cityData) return;

    document.title = cityData.seoTitle;

    let metaDesc = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute('content', cityData.seoDescription);

    const ogTitle = document.querySelector<HTMLMetaElement>('meta[property="og:title"]');
    if (ogTitle) ogTitle.content = cityData.seoTitle;

    const ogDesc = document.querySelector<HTMLMetaElement>('meta[property="og:description"]');
    if (ogDesc) ogDesc.content = cityData.seoDescription;

    const canonicalHref = `${window.location.origin}/solar/${cityData.slug}`;
    let canonicalEl = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.rel = 'canonical';
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.href = canonicalHref;

    if (cityData.faqs.length > 0) {
      const scriptId = 'faq-json-ld';
      let scriptTag = document.getElementById(scriptId) as HTMLScriptElement | null;
      if (!scriptTag) {
        scriptTag = document.createElement('script');
        scriptTag.id = scriptId;
        scriptTag.type = 'application/ld+json';
        document.head.appendChild(scriptTag);
      }
      scriptTag.text = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: cityData.faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      });
    }
  }, [cityData]);

  if (!cityData) {
    return <Navigate to="/" replace />;
  }

  return (
    <div dir="rtl" className="bg-slate-50 text-slate-800">
      {/* Internal Governorate Navigation Bar */}
      <nav className="bg-slate-900 text-white py-2.5 px-4 border-b border-slate-800 text-xs">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 font-bold text-amber-400 hover:text-amber-300 transition-colors"
          >
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span>العودة للحاسبة الرئيسية</span>
          </Link>
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
            {INTER_GOV_LINKS.map((item) => (
              <Link
                key={item.slug}
                to={`/solar/${item.slug}`}
                className={`transition-colors ${
                  item.slug === cityData.slug
                    ? 'text-amber-400 font-bold underline underline-offset-4'
                    : 'text-slate-300 hover:text-amber-300'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </nav>

      {/* City-Specific Engineering & Utility Overview */}
      <header className="bg-white border-b border-slate-200 py-8 sm:py-10 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-amber-700 mb-2.5">
            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{cityData.utilityCompany}</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono-num">معدل السطوع: {cityData.psh} ساعة/يوم</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono-num">زاوية الميل المثلى: {cityData.optimalTiltDeg}°</span>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-slate-900 mb-3">
            {cityData.heroHeading}
          </h1>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl mb-5">
            {cityData.localNote}
          </p>

          {cityData.highlights.length > 0 && (
            <ul className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs sm:text-sm text-slate-700">
              {cityData.highlights.map((item, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 bg-slate-50 border border-slate-200 rounded-xl p-3.5"
                >
                  <CheckCircle2
                    className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </header>

      {/* Interactive Calculator Preset for Selected Governorate */}
      <SolarCalculator
        input={input}
        onChangeInput={onChangeInput}
        result={result}
        activeTab={activeTab}
        onTabChange={onTabChange}
        onOpenLeadModal={onOpenLeadModal}
        onOpenReportModal={onOpenReportModal}
        initialGovernorate={cityData.slug}
        isReportUnlocked={isReportUnlocked}
        reportClientName={reportClientName}
      />

      <EngineeringReportSection
        result={result}
        onOpenReportModal={onOpenReportModal}
      />

      <EngineeringTrustSection onOpenReportModal={onOpenReportModal} />

      <DistributionGuideSection
        selectedGovernorateId={input.governorateId}
        onSelectGovernorate={(govId) => onChangeInput({ governorateId: govId })}
        onNavigateSeoPath={onNavigateSeoPath}
      />

      <FaqSection activeSeoPage={activeSeoPage} />
    </div>
  );
};

export default GovernorateLandingPage;
