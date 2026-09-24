// High-performance client-side Image processing engine using Canvas 2D and Web APIs

export interface ImageConvertOptions {
  format: 'png' | 'jpeg' | 'webp' | 'bmp' | 'ico' | 'avif';
  quality?: number; // 0.1 to 1.0
  maxWidth?: number;
  maxHeight?: number;
  maintainAspectRatio?: boolean;
  backgroundColor?: string; // e.g. '#ffffff' for JPEG/BMP transparent backgrounds
}

export interface ImageConvertResult {
  blob: Blob;
  format: string;
  width: number;
  height: number;
  fileName: string;
}

/**
 * Loads any File or Blob into an HTMLImageElement using object URLs
 */
export function loadImageElement(file: File | Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.src = url;
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image file.'));
    };
  });
}

/**
 * Creates a Windows-standard .ICO file containing PNG data
 */
export async function createIcoFromCanvas(canvas: HTMLCanvasElement): Promise<Blob> {
  // Generate 16x16, 32x32, and 48x48 icon sizes
  const sizes = [16, 32, 48];
  const pngBlobs: { size: number; buffer: ArrayBuffer }[] = [];

  for (const s of sizes) {
    const offCanvas = document.createElement('canvas');
    offCanvas.width = s;
    offCanvas.height = s;
    const offCtx = offCanvas.getContext('2d');
    if (offCtx) {
      offCtx.imageSmoothingEnabled = true;
      offCtx.imageSmoothingQuality = 'high';
      offCtx.drawImage(canvas, 0, 0, s, s);
      const b = await new Promise<Blob>((res) => offCanvas.toBlob((blob) => res(blob || new Blob()), 'image/png'));
      const buffer = await b.arrayBuffer();
      pngBlobs.push({ size: s, buffer });
    }
  }

  // Calculate ICO file size
  // Header: 6 bytes
  // Directory entries: 16 bytes per image
  const headerSize = 6;
  const dirEntrySize = 16;
  const numImages = pngBlobs.length;
  let totalDataSize = 0;
  for (const img of pngBlobs) {
    totalDataSize += img.buffer.byteLength;
  }

  const icoBuffer = new ArrayBuffer(headerSize + numImages * dirEntrySize + totalDataSize);
  const view = new DataView(icoBuffer);

  // ICONDIR Header
  view.setUint16(0, 0, true); // Reserved
  view.setUint16(2, 1, true); // Type 1 = ICO
  view.setUint16(4, numImages, true); // Image count

  let currentOffset = headerSize + numImages * dirEntrySize;
  let entryIndex = 0;

  for (const img of pngBlobs) {
    const entryOffset = headerSize + entryIndex * dirEntrySize;
    view.setUint8(entryOffset + 0, img.size === 256 ? 0 : img.size); // Width
    view.setUint8(entryOffset + 1, img.size === 256 ? 0 : img.size); // Height
    view.setUint8(entryOffset + 2, 0); // Color count
    view.setUint8(entryOffset + 3, 0); // Reserved
    view.setUint16(entryOffset + 4, 1, true); // Color planes
    view.setUint16(entryOffset + 6, 32, true); // Bits per pixel
    view.setUint32(entryOffset + 8, img.buffer.byteLength, true); // Image data size
    view.setUint32(entryOffset + 12, currentOffset, true); // Offset

    // Write image data
    new Uint8Array(icoBuffer, currentOffset, img.buffer.byteLength).set(new Uint8Array(img.buffer));
    currentOffset += img.buffer.byteLength;
    entryIndex++;
  }

  return new Blob([icoBuffer], { type: 'image/x-icon' });
}

/**
 * Universal client-side image converter
 */
