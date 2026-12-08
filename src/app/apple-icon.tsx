import { ImageResponse } from 'next/og';
import { BrandMarkSvg } from '@/components/shared/brand-mark';

export const runtime = 'nodejs';
export const size = {
  width: 180,
  height: 180,
};
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: '#171716' }}>
        <BrandMarkSvg size={180} />
      </div>
    ),
    { ...size }
  );
}
