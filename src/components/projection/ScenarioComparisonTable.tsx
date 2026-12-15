import React, { useMemo } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, Table2 } from 'lucide-react';
import type { ProjectionResult, ScenarioId } from '../../utils/dynamicProjectionEngine';

export interface ScenarioComparisonTableProps {
  projection: ProjectionResult;
  initialCapexJod: number;
}

const fmtInt = (n: number) =>
  new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n);

const fmt2 = (n: number) =>
  new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);

interface ComputedScenarioTotals {
  total25YrSavingsJod: number;
  replacementsCount: number;
  tcoJod: number;
}

function summarizeScenario(
  projection: ProjectionResult,
  id: ScenarioId,
  initialCapexJod: number
): ComputedScenarioTotals {
  const rows = projection.scenarios[id].years;
  const total25YrSavingsJod = rows.reduce((s, r) => s + r.savings_JOD, 0);
  const totalOm = rows.reduce((s, r) => s + r.maintenanceCost_JOD, 0);
  const totalRepCapex = rows.reduce((s, r) => s + r.capex_JOD, 0);
  const replacementsCount =
    (projection.inverterReplacementYear ? 1 : 0) +
    (projection.batteryReplacementYear ? 1 : 0);
  return {
    total25YrSavingsJod: Math.round(total25YrSavingsJod),
    replacementsCount,
    tcoJod: Math.round(initialCapexJod + totalOm + totalRepCapex),
  };
}

function DeltaIcon({ delta }: { delta: number }) {
  if (delta > 0.01) {
    return <ArrowUp className="w-3.5 h-3.5 text-emerald-700 inline shrink-0" aria-hidden="true" />;
  }
  if (delta < -0.01) {
    return <ArrowDown className="w-3.5 h-3.5 text-rose-700 inline shrink-0" aria-hidden="true" />;
  }
  return <ArrowLeft className="w-3.5 h-3.5 text-slate-400 inline shrink-0" aria-hidden="true" />;
}

