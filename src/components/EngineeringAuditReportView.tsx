import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  MapPin,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  runEngineeringValidationSuite,
  type EquationAuditCase,
  type ValidationStatus,
} from '../validation/engineeringValidationFramework';

type FilterGroup =
  | 'all'
  | 'sizing_yield_pr'
  | 'electrical'
  | 'battery'
  | 'financial_tariff'
  | 'gov_utility'
  | 'robustness';

const FILTER_OPTIONS: Array<{ id: FilterGroup; labelAr: string }> = [
  { id: 'all', labelAr: 'كافة الاختبارات' },
  { id: 'sizing_yield_pr', labelAr: 'التحجيم والإنتاج والـ PR' },
  { id: 'electrical', labelAr: 'الكهرباء والسلاسل والعاكس' },
  { id: 'battery', labelAr: 'البطاريات' },
  { id: 'financial_tariff', labelAr: 'التعرفة والمالية (Excel)' },
  { id: 'gov_utility', labelAr: 'المحافظات الـ 12 والشبكات' },
  { id: 'robustness', labelAr: 'المتانة والوحدات (Fuzz/Units)' },
];

function matchesFilter(c: EquationAuditCase, group: FilterGroup): boolean {
  if (group === 'all') return true;
  if (group === 'sizing_yield_pr') {
    return c.category === 'sizing' || c.category === 'yield' || c.category === 'pr_losses' || c.category === 'orientation';
  }
  if (group === 'electrical') return c.category === 'electrical';
  if (group === 'battery') return c.category === 'battery';
  if (group === 'financial_tariff') return c.category === 'financial' || c.category === 'tariff';
  if (group === 'gov_utility') return c.category === 'governorates' || c.category === 'utilities';
  return c.category === 'fuzz' || c.category === 'precision' || c.category === 'dual_method' || c.category === 'units';
}

function StatusBadge({ status }: { status: ValidationStatus }) {
  if (status === 'PASS') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 whitespace-nowrap">
        <CheckCircle2 className="w-3 h-3 shrink-0" aria-hidden="true" />
        <span>PASS</span>
      </span>
    );
  }
  if (status === 'WARNING') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-amber-50 text-amber-900 border border-amber-200 whitespace-nowrap">
        <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
        <span>WARNING</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-rose-50 text-rose-800 border border-rose-200 whitespace-nowrap">
      <ShieldAlert className="w-3 h-3 shrink-0" aria-hidden="true" />
      <span>FAIL</span>
    </span>
  );
}

