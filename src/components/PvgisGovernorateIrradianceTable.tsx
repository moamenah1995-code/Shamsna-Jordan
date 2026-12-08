import React, { useMemo, useState } from 'react';
import { AlertTriangle, Sun } from 'lucide-react';
import { JORDAN_GOVERNORATES } from '../data/jordanSolarData';
import { formatJod, formatNumber, getTieredOnGridPricingJod } from '../utils/calculatorEngine';

interface PvgisGovernorateIrradianceTableProps {
  selectedGovernorateId?: string;
  onSelectGovernorate?: (govId: string) => void;
  monthlyKwh?: number;
  performanceRatio?: number;
  compact?: boolean;
}

const PVGIS_REFERENCE_1994_2023: Record<
  string,
  { coords: string; irradianceKwhM2: number; pshAvg: number; noteAr: string }
> = {
  amman: { coords: '31.95°N, 35.93°E', irradianceKwhM2: 1950, pshAvg: 5.3, noteAr: 'غبار متوسط، حرارة معتدلة' },
  irbid: { coords: '32.55°N, 35.85°E', irradianceKwhM2: 1900, pshAvg: 5.2, noteAr: 'أمطار أكثر، غبار أقل' },
  zarqa: { coords: '32.07°N, 36.09°E', irradianceKwhM2: 1920, pshAvg: 5.2, noteAr: 'مشابهة لعمّان' },
  balqa: { coords: '32.03°N, 35.73°E', irradianceKwhM2: 1930, pshAvg: 5.3, noteAr: 'تنوع تضاريسي ومناخ معتدل' },
  madaba: { coords: '31.72°N, 35.79°E', irradianceKwhM2: 1960, pshAvg: 5.4, noteAr: 'ارتفاع متوسط' },
  karak: { coords: '31.18°N, 35.70°E', irradianceKwhM2: 1980, pshAvg: 5.4, noteAr: 'سطوع مستقر وتهوية جيدة' },
  tafilah: { coords: '30.83°N, 35.60°E', irradianceKwhM2: 2000, pshAvg: 5.5, noteAr: 'إشعاع أعلى' },
  maan: { coords: '30.19°N, 35.73°E', irradianceKwhM2: 2050, pshAvg: 5.6, noteAr: 'صحراوي، إشعاع عالي' },
  aqaba: { coords: '29.53°N, 35.00°E', irradianceKwhM2: 2150, pshAvg: 5.9, noteAr: 'أعلى إشعاع، حرارة عالية' },
  jerash: { coords: '32.28°N, 35.90°E', irradianceKwhM2: 1880, pshAvg: 5.1, noteAr: 'أمطار غزيرة' },
  ajloun: { coords: '32.34°N, 35.89°E', irradianceKwhM2: 1870, pshAvg: 5.1, noteAr: 'مشابه لجرش' },
  mafraq: { coords: '32.34°N, 36.21°E', irradianceKwhM2: 1910, pshAvg: 5.2, noteAr: 'رياح قوية، غبار' },
};

type RegionFilter = 'all' | 'الشمال' | 'الوسط' | 'الجنوب';

