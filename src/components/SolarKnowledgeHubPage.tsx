import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  Compass,
  Newspaper,
  Sparkles,
} from 'lucide-react';
import {
  KNOWLEDGE_HUB_CATEGORIES,
  SOLAR_SCIENTIFIC_ARTICLES,
  type KnowledgeHubCategory,
} from '../data/solarScientificArticles';
import { ENGINEERING_NEWS_POSTS } from '../data/solarEngineeringNews';
import { SolarKnowledgeHubSection } from './SolarKnowledgeHubSection';

interface SolarKnowledgeHubPageProps {
  onBackHome: () => void;
}

export const SolarKnowledgeHubPage: React.FC<SolarKnowledgeHubPageProps> = ({
  onBackHome,
}) => {
  const [selectedCategoryTrigger, setSelectedCategoryTrigger] = useState<{
    category: 'all' | KnowledgeHubCategory;
    nonce: number;
  } | null>(null);

  const scrollToHubPart = (elementId: string) => {
    const el = document.getElementById(elementId);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectHeroCategory = (category: KnowledgeHubCategory) => {
    setSelectedCategoryTrigger((prev) => ({
      category,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
    window.setTimeout(() => scrollToHubPart('solar-news'), 60);
  };

  return (
    <div dir="rtl" className="bg-slate-50 min-h-[80vh]">
      {/* Standalone Page Top Bar & Breadcrumb */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 font-bold text-slate-900 hover:text-amber-700 transition-colors cursor-pointer"
            >
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span>الصفحة الرئيسية</span>
            </button>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-bold text-amber-800">
              المعرفة والأخبار الشمسية (Solar Knowledge Hub)
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => scrollToHubPart('part-solar-news')}
              className="inline-flex items-center gap-1.5 font-bold text-slate-700 hover:text-amber-800 transition-colors cursor-pointer"
            >
              <Newspaper className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
              <span>الأخبار والتحديثات الهندسية ({ENGINEERING_NEWS_POSTS.length})</span>
            </button>
            <span aria-hidden="true" className="text-slate-300">|</span>
            <button
              type="button"
              onClick={() => scrollToHubPart('part-scientific-articles')}
              className="inline-flex items-center gap-1.5 font-bold text-slate-700 hover:text-emerald-800 transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
              <span>المقالات العلمية ({SOLAR_SCIENTIFIC_ARTICLES.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Standalone Page Hero Banner */}
      <header className="bg-slate-900 text-white border-b border-slate-800 py-10 sm:py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-3xl space-y-3">
              <div className="inline-flex flex-wrap items-center gap-2 text-xs font-bold text-amber-300">
                <Sparkles className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                <span>Solar Knowledge Hub · مركز المعرفة والأبحاث التطبيقية في الأردن</span>
              </div>

              <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight text-balance">
                المعرفة والأخبار الشمسية: دراسات هندسية محكمة وتحليلات قطاع الطاقة في الأردن والعالم
              </h1>

              <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                مرجع مستقل يجمع بين التحليل الهندسي لأحدث المستجدات العالمية والمحلية وبين مكتبة مقالات علمية متخصصة في فيزياء الخلايا وأنظمة الـ PV، موزعة على أربعة تصنيفات رئيسية ومربوطة بأدوات الحساب المجانية.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/calculator?mode=simple"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 text-xs sm:text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-colors"
              >
                <Calculator className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>اختبر نتائجك في الحاسبة</span>
                <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>
              <Link
                to="/quote"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl transition-colors"
              >
                <Compass className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>اطلب مراجعة هندسية</span>
              </Link>
            </div>
          </div>

          {/* Interactive 4-Category Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            {KNOWLEDGE_HUB_CATEGORIES.map((cat) => {
              const articleCount = SOLAR_SCIENTIFIC_ARTICLES.filter(
                (a) => a.hubCategory === cat.id
              ).length;
              const isSelected = selectedCategoryTrigger?.category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectHeroCategory(cat.id)}
                  className={`text-right rounded-xl p-3.5 space-y-1 border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-slate-800 border-amber-400'
                      : 'bg-slate-800/70 border-slate-700/80 hover:border-amber-400/70 hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="text-amber-300">
                      {cat.orderNum} · {cat.englishLabel}
                    </span>
                    <span className="font-mono-num tabular-nums text-emerald-300">
                      {articleCount} دراسات
                    </span>
                  </div>
                  <div className="font-display text-sm font-extrabold text-white">
                    {cat.labelAr}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Knowledge Hub Content (4 Categories + Engineering News + Scientific Articles) */}
      <main>
        <SolarKnowledgeHubSection
          initialPart="both"
          showDedicatedPageLink={false}
          selectedCategoryTrigger={selectedCategoryTrigger}
        />
      </main>
    </div>
  );
};

export default SolarKnowledgeHubPage;
