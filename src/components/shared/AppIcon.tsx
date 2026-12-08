'use client';

import React from 'react';

interface AppIconProps {
  className?: string;
  size?: number;
  /** Kept for API compatibility; the mark is flat and never casts a shadow. */
  withShadow?: boolean;
}

/**
 * UniConverter brand mark: a graphite tile, a monoline "U" and an ember
 * signal square. Flat by design so it reads at 16px and at 512px.
 */
export function AppIcon({ className = 'w-10 h-10', size }: AppIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      width={size}
      height={size}
      className={`shrink-0 select-none ${className}`}
      role="img"
      aria-label="UniConverter"
    >
      <rect x="0" y="0" width="512" height="512" rx="116" fill="#171716" />
      <rect x="6" y="6" width="500" height="500" rx="110" fill="none" stroke="#ffffff" strokeOpacity="0.08" strokeWidth="12" />
      <path
        d="M152 136v140c0 62 44 104 104 104s104-42 104-104V136"
        fill="none"
        stroke="#f6f5f2"
        strokeWidth="56"
        strokeLinecap="square"
      />
      <rect x="332" y="108" width="56" height="64" fill="#f2652e" />
    </svg>
  );
}
