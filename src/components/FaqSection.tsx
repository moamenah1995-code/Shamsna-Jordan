import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { JORDAN_SOLAR_FAQS } from '../data/jordanSolarData';

export const FaqSection: React.FC = () => {
  const [openId, setOpenId] = useState<string>(JORDAN_SOLAR_FAQS[0].id);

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
            أسئلة شائعة حول الطاقة الشمسية في الأردن
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-2">
            كل ما تحتاج معرفته عن صافي الفوترة، مساحات الأسطح، الغبار والأداء الشتوي، وإجراءات شركات التوزيع.
          </p>
        </div>

        <div className="divide-y divide-slate-200 border border-slate-200 rounded-2xl bg-white overflow-hidden">
          {JORDAN_SOLAR_FAQS.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div key={item.id}>
                <button
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  aria-expanded={isOpen}
                  className="w-full px-5 py-4 sm:px-6 sm:py-5 text-right flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-amber-600"
                >
                  <span className="font-display font-bold text-base text-slate-900">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-slate-500 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-amber-600' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 sm:px-6 sm:pb-6 pt-0 text-sm sm:text-base text-slate-600 leading-relaxed">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
