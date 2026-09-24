import { describe, expect, it } from 'vitest';
import nextConfig from '../next.config';

type HeaderRule = {
  source: string;
  headers: Array<{ key: string; value: string }>;
};

type ConfigWithHeaders = typeof nextConfig & {
  headers: () => Promise<HeaderRule[]>;
};

describe('Security headers', () => {
  it('allows Playwright to load development assets from its loopback host', () => {
    expect(nextConfig.allowedDevOrigins).toContain('127.0.0.1');
  });

  it('defines defensive headers for every route', async () => {
    const rules = await (nextConfig as ConfigWithHeaders).headers();
    const headers = new Map(rules[0].headers.map(({ key, value }) => [key, value]));

    expect(rules[0].source).toBe('/:path*');
    expect(headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(headers.get('X-Frame-Options')).toBe('DENY');
    expect(headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(headers.get('Content-Security-Policy')).toContain("object-src 'none'");
  });
});
