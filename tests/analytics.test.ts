import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { stripUrlDetails } from '@/components/analytics/VercelAnalytics';

describe('Vercel Analytics', () => {
  it('is mounted in the root layout', () => {
    const layout = fs.readFileSync(path.resolve(process.cwd(), 'src/app/layout.tsx'), 'utf-8');
    expect(layout).toContain('<VercelAnalytics />');
  });

  it('strips query strings and hashes before sending', () => {
    const out = stripUrlDetails({ type: 'pageview', url: 'https://example.com/pdf/merge?file=secret.pdf#x' });
    expect(out?.url).toBe('https://example.com/pdf/merge');
  });
});
