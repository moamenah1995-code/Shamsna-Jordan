import React from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  Cable,
  CheckCircle2,
  Cpu,
  ShieldCheck,
  Sun,
  Wrench,
} from 'lucide-react';
import type { StandaloneCalculationResult } from './standaloneEngine';

interface StandaloneEngineeringCardProps {
  result: StandaloneCalculationResult;
  compactForPrint?: boolean;
}

export const StandaloneEngineeringCard: React.FC<StandaloneEngineeringCardProps> = ({
  result,
  compactForPrint = false,
}) => {
  const { engineeringSpecs } = result;

  return (
    <div
      className={`bg-white border border-slate-200 rounded-2xl ${
        compactForPrint ? 'p-4 space-y-3' : 'p-5 sm:p-6 space-y-4'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <Wrench className="w-5 h-5 text-amber-600 shrink-0" aria-hidden="true" />
          <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
            المواصفات الهندسية للقطع والإرشادات الميدانية (السوق الأردني)
          </h3>
        </div>
        <span className="font-mono-num text-xs font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg">
          {result.governorate.nameAr} · {result.sectorConfig.labelAr} · {result.systemSizeKwp} kWp
        </span>
      </div>

      {/* Automatic 1-Phase vs 3-Phase Alert */}
      <div
        className={`rounded-xl border p-3.5 flex items-start gap-2.5 text-xs ${
          engineeringSpecs.phaseAlertStatus === 'three_phase_required'
            ? 'bg-amber-50 border-amber-300 text-amber-950'
            : 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
        }`}
      >
        {engineeringSpecs.phaseAlertStatus === 'three_phase_required' ? (
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
        ) : (
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
        )}
        <div className="space-y-0.5 leading-relaxed">
          <div className="font-bold">{engineeringSpecs.phaseAlertTitleAr}</div>
          <p className="text-slate-700">{engineeringSpecs.phaseAlertBodyAr}</p>
        </div>
      </div>

      {/* Automatic Aqaba Coastal Corrosion Alert */}
      {engineeringSpecs.aqabaCoastalAlertAr && (
        <div className="rounded-xl border border-amber-400 bg-amber-50 p-3.5 flex items-start gap-2.5 text-xs text-amber-950">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="leading-relaxed font-medium">
            {engineeringSpecs.aqabaCoastalAlertAr}
          </div>
        </div>
      )}

      {/* System Architecture Choice Advice */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs space-y-1">
        <div className="font-bold text-slate-900 flex items-center gap-1.5">
          <BatteryCharging className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
          <span>{engineeringSpecs.architectureAdviceTitleAr}</span>
        </div>
        <p className="text-slate-700 leading-relaxed">{engineeringSpecs.architectureAdviceBodyAr}</p>
      </div>

      {/* 4 Hardware & Electrical Specifications Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="border border-slate-200 rounded-xl p-3.5 space-y-1">
          <div className="font-bold text-slate-900 flex items-center gap-1.5">
            <Sun className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
            <span>الألواح الشمسية المقترحة</span>
          </div>
          <p className="text-slate-600 leading-relaxed">{engineeringSpecs.pvRecommendationAr}</p>
        </div>

        <div className="border border-slate-200 rounded-xl p-3.5 space-y-1">
          <div className="font-bold text-slate-900 flex items-center gap-1.5">
            <Cpu className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
            <span>العاكس والبطاريات (Inverter & Storage)</span>
          </div>
          <p className="text-slate-600 leading-relaxed">{engineeringSpecs.inverterAndBatteryAr}</p>
        </div>

        <div className="border border-slate-200 rounded-xl p-3.5 space-y-1">
          <div className="font-bold text-slate-900 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>
              الهيكل المعدني والبراغي ({engineeringSpecs.fastenerGrade})
            </span>
          </div>
          <p className="text-slate-600 leading-relaxed">{engineeringSpecs.structureAndFastenersAr}</p>
        </div>

        <div className="border border-slate-200 rounded-xl p-3.5 space-y-1">
          <div className="font-bold text-slate-900 flex items-center gap-1.5">
            <Cable className="w-4 h-4 text-sky-700 shrink-0" aria-hidden="true" />
            <span>الكابلات، الحماية والتأريض (BOS)</span>
          </div>
          <p className="text-slate-600 leading-relaxed">{engineeringSpecs.cablesAndProtectionAr}</p>
        </div>
      </div>

      {/* Inductive Loads & Power Factor (PFC) Warning */}
      <div className="rounded-xl border-2 border-amber-300 bg-amber-50/80 p-3.5 flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed">
        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <strong className="text-slate-900">
            ملاحظة فنية تحذيرية للعملاء الصناعيين والورش:
          </strong>{' '}
          في حال وجود أحمال حثية كبيرة مثل <strong>المضخات والمكيفات المركزية</strong>، يجب دراسة عامل القدرة (<strong>Power Factor</strong>) وتركيب <strong>بنوك مكثفات (PFC)</strong> لضمان كفاءة النظام وتجنب الغرامات الكهربائية وهبوط الجهد.
        </div>
      </div>
    </div>
  );
};
