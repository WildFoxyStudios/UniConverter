import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { TOOLS } from '@/lib/tools-registry';

describe('Application Routes Integrity Audit', () => {
  it('every tool in the registry must correspond to an existing Next.js page.tsx', () => {
    const missingRoutes: string[] = [];

    TOOLS.forEach((tool) => {
      // e.g. /video/editor -> src/app/video/editor/page.tsx
      const relativePath = tool.path.replace(/^\//, '');
      const pagePath = path.resolve(__dirname, '../src/app', relativePath, 'page.tsx');
      if (!fs.existsSync(pagePath)) {
        missingRoutes.push(`${tool.id}: ${tool.path} -> ${pagePath}`);
      }
    });

    expect(missingRoutes).toEqual([]);
  });

  it('all 5 category landing pages must exist', () => {
    const categories = ['video', 'audio', 'pdf', 'converters', 'utilities'];
    categories.forEach((cat) => {
      const pagePath = path.resolve(__dirname, '../src/app', cat, 'page.tsx');
      expect(fs.existsSync(pagePath), `Landing page for ${cat} should exist`).toBe(true);
    });
  });
});
