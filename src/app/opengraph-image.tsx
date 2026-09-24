import { ImageResponse } from 'next/og';

export const runtime = 'nodejs';
export const alt = 'UniConverter • Complete Private Multimedia Workstation';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '60px 80px',
          background: 'linear-gradient(135deg, #09090b 0%, #121217 50%, #181820 100%)',
          color: '#ffffff',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          position: 'relative',
        }}
      >
        {/* Glow decoration */}
        <div
          style={{
            position: 'absolute',
            top: -100,
            right: -100,
            width: 450,
            height: 450,
            borderRadius: 999,
            background: 'radial-gradient(circle, rgba(99, 102, 241, 0.25) 0%, transparent 70%)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: -100,
            left: -100,
            width: 450,
            height: 450,
            borderRadius: 999,
            background: 'radial-gradient(circle, rgba(219, 39, 119, 0.2) 0%, transparent 70%)',
          }}
        />

        {/* Top Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', zIndex: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <div
              style={{
                width: 64,
                height: 64,
                borderRadius: 20,
                background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 50%, #db2777 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 8px 24px rgba(79, 70, 229, 0.4)',
              }}
            >
              <span style={{ fontSize: 36, fontWeight: 900, color: '#ffffff' }}>U</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: 38, fontWeight: 900, letterSpacing: -1 }}>UniConverter</span>
              <span style={{ fontSize: 14, color: '#a1a1aa', fontWeight: 600, letterSpacing: 2 }}>
                PRIVATE MULTIMEDIA WORKSTATION
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '10px 20px',
              borderRadius: 999,
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              fontSize: 15,
              fontWeight: 700,
              color: '#34d399',
            }}
          >
            🛡️ Zero Server Uploads
          </div>
        </div>

        {/* Main Center Pitch */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, zIndex: 10, maxWidth: 950 }}>
          <div
            style={{
              fontSize: 54,
              fontWeight: 900,
              lineHeight: 1.15,
              letterSpacing: -1.5,
              background: 'linear-gradient(to right, #ffffff, #e2e8f0, #cbd5e1)',
              backgroundClip: 'text',
              color: 'transparent',
            }}
          >
            Edit Video, Audio & PDF with Full Privacy in Your Browser
          </div>
          <div style={{ fontSize: 22, color: '#94a3b8', lineHeight: 1.4 }}>
            72 High-Performance Multimedia & Developer Tools • 100% In-Browser & Private.
            No sign-up required, no file size caps, free forever.
          </div>
        </div>

        {/* Bottom Credits & Badges */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: 24,
            borderTop: '1px solid rgba(255, 255, 255, 0.12)',
            zIndex: 10,
          }}
        >
          <div style={{ display: 'flex', gap: 24 }}>
            <span style={{ fontSize: 16, color: '#c084fc', fontWeight: 700 }}>🎬 21 Video Tools</span>
            <span style={{ fontSize: 16, color: '#fbbf24', fontWeight: 700 }}>🎵 12 Audio Tools</span>
            <span style={{ fontSize: 16, color: '#f43f5e', fontWeight: 700 }}>📄 17 PDF Tools</span>
            <span style={{ fontSize: 16, color: '#34d399', fontWeight: 700 }}>⚡ 12 Converters & Utils</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: '#ffffff' }}>
              Wildfoxy Studios
            </span>
            <span style={{ fontSize: 13, color: '#94a3b8' }}>
              Created by Sandy Javier Echevarria Montenegro
            </span>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
