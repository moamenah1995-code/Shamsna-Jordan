import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Info, Lightbulb } from 'lucide-react';
import type { UtilityCompanyId } from '../data/jordanSolarData';
import type {
  MeterPhaseCode,
  MeterPhaseValidationResult,
} from '../utils/meterPhaseValidator';

interface MeterPhaseValidationCardProps {
  validation: MeterPhaseValidationResult;
  extraErrors?: string[];
  extraWarnings?: string[];
  compact?: boolean;
  onChangePhase?: (phase: MeterPhaseCode) => void;
  onChangeUtility?: (utilityId: UtilityCompanyId) => void;
  currentPhase?: MeterPhaseCode;
  currentUtility?: UtilityCompanyId;
}

export const MeterPhaseValidationCard: React.FC<MeterPhaseValidationCardProps> = ({
  validation,
  extraErrors = [],
  extraWarnings = [],
  compact = false,
  onChangePhase,
  onChangeUtility,
  currentPhase,
  currentUtility,
}) => {
  const effectiveSeverity =
    extraErrors.length > 0 || validation.severity === 'error'
      ? 'error'
      : extraWarnings.length > 0 || validation.severity === 'warning'
      ? 'warning'
      : 'success';

  const containerClasses =
    effectiveSeverity === 'error'
      ? 'bg-rose-50 border-rose-300 border-r-4 border-r-rose-500 text-rose-950'
      : effectiveSeverity === 'warning'
      ? 'bg-amber-50 border-amber-300 border-r-4 border-r-amber-500 text-amber-950'
      : 'bg-emerald-50 border-emerald-200 border-r-4 border-r-emerald-500 text-emerald-950';

  const IconComponent =
    effectiveSeverity === 'error'
      ? AlertTriangle
      : effectiveSeverity === 'warning'
      ? Info
      : CheckCircle2;

  const iconColor =
    effectiveSeverity === 'error'
      ? 'text-rose-600'
      : effectiveSeverity === 'warning'
      ? 'text-amber-700'
      : 'text-emerald-600';

  const allWarnings = [...validation.warnings, ...extraErrors, ...extraWarnings].filter(
    (msg, idx, arr) => msg.trim().length > 0 && arr.indexOf(msg) === idx
  );

  return (
    <div dir="rtl" className="meter-validation-section space-y-3">
      {(onChangePhase || onChangeUtility) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white border border-slate-200 rounded-xl p-3.5">
          {onChangePhase && currentPhase && (
            <div className="space-y-1">
              <label
                htmlFor="current-meter-phase"
                className="block text-xs font-bold text-slate-700"
              >
                نوع العداد الحالي
              </label>
              <select
                id="current-meter-phase"
                value={currentPhase}
                onChange={(e) => onChangePhase(e.target.value === '3' ? '3' : '1')}
                className="w-full px-3 py-2 text-xs sm:text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="1">عداد 1 فاز</option>
                <option value="3">عداد 3 فاز</option>
              </select>
            </div>
          )}

          {onChangeUtility && currentUtility && (
            <div className="space-y-1">
              <label
                htmlFor="distribution-company"
                className="block text-xs font-bold text-slate-700"
              >
                شركة التوزيع
              </label>
              <select
                id="distribution-company"
                value={currentUtility}
                onChange={(e) => onChangeUtility(e.target.value as UtilityCompanyId)}
                className="w-full px-3 py-2 text-xs sm:text-sm font-semibold text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="JEPCO">شركة الكهرباء الأردنية (JEPCO)</option>
                <option value="IDECO">شركة كهرباء إربد (IDECO)</option>
                <option value="EDCO">شركة توزيع الكهرباء (EDCO)</option>
              </select>
            </div>
          )}
        </div>
      )}

      <div
        id="meter-validation-result"
        aria-live="polite"
        role={effectiveSeverity === 'error' ? 'alert' : 'status'}
        className={`meter-validation ${effectiveSeverity} rounded-2xl border ${
          compact ? 'p-3.5 sm:p-4' : 'p-4 sm:p-5'
        } flex flex-col sm:flex-row items-start gap-3`}
      >
        <IconComponent
          className={`validation-icon w-5 h-5 sm:w-6 sm:h-6 shrink-0 mt-0.5 ${iconColor}`}
          aria-hidden="true"
        />

        <div className="validation-content flex-1 space-y-2 text-xs sm:text-sm leading-relaxed">
          <h4 className="font-display font-extrabold text-slate-900">
            {validation.summaryTitleAr}
          </h4>

          <p className="text-xs text-slate-800">{validation.summaryDescriptionAr}</p>

          {allWarnings.length > 0 && (
            <div className="space-y-1 pt-1">
              <div className="text-[11px] font-bold text-slate-900">
                متطلبات فنية يجب مراعاتها:
              </div>
              <ul className="space-y-1 pr-4 list-disc text-xs text-slate-800">
                {allWarnings.map((item, idx) => (
                  <li key={`mw-${idx}`}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {validation.recommendations.length > 0 && (
            <div className="space-y-1 pt-1">
              <div className="text-[11px] font-bold text-slate-900 flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
                <span>التوصيات:</span>
              </div>
              <ul className="space-y-1 pr-4 list-disc text-xs text-slate-700">
                {validation.recommendations.map((rec, idx) => (
                  <li key={`mr-${idx}`}>{rec}</li>
                ))}
              </ul>
            </div>
          )}

          {validation.requiresUpgrade && validation.estimatedCost > 0 && (
            <div className="upgrade-cost bg-white/80 border border-rose-200 rounded-xl px-3.5 py-2.5 text-xs text-rose-950 space-y-0.5">
              <div>
                <strong>التكلفة التقديرية للترقية:</strong>{' '}
                <span className="font-mono-num font-extrabold">
                  {validation.estimatedCost} دينار أردني
                </span>
              </div>
              <small className="block text-[11px] text-slate-600 leading-relaxed">
                تبدأ رسوم ترقية العداد والمعاملات الرسمية من <strong>{validation.upgradeFeeJod} د.أ</strong> (مع رسوم العداد ثنائي الاتجاه والمعاملات: {validation.meterFeeJod} د.أ)، وقد تصل التكلفة الإجمالية إلى <strong>450 – 550 د.أ</strong> (أو 600 د.أ في بعض المواقع) شاملة دراسة الجدوى وأعمال التمديد من قِبل المقاول وحسب حالة الشبكة ومتطلبات شركة التوزيع.
              </small>
            </div>
          )}

          {(validation.requiresUpgrade || effectiveSeverity === 'warning') && (
            <div className="pt-1">
              <Link
                to="/distribution"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 hover:text-emerald-950 underline underline-offset-4 transition-colors"
              >
                <span>اطلع على اشتراطات الربط والفرق بين عداد 1 فاز و3 فاز لدى JEPCO / IDECO / EDCO ←</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MeterPhaseValidationCard;
