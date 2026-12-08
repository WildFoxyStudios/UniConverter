// High-performance client-side Video engine using Canvas 2D and MediaRecorder API
import { convertVideoFast } from './webcodecs-engine';
import { GifEncoder } from './gif-encoder';

export interface VideoMetadata {
  duration: number;
  width: number;
  height: number;
  aspectRatio: number;
}

export function getVideoMetadata(file: File | Blob): Promise<VideoMetadata> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.src = URL.createObjectURL(file);
    video.onloadedmetadata = () => {
      resolve({
        duration: video.duration,
        width: video.videoWidth,
        height: video.videoHeight,
        aspectRatio: video.videoWidth / (video.videoHeight || 1),
      });
      URL.revokeObjectURL(video.src);
    };
    video.onerror = () => {
      reject(new Error('No se pudo cargar la información del video'));
      URL.revokeObjectURL(video.src);
    };
  });
}

export interface VideoProcessOptions {
  startSec?: number;
  endSec?: number;
  cropBox?: { x: number; y: number; width: number; height: number }; // normalized 0..1 or px
  rotation?: number; // 0, 90, 180, 270
  flipHorizontal?: boolean;
  flipVertical?: boolean;
  speed?: number; // 0.25 to 4.0
  volume?: number; // 0 to 3.0
  textOverlay?: {
    text: string;
    fontSize: number;
    color: string;
    position: 'top' | 'middle' | 'bottom';
    background: boolean;
  };
  imageOverlay?: {
    image: CanvasImageSource;
    x: number; // normalized 0..1 or px
    y: number;
    width: number;
    height: number;
    opacity?: number;
  };
  blurArea?: {
    x: number; // normalized 0..1 or px
    y: number;
    width: number;
    height: number;
  };
  stabilize?: boolean; // digital jitter dampening
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}

/**
 * True when every requested edit can be expressed as a WebCodecs conversion
 * (trim, crop, rotate, flip). Speed, volume, overlays, blur and stabilisation
 * still run through the canvas + MediaRecorder engine below.
 */
export function canUseFastPath(o: VideoProcessOptions): boolean {
  const speedOk = o.speed === undefined || o.speed === 1;
  const volumeOk = o.volume === undefined || o.volume === 1;
  const noEffects = !o.textOverlay && !o.imageOverlay && !o.blurArea && !o.stabilize;
  // The legacy engine crops in source coordinates before rotating; the fast
  // engine crops after. Keep the combination on the legacy path to stay identical.
  const transformed = !!o.rotation || !!o.flipHorizontal || !!o.flipVertical;
  const cropOk = !(o.cropBox && transformed);
  return speedOk && volumeOk && noEffects && cropOk;
}

async function tryFast(run: () => Promise<Blob | null>, signal?: AbortSignal): Promise<Blob | null> {
  try {
    return await run();
  } catch (err) {
    if (signal?.aborted) throw err;
    console.warn('[video] WebCodecs path failed, using MediaRecorder fallback.', err);
    return null;
  }
}

/**
 * Universal client-side video processor using Canvas 2D and MediaRecorder
 */
