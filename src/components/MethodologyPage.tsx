import React from 'react';
import {
  ArrowLeft,
  Calculator,
  CheckCircle2,
  Database,
  Gauge,
  Percent,
  Phone,
  ShieldCheck,
  Sun,
  TrendingDown,
  Zap,
} from 'lucide-react';
import { SECTOR_OPTIONS } from '../data/jordanSolarData';
import {
  CalculatorInput,
  FullSolarFeasibilityResult,
  formatJod,
  formatNumber,
  getTariffBracketBreakdown,
} from '../utils/calculatorEngine';

interface MethodologyPageProps {
  input: CalculatorInput;
  result: FullSolarFeasibilityResult;
  onOpenCalculator: () => void;
}

export const MethodologyPage: React.FC<MethodologyPageProps> = ({
  input,
  result,
  onOpenCalculator,
}) => {
  const tariffBreakdown = getTariffBracketBreakdown(result.monthlyKwh, input.sector);
  const sectorLabel =
    SECTOR_OPTIONS.find((s) => s.id === input.sector)?.labelAr ?? 'القطاع السكني';

  const annualBillWithoutSolar = Math.round(result.monthlyBillJod * 12);
  const annualBillWithSolar = Math.round(result.postSolarMonthlyBillJod * 12);
  const year1TotalWithoutSolar = annualBillWithoutSolar;
  const year1NetSavings = result.annualSavingsJod;
  const twentyFiveYearWithoutSolar =
    result.cashFlow25Years[result.cashFlow25Years.length - 1]?.cumulativeCostWithoutSolarJod ??
    annualBillWithoutSolar * 25;
  const twentyFiveYearWithSolar =
    result.cashFlow25Years[result.cashFlow25Years.length - 1]?.cumulativeCostWithSolarJod ??
    result.estimatedCostAvgJod + annualBillWithSolar * 25;

  return (
    <section dir="rtl" className="py-10 sm:py-14 bg-slate-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Page Header */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-700">
              <Calculator className="w-4 h-4" aria-hidden="true" />
              <span>الشفافية الهندسية والمعادلات المعتمدة</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
              كيف نحسب النتائج؟ شرح المعادلات والافتراضات
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              لا نعرض أرقاماً مبهمة: توضح هذه الصفحة المعادلات الفيزيائية والمالية المستخدمة في منصة
              «شمسنا الأردن»، مع ربطها مباشرة بقيم منظومتك الحالية لمحافظة{' '}
              <strong className="text-slate-900">{result.governorate.nameAr}</strong>.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenCalculator}
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>تعديل القيم في الحاسبة</span>
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* 1. Core Annual Energy Equation Banner */}
        <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-amber-400 text-xs font-bold">
              <Sun className="w-4 h-4" aria-hidden="true" />
              <span>معادلة الإنتاج السنوي القياسية (IEC 61724)</span>
            </div>
            <span className="text-xs text-slate-300">
              مصدر الإشعاع: <strong className="font-mono-num text-white">PVGIS 5.3 / Global Solar Atlas</strong>
            </span>
          </div>

          <div
            dir="ltr"
            className="bg-slate-950/80 border border-slate-700 rounded-xl p-4 sm:p-5 text-center space-y-2"
          >
            <div className="font-mono-num text-lg sm:text-2xl font-extrabold text-amber-400 tracking-wide">
              Energy = kWp × PSH × 365 × PR
            </div>
            <div className="font-mono-num text-xs sm:text-sm text-slate-300">
              {formatNumber(result.systemSizeKwp, 1)} kWp × {formatNumber(result.governorate.psh, 1)} h/day × 365 days × {result.performanceRatio} ={' '}
              <strong className="text-emerald-400 font-extrabold">
                {formatJod(result.annualGenerationKwh)} kWh/year
              </strong>
            </div>
            <div dir="rtl" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-3 border-t border-slate-800 text-[11px] text-slate-300 text-right">
              <div><strong className="font-mono-num text-amber-300">kWp:</strong> القدرة المركبة للألواح ({formatNumber(result.systemSizeKwp, 1)} كيلوواط ذروة).</div>
              <div><strong className="font-mono-num text-amber-300">PSH:</strong> ساعات الذروة الشمسية ({formatNumber(result.governorate.psh, 1)} ساعة/يوم).</div>
              <div><strong className="font-mono-num text-amber-300">365:</strong> عدد أيام التشغيل في السنة الواحدة.</div>
              <div><strong className="font-mono-num text-amber-300">PR:</strong> معامل الأداء الفعلي ({Math.round(result.performanceRatio * 100)}% شامل التوجيه والظلال).</div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 space-y-1">
              <div className="text-slate-400 flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                <span>PSH المستخدمة ({result.governorate.nameAr})</span>
              </div>
              <div className="font-mono-num text-lg font-extrabold text-white">
                {formatNumber(result.governorate.psh, 1)} ساعة/يوم
              </div>
              <div className="text-[11px] text-slate-400">
                إشعاع سنوي {formatJod(result.governorate.avgAnnualIrradianceKwhM2)} kWh/m²
              </div>
            </div>

            <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 space-y-1">
              <div className="text-slate-400 flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                <span>معامل الأداء (PR)</span>
              </div>
              <div className="font-mono-num text-lg font-extrabold text-emerald-400">
                {Math.round(result.performanceRatio * 100)}% ({result.performanceRatio})
              </div>
              <div className="text-[11px] text-slate-400">
                أساسي {result.thermalPrBreakdown.baseSystemPrPct}% − ظلال {result.shadingLossPct}% · فقد حرارة الصيف ({result.thermalPrBreakdown.cellSummerMaxTempC}°C): {result.thermalPrBreakdown.summerPeakThermalLossPct}%
              </div>
            </div>

            <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 space-y-1">
              <div className="text-slate-400 flex items-center gap-1.5">
                <TrendingDown className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                <span>معدل التدهور السنوي</span>
              </div>
              <div className="font-mono-num text-lg font-extrabold text-white">
                {formatNumber(result.annualDegradationRatePct, 1)}% / سنة
              </div>
              <div className="text-[11px] text-slate-400">
                كفاءة الألواح في السنة 25: {formatNumber(result.year25EfficiencyPct, 1)}%
              </div>
            </div>

            <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 space-y-1">
              <div className="text-slate-400 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                <span>سعر الكهرباء المستخدم</span>
              </div>
              <div className="font-mono-num text-lg font-extrabold text-white">
                {Math.round(result.effectiveTariffJodPerKwh * 1000)} فلس/kWh
              </div>
              <div className="text-[11px] text-slate-400">
                {sectorLabel} · تصدير {Math.round(result.exportTariffJodPerKwh * 1000)} فلس
              </div>
            </div>
          </div>

          <div className="bg-slate-800/60 border border-slate-700 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
            <span>
              <strong className="text-amber-300">{result.marketPriceIndex.labelAr}</strong> ({result.marketPriceIndex.indexCode}): تسعير الألواح {result.marketPriceIndex.pvBenchmarkJodPerWp} د.أ/Wp · العاكس {result.marketPriceIndex.inverterBenchmarkJodPerKw} د.أ/kW
            </span>
            <span className="text-slate-400">الأسعار المعروضة تقديرات هندسية أولية</span>
          </div>
        </div>

        {/* 2. Comparison Table: بدون شمسي vs مع شمسي */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-xs font-bold text-amber-700">الأثر المالي المباشر</span>
              <h2 className="font-display text-xl font-extrabold text-slate-900">
                مقارنة التكلفة: بدون نظام شمسي مقابل مع نظام شمسي
              </h2>
            </div>
            <span className="font-mono-num text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5">
              توفير سنوي متوقع: {formatJod(year1NetSavings)} د.أ
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-slate-600 bg-slate-50">
                  <th className="py-3 px-4 font-bold">البند المالي</th>
                  <th className="py-3 px-4 font-bold text-rose-700">بدون شمسي</th>
                  <th className="py-3 px-4 font-bold text-emerald-800">مع شمسي (بعد التركيب)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-3.5 px-4 font-semibold text-slate-700">الفاتورة الشهرية</td>
                  <td className="py-3.5 px-4 font-mono-num font-bold text-rose-700">
                    {formatNumber(result.monthlyBillJod, 1)} د.أ/شهر
                  </td>
                  <td className="py-3.5 px-4 font-mono-num font-extrabold text-emerald-700">
                    {formatNumber(result.postSolarMonthlyBillJod, 1)} د.أ/شهر
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-semibold text-slate-700">فاتورة سنوية</td>
                  <td className="py-3.5 px-4 font-mono-num font-bold text-rose-700">
                    {formatJod(year1TotalWithoutSolar)} د.أ/سنة
                  </td>
                  <td className="py-3.5 px-4 font-mono-num font-extrabold text-emerald-700">
                    {formatJod(annualBillWithSolar)} د.أ/سنة{' '}
                    <span className="text-xs font-medium text-slate-500">
                      (قيمة بعد التركيب بتوفير {formatJod(year1NetSavings)} د.أ/سنة)
                    </span>
                  </td>
                </tr>
                <tr>
                  <td className="py-3.5 px-4 font-semibold text-slate-700">
                    إجمالي المصروفات خلال 25 سنة (شاملاً التركيب والصيانة)
                  </td>
                  <td className="py-3.5 px-4 font-mono-num font-bold text-rose-700">
                    {formatJod(twentyFiveYearWithoutSolar)} د.أ
                  </td>
                  <td className="py-3.5 px-4 font-mono-num font-extrabold text-emerald-700">
                    {formatJod(twentyFiveYearWithSolar)} د.أ
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* 3. Step-by-Step Mathematical Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Step 1: Sizing */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
              <span className="font-mono-num">01.</span>
              <span>حساب حجم المنظومة المطلوب (kWp)</span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              يُحوَّل الاستهلاك الشهري ({formatJod(result.monthlyKwh)} kWh) إلى احتياج يومي، ثم يُقسم
              على ساعات الذروة الشمسية للمحافظة مضروبةً في معامل الأداء الفعلي:
            </p>
            <div
              dir="ltr"
              className="bg-slate-50 border border-slate-200 rounded-xl p-3 font-mono-num text-xs text-slate-900 text-center"
            >
              kWp = ((Monthly_kWh × Coverage%) ÷ 30) ÷ (PSH × PR)
            </div>
            <p className="text-xs text-slate-500">
              النتيجة المقترحة لمنظومتك: <strong className="font-mono-num text-slate-900">{formatNumber(result.systemSizeKwp, 1)} kWp</strong> ({result.panelCount} لوح × {result.panelWattage}W).
            </p>
          </div>

          {/* Step 2: Net Billing */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
              <span className="font-mono-num">02.</span>
              <span>آلية صافي الفوترة (EMRC Net Billing)</span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              الكهرباء المستهلكة مباشرة أثناء النهار ({result.selfConsumptionRatioPct}%) توفّر
              كامل سعر الشريحة العليا، بينما الفائض المُصدّر للشبكة يُحتسب رصيداً بسعر التصدير المعتمد:
            </p>
            <div
              dir="ltr"
              className="bg-slate-50 border border-slate-200 rounded-xl p-3 font-mono-num text-xs text-slate-900 text-center"
            >
              New_Bill = Max(FixedFee, GridImport_Bill − (Exported_kWh × ExportRate))
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              سعر التصدير المستخدم: <strong className="font-mono-num text-slate-900">{Math.round(result.exportTariffJodPerKwh * 1000)} فلس/kWh</strong> · رسوم العداد الثابتة مشمولة. سعر تصدير الفائض هو تقدير بناءً على متوسط تعرفة صافي الفوترة المعتمد من هيئة تنظيم قطاع الطاقة والمعادن (EMRC) وقد يخضع للتحديث حسب أحدث التعليمات أو نوع عقد الربط.
            </p>
          </div>

          {/* Step 3: Tariff Brackets */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
              <Percent className="w-3.5 h-3.5" aria-hidden="true" />
              <span>03. شرائح سعر الكهرباء المطبّقة ({sectorLabel})</span>
            </div>
            <div className="space-y-2 text-xs">
              {tariffBreakdown.brackets.map((b) => (
                <div
                  key={b.labelAr}
                  className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                >
                  <div>
                    <div className="font-bold text-slate-800">{b.labelAr}</div>
                    <div className="text-[11px] text-slate-500 font-mono-num">{b.rangeAr}</div>
                  </div>
                  <div className="text-left font-mono-num">
                    <div className="font-extrabold text-slate-900">
                      {Math.round(b.rateJodPerKwh * 1000)} فلس/kWh
                    </div>
                    <div className="text-[11px] text-slate-500">استهلاك: {b.kwhUsed} kWh</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Step 4: 25-Year Financial Modeling */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
              <Database className="w-3.5 h-3.5" aria-hidden="true" />
              <span>04. افتراضات الـ 25 عاماً والتدفق النقدي</span>
            </div>
            <ul className="space-y-2 text-xs sm:text-sm text-slate-600">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-slate-900">معدل التدهور السنوي (Degradation):</strong> 0.5% سنوياً على إنتاجية الألواح.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-slate-900">الصيانة والغسيل (O&amp;M):</strong> 12 دينار/kWp سنوياً تُخصم من صافي التوفير.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-slate-900">استبدال العاكس:</strong> في السنة 12 بتكلفة 115 دينار/kW (ضمن هامش أمان 110–120 د.أ/kW)، ومعدل خصم مالي (NPV) بنسبة 6%.
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* 4. Verifiable Supervising Engineer & Engineering Disclaimer */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>الإشراف الهندسي وإخلاء المسؤولية</span>
            </div>
            <h3 className="font-display text-lg font-extrabold text-slate-900">
              م. مؤمنة أحمد العليمات — بكالوريوس هندسة صناعية · ماجستير هندسة طاقة متجددة
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-3xl">
              تنويه: التقديرات والحسابات المقدمة عبر هذه المنصة هي دراسات جدوى أولية تعتمد على بيانات
              الإشعاع الشمسي (PVGIS) والمعايير الهندسية القياسية. وهي لا تغني عن الزيارة الميدانية
              والدراسة التفصيلية من قبل مهندس مختص قبل عملية التنفيذ.
            </p>
            <div className="text-xs text-slate-700 pt-1">
              البريد الإلكتروني:{' '}
              <a
                href="mailto:moamenah1995@gmail.com"
                dir="ltr"
                className="font-mono-num font-bold text-amber-800 underline underline-offset-2 hover:text-slate-900"
              >
                moamenah1995@gmail.com
              </a>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col gap-2 shrink-0">
            <a
              href="tel:+962770795947"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-extrabold text-white bg-slate-900 hover:bg-slate-800 rounded-xl transition-colors whitespace-nowrap"
            >
              <Phone className="w-4 h-4 text-amber-400" aria-hidden="true" />
              <span dir="ltr" className="font-mono-num">
                +962 77 079 5947
              </span>
            </a>
            <a
              href="https://wa.me/962770795947"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors whitespace-nowrap"
            >
              <span>تواصل عبر واتساب</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MethodologyPage;
