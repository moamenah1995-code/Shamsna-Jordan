import React from 'react';
import { Calculator, Coins, Layers, Sun, TrendingUp } from 'lucide-react';
import { formatJod, formatNumber } from '../utils/calculatorEngine';
import { AccordionCard } from './AccordionCard';

export interface EngineeringEquationsProps {
  monthlyKwh: number;
  coverageTargetPct?: number;
  systemSizeKwp: number;
  panelCount: number;
  panelWattage: number;
  psh: number;
  performanceRatio: number;
  totalCostJod: number;
  annualGenerationKwh: number;
  annualSavingsJod: number;
  annualOmCostJod: number;
  paybackYears: number | null;
  roi25YearsPercentage?: number;
  effectiveTariffJodPerKwh: number;
  pvBenchmarkJodPerWp: number;
  inverterBenchmarkJodPerKw: number;
  inverterCapacityKw: number;
  batteryCostJod?: number;
  gridFeesJod?: number;
  isOffGrid?: boolean;
  isElevatedMounting?: boolean;
  compact?: boolean;
  specificYieldPoaKwhPerKwp?: number;
  pureSystemPr?: number;
}

export const EngineeringEquationsBreakdown: React.FC<EngineeringEquationsProps> = ({
  monthlyKwh,
  coverageTargetPct = 100,
  systemSizeKwp,
  panelCount,
  panelWattage,
  psh,
  performanceRatio,
  totalCostJod,
  annualGenerationKwh,
  annualSavingsJod,
  annualOmCostJod,
  paybackYears,
  roi25YearsPercentage,
  effectiveTariffJodPerKwh,
  pvBenchmarkJodPerWp,
  inverterBenchmarkJodPerKw,
  inverterCapacityKw,
  batteryCostJod = 0,
  gridFeesJod = 0,
  isOffGrid = false,
  isElevatedMounting = false,
  compact = false,
  specificYieldPoaKwhPerKwp,
  pureSystemPr,
}) => {
  // Equation A variables
  const eDailyTotal = Number((monthlyKwh / 30).toFixed(1));
  const eDailyTarget = Number((((monthlyKwh * coverageTargetPct) / 100) / 30).toFixed(1));
  const nominalSf = isOffGrid ? 1.15 : 1.1;
  const standardDesignKwp = Number(
    ((eDailyTarget * nominalSf) / Math.max(0.1, psh * performanceRatio)).toFixed(2)
  );

  // Equation B variables
  const exactPanelCount = Number(((systemSizeKwp * 1000) / Math.max(100, panelWattage)).toFixed(2));

  // Equation C component breakdown (summed accurately to totalCostJod)
  const extrasJod = Math.max(0, Math.round(batteryCostJod + gridFeesJod));
  const coreTurnkeyCost = Math.max(0, totalCostJod - extrasJod);
  const costPerPanelJod = Math.round(panelWattage * pvBenchmarkJodPerWp);
  const panelsTotalJod = Math.min(coreTurnkeyCost, panelCount * costPerPanelJod);
  const remainingAfterPanels = Math.max(0, coreTurnkeyCost - panelsTotalJod);

  const inverterCostJod = Math.min(
    remainingAfterPanels,
    Math.round(inverterCapacityKw * inverterBenchmarkJodPerKw)
  );
  const remainingAfterInverter = Math.max(0, remainingAfterPanels - inverterCostJod);

  const structureCostJod = Math.min(
    remainingAfterInverter,
    Math.round(systemSizeKwp * (isElevatedMounting ? 135 : 65))
  );
  const remainingAfterStructure = Math.max(0, remainingAfterInverter - structureCostJod);

  const cablingAccessoriesJod = Math.min(
    remainingAfterStructure,
    Math.round(Math.max(140, systemSizeKwp * 35))
  );
  const installationCostJod = Math.max(0, remainingAfterStructure - cablingAccessoriesJod);

  // Equation D variables
  const impliedBlendedTariffJod =
    annualGenerationKwh > 0 ? annualSavingsJod / annualGenerationKwh : effectiveTariffJodPerKwh;
  const annualNetRoiPct =
    totalCostJod > 0
      ? Number((((annualSavingsJod - annualOmCostJod) / totalCostJod) * 100).toFixed(1))
      : 0;
  const year1SimplePayback: number | null =
    annualSavingsJod > annualOmCostJod
      ? Number((totalCostJod / Math.max(1, annualSavingsJod - annualOmCostJod)).toFixed(1))
      : null;
  const calculatedPayback: number | null = paybackYears ?? year1SimplePayback;
  const paybackLabelAr =
    calculatedPayback !== null ? `${formatNumber(calculatedPayback, 1)} سنة` : 'تتجاوز 25 سنة';
  const effectivePoaAnnual = specificYieldPoaKwhPerKwp ?? Math.round(psh * 365 * 1.11);
  const activePurePr = pureSystemPr ?? performanceRatio;
  const dailySolarGenerationKwh = Number(
    ((systemSizeKwp * effectivePoaAnnual * activePurePr) / 365).toFixed(1)
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Calculator className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
          <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
            1. المعادلات الرياضية المستخدمة والنموذج الفيزيائي (أ – د)
          </h3>
        </div>
        <span className="text-[11px] font-mono-num text-slate-500">
          تطبيق مباشر على أرقام منظومتك · اضغط على أي معادلة للتفصيل
        </span>
      </div>

      {/* النموذج الفيزيائي الأساسي للإنتاج اليومي والسنوي */}
      <div className="bg-slate-900 text-white border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-extrabold text-amber-300">
            النموذج الفيزيائي للإنتاج (PVGIS POA &amp; 7-Loss Dynamic PR)
          </span>
          <span className="font-mono-num text-slate-300 tabular-nums">
            <span dir="ltr">H_POA = {formatJod(effectivePoaAnnual)} kWh/m²/yr</span> ·{' '}
            <span dir="ltr">Pure PR = {activePurePr}</span>
          </span>
        </div>

        <div dir="ltr" className="grid grid-cols-1 md:grid-cols-2 gap-3 text-left">
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl px-3.5 py-2.5 space-y-1">
            <div className="font-mono-num text-xs sm:text-sm font-extrabold text-amber-300">
              E_annual = P_peak × H_POA × Pure_PR
            </div>
            <div className="font-mono-num text-[11px] text-slate-300 tabular-nums">
              {formatNumber(systemSizeKwp, 1)} kWp × {formatJod(effectivePoaAnnual)} × {activePurePr} ≈{' '}
              <strong className="text-emerald-400">{formatJod(annualGenerationKwh)} kWh/year</strong>
            </div>
          </div>
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl px-3.5 py-2.5 space-y-1">
            <div className="font-mono-num text-xs sm:text-sm font-extrabold text-amber-300">
              PR = 1 − Σ(7 Losses) · E_daily = E_annual / 365
            </div>
            <div className="font-mono-num text-[11px] text-slate-300 tabular-nums">
              {formatJod(annualGenerationKwh)} ÷ 365 ≈{' '}
              <strong className="text-emerald-400">{dailySolarGenerationKwh} kWh/day</strong> (PSH {formatNumber(psh, 2)})
            </div>
          </div>
        </div>
      </div>

      {/* Collapsible Equations A - D */}
      <div className="space-y-3">
        <AccordionCard
          defaultOpen={!compact}
          icon={<Sun className="w-4 h-4 text-amber-600" aria-hidden="true" />}
          title="أ) معادلة حساب حجم النظام (System Sizing)"
          subtitle={
            <span dir="ltr" className="font-mono-num">
              P_system = (E_daily × SF) / (PSH × PR)
            </span>
          }
          meta={`${formatNumber(systemSizeKwp, 1)} kWp`}
          contentClassName="p-4 sm:p-5 space-y-3"
        >
          <div
            dir="ltr"
            className="bg-slate-900 text-amber-300 font-mono-num text-xs sm:text-sm font-extrabold rounded-xl p-3 text-center"
          >
            P_system = (E_daily × SF) / (PSH × PR)
          </div>

          <ul className="text-xs text-slate-700 space-y-1.5 leading-relaxed">
            <li>
              <strong dir="ltr" className="font-mono-num text-slate-900">P_system:</strong> قدرة النظام بالكيلوواط (
              <strong className="font-mono-num text-emerald-700">{formatNumber(systemSizeKwp, 1)} kWp</strong>).
            </li>
            <li>
              <strong dir="ltr" className="font-mono-num text-slate-900">E_daily:</strong> الاستهلاك اليومي ={' '}
              {formatJod(monthlyKwh)} ÷ 30 = <strong className="font-mono-num">{eDailyTotal} kWh</strong> (المستهدف{' '}
              {coverageTargetPct}%: {eDailyTarget} kWh).
            </li>
            <li>
              <strong dir="ltr" className="font-mono-num text-slate-900">SF:</strong> عامل الأمان (Safety Factor) عادة{' '}
              <strong className="font-mono-num">1.1 – 1.2</strong> لتعويض التدهور وتقلبات الطقس.
            </li>
            <li>
              <strong dir="ltr" className="font-mono-num text-slate-900">PSH:</strong> ساعات الذروة الشمسية ={' '}
              <strong className="font-mono-num">{formatNumber(psh, 1)} ساعة/يوم</strong> ·{' '}
              <strong dir="ltr" className="font-mono-num text-slate-900">PR:</strong> نسبة الأداء ={' '}
              <strong className="font-mono-num">{performanceRatio}</strong>.
            </li>
          </ul>

          <div
            dir="ltr"
            className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-mono-num text-[11px] text-slate-800 text-center"
          >
            ({eDailyTarget} × {nominalSf}) / ({formatNumber(psh, 1)} × {performanceRatio}) = {standardDesignKwp} kWp →
            المعتمد {formatNumber(systemSizeKwp, 1)} kWp
          </div>
        </AccordionCard>

        <AccordionCard
          defaultOpen={false}
          icon={<Layers className="w-4 h-4 text-amber-600" aria-hidden="true" />}
          title="ب) معادلة عدد الألواح (Panel Count)"
          subtitle={
            <span dir="ltr" className="font-mono-num">
              N_panels = (P_system × 1000) / P_panel
            </span>
          }
          meta={`${panelCount} لوح (${panelWattage}W)`}
          contentClassName="p-4 sm:p-5 space-y-3"
        >
          <div
            dir="ltr"
            className="bg-slate-900 text-amber-300 font-mono-num text-xs sm:text-sm font-extrabold rounded-xl p-3 text-center"
          >
            N_panels = (P_system × 1000) / P_panel
          </div>

          <ul className="text-xs text-slate-700 space-y-1.5 leading-relaxed">
            <li>
              <strong dir="ltr" className="font-mono-num text-slate-900">N_panels:</strong> عدد الألواح المطلوبة (
              <strong className="font-mono-num text-emerald-700">{panelCount} لوح</strong>، يُقرّب لأقرب عدد صحيح للأعلى).
            </li>
            <li>
              <strong dir="ltr" className="font-mono-num text-slate-900">P_system × 1000:</strong> تحويل القدرة إلى واط (
              <strong className="font-mono-num">{formatJod(systemSizeKwp * 1000)} W</strong>) مقسوماً على قدرة اللوح (
              <strong className="font-mono-num">{panelWattage}W</strong>).
            </li>
          </ul>

          <div
            dir="ltr"
            className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 font-mono-num text-[11px] text-slate-800 text-center"
          >
            ({formatNumber(systemSizeKwp, 1)} × 1000) / {panelWattage} = {exactPanelCount} ≈ {panelCount} panels
          </div>
        </AccordionCard>

        <AccordionCard
          defaultOpen={false}
          icon={<Coins className="w-4 h-4 text-amber-600" aria-hidden="true" />}
          title="ج) معادلة التكلفة التقديرية وتفصيل البنود"
          subtitle="الألواح + العاكس + الهياكل + الكوابل والحماية + التركيب"
          meta={`${formatJod(totalCostJod)} د.أ`}
          contentClassName="p-4 sm:p-5 space-y-3"
        >
          <div
            dir="ltr"
            className="bg-slate-900 text-amber-300 font-mono-num text-[11px] sm:text-xs font-bold rounded-xl p-3 text-left leading-relaxed overflow-x-auto"
          >
            <div>
              Total_Cost = (N_panels × Cost_per_panel) + (Inverter_Cost) + (Structure_Cost) + (Installation_Cost) +
              (Cabling_Accessories){extrasJod > 0 ? ' + (Batteries_&_Grid_Fees)' : ''}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-slate-700">
            <div className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 flex justify-between">
              <span>الألواح ({panelCount} × {costPerPanelJod}):</span>
              <strong className="font-mono-num text-slate-900">{formatJod(panelsTotalJod)} د.أ</strong>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 flex justify-between">
              <span>العاكس (Inverter {inverterCapacityKw}kW):</span>
              <strong className="font-mono-num text-slate-900">{formatJod(inverterCostJod)} د.أ</strong>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 flex justify-between">
              <span>الهيكل المعدني (Structure):</span>
              <strong className="font-mono-num text-slate-900">{formatJod(structureCostJod)} د.أ</strong>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 flex justify-between">
              <span>أجور التركيب (Installation):</span>
              <strong className="font-mono-num text-slate-900">{formatJod(installationCostJod)} د.أ</strong>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 flex justify-between sm:col-span-2">
              <span>الكوابل والإكسسوارات والحماية (Cabling &amp; Accessories):</span>
              <strong className="font-mono-num text-slate-900">{formatJod(cablingAccessoriesJod)} د.أ</strong>
            </div>
            {extrasJod > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5 flex justify-between sm:col-span-2">
                <span>البطاريات ورسوم شركة التوزيع:</span>
                <strong className="font-mono-num text-amber-900">{formatJod(extrasJod)} د.أ</strong>
              </div>
            )}
          </div>
        </AccordionCard>

        <AccordionCard
          defaultOpen={false}
          icon={<TrendingUp className="w-4 h-4 text-emerald-700" aria-hidden="true" />}
          title="د) معادلة العائد وفترة الاسترداد (ROI & Payback)"
          subtitle={
            <span dir="ltr" className="font-mono-num">
              Payback = Total_Cost / Annual_Savings · ROI = (Savings − O&amp;M) / Cost
            </span>
          }
          meta={`${paybackLabelAr} · ROI ${annualNetRoiPct}%/سنة`}
          contentClassName="p-4 sm:p-5 space-y-3"
        >
          <div
            dir="ltr"
            className="bg-slate-900 text-emerald-300 font-mono-num text-[11px] sm:text-xs font-bold rounded-xl p-3 text-left leading-relaxed space-y-1 overflow-x-auto"
          >
            <div>Annual_Savings = Annual_Generation × Tariff_rate</div>
            <div>Payback_Period = Total_Cost / (Annual_Savings - O&amp;M_Costs)</div>
            <div>ROI = (Annual_Savings - O&amp;M_Costs) / Total_Cost × 100%</div>
          </div>

          <ul className="text-xs text-slate-700 space-y-1.5 leading-relaxed">
            <li>
              <strong dir="ltr" className="font-mono-num text-slate-900">Annual_Savings:</strong>{' '}
              <span dir="ltr" className="font-mono-num">
                {formatJod(annualGenerationKwh)} kWh × {impliedBlendedTariffJod.toFixed(3)} JOD/kWh
              </span>{' '}
              = <strong className="font-mono-num text-emerald-700">{formatJod(annualSavingsJod)} د.أ/سنة</strong>
            </li>
            <li>
              <strong dir="ltr" className="font-mono-num text-slate-900">Payback_Period:</strong>{' '}
              <span dir="ltr" className="font-mono-num">
                {formatJod(totalCostJod)} ÷ {formatJod(Math.max(0, annualSavingsJod - annualOmCostJod))}
              </span>{' '}
              = <strong className="font-mono-num text-amber-800">{paybackLabelAr}</strong>
            </li>
            <li>
              <strong dir="ltr" className="font-mono-num text-slate-900">ROI (سنوي):</strong>{' '}
              <span dir="ltr" className="font-mono-num">
                ({formatJod(annualSavingsJod)} − {formatJod(annualOmCostJod)}) ÷ {formatJod(totalCostJod)} × 100%
              </span>{' '}
              = <strong className="font-mono-num text-emerald-700">{annualNetRoiPct}% سنوياً</strong>
              {typeof roi25YearsPercentage === 'number' && (
                <span className="text-[11px] text-slate-500">
                  {' '}
                  (العائد التراكمي لـ 25 عاماً: {formatJod(roi25YearsPercentage)}%)
                </span>
              )}
            </li>
          </ul>
        </AccordionCard>
      </div>
    </div>
  );
};

export default EngineeringEquationsBreakdown;