export async function processVideo(
  videoFile: File | Blob,
  options: VideoProcessOptions
): Promise<Blob> {
  if (canUseFastPath(options)) {
    const fast = await tryFast(() =>
      convertVideoFast(videoFile, {
        startSec: options.startSec,
        endSec: options.endSec,
        cropBox: options.cropBox,
        rotation: options.rotation,
        flipHorizontal: options.flipHorizontal,
        flipVertical: options.flipVertical,
        onProgress: options.onProgress,
        signal: options.signal,
      }), options.signal);
    if (fast) return fast;
  }

  return new Promise((resolve, reject) => {
    const videoUrl = URL.createObjectURL(videoFile);
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.muted = false; // We will handle audio via Web Audio
    video.preload = 'auto';
    video.src = videoUrl;

    const cleanup = () => {
      video.pause();
      URL.revokeObjectURL(videoUrl);
      video.removeAttribute('src');
      video.load();
    };

    if (options.signal?.aborted) {
      cleanup();
      return reject(new Error('Cancelado por el usuario'));
    }

    video.onloadedmetadata = async () => {
      try {
        const startSec = Math.max(0, options.startSec || 0);
        const endSec = Math.min(video.duration, options.endSec || video.duration);
        const duration = endSec - startSec;
        const speed = options.speed || 1;
        video.playbackRate = speed;

        const originalWidth = video.videoWidth || 1280;
        const originalHeight = video.videoHeight || 720;

        // Calculate target canvas size based on crop and rotation
        let cropX = 0;
        let cropY = 0;
        let cropW = originalWidth;
        let cropH = originalHeight;

        if (options.cropBox) {
          // If normalized between 0 and 1
          if (options.cropBox.width <= 1 && options.cropBox.height <= 1) {
            cropX = options.cropBox.x * originalWidth;
            cropY = options.cropBox.y * originalHeight;
            cropW = options.cropBox.width * originalWidth;
            cropH = options.cropBox.height * originalHeight;
          } else {
            cropX = options.cropBox.x;
            cropY = options.cropBox.y;
            cropW = options.cropBox.width;
            cropH = options.cropBox.height;
          }
        }

        const rotation = (options.rotation || 0) % 360;
        const isSwapped = rotation === 90 || rotation === 270;
        const canvasWidth = Math.round(isSwapped ? cropH : cropW);
        const canvasHeight = Math.round(isSwapped ? cropW : cropH);

        const canvas = document.createElement('canvas');
        canvas.width = canvasWidth % 2 === 0 ? canvasWidth : canvasWidth + 1; // even dimension
        canvas.height = canvasHeight % 2 === 0 ? canvasHeight : canvasHeight + 1;
        const ctx = canvas.getContext('2d', { alpha: false });

        if (!ctx) {
          cleanup();
          return reject(new Error('No se pudo inicializar el contexto Canvas 2D'));
        }

        // Set up audio pipeline using Web Audio API
        const audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
        const sourceNode = audioCtx.createMediaElementSource(video);
        const gainNode = audioCtx.createGain();
        gainNode.gain.value = options.volume !== undefined ? options.volume : 1.0;
        const destNode = audioCtx.createMediaStreamDestination();

        sourceNode.connect(gainNode);
        gainNode.connect(destNode);

        // Canvas video stream (30 fps or 60 fps)
        const canvasStream = canvas.captureStream(30);

        // Merge video and audio tracks
        const combinedStream = new MediaStream([
          ...canvasStream.getVideoTracks(),
          ...destNode.stream.getAudioTracks(),
        ]);

        // Determine best supported MIME type
        const mimeTypes = [
          'video/webm;codecs=vp9,opus',
          'video/webm;codecs=vp8,opus',
          'video/webm',
          'video/mp4',
        ];
        const selectedMime = mimeTypes.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';

        const recorder = new MediaRecorder(combinedStream, {
          mimeType: selectedMime,
          videoBitsPerSecond: 2500000, // 2.5 Mbps
        });

        const chunks: Blob[] = [];
        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };

        let animFrameId: number;
        let isRecording = false;

        const drawFrame = () => {
          if (!isRecording) return;

          ctx.save();
          // Clear canvas
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          // Apply rotation and flip transformations
          ctx.translate(canvas.width / 2, canvas.height / 2);
          if (rotation !== 0) {
            ctx.rotate((rotation * Math.PI) / 180);
          }
          if (options.flipHorizontal || options.flipVertical) {
            ctx.scale(
              options.flipHorizontal ? -1 : 1,
              options.flipVertical ? -1 : 1
            );
          }

          // Draw cropped video frame centered
          ctx.drawImage(
            video,
            cropX,
            cropY,
            cropW,
            cropH,
            -cropW / 2,
            -cropH / 2,
            cropW,
            cropH
          );

          ctx.restore();

          // Draw text overlay if provided
          if (options.textOverlay && options.textOverlay.text) {
            const { text, fontSize, color, position, background } = options.textOverlay;
            ctx.save();
            ctx.font = `bold ${fontSize || 32}px sans-serif`;
            ctx.textAlign = 'center';
            const textMetrics = ctx.measureText(text);

            let posY = canvas.height / 2;
            if (position === 'top') posY = fontSize + 30;
            if (position === 'bottom') posY = canvas.height - 30;

            if (background) {
              ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
              const padX = 20;
              const padY = 10;
              ctx.fillRect(
                canvas.width / 2 - textMetrics.width / 2 - padX,
                posY - fontSize + 4 - padY,
                textMetrics.width + padX * 2,
                fontSize + padY * 2
              );
            }

            ctx.fillStyle = color || '#ffffff';
            ctx.fillText(text, canvas.width / 2, posY);
            ctx.restore();
          }

          // Draw image overlay if provided
          if (options.imageOverlay && options.imageOverlay.image) {
            const { image, x, y, width, height, opacity } = options.imageOverlay;
            ctx.save();
            if (opacity !== undefined) ctx.globalAlpha = opacity;
            const destX = x <= 1 ? x * canvas.width : x;
            const destY = y <= 1 ? y * canvas.height : y;
            const destW = width <= 1 ? width * canvas.width : width;
            const destH = height <= 1 ? height * canvas.height : height;
            ctx.drawImage(image, destX, destY, destW, destH);
            ctx.restore();
          }

          // Apply blur / mosaic area (remove logo)
          if (options.blurArea) {
            const { x, y, width, height } = options.blurArea;
            const bX = Math.round(x <= 1 ? x * canvas.width : x);
            const bY = Math.round(y <= 1 ? y * canvas.height : y);
            const bW = Math.round(width <= 1 ? width * canvas.width : width);
            const bH = Math.round(height <= 1 ? height * canvas.height : height);

            if (bW > 0 && bH > 0) {
              try {
                // Pixelate / blur area
                const sampleW = Math.max(1, Math.round(bW / 12));
                const sampleH = Math.max(1, Math.round(bH / 12));
                const tempCanvas = document.createElement('canvas');
                tempCanvas.width = sampleW;
                tempCanvas.height = sampleH;
                const tempCtx = tempCanvas.getContext('2d');
                if (tempCtx) {
                  tempCtx.drawImage(canvas, bX, bY, bW, bH, 0, 0, sampleW, sampleH);
                  ctx.imageSmoothingEnabled = false;
                  ctx.drawImage(tempCanvas, 0, 0, sampleW, sampleH, bX, bY, bW, bH);
                  ctx.imageSmoothingEnabled = true;
                }
              } catch {
                // Fallback smooth overlay
                ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
                ctx.fillRect(bX, bY, bW, bH);
              }
            }
          }

          // Progress calculation
          const currentPos = video.currentTime - startSec;
          const pct = Math.min(99, Math.max(0, Math.round((currentPos / duration) * 100)));
          if (options.onProgress) options.onProgress(pct);

          // Check if reached endSec
          if (video.currentTime >= endSec) {
            finishRecording();
            return;
          }

          animFrameId = requestAnimationFrame(drawFrame);
        };

        const finishRecording = () => {
          if (!isRecording) return;
          isRecording = false;
          cancelAnimationFrame(animFrameId);
          video.pause();

          if (recorder.state !== 'inactive') {
            recorder.stop();
          }
        };

        recorder.onstop = () => {
          cleanup();
          audioCtx.close();
          const finalBlob = new Blob(chunks, { type: selectedMime });
          if (options.onProgress) options.onProgress(100);
          resolve(finalBlob);
        };

        recorder.onerror = (err) => {
          cleanup();
          audioCtx.close();
          reject(err);
        };

        if (options.signal) {
          options.signal.addEventListener('abort', () => {
            finishRecording();
            cleanup();
            audioCtx.close();
            reject(new Error('Operación cancelada'));
          });
        }

        // Seek to start position and start
        video.currentTime = startSec;
        video.onseeked = () => {
          video.onseeked = null;
          isRecording = true;
          recorder.start(100); // 100ms chunk intervals
          video.play().catch(reject);
          drawFrame();
        };
      } catch (err) {
        cleanup();
        reject(err);
      }
    };

    video.onerror = () => {
      cleanup();
      reject(new Error('Error al decodificar video'));
    };
  });
}

