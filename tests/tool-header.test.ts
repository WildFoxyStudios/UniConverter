import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { TOOLS } from '@/lib/tools-registry';

describe('Tool pages', () => {
  const pages = (fs.readdirSync('src/app', { recursive: true }) as string[])
    .filter((f) => f.endsWith('page.tsx'))
    .map((f) => path.join('src/app', f));
  const ids = new Set(TOOLS.map((t) => t.id));

  it('every ToolHeader points at a real registry id', () => {
    const missing: string[] = [];
    for (const page of pages) {
      const src = fs.readFileSync(path.resolve(process.cwd(), page), 'utf-8');
      for (const m of src.matchAll(/currentToolId="([^"]+)"/g)) {
        if (!ids.has(m[1])) missing.push(`${page}: ${m[1]}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('no tool uses blocking window.alert()', () => {
    const offenders = pages.filter((page) =>
      /\balert\(/.test(fs.readFileSync(path.resolve(process.cwd(), page), 'utf-8'))
    );
    expect(offenders).toEqual([]);
  });
});
