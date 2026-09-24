'use client';

import React from 'react';

interface AppIconProps {
  className?: string;
  size?: number;
  withShadow?: boolean;
}

/**
 * Official vector brand icon for UniConverter.
 * Stylized geometric 'U' prism with ambient glow, vibrant gradient, and multimedia sparkles.
 */
export function AppIcon({ className = 'w-10 h-10', size, withShadow = true }: AppIconProps) {
  const bgGradId = 'uniconverter-bg-grad';
  const glowGradId = 'uniconverter-glow-grad';
  const shadowFilterId = 'uniconverter-shadow-filter';

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      width={size}
      height={size}
      className={`shrink-0 select-none ${className}`}
      aria-label="UniConverter Brand Logo"
    >
      <defs>
        <linearGradient id={bgGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4f46e5" />
          <stop offset="45%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#db2777" />
        </linearGradient>
        <linearGradient id={glowGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="50%" stopColor="#818cf8" />
          <stop offset="100%" stopColor="#f43f5e" />
        </linearGradient>
        {withShadow && (
          <filter id={shadowFilterId} x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="16" stdDeviation="24" floodColor="#4f46e5" floodOpacity="0.4" />
          </filter>
        )}
      </defs>

      {/* Rounded squircle background */}
      <rect
        x="24"
        y="24"
        width="464"
        height="464"
        rx="112"
        fill={`url(#${bgGradId})`}
        filter={withShadow ? `url(#${shadowFilterId})` : undefined}
      />
      <rect
        x="28"
        y="28"
        width="456"
        height="456"
        rx="108"
        fill="none"
        stroke="#ffffff"
        strokeWidth="4"
        strokeOpacity="0.25"
      />

      {/* Ambient inner glow */}
      <circle cx="160" cy="160" r="120" fill="#ffffff" fillOpacity="0.12" />

      {/* Stylized Geometric "U" Prism */}
      <path
        d="M 160 140 
           L 160 270 
           C 160 330, 200 370, 256 370 
           C 312 370, 352 330, 352 270 
           L 352 140
           L 304 140
           L 304 270
           C 304 298, 284 322, 256 322
           C 228 322, 208 298, 208 270
           L 208 140
           Z"
        fill="#ffffff"
        fillRule="evenodd"
      />

      {/* Sparkle stars */}
      <path
        d="M 370 110 L 378 126 L 394 134 L 378 142 L 370 158 L 362 142 L 346 134 L 362 126 Z"
        fill="#fef08a"
      />
      <circle cx="140" cy="380" r="8" fill="#38bdf8" />
      <circle cx="372" cy="360" r="10" fill="#34d399" />
    </svg>
  );
}
