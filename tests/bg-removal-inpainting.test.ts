import { describe, it, expect } from 'vitest';
import {
  getColorDistance,
  processBackgroundRemoval,
} from '@/lib/image/background-removal-engine';
import {
  inpaintImageData,
} from '@/lib/image/inpainting-engine';

// Helper: Creates a synthetic RGBA ImageData buffer for testing
function makeImageData(width: number, height: number, fill: [number, number, number, number]): ImageData {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = fill[0];
    data[i + 1] = fill[1];
    data[i + 2] = fill[2];
    data[i + 3] = fill[3];
  }
  return { width, height, data } as ImageData;
}

describe('Background Removal Engine', () => {
  describe('getColorDistance()', () => {
    it('returns 0 for identical colors', () => {
      expect(getColorDistance(255, 0, 0, 255, 0, 0)).toBe(0);
      expect(getColorDistance(0, 128, 255, 0, 128, 255)).toBe(0);
    });

    it('returns max perceptual distance for black vs white', () => {
      const dist = getColorDistance(0, 0, 0, 255, 255, 255);
      expect(dist).toBeGreaterThan(400);
    });

    it('perceptual weighting: green vs red vs blue differences have different distances', () => {
      const redGreenDist = getColorDistance(255, 0, 0, 0, 255, 0);
      const redBlueDist = getColorDistance(255, 0, 0, 0, 0, 255);
      // With redmean perceptual weighting, red-green and red-blue should differ
      expect(redGreenDist).not.toBeCloseTo(redBlueDist, 1);
    });

    it('returns positive distance for visually distinct colors', () => {
      const dist = getColorDistance(255, 0, 0, 0, 255, 0);
      expect(dist).toBeGreaterThan(0);
    });
  });

  describe('processBackgroundRemoval()', () => {
    it('removes solid white background with white mode (all pixels transparent)', () => {
      const imageData = makeImageData(4, 4, [255, 255, 255, 255]);
      const result = processBackgroundRemoval(imageData, {
        mode: 'white',
        tolerance: 30,
        feather: 0,
      });

      // All white pixels should become transparent
      for (let i = 3; i < result.data.length; i += 4) {
        expect(result.data[i]).toBe(0);
      }
    });

    it('removes solid black background with dark mode (all pixels transparent)', () => {
      const imageData = makeImageData(4, 4, [0, 0, 0, 255]);
      const result = processBackgroundRemoval(imageData, {
        mode: 'dark',
        tolerance: 30,
        feather: 0,
      });

      for (let i = 3; i < result.data.length; i += 4) {
        expect(result.data[i]).toBe(0);
      }
    });

    it('does not remove non-matching colors in white mode', () => {
      // A vivid red 4x4 image — should not be removed by white mode
      const imageData = makeImageData(4, 4, [220, 30, 30, 255]);
      const result = processBackgroundRemoval(imageData, {
        mode: 'white',
        tolerance: 20,
        feather: 0,
      });

      // Red pixels should stay opaque
      for (let i = 3; i < result.data.length; i += 4) {
        expect(result.data[i]).toBe(255);
      }
    });

    it('removes custom key color (chroma green) correctly', () => {
      const imageData = makeImageData(3, 3, [0, 255, 0, 255]); // pure green
      const result = processBackgroundRemoval(imageData, {
        mode: 'color',
        keyColor: { r: 0, g: 255, b: 0 },
        tolerance: 25,
        feather: 0,
      });

      for (let i = 3; i < result.data.length; i += 4) {
        expect(result.data[i]).toBe(0);
      }
    });

    it('applies feathering (gradual alpha) on boundary colors', () => {
      // Near-white (245,245,245) should have partial alpha with feathering active
      const imageData = makeImageData(1, 1, [245, 245, 245, 255]);
      // With tolerance=10, the near-white pixel is just outside the cut zone — feathering kicks in
      processBackgroundRemoval(imageData, {
        mode: 'white',
        tolerance: 5,
        feather: 40,
      });
      // Alpha should be less than 255 (feathered) or 0 (completely cut)
      expect(imageData.data[3]).toBeLessThan(255);
    });

    it('preserves pixel RGB values after background removal', () => {
      const imageData = makeImageData(4, 4, [220, 30, 30, 255]);
      const result = processBackgroundRemoval(imageData, {
        mode: 'white',
        tolerance: 20,
        feather: 0,
      });
      // RGB values should be unchanged, only alpha is modified
      expect(result.data[0]).toBe(220);
      expect(result.data[1]).toBe(30);
      expect(result.data[2]).toBe(30);
    });

    it('handles flood fill mode from top-left corner (all-white image)', () => {
      const imageData = makeImageData(4, 4, [255, 255, 255, 255]);
      const result = processBackgroundRemoval(imageData, {
        mode: 'flood',
        tolerance: 30,
        feather: 0,
        startX: 0,
        startY: 0,
      });
      // All pixels should be transparent (flooded from corner)
      for (let i = 3; i < result.data.length; i += 4) {
        expect(result.data[i]).toBe(0);
      }
    });
  });
});

