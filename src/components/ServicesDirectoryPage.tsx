import React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { SITE_SERVICES, SiteServiceId } from '../data/siteServices';

interface ServicesDirectoryPageProps {
  onSelectService: (serviceId: SiteServiceId) => void;
  onBackHome: () => void;
}

export const ServicesDirectoryPage: React.FC<ServicesDirectoryPageProps> = ({
  onSelectService,
  onBackHome,
}) => {
  return (
    <section dir="rtl" className="py-10 sm:py-14 bg-slate-50 min-h-[70vh]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Directory Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-1 font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                <span>العودة إلى الصفحة الرئيسية</span>
              </button>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-amber-700 font-semibold">دليل الخدمات والأقسام</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 text-balance">
              أقسام وخدمات منصة شمسنا الأردن
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              اختر القسم الذي تحتاجه لعرض أدواته التفاعلية ومعلوماته التفصيلية.
            </p>
          </div>
        </div>

        {/* Asymmetric Editorial Grid of Services */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5">
          {SITE_SERVICES.map((service) => {
            const spanClass = service.featured ? 'lg:col-span-6' : 'lg:col-span-4';
            return (
              <button
                key={service.id}
                type="button"
                onClick={() => onSelectService(service.id)}
                className={`${spanClass} group text-right bg-white border border-slate-200 hover:border-slate-900 rounded-2xl p-6 flex flex-col justify-between gap-5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono-num font-bold text-amber-700">
                      {service.orderLabel}.
                    </span>
                    <span className="text-slate-500 truncate">{service.capabilitiesLineAr}</span>
                  </div>

                  <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 group-hover:text-amber-700 transition-colors">
                    {service.titleAr}
                  </h2>

                  <p className="text-sm text-slate-600 leading-relaxed">{service.summaryAr}</p>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-slate-900">
                  <span className="text-slate-500 font-medium">{service.outcomeAr}</span>
                  <span className="inline-flex items-center gap-1.5 text-amber-700 group-hover:translate-x-[-2px] transition-transform whitespace-nowrap shrink-0">
                    <span>عرض القسم</span>
                    <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default ServicesDirectoryPage;
