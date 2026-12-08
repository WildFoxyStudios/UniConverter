import { describe, expect, it } from 'vitest';
import { buildContentSecurityPolicy } from '@/lib/security/content-security-policy';

describe('Content Security Policy', () => {
  it('permits eval only for the development runtime', () => {
    expect(buildContentSecurityPolicy('development')).toContain("'unsafe-eval'");
    expect(buildContentSecurityPolicy('production')).not.toContain("'unsafe-eval'");
  });

  it('allows Vercel Analytics: same-origin in production, debug host only in development', () => {
    const prod = buildContentSecurityPolicy('production');
    expect(prod).toContain("script-src 'self'");
    expect(prod).toContain("connect-src 'self'");
    expect(prod).not.toContain('va.vercel-scripts.com');
    expect(buildContentSecurityPolicy('development')).toContain('https://va.vercel-scripts.com');
  });
});
