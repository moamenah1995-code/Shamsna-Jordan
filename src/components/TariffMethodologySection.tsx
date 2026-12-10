import React, { useMemo, useState } from 'react';
import { CalendarClock, Gauge, Percent, Receipt, Repeat, TrendingDown } from 'lucide-react';
import { SectorType } from '../data/jordanSolarData';
import {
  BillingScheme,
  formatJod,
  formatNumber,
  getExportTariffRateJod,
  getTariffBracketBreakdown,
} from '../utils/calculatorEngine';
import { AccordionCard } from './AccordionCard';

interface TariffMethodologySectionProps {
  monthlyKwh: number;
  monthlyBillJod: number;
  postSolarMonthlyBillJod: number;
  sector: SectorType;
  systemSizeKwp?: number;
  billingScheme?: BillingScheme;
  exportTariffJodPerKwh?: number;
  compact?: boolean;
}

const EMRC_REFERENCE_TIERS = [
  {
    tierAr: 'الشريحة الأولى',
    rangeAr: '0 – 300 kWh',
    indicativeFilsAr: '~45 – 50',
    subsidizedActiveFilsAr: '50 فلس/kWh',
    noteAr: 'للاستهلاك المنزلي الأساسي المدعوم',
  },
  {
    tierAr: 'الشريحة الثانية',
    rangeAr: '301 – 600 kWh',
    indicativeFilsAr: '~70 – 75',
    subsidizedActiveFilsAr: '100 فلس/kWh',
    noteAr: 'استهلاك متوسط (الفائض يُحتسب تصاعدياً)',
  },
  {
    tierAr: 'الشريحة الثالثة',
    rangeAr: '> 600 kWh',
    indicativeFilsAr: '~90 – 100',
    subsidizedActiveFilsAr: '200 فلس/kWh',
    noteAr: 'الشريحة العليا — الأعلى توفيراً عند تركيب الطاقة الشمسية',
  },
];

const SECTOR_TABS: Array<{ id: SectorType; labelAr: string }> = [
  { id: 'residential_subsidized', labelAr: 'منزلي مدعوم' },
  { id: 'residential_unsubsidized', labelAr: 'منزلي غير مدعوم' },
  { id: 'commercial', labelAr: 'تجاري' },
  { id: 'industrial', labelAr: 'صناعي' },
];