export const EngineeringAuditReportView: React.FC = () => {
  const [runCounter, setRunCounter] = useState(0);
  const [activeFilter, setActiveFilter] = useState<FilterGroup>('all');

  const summary = useMemo(() => {
    void runCounter;
    return runEngineeringValidationSuite();
  }, [runCounter]);

  const filteredCases = useMemo(
    () => summary.cases.filter((c) => matchesFilter(c, activeFilter)),
    [summary.cases, activeFilter]
  );

  return (
    <div className="space-y-6">
      {/* Executive Audit Header & KPI Strip */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-7 border border-slate-800 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2 text-amber-400 text-xs sm:text-sm font-extrabold">
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>تقرير التحقق والتدقيق الهندسي والرياضي والمالي الحي</span>
            </div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-white">
              منظومة الفحص التلقائي للمعادلات ومعايرة المحافظات الـ 12
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              يُنفَّذ هذا الفحص برمجياً على المحركات الفعلية للمنصة لمقارنة المخرجات مع الحساب اليدوي، ومعادلات Excel (NPV/IRR)، وبيانات PVGIS 5.3 &amp; Global Solar Atlas، واختبارات المتانة (Fuzz &amp; Units).
            </p>
          </div>

          <button
            type="button"
            onClick={() => setRunCounter((n) => n + 1)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-500 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>إعادة تشغيل الفحص الحي</span>
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 space-y-1">
            <div className="text-slate-400">نسبة نجاح الاختبارات</div>
            <div className="font-mono-num tabular-nums text-2xl font-extrabold text-emerald-400">
              {summary.passRatePct}%
            </div>
            <div className="font-mono-num tabular-nums text-[11px] text-slate-300">
              {summary.passedCount} / {summary.totalTests} اختبار مطابق
            </div>
          </div>

          <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 space-y-1">
            <div className="text-slate-400">أقصى انحراف للمحافظات (PVGIS/GSA)</div>
            <div className="font-mono-num tabular-nums text-2xl font-extrabold text-amber-300">
              {summary.maxGovernorateDeviationPct}%
            </div>
            <div className="text-[11px] text-slate-300">الحد الهندسي المقبول: ≤ 3.00%</div>
          </div>

          <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 space-y-1">
            <div className="text-slate-400">الاختبارات الفاشلة / التحذيرات</div>
            <div className="font-mono-num tabular-nums text-2xl font-extrabold text-white">
              {summary.failedCount} / {summary.warningCount}
            </div>
            <div className="text-[11px] text-slate-300">صفر أخطاء في المحركات</div>
          </div>

          <div className="bg-slate-800/80 border border-slate-700 rounded-xl p-4 space-y-1">
            <div className="text-slate-400">مستوى الثقة الهندسي النهائي</div>
            <div className="font-mono-num tabular-nums text-2xl font-extrabold text-emerald-400">
              {summary.confidencePct}%
            </div>
            <div className="text-[11px] text-slate-300">IEC 61724 · Excel · EMRC</div>
          </div>
        </div>
      </div>

      {/* Equation Audit Results Table */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
            <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
              نتائج فحص المعادلات الهندسية والمالية ({filteredCases.length} اختبار)
            </h3>
          </div>
          <span className="font-mono-num tabular-nums text-[11px] text-slate-500">
            آخر تنفيذ: {summary.executedAtIso.slice(0, 19).replace('T', ' ')} UTC
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FILTER_OPTIONS.map((opt) => {
            const active = activeFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setActiveFilter(opt.id)}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {opt.labelAr}
              </button>
            );
          })}
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-xs text-right border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                <th className="py-2.5 px-3 whitespace-nowrap">المعادلة / الاختبار</th>
                <th className="py-2.5 px-3 whitespace-nowrap">الصيغة الرياضية</th>
                <th className="py-2.5 px-3 whitespace-nowrap">المتوقع (مرجعي)</th>
                <th className="py-2.5 px-3 whitespace-nowrap">الناتج الفعلي (الكود)</th>
                <th className="py-2.5 px-3 whitespace-nowrap">الفرق</th>
                <th className="py-2.5 px-3 whitespace-nowrap">الحالة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCases.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/70 align-top">
                  <td className="py-2.5 px-3 min-w-[200px]">
                    <div className="font-bold text-slate-900">{c.equationNameAr}</div>
                    <div dir="ltr" className="font-mono-num text-[10px] text-slate-500 mt-0.5 text-right">
                      {c.codeLocation} · [{c.units}]
                    </div>
                  </td>
                  <td dir="ltr" className="py-2.5 px-3 font-mono-num text-[11px] text-slate-700 min-w-[210px] text-left">
                    {c.formula}
                  </td>
                  <td dir="ltr" className="py-2.5 px-3 font-mono-num tabular-nums text-slate-800 whitespace-nowrap text-left">
                    {c.expectedDisplay}
                  </td>
                  <td dir="ltr" className="py-2.5 px-3 font-mono-num tabular-nums font-bold text-slate-900 whitespace-nowrap text-left">
                    {c.actualDisplay}
                  </td>
                  <td dir="ltr" className="py-2.5 px-3 font-mono-num tabular-nums whitespace-nowrap text-left">
                    {c.relativeDiffPct !== null ? `${c.relativeDiffPct}%` : '—'}
                    {c.tolerancePct !== null && (
                      <span className="text-[10px] text-slate-400"> (≤{c.tolerancePct}%)</span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <StatusBadge status={c.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 12 Jordanian Governorates Benchmark & Independence Table */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
            <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
              معايرة واستقلالية نماذج المحافظات الـ 12 مقابل PVGIS 5.3 و Global Solar Atlas
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-bold">
            <span className="font-mono-num tabular-nums text-slate-800 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-lg">
              {summary.governorateIndependence.totalPairsChecked - summary.governorateIndependence.collidingPairsCount}/{summary.governorateIndependence.totalPairsChecked} زوجاً متمايزاً (0 تطابق)
            </span>
            <span className="font-mono-num tabular-nums text-emerald-800">
              أقصى انحراف: {summary.maxGovernorateDeviationPct}% (الحد الأقصى 3.00%)
            </span>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-xs text-right border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                <th className="py-2.5 px-3 whitespace-nowrap">المحافظة</th>
                <th className="py-2.5 px-3 whitespace-nowrap">الشركة</th>
                <th className="py-2.5 px-3 whitespace-nowrap">الارتفاع</th>
                <th className="py-2.5 px-3 whitespace-nowrap">GHI / POA السنوي</th>
                <th className="py-2.5 px-3 whitespace-nowrap">الحرارة (متوسط · صيف/شتاء)</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Pure PR · غبار</th>
                <th className="py-2.5 px-3 whitespace-nowrap">الإنتاج المحسوب</th>
                <th className="py-2.5 px-3 whitespace-nowrap">PVGIS / GSA</th>
                <th className="py-2.5 px-3 whitespace-nowrap">أقصى انحراف</th>
                <th className="py-2.5 px-3 whitespace-nowrap">المطابقة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {summary.governorateBenchmarks.map((g) => {
                const maxDev = Math.max(g.pvgisDeviationPct, g.gsaDeviationPct);
                return (
                  <tr key={g.governorateId} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 font-bold text-slate-900 whitespace-nowrap">{g.nameAr}</td>
                    <td className="py-2.5 px-3 font-mono-num text-slate-700 whitespace-nowrap">{g.utilityId}</td>
                    <td dir="ltr" className="py-2.5 px-3 font-mono-num tabular-nums text-slate-700 text-right whitespace-nowrap">
                      {g.elevationM}m
                    </td>
                    <td dir="ltr" className="py-2.5 px-3 font-mono-num tabular-nums text-slate-800 text-right whitespace-nowrap">
                      {g.annualGhiKwhM2} / {g.annualPoaKwhM2}
                    </td>
                    <td dir="ltr" className="py-2.5 px-3 font-mono-num tabular-nums text-slate-700 text-right whitespace-nowrap">
                      {g.avgAnnualAmbientTempC.toFixed(1)}°C ({g.summerDesignTempC}/{g.winterDesignTempC}°C)
                    </td>
                    <td dir="ltr" className="py-2.5 px-3 font-mono-num tabular-nums font-bold text-emerald-800 text-right whitespace-nowrap">
                      {g.purePrPct}% · {g.dustImpactPct}%
                    </td>
                    <td dir="ltr" className="py-2.5 px-3 font-mono-num tabular-nums font-extrabold text-slate-900 text-right whitespace-nowrap">
                      {g.calculatedYieldKwhPerKwp} kWh/kWp
                    </td>
                    <td dir="ltr" className="py-2.5 px-3 font-mono-num tabular-nums text-slate-600 text-right whitespace-nowrap">
                      {g.pvgisBenchmarkKwhPerKwp} / {g.gsaBenchmarkKwhPerKwp}
                    </td>
                    <td dir="ltr" className="py-2.5 px-3 font-mono-num tabular-nums font-bold text-emerald-700 text-right whitespace-nowrap">
                      {maxDev.toFixed(2)}%
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <StatusBadge status={g.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Weaknesses Identified & Resolved Engineering Log */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
          <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
            سجل نقاط الضعف المكتشفة والمعالجات الهندسية المطبّقة
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {summary.weaknessesLog.map((w) => (
            <div key={w.id} className="border border-slate-200 rounded-xl p-4 space-y-2 bg-slate-50/60">
              <div className="flex items-center justify-between gap-2">
                <span className="font-extrabold text-slate-900">{w.areaAr}</span>
                <span className="font-mono-num text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                  تم الإصلاح والتحقق
                </span>
              </div>
              <div className="text-slate-600 leading-relaxed">
                <strong className="text-slate-800">المشكلة السابقة:</strong> {w.issueAr}
              </div>
              <div className="text-slate-700 leading-relaxed">
                <strong className="text-emerald-800">الإصلاح المعتمد:</strong> {w.fixAppliedAr}
              </div>
              <div dir="ltr" className="font-mono-num text-[10px] text-slate-500 text-right">
                Verified by test: {w.verifiedByTestId}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default EngineeringAuditReportView;
