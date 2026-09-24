// UniConverter Image Crop & Transform Engine
// Created by Sandy Javier Echevarria Montenegro • Wildfoxy Studios

export interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TransformOptions {
  crop?: CropArea;
  targetWidth?: number;
  targetHeight?: number;
  rotation?: number; // 0, 90, 180, 270
  flipHorizontal?: boolean;
  flipVertical?: boolean;
  format?: 'image/png' | 'image/jpeg' | 'image/webp';
  quality?: number; // 0.1 to 1.0
}

export async function transformImage(
  imageSource: HTMLImageElement | ImageBitmap | HTMLCanvasElement,
  options: TransformOptions = {}
): Promise<{ blob: Blob; width: number; height: number }> {
  const {
    crop,
    targetWidth,
    targetHeight,
    rotation = 0,
    flipHorizontal = false,
    flipVertical = false,
    format = 'image/png',
    quality = 0.92,
  } = options;

  const srcWidth = 'naturalWidth' in imageSource ? imageSource.naturalWidth : imageSource.width;
  const srcHeight = 'naturalHeight' in imageSource ? imageSource.naturalHeight : imageSource.height;

  // Calculate crop rectangle
  const cropX = crop ? Math.max(0, Math.min(srcWidth - 1, crop.x)) : 0;
  const cropY = crop ? Math.max(0, Math.min(srcHeight - 1, crop.y)) : 0;
  const cropW = crop ? Math.max(1, Math.min(srcWidth - cropX, crop.width)) : srcWidth;
  const cropH = crop ? Math.max(1, Math.min(srcHeight - cropY, crop.height)) : srcHeight;

  // Determine output dimensions before rotation
  const finalW = targetWidth && targetWidth > 0 ? Math.round(targetWidth) : Math.round(cropW);
  const finalH = targetHeight && targetHeight > 0 ? Math.round(targetHeight) : Math.round(cropH);

  // Accounting for 90 or 270 degree rotation swapping width & height
  const isRotatedQuarter = rotation === 90 || rotation === 270;
  const canvasWidth = isRotatedQuarter ? finalH : finalW;
  const canvasHeight = isRotatedQuarter ? finalW : finalH;

  const canvas = document.createElement('canvas');
  canvas.width = canvasWidth;
  canvas.height = canvasHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context not available');

  // Fill with white for JPEG format to avoid black transparent backgrounds
  if (format === 'image/jpeg') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  }

  ctx.save();

  // Move origin to center of canvas for rotation and flipping
  ctx.translate(canvasWidth / 2, canvasHeight / 2);

  // Apply rotation
  if (rotation !== 0) {
    ctx.rotate((rotation * Math.PI) / 180);
  }

  // Apply flip
  const scaleX = flipHorizontal ? -1 : 1;
  const scaleY = flipVertical ? -1 : 1;
  if (flipHorizontal || flipVertical) {
    ctx.scale(scaleX, scaleY);
  }

  // Draw cropped slice centered
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  ctx.drawImage(
    imageSource,
    cropX,
    cropY,
    cropW,
    cropH,
    -finalW / 2,
    -finalH / 2,
    finalW,
    finalH
  );

  ctx.restore();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve({ blob, width: canvasWidth, height: canvasHeight });
        } else {
          reject(new Error('Failed to generate image blob from canvas'));
        }
      },
      format,
      quality
    );
  });
}
