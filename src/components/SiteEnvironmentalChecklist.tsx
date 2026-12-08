import React, { useState } from 'react';
import {
  AlertTriangle,
  Building,
  CalendarCheck2,
  CheckCircle2,
  CloudSun,
  Eye,
  ShieldCheck,
} from 'lucide-react';
import { formatNumber } from '../utils/calculatorEngine';

interface SiteEnvironmentalChecklistProps {
  requiredAreaM2: number;
  panelCount: number;
  shadingLossPct?: number;
  compact?: boolean;
}

type RoofMaterial = 'concrete' | 'zinc' | 'tile';

const MAINTENANCE_SCHEDULE_ROWS = [
  {
    taskAr: 'تنظيف الألواح',
    frequencyAr: 'كل 3–4 أسابيع (صيف)، 6–8 أسابيع (شتاء)',
    durationAr: '2–3 ساعات',
  },
  {
    taskAr: 'فحص الوصلات الكهربائية',
    frequencyAr: 'سنوياً',
    durationAr: '1–2 ساعة',
  },
  {
    taskAr: 'فحص الهياكل',
    frequencyAr: 'سنوياً',
    durationAr: '1 ساعة',
  },
  {
    taskAr: 'مراجعة أداء النظام',
    frequencyAr: 'شهرياً (عن بُعد)',
    durationAr: '30 دقيقة',
  },
  {
    taskAr: 'فحص العاكس',
    frequencyAr: 'سنوياً',
    durationAr: '1 ساعة',
  },
];

