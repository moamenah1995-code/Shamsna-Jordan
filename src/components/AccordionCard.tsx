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
      className={`bg-white border rounded-2xl overflow-hidden transition-all duration-300 ease-out motion-reduce:transition-none ${
        isOpen
          ? 'border-amber-300/90 shadow-sm'
          : 'border-slate-200 hover:border-slate-300 hover:shadow-xs'
      } ${className}`}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={contentId}
        onClick={handleToggle}
        className={`group w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-3 text-right transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/40 ${
          isOpen ? 'bg-amber-50/40' : 'hover:bg-slate-50/90'
        }`}
      >
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          {icon && (
            <span
              className={`shrink-0 mt-0.5 transition-transform duration-300 ease-out motion-reduce:transition-none group-hover:scale-110 ${
                isOpen ? 'scale-110' : 'scale-100'
              }`}
            >
              {icon}
            </span>
          )}
          <div className="min-w-0 space-y-0.5">
            <div
              className={`font-display text-sm sm:text-base font-extrabold leading-snug transition-colors duration-200 ${
                isOpen ? 'text-slate-950' : 'text-slate-900 group-hover:text-amber-800'
              }`}
            >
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
            <span className="hidden sm:inline-block font-mono-num text-xs font-bold text-slate-600 tabular-nums whitespace-nowrap transition-colors duration-200 group-hover:text-slate-900">
              {meta}
            </span>
          )}
          <span
            className={`w-8 h-8 rounded-xl flex items-center justify-center transition-all duration-300 ease-out motion-reduce:transition-none ${
              isOpen
                ? 'bg-amber-400 text-slate-950 shadow-xs scale-105'
                : 'bg-slate-100 text-slate-600 group-hover:bg-amber-100 group-hover:text-amber-800 group-hover:scale-105'
            }`}
            aria-hidden="true"
          >
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-300 ease-out motion-reduce:transition-none ${
                isOpen ? 'rotate-180' : 'rotate-0 group-hover:translate-y-0.5'
              }`}
            />
          </span>
        </div>
      </button>

      <div
        id={contentId}
        aria-hidden={!isOpen}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
          isOpen
            ? 'grid-rows-[1fr] opacity-100 visible'
            : 'grid-rows-[0fr] opacity-0 invisible'
        }`}
      >
        <div className="overflow-hidden min-h-0">
          <div
            className={`border-t border-slate-100 transition-transform duration-300 ease-out motion-reduce:transition-none ${
              isOpen ? 'translate-y-0' : '-translate-y-1.5'
            } ${contentClassName}`}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AccordionCard;
