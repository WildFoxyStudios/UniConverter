import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import manifest from '@/app/manifest';
import {
  addHistoryEntry,
  getHistoryEntries,
  clearHistory,
  deleteHistoryEntry,
  getHistoryStats,
} from '@/lib/history';
import {
  saveTransferPayload,
  getTransferPayload,
  clearTransferPayload,
} from '@/lib/transfer-bridge';

describe('UniConverter Advanced Features Suite', () => {
  describe('Branding, Favicons and PWA Static Assets', () => {
    const publicDir = path.resolve(process.cwd(), 'public');

    it('has official high-resolution vector icon (public/icon.svg)', () => {
      const svgPath = path.join(publicDir, 'icon.svg');
      expect(fs.existsSync(svgPath)).toBe(true);
      const content = fs.readFileSync(svgPath, 'utf-8');
      expect(content).toContain('<svg');
      expect(content).toContain('viewBox');
      expect(content).toContain('#4f46e5'); // UniConverter brand purple
    });

    it('has valid favicon.ico in public directory', () => {
      const icoPath = path.join(publicDir, 'favicon.ico');
      expect(fs.existsSync(icoPath)).toBe(true);
      const stat = fs.statSync(icoPath);
      expect(stat.size).toBeGreaterThan(100);
    });

    it('has PWA 192x192 and 512x512 icons for installability', () => {
      const p192 = path.join(publicDir, 'icon-192.png');
      const p512 = path.join(publicDir, 'icon-512.png');
      const pDefault = path.join(publicDir, 'icon.png');

      expect(fs.existsSync(p192)).toBe(true);
      expect(fs.existsSync(p512)).toBe(true);
      expect(fs.existsSync(pDefault)).toBe(true);
    });

    it('has offline Service Worker (public/sw.js)', () => {
      const swPath = path.join(publicDir, 'sw.js');
      expect(fs.existsSync(swPath)).toBe(true);
      const content = fs.readFileSync(swPath, 'utf-8');
      expect(content).toContain('uniconverter');
      expect(content).toContain('Sandy Javier Echevarria Montenegro');
      expect(content).toContain('Wildfoxy Studios');
      expect(content).toContain('addEventListener(\'fetch\'');
    });

    it('manifest includes complete icon set and standalone multimedia categories', () => {
      const m = manifest();
      expect(m.name).toContain('UniConverter');
      expect(m.short_name).toBe('UniConverter');
      expect(m.categories).toContain('multimedia');
      expect(m.categories).toContain('utilities');
      expect(m.categories).toContain('productivity');
      expect(m.icons?.length).toBeGreaterThanOrEqual(4);

      const has192 = m.icons?.some((i) => i.sizes === '192x192');
      const has512 = m.icons?.some((i) => i.sizes === '512x512');
      const hasSvg = m.icons?.some((i) => i.type === 'image/svg+xml');

      expect(has192).toBe(true);
      expect(has512).toBe(true);
      expect(hasSvg).toBe(true);
    });
  });

  describe('Private Client-Side Local History', () => {
    // Mock localStorage in Node environment if missing
    let store: Record<string, string> = {};

    beforeEach(() => {
      store = {};
      global.localStorage = {
        getItem: (k: string) => store[k] || null,
        setItem: (k: string, v: string) => {
          store[k] = v;
        },
        removeItem: (k: string) => {
          delete store[k];
        },
        clear: () => {
          store = {};
        },
        length: 0,
        key: () => null,
      };
      if (typeof window !== 'undefined') {
        window.dispatchEvent = () => true;
      }
    });

    it('stores and retrieves history entries without server transmission', () => {
      clearHistory();
      expect(getHistoryEntries()).toHaveLength(0);

      const entry = addHistoryEntry({
        toolId: 'video-trim',
        toolName: 'Trim Video',
        toolNameEs: 'Recortar Video',
        category: 'video',
        fileName: 'vacation.mp4',
        originalSize: 10485760, // 10 MB
        resultSize: 5242880, // 5 MB
        path: '/video/trim',
      });

      expect(entry.id).toBeDefined();
      expect(entry.timestamp).toBeGreaterThan(0);

      const items = getHistoryEntries();
      expect(items).toHaveLength(1);
      expect(items[0].fileName).toBe('vacation.mp4');
      expect(items[0].toolName).toBe('Trim Video');
    });

    it('calculates total processed bytes and savings accurately', () => {
      addHistoryEntry({
        toolId: 'pdf-compress',
        toolName: 'Compress PDF',
        toolNameEs: 'Comprimir PDF',
        category: 'pdf',
        fileName: 'report.pdf',
        originalSize: 4000,
        resultSize: 1000,
        path: '/pdf/compress',
      });

      addHistoryEntry({
        toolId: 'audio-cutter',
        toolName: 'Audio Cutter',
        toolNameEs: 'Cortador de Audio',
        category: 'audio',
        fileName: 'song.mp3',
        originalSize: 2000,
        resultSize: 1500,
        path: '/audio/cutter',
      });

      const stats = getHistoryStats();
      expect(stats.totalFiles).toBe(2);
      expect(stats.totalBytesProcessed).toBe(2500); // 1000 + 1500
      expect(stats.totalBytesSaved).toBe(3500); // (4000 - 1000) + (2000 - 1500)
    });

    it('deletes individual entries and clears whole history', () => {
      const e1 = addHistoryEntry({
        toolId: 'hash',
        toolName: 'Hash Generator',
        toolNameEs: 'Generador de Hash',
        category: 'utilities',
        fileName: 'data.txt',
        resultSize: 100,
        path: '/utilities/hash',
      });

      expect(getHistoryEntries()).toHaveLength(1);
      deleteHistoryEntry(e1.id);
      expect(getHistoryEntries()).toHaveLength(0);
    });
  });

  describe('Chained Pipeline Transfer Bridge', () => {
    beforeEach(() => {
      clearTransferPayload();
    });

    it('stores and retrieves in-memory file payload seamlessly between tools', () => {
      // Mock File in node environment if needed
      const testBlob = new Blob(['sample-data'], { type: 'text/plain' });
      saveTransferPayload(testBlob, 'test-file.txt', 'source-tool');

      const retrieved = getTransferPayload();
      expect(retrieved).not.toBeNull();
      expect(retrieved?.sourceToolId).toBe('source-tool');
      expect(retrieved?.file.name).toBe('test-file.txt');

      clearTransferPayload();
      expect(getTransferPayload()).toBeNull();
    });
  });
});