export const ScenarioComparisonTable: React.FC<ScenarioComparisonTableProps> = ({
  projection,
  initialCapexJod,
}) => {
  const totals = useMemo(
    () => ({
      pessimistic: summarizeScenario(projection, 'pessimistic', initialCapexJod),
      realistic: summarizeScenario(projection, 'realistic', initialCapexJod),
      optimistic: summarizeScenario(projection, 'optimistic', initialCapexJod),
    }),
    [initialCapexJod, projection]
  );

  const bestScenario: ScenarioId = useMemo(() => {
    const entries: Array<[ScenarioId, number]> = [
      ['pessimistic', projection.npvRange.pessimistic],
      ['realistic', projection.npvRange.realistic],
      ['optimistic', projection.npvRange.optimistic],
    ];
    entries.sort((a, b) => b[1] - a[1]);
    return entries[0][0];
  }, [projection.npvRange]);

  const colHighlight = (id: ScenarioId) =>
    id === bestScenario ? 'bg-emerald-50/70' : '';

  return (
    <div dir="rtl" className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Table2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
          <h4 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
            جدول مقارنة المؤشرات المالية وتكلفة الملكية عبر السيناريوهات الثلاثة
          </h4>
        </div>
        <span className="text-xs font-bold text-emerald-800">
          أفضل جدوى مالية: السيناريو{' '}
          {bestScenario === 'optimistic'
            ? 'المتفائل'
            : bestScenario === 'realistic'
              ? 'الأساسي'
              : 'المحافظ'}
        </span>
      </div>

      <div className="overflow-x-auto border border-slate-200 rounded-xl">
        <table className="w-full text-xs sm:text-sm text-right border-collapse">
          <thead>
            <tr className="bg-slate-900 text-white font-bold">
              <th className="py-3 px-4 whitespace-nowrap">المؤشر الهندسي / المالي</th>
              <th className="py-3 px-4 whitespace-nowrap text-rose-300">محافظ (Pessimistic)</th>
              <th className="py-3 px-4 whitespace-nowrap text-amber-300">أساسي (Realistic)</th>
              <th className="py-3 px-4 whitespace-nowrap text-emerald-300">متفائل (Optimistic)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            <tr>
              <td className="py-3 px-4 font-bold text-slate-900">فترة الاسترداد (Payback)</td>
              <td dir="ltr" className={`py-3 px-4 font-mono-num tabular-nums text-right ${colHighlight('pessimistic')}`}>
                {fmt2(projection.paybackPeriodRange.pessimistic)} سنة
              </td>
              <td dir="ltr" className={`py-3 px-4 font-mono-num tabular-nums font-bold text-right ${colHighlight('realistic')}`}>
                {fmt2(projection.paybackPeriodRange.realistic)} سنة
              </td>
              <td dir="ltr" className={`py-3 px-4 font-mono-num tabular-nums font-extrabold text-emerald-800 text-right ${colHighlight('optimistic')}`}>
                {fmt2(projection.paybackPeriodRange.optimistic)} سنة{' '}
                <DeltaIcon delta={projection.paybackPeriodRange.realistic - projection.paybackPeriodRange.optimistic} />
              </td>
            </tr>

            <tr>
              <td className="py-3 px-4 font-bold text-slate-900">معدل العائد الداخلي (IRR)</td>
              <td dir="ltr" className={`py-3 px-4 font-mono-num tabular-nums text-right ${colHighlight('pessimistic')}`}>
                {fmt2(projection.irrRange.pessimistic)}%
              </td>
              <td dir="ltr" className={`py-3 px-4 font-mono-num tabular-nums font-bold text-right ${colHighlight('realistic')}`}>
                {fmt2(projection.irrRange.realistic)}%
              </td>
              <td dir="ltr" className={`py-3 px-4 font-mono-num tabular-nums font-extrabold text-emerald-800 text-right ${colHighlight('optimistic')}`}>
                {fmt2(projection.irrRange.optimistic)}%{' '}
                <DeltaIcon delta={projection.irrRange.optimistic - projection.irrRange.realistic} />
              </td>
            </tr>

            <tr>
              <td className="py-3 px-4 font-bold text-slate-900">صافي القيمة الحالية (NPV)</td>
              <td dir="ltr" className={`py-3 px-4 font-mono-num tabular-nums text-right ${colHighlight('pessimistic')}`}>
                {fmtInt(projection.npvRange.pessimistic)} د.أ
              </td>
              <td dir="ltr" className={`py-3 px-4 font-mono-num tabular-nums font-bold text-right ${colHighlight('realistic')}`}>
                {fmtInt(projection.npvRange.realistic)} د.أ
              </td>
              <td dir="ltr" className={`py-3 px-4 font-mono-num tabular-nums font-extrabold text-emerald-800 text-right ${colHighlight('optimistic')}`}>
                {fmtInt(projection.npvRange.optimistic)} د.أ{' '}
                <DeltaIcon delta={projection.npvRange.optimistic - projection.npvRange.realistic} />
              </td>
            </tr>

            <tr>
              <td className="py-3 px-4 font-bold text-slate-900">التكلفة المستوية للطاقة (LCOE)</td>
              <td dir="ltr" className={`py-3 px-4 font-mono-num tabular-nums text-right ${colHighlight('pessimistic')}`}>
                {fmt2(projection.lcoeRange.pessimistic)} فلس/kWh
              </td>
              <td dir="ltr" className={`py-3 px-4 font-mono-num tabular-nums font-bold text-right ${colHighlight('realistic')}`}>
                {fmt2(projection.lcoeRange.realistic)} فلس/kWh
              </td>
              <td dir="ltr" className={`py-3 px-4 font-mono-num tabular-nums font-extrabold text-emerald-800 text-right ${colHighlight('optimistic')}`}>
                {fmt2(projection.lcoeRange.optimistic)} فلس/kWh{' '}
                <DeltaIcon delta={projection.lcoeRange.realistic - projection.lcoeRange.optimistic} />
              </td>
            </tr>

            <tr>
              <td className="py-3 px-4 font-bold text-slate-900">التوفير الإجمالي خلال 25 سنة</td>
              <td dir="ltr" className={`py-3 px-4 font-mono-num tabular-nums text-right ${colHighlight('pessimistic')}`}>
                {fmtInt(totals.pessimistic.total25YrSavingsJod)} د.أ
              </td>
              <td dir="ltr" className={`py-3 px-4 font-mono-num tabular-nums font-bold text-right ${colHighlight('realistic')}`}>
                {fmtInt(totals.realistic.total25YrSavingsJod)} د.أ
              </td>
              <td dir="ltr" className={`py-3 px-4 font-mono-num tabular-nums font-extrabold text-emerald-800 text-right ${colHighlight('optimistic')}`}>
                {fmtInt(totals.optimistic.total25YrSavingsJod)} د.أ{' '}
                <DeltaIcon delta={totals.optimistic.total25YrSavingsJod - totals.realistic.total25YrSavingsJod} />
              </td>
            </tr>

            <tr>
              <td className="py-3 px-4 font-bold text-slate-900">مرات إحلال العاكس / البطاريات</td>
              <td className={`py-3 px-4 font-mono-num text-slate-700 ${colHighlight('pessimistic')}`}>
                {totals.pessimistic.replacementsCount} ({projection.batteryReplacementYear ? `عاكس ${projection.inverterReplacementYear} · بطارية ${projection.batteryReplacementYear}` : `عاكس س${projection.inverterReplacementYear}`})
              </td>
              <td className={`py-3 px-4 font-mono-num text-slate-700 ${colHighlight('realistic')}`}>
                {totals.realistic.replacementsCount} ({projection.batteryReplacementYear ? `عاكس ${projection.inverterReplacementYear} · بطارية ${projection.batteryReplacementYear}` : `عاكس س${projection.inverterReplacementYear}`})
              </td>
              <td className={`py-3 px-4 font-mono-num text-slate-700 ${colHighlight('optimistic')}`}>
                {totals.optimistic.replacementsCount} ({projection.batteryReplacementYear ? `عاكس ${projection.inverterReplacementYear} · بطارية ${projection.batteryReplacementYear}` : `عاكس س${projection.inverterReplacementYear}`})
              </td>
            </tr>

            <tr>
              <td className="py-3 px-4 font-bold text-slate-900">التكلفة الإجمالية للملكية (TCO)</td>
              <td dir="ltr" className={`py-3 px-4 font-mono-num tabular-nums text-right ${colHighlight('pessimistic')}`}>
                {fmtInt(totals.pessimistic.tcoJod)} د.أ
              </td>
              <td dir="ltr" className={`py-3 px-4 font-mono-num tabular-nums font-bold text-right ${colHighlight('realistic')}`}>
                {fmtInt(totals.realistic.tcoJod)} د.أ
              </td>
              <td dir="ltr" className={`py-3 px-4 font-mono-num tabular-nums font-bold text-right ${colHighlight('optimistic')}`}>
                {fmtInt(totals.optimistic.tcoJod)} د.أ
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default ScenarioComparisonTable;
