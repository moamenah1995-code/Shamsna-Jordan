import React, { useState } from 'react';
import { Sun } from 'lucide-react';

export const BRAND_LOGO_SRC = '/assets/brand-logo-160.webp';

interface BrandLogoProps {
  /**
   * - `icon`: Crops cleanly onto the Jordanian solar map emblem for compact UI slots (e.g. Navbar).
   * - `seal`: Shows the full square emblem with subtle light framing (e.g. Footer, PDF reports, Hero badge).
   * - `full`: High-clarity full showcase emblem with clean card framing.
   */
  variant?: 'icon' | 'seal' | 'full';
  sizeClass?: string;
  className?: string;
  alt?: string;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'icon',
  sizeClass = 'w-9 h-9',
  className = '',
  alt = 'شعار شمسنا الأردن — هندسة وحسابات الطاقة الشمسية في الأردن',
  loading = 'eager',
  fetchPriority = 'auto',
}) => {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-xl bg-slate-900 text-amber-400 border border-slate-800 shrink-0 ${sizeClass} ${className}`}
        aria-hidden="true"
      >
        <Sun className="w-1/2 h-1/2" />
      </span>
    );
  }

  const imageClasses =
    variant === 'icon'
      ? 'w-full h-full object-cover object-[50%_36%] scale-[1.58]'
      : 'w-full h-full object-contain';

  const frameClasses =
    variant === 'full'
      ? 'bg-[#fafaf8] border border-slate-200 rounded-2xl p-1.5'
      : variant === 'seal'
        ? 'bg-[#fafaf8] border border-amber-300/80 rounded-xl p-1'
        : 'bg-[#fafaf8] border border-amber-300/70 rounded-xl';

  const intrinsicDim = variant === 'full' ? 160 : 96;

  return (
    <span
      className={`inline-flex items-center justify-center overflow-hidden shrink-0 ${frameClasses} ${sizeClass} ${className}`}
    >
      <img
        src={BRAND_LOGO_SRC}
        alt={alt}
        width={intrinsicDim}
        height={intrinsicDim}
        loading={loading}
        fetchPriority={fetchPriority}
        decoding="async"
        onError={() => setHasError(true)}
        className={imageClasses}
      />
    </span>
  );
};

export default BrandLogo;
