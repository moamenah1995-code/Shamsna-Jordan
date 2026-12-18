import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Info } from 'lucide-react';
import type { InputValidationOutcome } from '../utils/inputValidator';

interface InputValidationMessageProps {
  id?: string;
  outcome: InputValidationOutcome;
  className?: string;
}

export const InputValidationMessage: React.FC<InputValidationMessageProps> = ({
  id,
  outcome,
  className = '',
}) => {
  if (outcome.severity === 'valid' || !outcome.message) {
    return null;
  }

  const isError = outcome.severity === 'error';

  return (
    <div
      id={id}
      dir="rtl"
      aria-live="polite"
      role={isError ? 'alert' : 'status'}
      className={`input-error-message mt-2 rounded-xl border px-3 py-2 text-xs leading-relaxed flex items-start gap-2 ${
        isError
          ? 'bg-rose-50 border-rose-200 text-rose-800'
          : 'bg-amber-50 border-amber-200 text-amber-900'
      } ${className}`}
    >
      {isError ? (
        <AlertTriangle className="error-icon w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
      ) : (
        <Info className="warning-icon w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
      )}
      <div className={isError ? 'error-text font-medium' : 'warning-text font-medium'}>
        <span>{outcome.message}</span>
        {outcome.linkToProCalculator && (
          <>
            {' '}
            <Link
              to="/pro-calculator"
              className="font-bold underline underline-offset-2 text-slate-900 hover:text-amber-800 whitespace-nowrap"
            >
              فتح الحاسبة الهندسية المتقدمة
            </Link>
          </>
        )}
      </div>
    </div>
  );
};

export default InputValidationMessage;