/**
 * Merges multiple video files sequentially into a single video file
 */
export async function mergeVideos(
  videoFiles: (File | Blob)[],
  onProgress?: (percent: number) => void
): Promise<Blob> {
  if (videoFiles.length === 0) {
    throw new Error('No video files provided');
  }
  if (videoFiles.length === 1) {
    return videoFiles[0];
  }

  // Determine standard canvas size from the first video
  const firstMeta = await getVideoMetadata(videoFiles[0]);
  const width = firstMeta.width % 2 === 0 ? firstMeta.width : firstMeta.width + 1;
  const height = firstMeta.height % 2 === 0 ? firstMeta.height : firstMeta.height + 1;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Canvas not supported');

  const canvasStream = canvas.captureStream(30);
  const audioCtx = new AudioContext();
  const audioDestination = audioCtx.createMediaStreamDestination();

  const combinedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...audioDestination.stream.getAudioTracks(),
  ]);

  const mimeTypes = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
  const selectedMime = mimeTypes.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';

  const recorder = new MediaRecorder(combinedStream, {
    mimeType: selectedMime,
    videoBitsPerSecond: 3_000_000,
  });

  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  return new Promise((resolve, reject) => {
    recorder.onstop = () => {
      audioCtx.close();
      const finalBlob = new Blob(chunks, { type: selectedMime });
      if (onProgress) onProgress(100);
      resolve(finalBlob);
    };

    recorder.onerror = (err) => {
      audioCtx.close();
      reject(err);
    };

    recorder.start(100);

    let currentIndex = 0;
    const totalVideos = videoFiles.length;

    const playNext = () => {
      if (currentIndex >= totalVideos) {
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
        return;
      }

      const file = videoFiles[currentIndex];
      const videoUrl = URL.createObjectURL(file);
      const video = document.createElement('video');
      video.crossOrigin = 'anonymous';
      video.src = videoUrl;

      let animId: number;

      video.onloadedmetadata = () => {
        let sourceNode: MediaElementAudioSourceNode | null = null;
        try {
          sourceNode = audioCtx.createMediaElementSource(video);
          sourceNode.connect(audioDestination);
        } catch {
          // Video may have no audio or already connected
        }

        const renderFrame = () => {
          ctx.fillStyle = '#000';
          ctx.fillRect(0, 0, width, height);

          // Draw video fitting inside width x height
          const scale = Math.min(width / (video.videoWidth || 1), height / (video.videoHeight || 1));
          const w = (video.videoWidth || width) * scale;
          const h = (video.videoHeight || height) * scale;
          const x = (width - w) / 2;
          const y = (height - h) / 2;
          ctx.drawImage(video, x, y, w, h);

          const overallPct = Math.round(
            ((currentIndex + (video.duration ? video.currentTime / video.duration : 0)) / totalVideos) * 100
          );
          if (onProgress) onProgress(Math.min(99, overallPct));

          if (!video.ended && !video.paused) {
            animId = requestAnimationFrame(renderFrame);
          }
        };

        video.onended = () => {
          cancelAnimationFrame(animId);
          URL.revokeObjectURL(videoUrl);
          video.removeAttribute('src');
          video.load();
          currentIndex++;
          playNext();
        };

        video.play().then(() => {
          renderFrame();
        }).catch(reject);
      };

      video.onerror = () => {
        URL.revokeObjectURL(videoUrl);
        reject(new Error(`Failed to load video ${currentIndex + 1}`));
      };
    };

    playNext();
  });
}

