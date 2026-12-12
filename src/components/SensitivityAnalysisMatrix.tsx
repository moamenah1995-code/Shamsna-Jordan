import React, { useMemo, useState } from 'react';
import {
  Activity,
  Calculator,
  CheckCircle2,
  Coins,
  SlidersHorizontal,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { formatJod, formatNumber } from '../utils/calculatorEngine';
import { AccordionCard } from './AccordionCard';

interface SensitivityAnalysisMatrixProps {
  systemSizeKwp: number;
  totalCostJod: number;
  annualGenerationKwh: number;
  annualSavingsJod: number;
  annualOmCostJod: number;
  paybackYears: number | null;
  dustLossPct: number;
  performanceRatio: number;
  compact?: boolean;
}

interface SensitivityRow {
  id: string;
  variableAr: string;
  changeLabelAr: string;
  referenceDeltaAr: string;
  impactProductionAr: string;
  newAnnualSavingsJod: number;
  newPaybackYears: number;
  paybackDeltaAr: string;
  isPositive: boolean;
}

/**
 * Computes real 25-year IRR (bisection) & NPV at 8% discount rate with 3% annual tariff escalation,
 * 2.5% annual O&M inflation, and 0.5% annual PV degradation.
 */
function computeIrrAndNpv25(
  totalCostJod: number,
  year1GrossSavingsJod: number,
  annualOmCostJod: number,
  escalationRate = 0.03,
  discountRate = 0.08,
  degradationRate = 0.005,
  inflationRate = 0.025
) {
  const capex = Math.max(1, totalCostJod);
  const cashFlows: number[] = [-capex];
  let npv8 = -capex;

  for (let yr = 1; yr <= 25; yr++) {
    const genFactor = Math.pow(1 - degradationRate, yr - 1);
    const tariffFactor = Math.pow(1 + escalationRate, yr - 1);
    const infFactor = Math.pow(1 + inflationRate, yr - 1);
    const netCf = Math.round(
      year1GrossSavingsJod * genFactor * tariffFactor - annualOmCostJod * infFactor
    );
    cashFlows.push(netCf);
    npv8 += netCf / Math.pow(1 + discountRate, yr);
  }

  const evalNpv = (r: number) =>
    cashFlows.reduce((acc, cf, idx) => acc + cf / Math.pow(1 + r, idx), 0);

  let low = -0.35;
  let high = 0.95;
  const fLow = evalNpv(low);
  const fHigh = evalNpv(high);
  let irrPct: number | null = null;
  if (Number.isFinite(fLow) && Number.isFinite(fHigh)) {
    if (fLow > 0 && fHigh > 0) {
      irrPct = 95.0;
    } else if (fLow >= 0 && fHigh <= 0) {
      for (let i = 0; i < 48; i++) {
        const mid = (low + high) / 2;
        if (evalNpv(mid) > 0) {
          low = mid;
        } else {
          high = mid;
        }
      }
      irrPct = Number((((low + high) / 2) * 100).toFixed(1));
    }
  }

  return {
    irrPct,
    npv8Jod: Math.round(npv8),
    yr1Savings: Math.round(year1GrossSavingsJod),
    yr2Savings: Math.round(year1GrossSavingsJod * (1 + escalationRate)),
    yr3Savings: Math.round(year1GrossSavingsJod * Math.pow(1 + escalationRate, 2)),
  };
}

export const SensitivityAnalysisMatrix: React.FC<SensitivityAnalysisMatrixProps> = ({
  totalCostJod,
  annualGenerationKwh,
  annualSavingsJod,
  annualOmCostJod,
  paybackYears,
  dustLossPct,
  compact = false,
}) => {
  const [irradianceShiftPct, setIrradianceShiftPct] = useState<number>(0);
  const [tariffEscalationPct, setTariffEscalationPct] = useState<number>(3);
  const [extraDustLossPct, setExtraDustLossPct] = useState<number>(0);

  const safeSavings = Math.max(1, annualSavingsJod);
  const basePayback =
    totalCostJod > 0 ? Number((totalCostJod / safeSavings).toFixed(1)) : (paybackYears ?? 25);

  const irrNpvStats = useMemo(
    () => computeIrrAndNpv25(totalCostJod, safeSavings, annualOmCostJod, 0.03, 0.08, 0.005),
    [annualOmCostJod, safeSavings, totalCostJod]
  );

  const scenarios: SensitivityRow[] = useMemo(() => {
    // 1. Solar Irradiance -10%
    const irrGenDropSavings = Math.round(safeSavings * 0.9);
    const irrPayback = Number((totalCostJod / Math.max(1, irrGenDropSavings)).toFixed(1));
    const irrDelta = Number((irrPayback - basePayback).toFixed(1));

    // 2. Electricity Tariff +5%/year
    const midYr = Math.max(1.5, basePayback / 2);
    const tariffBoostFactor = Math.pow(1.05, midYr) / Math.pow(1.02, midYr);
    const tariffSavings = Math.round(safeSavings * tariffBoostFactor);
    const tariffPayback = Number((totalCostJod / Math.max(1, tariffSavings)).toFixed(1));
    const tariffDelta = Number((tariffPayback - basePayback).toFixed(1));

    // 3. System Cost +10%
    const highCapexPayback = Number(((totalCostJod * 1.1) / safeSavings).toFixed(1));
    const capexDelta = Number((highCapexPayback - basePayback).toFixed(1));

    // 4. Performance Ratio -5% (or +5% dust/soiling)
    const prRetention = 0.95;
    const prDropSavings = Math.round(safeSavings * prRetention);
    const prPayback = Number((totalCostJod / Math.max(1, prDropSavings)).toFixed(1));
    const prDelta = Number((prPayback - basePayback).toFixed(1));

    // 5. Extra dust loss (+5% soiling)
    const dustRetention = (100 - (dustLossPct + 5)) / Math.max(1, 100 - dustLossPct);
    const dustSavings = Math.round(safeSavings * dustRetention);
    const dustPayback = Number((totalCostJod / Math.max(1, dustSavings)).toFixed(1));
    const dustDelta = Number((dustPayback - basePayback).toFixed(1));

    return [
      {
        id: 'irr_drop_10',
        variableAr: 'الإشعاع الشمسي',
        changeLabelAr: '-10%',
        referenceDeltaAr: '+0.5 سنة',
        impactProductionAr: `-10% إنتاج (${formatJod(annualGenerationKwh * 0.9)} kWh)`,
        newAnnualSavingsJod: irrGenDropSavings,
        newPaybackYears: irrPayback,
        paybackDeltaAr: `+${irrDelta} سنة`,
        isPositive: false,
      },
      {
        id: 'tariff_up_5',
        variableAr: 'التعرفة الكهربائية',
        changeLabelAr: '+5% سنوياً',
        referenceDeltaAr: '-0.8 سنة',
        impactProductionAr: 'ثابت · ارتفاع قيمة التوفير',
        newAnnualSavingsJod: tariffSavings,
        newPaybackYears: tariffPayback,
        paybackDeltaAr: `${tariffDelta} سنة`,
        isPositive: true,
      },
      {
        id: 'capex_up_10',
        variableAr: 'تكلفة النظام',
        changeLabelAr: '+10%',
        referenceDeltaAr: '+0.5 سنة',
        impactProductionAr: `تكلفة ${formatJod(totalCostJod * 1.1)} د.أ`,
        newAnnualSavingsJod: safeSavings,
        newPaybackYears: highCapexPayback,
        paybackDeltaAr: `+${capexDelta} سنة`,
        isPositive: false,
      },
      {
        id: 'pr_drop_5',
        variableAr: 'معامل الأداء (Performance Ratio)',
        changeLabelAr: '-5%',
        referenceDeltaAr: '+0.3 سنة',
        impactProductionAr: `-5% إنتاج (${formatJod(annualGenerationKwh * 0.95)} kWh)`,
        newAnnualSavingsJod: prDropSavings,
        newPaybackYears: prPayback,
        paybackDeltaAr: `+${prDelta} سنة`,
        isPositive: false,
      },
      {
        id: 'dust_loss_extra',
        variableAr: 'تراكم الغبار وقلة التنظيف',
        changeLabelAr: '+5% فقد غبار',
        referenceDeltaAr: '+0.3 سنة',
        impactProductionAr: `-${formatNumber((1 - dustRetention) * 100, 1)}% كفاءة`,
        newAnnualSavingsJod: dustSavings,
        newPaybackYears: dustPayback,
        paybackDeltaAr: `+${dustDelta} سنة`,
        isPositive: false,
      },
    ];
  }, [annualGenerationKwh, basePayback, dustLossPct, safeSavings, totalCostJod]);

  // Custom interactive simulation calculation
  const interactiveResult = useMemo(() => {
    const irrFactor = 1 + irradianceShiftPct / 100;
    const dustFactor = Math.max(0.75, 1 - extraDustLossPct / 100);
    const tariffFactor =
      Math.pow(1 + tariffEscalationPct / 100, Math.max(1.5, basePayback / 2)) /
      Math.pow(1.03, Math.max(1.5, basePayback / 2));

    const genKwh = Math.round(annualGenerationKwh * irrFactor * dustFactor);
    const savingsJod = Math.round(safeSavings * irrFactor * dustFactor * tariffFactor);
    const paybackYrs = Number((totalCostJod / Math.max(1, savingsJod)).toFixed(1));
    const annualRoiPct = Number(
      (((savingsJod - annualOmCostJod) / Math.max(1, totalCostJod)) * 100).toFixed(1)
    );
    const liveIrrNpv = computeIrrAndNpv25(
      totalCostJod,
      Math.round(safeSavings * irrFactor * dustFactor),
      annualOmCostJod,
      tariffEscalationPct / 100,
      0.08,
      0.005
    );
    return {
      genKwh,
      savingsJod,
      paybackYrs,
      annualRoiPct,
      irrPct: liveIrrNpv.irrPct,
      npv8Jod: liveIrrNpv.npv8Jod,
    };
  }, [
    annualGenerationKwh,
    annualOmCostJod,
    basePayback,
    extraDustLossPct,
    irradianceShiftPct,
    safeSavings,
    tariffEscalationPct,
    totalCostJod,
  ]);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-6" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
            <Activity className="w-4 h-4" aria-hidden="true" />
            <span>تحليل الجدوى الاقتصادية المتقدم (IRR · NPV · Sensitivity Analysis)</span>
          </div>
          <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900 mt-1">
            التوفير الشرائحي، فترة الاسترداد، معدل العائد الداخلي، وصافي القيمة الحالية
          </h3>
        </div>
        <span className="font-mono-num text-xs font-bold text-slate-700">
          الأساس الحالي: {formatNumber(basePayback, 1)} سنة
        </span>
      </div>

      {/* 1 & 2: Tiered Annual Savings Formula + Payback Period (Collapsed Reference Card) */}
      {!compact && (
        <AccordionCard
          defaultOpen={false}
          icon={<Coins className="w-4 h-4 text-amber-600" aria-hidden="true" />}
          title="شرح حساب التوفير السنوي بالشرائح وفترة الاسترداد (مثال مرجعي 800 kWh / 5 kW)"
          subtitle="معادلات حساب الشرائح التصاعدية ومقارنة المثال المرجعي بمنظومتك الحالية"
          meta="690 د.أ/سنة · 5.1 سنة"
          contentClassName="p-4 sm:p-5"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* 1. حساب التوفير السنوي */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5 text-xs">
              <div className="flex items-center gap-1.5 font-extrabold text-slate-900">
                <Coins className="w-4 h-4 text-amber-600" aria-hidden="true" />
                <span>1. حساب التوفير السنوي (بناءً على شرائح تعرفة EMRC)</span>
              </div>
              <div
                dir="ltr"
                className="bg-white border border-slate-200 rounded-lg px-3 py-2 font-mono-num font-bold text-slate-900 text-center"
              >
                التوفير الشهري = Σ(استهلاك كل شريحة × سعر الشريحة)
              </div>
              <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-1 text-slate-700">
                <div className="font-bold text-slate-900">مثال عملي (استهلاك شهري 800 kWh):</div>
                <div className="flex justify-between">
                  <span>الشريحة الأولى (0–300): 300 × 0.050</span>
                  <strong className="font-mono-num text-slate-900">15.0 د.أ</strong>
                </div>
                <div className="flex justify-between">
                  <span>الشريحة الثانية (301–600): 300 × 0.075</span>
                  <strong className="font-mono-num text-slate-900">22.5 د.أ</strong>
                </div>
                <div className="flex justify-between border-b border-slate-100 pb-1">
                  <span>الشريحة الثالثة (&gt;600): 200 × 0.100</span>
                  <strong className="font-mono-num text-slate-900">20.0 د.أ</strong>
                </div>
                <div className="flex justify-between pt-0.5 font-extrabold text-emerald-800">
                  <span>إجمالي الفاتورة الشهرية: 57.5 د.أ · التوفير السنوي (×12):</span>
                  <span className="font-mono-num">690 د.أ/سنة</span>
                </div>
              </div>
            </div>

            {/* 2. حساب فترة الاسترداد */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5 text-xs">
              <div className="flex items-center gap-1.5 font-extrabold text-slate-900">
                <Calculator className="w-4 h-4 text-amber-600" aria-hidden="true" />
                <span>2. حساب فترة الاسترداد (Payback Period)</span>
              </div>
              <div
                dir="ltr"
                className="bg-white border border-slate-200 rounded-lg px-3 py-2 font-mono-num font-bold text-slate-900 text-center"
              >
                Period_Payback = التكلفة الإجمالية / التوفير السنوي
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="bg-white border border-slate-200 rounded-lg p-3 space-y-1">
                  <div className="text-[11px] font-bold text-slate-500">مثال مرجعي (نظام 5 kW)</div>
                  <div className="text-slate-700">التكلفة: ~3,500–4,000 د.أ</div>
                  <div className="text-slate-700">التوفير السنوي: 690 د.أ</div>
                  <div className="font-mono-num font-extrabold text-amber-800 pt-1">
                    3500 / 690 = 5.1 سنة
                  </div>
                </div>
                <div className="bg-white border border-emerald-200 rounded-lg p-3 space-y-1">
                  <div className="text-[11px] font-bold text-emerald-700">نتيجة منظومتك الحالية</div>
                  <div className="font-mono-num text-slate-700">
                    التكلفة: {formatJod(totalCostJod)} د.أ
                  </div>
                  <div className="font-mono-num text-slate-700">
                    التوفير: {formatJod(safeSavings)} د.أ/سنة
                  </div>
                  <div className="font-mono-num font-extrabold text-emerald-800 pt-1">
                    فترة الاسترداد: {formatNumber(basePayback, 1)} سنة
                  </div>
                </div>
              </div>
            </div>
          </div>
        </AccordionCard>
      )}

      {/* 3 & 4: Real IRR (3% escalation) + NPV (8% discount, 25 yrs) */}
      <AccordionCard
        defaultOpen={false}
        icon={<TrendingUp className="w-4 h-4 text-emerald-700" aria-hidden="true" />}
        title="3 & 4. تفصيل معدل العائد الداخلي (IRR) وصافي القيمة الحالية (NPV)"
        subtitle="افتراض زيادة التعرفة +3% سنوياً، معدل خصم 8%، وتدهور أداء 0.5% خلال 25 سنة"
        meta={`IRR ${irrNpvStats.irrPct !== null ? `${irrNpvStats.irrPct}%` : 'غير محقق'} · NPV ${irrNpvStats.npv8Jod >= 0 ? '+' : ''}${formatJod(irrNpvStats.npv8Jod)} د.أ`}
        contentClassName="p-4 sm:p-5"
      >
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* 3. حساب معدل العائد الداخلي (IRR) */}
          <div className="bg-slate-900 text-white rounded-xl p-4 sm:p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-extrabold text-amber-300">
                3. معدل العائد الداخلي (IRR) — مع زيادة التعرفة 3% سنوياً
              </span>
              <span className="font-mono-num text-base font-extrabold text-emerald-400">
                {irrNpvStats.irrPct !== null ? `${irrNpvStats.irrPct}%` : 'غير محقق'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center font-mono-num">
              <div className="bg-slate-800 border border-slate-700 rounded-lg p-2">
                <div className="text-[11px] text-slate-400">السنة 1</div>
                <div className="font-bold text-white">{formatJod(irrNpvStats.yr1Savings)} د.أ</div>
                {!compact && <div className="text-[10px] text-slate-400">(مرجع: 690 د.أ)</div>}
              </div>
              <div className="bg-slate-800 border border-slate-700 rounded-lg p-2">
                <div className="text-[11px] text-slate-400">السنة 2 (+3%)</div>
                <div className="font-bold text-white">{formatJod(irrNpvStats.yr2Savings)} د.أ</div>
                {!compact && <div className="text-[10px] text-slate-400">(مرجع: 711 د.أ)</div>}
              </div>
              <div className="bg-slate-800 border border-slate-700 rounded-lg p-2">
                <div className="text-[11px] text-slate-400">السنة 3 (+3%)</div>
                <div className="font-bold text-white">{formatJod(irrNpvStats.yr3Savings)} د.أ</div>
                {!compact && <div className="text-[10px] text-slate-400">(مرجع: 732 د.أ)</div>}
              </div>
            </div>

            <p className="text-[11px] text-slate-300 leading-relaxed">
              النطاق المرجعي في الأردن للأنظمة المنزلية والتجارية:{' '}
              <strong className="font-mono-num text-amber-300">IRR المتوقع: 15%–18%+</strong>{' '}
              (يتفوق على عائد الودائع البنكية بفارق ملموس).
            </p>
          </div>

          {/* 4. صافي القيمة الحالية (NPV) */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-extrabold text-slate-900">
                4. صافي القيمة الحالية (NPV) — معدل خصم 8% وعمر 25 سنة
              </span>
              <span
                className={`font-mono-num text-base font-extrabold ${
                  irrNpvStats.npv8Jod >= 0 ? 'text-emerald-700' : 'text-rose-700'
                }`}
              >
                {irrNpvStats.npv8Jod >= 0 ? '+' : ''}
                {formatJod(irrNpvStats.npv8Jod)} د.أ
              </span>
            </div>

            <div
              dir="ltr"
              className="bg-white border border-slate-200 rounded-lg px-3 py-2 font-mono-num text-[11px] text-slate-800 text-center"
            >
              NPV = Σ [ Net_CashFlow_t / (1 + 0.08)^t ] − Total_Cost (t = 1..25)
            </div>

            <div className="flex items-start gap-2 text-slate-700 leading-relaxed">
              <CheckCircle2
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  irrNpvStats.npv8Jod >= 0 ? 'text-emerald-700' : 'text-amber-700'
                }`}
                aria-hidden="true"
              />
              <span>
                <strong>تفسير القرار الاستثماري:</strong>{' '}
                {irrNpvStats.npv8Jod >= 0
                  ? 'NPV الإيجابي يشير مباشرة إلى جدوى المشروع وخلق قيمة مالية حقيقية صافية بعد تغطية تكلفة رأس المال (8%).'
                  : 'القيمة الحالية قريبة من التعادل؛ تحقق من استهلاكك أو تكلفة التركيب لرفع صافي القيمة.'}
              </span>
            </div>
          </div>
        </div>
      </AccordionCard>

      {/* 5. جدول تحليل الحساسية (Collapsible) */}
      <AccordionCard
        defaultOpen={false}
        icon={<Activity className="w-4 h-4 text-amber-600" aria-hidden="true" />}
        title="5. مصفوفة تحليل الحساسية (أثر تغير الإشعاع والتعرفة والتكلفة على الاسترداد)"
        subtitle="مقارنة 5 سيناريوهات قياسية لتغيّر المتغيرات الهندسية والمالية"
        meta="5 سيناريوهات"
        contentClassName="p-4 sm:p-5"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm text-right border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-2.5 px-3 font-bold">المتغير</th>
                <th className="py-2.5 px-3 font-bold">التغيير</th>
                <th className="py-2.5 px-3 font-bold">الأثر القياسي (مرجع)</th>
                {!compact && <th className="py-2.5 px-3 font-bold">التوفير السنوي المعدّل</th>}
                <th className="py-2.5 px-3 font-bold">فترة الاسترداد الجديدة</th>
                <th className="py-2.5 px-3 font-bold">الأثر على منظومتك</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {scenarios.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-3 font-bold text-slate-900">{row.variableAr}</td>
                  <td dir="ltr" className="py-2.5 px-3 font-mono-num text-slate-800 text-right">
                    {row.changeLabelAr}
                  </td>
                  <td dir="ltr" className="py-2.5 px-3 font-mono-num text-slate-600 text-right">
                    {row.referenceDeltaAr}
                  </td>
                  {!compact && (
                    <td className="py-2.5 px-3 font-mono-num font-bold text-slate-900">
                      {formatJod(row.newAnnualSavingsJod)} د.أ/سنة
                    </td>
                  )}
                  <td className="py-2.5 px-3 font-mono-num font-extrabold text-slate-900">
                    {formatNumber(row.newPaybackYears, 1)} سنة
                  </td>
                  <td className="py-2.5 px-3 font-mono-num font-bold">
                    <span
                      className={`inline-flex items-center gap-1 ${
                        row.isPositive ? 'text-emerald-700' : 'text-amber-800'
                      }`}
                    >
                      {row.isPositive ? (
                        <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span dir="ltr">{row.paybackDeltaAr}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AccordionCard>

      {/* Interactive Sensitivity Stress-Test Simulator */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
            <SlidersHorizontal className="w-4 h-4 text-amber-600" aria-hidden="true" />
            <span>محاكاة حساسية فورية مخصصة (اختبر السيناريو بنفسك)</span>
          </div>
          {(irradianceShiftPct !== 0 || tariffEscalationPct !== 3 || extraDustLossPct !== 0) && (
            <button
              type="button"
              onClick={() => {
                setIrradianceShiftPct(0);
                setTariffEscalationPct(3);
                setExtraDustLossPct(0);
              }}
              className="text-[11px] font-bold text-amber-800 hover:text-slate-900 underline cursor-pointer"
            >
              إعادة ضبط الأساس
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <div className="flex justify-between font-bold text-slate-800 mb-1">
              <span>تغير الإشعاع الشمسي:</span>
              <span dir="ltr" className="font-mono-num">
                {irradianceShiftPct >= 0 ? `+${irradianceShiftPct}%` : `${irradianceShiftPct}%`}
              </span>
            </div>
            <input
              type="range"
              min={-20}
              max={15}
              step={5}
              value={irradianceShiftPct}
              onChange={(e) => setIrradianceShiftPct(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between font-bold text-slate-800 mb-1">
              <span>ارتفاع تعرفة الكهرباء سنوياً:</span>
              <span dir="ltr" className="font-mono-num">
                +{tariffEscalationPct}% / سنة
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={8}
              step={1}
              value={tariffEscalationPct}
              onChange={(e) => setTariffEscalationPct(Number(e.target.value))}
              className="w-full accent-emerald-600 cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between font-bold text-slate-800 mb-1">
              <span>فقد غبار إضافي (قلة التنظيف):</span>
              <span dir="ltr" className="font-mono-num">
                +{extraDustLossPct}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={10}
              step={1}
              value={extraDustLossPct}
              onChange={(e) => setExtraDustLossPct(Number(e.target.value))}
              className="w-full accent-amber-600 cursor-pointer"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2 border-t border-slate-200 text-xs">
          <div className="bg-white border border-slate-200 rounded-lg p-2.5">
            <span className="text-[11px] text-slate-500 block">الإنتاج السنوي المتوقع</span>
            <strong className="font-mono-num text-slate-900">
              {formatJod(interactiveResult.genKwh)} kWh
            </strong>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-2.5">
            <span className="text-[11px] text-slate-500 block">التوفير السنوي التقديري</span>
            <strong className="font-mono-num text-emerald-700">
              {formatJod(interactiveResult.savingsJod)} د.أ
            </strong>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-2.5">
            <span className="text-[11px] text-slate-500 block">فترة الاسترداد المعدّلة</span>
            <strong className="font-mono-num text-amber-800">
              {formatNumber(interactiveResult.paybackYrs, 1)} سنة
            </strong>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-2.5">
            <span className="text-[11px] text-slate-500 block">العائد الداخلي (IRR)</span>
            <strong className="font-mono-num text-emerald-800">
              {interactiveResult.irrPct !== null ? `${interactiveResult.irrPct}%` : 'غير محقق'}
            </strong>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-2.5 col-span-2 sm:col-span-1">
            <span className="text-[11px] text-slate-500 block">NPV (خصم 8%)</span>
            <strong className="font-mono-num text-slate-900">
              {formatJod(interactiveResult.npv8Jod)} د.أ
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SensitivityAnalysisMatrix;
