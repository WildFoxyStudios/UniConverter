import { describe, expect, it } from 'vitest';
import { buildContentSecurityPolicy } from '@/lib/security/content-security-policy';

describe('Content Security Policy', () => {
  it('permits eval only for the development runtime', () => {
    expect(buildContentSecurityPolicy('development')).toContain("'unsafe-eval'");
    expect(buildContentSecurityPolicy('production')).not.toContain("'unsafe-eval'");
  });
});
