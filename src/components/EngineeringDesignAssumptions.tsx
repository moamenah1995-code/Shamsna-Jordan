import React from 'react';
import {
  Compass,
  Gauge,
  RotateCcw,
  SlidersHorizontal,
  Sun,
  Thermometer,
  Wind,
} from 'lucide-react';
import { JORDAN_GOVERNORATES } from '../data/jordanSolarData';
import {
  DUST_ZONE_PRESETS,
  EngineeringAssumptionsResult,
  JORDAN_AZIMUTH_PRESETS,
} from '../utils/engineeringAssumptions';
import { TemperatureCoefficientSummerChart } from './TemperatureCoefficientSummerChart';

export interface EngineeringAssumptionsChangePatch {
  tiltDeg?: number;
  azimuthDeg?: number;
  roofOrientationMode?: 'south' | 'east_west' | 'flat';
  panelTempCoeffPmaxPctPerC?: number;
  cableLossPct?: number;
  inverterLossPct?: number;
  dustLossPct?: number;
  mismatchLossPct?: number;
}

interface EngineeringDesignAssumptionsProps {
  governorateNameAr: string;
  assumptions: EngineeringAssumptionsResult;
  onChangeAssumptions?: (patch: EngineeringAssumptionsChangePatch) => void;
  showGovernoratesClimateTable?: boolean;
  compact?: boolean;
}

