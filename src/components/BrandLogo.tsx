import React, { useState } from 'react';
import { Sun } from 'lucide-react';

export const BRAND_LOGO_SRC = '/assets/aistudio/image_dc92092b.png';

interface BrandLogoProps {
  /**
   * - `icon`: Crops cleanly onto the 7-pointed Jordanian solar star for compact UI slots (e.g. Navbar).
   * - `seal`: Shows the full square emblem with subtle light framing (e.g. Footer, PDF reports, Hero badge).
   * - `full`: High-clarity full showcase emblem with clean white card framing.
   */
  variant?: 'icon' | 'seal' | 'full';
  sizeClass?: string;
  className?: string;
  alt?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'icon',
  sizeClass = 'w-9 h-9',
  className = '',
  alt = 'شعار شمسنا الأردن — منصة هندسة الطاقة الشمسية',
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
      ? 'w-full h-full object-cover object-[50%_35%] scale-[1.38]'
      : 'w-full h-full object-contain';

  const frameClasses =
    variant === 'full'
      ? 'bg-white border border-slate-200 rounded-2xl p-1.5'
      : variant === 'seal'
        ? 'bg-white border border-amber-300/80 rounded-xl p-1'
        : 'bg-white border border-amber-300/70 rounded-xl';

  return (
    <span
      className={`inline-flex items-center justify-center overflow-hidden shrink-0 ${frameClasses} ${sizeClass} ${className}`}
    >
      <img
        src={BRAND_LOGO_SRC}
        alt={alt}
        loading="eager"
        decoding="async"
        onError={() => setHasError(true)}
        className={imageClasses}
      />
    </span>
  );
};

export default BrandLogo;
