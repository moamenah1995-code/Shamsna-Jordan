import React, { useMemo } from 'react';
import { Lightbulb, ShieldCheck } from 'lucide-react';
import type { ResilienceBreakdown } from '../../utils/dynamicProjectionEngine';

export interface ResilienceScoreCardProps {
  score: number;
  breakdown: ResilienceBreakdown;
}

interface BreakdownMeta {
  key: keyof ResilienceBreakdown;
  labelAr: string;
  max: number;
}

const CATEGORIES: BreakdownMeta[] = [
  { key: 'panelType', labelAr: 'نوع الألواح', max: 15 },
  { key: 'structure', labelAr: 'الهيكل المعدني', max: 10 },
  { key: 'inverter', labelAr: 'العاكس و AFCI', max: 8 },
  { key: 'maintenance', labelAr: 'خطة الصيانة', max: 7 },
  { key: 'climate', labelAr: 'الملاءمة المناخية', max: 10 },
  { key: 'battery', labelAr: 'بطاريات LiFePO4', max: 12 },
  { key: 'warranty', labelAr: 'ضمان 30 سنة', max: 10 },
];

export const ResilienceScoreCard: React.FC<ResilienceScoreCardProps> = ({
  score,
  breakdown,
}) => {
  const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clampedScore / 100) * circumference;

  const tier = useMemo(() => {
    if (clampedScore <= 40) {
      return {
        labelAr: 'ضعيف — يحتاج تدعيماً هندسياً',
        stroke: '#e11d48',
        textClass: 'text-rose-700',
        trackBg: '#ffe4e6',
      };
    }
    if (clampedScore <= 70) {
      return {
        labelAr: 'متوسط — قابل للتحسين الفني',
        stroke: '#F59E0B',
        textClass: 'text-amber-800',
        trackBg: '#fef3c7',
      };
    }
    return {
      labelAr: 'ممتاز — تصميم مرن طويل الأمد',
      stroke: '#059669',
      textClass: 'text-emerald-700',
      trackBg: '#d1fae5',
    };
  }, [clampedScore]);

  const dynamicRecommendationAr = useMemo(() => {
    if (breakdown.structure < 10) {
      const gain = 10 - breakdown.structure;
      return `ننصح بترقية الهيكل المعدني إلى الحديد المجلفن على الساخن (HDG) لرفع درجة المرونة بمقدار +${gain} نقاط وتحمل الرياح والصدأ لـ 25 عاماً.`;
    }
    if (breakdown.panelType < 15) {
      const gain = 15 - breakdown.panelType;
      return `ننصح باعتماد ألواح N-Type TOPCon بدلاً من التقنيات التقليدية لرفع درجة المرونة بمقدار +${gain} نقاط وخفض التدهور الحراري صيفاً.`;
    }
    if (breakdown.warranty < 10) {
      const gain = 10 - breakdown.warranty;
      return `اختيار ألواح بضمان أداء خطي لمدة 30 سنة يضيف +${gain} نقاط ويحمي عوائدك الاستثمارية بعد العقد الثاني.`;
    }
    if (breakdown.maintenance < 7) {
      const gain = 7 - breakdown.maintenance;
      return `تخصيص ميزانية تنظيف دوري (4 مرات سنوياً على الأقل) يضيف +${gain} نقاط ويحد من خسائر الغبار التراكمي.`;
    }
    if (breakdown.battery === 0) {
      return 'إضافة بنك تخزين LiFePO4 لاحقاً يرفع درجة المرونة بمقدار +12 نقطة ويؤمّن استقلالية عالية ضد انقطاعات وتقلبات الشبكة.';
    }
    return 'المنظومة محققة لأعلى معايير الاعتمادية المناخية والفنية في الأردن؛ استمر في جدول الصيانة الوقائية وفحص الـ MC4 والتأريض سنوياً.';
  }, [breakdown]);

  return (
    <div
      dir="rtl"
      role="region"
      aria-label={`مؤشر المرونة الهندسية: ${clampedScore} من 100`}
      className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5 flex flex-col justify-between"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-700">
          <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>مؤشر المرونة الهندسية (Resilience)</span>
        </div>
        <span className={`text-xs font-extrabold ${tier.textClass}`}>{tier.labelAr}</span>
      </div>

      {/* Circular SVG Progress Gauge */}
      <div className="flex items-center justify-center py-1">
        <div className="relative w-32 h-32 flex items-center justify-center">
          <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke={tier.trackBg}
              strokeWidth="10"
            />
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke={tier.stroke}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-500 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`font-mono-num tabular-nums text-3xl font-extrabold ${tier.textClass}`}>
              {clampedScore}
            </span>
            <span className="text-[11px] font-bold text-slate-500">من 100</span>
          </div>
        </div>
      </div>

      {/* Category Breakdown Grid */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        {CATEGORIES.map((cat) => {
          const val = breakdown[cat.key];
          const pct = Math.round((val / cat.max) * 100);
          return (
            <div
              key={cat.key}
              className="bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 space-y-1"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-slate-700 font-semibold text-[11px]">{cat.labelAr}</span>
                <span dir="ltr" className="font-mono-num tabular-nums font-extrabold text-slate-900">
                  {val}/{cat.max}
                </span>
              </div>
              <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: val === cat.max ? '#059669' : val > 0 ? '#F59E0B' : '#cbd5e1',
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Dynamic Engineering Advice */}
      <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 text-xs text-slate-800 flex items-start gap-2 leading-relaxed">
        <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <strong className="text-slate-900">توصية التحسين الهندسي: </strong>
          {dynamicRecommendationAr}
        </div>
      </div>
    </div>
  );
};

export default ResilienceScoreCard;
