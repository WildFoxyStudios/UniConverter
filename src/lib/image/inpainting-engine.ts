/**
 * Professional Image Inpainting & Watermark Removal Engine
 * Fast Navier-Stokes / Telea Partial Differential Diffusion Algorithm
 * Reconstructs damaged, covered or watermarked image regions from surrounding boundary pixels
 */

export interface InpaintMaskBox {
  x: number;      // normalized 0..1 or pixel coordinates
  y: number;
  width: number;
  height: number;
}

export interface InpaintOptions {
  radius?: number;     // neighborhood search radius, default 4
  iterations?: number; // diffusion iterations, default 20
}

/**
 * Executes iterative partial differential inpainting on an ImageData buffer
 * Given a binary mask (1 = inpaint target, 0 = known good pixel)
 */
export function inpaintImageData(
  image: ImageData,
  mask: Uint8Array,
  options: InpaintOptions = {}
): ImageData {
  const { width, height, data } = image;
  const radius = options.radius ?? 4;
  const iterations = options.iterations ?? 20;

  // Work arrays for R, G, B
  const r = new Float32Array(width * height);
  const g = new Float32Array(width * height);
  const b = new Float32Array(width * height);

  for (let i = 0; i < width * height; i++) {
    const idx = i * 4;
    r[i] = data[idx];
    g[i] = data[idx + 1];
    b[i] = data[idx + 2];
  }

  // Pre-calculate boundary pixel list
  const targets: number[] = [];
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] === 1) targets.push(i);
  }

  if (targets.length === 0) return image;

  // Iterative texture & gradient diffusion (harmonic inpainting)
  for (let iter = 0; iter < iterations; iter++) {
    for (let t = 0; t < targets.length; t++) {
      const idx = targets[t];
      const px = idx % width;
      const py = Math.floor(idx / width);

      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let totalWeight = 0;

      // Sample local neighborhood window
      for (let dy = -radius; dy <= radius; dy++) {
        const ny = py + dy;
        if (ny < 0 || ny >= height) continue;

        for (let dx = -radius; dx <= radius; dx++) {
          const nx = px + dx;
          if (nx < 0 || nx >= width) continue;

          const nIdx = ny * width + nx;
          const distSq = dx * dx + dy * dy;
          if (distSq === 0 || distSq > radius * radius) continue;

          // Weight inversely by Euclidean distance
          const weight = 1 / Math.sqrt(distSq);

          // Known pixels have higher weight than iterative inpaint estimates
          const confidence = mask[nIdx] === 0 ? 2.0 : 0.8;
          const w = weight * confidence;

          sumR += r[nIdx] * w;
          sumG += g[nIdx] * w;
          sumB += b[nIdx] * w;
          totalWeight += w;
        }
      }

      if (totalWeight > 0) {
        r[idx] = sumR / totalWeight;
        g[idx] = sumG / totalWeight;
        b[idx] = sumB / totalWeight;
      }
    }
  }

  // Write diffused pixel values back to target mask
  for (let t = 0; t < targets.length; t++) {
    const idx = targets[t];
    const byteIdx = idx * 4;
    data[byteIdx] = Math.min(255, Math.max(0, Math.round(r[idx])));
    data[byteIdx + 1] = Math.min(255, Math.max(0, Math.round(g[idx])));
    data[byteIdx + 2] = Math.min(255, Math.max(0, Math.round(b[idx])));
    data[byteIdx + 3] = 255;
  }

  return image;
}

/**
 * Removes a watermark or object from an image given bounding box regions or custom mask
 */
export async function removeImageWatermark(
  imageFile: File | Blob,
  boxes: InpaintMaskBox[],
  options: InpaintOptions = {}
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
      if (!ctx) return reject(new Error('Canvas 2D unavailable'));

      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const mask = new Uint8Array(canvas.width * canvas.height);

      // Rasterize bounding boxes into mask
      boxes.forEach((box) => {
        const bX = Math.round(box.x <= 1 ? box.x * canvas.width : box.x);
        const bY = Math.round(box.y <= 1 ? box.y * canvas.height : box.y);
        const bW = Math.round(box.width <= 1 ? box.width * canvas.width : box.width);
        const bH = Math.round(box.height <= 1 ? box.height * canvas.height : box.height);

        const xMin = Math.max(0, bX);
        const yMin = Math.max(0, bY);
        const xMax = Math.min(canvas.width, bX + bW);
        const yMax = Math.min(canvas.height, bY + bH);

        for (let y = yMin; y < yMax; y++) {
          for (let x = xMin; x < xMax; x++) {
            mask[y * canvas.width + x] = 1;
          }
        }
      });

      const inpainted = inpaintImageData(imageData, mask, options);
      ctx.putImageData(inpainted, 0, 0);

      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to generate inpainted image'));
        },
        'image/png',
        0.98
      );
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image for watermark removal'));
    };

    img.src = url;
  });
}
