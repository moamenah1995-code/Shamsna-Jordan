import React from 'react';
import { Link } from 'react-router-dom';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  className?: string;
}

/**
 * Accessible, responsive breadcrumb trail with Schema.org BreadcrumbList microdata.
 * Uses semantic RTL list ordering and comfortable wrap spacing on mobile, tablet, and desktop.
 */
export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({ items, className = '' }) => {
  if (!items.length) return null;

  return (
    <nav
      aria-label="مسار التنقل"
      dir="rtl"
      className={`breadcrumbs text-xs sm:text-[13px] text-slate-600 ${className}`}
    >
      <ol
        itemScope
        itemType="https://schema.org/BreadcrumbList"
        className="flex flex-wrap items-center gap-x-2 gap-y-1.5"
      >
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          const position = idx + 1;

          return (
            <li
              key={`${position}-${item.label}`}
              itemProp="itemListElement"
              itemScope
              itemType="https://schema.org/ListItem"
              className="inline-flex items-center gap-2 min-w-0"
            >
              {!isLast && item.to ? (
                <Link
                  itemProp="item"
                  to={item.to}
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="text-emerald-700 hover:text-emerald-900 font-medium hover:underline underline-offset-4 transition-colors py-1"
                >
                  <span itemProp="name">{item.label}</span>
                </Link>
              ) : (
                <span
                  itemProp="name"
                  aria-current={isLast ? 'page' : undefined}
                  className={isLast ? 'font-bold text-slate-900 py-1' : 'text-slate-600 py-1'}
                >
                  {item.label}
                </span>
              )}
              <meta itemProp="position" content={String(position)} />
              {!isLast && (
                <span aria-hidden="true" className="text-slate-400 select-none">
                  ›
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default Breadcrumbs;
