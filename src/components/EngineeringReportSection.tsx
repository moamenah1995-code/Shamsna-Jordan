import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Compass, FileCheck2, FileSpreadsheet, Layers } from 'lucide-react';
import reportPreviewImg from '../assets/images/report_engineering_preview_1795740566128.webp';
import { FullSolarFeasibilityResult, formatJod, formatNumber } from '../utils/calculatorEngine';
import { AccordionCard } from './AccordionCard';

interface EngineeringReportSectionProps {
  result: FullSolarFeasibilityResult;
  onOpenReportModal: () => void;
  asPrimaryHeading?: boolean;
}

export const EngineeringReportSection: React.FC<EngineeringReportSectionProps> = ({
  result,
  onOpenReportModal,
  asPrimaryHeading = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const previewYears = [1, 5, 12, 25]
    .map((yr) => result.cashFlow25Years.find((p) => p.year === yr))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  return (
    <section id="engineering-report" className="py-14 sm:py-16 bg-white border-t border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left/Start Content Column */}
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-emerald-700 mb-2">
                الدراسة الهندسية والمالية المتقدمة (PDF)
              </p>
              {asPrimaryHeading ? (
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mb-3 text-balance">
                  التقارير الهندسية المفصلة A4 وقوائم الجودة QA/QC
                </h1>
              ) : (
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mb-3 text-balance">
                  احصل على الدراسة الهندسية والمالية الكاملة لسطحك
                </h2>
              )}
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-4">
                يعتمد التقرير المفصل على تقديرات أولية ودراسة جدوى مبدئية وفق المعادلات المرجعية الأردنية لمساعدتك قبل التعاقد، ولا يغني عن الكشف الميداني والتصميم الهندسي المختوم.
              </p>
              {asPrimaryHeading && (
                <p className="text-xs text-slate-600 bg-amber-50/70 border border-amber-200 rounded-xl px-3.5 py-2.5 mb-5 leading-relaxed">
                  الأرقام أدناه تعكس آخر حساب نشط (أو حالة افتراضية إن لم تبدأ بعد). لتخصيص التقرير حسب فاتورتك ابدأ من{' '}
                  <Link to="/calculator?mode=simple" className="font-bold text-amber-900 underline underline-offset-2">
                    الحاسبة السريعة
                  </Link>{' '}
                  أو{' '}
                  <Link to="/pro-calculator" className="font-bold text-amber-900 underline underline-offset-2">
                    الحاسبة الهندسية المتطورة
                  </Link>
                  .
                </p>
              )}

              {/* Dynamic Preview Metrics for current calculation */}
              <div className="grid grid-cols-3 gap-3 py-4 px-4 bg-slate-50 border border-slate-200 rounded-xl mb-5">
                <div>
                  <div className="text-xs text-slate-500">صافي القيمة الحالية (NPV)</div>
                  <div className="font-mono-num text-base sm:text-lg font-extrabold text-emerald-700 mt-0.5">
                    {formatJod(result.npv25YearsJod)} د.أ
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">معدل العائد الداخلي (IRR)</div>
                  <div className="font-mono-num text-base sm:text-lg font-extrabold text-slate-900 mt-0.5">
                    {result.irrPercent !== null ? `${formatNumber(result.irrPercent, 1)}%` : 'غير محقق'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">زاوية الميل المثلى</div>
                  <div className="font-mono-num text-base sm:text-lg font-extrabold text-amber-600 mt-0.5">
                    {result.governorate.optimalTiltDeg}° جنوباً
                  </div>
                </div>
              </div>

              {/* Collapsible Report Deliverables & Sensitivity Preview */}
              <div className="mb-6">
                <AccordionCard
                  defaultOpen={false}
                  icon={<FileSpreadsheet className="w-4 h-4 text-emerald-700" aria-hidden="true" />}
                  title="محتويات الدراسة الهندسية ومعاينة جدول الحساسية"
                  subtitle="تشمل: جدول الحساسية 25 عاماً، زاوية الميل المثلى، مقارنة المعدات، ومتطلبات الربط"
                  meta="4 محاور رئيسية"
                  contentClassName="p-4 sm:p-5 space-y-4"
                >
                  <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700">
                    <li className="flex items-start gap-2.5">
                      <FileSpreadsheet className="w-4 h-4 text-emerald-700 shrink-0 mt-1" aria-hidden="true" />
                      <span>
                        جدول تحليل الحساسية لـ 25 عاماً مع معامل تدهور كفاءة الألواح (0.5% سنوياً) وتأثير تغير التعرفة أو زيادة الاستهلاك مستقبلاً.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Compass className="w-4 h-4 text-amber-600 shrink-0 mt-1" aria-hidden="true" />
                      <span>
                        توصية زاوية الميل المثلى في {result.governorate.nameAr} ({result.governorate.optimalTiltDeg}° من أصل 28°–31° جنوباً) وتأثير الانحراف الأفقي (Azimuth) على الإنتاجية.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Layers className="w-4 h-4 text-slate-700 shrink-0 mt-1" aria-hidden="true" />
                      <span>
                        مقارنة فنية محايدة بين ألواح N-Type TOPCon الثنائية الوجه والعاكسات المعتمدة في السوق الأردني.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <FileCheck2 className="w-4 h-4 text-emerald-700 shrink-0 mt-1" aria-hidden="true" />
                      <span>
                        قائمة التحقق الكاملة لمتطلبات الربط والعداد ثنائي الاتجاه مع {result.utility.nameAr} ({result.utility.shortName}).
                      </span>
                    </li>
                  </ul>

                  <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                    <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                      <span className="font-display text-xs font-bold text-slate-900">
                        معاينة جدول تحليل الحساسية (تغير التعرفة / الاستهلاك)
                      </span>
                      <span className="text-[11px] text-slate-500">تدهور 0.5% سنوياً</span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-right">
                        <thead className="bg-slate-50/70 text-slate-500 border-b border-slate-200">
                          <tr>
                            <th className="py-2 px-3 font-semibold">السيناريو</th>
                            <th className="py-2 px-3 font-semibold">الاسترداد</th>
                            <th className="py-2 px-3 font-semibold">NPV</th>
                            <th className="py-2 px-3 font-semibold">IRR</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {result.sensitivityScenarios.map((sc) => (
                            <tr key={sc.id} className="hover:bg-slate-50/60">
                              <td className="py-2 px-3 font-medium text-slate-800">{sc.labelAr}</td>
                              <td className="py-2 px-3 font-mono-num text-amber-700 font-semibold">
                                {sc.paybackYears !== null
                                  ? `${formatNumber(sc.paybackYears, 1)} سنة`
                                  : 'أكثر من 25 سنة'}
                              </td>
                              <td className="py-2 px-3 font-mono-num text-emerald-700 font-bold">
                                {formatJod(sc.npv25YearsJod)} د.أ
                              </td>
                              <td className="py-2 px-3 font-mono-num text-slate-900 font-semibold">
                                {sc.irrPercent !== null ? `${formatNumber(sc.irrPercent, 1)}%` : 'غير محقق'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </AccordionCard>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onOpenReportModal}
                className="px-6 py-3 text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                تصدير تقرير التقدير الأولي والجدوى المبدئية (PDF)
              </button>
              <span className="text-xs text-emerald-800 font-semibold flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                <span>يشمل جدول الافتراضات وبنود السلامة وإخلاء المسؤولية (نظام {formatNumber(result.systemSizeKwp, 1)} kWp)</span>
              </span>
            </div>
          </div>

          {/* Right/End Visual & Live Cashflow Sample Table */}
          <div className="lg:col-span-6 flex flex-col gap-5">
            <div className="relative h-56 sm:h-64 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
              {!imgFailed ? (
                <img
                  src={reportPreviewImg}
                  alt="نموذج التقرير الهندسي والمالي لمخطط الألواح الشمسية ومنحنى العائد"
                  width={800}
                  height={533}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-500 text-sm">
                  معاينة التقرير الهندسي والمالي المفصل
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-transparent to-transparent pointer-events-none" />
              <div className="absolute bottom-3 right-4 left-4 flex items-center justify-between text-white text-xs">
                <span>نموذج تقرير {result.governorate.nameAr} — {result.utility.shortName}</span>
                <span className="font-mono-num">8 صفحات هندسية A4</span>
              </div>
            </div>

            {/* Live Sample Cash Flow Table Preview */}
            <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
              <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <span className="font-display text-xs sm:text-sm font-bold text-slate-900">
                  معاينة حية من جدول التدفق النقدي لنظامك
                </span>
                <span className="text-xs text-slate-500 font-mono-num">
                  {formatNumber(result.systemSizeKwp, 1)} kWp
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm text-right">
                  <thead className="bg-slate-50/70 text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">السنة</th>
                      <th className="py-2.5 px-3 font-semibold">الكفاءة</th>
                      <th className="py-2.5 px-3 font-semibold">الإنتاج المتوقع</th>
                      <th className="py-2.5 px-3 font-semibold">التوفير السنوي</th>
                      <th className="py-2.5 px-3 font-semibold">التراكمي</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {previewYears.map((row) => (
                      <tr key={row.year} className="hover:bg-slate-50/60">
                        <td className="py-2.5 px-3 font-medium text-slate-900">
                          {row.yearLabel}
                          {row.year === 12 && (
                            <span className="text-[11px] text-amber-700 mr-1.5">(صيانة عاكس)</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-mono-num text-slate-500">
                          {formatNumber(row.panelEfficiencyPct, 1)}%
                        </td>
                        <td className="py-2.5 px-3 font-mono-num text-slate-600">
                          {formatJod(row.generationKwh)} kWh
                        </td>
                        <td className="py-2.5 px-3 font-mono-num font-semibold text-emerald-700">
                          {formatJod(row.annualSavingsJod)} د.أ
                        </td>
                        <td className="py-2.5 px-3 font-mono-num font-bold text-slate-900">
                          {formatJod(row.cumulativeSavingsJod)} د.أ
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
