import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Cable,
  Calculator,
  Compass,
  FileText,
  HelpCircle,
  Newspaper,
  Sigma,
  SlidersHorizontal,
} from 'lucide-react';
import { SITE_SERVICES, SiteServiceId } from '../data/siteServices';

interface ServicesDirectoryPageProps {
  onSelectService: (serviceId: SiteServiceId) => void;
  onBackToSections: () => void;
  onBackHome: () => void;
}

const SERVICE_ICONS: Record<
  SiteServiceId,
  React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>
> = {
  calculator: Calculator,
  engineer: Compass,
  'pro-calculator': SlidersHorizontal,
  'bos-components': Cable,
  report: FileText,
  distribution: Building2,
  news: Newspaper,
  faq: HelpCircle,
  methodology: Sigma,
};

export const ServicesDirectoryPage: React.FC<ServicesDirectoryPageProps> = ({
  onSelectService,
  onBackToSections,
  onBackHome,
}) => {
  return (
    <section dir="rtl" className="py-10 sm:py-14 bg-slate-50 min-h-[70vh]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Directory Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <button
                type="button"
                onClick={onBackToSections}
                className="inline-flex items-center gap-1 font-bold text-slate-900 hover:text-amber-700 cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                <span>العودة إلى أقسام الموقع</span>
              </button>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <button
                type="button"
                onClick={onBackHome}
                className="hover:text-slate-900 cursor-pointer"
              >
                الصفحة الرئيسية
              </button>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-amber-700 font-semibold">خدمات الموقع</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 text-balance">
              خدمات موقع شمسنا الأردن
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              اختر الخدمة المطلوبة لفتح صفحتها المخصصة والمرتبة مباشرة.
            </p>
          </div>
        </div>

        {/* Asymmetric Editorial Grid of Services with Functional Icons */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5">
          {SITE_SERVICES.map((service) => {
            const spanClass = service.featured ? 'lg:col-span-6' : 'lg:col-span-4';
            const Icon = SERVICE_ICONS[service.id];
            return (
              <button
                key={service.id}
                type="button"
                onClick={() => onSelectService(service.id)}
                className={`${spanClass} group text-right bg-white border border-slate-200 hover:border-slate-900 rounded-2xl p-6 flex flex-col justify-between gap-5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 group-hover:bg-amber-400 group-hover:text-slate-950 group-hover:border-amber-400 transition-colors shrink-0">
                        <Icon className="w-4.5 h-4.5" aria-hidden />
                      </div>
                      <span className="font-mono-num text-xs font-bold text-amber-700">
                        {service.orderLabel}.
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-500 truncate">
                      {service.capabilitiesLineAr}
                    </span>
                  </div>

                  <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 group-hover:text-amber-700 transition-colors">
                    {service.titleAr}
                  </h2>

                  <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">
                    {service.summaryAr}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-2 text-xs sm:text-sm font-bold text-slate-900">
                  <span className="text-slate-500 font-medium truncate">{service.outcomeAr}</span>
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