export interface TranscodeOptions {
  format: 'mp4' | 'webm' | 'gif';
  resolution?: 'original' | '1080p' | '720p' | '480p' | '360p';
  fps?: number; // 15, 24, 30, 60
  bitrate?: number; // e.g. 1000000, 2500000, 5000000
  muteAudio?: boolean;
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}

export interface VideoToGifOptions {
  startSec?: number;
  endSec?: number;
  fps?: number;
  width?: number;
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
  textOverlay?: {
    text: string;
    fontSize?: number;
    color?: string;
    position?: 'top' | 'bottom';
  };
  boomerang?: boolean;
}

/**
 * Converts a video segment into an animated GIF
 */
export async function videoToGif(
  videoFile: File | Blob,
  options: VideoToGifOptions = {}
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const videoUrl = URL.createObjectURL(videoFile);
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.preload = 'auto';
    video.src = videoUrl;

    const cleanup = () => {
      video.pause();
      URL.revokeObjectURL(videoUrl);
      video.removeAttribute('src');
      video.load();
    };

    if (options.signal?.aborted) {
      cleanup();
      return reject(new Error('Operation cancelled.'));
    }

    video.onloadedmetadata = async () => {
      try {
        const startSec = Math.max(0, options.startSec || 0);
        const endSec = Math.min(video.duration, options.endSec !== undefined ? options.endSec : Math.min(video.duration, startSec + 10)); // max 10s default for GIF
        const duration = Math.max(0.5, endSec - startSec);
        const fps = Math.min(30, Math.max(5, options.fps || 12));
        const totalFrames = Math.max(1, Math.round(duration * fps));
        const frameInterval = 1 / fps;

        const origW = video.videoWidth || 640;
        const origH = video.videoHeight || 360;
        const targetW = options.width ? Math.min(origW, options.width) : Math.min(origW, 480);
        const targetH = Math.round((origH * targetW) / origW);

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          cleanup();
          return reject(new Error('Canvas 2D unavailable.'));
        }

        const encoder = new GifEncoder(targetW, targetH, fps);
        const capturedFrames: ImageData[] = [];
        let frameCount = 0;

        const captureFrame = async (time: number): Promise<void> => {
          return new Promise((res) => {
            const onSeeked = () => {
              video.removeEventListener('seeked', onSeeked);
              ctx.drawImage(video, 0, 0, targetW, targetH);

              if (options.textOverlay && options.textOverlay.text) {
                const { text, fontSize = 24, color = '#FFFFFF', position = 'bottom' } = options.textOverlay;
                ctx.save();
                ctx.font = `900 ${fontSize}px Impact, "Arial Black", sans-serif`;
                ctx.textAlign = 'center';
                ctx.fillStyle = color;
                ctx.strokeStyle = '#000000';
                ctx.lineWidth = Math.max(2, Math.round(fontSize / 8));
                ctx.lineJoin = 'round';

                const posX = targetW / 2;
                const posY = position === 'top' ? fontSize + 10 : targetH - 15;
                ctx.strokeText(text.toUpperCase(), posX, posY);
                ctx.fillText(text.toUpperCase(), posX, posY);
                ctx.restore();
              }

              const imgData = ctx.getImageData(0, 0, targetW, targetH);
              capturedFrames.push(imgData);
              frameCount++;
              if (options.onProgress) {
                options.onProgress(Math.min(90, Math.round((frameCount / totalFrames) * 90)));
              }
              res();
            };
            video.addEventListener('seeked', onSeeked, { once: true });
            video.currentTime = time;
          });
        };

        for (let i = 0; i < totalFrames; i++) {
          if (options.signal?.aborted) {
            cleanup();
            return reject(new Error('Operation cancelled.'));
          }
          const time = startSec + i * frameInterval;
          await captureFrame(time);
        }

        // Add captured frames to encoder
        for (const frame of capturedFrames) {
          encoder.addFrame(frame);
        }

        // If boomerang, loop backward
        if (options.boomerang && capturedFrames.length > 2) {
          for (let b = capturedFrames.length - 2; b > 0; b--) {
            encoder.addFrame(capturedFrames[b]);
          }
        }

        if (options.onProgress) options.onProgress(98);
        const gifBlob = encoder.render();
        if (options.onProgress) options.onProgress(100);

        cleanup();
        resolve(gifBlob);
      } catch (err) {
        cleanup();
        reject(err);
      }
    };

    video.onerror = () => {
      cleanup();
      reject(new Error('Failed to load video for GIF conversion.'));
    };
  });
}

