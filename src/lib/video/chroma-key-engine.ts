/**
 * Professional Video Chroma Key & Background Replacement Engine
 * 100% Client-Side Green/Blue Screen Removal, Feathering, Spill Suppression and Background Replacement
 */

export interface ChromaKeyOptions {
  keyColor: { r: number; g: number; b: number }; // Default: pure green (0, 255, 0)
  similarity: number;   // 0.0 to 1.0 (threshold)
  smoothness: number;   // 0.0 to 1.0 (soft edge feathering)
  spillSuppression?: number; // 0.0 to 1.0 (desaturate green reflection on subject)
  replacement?: {
    type: 'transparent' | 'color' | 'image';
    color?: string;
    image?: CanvasImageSource;
  };
  onProgress?: (percent: number) => void;
}

/**
 * Applies Chroma Key transparency to a single video frame on an HTMLCanvasElement
 */
export function applyChromaKeyToFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: ChromaKeyOptions
) {
  const frame = ctx.getImageData(0, 0, width, height);
  const data = frame.data;
  const l = data.length;

  const keyR = options.keyColor.r;
  const keyG = options.keyColor.g;
  const keyB = options.keyColor.b;

  // Max color distance in normalized space
  const similarity = Math.max(0.01, options.similarity);
  const smoothness = Math.max(0.001, options.smoothness);
  const spill = options.spillSuppression ?? 0.5;

  for (let i = 0; i < l; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    // Normalized Euclidean distance in RGB color space
    const dr = (r - keyR) / 255;
    const dg = (g - keyG) / 255;
    const db = (b - keyB) / 255;
    const distance = Math.sqrt(dr * dr + dg * dg + db * db);

    if (distance < similarity) {
      // 100% background cut
      data[i + 3] = 0;
    } else if (distance < similarity + smoothness) {
      // Smooth edge falloff
      const alpha = (distance - similarity) / smoothness;
      data[i + 3] = Math.round(data[i + 3] * alpha);
    }

    // Spill suppression: if green is dominant, suppress the green halo on edges
    if (keyG > keyR && keyG > keyB && data[i + 3] > 0) {
      const avgOther = (r + b) / 2;
      if (g > avgOther) {
        data[i + 1] = Math.round(g * (1 - spill) + avgOther * spill);
      }
    }
  }

  ctx.putImageData(frame, 0, 0);
}

/**
 * Processes a full video with Chroma Key and optional replacement background
 */
export async function processVideoChromaKey(
  videoFile: File | Blob,
  options: ChromaKeyOptions
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const videoUrl = URL.createObjectURL(videoFile);
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.muted = false;
    video.preload = 'auto';
    video.src = videoUrl;

    video.onloadedmetadata = () => {
      const width = video.videoWidth || 1280;
      const height = video.videoHeight || 720;

      const mainCanvas = document.createElement('canvas');
      mainCanvas.width = width;
      mainCanvas.height = height;
      const mainCtx = mainCanvas.getContext('2d', { willReadFrequently: true });

      const keyCanvas = document.createElement('canvas');
      keyCanvas.width = width;
      keyCanvas.height = height;
      const keyCtx = keyCanvas.getContext('2d', { willReadFrequently: true });

      if (!mainCtx || !keyCtx) {
        URL.revokeObjectURL(videoUrl);
        return reject(new Error('Canvas 2D unavailable'));
      }

      // Check browser supported video MIME types
      let mimeType = 'video/webm;codecs=vp9,opus';
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'video/webm';
      }

      const stream = mainCanvas.captureStream(30);
      let mediaRecorder: MediaRecorder;
      try {
        mediaRecorder = new MediaRecorder(stream, { mimeType });
      } catch {
        mediaRecorder = new MediaRecorder(stream);
      }

      const chunks: Blob[] = [];
      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      mediaRecorder.onstop = () => {
        URL.revokeObjectURL(videoUrl);
        const outputBlob = new Blob(chunks, { type: mediaRecorder.mimeType || 'video/webm' });
        resolve(outputBlob);
      };

      mediaRecorder.onerror = (e) => {
        URL.revokeObjectURL(videoUrl);
        reject(e);
      };

      const duration = video.duration || 1;

      const renderLoop = () => {
        if (video.paused || video.ended) return;

        // 1. Draw video onto keying canvas
        keyCtx.drawImage(video, 0, 0, width, height);

        // 2. Apply chroma key algorithm
        applyChromaKeyToFrame(keyCtx, width, height, options);

        // 3. Composite background + keyed video onto main canvas
        mainCtx.clearRect(0, 0, width, height);

        if (options.replacement) {
          if (options.replacement.type === 'color' && options.replacement.color) {
            mainCtx.fillStyle = options.replacement.color;
            mainCtx.fillRect(0, 0, width, height);
          } else if (options.replacement.type === 'image' && options.replacement.image) {
            mainCtx.drawImage(options.replacement.image, 0, 0, width, height);
          }
        }

        // Draw foreground subject
        mainCtx.drawImage(keyCanvas, 0, 0);

        if (options.onProgress) {
          const progress = Math.min(99, Math.round((video.currentTime / duration) * 100));
          options.onProgress(progress);
        }

        requestAnimationFrame(renderLoop);
      };

      mediaRecorder.start(250);
      video.play().then(() => {
        renderLoop();
      }).catch(reject);

      video.onended = () => {
        if (options.onProgress) options.onProgress(100);
        setTimeout(() => {
          if (mediaRecorder.state !== 'inactive') {
            mediaRecorder.stop();
          }
        }, 300);
      };
    };

    video.onerror = () => {
      URL.revokeObjectURL(videoUrl);
      reject(new Error('Failed to load video file for chroma keying'));
    };
  });
}
