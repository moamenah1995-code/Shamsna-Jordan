import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts';
import { Compass, ShieldAlert, Sun } from 'lucide-react';
import { BRAND_LOGO_SRC, BrandLogo } from './BrandLogo';
import { formatJod, formatNumber } from '../utils/calculatorEngine';
import {
  SeasonProfileId,
  ShadingSimulationConfig,
  ShadingSimulationSnapshot,
  formatSolarHour,
} from '../utils/solarShadingSimulation';
import {
  getLatestShading3dSnapshot,
  renderProceduralSunPathSnapshot,
} from '../utils/shadingReportExport';

export interface ShadingAnalysisReportSectionProps {
  mode: 'standalone_a4' | 'embedded_page' | 'compact_inline';
  governorateNameAr: string;
  systemSizeKwp: number;
  annualGenerationKwh: number;
  effectiveTariffJod?: number;
  config: ShadingSimulationConfig;
  snapshot: ShadingSimulationSnapshot;
  season?: SeasonProfileId;
  solarHour?: number;
  snapshotImageDataUrl?: string | null;
  referenceCode?: string;
  clientName?: string;
  forCapture?: boolean;
}

const SEASON_BAR_COLORS: Record<SeasonProfileId, string> = {
  winter: '#ea580c',
  spring: '#d97706',
  summer: '#059669',
  autumn: '#b45309',
};

