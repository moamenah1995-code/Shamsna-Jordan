import React, { useState } from 'react';

export const WATERMARK_LOGO_SRC = '/assets/brand-logo-watermark.webp';

interface SiteWatermarkProps {
  /**
   * - `screen`: Fixed viewport watermark across website routes without blocking clicks or hurting text readability.
   * - `report`: Subtle watermark centered inside printable A4 report pages.
   */
  variant?: 'screen' | 'report';
}

export const SiteWatermark: React.FC<SiteWatermarkProps> = ({ variant = 'screen' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) return null;

  if (variant === 'report') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 z-0 flex items-center justify-center overflow-hidden"
      >
        <img
          src={WATERMARK_LOGO_SRC}
          alt=""
          width={340}
          height={340}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="w-[340px] max-w-[68%] h-auto object-contain opacity-[0.045] brightness-[1.06] contrast-[1.18] saturate-[0.85] mix-blend-multiply"
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none select-none fixed inset-0 z-[25] flex items-center justify-center overflow-hidden"
    >
      <img
        src={WATERMARK_LOGO_SRC}
        alt=""
        width={460}
        height={460}
        loading="lazy"
        decoding="async"
        onError={() => setImgFailed(true)}
        className="w-[300px] sm:w-[400px] lg:w-[460px] max-w-[78vw] h-auto object-contain opacity-[0.04] sm:opacity-[0.045] brightness-[1.06] contrast-[1.18] saturate-[0.85] mix-blend-multiply"
      />
    </div>
  );
};

export default SiteWatermark;
