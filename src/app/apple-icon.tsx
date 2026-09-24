import { ImageResponse } from 'next/og';

export const runtime = 'nodejs';
export const size = {
  width: 180,
  height: 180,
};
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #09090b 0%, #18181b 100%)',
          position: 'relative',
        }}
      >
        <div
          style={{
            width: 130,
            height: 130,
            borderRadius: 32,
            background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 50%, #db2777 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 12px 36px rgba(79, 70, 229, 0.45)',
          }}
        >
          <span
            style={{
              color: '#ffffff',
              fontSize: 84,
              fontWeight: 900,
              fontFamily: 'system-ui, -apple-system, sans-serif',
              letterSpacing: -3,
            }}
          >
            U
          </span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
