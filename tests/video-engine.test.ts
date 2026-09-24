import { describe, it, expect } from 'vitest';

describe('Video Engine Coordinates and Geometry Suite', () => {
  it('should correctly calculate aspect ratio and swapped dimensions on rotation', () => {
    const originalWidth = 1920;
    const originalHeight = 1080;
    const aspectRatio = originalWidth / originalHeight;
    expect(aspectRatio).toBeCloseTo(1.777, 2);

    // Rotation tests
    const calcDimensions = (w: number, h: number, rot: number) => {
      const isSwapped = rot === 90 || rot === 270;
      return {
        width: isSwapped ? h : w,
        height: isSwapped ? w : h,
      };
    };

    expect(calcDimensions(originalWidth, originalHeight, 0)).toEqual({ width: 1920, height: 1080 });
    expect(calcDimensions(originalWidth, originalHeight, 90)).toEqual({ width: 1080, height: 1920 });
    expect(calcDimensions(originalWidth, originalHeight, 180)).toEqual({ width: 1920, height: 1080 });
    expect(calcDimensions(originalWidth, originalHeight, 270)).toEqual({ width: 1080, height: 1920 });
  });

  it('should correctly normalize crop coordinates against original frame', () => {
    const frameW = 1280;
    const frameH = 720;

    const normalizedCrop = { x: 0.1, y: 0.2, width: 0.8, height: 0.6 };

    const cropX = normalizedCrop.x * frameW;
    const cropY = normalizedCrop.y * frameH;
    const cropW = normalizedCrop.width * frameW;
    const cropH = normalizedCrop.height * frameH;

    expect(cropX).toBe(128);
    expect(cropY).toBe(144);
    expect(cropW).toBe(1024);
    expect(cropH).toBe(432);

    // Canvas size should match cropW x cropH rounded to even integers
    const evenW = cropW % 2 === 0 ? cropW : cropW + 1;
    const evenH = cropH % 2 === 0 ? cropH : cropH + 1;
    expect(evenW % 2).toBe(0);
    expect(evenH % 2).toBe(0);
  });

  it('should correctly calculate image watermark placement coordinates', () => {
    const canvasWidth = 1920;
    const canvasHeight = 1080;
    const imageScale = 0.2; // 20% width = 384px
    const imgAspect = 2.0; // 2:1 aspect ratio

    const w = imageScale;
    const h = imageScale / imgAspect; // 0.1 height

    // Test top-right position
    const trX = (0.95 - w) * canvasWidth;
    const trY = 0.05 * canvasHeight;
    expect(trX).toBeCloseTo(1440, 0);
    expect(trY).toBeCloseTo(54, 0);

    // Test bottom-right position
    const brX = (0.95 - w) * canvasWidth;
    const brY = (0.95 - h) * canvasHeight;
    expect(brX).toBeCloseTo(1440, 0);
    expect(brY).toBeCloseTo(918, 0);

    // Test center position
    const cX = (0.5 - w / 2) * canvasWidth;
    const cY = (0.5 - h / 2) * canvasHeight;
    expect(cX).toBeCloseTo(768, 0);
    expect(cY).toBeCloseTo(486, 0);
  });

  it('should calculate logo blur mask pixelation bounds correctly', () => {
    const canvasW = 1280;
    const canvasH = 720;
    const blurBox = { x: 0.75, y: 0.05, width: 0.2, height: 0.12 };

    const bX = Math.round(blurBox.x * canvasW);
    const bY = Math.round(blurBox.y * canvasH);
    const bW = Math.round(blurBox.width * canvasW);
    const bH = Math.round(blurBox.height * canvasH);

    expect(bX).toBe(960);
    expect(bY).toBe(36);
    expect(bW).toBe(256);
    expect(bH).toBe(86);

    // Downsampled mosaic tile resolution
    const sampleW = Math.max(1, Math.round(bW / 12));
    const sampleH = Math.max(1, Math.round(bH / 12));
    expect(sampleW).toBe(21);
    expect(sampleH).toBe(7);
  });
});
