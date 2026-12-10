import React, { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { JORDAN_SOLAR_FAQS } from '../data/jordanSolarData';
import type { SeoPageConfig } from '../data/seoPages';

interface FaqSectionProps {
  activeSeoPage?: SeoPageConfig | null;
}

export const FaqSection: React.FC<FaqSectionProps> = ({ activeSeoPage }) => {
  const localFaqs =
    activeSeoPage?.faqs.map((f, idx) => ({
      id: `local-${activeSeoPage.slug}-${idx}`,
      question: f.question,
      answer: f.answer,
      isLocal: true,
    })) ?? [];

  const allFaqs = [
    ...localFaqs,
    ...JORDAN_SOLAR_FAQS.map((item) => ({ ...item, isLocal: false })),
  ];

  const [openId, setOpenId] = useState<string>(allFaqs[0]?.id ?? '');

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? '' : id));
  };

  return (
    <section id="faq" className="py-14 sm:py-16 bg-white border-t border-slate-200">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="mb-8">
          <p className="text-xs font-semibold text-amber-700 mb-2">
            إجابات هندسية وقانونية واضحة
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
            {activeSeoPage
              ? `أسئلة شائعة: ${activeSeoPage.navLabelAr}`
              : 'أسئلة شائعة حول الطاقة الشمسية في الأردن'}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-2">
            كل ما تحتاج معرفته عن صافي الفوترة، مساحات الأسطح، الغبار والأداء الشتوي، وإجراءات شركات التوزيع.
          </p>
        </div>

        <div className="space-y-3">
          {allFaqs.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div
                key={item.id}
                className={`border rounded-2xl overflow-hidden transition-all duration-300 ease-out motion-reduce:transition-none ${
                  isOpen
                    ? 'border-amber-300 bg-amber-50/30 shadow-sm'
                    : item.isLocal
                      ? 'border-amber-200/80 bg-amber-50/20 hover:border-amber-300 hover:shadow-xs'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  aria-expanded={isOpen}
                  className="group w-full px-5 py-4 sm:px-6 sm:py-5 text-right flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-amber-600"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-all duration-300 ease-out motion-reduce:transition-none ${
                        isOpen
                          ? 'bg-amber-400 text-slate-950 scale-105'
                          : 'bg-slate-100 text-slate-500 group-hover:bg-amber-100 group-hover:text-amber-800 group-hover:scale-105'
                      }`}
                      aria-hidden="true"
                    >
                      <HelpCircle className="w-4 h-4 transition-transform duration-300 group-hover:rotate-12" />
                    </span>
                    <span
                      className={`font-display font-bold text-sm sm:text-base leading-snug transition-colors duration-200 ${
                        isOpen ? 'text-slate-950' : 'text-slate-900 group-hover:text-amber-800'
                      }`}
                    >
                      {item.question}
                    </span>
                  </div>
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 ease-out motion-reduce:transition-none ${
                      isOpen
                        ? 'bg-slate-900 text-amber-300'
                        : 'bg-slate-100 text-slate-500 group-hover:bg-amber-100 group-hover:text-amber-800'
                    }`}
                    aria-hidden="true"
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-300 ease-out motion-reduce:transition-none ${
                        isOpen ? 'rotate-180' : 'rotate-0 group-hover:translate-y-0.5'
                      }`}
                    />
                  </span>
                </button>
                <div
                  aria-hidden={!isOpen}
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
                    isOpen
                      ? 'grid-rows-[1fr] opacity-100 visible'
                      : 'grid-rows-[0fr] opacity-0 invisible'
                  }`}
                >
                  <div className="overflow-hidden min-h-0">
                    <div
                      className={`px-5 pb-5 sm:px-6 sm:pb-6 pt-3 border-t border-slate-100/90 text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line transition-transform duration-300 ease-out motion-reduce:transition-none ${
                        isOpen ? 'translate-y-0' : '-translate-y-1.5'
                      }`}
                    >
                      {item.answer}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
