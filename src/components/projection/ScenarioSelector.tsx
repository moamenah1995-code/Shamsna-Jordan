import React, { useState } from 'react';
import { Check, Layers } from 'lucide-react';
import type { ScenarioId } from '../../utils/dynamicProjectionEngine';

export interface ScenarioSelectorProps {
  selectedScenarios: ScenarioId[];
  onChange: (scenarios: ScenarioId[]) => void;
}

interface ScenarioMeta {
  id: ScenarioId;
  labelAr: string;
  summaryAr: string;
  activeClass: string;
  dotColor: string;
}

const SCENARIO_OPTIONS: ScenarioMeta[] = [
  {
    id: 'pessimistic',
    labelAr: 'محافظ (متشائم)',
    summaryAr: 'ارتفاع تعرفة +2%/سنة · تدهور إضافي +0.4% · زيادة فاقد غبار +2%',
    activeClass: 'bg-rose-50 border-rose-500 text-rose-900',
    dotColor: 'bg-rose-600',
  },
  {
    id: 'realistic',
    labelAr: 'أساسي (واقعي)',
    summaryAr: 'ارتفاع تعرفة +4%/سنة · تدهور غير خطي + إجهاد مناخي · غسيل 4 مرات/سنة',
    activeClass: 'bg-amber-50 border-amber-500 text-amber-950',
    dotColor: 'bg-amber-500',
  },
  {
    id: 'optimistic',
    labelAr: 'متفائل',
    summaryAr: 'ارتفاع تعرفة +6%/سنة · تدهور منخفض N-Type · صيانة وقائية منتظمة',
    activeClass: 'bg-emerald-50 border-emerald-600 text-emerald-950',
    dotColor: 'bg-emerald-600',
  },
];

const ALL_IDS: ScenarioId[] = ['pessimistic', 'realistic', 'optimistic'];

export const ScenarioSelector: React.FC<ScenarioSelectorProps> = ({
  selectedScenarios,
  onChange,
}) => {
  const [hoveredId, setHoveredId] = useState<ScenarioId | null>(null);
  const allSelected = ALL_IDS.every((id) => selectedScenarios.includes(id));

  const toggleScenario = (id: ScenarioId) => {
    if (selectedScenarios.includes(id)) {
      if (selectedScenarios.length <= 1) return; // Keep at least one curve visible
      onChange(selectedScenarios.filter((s) => s !== id));
    } else {
      onChange([...selectedScenarios, id]);
    }
  };

  const handleSelectAll = () => {
    onChange(ALL_IDS);
  };

  const activePreview =
    SCENARIO_OPTIONS.find((s) => s.id === hoveredId) ??
    SCENARIO_OPTIONS.find((s) => selectedScenarios.includes(s.id)) ??
    SCENARIO_OPTIONS[1];

  return (
    <div dir="rtl" className="space-y-2.5" role="group" aria-label="اختيار سيناريوهات التحليل المالي">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {SCENARIO_OPTIONS.map((opt) => {
            const isSelected = selectedScenarios.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={isSelected}
                title={opt.summaryAr}
                onMouseEnter={() => setHoveredId(opt.id)}
                onMouseLeave={() => setHoveredId(null)}
                onFocus={() => setHoveredId(opt.id)}
                onBlur={() => setHoveredId(null)}
                onClick={() => toggleScenario(opt.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-extrabold rounded-xl border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  isSelected
                    ? opt.activeClass
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${opt.dotColor}`} aria-hidden="true" />
                <span>{opt.labelAr}</span>
                {isSelected && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleSelectAll}
          aria-pressed={allSelected}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold rounded-xl border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            allSelected
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-slate-100 text-slate-800 border-slate-200 hover:bg-slate-200'
          }`}
        >
          <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>مقارنة الكل</span>
        </button>
      </div>

      <p className="text-[11px] sm:text-xs text-slate-600 leading-relaxed min-h-[1.25rem] transition-opacity">
        <strong className="text-slate-900">{activePreview.labelAr}:</strong> {activePreview.summaryAr}
      </p>
    </div>
  );
};

export default ScenarioSelector;
