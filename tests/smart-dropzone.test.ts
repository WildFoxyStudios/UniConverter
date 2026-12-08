import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

describe('SmartDropzone accessibility contract', () => {
  it('exposes keyboard upload semantics', () => {
    const source = fs.readFileSync(
      path.resolve(__dirname, '../src/components/shared/SmartDropzone.tsx'),
      'utf8',
    );

    expect(source).toContain('role="button"');
    expect(source).toContain('onKeyDown={onKeyDown}');
    // The accessible name comes from the visible title and hint text, so it
    // matches what sighted voice-control users read (WCAG 2.5.3).
    expect(source).not.toContain('aria-label={displayTitle}');
  });
});