/**
 * Transcodes video between MP4, WebM, and GIF with resolution and bitrate scaling
 */
export async function transcodeVideo(
  videoFile: File | Blob,
  options: TranscodeOptions
): Promise<Blob> {
  if (options.format === 'mp4' || options.format === 'webm') {
    const heights = { '1080p': 1080, '720p': 720, '480p': 480, '360p': 360 } as const;
    const height = options.resolution && options.resolution !== 'original' ? heights[options.resolution] : undefined;
    const fast = await tryFast(() =>
      convertVideoFast(videoFile, {
        container: options.format === 'webm' ? 'webm' : 'mp4',
        height,
        fps: options.fps,
        bitrate: options.bitrate,
        muteAudio: options.muteAudio,
        onProgress: options.onProgress,
        signal: options.signal,
      }), options.signal);
    if (fast) return fast;
  }

  if (options.format === 'gif') {
    return videoToGif(videoFile, {
      fps: options.fps || 15,
      width: options.resolution === '360p' ? 360 : options.resolution === '480p' ? 480 : 640,
      onProgress: options.onProgress,
      signal: options.signal,
    });
  }

  return new Promise((resolve, reject) => {
    const videoUrl = URL.createObjectURL(videoFile);
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.muted = false;
    video.preload = 'auto';
    video.src = videoUrl;

    const cleanup = () => {
      video.pause();
      URL.revokeObjectURL(videoUrl);
      video.removeAttribute('src');
      video.load();
    };

    if (options.signal?.aborted) {
      cleanup();
      return reject(new Error('Operation cancelled.'));
    }

    video.onloadedmetadata = async () => {
      try {
        const origW = video.videoWidth || 1280;
        const origH = video.videoHeight || 720;

        let targetW = origW;
        let targetH = origH;

        if (options.resolution === '1080p') {
          targetW = 1920;
          targetH = 1080;
        } else if (options.resolution === '720p') {
          targetW = 1280;
          targetH = 720;
        } else if (options.resolution === '480p') {
          targetW = 854;
          targetH = 480;
        } else if (options.resolution === '360p') {
          targetW = 640;
          targetH = 360;
        }

        // Maintain aspect ratio
        const scale = Math.min(targetW / origW, targetH / origH);
        const w = Math.round(origW * scale);
        const h = Math.round(origH * scale);
        const canvasW = w % 2 === 0 ? w : w + 1;
        const canvasH = h % 2 === 0 ? h : h + 1;

        const canvas = document.createElement('canvas');
        canvas.width = canvasW;
        canvas.height = canvasH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          cleanup();
          return reject(new Error('Canvas 2D unavailable.'));
        }

        const fps = options.fps || 30;
        const canvasStream = canvas.captureStream(fps);

        const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];

        if (!options.muteAudio) {
          try {
            const audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
            const sourceNode = audioCtx.createMediaElementSource(video);
            const destNode = audioCtx.createMediaStreamDestination();
            sourceNode.connect(destNode);
            tracks.push(...destNode.stream.getAudioTracks());
          } catch {
            // Audio track optional
          }
        }

        const combinedStream = new MediaStream(tracks);

        // Determine MIME type
        let selectedMime = 'video/webm';
        if (options.format === 'mp4') {
          if (MediaRecorder.isTypeSupported('video/mp4;codecs=avc1,mp4a.40.2')) {
            selectedMime = 'video/mp4;codecs=avc1,mp4a.40.2';
          } else if (MediaRecorder.isTypeSupported('video/mp4')) {
            selectedMime = 'video/mp4';
          }
        } else {
          if (MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')) {
            selectedMime = 'video/webm;codecs=vp9,opus';
          } else if (MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')) {
            selectedMime = 'video/webm;codecs=vp8,opus';
          }
        }

        const bitrate = options.bitrate || 2500000;
        const recorder = new MediaRecorder(combinedStream, {
          mimeType: selectedMime,
          videoBitsPerSecond: bitrate,
        });

        const chunks: Blob[] = [];
        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };

        let animId: number;

        const renderFrame = () => {
          ctx.drawImage(video, 0, 0, canvasW, canvasH);
          if (options.onProgress && video.duration) {
            const pct = Math.round((video.currentTime / video.duration) * 100);
            options.onProgress(Math.min(99, pct));
          }
          if (!video.ended && !video.paused) {
            animId = requestAnimationFrame(renderFrame);
          }
        };

        recorder.onstop = () => {
          cancelAnimationFrame(animId);
          cleanup();
          const outType = selectedMime.includes('mp4') ? 'video/mp4' : 'video/webm';
          const blob = new Blob(chunks, { type: outType });
          if (options.onProgress) options.onProgress(100);
          resolve(blob);
        };

        video.onended = () => {
          if (recorder.state === 'recording') {
            recorder.stop();
          }
        };

        recorder.start(100);
        video.play().then(() => {
          renderFrame();
        }).catch((err) => {
          cleanup();
          reject(err);
        });
      } catch (err) {
        cleanup();
        reject(err);
      }
    };

    video.onerror = () => {
      cleanup();
      reject(new Error('Failed to load video for transcoding.'));
    };
  });
}

