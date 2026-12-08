import { ImageResponse } from 'next/og';
import { BrandMarkSvg } from '@/components/shared/brand-mark';
import { TOOLS } from '@/lib/tools-registry';

export const runtime = 'nodejs';
export const alt = 'UniConverter • Complete Private Multimedia Workstation';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
  const count = (c: string) => TOOLS.filter((t) => t.category === c).length;
  const stats = [
    { label: 'Video', value: count('video') },
    { label: 'Audio', value: count('audio') },
    { label: 'PDF', value: count('pdf') },
    { label: 'Converters', value: count('converters') },
    { label: 'Utilities', value: count('utilities') },
  ];

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 80px',
          background: '#0f0f0e',
          color: '#f6f5f2',
          fontFamily: 'Georgia, serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <BrandMarkSvg size={48} />
            <span style={{ fontSize: 28, fontFamily: 'sans-serif', fontWeight: 600, letterSpacing: -0.5 }}>UniConverter</span>
          </div>
          <span style={{ fontSize: 16, fontFamily: 'monospace', color: '#7b786f', letterSpacing: 2 }}>
            LOCAL-FIRST MEDIA WORKSTATION
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 980 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', fontSize: 84, lineHeight: 1.02, letterSpacing: -2 }}>
            <span>Edit video, audio and PDFs&nbsp;</span>
            <span style={{ color: '#ff8a5c', fontStyle: 'italic' }}>without uploading&nbsp;</span>
            <span>a single file.</span>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            paddingTop: 28,
            borderTop: '1px solid #2a2926',
            fontFamily: 'monospace',
          }}
        >
          <div style={{ display: 'flex', gap: 40 }}>
            {stats.map((s) => (
              <div key={s.label} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontSize: 13, color: '#7b786f', letterSpacing: 2 }}>{s.label.toUpperCase()}</span>
                <span style={{ fontSize: 30, color: '#f6f5f2' }}>{s.value}</span>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', fontFamily: 'sans-serif' }}>
            <span style={{ fontSize: 15, color: '#d9d7d0' }}>Wildfoxy Studios</span>
            <span style={{ fontSize: 13, color: '#7b786f' }}>Created by Sandy Javier Echevarria Montenegro</span>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
