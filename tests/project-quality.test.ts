import fs from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

describe('Local quality gate', () => {
  it('provides a local verify script', () => {
    const packageJson = JSON.parse(
      fs.readFileSync(path.resolve(__dirname, '../package.json'), 'utf8'),
    ) as { scripts: Record<string, string> };

    expect(packageJson.scripts.verify).toBe('npm run lint && npm test && npm run build');
  });

  it('provides the browser test command', () => {
    const packageJson = JSON.parse(
      fs.readFileSync(path.resolve(__dirname, '../package.json'), 'utf8'),
    ) as { scripts: Record<string, string> };

    expect(packageJson.scripts['test:e2e']).toBe('playwright test');
  });
});
