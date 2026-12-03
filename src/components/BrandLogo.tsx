import React from 'react';

/**
 * Emblema y logotipo de Fergis Marrero (Astrología & Tarot).
 * - variant="full": emblema + tipografía completa. `size` = ancho aproximado en px.
 * - variant="emblem": solo el emblema circular celestial. `size` = lado en px.
 */
export default function BrandLogo({
  variant = 'full',
  size = 160,
  className = '',
}: {
  variant?: 'full' | 'emblem';
  size?: number;
  className?: string;
}) {
  if (variant === 'emblem') {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src="/brand/logo.svg"
        alt="Fergis Marrero"
        width={size}
        height={size}
        className={`inline-block flex-shrink-0 rounded-full shadow-xs ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }

  const emblemSize = Math.max(56, Math.round(size * 0.42));

  return (
    <div className={`inline-flex flex-col items-center gap-2 select-none ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/logo.svg"
        alt="Fergis Marrero"
        width={emblemSize}
        height={emblemSize}
        className="rounded-full shadow-md"
        style={{ width: emblemSize, height: emblemSize }}
      />
      <div className="text-center leading-tight">
        <div className="font-serif text-2xl font-bold text-primary tracking-tight">
          Fergis Marrero
        </div>
      </div>
    </div>
  );
}