export const PvgisGovernorateIrradianceTable: React.FC<PvgisGovernorateIrradianceTableProps> = ({
  selectedGovernorateId,
  onSelectGovernorate,
  monthlyKwh = 600,
  performanceRatio = 0.79,
  compact = false,
}) => {
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('all');

  const filteredGovernorates = useMemo(() => {
    if (regionFilter === 'all') return JORDAN_GOVERNORATES;
    return JORDAN_GOVERNORATES.filter((g) => g.regionAr === regionFilter);
  }, [regionFilter]);

  // North (Ajloun 5.1 PSH / Irbid 5.2 PSH) vs South (Aqaba 5.9 PSH / Ma'an 5.6 PSH) impact calculation
  const northSouthComparison = useMemo(() => {
    const north =
      JORDAN_GOVERNORATES.find((g) => g.id === 'ajloun') ?? JORDAN_GOVERNORATES[1];
    const south =
      JORDAN_GOVERNORATES.find((g) => g.id === 'aqaba') ?? JORDAN_GOVERNORATES[8];
    const dailyKwh = Math.max(5, monthlyKwh / 30);
    const pr = Math.max(0.55, performanceRatio);

    const northKwp = Math.max(1.5, Math.ceil(((dailyKwh * 1.1) / (north.psh * pr)) * 2) / 2);
    const southKwp = Math.max(1.5, Math.ceil(((dailyKwh * 1.1) / (south.psh * pr)) * 2) / 2);

    const northRate = getTieredOnGridPricingJod(northKwp).baseRate;
    const southRate = getTieredOnGridPricingJod(southKwp).baseRate;
    const northCost = Math.round(northKwp * northRate);
    const southCost = Math.round(southKwp * southRate);

    const pshDiffPct = Math.round(((south.psh - north.psh) / north.psh) * 100);
    const irradianceDiffPct = Math.round(
      ((2150 - 1870) / 1870) * 100
    );

    return {
      north,
      south,
      northKwp,
      southKwp,
      northCost,
      southCost,
      kwpDelta: Number(Math.max(0, northKwp - southKwp).toFixed(1)),
      costDelta: Math.max(0, northCost - southCost),
      pshDiffPct,
      irradianceDiffPct,
    };
  }, [monthlyKwh, performanceRatio]);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4" dir="rtl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
            <Sun className="w-4 h-4" aria-hidden="true" />
            <span>قاعدة بيانات المحافظات الـ 12 (PVGIS 5.3 · Global Solar Atlas)</span>
          </div>
          <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900 mt-1">
            بيانات الإشعاع الشمسي لمحافظات الأردن (متوسط 1994–2023)
          </h3>
        </div>

        {/* Region Filter Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
          {(
            [
              { id: 'all', label: 'الكل (12)' },
              { id: 'الشمال', label: 'الشمال' },
              { id: 'الوسط', label: 'الوسط' },
              { id: 'الجنوب', label: 'الجنوب' },
            ] as Array<{ id: RegionFilter; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRegionFilter(tab.id)}
              className={`px-2.5 py-1.5 text-xs font-bold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                regionFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Important Engineering Note: 15-20% North vs South Irradiance Difference */}
      <div className="bg-amber-50/75 border border-amber-200 rounded-xl p-4 space-y-2">
        <div className="flex items-start gap-2.5">
          <AlertTriangle
            className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="space-y-1 text-xs sm:text-sm text-slate-800 leading-relaxed">
            <div className="font-extrabold text-slate-950">
              ملاحظة هندسية مهمة: فرق الإشعاع بين شمال وجنوب الأردن يصل إلى 15%–20%
            </div>
            <p className="text-xs text-slate-700">
              يرتفع الإشعاع الشمسي السنوي من{' '}
              <strong className="font-mono-num text-slate-900" dir="ltr">
                1870 kWh/m²
              </strong>{' '}
              في الشمال ({northSouthComparison.north.nameAr}: 5.1 ساعة/يوم) إلى{' '}
              <strong className="font-mono-num text-slate-900" dir="ltr">
                2150 kWh/m²
              </strong>{' '}
              في الجنوب ({northSouthComparison.south.nameAr}: 5.9 ساعة/يوم) — أي بفارق{' '}
              <strong className="font-mono-num text-amber-900">
                +{northSouthComparison.irradianceDiffPct}%
              </strong>{' '}
              يؤثر مباشرةً على حجم النظام المطلوب والتكلفة الرأسمالية.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1.5 text-[11px]">
              <div className="bg-white border border-amber-200 rounded-lg px-3 py-2">
                <span className="text-slate-500 block">شمال الأردن ({northSouthComparison.north.nameAr})</span>
                <strong className="font-mono-num text-slate-900">
                  {northSouthComparison.northKwp} kWp · ~{formatJod(northSouthComparison.northCost)} د.أ
                </strong>
              </div>
              <div className="bg-white border border-amber-200 rounded-lg px-3 py-2">
                <span className="text-slate-500 block">جنوب الأردن ({northSouthComparison.south.nameAr})</span>
                <strong className="font-mono-num text-emerald-800">
                  {northSouthComparison.southKwp} kWp · ~{formatJod(northSouthComparison.southCost)} د.أ
                </strong>
              </div>
              <div className="bg-white border border-amber-200 rounded-lg px-3 py-2">
                <span className="text-slate-500 block">تأثير الموقع على نفس الاستهلاك ({formatJod(monthlyKwh)} kWh)</span>
                <strong className="font-mono-num text-amber-900">
                  فرق {northSouthComparison.kwpDelta} kWp (~{formatJod(northSouthComparison.costDelta)} د.أ)
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* PVGIS 5.3 Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-xs sm:text-sm text-right border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <th className="py-2.5 px-3 font-bold">المحافظة</th>
              <th className="py-2.5 px-3 font-bold">الإحداثيات</th>
              <th className="py-2.5 px-3 font-bold">الإشعاع السنوي</th>
              <th className="py-2.5 px-3 font-bold">PSH المتوسط</th>
              {!compact && <th className="py-2.5 px-3 font-bold">أفضل / أسوأ شهر</th>}
              <th className="py-2.5 px-3 font-bold">ملاحظات خاصة</th>
              {!compact && <th className="py-2.5 px-3 font-bold">القدرة لاستهلاكك</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredGovernorates.map((gov) => {
              const isSelected = gov.id === selectedGovernorateId;
              const pvgisRef = PVGIS_REFERENCE_1994_2023[gov.id] ?? {
                coords: `${gov.lat.toFixed(2)}°N, ${gov.lng.toFixed(2)}°E`,
                irradianceKwhM2: gov.avgAnnualIrradianceKwhM2,
                pshAvg: gov.psh,
                noteAr: '-',
              };
              const govKwp = Math.max(
                1.5,
                Math.ceil((((monthlyKwh / 30) * 1.1) / (gov.psh * Math.max(0.55, performanceRatio))) * 2) / 2
              );
              return (
                <tr
                  key={gov.id}
                  onClick={() => onSelectGovernorate?.(gov.id)}
                  className={`transition-colors ${
                    onSelectGovernorate ? 'cursor-pointer' : ''
                  } ${
                    isSelected
                      ? 'bg-amber-50/80 font-semibold'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-900">{gov.nameAr}</span>
                      {isSelected && (
                        <span className="text-[11px] font-bold text-amber-800">
                          (محافظتك)
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {gov.regionAr} · {gov.utilityId}
                    </div>
                  </td>
                  <td dir="ltr" className="py-2.5 px-3 font-mono-num text-xs text-slate-700 text-right whitespace-nowrap">
                    {pvgisRef.coords}
                  </td>
                  <td className="py-2.5 px-3 font-mono-num whitespace-nowrap">
                    <span className="font-bold text-slate-900" dir="ltr">
                      {pvgisRef.irradianceKwhM2} kWh/m²
                    </span>
                    <span className="text-[11px] text-slate-500 block" dir="ltr">
                      ({gov.irradianceRangeKwhM2Ar})
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-mono-num whitespace-nowrap">
                    <span className="font-extrabold text-amber-800">
                      {formatNumber(pvgisRef.pshAvg, 1)} ساعة
                    </span>
                    <span className="text-[11px] text-slate-500 block" dir="ltr">
                      تصميمي {formatNumber(gov.psh, 1)} س/يوم
                    </span>
                  </td>
                  {!compact && (
                    <td className="py-2.5 px-3 text-xs">
                      <div className="text-emerald-800 font-semibold">{gov.bestMonthAr}</div>
                      <div className="text-slate-500">{gov.worstMonthAr}</div>
                    </td>
                  )}
                  <td className="py-2.5 px-3 text-xs text-slate-700">
                    {pvgisRef.noteAr}
                  </td>
                  {!compact && (
                    <td className="py-2.5 px-3 font-mono-num font-bold text-slate-900 whitespace-nowrap">
                      {formatNumber(govKwp, 1)} kWp
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-100">
        * مصدر البيانات: <strong className="font-mono-num text-slate-700">PVGIS 5.3</strong> (المفوضية الأوروبية)، متوسط الفترات المرجعية <span className="font-mono-num">1994–2023</span>.
      </p>
    </div>
  );
};

export default PvgisGovernorateIrradianceTable;
