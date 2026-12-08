import { ImageResponse } from 'next/og';
import { BrandMarkSvg } from '@/components/shared/brand-mark';

export const runtime = 'nodejs';
export const size = {
  width: 32,
  height: 32,
};
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(<BrandMarkSvg size={32} />, { ...size });
}