export const TariffMethodologySection: React.FC<TariffMethodologySectionProps> = ({
  monthlyKwh,
  monthlyBillJod,
  postSolarMonthlyBillJod,
  sector,
  systemSizeKwp = 5,
  billingScheme = 'net_billing',
  exportTariffJodPerKwh,
  compact = false,
}) => {
  const [previewSector, setPreviewSector] = useState<SectorType>(sector);

  const activeBreakdown = useMemo(
    () => getTariffBracketBreakdown(monthlyKwh, previewSector),
    [monthlyKwh, previewSector]
  );

  const userActualBreakdown = useMemo(
    () => getTariffBracketBreakdown(monthlyKwh, sector),
    [monthlyKwh, sector]
  );

  const activeExportFils = Math.round(
    (exportTariffJodPerKwh ?? getExportTariffRateJod(previewSector, 'on_grid')) * 1000
  );

  const topBracketFils = Math.round(
    (userActualBreakdown.brackets[userActualBreakdown.brackets.length - 1]?.rateJodPerKwh ?? 0.1) *
      1000
  );

  const monthlySavingsJod = Math.max(0, Number((monthlyBillJod - postSolarMonthlyBillJod).toFixed(2)));
  const energyOnlyBillJod = Math.max(
    0,
    userActualBreakdown.totalBillJod - userActualBreakdown.fixedFeesJod
  );
  const savingsShareRatio =
    energyOnlyBillJod > 0 ? Math.min(1, monthlySavingsJod / energyOnlyBillJod) : 0;

  return (
    <div className="space-y-3" dir="rtl">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
            <Percent className="w-4 h-4" aria-hidden="true" />
            <span>منهجية حساب التعرفة الكهربائية في الأردن (EMRC)</span>
          </div>
          <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900 mt-1">
            شرائح التعرفة، نظام صافي القياس، وحساب التوفير الحقيقي
          </h3>
        </div>
        <span className="font-mono-num text-xs font-bold text-slate-700">
          {billingScheme === 'net_metering'
            ? 'صافي القياس (1:1)'
            : `صافي الفوترة · تصدير ${activeExportFils} فلس/kWh`}
        </span>
      </div>

      {/* أ) جدول شرائح التعرفة الحالية في الأردن (EMRC) */}
      <AccordionCard
        defaultOpen={false}
        icon={<Percent className="w-4 h-4 text-amber-600" aria-hidden="true" />}
        title="أ) جدول شرائح التعرفة التصاعدية في الأردن (EMRC)"
        subtitle="شرائح الاستهلاك المنزلي والتجاري والصناعي المعتمدة من هيئة تنظيم قطاع الطاقة"
        meta="50 / 100 / 200 فلس"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm text-right border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-2.5 px-3 font-bold">الشريحة</th>
                <th className="py-2.5 px-3 font-bold">الاستهلاك الشهري (kWh)</th>
                <th className="py-2.5 px-3 font-bold">السعر المرجعي (فلس/كيلوواط)</th>
                <th className="py-2.5 px-3 font-bold">التعرفة المطبّقة (مدعوم EMRC)</th>
                {!compact && <th className="py-2.5 px-3 font-bold">الملاحظة الهندسية</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {EMRC_REFERENCE_TIERS.map((row) => (
                <tr key={row.tierAr} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-3 font-bold text-slate-900">{row.tierAr}</td>
                  <td dir="ltr" className="py-2.5 px-3 font-mono-num text-slate-800 text-right">
                    {row.rangeAr}
                  </td>
                  <td dir="ltr" className="py-2.5 px-3 font-mono-num font-bold text-amber-800 text-right">
                    {row.indicativeFilsAr} فلس
                  </td>
                  <td className="py-2.5 px-3 font-mono-num font-extrabold text-slate-900">
                    {row.subsidizedActiveFilsAr}
                  </td>
                  {!compact && (
                    <td className="py-2.5 px-3 text-xs text-slate-600">{row.noteAr}</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[11px] text-slate-500 leading-relaxed">
          ملاحظة: يطبّق المحرك الحسابي شرائح التعرفة التصاعدية الرسمية لكل قطاع (منزلي مدعوم 50/100/200 فلس، منزلي غير مدعوم 120/150 فلس، تجاري 120/152 فلس، وصناعي ~110–125 فلس) مضافاً إليها رسوم العداد الشهرية الثابتة.
        </p>
      </AccordionCard>

      {/* ب) نظام صافي القياس (Net Metering) */}
      <AccordionCard
        defaultOpen={false}
        icon={<Repeat className="w-4 h-4 text-amber-600" aria-hidden="true" />}
        title="ب) شرح نظام صافي القياس والفوترة وآلية ترحيل الرصيد"
        subtitle="العداد ثنائي الاتجاه، دورة التسوية السنوية (12 شهراً)، وسقف الربط المنزلي"
        meta="سقف المنزلي: 10 kW (3 فاز)"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1.5">
            <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
              <Repeat className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
              <span>كيف يعمل النظام؟</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              يقيس عداد ثنائي الاتجاه الطاقة المسحوبة من الشبكة ليلاً والطاقة الفائضة المُصدّرة نهاراً. في{' '}
              <strong className="text-slate-900">صافي القياس (Net Metering)</strong> يُقاصّ كل كيلوواط فائض 1:1 من استهلاكك، بينما في{' '}
              <strong className="text-slate-900">صافي الفوترة (Net Billing)</strong> الحديث يُحتسب الفائض رصيداً مالياً بسعر الشراء المعتمد ({activeExportFils} فلس/kWh).
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1.5">
            <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
              <CalendarClock className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
              <span>فترة استرداد الرصيد (سنوية)</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              يُرحَّل الرصيد الدائن من أشهر الصيف عالية الإنتاج (أيار–أيلول) تلقائياً لتغطية أشهر الشتاء الأقل إشعاعاً ضمن{' '}
              <strong className="text-slate-900">دورة تسوية سنوية كاملة (12 شهراً)</strong>، وتُصفّى الفروقات في نهاية العام وفق عقد شركة التوزيع.
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1.5">
            <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
              <Gauge className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
              <span>الحد الأقصى للأنظمة المنزلية</span>
            </div>
            <p className="text-slate-600 leading-relaxed">
              الحد الأقصى المسموح به عادةً للأنظمة المنزلية في الأردن يصل{' '}
              <strong className="font-mono-num text-slate-900">حتى 10 kW</strong> على اشتراك ثلاثي الطور (3 فاز)، و{' '}
              <strong className="font-mono-num text-slate-900">3.6–5 kW</strong> على اشتراك 1 فاز (نظامك الحالي:{' '}
              <strong className="font-mono-num text-emerald-700">{formatNumber(systemSizeKwp, 1)} kWp</strong>).
            </p>
          </div>
        </div>
      </AccordionCard>

      {/* ج) حساب التوفير الحقيقي + التطبيق على الشرائح */}
      <AccordionCard
        defaultOpen={!compact}
        icon={<Receipt className="w-4 h-4 text-emerald-700" aria-hidden="true" />}
        title={`ج) تفصيل الفاتورة بالشرائح وحساب التوفير الحقيقي (${formatJod(monthlyKwh)} kWh/شهر)`}
        subtitle="اختبر شرائح القطاعات الأربعة وشاهد التوفير الحقيقي بدءاً من الشريحة العليا"
        meta={`توفير ${formatNumber(monthlySavingsJod, 1)} د.أ/شهر`}
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Live Progressive Tier Breakdown */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                <Receipt className="w-4 h-4 text-amber-600" aria-hidden="true" />
                <span>تفصيل الفاتورة ({formatJod(monthlyKwh)} kWh/شهر)</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {SECTOR_TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setPreviewSector(t.id)}
                    className={`px-2 py-1 text-[11px] font-bold rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                      previewSector === t.id
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {t.labelAr}
                  </button>
                ))}
              </div>
            </div>

            <div
              dir="ltr"
              className="bg-slate-900 text-amber-300 font-mono-num text-[11px] sm:text-xs font-bold rounded-lg p-2.5 text-center"
            >
              Total_Bill = Σ(Tier_kWh × Tier_Rate) + Fixed_Fees
            </div>

            <div className="space-y-1.5 text-xs">
              {activeBreakdown.brackets.map((b) => (
                <div
                  key={b.labelAr}
                  className="flex items-center justify-between bg-white border border-slate-200 rounded-lg px-3 py-2"
                >
                  <div>
                    <div className="font-bold text-slate-800">{b.labelAr}</div>
                    <div className="text-[11px] text-slate-500 font-mono-num">
                      {b.rangeAr} · {b.kwhUsed} kWh × {Math.round(b.rateJodPerKwh * 1000)} فلس
                    </div>
                  </div>
                  <strong className="font-mono-num text-slate-900">
                    {formatNumber(b.costJod, 2)} د.أ
                  </strong>
                </div>
              ))}
              <div className="flex items-center justify-between bg-white border border-slate-200 rounded-lg px-3 py-2">
                <span className="text-slate-700 font-semibold">رسوم العداد الثابتة والفلسات</span>
                <strong className="font-mono-num text-slate-900">
                  {formatNumber(activeBreakdown.fixedFeesJod, 2)} د.أ
                </strong>
              </div>
              <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                <span className="font-extrabold text-slate-900">إجمالي الفاتورة المقدّرة</span>
                <strong className="font-mono-num text-amber-900">
                  {formatNumber(activeBreakdown.totalBillJod, 2)} د.أ ({Math.round(activeBreakdown.effectiveAvgRateJod * 1000)} فلس/kWh)
                </strong>
              </div>
            </div>
          </div>

          {/* ج) معادلة التوفير الحقيقي */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3 flex flex-col justify-between">
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                <TrendingDown className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                <span>معادلة حساب التوفير الحقيقي (Monthly Savings)</span>
              </div>

              <div
                dir="ltr"
                className="bg-slate-900 text-emerald-300 font-mono-num text-[11px] sm:text-xs font-extrabold rounded-lg p-3 text-center"
              >
                Monthly_Savings = Σ(Consumption_in_each_tier × Tariff_rate)
              </div>

              <p className="text-xs text-slate-700 leading-relaxed">
                يتم تجميع التوفير بدءاً من <strong>الشريحة العليا الأغلى سعراً ({topBracketFils} فلس/kWh)</strong> نزولاً، بعد خصم الرسوم الثابتة للعداد:
              </p>

              <div className="space-y-1.5 text-xs">
                {userActualBreakdown.brackets.map((b) => {
                  const tierSavedJod = Number((b.costJod * savingsShareRatio).toFixed(2));
                  return (
                    <div
                      key={b.labelAr}
                      className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 flex items-center justify-between"
                    >
                      <span className="text-slate-700">
                        {b.labelAr} ({Math.round(b.rateJodPerKwh * 1000)} فلس/kWh):
                      </span>
                      <strong className="font-mono-num text-emerald-700">
                        ~{formatNumber(tierSavedJod, 1)} د.أ/شهر
                      </strong>
                    </div>
                  );
                })}
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2 flex items-center justify-between">
                  <span className="font-extrabold text-emerald-950">صافي التوفير الشهري الحقيقي:</span>
                  <strong className="font-mono-num text-emerald-800">
                    {formatNumber(monthlySavingsJod, 1)} د.أ/شهر ({formatNumber(monthlyBillJod, 1)} ← {formatNumber(postSolarMonthlyBillJod, 1)} د.أ)
                  </strong>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-lg p-3 text-[11px] text-slate-600 leading-relaxed">
              <strong>ملاحظة:</strong> تبقى الرسوم الشهرية الثابتة ({formatNumber(userActualBreakdown.fixedFeesJod, 1)} د.أ) مستحقة حتى عند تغطية 100% من الطاقة.
            </div>
          </div>
        </div>
      </AccordionCard>
    </div>
  );
};

export default TariffMethodologySection;
