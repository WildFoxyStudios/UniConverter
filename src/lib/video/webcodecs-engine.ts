/**
 * Fast video pipeline built on WebCodecs (via mediabunny).
 *
 * Decodes and encodes frames as fast as the hardware allows instead of playing
 * the clip back in real time through MediaRecorder, writes standard MP4
 * (H.264/AAC when the browser can encode them), copies packets untouched when
 * no re-encode is needed, and keeps frame-accurate timestamps.
 *
 * Every entry point returns `null` when the browser or the requested options
 * are not supported, so callers can fall back to the MediaRecorder engine.
 */
import {
  ALL_FORMATS,
  BlobSource,
  BufferTarget,
  Conversion,
  Input,
  Mp4OutputFormat,
  Output,
  QUALITY_HIGH,
  QUALITY_MEDIUM,
  WebMOutputFormat,
  type ConversionVideoOptions,
  type Rotation,
} from 'mediabunny';

export interface FastVideoOptions {
  startSec?: number;
  endSec?: number;
  /** Normalised 0..1 or pixel crop box, in the coordinates of the displayed frame. */
  cropBox?: { x: number; y: number; width: number; height: number };
  rotation?: number;
  flipHorizontal?: boolean;
  flipVertical?: boolean;
  width?: number;
  height?: number;
  fps?: number;
  /** Target video bitrate in bits per second. */
  bitrate?: number;
  muteAudio?: boolean;
  container?: 'mp4' | 'webm';
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}

export function webCodecsAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof (window as unknown as { VideoEncoder?: unknown }).VideoEncoder !== 'undefined' &&
    typeof (window as unknown as { VideoDecoder?: unknown }).VideoDecoder !== 'undefined'
  );
}

const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);

/**
 * Runs a conversion. Resolves to the encoded file, or `null` when this browser
 * cannot handle the input or output with WebCodecs.
 */
export async function convertVideoFast(file: Blob, opts: FastVideoOptions): Promise<Blob | null> {
  if (!webCodecsAvailable()) return null;
  if (opts.signal?.aborted) throw new DOMException('Cancelled', 'AbortError');

  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS });
  try {
    const videoTrack = await input.getPrimaryVideoTrack();
    if (!videoTrack) return null;

    const webm = opts.container === 'webm';
    const output = new Output({
      format: webm ? new WebMOutputFormat() : new Mp4OutputFormat({ fastStart: 'in-memory' }),
      target: new BufferTarget(),
    });

    // Flip vertical == rotate 180 + flip horizontal.
    let rotation = (((opts.rotation ?? 0) % 360) + 360) % 360;
    let flip = !!opts.flipHorizontal;
    if (opts.flipVertical) {
      rotation = (rotation + 180) % 360;
      flip = !flip;
    }

    // Dimensions after rotation, which is what crop coordinates refer to.
    const dispW = videoTrack.displayWidth;
    const dispH = videoTrack.displayHeight;
    const rotatedW = rotation % 180 === 0 ? dispW : dispH;
    const rotatedH = rotation % 180 === 0 ? dispH : dispW;

    const video: ConversionVideoOptions = {
      rotate: rotation as Rotation,
      flip,
      allowTransformationMetadata: false,
      ...(opts.bitrate
        ? { bitrate: opts.bitrate }
        : { quality: opts.width || opts.height ? QUALITY_MEDIUM : QUALITY_HIGH }),
      ...(opts.fps ? { frameRate: opts.fps } : {}),
    };

    if (opts.cropBox) {
      const c = opts.cropBox;
      const normalised = c.width <= 1 && c.height <= 1;
      const left = normalised ? c.x * rotatedW : c.x;
      const top = normalised ? c.y * rotatedH : c.y;
      const width = normalised ? c.width * rotatedW : c.width;
      const height = normalised ? c.height * rotatedH : c.height;
      video.crop = { left: Math.round(left), top: Math.round(top), width: even(width), height: even(height) };
    }

    if (opts.width || opts.height) {
      if (opts.width) video.width = even(opts.width);
      if (opts.height) video.height = even(opts.height);
      if (opts.width && opts.height) video.fit = 'contain';
    }

    const conversion = await Conversion.init({
      input,
      output,
      video,
      audio: opts.muteAudio ? { discard: true } : { quality: QUALITY_HIGH },
      trim:
        opts.startSec !== undefined || opts.endSec !== undefined
          ? { start: opts.startSec ?? 0, ...(opts.endSec !== undefined ? { end: opts.endSec } : {}) }
          : undefined,
      showWarnings: false,
    });

    // If the video track cannot be produced (unsupported codec), use the fallback engine.
    if (!conversion.isValid || conversion.discardedTracks.some((t) => t.track.type === 'video')) {
      return null;
    }

    conversion.onProgress = (p) => opts.onProgress?.(Math.round(p * 100));
    const onAbort = () => void conversion.cancel();
    opts.signal?.addEventListener('abort', onAbort, { once: true });
    try {
      await conversion.execute();
    } finally {
      opts.signal?.removeEventListener('abort', onAbort);
    }

    const buffer = (output.target as BufferTarget).buffer;
    if (!buffer) return null;
    return new Blob([buffer], { type: webm ? 'video/webm' : 'video/mp4' });
  } finally {
    input.dispose?.();
  }
}
