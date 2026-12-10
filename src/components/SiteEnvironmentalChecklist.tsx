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
import { AccordionCard } from './AccordionCard';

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

  const roofReady = roofAgeCompliant && structuralLoadOk && waterproofingChecked;

  return (
    <div className="space-y-3" dir="rtl">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-2">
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

      {/* 1. تحليل الظل (Shading Analysis) */}
      <AccordionCard
        defaultOpen={false}
        icon={<Eye className="w-4 h-4 text-amber-600" aria-hidden="true" />}
        title="1. تحليل الظل والأدوات الهندسية المعتمدة (Shading Analysis)"
        subtitle="الحد المسموح للظل ≤ 10% · مسافة الأمان = ارتفاع العائق × 2.5"
        meta={`فقد حالي: ${shadingLossPct}%`}
      >
        <div className={`grid grid-cols-1 ${compact ? 'lg:grid-cols-2' : 'md:grid-cols-2'} gap-4 text-xs`}>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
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

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
            <div className="font-bold text-slate-900">المعايير الحدية الإلزامية:</div>
            <p className="text-slate-700 leading-relaxed">
              • الظل الصباحي والمسائي: يجب ألا يتجاوز{' '}
              <strong className="font-mono-num text-amber-800">10%</strong> من ساعات الذروة.
            </p>
            <p className="text-slate-700 leading-relaxed">
              • العوائق القريبة: مسافة آمنة ={' '}
              <strong className="font-mono-num text-slate-900">ارتفاع العائق × 2.5</strong>.
            </p>
          </div>
        </div>
      </AccordionCard>

      {/* 2. تقييم حالة السقف الإنشائية (تفاعلي) */}
      <AccordionCard
        defaultOpen={!compact}
        icon={<Building className="w-4 h-4 text-amber-600" aria-hidden="true" />}
        title="2. فحص وتقييم جاهزية السقف الإنشائية (أداة فحص تفاعلية)"
        subtitle="تحقق من العمر المتبقي للسقف، نوع البناء، التحمل الإنشائي، وعزل التسربات"
        meta={roofReady ? 'جاهز للتركيب' : 'يحتاج معالجة'}
      >
        <div className="space-y-3 text-xs">
          <div>
            <div className="flex justify-between font-bold text-slate-800 mb-1">
              <span>العمر المتبقي للسقف (الشرط ≥ 10 سنوات):</span>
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
            <span className="font-bold text-slate-800 block mb-1.5">نوع السقف:</span>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'concrete' as const, label: 'خرسانة مسلحة' },
                { id: 'zinc' as const, label: 'زنك / معدني' },
                { id: 'tile' as const, label: 'قرميد' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setRoofMaterial(m.id)}
                  className={`py-1.5 px-2 text-xs font-bold rounded-lg border cursor-pointer ${
                    roofMaterial === m.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{roofMaterialGuidanceAr}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            <label className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 cursor-pointer">
              <span className="font-semibold text-slate-700">
                القدرة الإنشائية تتحمل 15–20 kg/m² ({formatNumber(estimatedArrayWeightKg, 0)} كغم)
              </span>
              <input
                type="checkbox"
                checked={structuralLoadOk}
                onChange={(e) => setStructuralLoadOk(e.target.checked)}
                className="accent-emerald-600 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 cursor-pointer">
              <span className="font-semibold text-slate-700">
                فحص التسربات (إصلاح أي تسربات + تسجيل الاتجاه والميل)
              </span>
              <input
                type="checkbox"
                checked={waterproofingChecked}
                onChange={(e) => setWaterproofingChecked(e.target.checked)}
                className="accent-emerald-600 cursor-pointer"
              />
            </label>
          </div>

          {!roofReady && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs text-rose-900 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" aria-hidden="true" />
              <span>
                تنبيه: يُشترط عمر متبقٍ ≥ 10 سنوات، إصلاح كافة التسربات، والتأكد من تحمل السقف (15–20 kg/m²) قبل التركيب.
              </span>
            </div>
          )}
        </div>
      </AccordionCard>

      {/* 3. الظروف المناخية المحلية */}
      <AccordionCard
        defaultOpen={false}
        icon={<CloudSun className="w-4 h-4 text-amber-600" aria-hidden="true" />}
        title="3. اشتراطات الظروف المناخية المحلية في الأردن"
        subtitle="التعامل مع الغبار في البادية، الرطوبة والملوحة في العقبة، وأحمال الرياح"
        meta="SS 316 بحري · 150 km/h"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-700 leading-relaxed">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
            <strong className="text-slate-900 block mb-1">الغبار:</strong>
            <span>يتطلب تنظيفاً متكرراً خصوصاً في المناطق الصحراوية والشرقية (معان، المفرق، الأزرق).</span>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
            <strong className="text-slate-900 block mb-1">الرطوبة والملوحة:</strong>
            <span>في المناطق الساحلية (العقبة) تتطلب معدات وهياكل وبراغي SS 316 مقاومة للتآكل.</span>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
            <strong className="text-slate-900 block mb-1">الرياح والبَرَد:</strong>
            <span>تصميم هياكل تتحمل سرعة الرياح القصوى المسجلة (150 km/h) مع أخذ البَرَد بالحسبان في الشمال.</span>
          </div>
        </div>
      </AccordionCard>

      {/* 4. الصيانة الدورية الموصى بها وتكلفتها التقديرية */}
      <AccordionCard
        defaultOpen={false}
        icon={<CalendarCheck2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />}
        title="4. جدول الصيانة الدورية الموصى بها وتكلفتها السنوية"
        subtitle="تنظيف الألواح، فحص الوصلات والهياكل والعاكس، والمراجعة الشهرية"
        meta="1%–2% سنوياً (~50–80 د.أ)"
      >
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-xs text-right border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-2.5 px-3 font-bold">المهمة</th>
                <th className="py-2.5 px-3 font-bold">التكرار الموصى به</th>
                <th className="py-2.5 px-3 font-bold">المدة التقديرية</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {MAINTENANCE_SCHEDULE_ROWS.map((row) => (
                <tr key={row.taskAr} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-3 font-bold text-slate-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                    <span>{row.taskAr}</span>
                  </td>
                  <td className="py-2.5 px-3 text-slate-700">{row.frequencyAr}</td>
                  <td className="py-2.5 px-3 font-mono-num font-semibold text-slate-800">
                    {row.durationAr}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AccordionCard>
    </div>
  );
};

export default SiteEnvironmentalChecklist;
