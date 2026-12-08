import React from 'react';

/** Brand mark for next/og image routes (Satori renders inline SVG). */
export function BrandMarkSvg({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
      <rect x="0" y="0" width="512" height="512" rx="116" fill="#171716" />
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