export const ShadingAnalysisReportSection: React.FC<ShadingAnalysisReportSectionProps> = ({
  mode,
  governorateNameAr,
  systemSizeKwp,
  annualGenerationKwh,
  effectiveTariffJod = 0.12,
  config,
  snapshot,
  season = 'winter',
  solarHour = 10.5,
  snapshotImageDataUrl,
  referenceCode,
  clientName,
  forCapture = false,
}) => {
  const visualFigureUrl = useMemo(() => {
    if (snapshotImageDataUrl && snapshotImageDataUrl.startsWith('data:image/')) {
      return snapshotImageDataUrl;
    }
    const stored = getLatestShading3dSnapshot();
    if (stored?.dataUrl && stored.dataUrl.startsWith('data:image/')) {
      return stored.dataUrl;
    }
    if (typeof document !== 'undefined') {
      return renderProceduralSunPathSnapshot(config, snapshot, season, solarHour);
    }
    return '';
  }, [snapshotImageDataUrl, config, snapshot, season, solarHour]);

  const isLiveWebglSnapshot = Boolean(
    (snapshotImageDataUrl && snapshotImageDataUrl.startsWith('data:image/')) ||
      getLatestShading3dSnapshot()?.dataUrl
  );

  const annualLostKwh = Math.round(
    (annualGenerationKwh * snapshot.annualWeightedShadingLossPct) / 100
  );
  const annualLostJod = Math.round(annualLostKwh * effectiveTariffJod);

  const chartData = snapshot.seasonalDetails.map((sd) => ({
    ...sd,
    fill: SEASON_BAR_COLORS[sd.season],
  }));

  const enabledTanks = config.tanks.filter((t) => t.enabled);
  const enabledNeighbors = (['south', 'east', 'west', 'north'] as const)
    .map((dir) => ({
      dir,
      labelAr:
        dir === 'south'
          ? 'الجهة الجنوبية'
          : dir === 'east'
            ? 'الجهة الشرقية'
            : dir === 'west'
              ? 'الجهة الغربية'
              : 'الجهة الشمالية',
      ...config.neighbors[dir],
    }))
    .filter((n) => n.enabled);

  const gridCols2 = forCapture ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2';
  const gridCols4 = forCapture ? 'grid-cols-4' : 'grid-cols-2 sm:grid-cols-4';
  const chartCols = forCapture ? 'grid-cols-12' : 'grid-cols-1 lg:grid-cols-12';

  const todayDate = new Intl.DateTimeFormat('ar-JO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date());

  const mountingLabel =
    config.mountingType === 'elevated'
      ? 'هيكل مظلة مرتفع (2.1م فوق البلاط)'
      : 'تثبيت قياسي على السطح الخرساني';

  const getMitigationNote = () => {
    if (snapshot.annualWeightedShadingLossPct <= 2.5) {
      return 'موقع المصفوفة شبه خالٍ من الظلال المؤثرة على مدار العام، والارتدادات الحالية تحقق كفاءة تشغيل ممتازة.';
    }
    if (config.mountingType === 'rooftop' && snapshot.annualWeightedShadingLossPct >= 7) {
      return `توصية هندسية: يبلغ الفاقد المرجّح ${snapshot.annualWeightedShadingLossPct}% نتيجة عوائق السطح؛ يُنصح بإزاحة خزانات المياه نحو الشمال بمسافة لا تقل عن ${snapshot.recommendedTankClearanceM}م أو اعتماد هيكل مظلة مرتفع (2.1م) لتقليص أثر التصوينة والخزانات.`;
    }
    return `توصية هندسية: الالتزام بترك ارتداد أمان شتوي لا يقل عن ${snapshot.recommendedTankClearanceM}م خلف خزانات المياه و${snapshot.recommendedBulkheadClearanceM}م خلف بيت الدرج، مع توزيع السلاسل لتقليل تفعيل الدايودات الالتفافية.`;
  };

  if (mode === 'compact_inline') {
    return (
      <div
        dir="rtl"
        className="border border-slate-200 rounded-xl overflow-hidden bg-white"
        style={{ breakInside: 'avoid' }}
      >
        <div className="bg-slate-900 text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-display font-extrabold flex items-center gap-1.5">
            <Sun className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
            <span>ملحق تحليل الظلال ثلاثي الأبعاد ومسار الشمس الفصلي (3D Sun-Path)</span>
          </span>
          <span className="font-mono-num text-amber-300 font-bold">
            الفاقد المرجّح: {snapshot.annualWeightedShadingLossPct}% · الأثر السنوي ≈ {formatJod(annualLostKwh)} kWh
          </span>
        </div>

        <div className="p-4 space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-stretch">
            {visualFigureUrl && (
              <div className="sm:col-span-6 border border-slate-200 rounded-lg overflow-hidden bg-slate-950 flex flex-col">
                <img
                  src={visualFigureUrl}
                  alt="لقطة محاكاة الظلال ثلاثية الأبعاد وقبة مسار الشمس"
                  width={640}
                  height={360}
                  decoding="async"
                  className="w-full h-40 object-cover"
                />
                <div className="px-2.5 py-1.5 bg-slate-900 text-[10px] text-slate-300 font-mono-num flex justify-between">
                  <span>{isLiveWebglSnapshot ? 'رصد 3D مباشر' : 'مخطط المسار والظل'}</span>
                  <span>
                    الارتفاع {snapshot.solarPos.altitudeDeg}° · السمت {snapshot.solarPos.azimuthDeg}°
                  </span>
                </div>
              </div>
            )}

            <div className="sm:col-span-6 grid grid-cols-2 gap-2 text-xs">
              {snapshot.seasonalDetails.map((sd) => (
                <div
                  key={sd.season}
                  className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-600 font-semibold">
                    <span>{sd.shortAr}</span>
                    <span className="font-mono-num">{sd.noonAltitudeDeg}° ظهر</span>
                  </div>
                  <div className="font-mono-num font-extrabold text-base text-slate-900 mt-1">
                    {sd.electricalLossPct}%
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono-num">
                    ظل هندسي {sd.geometricShadedPct}% · {sd.shadowMultiplier}×
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
            <div className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2">
              <div className="text-slate-500">خزانات وسخانات</div>
              <div className="font-mono-num font-bold text-slate-900">
                {enabledTanks.length} عائق · ارتداد ≥ {snapshot.recommendedTankClearanceM}م
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2">
              <div className="text-slate-500">بيت الدرج والتصوينة</div>
              <div className="font-mono-num font-bold text-slate-900">
                تصوينة {config.parapet.enabled ? `${config.parapet.heightM}م` : 'بدون'} · درج ≥{' '}
                {snapshot.recommendedBulkheadClearanceM}م
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2">
              <div className="text-slate-500">الأبنية المجاورة</div>
              <div className="font-mono-num font-bold text-slate-900">
                {enabledNeighbors.length > 0
                  ? `${enabledNeighbors.length} جهات مفعّلة`
                  : 'محيط مفتوح'}
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2">
              <div className="text-slate-500">تأثير السلاسل</div>
              <div className="font-mono-num font-bold text-slate-900">
                {snapshot.numberOfStrings} سلاسل · نافذة صافية {snapshot.clearWindowSummaryAr}
              </div>
            </div>
          </div>

          <p className="text-[11px] text-slate-700 leading-relaxed bg-amber-50/70 border border-amber-200 rounded-lg px-3 py-2">
            {getMitigationNote()}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="space-y-4">
      {/* Standalone Header */}
      {mode === 'standalone_a4' && (
        <div className="flex items-center justify-between gap-4 border-b-2 border-slate-900 pb-4">
          <div className="flex items-center gap-3.5">
            <img
              src={BRAND_LOGO_SRC}
              alt="الشعار الرسمي لمنصة شمسنا الأردن"
              width={64}
              height={64}
              decoding="async"
              className="w-16 h-16 rounded-2xl object-cover border border-slate-200"
            />
            <div>
              <div className="text-xs font-bold text-amber-700">
                شمسنا الأردن · تقرير تحليل الظلال ثلاثي الأبعاد (3D Sun-Path)
              </div>
              <h2 className="font-display text-xl font-extrabold text-slate-900 mt-0.5">
                دراسة الظلال الفصلية وعوائق السطح الهندسية
              </h2>
              <div className="text-[11px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-2">
                {clientName && <span>العميل: {clientName}</span>}
                {clientName && <span aria-hidden="true">·</span>}
                <span>محافظة {governorateNameAr}</span>
                <span aria-hidden="true">·</span>
                <span>{todayDate}</span>
              </div>
            </div>
          </div>
          <div className="text-left font-mono-num text-[11px] text-slate-600 shrink-0 space-y-0.5">
            <div className="font-bold text-slate-900">
              {formatNumber(systemSizeKwp, 1)} kWp ({config.panelCount} لوح)
            </div>
            <div>خط العرض: {config.latitudeDeg.toFixed(2)}°N</div>
            {referenceCode && <div>مرجع: {referenceCode}</div>}
          </div>
        </div>
      )}

      {/* Embedded Header */}
      {mode === 'embedded_page' && (
        <div className="pb-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold text-amber-700">القسم الرابع</span>
            <h2 className="font-display text-xl font-extrabold text-slate-900">
              تحليل الظلال ثلاثي الأبعاد ومسار الشمس الفصلي في {governorateNameAr}
            </h2>
          </div>
          <span className="text-xs font-mono-num text-slate-500 shrink-0">
            سطح {config.roofWidthM}×{config.roofDepthM}م · {mountingLabel}
          </span>
        </div>
      )}

      {/* Summary KPI Row */}
      <div className={`grid ${gridCols4} gap-3`}>
        <div className="border border-amber-200 bg-amber-50/70 rounded-xl p-3">
          <div className="text-[11px] text-slate-600">الفاقد السنوي المرجّح</div>
          <div className="font-mono-num text-xl font-extrabold text-amber-800 mt-0.5">
            {snapshot.annualWeightedShadingLossPct}%
          </div>
          <div className="text-[10px] text-slate-600 font-mono-num">
            {formatJod(annualLostKwh)} kWh/سنة ({formatJod(annualLostJod)} د.أ)
          </div>
        </div>

        <div className="border border-slate-200 bg-white rounded-xl p-3">
          <div className="text-[11px] text-slate-600">زاوية الشمس عند الرصد</div>
          <div className="font-mono-num text-base font-extrabold text-slate-900 mt-0.5">
            ارتفاع {snapshot.solarPos.altitudeDeg}°
          </div>
          <div className="text-[10px] text-slate-500 font-mono-num">
            سمت {snapshot.solarPos.azimuthDeg}° · {formatSolarHour(solarHour)}
          </div>
        </div>

        <div className="border border-slate-200 bg-white rounded-xl p-3">
          <div className="text-[11px] text-slate-600">ارتداد الأمان خلف الخزان</div>
          <div className="font-mono-num text-xl font-extrabold text-emerald-700 mt-0.5">
            ≥ {snapshot.recommendedTankClearanceM} م
          </div>
          <div className="text-[10px] text-slate-500 font-mono-num">
            خلف بيت الدرج: ≥ {snapshot.recommendedBulkheadClearanceM} م
          </div>
        </div>

        <div className="border border-slate-200 bg-white rounded-xl p-3">
          <div className="text-[11px] text-slate-600">نافذة الذروة الصافية</div>
          <div className="font-mono-num text-sm font-extrabold text-slate-900 mt-1">
            {snapshot.clearWindowSummaryAr}
          </div>
          <div className="text-[10px] text-slate-500 font-mono-num">
            {snapshot.numberOfStrings} سلاسل · 3 دايود/لوح
          </div>
        </div>
      </div>

      {/* 3D Sun-Path Figure + 4-Season Bar Chart */}
      <div className={`grid ${chartCols} gap-3.5 items-stretch`}>
        <div
          className={`${
            forCapture ? 'col-span-7' : 'lg:col-span-7'
          } border border-slate-200 rounded-xl overflow-hidden bg-slate-950 flex flex-col`}
        >
          {visualFigureUrl && (
            <img
              src={visualFigureUrl}
              alt="نموذج المحاكاة ثلاثي الأبعاد للسطح وقبة مسار الشمس"
              width={640}
              height={360}
              decoding="async"
              className="w-full h-56 object-cover"
            />
          )}
          <div className="px-3.5 py-2 bg-slate-900 text-slate-200 text-[11px] flex items-center justify-between gap-2">
            <span className="font-semibold flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span>
                {isLiveWebglSnapshot
                  ? 'لقطة ثلاثية الأبعاد حية لقبة الشمس وعوائق السطح'
                  : 'إسقاط هندسي لمسار الشمس والظلال على أبعاد السطح'}
              </span>
            </span>
            <span className="font-mono-num text-amber-300">
              {config.panelAzimuthDeg}° سمت · {config.panelTiltDeg}° ميل
            </span>
          </div>
        </div>

        <div
          className={`${
            forCapture ? 'col-span-5' : 'lg:col-span-5'
          } border border-slate-200 rounded-xl p-3 bg-slate-50 flex flex-col justify-between`}
        >
          <div className="text-xs font-extrabold text-slate-900 mb-1">
            فواقد الظلال الكهربائية عبر الفصول الـ 4 (%)
          </div>
          <div dir="ltr" className="w-full h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 6, right: 6, left: -12, bottom: 2 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="shortAr"
                  tick={{ fontSize: 10, fill: '#334155' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: '#475569' }}
                  tickLine={false}
                  axisLine={false}
                  unit="%"
                  domain={[0, (max: number) => Math.max(10, Math.ceil((max + 4) / 5) * 5)]}
                />
                <Bar dataKey="electricalLossPct" radius={[6, 6, 0, 0]} maxBarSize={36} isAnimationActive={false}>
                  {chartData.map((entry) => (
                    <Cell key={entry.season} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="text-[10px] text-slate-500 text-center font-mono-num">
            توزيع الفاقد وفق وزن الإشعاع الفصلي في الأردن
          </div>
        </div>
      </div>

      {/* 4-Season Detailed Metrics Table + Obstacle Breakdown */}
      <div className={`grid ${gridCols2} gap-3.5`}>
        <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
          <div className="bg-slate-100 px-3 py-2 text-xs font-extrabold text-slate-800 border-b border-slate-200">
            جدول تحليل الظلال الفصلي (4 فصول)
          </div>
          <table className="w-full text-[11px] text-right">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-1.5 px-2.5 font-bold">الفصل</th>
                <th className="py-1.5 px-2.5 font-bold">ارتفاع الظهر</th>
                <th className="py-1.5 px-2.5 font-bold">ظل هندسي</th>
                <th className="py-1.5 px-2.5 font-bold">فاقد كهربائي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono-num">
              {snapshot.seasonalDetails.map((sd) => (
                <tr key={sd.season}>
                  <td className="py-1.5 px-2.5 font-sans font-bold text-slate-900">
                    {sd.shortAr} ({sd.dateHintAr})
                  </td>
                  <td className="py-1.5 px-2.5 text-slate-700">
                    {sd.noonAltitudeDeg}° ({sd.shadowMultiplier}×)
                  </td>
                  <td className="py-1.5 px-2.5 text-slate-700">{sd.geometricShadedPct}%</td>
                  <td className="py-1.5 px-2.5 font-bold text-amber-800">{sd.electricalLossPct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
          <div className="bg-slate-100 px-3 py-2 text-xs font-extrabold text-slate-800 border-b border-slate-200">
            توزيع الفواقد حسب مصدر العائق على السطح
          </div>
          <table className="w-full text-[11px] text-right">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-1.5 px-2.5 font-bold">مصدر الظل</th>
                <th className="py-1.5 px-2.5 font-bold">ظل الشتاء</th>
                <th className="py-1.5 px-2.5 font-bold">مساهمة</th>
                <th className="py-1.5 px-2.5 font-bold">أثر سنوي</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono-num">
              {snapshot.sourceBreakdown.map((item) => (
                <tr key={item.source}>
                  <td className="py-1.5 px-2.5 font-sans font-bold text-slate-900">{item.labelAr}</td>
                  <td className="py-1.5 px-2.5 text-slate-700">{item.maxWinterShadowM} م</td>
                  <td className="py-1.5 px-2.5 text-slate-700">{item.sharePct}%</td>
                  <td className="py-1.5 px-2.5 font-bold text-rose-700">
                    {item.annualWeightedLossPct}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modeled Roof Obstacles Summary + Engineering Verdict */}
      <div className="border border-slate-200 rounded-xl p-3.5 bg-slate-50 text-[11px] text-slate-700 space-y-2">
        <div className="font-bold text-slate-900 flex flex-wrap items-center justify-between gap-2">
          <span>ملخص العوائق الممثلة ثلاثياً على السطح:</span>
          <span className="font-mono-num text-slate-600">
            {enabledTanks.length} خزانات · تصوينة {config.parapet.enabled ? `${config.parapet.heightM}م` : 'موقوفة'} · بيت درج{' '}
            {config.bulkhead.enabled ? `${config.bulkhead.heightM}م` : 'بدون'} · جيران{' '}
            {enabledNeighbors.length > 0 ? enabledNeighbors.map((n) => `${n.labelAr} (${n.heightAboveRoofM}م)`).join('، ') : 'لا يوجد'}
          </span>
        </div>
        <div className="pt-2 border-t border-slate-200 flex items-start gap-2 text-amber-950 leading-relaxed">
          <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{getMitigationNote()}</span>
        </div>
      </div>

      {/* Standalone Footer Seal */}
      {mode === 'standalone_a4' && (
        <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-3 text-[11px] text-slate-600">
          <div className="flex items-center gap-2.5">
            <BrandLogo variant="icon" sizeClass="w-8 h-8" alt="ختم منصة شمسنا الأردن" />
            <div>
              <div className="font-bold text-slate-900">
                شمسنا الأردن — تقرير محاكاة الظلال 3D الهندسي المعتمد
              </div>
              <div>إشراف: م. مؤمنة أحمد العليمات · PVGIS 5.3 &amp; Solar Astronomy Model</div>
            </div>
          </div>
          <div className="font-mono-num font-bold text-emerald-800">
            {formatNumber(systemSizeKwp, 1)} kWp · PR Loss {snapshot.annualWeightedShadingLossPct}%
          </div>
        </div>
      )}
    </div>
  );
};

export default ShadingAnalysisReportSection;
