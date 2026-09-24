import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

describe('App shell resilience', () => {
  it('ships root error and loading App Router conventions', () => {
    expect(fs.existsSync(path.resolve(__dirname, '../src/app/error.tsx'))).toBe(true);
    expect(fs.existsSync(path.resolve(__dirname, '../src/app/loading.tsx'))).toBe(true);
  });
});
