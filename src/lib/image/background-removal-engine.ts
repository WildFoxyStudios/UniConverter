/**
 * Professional Image Background Removal Engine
 * 100% Client-Side Color Keying, Luminance Keying, Flood Fill & Edge Feathering
 */

export interface BackgroundRemovalOptions {
  mode: 'color' | 'white' | 'dark' | 'flood';
  keyColor?: { r: number; g: number; b: number };
  tolerance: number; // 0 to 100
  feather: number;   // 0 to 10 pixels
  startX?: number;   // for flood fill (0 to 1 normalized)
  startY?: number;
}

/**
 * Calculates Euclidean color distance in RGB space
 */
export function getColorDistance(
  r1: number, g1: number, b1: number,
  r2: number, g2: number, b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  // Perceptual color weighting (redmean approximation)
  const rmean = (r1 + r2) / 2;
  return Math.sqrt(
    (2 + rmean / 256) * dr * dr +
    4 * dg * dg +
    (2 + (255 - rmean) / 256) * db * db
  );
}

/**
 * Removes background from an ImageData buffer using configurable color/edge keying
 */
export function processBackgroundRemoval(
  imageData: ImageData,
  options: BackgroundRemovalOptions
): ImageData {
  const { width, height, data } = imageData;
  const totalPixels = width * height;

  const targetColor = options.keyColor || (
    options.mode === 'white' ? { r: 255, g: 255, b: 255 } :
    options.mode === 'dark' ? { r: 0, g: 0, b: 0 } :
    { r: 255, g: 255, b: 255 }
  );

  // Normalized max distance in redmean space is approx ~765
  const maxDistance = 765;
  const threshold = (options.tolerance / 100) * maxDistance;
  const featherRange = Math.max(1, (options.feather / 100) * maxDistance * 0.5);

  if (options.mode === 'flood') {
    // 4-Way Connected Flood Fill from seed pixel
    const sx = Math.min(width - 1, Math.max(0, Math.round((options.startX ?? 0) * width)));
    const sy = Math.min(height - 1, Math.max(0, Math.round((options.startY ?? 0) * height)));
    const startIdx = (sy * width + sx) * 4;

    const seedR = data[startIdx];
    const seedG = data[startIdx + 1];
    const seedB = data[startIdx + 2];

    const visited = new Uint8Array(totalPixels);
    const queue = new Int32Array(totalPixels);
    let head = 0;
    let tail = 0;

    const startPos = sy * width + sx;
    queue[tail++] = startPos;
    visited[startPos] = 1;

    while (head < tail) {
      const pos = queue[head++];
      const px = pos % width;
      const py = Math.floor(pos / width);
      const idx = pos * 4;

      data[idx + 3] = 0; // Transparent

      // Neighbors (Left, Right, Up, Down)
      const neighbors = [
        px > 0 ? pos - 1 : -1,
        px < width - 1 ? pos + 1 : -1,
        py > 0 ? pos - width : -1,
        py < height - 1 ? pos + width : -1,
      ];

      for (let n = 0; n < 4; n++) {
        const nextPos = neighbors[n];
        if (nextPos >= 0 && visited[nextPos] === 0) {
          visited[nextPos] = 1;
          const nextIdx = nextPos * 4;
          const dist = getColorDistance(
            seedR, seedG, seedB,
            data[nextIdx], data[nextIdx + 1], data[nextIdx + 2]
          );

          if (dist <= threshold) {
            queue[tail++] = nextPos;
          }
        }
      }
    }
  } else {
    // Global Color Keying with smooth alpha ramp (feathering)
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      const dist = getColorDistance(r, g, b, targetColor.r, targetColor.g, targetColor.b);

      if (dist <= threshold) {
        // Complete cut
        data[i + 3] = 0;
      } else if (dist < threshold + featherRange) {
        // Smooth alpha edge transition
        const alphaFactor = (dist - threshold) / featherRange;
        data[i + 3] = Math.round(data[i + 3] * alphaFactor);
      }
    }
  }

  return imageData;
}

/**
 * Removes background from an image file/blob and returns transparent PNG Blob
 */
export async function removeImageBackground(
  imageFile: File | Blob,
  options: BackgroundRemovalOptions
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(imageFile);
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return reject(new Error('Canvas 2D unavailable'));
      }

      ctx.drawImage(img, 0, 0);
      const rawImage = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const processed = processBackgroundRemoval(rawImage, options);

      ctx.putImageData(processed, 0, 0);
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to generate PNG blob'));
        },
        'image/png'
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image for background removal'));
    };

    img.src = url;
  });
}
