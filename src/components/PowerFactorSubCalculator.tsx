import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Calculator, CheckCircle2, Gauge, Zap } from 'lucide-react';

interface PowerFactorSubCalculatorProps {
  defaultLoadKw: number;
  monthlyBillJod: number;
  isIndustrialOrCommercial: boolean;
  systemSizeKwp: number;
}

const formatNum = (val: number, decimals = 0) =>
  new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(val);

export const PowerFactorSubCalculator: React.FC<PowerFactorSubCalculatorProps> = ({
  defaultLoadKw,
  monthlyBillJod,
  isIndustrialOrCommercial,
  systemSizeKwp,
}) => {
  const suggestedLoadKw = Math.max(10, Math.round(defaultLoadKw));
  const suggestedBillJod = Math.max(50, Math.round(monthlyBillJod));
  const [totalLoadKw, setTotalLoadKw] = useState<number>(suggestedLoadKw);
  const [hasUserEditedLoad, setHasUserEditedLoad] = useState(false);
  const [billInputJod, setBillInputJod] = useState<number>(suggestedBillJod);
  const [hasUserEditedBill, setHasUserEditedBill] = useState(false);
  const [currentPf, setCurrentPf] = useState<number>(0.78);
  const [targetPf, setTargetPf] = useState<number>(0.95);
  const [isExpanded, setIsExpanded] = useState<boolean>(isIndustrialOrCommercial);

  useEffect(() => {
    if (!hasUserEditedLoad) {
      setTotalLoadKw(suggestedLoadKw);
    }
  }, [suggestedLoadKw, hasUserEditedLoad]);

  useEffect(() => {
    if (!hasUserEditedBill) {
      setBillInputJod(suggestedBillJod);
    }
  }, [suggestedBillJod, hasUserEditedBill]);

  useEffect(() => {
    if (isIndustrialOrCommercial) {
      setIsExpanded(true);
    }
  }, [isIndustrialOrCommercial]);

  const calc = useMemo(() => {
    const safeLoadKw = Math.max(5, Math.min(5000, totalLoadKw || 5));
    const safeCurrentPf = Math.max(0.5, Math.min(0.95, currentPf));
    const safeTargetPf = Math.max(safeCurrentPf + 0.01, Math.min(0.99, targetPf));

    const phi1 = Math.acos(safeCurrentPf);
    const phi2 = Math.acos(safeTargetPf);
    const tanDiff = Math.max(0, Math.tan(phi1) - Math.tan(phi2));

    const rawKvar = safeLoadKw * tanDiff;
    const recommendedBankKvar = Math.max(5, Math.ceil(rawKvar / 5) * 5);
    const stepsCount = recommendedBankKvar <= 25 ? 4 : recommendedBankKvar <= 60 ? 6 : 8;

    const kvaBefore = safeLoadKw / safeCurrentPf;
    const kvaAfter = safeLoadKw / safeTargetPf;
    const kvaFreed = Math.max(0, kvaBefore - kvaAfter);
    const freedCapacityPct = kvaBefore > 0 ? Math.round((kvaFreed / kvaBefore) * 100) : 0;

    // Jordan utility reference penalty curve: ~1% bill surcharge per 0.01 PF below 0.90 threshold
    const pfDeficitFromThreshold = Math.max(0, 0.9 - safeCurrentPf);
    const penaltyPctBefore = Math.min(35, Math.round(pfDeficitFromThreshold * 100));
    const penaltyPctAfter =
      safeTargetPf < 0.9 ? Math.min(35, Math.round((0.9 - safeTargetPf) * 100)) : 0;

    const safeBillJod = Math.max(20, billInputJod || monthlyBillJod || 100);
    const monthlyPenaltyBeforeJod = Math.round(safeBillJod * (penaltyPctBefore / 100));
    const monthlyPenaltyAfterJod = Math.round(safeBillJod * (penaltyPctAfter / 100));
    const monthlyPenaltySavingsJod = Math.max(0, monthlyPenaltyBeforeJod - monthlyPenaltyAfterJod);
    const annualPenaltySavingsJod = monthlyPenaltySavingsJod * 12;
    const fiveYearPenaltySavingsJod = annualPenaltySavingsJod * 5;

    // Estimated turnkey automatic capacitor bank panel cost in Jordan (~220 JOD controller/panel + 35 JOD/kVAR)
    const estimatedBankCostJod = Math.round(220 + recommendedBankKvar * 35);
    const paybackMonths =
      annualPenaltySavingsJod > 0
        ? Math.max(1, Math.round((estimatedBankCostJod / annualPenaltySavingsJod) * 12))
        : null;

    // Multi-tier Jordanian Distribution Utility PF Penalty Reduction & Savings Table
    const pfLevels = Array.from(
      new Set([
        Number(safeCurrentPf.toFixed(2)),
        ...(safeCurrentPf < 0.85 ? [0.85] : []),
        0.9,
        0.95,
        0.98,
      ])
    ).sort((a, b) => a - b);

    const penaltyTableRows = pfLevels.map((pfVal) => {
      const phiTarget = Math.acos(pfVal);
      const bankKvar =
        pfVal <= safeCurrentPf + 0.001
          ? 0
          : Math.max(5, Math.ceil((safeLoadKw * Math.max(0, Math.tan(phi1) - Math.tan(phiTarget))) / 5) * 5);
      const penaltyPct = pfVal < 0.9 ? Math.min(35, Math.round((0.9 - pfVal) * 100)) : 0;
      const monthlyPenaltyJod = Math.round(safeBillJod * (penaltyPct / 100));
      const annualPenaltyJod = monthlyPenaltyJod * 12;
      const annualSavingsVsCurrentJod = Math.max(
        0,
        monthlyPenaltyBeforeJod * 12 - annualPenaltyJod
      );
      const isCurrent = Math.abs(pfVal - safeCurrentPf) < 0.005;
      const isTarget = Math.abs(pfVal - safeTargetPf) < 0.015;
      const labelAr = isCurrent
        ? `الوضع الحالي (${pfVal.toFixed(2)})`
        : pfVal === 0.9
          ? '0.90 (الحد الأدنى لإلغاء الغرامة)'
          : pfVal === 0.95
            ? '0.95 (المعيار الموصى به أردنياً)'
            : pfVal === 0.98
              ? '0.98 (الأداء الصناعي الأقصى)'
              : `${pfVal.toFixed(2)} (تحسين جزئي)`;

      return {
        pfVal,
        labelAr,
        bankKvar,
        penaltyPct,
        monthlyPenaltyJod,
        annualPenaltyJod,
        annualSavingsVsCurrentJod,
        isCurrent,
        isTarget,
      };
    });

    return {
      safeLoadKw,
      safeBillJod,
      safeCurrentPf,
      safeTargetPf,
      rawKvar: Number(rawKvar.toFixed(1)),
      recommendedBankKvar,
      stepsCount,
      kvaBefore: Number(kvaBefore.toFixed(1)),
      kvaAfter: Number(kvaAfter.toFixed(1)),
      kvaFreed: Number(kvaFreed.toFixed(1)),
      freedCapacityPct,
      penaltyPctBefore,
      monthlyPenaltyBeforeJod,
      monthlyPenaltyAfterJod,
      monthlyPenaltySavingsJod,
      annualPenaltySavingsJod,
      fiveYearPenaltySavingsJod,
      estimatedBankCostJod,
      paybackMonths,
      penaltyTableRows,
    };
  }, [totalLoadKw, billInputJod, currentPf, targetPf, monthlyBillJod]);

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${
        isIndustrialOrCommercial || systemSizeKwp >= 10
          ? 'bg-amber-50/85 border-2 border-amber-500 shadow-sm'
          : 'bg-white border-slate-200'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 flex-1 min-w-[240px]">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <div className="font-display text-xs sm:text-sm font-extrabold text-slate-950">
              تنبيه فني بارز للعملاء الصناعيين والورش: دراسة عامل القدرة (Power Factor) وبنوك المكثفات (PFC)
            </div>
            <p className="text-xs text-slate-800 leading-relaxed">
              في حال وجود أحمال حثية كبيرة مثل{' '}
              <strong className="text-slate-950">المضخات والمكيفات المركزية</strong> والمحركات الصناعية، يجب دراسة{' '}
              <strong className="font-mono-num text-slate-950">عامل القدرة (Power Factor)</strong> وتركيب{' '}
              <strong className="text-slate-950">بنوك مكثفات (PFC)</strong> لضمان كفاءة النظام، استقرار الجهد، وتفادي غرامات شركات التوزيع.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsExpanded((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-900 bg-white border border-amber-400 hover:bg-amber-100/80 rounded-xl transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Calculator className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
          <span>{isExpanded ? 'إخفاء حاسبة بنك المكثفات' : 'حساب حجم بنك المكثفات (PFC)'}</span>
        </button>
      </div>

      {isExpanded && (
        <div className="bg-white border border-amber-200 rounded-xl p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
            <div className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
              <Gauge className="w-4 h-4 text-amber-600" aria-hidden="true" />
              <span>أداة تقدير سعة بنك المكثفات (kVAR) وتوفير الغرامات</span>
            </div>
            <span className="font-mono-num text-[11px] font-semibold text-slate-500">
              Q = kW × (tan φ₁ − tan φ₂)
            </span>
          </div>

          {/* Sub-calculator Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="pfc-load-kw" className="font-bold text-slate-800">
                  الحمل الكلي (kW)
                </label>
                <span className="font-mono-num font-extrabold text-slate-900">
                  {formatNum(calc.safeLoadKw)} kW
                </span>
              </div>
              <input
                id="pfc-load-kw"
                type="number"
                min={5}
                max={5000}
                step={5}
                value={totalLoadKw}
                onChange={(e) => {
                  setHasUserEditedLoad(true);
                  setTotalLoadKw(Math.max(5, Number(e.target.value) || 5));
                }}
                className="w-full px-3 py-1.5 font-mono-num font-bold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <div className="text-[10px] text-slate-500">إجمالي الأحمال الحثية والتشغيلية</div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="pfc-bill-jod" className="font-bold text-slate-800">
                  الفاتورة الشهرية (د.أ)
                </label>
                <span className="font-mono-num font-extrabold text-slate-900">
                  {formatNum(calc.safeBillJod)} د.أ
                </span>
              </div>
              <input
                id="pfc-bill-jod"
                type="number"
                min={20}
                max={100000}
                step={25}
                value={billInputJod}
                onChange={(e) => {
                  setHasUserEditedBill(true);
                  setBillInputJod(Math.max(20, Number(e.target.value) || 20));
                }}
                className="w-full px-3 py-1.5 font-mono-num font-bold text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <div className="text-[10px] text-slate-500">أساس احتساب غرامة PF &lt; 0.90</div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="pfc-current-pf" className="font-bold text-slate-800">
                  معامل القدرة الحالي
                </label>
                <span
                  className={`font-mono-num font-extrabold ${
                    calc.safeCurrentPf < 0.9 ? 'text-rose-700' : 'text-emerald-700'
                  }`}
                >
                  {calc.safeCurrentPf.toFixed(2)}
                </span>
              </div>
              <input
                id="pfc-current-pf"
                type="range"
                min={0.55}
                max={0.94}
                step={0.01}
                value={currentPf}
                onChange={(e) => setCurrentPf(Number(e.target.value))}
                className="w-full accent-amber-600 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-mono-num">
                <span>0.55 (منخفض)</span>
                <span>0.90 حد الغرامة</span>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="pfc-target-pf" className="font-bold text-slate-800">
                  المعامل المستهدف
                </label>
                <span className="font-mono-num font-extrabold text-emerald-700">
                  {calc.safeTargetPf.toFixed(2)}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {[0.92, 0.95, 0.98].map((pfVal) => (
                  <button
                    key={pfVal}
                    type="button"
                    onClick={() => setTargetPf(pfVal)}
                    className={`py-1.5 rounded-lg border font-mono-num font-bold text-[11px] cursor-pointer ${
                      Math.abs(targetPf - pfVal) < 0.005
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {pfVal.toFixed(2)}
                  </button>
                ))}
              </div>
              <div className="text-[10px] text-slate-500">الموصى به أردنياً: 0.95</div>
            </div>
          </div>

          {/* Sub-calculator Outputs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="bg-slate-900 text-white rounded-xl p-3">
              <div className="text-slate-300 text-[11px]">حجم بنك المكثفات المطلوب</div>
              <div className="font-mono-num text-xl font-extrabold text-amber-400 mt-0.5">
                {formatNum(calc.recommendedBankKvar)} <span className="text-xs">kVAR</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5 font-mono-num">
                محسوب: {calc.rawKvar} kVAR ({calc.stepsCount} مراحل)
              </div>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
              <div className="text-emerald-900 text-[11px] font-semibold">
                التوفير السنوي من الغرامات
              </div>
              <div className="font-mono-num text-xl font-extrabold text-emerald-700 mt-0.5">
                {formatNum(calc.annualPenaltySavingsJod)} <span className="text-xs">د.أ/سنة</span>
              </div>
              <div className="text-[10px] text-emerald-800 mt-0.5 font-mono-num">
                {calc.monthlyPenaltySavingsJod > 0
                  ? `≈ ${formatNum(calc.monthlyPenaltySavingsJod)} د.أ/شهر (${calc.penaltyPctBefore}% غرامة)`
                  : 'ضمن الحد الآمن (≥ 0.90)'}
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div className="text-slate-500 text-[11px]">تحرير قدرة المحول والكابلات</div>
              <div className="font-mono-num text-lg font-extrabold text-slate-900 mt-0.5">
                +{calc.freedCapacityPct}% <span className="text-xs text-slate-600">({calc.kvaFreed} kVA)</span>
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5 font-mono-num">
                من {calc.kvaBefore} إلى {calc.kvaAfter} kVA
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
              <div className="text-slate-500 text-[11px]">التكلفة والاسترداد التقديري</div>
              <div className="font-mono-num text-lg font-extrabold text-slate-900 mt-0.5">
                ~{formatNum(calc.estimatedBankCostJod)} <span className="text-xs">د.أ</span>
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5 font-mono-num">
                {calc.paybackMonths !== null
                  ? `استرداد ≈ ${calc.paybackMonths} شهر من الغرامات`
                  : 'وقاية من الغرامات مستقبلاً'}
              </div>
            </div>
          </div>

          {/* Before vs After Financial Penalty Savings Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs">
            <div className="flex items-center justify-between sm:block">
              <span className="text-slate-600 block text-[11px]">غرامة PF الحالية (عند {calc.safeCurrentPf.toFixed(2)})</span>
              <strong className="font-mono-num tabular-nums text-rose-700 text-sm">
                {formatNum(calc.monthlyPenaltyBeforeJod)} د.أ/شهر ({calc.penaltyPctBefore}%)
              </strong>
            </div>
            <div className="flex items-center justify-between sm:block">
              <span className="text-slate-600 block text-[11px]">الغرامة بعد بنك المكثفات ({calc.safeTargetPf.toFixed(2)})</span>
              <strong className="font-mono-num tabular-nums text-emerald-700 text-sm">
                {formatNum(calc.monthlyPenaltyAfterJod)} د.أ/شهر
              </strong>
            </div>
            <div className="flex items-center justify-between sm:block">
              <span className="text-slate-600 block text-[11px]">الوفر التراكمي خلال 5 سنوات</span>
              <strong className="font-mono-num tabular-nums text-slate-900 text-sm">
                +{formatNum(calc.fiveYearPenaltySavingsJod)} د.أ
              </strong>
            </div>
          </div>

          {/* Explicit Jordanian Utility Penalty Savings Table */}
          <div className="border border-slate-200 rounded-xl overflow-x-auto">
            <div className="bg-slate-900 text-white px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold">جدول توفير غرامات معامل القدرة في الأردن (JEPCO / IDECO / EDCO)</span>
              <span className="font-mono-num text-[11px] text-amber-300">الحد التنظيمي: PF ≥ 0.90</span>
            </div>
            <table className="w-full text-[11px] sm:text-xs text-right border-collapse">
              <thead className="bg-slate-100 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="py-2 px-3 font-bold">مستوى معامل القدرة (PF)</th>
                  <th className="py-2 px-3 font-bold">سعة المكثفات (kVAR)</th>
                  <th className="py-2 px-3 font-bold">نسبة الغرامة</th>
                  <th className="py-2 px-3 font-bold">الغرامة الشهرية</th>
                  <th className="py-2 px-3 font-bold">الغرامة السنوية</th>
                  <th className="py-2 px-3 font-bold">التوفير السنوي المحقق</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {calc.penaltyTableRows.map((row) => (
                  <tr
                    key={row.pfVal}
                    className={
                      row.isCurrent
                        ? 'bg-rose-50/60'
                        : row.isTarget
                          ? 'bg-emerald-50/70 font-semibold'
                          : 'bg-white'
                    }
                  >
                    <td className="py-2 px-3 text-slate-900 font-semibold">{row.labelAr}</td>
                    <td className="py-2 px-3 font-mono-num text-slate-800">
                      {row.bankKvar > 0 ? `${formatNum(row.bankKvar)} kVAR` : '—'}
                    </td>
                    <td
                      className={`py-2 px-3 font-mono-num font-bold ${
                        row.penaltyPct > 0 ? 'text-rose-700' : 'text-emerald-700'
                      }`}
                    >
                      {row.penaltyPct}%
                    </td>
                    <td className="py-2 px-3 font-mono-num text-slate-800">
                      {formatNum(row.monthlyPenaltyJod)} د.أ
                    </td>
                    <td className="py-2 px-3 font-mono-num text-slate-800">
                      {formatNum(row.annualPenaltyJod)} د.أ
                    </td>
                    <td className="py-2 px-3 font-mono-num font-extrabold text-emerald-700">
                      {row.annualSavingsVsCurrentJod > 0
                        ? `+${formatNum(row.annualSavingsVsCurrentJod)} د.أ/سنة`
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-600">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
              <span>
                رفع معامل القدرة من <strong className="font-mono-num">{calc.safeCurrentPf.toFixed(2)}</strong> إلى{' '}
                <strong className="font-mono-num">{calc.safeTargetPf.toFixed(2)}</strong> يلغي غرامات{' '}
                <span className="font-mono-num">PF &lt; 0.90</span> ويقلل الفاقد الحراري في الكابلات.
              </span>
            </span>
            <span className="flex items-center gap-1 text-amber-800 font-semibold">
              <Zap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>تقدير هندسي أولي — يُعتمد قياس Power Analyzer ميدانياً</span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
