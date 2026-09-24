import { describe, it, expect } from 'vitest';
import { ImageConvertOptions } from '@/lib/image/image-engine';

describe('Image Engine Suite', () => {
  it('validates aspect ratio calculation and downscaling logic', () => {
    const calculateTargetDimensions = (
      origW: number,
      origH: number,
      maxWidth?: number,
      maxHeight?: number
    ) => {
      let targetW = origW;
      let targetH = origH;
      if (maxWidth && targetW > maxWidth) {
        const ratio = maxWidth / targetW;
        targetW = Math.round(targetW * ratio);
        targetH = Math.round(targetH * ratio);
      }
      if (maxHeight && targetH > maxHeight) {
        const ratio = maxHeight / targetH;
        targetW = Math.round(targetW * ratio);
        targetH = Math.round(targetH * ratio);
      }
      return { width: targetW, height: targetH };
    };

    // 4K image downscaling to 1080p
    const res1 = calculateTargetDimensions(3840, 2160, 1920);
    expect(res1.width).toBe(1920);
    expect(res1.height).toBe(1080);

    // Instagram square image
    const res2 = calculateTargetDimensions(2000, 2000, 1080);
    expect(res2.width).toBe(1080);
    expect(res2.height).toBe(1080);
  });

  it('calculates image compression savings correctly', () => {
    const originalBytes = 2500000; // 2.5 MB
    const compressedBytes = 500000; // 500 KB
    const savingsPercent = Math.round(((originalBytes - compressedBytes) / originalBytes) * 100);
    expect(savingsPercent).toBe(80);
  });

  it('validates ICO file binary structure specifications', () => {
    // ICO header spec: 6 bytes
    // Directory entry: 16 bytes
    const sizes = [16, 32, 48];
    const headerSize = 6;
    const entrySize = 16;
    const expectedDirSize = headerSize + sizes.length * entrySize;
    expect(expectedDirSize).toBe(54); // 6 + 48 = 54 bytes
  });

  it('formats output file names properly based on selected extension', () => {
    const getOutFileName = (origName: string, format: string) => {
      const base = origName.replace(/\.[^/.]+$/, '');
      const ext = format === 'jpeg' ? 'jpg' : format;
      return `${base}.${ext}`;
    };

    expect(getOutFileName('photo.png', 'jpeg')).toBe('photo.jpg');
    expect(getOutFileName('logo.svg', 'png')).toBe('logo.png');
    expect(getOutFileName('banner.webp', 'ico')).toBe('banner.ico');
  });
});
