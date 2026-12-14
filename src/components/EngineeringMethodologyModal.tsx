import React, { useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Cpu,
  Gauge,
  ShieldCheck,
  Sun,
  Thermometer,
  X,
} from 'lucide-react';
import {
  FullSolarFeasibilityResult,
  formatJod,
  formatNumber,
} from '../utils/calculatorEngine';

interface EngineeringMethodologyModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: FullSolarFeasibilityResult;
  onOpenFullMethodology?: () => void;
}

export const EngineeringMethodologyModal: React.FC<EngineeringMethodologyModalProps> = ({
  isOpen,
  onClose,
  result,
  onOpenFullMethodology,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const ea = result.engineeringAssumptions;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="methodology-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        {/* Sticky Header */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-5 sm:px-6 py-4 flex items-start justify-between gap-4">
          <div>
            <div className="text-xs font-bold text-amber-700 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>منهجية الحساب والشفافية الهندسية · IEC 61724 &amp; PVGIS 5.3</span>
            </div>
            <h3
              id="methodology-modal-title"
              className="font-display text-lg sm:text-xl font-extrabold text-slate-900 mt-0.5 text-balance"
            >
              كيف تم حساب هذه النتائج لمحافظة {result.governorate.nameAr}؟
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة المنهجية"
            className="w-9 h-9 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5 text-xs sm:text-sm text-slate-700">
          {/* 1. Solar Irradiance & Environmental Data */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-extrabold text-slate-900 flex items-center gap-2">
                <Sun className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                <span>1. بيانات الإشعاع الشمسي والبيئة (PVGIS 5.3 / Global Solar Atlas)</span>
              </div>
              <span className="font-mono-num text-xs font-bold text-emerald-800">
                {result.governorate.nameAr} · {result.governorate.lat.toFixed(2)}°N · ارتفاع {result.governorate.elevationM}م
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono-num tabular-nums">
              <div className="bg-white border border-slate-200 rounded-lg px-3 py-2">
                <span className="block text-[11px] text-slate-500">مصدر البيانات</span>
                <strong className="text-slate-900">PVGIS 5.3 (2020–2024)</strong>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg px-3 py-2">
                <span className="block text-[11px] text-slate-500">الإشعاع على سطح مائل POA</span>
                <strong className="text-slate-900">{formatJod(result.specificYieldPoaKwhPerKwp)} kWh/m²</strong>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg px-3 py-2">
                <span className="block text-[11px] text-slate-500">التوجيه وزاوية الميل</span>
                <strong className="text-slate-900">{ea.activeAzimuthDeg}° · {ea.activeTiltDeg}° ({ea.orientationEfficiencyPct}%)</strong>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg px-3 py-2">
                <span className="block text-[11px] text-slate-500">متوسط الحرارة السنوية</span>
                <strong className="text-slate-900">{ea.avgAnnualAmbientTempC}°C ({result.governorate.climateCode})</strong>
              </div>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              يُحسب الإنتاج عبر <strong>المتوسطات الشهرية الـ 12 للإشعاع والحرارة</strong> بدلاً من رقم سنوي ثابت، مع معايرة معامل الغبار ({ea.dustLossPct}%) وتصحيح الارتفاع عن سطح البحر.
            </p>
          </div>

          {/* 2. Panel Datasheet Specs */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-extrabold text-slate-900 flex items-center gap-2">
                <Cpu className="w-4 h-4 text-slate-700 shrink-0" aria-hidden="true" />
                <span>2. مواصفات الألواح المعتمدة من ورقة البيانات (Datasheet)</span>
              </div>
              <span className="text-xs font-bold text-slate-700">{ea.panelTechnologyLabelAr}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs font-mono-num tabular-nums">
              <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-2">
                <span className="block text-[10px] text-slate-500">قدرة اللوح</span>
                <strong className="text-slate-900">{result.panelWattage} Wp</strong>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-2">
                <span className="block text-[10px] text-slate-500">كفاءة اللوح</span>
                <strong className="text-slate-900">{ea.panelEfficiencyPct}%</strong>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-2">
                <span className="block text-[10px] text-slate-500">معامل الحرارة Pmax</span>
                <strong className="text-rose-700">{ea.panelTempCoeffPmaxPctPerC}%/°C</strong>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-2">
                <span className="block text-[10px] text-slate-500">NOCT القياسية</span>
                <strong className="text-slate-900">{ea.panelNoctC}°C</strong>
              </div>
              <div className="bg-white border border-slate-200 rounded-lg px-2.5 py-2">
                <span className="block text-[10px] text-slate-500">التدهور السنوي</span>
                <strong className="text-slate-900">{result.annualDegradationRatePct}% / سنة</strong>
              </div>
            </div>
          </div>

          {/* 3. Dynamic System Losses (NO fixed 14%) */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-extrabold text-slate-900 flex items-center gap-2">
                <Gauge className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                <span>3. الفواقد الديناميكية المحسوبة (بدلاً من افتراض 14% ثابتة)</span>
              </div>
              <span className="font-mono-num text-xs font-extrabold text-emerald-800 tabular-nums">
                إجمالي الفواقد: {ea.totalSystemLossesPct}% · Pure PR = {ea.pureSystemPrPct}%
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 flex items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-900 block">كفاءة العاكس والتحويل</span>
                  <span className="text-[11px] text-slate-500">كفاءة أوروبية فعلية {ea.inverterEfficiencyPct}%</span>
                </div>
                <strong className="font-mono-num text-slate-900">-{ea.inverterLossPct}%</strong>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 flex items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-900 block">خسائر الكابلات (DC + AC)</span>
                  <span className="text-[11px] text-slate-500 font-mono-num">
                    DC {result.dcCableLengthM}م ({result.electricalDesign.dcCableMm2}mm²) · AC {result.acCableLengthM}م ({result.electricalDesign.acCableMm2}mm²)
                  </span>
                </div>
                <strong className="font-mono-num text-slate-900">-{ea.cableLossPct}%</strong>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 flex items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-900 block">خسائر الغبار والأتربة</span>
                  <span className="text-[11px] text-slate-500">مؤشر {result.governorate.nameAr}: {result.governorate.dustImpactAr}</span>
                </div>
                <strong className="font-mono-num text-slate-900">-{ea.dustLossPct}%</strong>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 flex items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-900 block">خسائر عدم التطابق (Mismatch)</span>
                  <span className="text-[11px] text-slate-500">
                    {result.usesMicroInvertersOrOptimizers ? 'محسنات قدرة / Micro-Inverters' : 'عاكس سلسلة (String Inverter)'}
                  </span>
                </div>
                <strong className="font-mono-num text-slate-900">-{ea.mismatchLossPct}%</strong>
              </div>

              <div className="bg-amber-50/70 border border-amber-200 rounded-lg px-3 py-2 flex items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-900 flex items-center gap-1">
                    <Thermometer className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                    <span>الفقد الحراري (تموز عبر NOCT)</span>
                  </span>
                  <span className="text-[11px] text-slate-600 font-mono-num">
                    T_amb {ea.julyAmbientTempC}°C ← T_cell {ea.julyCellTempC}°C · سنوي -{ea.annualThermalLossPct}%
                  </span>
                </div>
                <strong className="font-mono-num text-rose-700">-{ea.julyThermalLossPct}%</strong>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 flex items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-slate-900 block">الظلال الموقعية + التوافرية</span>
                  <span className="text-[11px] text-slate-500 font-mono-num">
                    ظلال -{ea.shadingLossPct}% · توافرية وصيانة -{ea.availabilityLossPct}%
                  </span>
                </div>
                <strong className="font-mono-num text-slate-900">
                  -{formatNumber(ea.shadingLossPct + ea.availabilityLossPct, 1)}%
                </strong>
              </div>
            </div>
          </div>

          {/* 4. Regulatory Compliance & Net Billing */}
          <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 space-y-2">
            <div className="font-extrabold text-emerald-950 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
              <span>4. الامتثال التنظيمي ونظام صافي الفوترة (EMRC · {result.utility.shortName})</span>
            </div>
            <ul className="space-y-1 text-xs text-emerald-950/90">
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                <span>نظام صافي الفوترة الأردني (توفير 100% على الاستهلاك النهاري المباشر {result.selfConsumptionRatioPct}%).</span>
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                <span>شركة التوزيع: {result.utility.nameAr} · الربط: {result.phaseContractStatusAr}.</span>
              </li>
            </ul>
          </div>

          {/* 5. Engineering Note */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-amber-950">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">
              <strong>تنويه هندسي مهم:</strong> جميع الحسابات ديناميكية وتُحسب آلياً من ظروف الموقع، درجات الحرارة، وأوراق البيانات الفعلية. التصميم النهائي قبل التنفيذ يتطلب زيارة ميدانية للتحقق الدقيق من الظلال، القدرة الإنشائية للسطح، ومطابقة الكود الكهربائي الأردني.
            </p>
          </div>
        </div>

        <div className="border-t border-slate-200 px-5 sm:px-6 py-3.5 bg-slate-50 flex flex-wrap items-center justify-between gap-2 rounded-b-2xl">
          {onOpenFullMethodology ? (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFullMethodology();
              }}
              className="text-xs font-extrabold text-amber-800 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
            >
              فتح المرجع الهندسي الكامل وجداول PVGIS 5.3 ←
            </button>
          ) : (
            <span className="text-[11px] text-slate-500">شمسنا الأردن — هندسة الطاقة الشمسية</span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 text-xs font-extrabold text-white bg-slate-900 hover:bg-slate-800 rounded-xl cursor-pointer transition-colors"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};

export default EngineeringMethodologyModal;
