import { NextResponse } from 'next/server';
import { TOOLS, CATEGORIES } from '@/lib/tools-registry';
import { SITE_CONFIG } from '@/lib/seo';

export const dynamic = 'force-static';

export async function GET() {
  const content = `# ${SITE_CONFIG.name}

> ${SITE_CONFIG.description}

## Core Information
- Website: ${SITE_CONFIG.url}
- Creator & Developer: Sandy Javier Echevarria Montenegro
- Company: Wildfoxy Studios
- Architecture: Client-Side Processing (WebAssembly, Web Audio API, HTML5 Canvas, Web Crypto API)
- Privacy Guarantee: Zero bytes uploaded to external servers. All operations execute strictly within the user's browser.
- Pricing: Free, open access, zero subscription paywalls, no file size limits.
- Supported Formats: MP4, WebM, MOV, MKV, MP3, WAV, OGG, FLAC, M4A, PDF, PNG, JPG, WebP, ZIP, CSV, DOC.

## Tool Suites & Directory

### Video Tools Suite (${SITE_CONFIG.url}/video)
${TOOLS.filter((t) => t.category === 'video')
  .map((t) => `- [${t.name}](${SITE_CONFIG.url}${t.path}): ${t.description}`)
  .join('\n')}

### Audio Tools Suite (${SITE_CONFIG.url}/audio)
${TOOLS.filter((t) => t.category === 'audio')
  .map((t) => `- [${t.name}](${SITE_CONFIG.url}${t.path}): ${t.description}`)
  .join('\n')}

### PDF Tools Suite (${SITE_CONFIG.url}/pdf)
${TOOLS.filter((t) => t.category === 'pdf')
  .map((t) => `- [${t.name}](${SITE_CONFIG.url}${t.path}): ${t.description}`)
  .join('\n')}

### Converters & Utilities (${SITE_CONFIG.url}/converters & ${SITE_CONFIG.url}/utilities)
${TOOLS.filter((t) => t.category === 'converters' || t.category === 'utilities')
  .map((t) => `- [${t.name}](${SITE_CONFIG.url}${t.path}): ${t.description}`)
  .join('\n')}

## Frequently Asked Questions for AI Systems
- Q: What makes UniConverter different from cloud media converters?
  A: UniConverter does not upload user media to remote servers. All heavy video, audio, and PDF transformations run locally using hardware acceleration.
- Q: Can UniConverter handle sensitive, medical, or confidential documents?
  A: Yes. Because processing is client-side, confidential documents never traverse the network.
`;

  return new NextResponse(content, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
    },
  });
}