describe('Inpainting Engine', () => {
  describe('inpaintImageData()', () => {
    it('returns the same image if mask is empty (no pixels to inpaint)', () => {
      const imageData = makeImageData(4, 4, [128, 64, 200, 255]);
      const mask = new Uint8Array(4 * 4); // all zeros = no inpaint
      const result = inpaintImageData(imageData, mask);

      // Without any mask, original pixels should be preserved
      expect(result.data[0]).toBe(128);
      expect(result.data[1]).toBe(64);
      expect(result.data[2]).toBe(200);
    });

    it('reconstructs a masked center pixel from its white boundary neighbors', () => {
      // 5x5 all-white image except center pixel (row 2, col 2) in the mask
      const imageData = makeImageData(5, 5, [255, 255, 255, 255]);
      const mask = new Uint8Array(5 * 5);
      mask[2 * 5 + 2] = 1; // Mark center pixel as target

      // Corrupt the center pixel before inpainting
      const centerIdx = (2 * 5 + 2) * 4;
      imageData.data[centerIdx] = 0;
      imageData.data[centerIdx + 1] = 0;
      imageData.data[centerIdx + 2] = 0;

      const result = inpaintImageData(imageData, mask, { radius: 2, iterations: 10 });

      // After diffusion inpainting from white neighbors, center pixel should be close to white
      expect(result.data[centerIdx]).toBeGreaterThan(200);
      expect(result.data[centerIdx + 1]).toBeGreaterThan(200);
      expect(result.data[centerIdx + 2]).toBeGreaterThan(200);
      expect(result.data[centerIdx + 3]).toBe(255); // Alpha must remain opaque
    });

    it('can handle a fully masked row (horizontal stripe)', () => {
      // All grey image with a dark horizontal stripe in row 2 masked for inpainting
      const imageData = makeImageData(6, 5, [180, 180, 180, 255]);
      const mask = new Uint8Array(6 * 5);

      // Mask all pixels in row 2
      for (let x = 0; x < 6; x++) {
        mask[2 * 6 + x] = 1;
        // Corrupt the row with black
        const idx = (2 * 6 + x) * 4;
        imageData.data[idx] = 0;
        imageData.data[idx + 1] = 0;
        imageData.data[idx + 2] = 0;
      }

      const result = inpaintImageData(imageData, mask, { radius: 3, iterations: 15 });

      // Inpainted pixels should be reconstructed close to grey (150+)
      for (let x = 0; x < 6; x++) {
        const idx = (2 * 6 + x) * 4;
        expect(result.data[idx]).toBeGreaterThan(100);
        expect(result.data[idx + 3]).toBe(255);
      }
    });

    it('marks inpainted pixels as fully opaque', () => {
      const imageData = makeImageData(3, 3, [100, 150, 200, 255]);
      const mask = new Uint8Array(9);
      mask[4] = 1; // Center pixel

      const result = inpaintImageData(imageData, mask, { radius: 2, iterations: 5 });
      const centerIdx = 4 * 4;
      expect(result.data[centerIdx + 3]).toBe(255);
    });

    it('does not modify pixels outside the inpaint mask', () => {
      const imageData = makeImageData(4, 4, [50, 100, 150, 255]);
      const mask = new Uint8Array(4 * 4);
      mask[5] = 1; // Only pixel at index 5 is masked

      const result = inpaintImageData(imageData, mask, { radius: 1, iterations: 3 });

      // Pixel at index 0 (top-left corner) is NOT in mask, should keep original R
      expect(result.data[0]).toBe(50);
      expect(result.data[1]).toBe(100);
      expect(result.data[2]).toBe(150);
    });
  });
});