export const SiteEnvironmentalChecklist: React.FC<SiteEnvironmentalChecklistProps> = ({
  requiredAreaM2,
  panelCount,
  shadingLossPct = 0,
  compact = false,
}) => {
  const [remainingRoofYears, setRemainingRoofYears] = useState<number>(20);
  const [roofMaterial, setRoofMaterial] = useState<RoofMaterial>('concrete');
  const [structuralLoadOk, setStructuralLoadOk] = useState<boolean>(true);
  const [waterproofingChecked, setWaterproofingChecked] = useState<boolean>(true);

  const roofAgeCompliant = remainingRoofYears >= 10;
  // ~15-20 kg/m² solar array dead load + racking
  const estimatedArrayWeightKg = Math.round(panelCount * 32 + requiredAreaM2 * 4);
  const loadPerSqMeterKg = Number(
    Math.min(20, Math.max(15, estimatedArrayWeightKg / Math.max(1, requiredAreaM2))).toFixed(1)
  );

  const roofMaterialGuidanceAr =
    roofMaterial === 'concrete'
      ? 'خرسانة مسلحة: الأفضل، يتطلب هياكل تثبيت أو قواعد خرسانية مع عزل نقاط التثبيت.'
      : roofMaterial === 'zinc'
        ? 'زنك / معدني: يتطلب مرابط تثبيت خاصة (Standing Seam / Clamps) مع مراعاة التمدد الحراري.'
        : 'قرميد: يتطلب خطافات تثبيت خاصة (Roof Hooks) مع حذر كامل من الكسر وعزل الفتحات.';

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>الدراسات الموقعية والبيئية المطلوبة</span>
          </div>
          <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900 mt-1">
            تحليل الظل، تقييم حالة السقف، الظروف المناخية، والصيانة الدورية
          </h3>
        </div>
        <span className="font-mono-num text-xs font-bold text-slate-700">
          الحمل السطحي: ~{loadPerSqMeterKg} kg/m² (15–20 kg/m²)
        </span>
      </div>

      {/* 1, 2, 3 Grid */}
      <div className={`grid grid-cols-1 ${compact ? 'lg:grid-cols-3' : 'md:grid-cols-3'} gap-4`}>
        {/* 1. تحليل الظل (Shading Analysis) */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
              <Eye className="w-4 h-4 text-amber-600" aria-hidden="true" />
              <span>1. تحليل الظل (Shading Analysis)</span>
            </span>
            <span
              className={`font-mono-num text-[11px] font-bold ${
                shadingLossPct > 10 ? 'text-rose-700' : 'text-amber-800'
              }`}
            >
              فقد حالي: {shadingLossPct}%
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-2.5 text-xs space-y-1">
            <div className="font-bold text-slate-900">الأدوات الهندسية المعتمدة:</div>
            <ul className="text-slate-700 space-y-1">
              <li>
                • <strong dir="ltr" className="font-mono-num">Solar Pathfinder</strong> (يدوي)
              </li>
              <li>
                • <strong dir="ltr" className="font-mono-num">Drone Survey</strong> مع برامج مثل{' '}
                <strong dir="ltr" className="font-mono-num">Helioscope</strong>
              </li>
              <li>
                • تطبيقات الهاتف:{' '}
                <strong dir="ltr" className="font-mono-num">Sun Surveyor, Solar Analytics</strong>
              </li>
            </ul>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-2.5 text-xs space-y-1">
            <div className="font-bold text-slate-900">المعايير الحدية الإلزامية:</div>
            <p className="text-slate-700">
              • الظل الصباحي والمسائي: يجب ألا يتجاوز{' '}
              <strong className="font-mono-num text-amber-800">10%</strong> من ساعات الذروة.
            </p>
            <p className="text-slate-700">
              • العوائق القريبة: مسافة آمنة ={' '}
              <strong className="font-mono-num text-slate-900">ارتفاع العائق × 2.5</strong>.
            </p>
          </div>
        </div>

        {/* 2. تقييم حالة السقف */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
              <Building className="w-4 h-4 text-amber-600" aria-hidden="true" />
              <span>2. تقييم حالة السقف الإنشائية</span>
            </span>
            <span
              className={`text-[11px] font-bold ${
                roofAgeCompliant && structuralLoadOk && waterproofingChecked
                  ? 'text-emerald-700'
                  : 'text-rose-700'
              }`}
            >
              {roofAgeCompliant && structuralLoadOk && waterproofingChecked
                ? 'جاهز للتركيب'
                : 'يحتاج معالجة'}
            </span>
          </div>

          <div className="space-y-2 text-xs">
            <div>
              <div className="flex justify-between font-bold text-slate-800 mb-1">
                <span>العمر المتبقي (≥ 10 سنوات):</span>
                <span className="font-mono-num">{remainingRoofYears} سنة</span>
              </div>
              <input
                type="range"
                min={3}
                max={35}
                step={1}
                value={remainingRoofYears}
                onChange={(e) => setRemainingRoofYears(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>

            <div>
              <span className="font-bold text-slate-800 block mb-1">نوع السقف:</span>
              <div className="grid grid-cols-3 gap-1">
                {[
                  { id: 'concrete' as const, label: 'خرسانة مسلحة' },
                  { id: 'zinc' as const, label: 'زنك / معدني' },
                  { id: 'tile' as const, label: 'قرميد' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setRoofMaterial(m.id)}
                    className={`py-1 px-1.5 text-[11px] font-bold rounded-md border cursor-pointer ${
                      roofMaterial === m.id
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-600 mt-1.5 leading-relaxed">
                {roofMaterialGuidanceAr}
              </p>
            </div>

            <label className="flex items-center justify-between bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 cursor-pointer">
              <span className="text-[11px] font-semibold text-slate-700">
                القدرة الإنشائية تتحمل 15–20 kg/m² ({formatNumber(estimatedArrayWeightKg, 0)} كغم)
              </span>
              <input
                type="checkbox"
                checked={structuralLoadOk}
                onChange={(e) => setStructuralLoadOk(e.target.checked)}
                className="accent-emerald-600 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 cursor-pointer">
              <span className="text-[11px] font-semibold text-slate-700">
                فحص التسربات (إصلاح أي تسربات + تسجيل الاتجاه والميل)
              </span>
              <input
                type="checkbox"
                checked={waterproofingChecked}
                onChange={(e) => setWaterproofingChecked(e.target.checked)}
                className="accent-emerald-600 cursor-pointer"
              />
            </label>

            {(!roofAgeCompliant || !structuralLoadOk || !waterproofingChecked) && (
              <div className="bg-rose-50 border border-rose-200 rounded-lg p-2 text-[11px] text-rose-900 flex items-start gap-1.5">
                <AlertTriangle
                  className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-700"
                  aria-hidden="true"
                />
                <span>
                  تنبيه: يُشترط عمر متبقٍ ≥ 10 سنوات، إصلاح كافة التسربات، والتأكد من تحمل السقف (15–20 kg/m²) قبل التركيب.
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 3. الظروف المناخية المحلية */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
              <CloudSun className="w-4 h-4 text-amber-600" aria-hidden="true" />
              <span>3. الظروف المناخية المحلية</span>
            </span>
            <span className="text-[11px] font-bold text-slate-600">مناخ الأردن</span>
          </div>

          <ul className="text-xs text-slate-700 space-y-2 leading-relaxed">
            <li className="bg-white border border-slate-200 rounded-lg p-2.5">
              <strong className="text-slate-900 block">الغبار:</strong>
              <span>يتطلب تنظيفاً متكرراً خصوصاً في المناطق الصحراوية والشرقية (معان، المفرق، الأزرق).</span>
            </li>
            <li className="bg-white border border-slate-200 rounded-lg p-2.5">
              <strong className="text-slate-900 block">الرطوبة والملوحة:</strong>
              <span>في المناطق الساحلية (العقبة) تتطلب معدات وهياكل وبراغي SS 316 مقاومة للتآكل.</span>
            </li>
            <li className="bg-white border border-slate-200 rounded-lg p-2.5">
              <strong className="text-slate-900 block">الرياح والبَرَد:</strong>
              <span>تصميم هياكل تتحمل سرعة الرياح القصوى المسجلة (150 km/h) مع أخذ البَرَد بالحسبان في الشمال.</span>
            </li>
          </ul>
        </div>
      </div>

      {/* 4. الصيانة الدورية الموصى بها وتكلفتها التقديرية */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
            <CalendarCheck2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
            <span>4. الصيانة الدورية الموصى بها والتكلفة السنوية التقديرية</span>
          </div>
          <span className="font-mono-num text-[11px] font-bold text-emerald-800 bg-white border border-emerald-200 rounded-lg px-2.5 py-1">
            التكلفة السنوية: 1%–2% من تكلفة النظام (~50–80 دينار لنظام 5 kW)
          </span>
        </div>

        <div className="overflow-x-auto bg-white border border-slate-200 rounded-xl">
          <table className="w-full text-xs text-right border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-2 px-3 font-bold">المهمة</th>
                <th className="py-2 px-3 font-bold">التكرار الموصى به</th>
                <th className="py-2 px-3 font-bold">المدة التقديرية</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {MAINTENANCE_SCHEDULE_ROWS.map((row) => (
                <tr key={row.taskAr} className="hover:bg-slate-50/70">
                  <td className="py-2 px-3 font-bold text-slate-900 flex items-center gap-1.5">
                    <CheckCircle2
                      className="w-3.5 h-3.5 text-emerald-700 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{row.taskAr}</span>
                  </td>
                  <td className="py-2 px-3 text-slate-700">{row.frequencyAr}</td>
                  <td className="py-2 px-3 font-mono-num font-semibold text-slate-800">
                    {row.durationAr}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default SiteEnvironmentalChecklist;