export const EngineeringDesignAssumptions: React.FC<EngineeringDesignAssumptionsProps> = ({
  governorateNameAr,
  assumptions,
  onChangeAssumptions,
  showGovernoratesClimateTable = false,
  compact = false,
}) => {
  const interactive = Boolean(onChangeAssumptions);

  const handleResetOptimalOrientation = () => {
    onChangeAssumptions?.({
      roofOrientationMode: 'south',
      azimuthDeg: 180,
      tiltDeg: assumptions.optimalAnnualTiltDeg,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
          <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
            افتراضات التصميم الهندسية وميزانية الفواقد (Tilt · Azimuth · Temperature · PR)
          </h3>
        </div>
        <span className="font-mono-num text-xs font-bold text-emerald-800">
          PR الفعلي: {assumptions.effectivePrPct}% ({assumptions.effectivePr})
        </span>
      </div>

      <div className={`grid grid-cols-1 ${compact ? 'lg:grid-cols-2' : 'md:grid-cols-2'} gap-4`}>
        {/* 1. زاوية الميل المثلى (Tilt Angle) */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
              <Sun className="w-4 h-4 text-amber-600" aria-hidden="true" />
              <span>1. زاوية الميل المثلى (Tilt Angle)</span>
            </span>
            <span dir="ltr" className="font-mono-num text-xs font-extrabold text-amber-800">
              {assumptions.activeTiltDeg}° (أمثل {assumptions.optimalAnnualTiltDeg}°)
            </span>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 space-y-1.5 leading-relaxed">
            <div>
              <strong className="text-slate-900">القاعدة للأردن:</strong>{' '}
              <span dir="ltr" className="font-mono-num font-bold text-slate-900">
                Latitude ± 10°
              </span>{' '}
              (لعمّان ~32°N: الزاوية المثلى{' '}
              <strong dir="ltr" className="font-mono-num text-slate-900">
                25° – 35°
              </strong>
              ).
            </div>
            <div>
              <strong className="text-slate-900">موقعك ({governorateNameAr}):</strong> خط عرض{' '}
              <span dir="ltr" className="font-mono-num font-bold">
                {assumptions.latitudeDeg}°N
              </span>{' '}
              · النطاق السنوي الأمثل{' '}
              <span dir="ltr" className="font-mono-num font-bold text-emerald-800">
                {assumptions.optimalRangeMinDeg}°–{assumptions.optimalRangeMaxDeg}°
              </span>{' '}
              (شتوي {assumptions.winterOptimalTiltDeg}° / صيفي {assumptions.summerOptimalTiltDeg}°).
            </div>
            <div className="text-[11px] text-slate-500 leading-relaxed">
              ملاحظة هندسية: لتعظيم الإنتاج الشتوي يُفضّل زيادة الزاوية بمقدار <strong className="font-mono-num text-slate-700">10°–15°</strong> إذا كان هناك حاجة ومجال، ويمكنك تعديل الزاوية أدناه:
            </div>
          </div>

          {interactive && (
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="tilt-angle-slider" className="font-bold text-slate-800">
                  تعديل زاوية ميل الألواح:
                </label>
                <div className="flex items-center gap-2">
                  <span dir="ltr" className="font-mono-num font-extrabold text-slate-900">
                    {assumptions.activeTiltDeg}°
                  </span>
                  {assumptions.activeTiltDeg !== assumptions.optimalAnnualTiltDeg && (
                    <button
                      type="button"
                      onClick={handleResetOptimalOrientation}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 hover:text-slate-900 underline cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      <span>أمثل {assumptions.optimalAnnualTiltDeg}°</span>
                    </button>
                  )}
                </div>
              </div>
              <input
                id="tilt-angle-slider"
                type="range"
                min={0}
                max={55}
                step={1}
                value={assumptions.activeTiltDeg}
                onChange={(e) =>
                  onChangeAssumptions?.({ tiltDeg: Number(e.target.value) })
                }
                className="w-full accent-amber-500 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] font-mono-num text-slate-500">
                <span>0° مسطح</span>
                <span>25°–35° أمثل</span>
                <span>55° شتوي حاد</span>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
            <span className="text-slate-600">فقدان الإشعاع بسبب زاوية الميل الحالية:</span>
            <strong
              dir="ltr"
              className={`font-mono-num ${
                assumptions.tiltLossPct <= 1.5 ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {assumptions.tiltLossPct === 0 ? '0.0% (مثلى)' : `-${assumptions.tiltLossPct}%`}
            </strong>
          </div>
        </div>

        {/* 2. اتجاه الألواح (Azimuth) */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-amber-600" aria-hidden="true" />
              <span>2. اتجاه الألواح (Azimuth)</span>
            </span>
            <span dir="ltr" className="font-mono-num text-xs font-extrabold text-slate-900">
              {assumptions.activeAzimuthDeg}° ({assumptions.orientationEfficiencyPct}%)
            </span>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 space-y-1.5 leading-relaxed">
            <div>
              <strong className="text-slate-900">الاتجاه الأمثل في الأردن:</strong>{' '}
              <strong className="text-emerald-800">الجنوب الحقيقي (180°)</strong> لتحقيق 100% من
              الإشعاع السنوي المتاح.
            </div>
            <div>
              <strong className="text-slate-900">تأثير الانحراف عن الجنوب:</strong> الانحراف
              ±45° (جنوب شرق/غرب) يقلل الإنتاج بنحو <strong className="font-mono-num">4%–5%</strong>،
              بينما الاتجاه شرقاً (90°) أو غرباً (270°) يقلل الإنتاج بنحو{' '}
              <strong className="font-mono-num">11%–17%</strong> (أو ~5% في نظام شرق/غرب مزدوج 15°).
            </div>
          </div>

          {interactive && (
            <div className="space-y-2 pt-1">
              <div className="flex flex-wrap gap-1.5">
                {JORDAN_AZIMUTH_PRESETS.map((preset) => {
                  const active = Math.abs(assumptions.activeAzimuthDeg - preset.deg) <= 3;
                  return (
                    <button
                      key={preset.deg}
                      type="button"
                      onClick={() =>
                        onChangeAssumptions?.({
                          roofOrientationMode: 'south',
                          azimuthDeg: preset.deg,
                        })
                      }
                      className={`px-2.5 py-1.5 text-[11px] font-bold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {preset.shortAr}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <label htmlFor="azimuth-angle-slider" className="font-bold text-slate-800">
                  ضبط السمت الدقيق (0° شمال – 180° جنوب):
                </label>
                <span className="font-mono-num text-[11px] font-bold text-slate-900">
                  {assumptions.azimuthDirectionAr}
                </span>
              </div>
              <input
                id="azimuth-angle-slider"
                type="range"
                min={60}
                max={300}
                step={5}
                value={Math.max(60, Math.min(300, assumptions.activeAzimuthDeg))}
                onChange={(e) =>
                  onChangeAssumptions?.({
                    roofOrientationMode: 'south',
                    azimuthDeg: Number(e.target.value),
                  })
                }
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
            <span className="text-slate-600">
              الانحراف عن الجنوب ({assumptions.azimuthDeviationDeg}°):
            </span>
            <strong
              dir="ltr"
              className={`font-mono-num ${
                assumptions.orientationLossPct <= 2 ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {assumptions.orientationLossPct === 0
                ? '0.0% (توجيه مثالي)'
                : `-${assumptions.orientationLossPct}% إجمالي التوجيه`}
            </strong>
          </div>
        </div>

        {/* 3. نسبة الأداء (PR) ومعامل درجة الحرارة */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
              <Thermometer className="w-4 h-4 text-amber-600" aria-hidden="true" />
              <span>3 &amp; 4. نسبة الأداء (PR) ومعامل الحرارة</span>
            </span>
            <span dir="ltr" className="font-mono-num text-xs font-extrabold text-emerald-700">
              PR = {assumptions.effectivePr} ({assumptions.effectivePrPct}%)
            </span>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-700 space-y-1.5 leading-relaxed">
            <div>
              <strong className="text-slate-900">القيمة الافتراضية لـ PR:</strong>{' '}
              <strong dir="ltr" className="font-mono-num text-slate-900">
                0.75 – 0.80
              </strong>{' '}
              (الحالي النظيف في {governorateNameAr}:{' '}
              <strong dir="ltr" className="font-mono-num text-emerald-700">
                {assumptions.cleanNominalPr}
              </strong>{' '}
              وبعد التوجيه والظلال:{' '}
              <strong dir="ltr" className="font-mono-num text-slate-900">
                {assumptions.effectivePr}
              </strong>
              ).
            </div>
            <div>
              <strong className="text-slate-900">معامل درجة الحرارة:</strong> فقدان الكفاءة عادة{' '}
              <strong dir="ltr" className="font-mono-num text-rose-700">
                -0.4% / °C
              </strong>{' '}
              فوق <span className="font-mono-num font-bold">25°C</span> (متوسط محيط {governorateNameAr}:{' '}
              <span className="font-mono-num font-bold">{assumptions.avgAnnualAmbientTempC}°C</span>{' '}
              · خلية نهارية <span className="font-mono-num font-bold">{assumptions.avgDaytimeCellTempC}°C</span>{' '}
              · ذروة الصيف <span className="font-mono-num font-bold">{assumptions.cellSummerMaxTempC}°C</span>).
            </div>
          </div>

          {interactive && (
            <div className="space-y-1.5 pt-1">
              <div className="text-[11px] font-bold text-slate-700">
                معامل الحرارة للوح المختار (Pmax Temp Coeff):
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { val: -0.4, label: 'قياسي (-0.40% / °C)' },
                  { val: -0.29, label: 'N-Type TOPCon (-0.29% / °C)' },
                ].map((opt) => {
                  const active = Math.abs(assumptions.panelTempCoeffPmaxPctPerC - opt.val) < 0.03;
                  return (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() =>
                        onChangeAssumptions?.({ panelTempCoeffPmaxPctPerC: opt.val })
                      }
                      className={`py-2 px-2.5 text-[11px] font-bold rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
            <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
              <span className="text-[11px] text-slate-500 block">الفقد الحراري السنوي</span>
              <strong dir="ltr" className="font-mono-num text-amber-800">
                -{assumptions.annualThermalLossPct}%
              </strong>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
              <span className="text-[11px] text-slate-500 block">فقد ذروة الصيف ({assumptions.cellSummerMaxTempC}°C)</span>
              <strong dir="ltr" className="font-mono-num text-rose-700">
                -{assumptions.summerPeakThermalLossPct}%
              </strong>
            </div>
          </div>
        </div>

        {/* 5. الفقد في النظام (System Losses) */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
              <Gauge className="w-4 h-4 text-amber-600" aria-hidden="true" />
              <span>5. تفصيل الفقد في النظام (System Losses)</span>
            </span>
            <span className="font-mono-num text-[11px] text-slate-500">
              تؤثر مباشرة على PR
            </span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
              <div>
                <span className="font-bold text-slate-800">فقد في الكابلات (2–3%):</span>
                <span className="text-[11px] text-slate-500 block">هبوط جهد DC + AC</span>
              </div>
              {interactive ? (
                <select
                  aria-label="فقد الكابلات"
                  value={assumptions.cableLossPct}
                  onChange={(e) =>
                    onChangeAssumptions?.({ cableLossPct: Number(e.target.value) })
                  }
                  className="bg-white border border-slate-300 rounded-md px-2 py-1 font-mono-num font-bold text-slate-900"
                >
                  <option value={2.0}>2.0%</option>
                  <option value={2.5}>2.5%</option>
                  <option value={3.0}>3.0%</option>
                </select>
              ) : (
                <strong dir="ltr" className="font-mono-num text-slate-900">
                  -{assumptions.cableLossPct}%
                </strong>
              )}
            </div>

            <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
              <div>
                <span className="font-bold text-slate-800">فقد في العاكس (3–5%):</span>
                <span className="text-[11px] text-slate-500 block">
                  كفاءة تحويل عملية ({assumptions.inverterEfficiencyPct}%)
                </span>
              </div>
              {interactive ? (
                <select
                  aria-label="فقد العاكس"
                  value={assumptions.inverterLossPct}
                  onChange={(e) =>
                    onChangeAssumptions?.({ inverterLossPct: Number(e.target.value) })
                  }
                  className="bg-white border border-slate-300 rounded-md px-2 py-1 font-mono-num font-bold text-slate-900"
                >
                  <option value={3.0}>3.0% (كفاءة 97%)</option>
                  <option value={3.5}>3.5% (كفاءة 96.5%)</option>
                  <option value={4.0}>4.0% (كفاءة 96%)</option>
                  <option value={5.0}>5.0% (كفاءة 95%)</option>
                </select>
              ) : (
                <strong dir="ltr" className="font-mono-num text-slate-900">
                  -{assumptions.inverterLossPct}%
                </strong>
              )}
            </div>

            <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 gap-2">
              <div>
                <span className="font-bold text-slate-800 flex items-center gap-1">
                  <Wind className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                  <span>فقد بسبب الغبار (5–10%):</span>
                </span>
                <span className="text-[11px] text-slate-500 block">
                  يعتمد على منطقة التنظيف وتكراره
                </span>
              </div>
              {interactive ? (
                <select
                  aria-label="فقد الغبار ومنطقة التنظيف"
                  value={assumptions.dustLossPct}
                  onChange={(e) =>
                    onChangeAssumptions?.({ dustLossPct: Number(e.target.value) })
                  }
                  className="bg-white border border-slate-300 rounded-md px-2 py-1 font-mono-num font-bold text-slate-900 max-w-[175px]"
                >
                  {DUST_ZONE_PRESETS.map((z) => (
                    <option key={z.id} value={z.lossPct}>
                      {z.labelAr}
                    </option>
                  ))}
                  <option value={10.0}>تنظيف نادر / غبار شديد (10%)</option>
                </select>
              ) : (
                <strong dir="ltr" className="font-mono-num text-slate-900">
                  -{assumptions.dustLossPct}%
                </strong>
              )}
            </div>

            <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
              <div>
                <span className="font-bold text-slate-800">فقد عدم التطابق بين الألواح (2–3%):</span>
                <span className="text-[11px] text-slate-500 block">تفاوت المصفوفات + LID</span>
              </div>
              {interactive ? (
                <select
                  aria-label="فقد عدم التطابق"
                  value={assumptions.mismatchLossPct}
                  onChange={(e) =>
                    onChangeAssumptions?.({ mismatchLossPct: Number(e.target.value) })
                  }
                  className="bg-white border border-slate-300 rounded-md px-2 py-1 font-mono-num font-bold text-slate-900"
                >
                  <option value={2.0}>2.0%</option>
                  <option value={2.5}>2.5%</option>
                  <option value={3.0}>3.0%</option>
                </select>
              ) : (
                <strong dir="ltr" className="font-mono-num text-slate-900">
                  -{assumptions.mismatchLossPct}%
                </strong>
              )}
            </div>

            <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
              <span className="font-bold text-slate-800">فقد الظلال والتوجيه الحالي:</span>
              <strong dir="ltr" className="font-mono-num text-amber-800">
                ظل -{assumptions.shadingLossPct}% · توجيه -{assumptions.orientationLossPct}%
              </strong>
            </div>
          </div>
        </div>
      </div>

      {showGovernoratesClimateTable && (
        <div className="space-y-4">
          <TemperatureCoefficientSummerChart
            selectedGovernorateId={
              JORDAN_GOVERNORATES.find((g) => g.nameAr === governorateNameAr)?.id
            }
            activeTempCoeffPctPerC={assumptions.panelTempCoeffPmaxPctPerC}
          />
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
                  متوسط درجات الحرارة وزاوية الميل المثلى في محافظات الأردن الـ 12
                </h4>
                <p className="text-xs text-slate-500">
                  القاعدة: زاوية الميل = خط العرض ± 10° · معامل الحرارة القياسي {assumptions.panelTempCoeffPmaxPctPerC}% لكل °C فوق 25°C
                </p>
              </div>
            </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <th className="py-2.5 px-3 font-bold">المحافظة</th>
                  <th className="py-2.5 px-3 font-bold">خط العرض</th>
                  <th className="py-2.5 px-3 font-bold">الميل الأمثل (Lat ± 10°)</th>
                  <th className="py-2.5 px-3 font-bold">متوسط المحيطة</th>
                  <th className="py-2.5 px-3 font-bold">خلية نهارية</th>
                  <th className="py-2.5 px-3 font-bold">ذروة الصيف</th>
                  <th className="py-2.5 px-3 font-bold">فقد الحرارة السنوي</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {JORDAN_GOVERNORATES.map((g) => {
                  const thermalLoss = (
                    Math.abs(assumptions.panelTempCoeffPmaxPctPerC) *
                    Math.max(0, g.avgDaytimeCellTempC - 25)
                  ).toFixed(1);
                  const minRange = Math.max(15, Math.round(g.lat - 7));
                  const maxRange = Math.min(42, Math.round(g.lat + 3));
                  return (
                    <tr key={g.id} className="hover:bg-slate-50/70">
                      <td className="py-2 px-3 font-bold text-slate-900">{g.nameAr}</td>
                      <td dir="ltr" className="py-2 px-3 font-mono-num text-slate-700 text-right">
                        {g.lat.toFixed(2)}°N
                      </td>
                      <td dir="ltr" className="py-2 px-3 font-mono-num font-bold text-emerald-800 text-right">
                        {g.optimalTiltDeg}° ({minRange}°–{maxRange}°)
                      </td>
                      <td dir="ltr" className="py-2 px-3 font-mono-num text-slate-700 text-right">
                        {g.avgAnnualAmbientTempC}°C
                      </td>
                      <td dir="ltr" className="py-2 px-3 font-mono-num text-slate-700 text-right">
                        {g.avgDaytimeCellTempC}°C
                      </td>
                      <td dir="ltr" className="py-2 px-3 font-mono-num text-amber-800 text-right">
                        {g.summerMaxTempC}°C
                      </td>
                      <td dir="ltr" className="py-2 px-3 font-mono-num font-bold text-rose-700 text-right">
                        -{thermalLoss}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        </div>
      )}
    </div>
  );
};

export default EngineeringDesignAssumptions;
