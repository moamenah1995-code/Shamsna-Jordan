import React, { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';

export interface AccordionCardProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  meta?: React.ReactNode;
  icon?: React.ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onToggle?: (nextOpen: boolean) => void;
  className?: string;
  contentClassName?: string;
  children: React.ReactNode;
}

export const AccordionCard: React.FC<AccordionCardProps> = ({
  title,
  subtitle,
  meta,
  icon,
  defaultOpen = false,
  open: controlledOpen,
  onToggle,
  className = '',
  contentClassName = 'p-5 sm:p-6 space-y-4',
  children,
}) => {
  const [internalOpen, setInternalOpen] = useState<boolean>(defaultOpen);
  const contentId = useId();

  const isControlled = typeof controlledOpen === 'boolean';
  const isOpen = isControlled ? controlledOpen : internalOpen;

  const handleToggle = () => {
    const next = !isOpen;
    if (!isControlled) {
      setInternalOpen(next);
    }
    onToggle?.(next);
  };

  return (
    <div
      className={`bg-white border border-slate-200 rounded-2xl overflow-hidden transition-colors ${className}`}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={contentId}
        onClick={handleToggle}
        className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-3 text-right hover:bg-slate-50/80 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/40"
      >
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          {icon && <span className="shrink-0 mt-0.5">{icon}</span>}
          <div className="min-w-0 space-y-0.5">
            <div className="font-display text-sm sm:text-base font-extrabold text-slate-900 leading-snug">
              {title}
            </div>
            {subtitle && (
              <div className="text-xs text-slate-500 leading-relaxed line-clamp-2">
                {subtitle}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {meta && (
            <span className="hidden sm:inline-block font-mono-num text-xs font-bold text-slate-600 tabular-nums whitespace-nowrap">
              {meta}
            </span>
          )}
          <span
            className={`w-7 h-7 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center transition-transform duration-200 ${
              isOpen ? 'rotate-180 bg-amber-100 text-amber-800' : ''
            }`}
            aria-hidden="true"
          >
            <ChevronDown className="w-4 h-4" />
          </span>
        </div>
      </button>

      {isOpen && (
        <div id={contentId} className={`border-t border-slate-100 ${contentClassName}`}>
          {children}
        </div>
      )}
    </div>
  );
};

export default AccordionCard;