export async function convertImage(
  file: File | Blob,
  fileName: string,
  options: ImageConvertOptions
): Promise<ImageConvertResult> {
  const img = await loadImageElement(file);

  let targetWidth = img.naturalWidth || img.width;
  let targetHeight = img.naturalHeight || img.height;

  if (options.maxWidth && targetWidth > options.maxWidth) {
    if (options.maintainAspectRatio !== false) {
      const ratio = options.maxWidth / targetWidth;
      targetWidth = Math.round(targetWidth * ratio);
      targetHeight = Math.round(targetHeight * ratio);
    } else {
      targetWidth = options.maxWidth;
    }
  }

  if (options.maxHeight && targetHeight > options.maxHeight) {
    if (options.maintainAspectRatio !== false) {
      const ratio = options.maxHeight / targetHeight;
      targetWidth = Math.round(targetWidth * ratio);
      targetHeight = Math.round(targetHeight * ratio);
    } else {
      targetHeight = options.maxHeight;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, targetWidth);
  canvas.height = Math.max(1, targetHeight);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // Handle transparency background fill if needed
  if (options.format === 'jpeg' || options.format === 'bmp' || options.backgroundColor) {
    ctx.fillStyle = options.backgroundColor || '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  let outputBlob: Blob;
  const quality = options.quality !== undefined ? options.quality : 0.92;

  if (options.format === 'ico') {
    outputBlob = await createIcoFromCanvas(canvas);
  } else {
    let mime = 'image/png';
    if (options.format === 'jpeg') mime = 'image/jpeg';
    else if (options.format === 'webp') mime = 'image/webp';
    else if (options.format === 'avif') mime = 'image/avif';
    else if (options.format === 'bmp') mime = 'image/bmp';

    outputBlob = await new Promise<Blob>((resolve) => {
      canvas.toBlob(
        (b) => {
          if (b) {
            resolve(b);
          } else {
            // Fallback to png if format is unsupported by browser (e.g. older avif)
            canvas.toBlob((fallback) => resolve(fallback || new Blob()), 'image/png');
          }
        },
        mime,
        quality
      );
    });
  }

  const baseName = fileName.replace(/\.[^/.]+$/, '');
  const outExt = options.format === 'jpeg' ? 'jpg' : options.format;

  return {
    blob: outputBlob,
    format: options.format,
    width: canvas.width,
    height: canvas.height,
    fileName: `${baseName}.${outExt}`,
  };
}

/**
 * Compress an image with target quality and calculate savings
 */
export async function compressImage(
  file: File | Blob,
  fileName: string,
  quality: number,
  maxDimension?: number
): Promise<{
  blob: Blob;
  originalSize: number;
  newSize: number;
  savingsPercent: number;
  width: number;
  height: number;
  fileName: string;
}> {
  const img = await loadImageElement(file);
  let w = img.naturalWidth || img.width;
  let h = img.naturalHeight || img.height;

  if (maxDimension && (w > maxDimension || h > maxDimension)) {
    if (w > h) {
      h = Math.round((h * maxDimension) / w);
      w = maxDimension;
    } else {
      w = Math.round((w * maxDimension) / h);
      h = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, w);
  canvas.height = Math.max(1, h);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable.');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // If PNG has transparency, keep PNG or WebP compression
  const isJpeg = file.type === 'image/jpeg' || fileName.toLowerCase().endsWith('.jpg') || fileName.toLowerCase().endsWith('.jpeg');
  const mime = isJpeg ? 'image/jpeg' : 'image/webp';

  if (isJpeg) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
  }

  ctx.drawImage(img, 0, 0, w, h);

  const compressedBlob = await new Promise<Blob>((resolve) => {
    canvas.toBlob((b) => resolve(b || new Blob()), mime, quality);
  });

  const originalSize = file.size;
  const newSize = compressedBlob.size;
  const savingsPercent = Math.max(0, Math.round(((originalSize - newSize) / originalSize) * 100));

  const ext = mime === 'image/jpeg' ? 'jpg' : 'webp';
  const baseName = fileName.replace(/\.[^/.]+$/, '');

  return {
    blob: compressedBlob,
    originalSize,
    newSize,
    savingsPercent,
    width: w,
    height: h,
    fileName: `${baseName}_compressed.${ext}`,
  };
}
